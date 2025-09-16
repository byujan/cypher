interface CommandExecution {
  id: string;
  command: string;
  output: string;
  timestamp: Date;
  terminalId: string;
}

interface TerminalStack {
  terminalId: string;
  stack: CommandExecution[];
  currentCommand?: string;
  currentOutput: string;
  isCapturingOutput: boolean;
}

class CommandStackService {
  private stacks: Map<string, TerminalStack> = new Map();
  private maxStackSize = 20; // Keep last 20 command executions per terminal

  // Initialize a new terminal
  initializeTerminal(terminalId: string) {
    this.stacks.set(terminalId, {
      terminalId,
      stack: [],
      currentOutput: '',
      isCapturingOutput: false
    });
    console.log(`[CommandStack] Initialized terminal ${terminalId}`);
  }

  // Remove terminal
  removeTerminal(terminalId: string) {
    this.stacks.delete(terminalId);
    console.log(`[CommandStack] Removed terminal ${terminalId}`);
  }

  // Start a new command execution
  startCommand(terminalId: string, command: string) {
    const stack = this.stacks.get(terminalId);
    if (!stack) return;

    // If we were capturing a previous command, finalize it first
    if (stack.currentCommand) {
      this.finalizeCurrentCommand(terminalId);
    }

    // Start new command
    stack.currentCommand = command.trim();
    stack.currentOutput = '';
    stack.isCapturingOutput = true;

    console.log(`[CommandStack] Started command: "${command}" for terminal ${terminalId}`);
  }

  // Add output to the current command
  addOutput(terminalId: string, output: string) {
    const stack = this.stacks.get(terminalId);
    if (!stack || !stack.isCapturingOutput || !stack.currentCommand) {
      return;
    }

    // Clean the output
    const cleanOutput = this.cleanOutput(output);
    
    // Only add meaningful output (skip empty lines, control sequences, and command prompts)
    if (cleanOutput.trim() && !this.isCommandPrompt(cleanOutput)) {
      stack.currentOutput += cleanOutput;
      console.log(`[CommandStack] Added output (${cleanOutput.length} chars) to command "${stack.currentCommand}"`);
    }
  }

  // Finalize the current command and push to stack
  finalizeCurrentCommand(terminalId: string) {
    const stack = this.stacks.get(terminalId);
    if (!stack || !stack.currentCommand) return;

    // Clean up the output by removing any remaining prompt lines
    const cleanedOutput = this.removePromptLines(stack.currentOutput.trim());

    const execution: CommandExecution = {
      id: `${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      command: stack.currentCommand,
      output: cleanedOutput,
      timestamp: new Date(),
      terminalId
    };

    // Push to stack
    stack.stack.push(execution);

    // Limit stack size
    if (stack.stack.length > this.maxStackSize) {
      stack.stack = stack.stack.slice(-this.maxStackSize);
    }

    console.log(`[CommandStack] Finalized command: "${execution.command}" with ${execution.output.length} chars output`);

    // Reset current command tracking
    stack.currentCommand = undefined;
    stack.currentOutput = '';
    stack.isCapturingOutput = false;
  }

  // Remove prompt lines from multi-line output
  private removePromptLines(output: string): string {
    const lines = output.split('\n');
    const cleanedLines = lines.filter(line => {
      const trimmed = line.trim();
      return trimmed.length > 0 && !this.isCommandPrompt(line);
    });
    return cleanedLines.join('\n');
  }

  // Get the top of the stack (most recent command execution)
  getTopOfStack(terminalId: string): CommandExecution | null {
    const stack = this.stacks.get(terminalId);
    if (!stack) return null;

    // If there's a command in progress, return it as current
    if (stack.currentCommand && stack.currentOutput.trim()) {
      return {
        id: 'current',
        command: stack.currentCommand,
        output: stack.currentOutput.trim(),
        timestamp: new Date(),
        terminalId
      };
    }

    // Otherwise return the most recent completed command
    if (stack.stack.length > 0) {
      return stack.stack[stack.stack.length - 1];
    }

    return null;
  }

  // Get recent command executions from the stack
  getRecentExecutions(terminalId: string, count: number = 5): CommandExecution[] {
    const stack = this.stacks.get(terminalId);
    if (!stack) return [];

    const executions = [...stack.stack];

    // Include current command if in progress
    if (stack.currentCommand && stack.currentOutput.trim()) {
      executions.push({
        id: 'current',
        command: stack.currentCommand,
        output: stack.currentOutput.trim(),
        timestamp: new Date(),
        terminalId
      });
    }

    return executions.slice(-count);
  }

  // Clean output by removing ANSI codes and control sequences
  private cleanOutput(text: string): string {
    return text
      // Remove ANSI escape sequences
      .replace(/\x1b\[[0-9;]*[a-zA-Z]/g, '')
      .replace(/\x1b\[[0-9;]*m/g, '')
      // Remove specific control sequences like [?2004l (bracketed paste mode)
      .replace(/\[\?[0-9]+[lh]/g, '')
      .replace(/\x1b\[\?[0-9]+[lh]/g, '')
      // Remove other control characters
      .replace(/\x1b\[[@-Z\\-_]/g, '')
      .replace(/\[m/g, '') // Remove isolated [m sequences
      // Normalize line endings
      .replace(/\r\n/g, '\n')
      .replace(/\r/g, '\n')
      // Remove null and other control characters
      .replace(/\x00/g, '')
      .replace(/[\x01-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '');
  }

  // Check if output contains command prompt patterns (should not be added to output)
  private isCommandPrompt(cleanOutput: string): boolean {
    const trimmed = cleanOutput.trim();
    const promptPatterns = [
      /[$#>%]\s*$/,  // Ends with prompt characters (including %)
      /^PS\s+.*>\s*$/,  // PowerShell prompt
      /^\s*[a-zA-Z]:\\.+>\s*$/,  // Windows path prompt
      /^[a-zA-Z0-9_-]+@[a-zA-Z0-9_-]+.*[$#>%]\s*$/,  // user@host prompts like "peter@Mac ~ %"
      /^[a-zA-Z0-9_-]+@[a-zA-Z0-9_-]+\s+[~\/].*[$#>%]\s*$/,  // user@host path prompts
      /^\s*[~\/][^$#>%]*[$#>%]\s*$/,  // Simple path prompts
      /^\s*➜\s+.*$/,  // Oh My Zsh arrow prompts
      /^\s*❯\s+.*$/   // Modern shell prompts
    ];

    return promptPatterns.some(pattern => pattern.test(trimmed));
  }

  // Manually stop capturing output (useful for commands that don't have clear end)
  stopCapturing(terminalId: string) {
    const stack = this.stacks.get(terminalId);
    if (stack && stack.isCapturingOutput) {
      this.finalizeCurrentCommand(terminalId);
      console.log(`[CommandStack] Manually stopped capturing for terminal ${terminalId}`);
    }
  }

  // Clear all executions for a terminal
  clearStack(terminalId: string) {
    const stack = this.stacks.get(terminalId);
    if (stack) {
      stack.stack = [];
      stack.currentCommand = undefined;
      stack.currentOutput = '';
      stack.isCapturingOutput = false;
      console.log(`[CommandStack] Cleared stack for terminal ${terminalId}`);
    }
  }

  // Get debug information
  getDebugInfo(terminalId: string): string {
    const stack = this.stacks.get(terminalId);
    if (!stack) return `No stack found for terminal ${terminalId}`;

    const topExecution = this.getTopOfStack(terminalId);
    const recentExecutions = this.getRecentExecutions(terminalId, 3);

    let debug = `=== Command Stack Debug for Terminal ${terminalId} ===\n\n`;
    debug += `Stack Size: ${stack.stack.length}\n`;
    debug += `Currently Capturing: ${stack.isCapturingOutput}\n`;
    debug += `Current Command: ${stack.currentCommand || 'none'}\n`;
    debug += `Current Output Length: ${stack.currentOutput.length}\n\n`;

    if (topExecution) {
      debug += `Top of Stack:\n`;
      debug += `  Command: "${topExecution.command}"\n`;
      debug += `  Output Length: ${topExecution.output.length}\n`;
      debug += `  Output Preview: "${topExecution.output.substring(0, 150)}${topExecution.output.length > 150 ? '...' : ''}"\n\n`;
    }

    debug += `Recent Executions:\n`;
    recentExecutions.forEach((exec, index) => {
      debug += `${index + 1}. "${exec.command}" (${exec.output.length} chars)\n`;
    });

    return debug;
  }

  // Get summary for all terminals
  getGlobalSummary(): string {
    const summaries = Array.from(this.stacks.entries()).map(([terminalId, stack]) => {
      const top = this.getTopOfStack(terminalId);
      return `Terminal ${terminalId}: ${stack.stack.length} executions, top: ${top?.command || 'none'}`;
    });

    return summaries.join('\n');
  }
}

export const commandStackService = new CommandStackService();
