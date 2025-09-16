interface TerminalEntry {
  id: string;
  timestamp: Date;
  type: 'command' | 'output';
  content: string;
  terminalId: string;
}

interface TerminalSession {
  terminalId: string;
  entries: TerminalEntry[];
  currentCommand?: string;
  workingDirectory?: string;
}

class TerminalContextService {
  private sessions: Map<string, TerminalSession> = new Map();
  private maxHistoryPerSession = 100; // Keep last 100 entries per terminal
  private commandPattern = /^[^$#>]*[$#>]\s*(.+)$/; // Pattern to detect command prompts

  addTerminalSession(terminalId: string) {
    this.sessions.set(terminalId, {
      terminalId,
      entries: []
    });
  }

  removeTerminalSession(terminalId: string) {
    this.sessions.delete(terminalId);
  }

  addTerminalData(terminalId: string, data: string) {
    const session = this.sessions.get(terminalId);
    if (!session) return;

    // Clean ANSI escape codes for analysis
    const cleanData = this.stripAnsiCodes(data);
    
    // Check if this looks like a command being entered
    const commandMatch = cleanData.match(this.commandPattern);
    if (commandMatch) {
      // This is a command
      const command = commandMatch[1].trim();
      if (command && command !== session.currentCommand) {
        session.currentCommand = command;
        this.addEntry(session, 'command', command);
      }
    } else if (cleanData.trim() && !this.isPromptOnly(cleanData)) {
      // This is output
      this.addEntry(session, 'output', cleanData);
    }

    // Update working directory if we can detect it
    this.updateWorkingDirectory(session, cleanData);
  }

  private addEntry(session: TerminalSession, type: 'command' | 'output', content: string) {
    const entry: TerminalEntry = {
      id: `${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      timestamp: new Date(),
      type,
      content: content.trim(),
      terminalId: session.terminalId
    };

    session.entries.push(entry);

    // Limit history size
    if (session.entries.length > this.maxHistoryPerSession) {
      session.entries = session.entries.slice(-this.maxHistoryPerSession);
    }
  }

  private stripAnsiCodes(text: string): string {
    // Remove ANSI escape codes
    return text.replace(/\x1b\[[0-9;]*m/g, '')
              .replace(/\x1b\[[0-9;]*[a-zA-Z]/g, '')
              .replace(/\r\n/g, '\n')
              .replace(/\r/g, '\n');
  }

  private isPromptOnly(text: string): boolean {
    // Check if text is just a prompt (contains only prompt characters and whitespace)
    const promptPatterns = [
      /^[^$#>]*[$#>]\s*$/,
      /^\s*$/,
      /^[\x1b\[0-9;]*[a-zA-Z]\s*$/ // Just escape sequences
    ];
    
    return promptPatterns.some(pattern => pattern.test(text));
  }

  private updateWorkingDirectory(session: TerminalSession, data: string) {
    // Try to extract working directory from common prompt formats
    const pwdPatterns = [
      /([~/][^$#>]*)\s*[$#>]/, // Unix-style paths in prompts
      /([A-Z]:[^$#>]*)\s*[$#>]/, // Windows paths
    ];

    for (const pattern of pwdPatterns) {
      const match = data.match(pattern);
      if (match) {
        session.workingDirectory = match[1].trim();
        break;
      }
    }
  }

  getRecentContext(terminalId: string, maxEntries: number = 10): string {
    const session = this.sessions.get(terminalId);
    if (!session || session.entries.length === 0) {
      return 'No terminal activity recorded.';
    }

    const recentEntries = session.entries.slice(-maxEntries);
    let context = '';

    if (session.workingDirectory) {
      context += `Working Directory: ${session.workingDirectory}\n\n`;
    }

    context += 'Recent Terminal Activity:\n';
    context += '=' .repeat(40) + '\n';

    for (const entry of recentEntries) {
      const time = entry.timestamp.toLocaleTimeString();
      if (entry.type === 'command') {
        context += `\n[${time}] $ ${entry.content}\n`;
      } else {
        // Truncate very long output
        const output = entry.content.length > 500 
          ? entry.content.substring(0, 500) + '...[truncated]'
          : entry.content;
        context += `${output}\n`;
      }
    }

    return context;
  }

  getLastCommand(terminalId: string): string | null {
    const session = this.sessions.get(terminalId);
    if (!session) return null;

    // Find the most recent command
    for (let i = session.entries.length - 1; i >= 0; i--) {
      const entry = session.entries[i];
      if (entry.type === 'command') {
        return entry.content;
      }
    }
    return null;
  }

  getLastOutput(terminalId: string): string | null {
    const session = this.sessions.get(terminalId);
    if (!session) return null;

    // Find the most recent output
    for (let i = session.entries.length - 1; i >= 0; i--) {
      const entry = session.entries[i];
      if (entry.type === 'output') {
        return entry.content;
      }
    }
    return null;
  }

  getCommandWithOutput(terminalId: string): { command: string | null, output: string | null } {
    const session = this.sessions.get(terminalId);
    if (!session) return { command: null, output: null };

    let lastCommand = null;
    let lastCommandIndex = -1;

    // Find the most recent command
    for (let i = session.entries.length - 1; i >= 0; i--) {
      const entry = session.entries[i];
      if (entry.type === 'command') {
        lastCommand = entry.content;
        lastCommandIndex = i;
        break;
      }
    }

    if (!lastCommand || lastCommandIndex === -1) {
      return { command: null, output: null };
    }

    // Collect all output entries that come after the last command
    let outputAfterCommand = '';
    for (let i = lastCommandIndex + 1; i < session.entries.length; i++) {
      const entry = session.entries[i];
      if (entry.type === 'output') {
        outputAfterCommand += entry.content + '\n';
      }
    }

    return {
      command: lastCommand,
      output: outputAfterCommand.trim() || null
    };
  }

  getAllSessions(): string[] {
    return Array.from(this.sessions.keys());
  }

  clearSession(terminalId: string) {
    const session = this.sessions.get(terminalId);
    if (session) {
      session.entries = [];
      session.currentCommand = undefined;
    }
  }
}

export const terminalContextService = new TerminalContextService();
