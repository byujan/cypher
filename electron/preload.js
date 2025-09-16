const { contextBridge, ipcRenderer } = require('electron');

// Expose protected methods that allow the renderer process to use
// the ipcRenderer without exposing the entire object
contextBridge.exposeInMainWorld('electronAPI', {
  // Platform info
  getPlatform: () => ipcRenderer.invoke('get-platform'),
  getAppVersion: () => ipcRenderer.invoke('get-app-version'),
  
  // Terminal operations
  createTerminal: (cols, rows) => ipcRenderer.invoke('create-terminal', { cols, rows }),
  writeToTerminal: (id, data) => ipcRenderer.invoke('write-to-terminal', { id, data }),
  resizeTerminal: (id, cols, rows) => ipcRenderer.invoke('resize-terminal', { id, cols, rows }),
  closeTerminal: (id) => ipcRenderer.invoke('close-terminal', { id }),
  
  // Terminal events
  onTerminalData: (callback) => {
    const subscription = (event, data) => callback(data);
    ipcRenderer.on('terminal-data', subscription);
    return () => ipcRenderer.removeListener('terminal-data', subscription);
  },
  
  onTerminalExit: (callback) => {
    const subscription = (event, data) => callback(data);
    ipcRenderer.on('terminal-exit', subscription);
    return () => ipcRenderer.removeListener('terminal-exit', subscription);
  },
  
  // AI operations
  sendToAI: (message, context) => ipcRenderer.invoke('send-to-ai', { message, context }),
  
  // Settings
  getSettings: () => ipcRenderer.invoke('get-settings'),
  saveSettings: (settings) => ipcRenderer.invoke('save-settings', settings),
  
  // File operations
  readFile: (filePath) => ipcRenderer.invoke('read-file', filePath),
  writeFile: (filePath, content) => ipcRenderer.invoke('write-file', { filePath, content }),
  
  // Window operations
  minimizeWindow: () => ipcRenderer.invoke('minimize-window'),
  maximizeWindow: () => ipcRenderer.invoke('maximize-window'),
  closeWindow: () => ipcRenderer.invoke('close-window')
});

// Socket.io client for real-time terminal communication
contextBridge.exposeInMainWorld('socketAPI', {
  connect: () => {
    // This will be handled by socket.io-client in the renderer
    return 'ws://localhost:3001';
  }
});
