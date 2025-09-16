const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const pty = require('node-pty');
const os = require('os');
const path = require('path');
const fs = require('fs');

function createServer() {
  const app = express();
  const server = http.createServer(app);
  const io = socketIo(server, {
    cors: {
      origin: "*",
      methods: ["GET", "POST"]
    }
  });

  // Store active terminals
  const terminals = new Map();

  // Middleware
  app.use(express.json());

  // Determine default shell based on platform
  function getDefaultShell() {
    const platform = os.platform();
    const shell = process.env.SHELL || process.env.ComSpec;
    
    if (platform === 'win32') {
      return shell || 'powershell.exe';
    } else {
      return shell || '/bin/bash';
    }
  }

  // Socket.io connection handling
  io.on('connection', (socket) => {
    console.log('Client connected:', socket.id);

    // Create new terminal
    socket.on('create-terminal', (data) => {
      const { cols = 80, rows = 24, shell } = data;
      const terminalShell = shell || getDefaultShell();
      
      if (!pty) {
        // Create a mock terminal for demo purposes
        const terminalId = `terminal_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        
        socket.emit('terminal-created', {
          id: terminalId,
          shell: 'mock-shell'
        });
        
        // Send welcome message
        setTimeout(() => {
          socket.emit('terminal-data', {
            id: terminalId,
            data: `\r\n\x1b[1;32mCypher Terminal (Demo Mode)\x1b[0m\r\n`
          });
          socket.emit('terminal-data', {
            id: terminalId,
            data: `\x1b[33mNote: Real terminal functionality requires node-pty rebuild\x1b[0m\r\n`
          });
          socket.emit('terminal-data', {
            id: terminalId,
            data: `\x1b[36mTry typing 'help' for available demo commands\x1b[0m\r\n`
          });
          socket.emit('terminal-data', {
            id: terminalId,
            data: `user@cypher:~ $ `
          });
        }, 100);
        
        return;
      }
      
      try {
        const terminal = pty.spawn(terminalShell, [], {
          name: 'xterm-color',
          cols: cols,
          rows: rows,
          cwd: process.env.HOME || process.env.USERPROFILE || os.homedir(),
          env: process.env
        });

        const terminalId = `terminal_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        terminals.set(terminalId, terminal);

        // Handle terminal data
        terminal.on('data', (data) => {
          socket.emit('terminal-data', {
            id: terminalId,
            data: data
          });
        });

        // Handle terminal exit
        terminal.on('exit', (code) => {
          socket.emit('terminal-exit', {
            id: terminalId,
            code: code
          });
          terminals.delete(terminalId);
        });

        socket.emit('terminal-created', {
          id: terminalId,
          shell: terminalShell
        });

      } catch (error) {
        socket.emit('terminal-error', {
          error: error.message
        });
      }
    });

    // Write to terminal
    socket.on('terminal-input', (data) => {
      const { id, input } = data;
      const terminal = terminals.get(id);
      
      if (terminal) {
        terminal.write(input);
      } else {
        // Handle mock terminal input
        handleMockTerminalInput(socket, id, input);
      }
    });

    // Mock terminal command handler
    function handleMockTerminalInput(socket, terminalId, input) {
      // Echo the input
      socket.emit('terminal-data', {
        id: terminalId,
        data: input
      });

      // Handle enter key
      if (input === '\r') {
        socket.emit('terminal-data', {
          id: terminalId,
          data: '\r\n'
        });

        // Mock command responses
        socket.emit('terminal-data', {
          id: terminalId,
          data: `\x1b[31m[DEMO] Command executed in mock mode\x1b[0m\r\n`
        });

        socket.emit('terminal-data', {
          id: terminalId,
          data: `user@cypher:~ $ `
        });
      }
    }

    // Resize terminal
    socket.on('terminal-resize', (data) => {
      const { id, cols, rows } = data;
      const terminal = terminals.get(id);
      
      if (terminal) {
        terminal.resize(cols, rows);
      }
    });

    // Close terminal
    socket.on('close-terminal', (data) => {
      const { id } = data;
      const terminal = terminals.get(id);
      
      if (terminal) {
        terminal.kill();
        terminals.delete(id);
      }
    });

    // Handle disconnect
    socket.on('disconnect', () => {
      console.log('Client disconnected:', socket.id);
      // Clean up terminals for this socket if needed
    });
  });

  // REST API endpoints
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', terminals: terminals.size });
  });

  // Get system info
  app.get('/api/system', (req, res) => {
    res.json({
      platform: os.platform(),
      arch: os.arch(),
      hostname: os.hostname(),
      homedir: os.homedir(),
      shell: getDefaultShell()
    });
  });

  // Settings management
  const settingsPath = path.join(os.homedir(), '.cypher', 'settings.json');

  app.get('/api/settings', (req, res) => {
    try {
      if (fs.existsSync(settingsPath)) {
        const settings = JSON.parse(fs.readFileSync(settingsPath, 'utf8'));
        res.json(settings);
      } else {
        // Default settings
        const defaultSettings = {
          shell: getDefaultShell(),
          theme: 'dark',
          fontSize: 14,
          fontFamily: 'Menlo, Monaco, "Courier New", monospace',
          aiProvider: 'openai',
          openaiApiKey: '',
          customPrompts: []
        };
        res.json(defaultSettings);
      }
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post('/api/settings', (req, res) => {
    try {
      const settingsDir = path.dirname(settingsPath);
      if (!fs.existsSync(settingsDir)) {
        fs.mkdirSync(settingsDir, { recursive: true });
      }
      
      fs.writeFileSync(settingsPath, JSON.stringify(req.body, null, 2));
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  return server;
}

module.exports = { createServer };
