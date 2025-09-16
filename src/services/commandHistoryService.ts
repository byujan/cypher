interface CommandExecution {
  id: string;
  terminalId: string;
  command: string;
  output: string;
  timestamp: Date;
  workingDirectory?: string;
  exitCode?: number;
}

interface TerminalHistory {
  terminalId: string;
  executions: CommandExecution[];
  currentCommand?: string;
  currentOutput?: string;
  outputBuffer: string;
  workingDirectory?: string;
}

class CommandHistoryService {
  private histories: Map<string, TerminalHistory> = new Map();
  private maxHistoryPerTerminal = 50; // Keep last 50 command executions per terminal

  // Initialize a new terminal session
  initializeTerminal(terminalId: string) {
    this.histories.set(terminalId, {
      terminalId,
      executions: [],
      outputBuffer: ''
    });
  }

  // Remove terminal session
  removeTerminal(terminalId: string) {
    this.histories.delete(terminalId);
  }

  // Record a command being executed
  recordCommand(terminalId: string, command: string, workingDirectory?: string) {
    const history = this.histories.get(terminalId);
    if (!history) return;

    // If there was a previous command with output, finalize it
    if (history.currentCommand && history.outputBuffer) {
      this.finalizeCurrentExecution(terminalId);
    }

    // Start tracking new command
    history.currentCommand = command.trim();
    history.currentOutput = '';
    history.outputBuffer = '';
    history.workingDirectory = workingDirectory;

    console.log(`[CommandHistory] Recorded command: "${command}" for terminal ${terminalId}`);
  }

  // Add output data for the current command
  addOutput(terminalId: string, output: string) {
    const history = this.histories.get(terminalId);
    if (!history) return;

    // Clean the output to remove ANSI escape codes and control sequences
    const cleanOutput = this.stripAnsiCodes(output);
    
    // Try to detect command from terminal output (fallback if keystroke detection missed it)
    this.tryDetectCommandFromOutput(history, cleanOutput);

    // Only add to buffer if we have a current command and this doesn't look like a command line
    if (history.currentCommand && !this.looksLikeCommandLine(cleanOutput)) {
      // Skip empty output or just control sequences
      if (cleanOutput.trim()) {
        history.outputBuffer += cleanOutput;
        console.log(`[CommandHistory] Added output for terminal ${terminalId}: "${cleanOutput.substring(0, 50)}..."`);
      }
    }
  }

  // Try to detect commands from terminal output (as backup to keystroke detection)
  private tryDetectCommandFromOutput(history: TerminalHistory, cleanOutput: string) {
    // Look for command patterns in output (e.g., prompt + command)
    const commandPatterns = [
      // Standard Unix prompts: $ command, # command, > command
      /(?:^|\n)[^$#>]*[$#>]\s*(.+)$/m,
      // PowerShell prompts: PS path> command
      /(?:^|\n)PS\s+[^>]*>\s*(.+)$/m,
      // Generic prompt patterns
      /(?:^|\n)[^:]*:\s*[^$#>]*[$#>]\s*(.+)$/m
    ];

    for (const pattern of commandPatterns) {
      const match = cleanOutput.match(pattern);
      if (match && match[1]) {
        const potentialCommand = match[1].trim();
        
        // Skip if this looks like directory output or common non-command patterns
        if (!this.isCommandLike(potentialCommand) || potentialCommand === history.currentCommand) {
          continue;
        }

        // If we found a different command, finalize previous one and start new one
        if (history.currentCommand && history.currentCommand !== potentialCommand) {
          this.finalizeCurrentExecution(history.terminalId);
        }

        if (!history.currentCommand) {
          console.log(`[CommandHistory] Detected command from output: "${potentialCommand}"`);
          history.currentCommand = potentialCommand;
          history.outputBuffer = '';
        }
        break;
      }
    }
  }

  // Check if text looks like a command rather than directory listing or other output
  private isCommandLike(text: string): boolean {
    // Skip common non-command patterns
    const nonCommandPatterns = [
      /^[A-Z][a-z]+$/,  // Single capitalized words (like directory names)
      /^[0-9\s-]+$/,     // Just numbers and spaces
      /^[.]+$/,          // Just dots
      /^\s*$/,           // Just whitespace
      /^(ls|dir)\s*$/    // Bare ls/dir without args (usually just output)
    ];

    for (const pattern of nonCommandPatterns) {
      if (pattern.test(text)) {
        return false;
      }
    }

    // Must contain alphanumeric characters and reasonable command structure
    return /[a-zA-Z]/.test(text) && text.length < 200;
  }

  // Check if output looks like a command line (should not be added to output buffer)
  private looksLikeCommandLine(cleanOutput: string): boolean {
    const commandLinePatterns = [
      /[$#>]\s*\w/,  // Contains prompt characters followed by word
      /^PS\s+.*>\s*\w/,  // PowerShell prompt
      /^\s*[a-zA-Z][a-zA-Z0-9_-]*\s+/  // Starts with command-like word
    ];

    return commandLinePatterns.some(pattern => pattern.test(cleanOutput));
  }

  // Clean ANSI escape codes and control sequences
  private stripAnsiCodes(text: string): string {
    return text
      // Remove ANSI escape sequences
      .replace(/\x1b\[[0-9;]*[a-zA-Z]/g, '')
      .replace(/\x1b\[[0-9;]*m/g, '')
      // Remove specific control sequences like [?2004l (bracketed paste mode)
      .replace(/\[\?[0-9]+[lh]/g, '')
      .replace(/\x1b\[\?[0-9]+[lh]/g, '')
      // Remove other control characters and sequences
      .replace(/\x1b\[[?0-9;]*[hlHLJKm]/g, '')
      .replace(/\x1b\[[@-Z\\-_]/g, '')
      // Remove carriage returns and normalize line endings
      .replace(/\r\n/g, '\n')
      .replace(/\r/g, '\n')
      // Remove null characters and other control chars
      .replace(/\x00/g, '')
      .replace(/[\x01-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '');
  }

  // Finalize the current command execution (when a new command starts or terminal closes)
  finalizeCurrentExecution(terminalId: string, exitCode?: number) {
    const history = this.histories.get(terminalId);
    if (!history || !history.currentCommand) return;

    const execution: CommandExecution = {
      id: `${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      terminalId,
      command: history.currentCommand,
      output: history.outputBuffer.trim(),
      timestamp: new Date(),
      workingDirectory: history.workingDirectory,
      exitCode
    };

    history.executions.push(execution);

    // Limit history size
    if (history.executions.length > this.maxHistoryPerTerminal) {
      history.executions = history.executions.slice(-this.maxHistoryPerTerminal);
    }

    console.log(`[CommandHistory] Finalized execution: "${execution.command}" -> "${execution.output.substring(0, 50)}..."`);

    // Clear current command tracking
    history.currentCommand = undefined;
    history.outputBuffer = '';
  }

  // Get the last command and its output
  getLastExecution(terminalId: string): CommandExecution | null {
    const history = this.histories.get(terminalId);
    if (!history) return null;

    // Check if there's a current command in progress
    if (history.currentCommand && history.outputBuffer) {
      return {
        id: 'current',
        terminalId,
        command: history.currentCommand,
        output: history.outputBuffer.trim(),
        timestamp: new Date(),
        workingDirectory: history.workingDirectory
      };
    }

    // Return the most recent completed execution
    if (history.executions.length > 0) {
      return history.executions[history.executions.length - 1];
    }

    return null;
  }

  // Get the last N executions
  getRecentExecutions(terminalId: string, count: number = 5): CommandExecution[] {
    const history = this.histories.get(terminalId);
    if (!history) return [];

    const executions = [...history.executions];

    // Include current command if in progress
    if (history.currentCommand && history.outputBuffer) {
      executions.push({
        id: 'current',
        terminalId,
        command: history.currentCommand,
        output: history.outputBuffer.trim(),
        timestamp: new Date(),
        workingDirectory: history.workingDirectory
      });
    }

    return executions.slice(-count);
  }

  // Get formatted command and output for AI analysis
  getLastCommandAndOutput(terminalId: string): { command: string | null, output: string | null } {
    const lastExecution = this.getLastExecution(terminalId);
    
    if (!lastExecution) {
      return { command: null, output: null };
    }

    return {
      command: lastExecution.command,
      output: lastExecution.output || null
    };
  }

  // Get all executions for a terminal (for debugging or advanced analysis)
  getAllExecutions(terminalId: string): CommandExecution[] {
    const history = this.histories.get(terminalId);
    return history ? [...history.executions] : [];
  }

  // Clear history for a terminal
  clearHistory(terminalId: string) {
    const history = this.histories.get(terminalId);
    if (history) {
      history.executions = [];
      history.currentCommand = undefined;
      history.outputBuffer = '';
    }
  }

  // Reset current command buffer (useful for testing or manual cleanup)
  resetCurrentCommand(terminalId: string) {
    const history = this.histories.get(terminalId);
    if (history) {
      if (history.currentCommand) {
        console.log(`[CommandHistory] Manually resetting command buffer for terminal ${terminalId}`);
        history.currentCommand = undefined;
        history.outputBuffer = '';
      }
    }
  }

  // Get summary for debugging
  getDebugSummary(): string {
    const summaries = Array.from(this.histories.entries()).map(([terminalId, history]) => {
      const lastExecution = this.getLastExecution(terminalId);
      return `Terminal ${terminalId}: ${history.executions.length} executions, last: ${lastExecution?.command || 'none'}`;
    });

    return summaries.join('\n');
  }
}

export const commandHistoryService = new CommandHistoryService();
