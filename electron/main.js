const { app, BrowserWindow, Menu, ipcMain } = require('electron');
const path = require('path');
const isDev = process.argv.includes('--dev');

// Suppress security warnings in development
if (isDev) {
  process.env.ELECTRON_DISABLE_SECURITY_WARNINGS = 'true';
  app.commandLine.appendSwitch('disable-web-security');
  app.commandLine.appendSwitch('disable-features', 'VizDisplayCompositor');
}

// Stability flags to prevent crashes while maintaining rendering
app.commandLine.appendSwitch('disable-gpu');
app.commandLine.appendSwitch('disable-gpu-sandbox');
app.commandLine.appendSwitch('disable-software-rasterizer');
app.commandLine.appendSwitch('disable-dev-shm-usage');
app.commandLine.appendSwitch('no-sandbox');
app.commandLine.appendSwitch('disable-setuid-sandbox');

let mainWindow;
let server;

async function createWindow() {
  // Create the browser window
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 800,
    minHeight: 600,
    title: 'Cypher - Cybersecurity Terminal IDE',
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js'),
      webSecurity: !isDev,
      allowRunningInsecureContent: false,
      experimentalFeatures: false
    },
    titleBarStyle: 'hidden',
    titleBarOverlay: {
      color: '#111827',
      symbolColor: '#ffffff',
      height: 28
    },
    show: true
  });

  // Load the app
  if (isDev) {
    // Wait a moment for dev server to start, then try connecting
    console.log('Waiting for dev server to start...');
    await new Promise(resolve => setTimeout(resolve, 2000)); // Wait 2 seconds
    
    // Directly load from port 5173 since we know Vite runs there
    try {
      await mainWindow.loadURL('http://localhost:5173');
      console.log('Successfully connected to development server on port 5173');
    } catch (error) {
      console.error('Could not connect to development server:', error.message);
      // Try fallback approach
      try {
        await mainWindow.loadURL('http://127.0.0.1:5173');
        console.log('Successfully connected using 127.0.0.1');
      } catch (fallbackError) {
        console.error('Fallback connection also failed:', fallbackError.message);
      }
    }
    // Developer tools can be opened manually with Ctrl+Shift+I or Cmd+Option+I
  } else {
    await mainWindow.loadFile(path.join(__dirname, '../build/index.html'));
  }

  // Set Content Security Policy only for production
  if (!isDev) {
    mainWindow.webContents.session.webRequest.onHeadersReceived((details, callback) => {
      const csp = "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self' ws: wss: http: https:; font-src 'self' data:;";
      
      callback({
        responseHeaders: {
          ...details.responseHeaders,
          'Content-Security-Policy': [csp]
        }
      });
    });
  }

  // Window is already set to show: true, so it will appear immediately

  // Handle window closed
  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  // Start the backend server
  startBackendServer();
}

function startBackendServer() {
  const { createServer } = require('./server');
  server = createServer();
  
  server.listen(3001, () => {
    console.log('Backend server running on port 3001');
  });
}

// App event handlers
app.whenReady().then(async () => {
  // Set the app name
  app.setName('Cypher');
  
  await createWindow();
  
  // Set up menu
  const { createMenu } = require('./menu');
  Menu.setApplicationMenu(createMenu());

  app.on('activate', async () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      await createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (server) {
    server.close();
  }
  
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('before-quit', () => {
  if (server) {
    server.close();
  }
});

// IPC handlers
ipcMain.handle('get-platform', () => {
  return process.platform;
});

ipcMain.handle('get-app-version', () => {
  return app.getVersion();
});

// IPC handlers for terminal operations
ipcMain.handle('create-terminal', async (event, { cols, rows }) => {
  // Handled by socket.io in server
  return { success: true };
});

ipcMain.handle('write-to-terminal', async (event, { id, data }) => {
  // Handled by socket.io in server
  return { success: true };
});

ipcMain.handle('resize-terminal', async (event, { id, cols, rows }) => {
  // Handled by socket.io in server
  return { success: true };
});

ipcMain.handle('close-terminal', async (event, { id }) => {
  // Handled by socket.io in server
  return { success: true };
});

// Settings handlers
ipcMain.handle('get-settings', async () => {
  try {
    const response = await fetch('http://localhost:3001/api/settings');
    return await response.json();
  } catch (error) {
    console.error('Failed to get settings:', error);
    return null;
  }
});

ipcMain.handle('save-settings', async (event, settings) => {
  try {
    const response = await fetch('http://localhost:3001/api/settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(settings)
    });
    return await response.json();
  } catch (error) {
    console.error('Failed to save settings:', error);
    throw error;
  }
});

// Window control handlers
ipcMain.handle('minimize-window', () => {
  if (mainWindow) mainWindow.minimize();
});

ipcMain.handle('maximize-window', () => {
  if (mainWindow) {
    if (mainWindow.isMaximized()) {
      mainWindow.unmaximize();
    } else {
      mainWindow.maximize();
    }
  }
});

ipcMain.handle('close-window', () => {
  if (mainWindow) mainWindow.close();
});
