import { aiService } from './aiService';
import { commandStackService } from './commandStackService';

export interface AgentCommand {
  command: string;
  explanation: string;
  category: 'file-ops' | 'network' | 'system' | 'security' | 'navigation' | 'text' | 'other';
  requiresConfirmation: boolean;
}

export interface TerminalContext {
  currentDirectory: string;
  shell: string;
  platform: string;
  homeDirectory: string;
  recentCommands: string[];
  availableDirectories: string[];
}

class AgentService {
  private readonly systemPrompt = `You are a cybersecurity terminal agent. Convert natural language requests into precise terminal commands.

CRITICAL RULES:
1. Output ONLY valid JSON in this exact format:
{
  "command": "exact terminal command",
  "explanation": "brief explanation of what this command does",
  "category": "file-ops|network|system|security|navigation|text|other",
  "requiresConfirmation": true/false
}

2. Commands should be:
   - Safe and non-destructive by default
   - Appropriate for cybersecurity workflows
   - Compatible with the detected shell and platform
   - Single commands (no pipes or complex chains unless necessary)
   - Context-aware using provided terminal information

3. CONTEXT AWARENESS - Use provided context for:
   - Current directory for relative vs absolute paths
   - Shell type for shell-specific commands (bash, zsh, PowerShell, etc.)
   - Platform for OS-specific commands (macOS, Linux, Windows)
   - Home directory for ~ expansion
   - Available directories for navigation suggestions

4. NAVIGATION RULES:
   - If user wants to go to a directory that exists in current directory, use relative path
   - If directory is not in current location, use absolute path from home (~/) or root (/)
   - Consider common directories: Desktop, Documents, Downloads, etc.
   - Use shell-appropriate commands (cd for Unix, Set-Location for PowerShell)

5. Set requiresConfirmation to true for:
   - Commands that modify/delete files
   - Network operations that could affect systems
   - System configuration changes
   - Navigation to system directories
   - Any potentially dangerous operations

6. Shell-specific adaptations:
   - bash/zsh: Standard Unix commands
   - PowerShell: Use PowerShell cmdlets when appropriate
   - cmd: Use Windows commands when appropriate

Examples with context:
Context: {"currentDirectory": "/Users/john", "shell": "zsh", "platform": "darwin"}
Request: "go to Desktop"
Response: {"command": "cd Desktop", "explanation": "Change to Desktop directory (relative path)", "category": "navigation", "requiresConfirmation": false}

Context: {"currentDirectory": "/etc", "shell": "bash", "platform": "linux"}
Request: "go to Desktop"
Response: {"command": "cd ~/Desktop", "explanation": "Change to Desktop directory using absolute path from home", "category": "navigation", "requiresConfirmation": false}

Convert this request to a terminal command:`;

  async generateCommand(userRequest: string, terminalId?: string): Promise<AgentCommand> {
    console.log('[AgentService] Generating command for request:', userRequest);
    
    try {
      // Gather terminal context silently in background
      const context = await this.gatherTerminalContext(terminalId);
      console.log('[AgentService] Terminal context:', context);
      
      const prompt = `${this.systemPrompt}

CURRENT CONTEXT:
${JSON.stringify(context, null, 2)}

Request: "${userRequest}"`;
      
      // Use the existing AI service to generate the command
      const response = await this.callAIService(prompt);
      
      // Parse the JSON response
      const parsed = this.parseAIResponse(response);
      console.log('[AgentService] Parsed command:', parsed);
      
      return parsed;
    } catch (error) {
      console.error('[AgentService] Error generating command:', error);
      
      // Fallback response for errors
      return {
        command: 'echo "Error: Could not generate command. Check console for details."',
        explanation: `Error: ${error instanceof Error ? error.message : 'Unknown error'}`,
        category: 'other',
        requiresConfirmation: false
      };
    }
  }

  private async gatherTerminalContext(terminalId?: string): Promise<TerminalContext> {
    const context: TerminalContext = {
      currentDirectory: 'unknown',
      shell: 'unknown',
      platform: 'unknown',
      homeDirectory: 'unknown',
      recentCommands: [],
      availableDirectories: []
    };

    if (!terminalId) {
      return context;
    }

    try {
      // Get recent commands from command stack (silently)
      const debugInfo = commandStackService.getDebugInfo(terminalId);
      if (debugInfo && debugInfo.stack.length > 0) {
        context.recentCommands = debugInfo.stack
          .slice(-5) // Last 5 commands
          .map(cmd => cmd.command);
      }

      // Get platform from window
      if (window.electronAPI) {
        context.platform = await window.electronAPI.getPlatform();
      }

      // Use fallback values instead of executing commands in terminal
      context.currentDirectory = this.getFallbackContextValue('pwd') || 'unknown';
      context.shell = this.getFallbackContextValue('echo $SHELL') || 'unknown';
      context.homeDirectory = this.getFallbackContextValue('echo $HOME') || 'unknown';
      
      // Don't try to list directories - this would require terminal execution
      context.availableDirectories = [];

    } catch (error) {
      console.error('Error gathering terminal context:', error);
    }

    return context;
  }

  private async executeContextCommand(command: string, terminalId: string): Promise<string | null> {
    try {
      // First, try to get this info from recent command outputs
      const debugInfo = commandStackService.getDebugInfo(terminalId);
      if (debugInfo && debugInfo.stack.length > 0) {
        // Look for recent pwd, echo $SHELL, etc. commands in the stack
        const recentCommand = debugInfo.stack
          .slice()
          .reverse()
          .find(cmd => cmd.command.includes(command.split(' ')[0]));
        
        if (recentCommand && recentCommand.output) {
          return recentCommand.output;
        }
      }

      // If not found in recent commands, we'll need to execute it
      // This would require terminal integration - for now return fallback values
      return this.getFallbackContextValue(command);
      
    } catch (error) {
      console.error('Error executing context command:', error);
      return null;
    }
  }

  private getFallbackContextValue(command: string): string | null {
    // Provide reasonable fallbacks based on common patterns and platform
    if (command.includes('pwd')) {
      // Try to extract from navigator and platform
      if (typeof navigator !== 'undefined') {
        const userAgent = navigator.userAgent;
        if (userAgent.includes('Win')) {
          return 'C:\\Users\\user';
        } else if (userAgent.includes('Mac')) {
          return '/Users/user';
        } else {
          return '/home/user';
        }
      }
      return '/home/user';
    }
    
    if (command.includes('$SHELL')) {
      // Default shell based on platform
      if (typeof navigator !== 'undefined') {
        const userAgent = navigator.userAgent;
        if (userAgent.includes('Win')) {
          return 'PowerShell'; // or 'cmd'
        } else if (userAgent.includes('Mac')) {
          return '/bin/zsh';
        } else {
          return '/bin/bash';
        }
      }
      return '/bin/bash';
    }
    
    if (command.includes('$HOME')) {
      // Default home directory based on platform
      if (typeof navigator !== 'undefined') {
        const userAgent = navigator.userAgent;
        if (userAgent.includes('Win')) {
          return 'C:\\Users\\user';
        } else if (userAgent.includes('Mac')) {
          return '/Users/user';
        } else {
          return '/home/user';
        }
      }
      return '/home/user';
    }
    
    return null;
  }

  // Context gathering is now done silently using fallback values
  // No more terminal command execution for context gathering

  private parseDirectoriesFromLs(lsOutput: string): string[] {
    const directories: string[] = [];
    const lines = lsOutput.split('\n');
    
    for (const line of lines) {
      // Parse ls -la output to find directories (lines starting with 'd')
      if (line.startsWith('d') && line.length > 10) {
        const parts = line.split(/\s+/);
        if (parts.length >= 9) {
          const dirName = parts.slice(8).join(' ');
          if (dirName && dirName !== '.' && dirName !== '..') {
            directories.push(dirName);
          }
        }
      }
    }
    
    return directories;
  }

  private async callAIService(prompt: string): Promise<string> {
    console.log('[AgentService] Making LLM request with prompt:', prompt.substring(0, 200) + '...');
    
    // Use the existing AI service's sendToOllama method
    if (aiService.useOllama) {
      try {
        const response = await fetch('http://localhost:11434/api/generate', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            model: 'llama3.2', // Agent service uses its own model selection
            prompt: prompt,
            stream: false,
            options: {
              temperature: 0.1, // Low temperature for more consistent JSON output
              top_p: 0.9,
              max_tokens: 200
            }
          })
        });

        if (!response.ok) {
          const errorText = await response.text();
          console.error('[AgentService] Ollama API error:', response.status, errorText);
          throw new Error(`Ollama API error: ${response.status} - ${errorText}`);
        }

        const data = await response.json();
        console.log('[AgentService] LLM response:', data.response);
        return data.response || '';
      } catch (error) {
        console.error('[AgentService] Error calling Ollama:', error);
        throw error;
      }
    } else {
      throw new Error('Agent mode requires Ollama to be available');
    }
  }

  private parseAIResponse(response: string): AgentCommand {
    console.log('[AgentService] Parsing AI response:', response);
    
    try {
      // Clean up the response - sometimes LLMs add extra text
      const cleanResponse = response.trim();
      
      // Try multiple JSON extraction methods
      let jsonText = '';
      
      // Method 1: Look for JSON object
      const jsonMatch = cleanResponse.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        jsonText = jsonMatch[0];
      } else {
        // Method 2: Look for JSON array
        const arrayMatch = cleanResponse.match(/\[[\s\S]*\]/);
        if (arrayMatch) {
          jsonText = arrayMatch[0];
        } else {
          // Method 3: Try to find JSON-like structure
          const lines = cleanResponse.split('\n');
          for (const line of lines) {
            if (line.trim().startsWith('{') && line.trim().includes('"command"')) {
              jsonText = line.trim();
              break;
            }
          }
        }
      }
      
      if (!jsonText) {
        throw new Error('No JSON found in response');
      }

      console.log('[AgentService] Extracted JSON:', jsonText);
      const parsed = JSON.parse(jsonText);

      // Validate required fields
      if (!parsed.command || !parsed.explanation || !parsed.category) {
        throw new Error('Missing required fields in response');
      }

      const result = {
        command: parsed.command.trim(),
        explanation: parsed.explanation.trim(),
        category: parsed.category,
        requiresConfirmation: parsed.requiresConfirmation || false
      };
      
      console.log('[AgentService] Successfully parsed command:', result);
      return result;

    } catch (error) {
      console.error('[AgentService] Error parsing AI response:', error);
      console.log('[AgentService] Raw response:', response);
      
      // Fallback parsing for common patterns
      return this.fallbackParsing(response);
    }
  }

  private fallbackParsing(response: string): AgentCommand {
    console.log('[AgentService] Using fallback parsing for response:', response);
    
    // Try to extract command from the response even if it's not JSON
    const lower = response.toLowerCase();
    
    // Look for common command patterns in the response
    const commandPatterns = [
      { pattern: /command[:\s]*["']?([^"'\n]+)["']?/i, name: 'command' },
      { pattern: /cd\s+([^\s\n]+)/i, name: 'cd' },
      { pattern: /ls\s+([^\s\n]*)/i, name: 'ls' },
      { pattern: /pwd/i, name: 'pwd' },
      { pattern: /ps\s+([^\s\n]*)/i, name: 'ps' },
      { pattern: /nmap\s+([^\s\n]*)/i, name: 'nmap' },
      { pattern: /netstat\s+([^\s\n]*)/i, name: 'netstat' },
      { pattern: /grep\s+([^\s\n]*)/i, name: 'grep' },
      { pattern: /find\s+([^\s\n]*)/i, name: 'find' },
      { pattern: /cat\s+([^\s\n]*)/i, name: 'cat' },
      { pattern: /head\s+([^\s\n]*)/i, name: 'head' },
      { pattern: /tail\s+([^\s\n]*)/i, name: 'tail' }
    ];
    
    for (const { pattern, name } of commandPatterns) {
      const match = response.match(pattern);
      if (match) {
        const command = match[0].trim();
        return {
          command: command,
          explanation: `Extracted command from LLM response: ${command}`,
          category: this.categorizeCommand(name),
          requiresConfirmation: this.requiresConfirmation(command)
        };
      }
    }
    
    // If no specific command found, try to be more helpful
    if (lower.includes('list') || lower.includes('show files') || lower.includes('directory contents')) {
      return {
        command: 'ls -la',
        explanation: 'List files and directories with detailed information',
        category: 'file-ops',
        requiresConfirmation: false
      };
    }
    
    if (lower.includes('current directory') || lower.includes('where am i') || lower.includes('pwd')) {
      return {
        command: 'pwd',
        explanation: 'Show current working directory path',
        category: 'navigation',
        requiresConfirmation: false
      };
    }
    
    if (lower.includes('process') || lower.includes('running programs') || lower.includes('ps')) {
      return {
        command: 'ps aux',
        explanation: 'List all running processes',
        category: 'system',
        requiresConfirmation: false
      };
    }

    // Default fallback - don't assume ls -la
    return {
      command: 'echo "LLM response could not be parsed. Please try rephrasing your request."',
      explanation: 'Could not parse the LLM response into a specific command',
      category: 'other',
      requiresConfirmation: false
    };
  }
  
  private categorizeCommand(commandName: string): 'file-ops' | 'network' | 'system' | 'security' | 'navigation' | 'text' | 'other' {
    const categories = {
      'cd': 'navigation',
      'pwd': 'navigation',
      'ls': 'file-ops',
      'cat': 'file-ops',
      'head': 'file-ops',
      'tail': 'file-ops',
      'find': 'file-ops',
      'ps': 'system',
      'nmap': 'security',
      'netstat': 'network',
      'grep': 'text'
    };
    return categories[commandName] || 'other';
  }
  
  private requiresConfirmation(command: string): boolean {
    const dangerousPatterns = [
      /rm\s+/,
      /del\s+/,
      /delete\s+/,
      /format\s+/,
      /mkfs\s+/,
      /dd\s+/,
      /shutdown/,
      /reboot/,
      /halt/,
      /kill\s+-9/,
      /sudo\s+rm/,
      /sudo\s+del/
    ];
    
    return dangerousPatterns.some(pattern => pattern.test(command));
  }

  // Helper method to check if agent mode should be available
  isAvailable(): boolean {
    return aiService.useOllama;
  }

  // Get list of example commands users can try
  getExampleCommands(): string[] {
    return [
      "List all files in current directory",
      "Show current working directory", 
      "Check running processes",
      "Show disk usage",
      "Display network connections",
      "Check system uptime",
      "Show environment variables",
      "List open ports",
      "Check memory usage",
      "Show last login attempts"
    ];
  }
}

export const agentService = new AgentService();
