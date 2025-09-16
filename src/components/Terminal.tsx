import React, { useEffect, useRef, useState, useCallback } from 'react';
import { Terminal as XTerm } from '@xterm/xterm';
import { FitAddon } from '@xterm/addon-fit';
import { WebLinksAddon } from '@xterm/addon-web-links';
import { useTerminal } from '../contexts/TerminalContext';
import { useAI } from '../contexts/AIContext';
import { terminalContextService } from '../services/terminalContextService';
import { commandHistoryService } from '../services/commandHistoryService';
import { commandStackService } from '../services/commandStackService';

import '@xterm/xterm/css/xterm.css';

interface TerminalInstance {
  terminal: XTerm;
  fitAddon: FitAddon;
  element: HTMLDivElement;
}

const Terminal: React.FC = () => {
  const terminalRef = useRef<HTMLDivElement>(null);
  const terminalInstancesRef = useRef<Map<string, TerminalInstance>>(new Map());
  const [lastCommand, setLastCommand] = useState<string>('');
  const [lastOutput, setLastOutput] = useState<string>('');
  
  const { 
    terminals, 
    activeTerminalId, 
    createTerminal, 
    closeTerminal, 
    setActiveTerminal,
    sendInput,
    resizeTerminal,
    onTerminalData,
    onTerminalExit
  } = useTerminal();
  
  const { explainCommand, suggestFixes, sendMessageStream } = useAI();

  // Create new terminal instance
  const createTerminalInstance = useCallback((terminalId: string) => {
    if (!terminalRef.current) return;

    const terminal = new XTerm({
      theme: {
        background: '#0f172a',
        foreground: '#e2e8f0',
        cursor: '#38bdf8',
        black: '#1e293b',
        red: '#ef4444',
        green: '#22c55e',
        yellow: '#eab308',
        blue: '#3b82f6',
        magenta: '#a855f7',
        cyan: '#06b6d4',
        white: '#f1f5f9',
        brightBlack: '#475569',
        brightRed: '#f87171',
        brightGreen: '#4ade80',
        brightYellow: '#facc15',
        brightBlue: '#60a5fa',
        brightMagenta: '#c084fc',
        brightCyan: '#22d3ee',
        brightWhite: '#ffffff'
      },
      fontFamily: 'Menlo, Monaco, "Courier New", monospace',
      fontSize: 14,
      lineHeight: 1.2,
      cursorBlink: true,
      scrollback: 1000
    });

    const fitAddon = new FitAddon();
    const webLinksAddon = new WebLinksAddon();
    
    terminal.loadAddon(fitAddon);
    terminal.loadAddon(webLinksAddon);

    // Create container for this terminal
    const element = document.createElement('div');
    element.className = 'terminal-instance absolute inset-0';
    element.style.display = terminalId === activeTerminalId ? 'block' : 'none';
    
    terminalRef.current.appendChild(element);
    terminal.open(element);
    
    // Fit terminal to container
    setTimeout(() => {
      fitAddon.fit();
      const dims = fitAddon.proposeDimensions();
      if (dims) {
        resizeTerminal(terminalId, dims.cols, dims.rows);
      }
    }, 0);

    // Handle terminal input
    let currentLine = '';
    terminal.onKey(({ key, domEvent }) => {
      const printable = !domEvent.altKey && !domEvent.ctrlKey && !domEvent.metaKey;
      
      if (domEvent.keyCode === 13) { // Enter
        const command = currentLine.trim();
        if (command) {
          setLastCommand(command);
          // Record command in history service
          commandHistoryService.recordCommand(terminalId, command);
          // Start new command in stack service
          commandStackService.startCommand(terminalId, command);
        }
        currentLine = '';
        sendInput(terminalId, key);
      } else if (domEvent.keyCode === 8) { // Backspace
        if (currentLine.length > 0) {
          currentLine = currentLine.slice(0, -1);
        }
        sendInput(terminalId, key);
      } else if (printable) {
        currentLine += key;
        sendInput(terminalId, key);
      } else {
        sendInput(terminalId, key);
      }
    });

    // Handle paste
    terminal.onData(data => {
      if (data.length > 1) { // Likely pasted content
        currentLine += data;
        sendInput(terminalId, data);
      }
    });

    const instance: TerminalInstance = {
      terminal,
      fitAddon,
      element
    };

    terminalInstancesRef.current.set(terminalId, instance);
    
    // Add terminal session to context service
    terminalContextService.addTerminalSession(terminalId);
    
    // Initialize command history for this terminal
    commandHistoryService.initializeTerminal(terminalId);
    
    // Initialize command stack for this terminal
    commandStackService.initializeTerminal(terminalId);
    
    return instance;
  }, [activeTerminalId, sendInput, resizeTerminal]);

  // Handle terminal data
  useEffect(() => {
    const unsubscribe = onTerminalData((data) => {
      const instance = terminalInstancesRef.current.get(data.id);
      if (instance) {
        instance.terminal.write(data.data);
        
        // Add output to command history service
        commandHistoryService.addOutput(data.id, data.data);
        
        // Add output to command stack service
        commandStackService.addOutput(data.id, data.data);
        
        // Add terminal data to context service for AI analysis
        terminalContextService.addTerminalData(data.id, data.data);
        
        // Capture output for AI analysis (legacy - keeping for compatibility)
        if (data.data.includes('\n') && !data.data.includes('$') && !data.data.includes('#')) {
          setLastOutput(prev => prev + data.data);
        }
      }
    });

    return unsubscribe;
  }, [onTerminalData]);

  // Handle terminal exit
  useEffect(() => {
    const unsubscribe = onTerminalExit((data) => {
      const instance = terminalInstancesRef.current.get(data.id);
      if (instance) {
        instance.terminal.dispose();
        instance.element.remove();
        terminalInstancesRef.current.delete(data.id);
        
        // Remove terminal session from context service
        terminalContextService.removeTerminalSession(data.id);
        
        // Remove terminal from command history service
        commandHistoryService.removeTerminal(data.id);
        
        // Remove terminal from command stack service
        commandStackService.removeTerminal(data.id);
      }
    });

    return unsubscribe;
  }, [onTerminalExit]);

  // Create terminal instances when terminals are added
  useEffect(() => {
    terminals.forEach(terminal => {
      if (!terminalInstancesRef.current.has(terminal.id)) {
        createTerminalInstance(terminal.id);
      }
    });
  }, [terminals, createTerminalInstance]);

  // Switch active terminal
  useEffect(() => {
    terminalInstancesRef.current.forEach((instance, id) => {
      instance.element.style.display = id === activeTerminalId ? 'block' : 'none';
      if (id === activeTerminalId) {
        instance.terminal.focus();
        instance.fitAddon.fit();
      }
    });
  }, [activeTerminalId]);

  // Handle window resize
  useEffect(() => {
    const handleResize = () => {
      terminalInstancesRef.current.forEach((instance, id) => {
        if (id === activeTerminalId) {
          setTimeout(() => {
            instance.fitAddon.fit();
            const dims = instance.fitAddon.proposeDimensions();
            if (dims) {
              resizeTerminal(id, dims.cols, dims.rows);
            }
          }, 0);
        }
      });
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [activeTerminalId, resizeTerminal]);

  // Slash commands for AI integration
  const handleSlashCommand = useCallback(async (command: string) => {
    const cmd = command.toLowerCase();
    
    if (cmd === '/explain' && lastCommand) {
      // Show clean user message and trigger explanation
      if (activeTerminalId) {
        await sendMessageStream(`Explain last command: \`${lastCommand}\``, `terminal-explain:${activeTerminalId}`, activeTerminalId);
      }
    } else if (cmd === '/analyze') {
      // Use the new stack service for analysis
      if (activeTerminalId) {
        try {
          // Get the top execution from the stack
          const topExecution = commandStackService.getTopOfStack(activeTerminalId);
          console.log(`[Terminal] Analyze button clicked - Terminal ID: ${activeTerminalId}`);
          console.log(`[Terminal] Stack top execution:`, topExecution);
          
          if (topExecution && topExecution.command && topExecution.output) {
            // Show clean user message and trigger analysis
            console.log(`[Terminal] Analyzing stack top - Command: "${topExecution.command}" with output length: ${topExecution.output.length}`);
            const analysisMessage = `📈 **Analyze Last Output**

**Command:** \`${topExecution.command}\`

**Output:**
\`\`\`
${topExecution.output}
\`\`\``;
            await sendMessageStream(analysisMessage, `terminal-analyze:${activeTerminalId}`, activeTerminalId);
          } else {
            console.log('[Terminal] No command execution found in stack for analysis');
            console.log(`[Terminal] Stack debug info:`, commandStackService.getDebugInfo(activeTerminalId));
            await sendMessageStream("Analyze Last Output", "no-command-found", activeTerminalId);
          }
        } catch (error) {
          console.error('Error analyzing command output:', error);
        }
      }
    } else if (cmd === '/fix' && lastOutput) {
      suggestFixes(lastOutput, lastCommand);
    } else if (cmd === '/help') {
      // Show help for slash commands
      const helpText = `
Available slash commands:
/explain - Explain the last command
/analyze - Analyze the last output (uses command stack)
/fix - Get help fixing errors
/clear - Clear terminal
/help - Show this help
      `;
      console.log(helpText);
    }
  }, [lastCommand, lastOutput, explainCommand, suggestFixes, sendMessageStream, activeTerminalId]);

  // Create initial terminal if none exist
  useEffect(() => {
    if (terminals.length === 0) {
      createTerminal();
    }
  }, [terminals.length, createTerminal]);

  return (
    <div className="flex flex-col h-full bg-terminal-bg">
      {/* Terminal tabs */}
      {terminals.length > 1 && (
        <div className="flex bg-gray-800 border-b border-gray-700">
          {terminals.map((terminal, index) => (
            <button
              key={terminal.id}
              className={`px-4 py-2 text-sm flex items-center space-x-2 border-r border-gray-700 ${
                terminal.id === activeTerminalId
                  ? 'bg-terminal-bg text-white'
                  : 'text-gray-400 hover:text-white hover:bg-gray-700'
              }`}
              onClick={() => setActiveTerminal(terminal.id)}
            >
              <span>Terminal {index + 1}</span>
              <button
                className="ml-2 text-gray-500 hover:text-red-400"
                onClick={(e) => {
                  e.stopPropagation();
                  closeTerminal(terminal.id);
                }}
              >
                ×
              </button>
            </button>
          ))}
          <button
            className="px-4 py-2 text-sm text-gray-400 hover:text-white hover:bg-gray-700"
            onClick={() => createTerminal()}
          >
            +
          </button>
        </div>
      )}

      {/* Terminal container */}
      <div className="flex-1 relative">
        <div 
          ref={terminalRef} 
          className="absolute inset-0 p-4"
        />
      </div>

      {/* Quick actions bar */}
      <div className="bg-gray-800 border-t border-gray-700 px-4 py-2 flex items-center space-x-4">
        <div className="flex space-x-2">
          <button
            className="text-xs bg-blue-600 hover:bg-blue-700 px-2 py-1 rounded"
            onClick={() => handleSlashCommand('/explain')}
            disabled={!lastCommand}
          >
            Explain Last Command
          </button>
          <button
            className="text-xs bg-green-600 hover:bg-green-700 px-2 py-1 rounded"
            onClick={() => handleSlashCommand('/analyze')}
            disabled={!activeTerminalId}
          >
            Analyze Last Output
          </button>
          <button
            className="text-xs bg-red-600 hover:bg-red-700 px-2 py-1 rounded"
            onClick={() => handleSlashCommand('/fix')}
            disabled={!lastOutput}
          >
            Get Help
          </button>
        </div>
        <div className="text-xs text-gray-400 flex-1">
          Tip: Use slash commands like /explain, /analyze, /fix for AI assistance
        </div>
      </div>
    </div>
  );
};

export default Terminal;
