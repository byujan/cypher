import OpenAI from 'openai';
import { terminalContextService } from './terminalContextService';
import { commandHistoryService } from './commandHistoryService';
import { commandStackService } from './commandStackService';

class AIService {
  private openai: OpenAI | null = null;
  private ollamaEndpoint: string = 'http://localhost:11434';
  private useOllama: boolean = true;
  private conversationHistory: Array<{ role: 'user' | 'assistant'; content: string }> = [];
  private currentModel: string = 'llama3.2'; // Default fallback

  constructor() {
    this.loadSettings();
    // Initialize with Ollama by default
    this.initializeOllama();
    // Initialize model detection
    this.initializeModel();
  }

  private async loadSettings() {
    try {
      const response = await fetch('http://localhost:3001/api/settings');
      if (response.ok) {
        const settings = await response.json();
        if (settings.openaiApiKey) {
          this.setApiKey(settings.openaiApiKey);
        }
        if (settings.ollamaEndpoint) {
          this.ollamaEndpoint = settings.ollamaEndpoint;
        }
        if (settings.useOllama !== undefined) {
          this.useOllama = settings.useOllama;
        }
      }
    } catch (error) {
      console.error('Failed to load settings:', error);
    }
  }

  private initializeOllama() {
    // Set up Ollama connection
    this.useOllama = true;
    console.log('AI Service initialized with Ollama');
  }

  private async initializeModel() {
    try {
      await this.getCurrentModel();
      console.log('AI Service model initialized:', this.currentModel);
    } catch (error) {
      console.log('AI Service using fallback model:', this.currentModel);
    }
  }

  setApiKey(apiKey: string) {
    if (apiKey) {
      this.openai = new OpenAI({
        apiKey: apiKey,
        dangerouslyAllowBrowser: true // Note: In production, API calls should go through backend
      });
    } else {
      this.openai = null;
    }
  }

  // Add message to conversation history
  addToConversation(role: 'user' | 'assistant', content: string) {
    this.conversationHistory.push({ role, content });
    
    // Keep only last 20 messages to prevent context from getting too long
    if (this.conversationHistory.length > 20) {
      this.conversationHistory = this.conversationHistory.slice(-20);
    }
  }

  // Clear conversation history
  clearConversation() {
    this.conversationHistory = [];
  }

  // Public method to clear conversation history (for UI)
  public clearChatHistory() {
    this.clearConversation();
  }

  // Get conversation history for context
  private getConversationContext(): string {
    if (this.conversationHistory.length === 0) return '';
    
    return this.conversationHistory
      .map(msg => `${msg.role === 'user' ? 'User' : 'Assistant'}: ${msg.content}`)
      .join('\n\n');
  }

  // Public method to get conversation history
  getConversationHistory() {
    return [...this.conversationHistory];
  }

  // Public method to check if conversation has history
  hasConversationHistory(): boolean {
    return this.conversationHistory.length > 0;
  }

  // Get the current Ollama model being used
  async getCurrentModel(): Promise<string> {
    if (!this.useOllama) {
      return 'OpenAI';
    }

    try {
      const response = await fetch(`${this.ollamaEndpoint}/api/tags`);
      if (!response.ok) {
        throw new Error(`Failed to fetch models: ${response.status}`);
      }

      const data = await response.json();
      if (data.models && data.models.length > 0) {
        // Update internal model and return the first available model
        this.currentModel = data.models[0].name || 'llama3.2';
        return this.currentModel;
      }
      
      return 'No Models Available';
    } catch (error) {
      console.error('Error fetching Ollama model:', error);
      return 'Model Unknown';
    }
  }

  async sendMessage(message: string, context?: string): Promise<string> {
    // Add user message to conversation history
    this.addToConversation('user', message);
    
    if (this.useOllama) {
      const response = await this.sendToOllama(message, context);
      // Add assistant response to conversation history
      this.addToConversation('assistant', response);
      return response;
    } else if (!this.openai) {
      throw new Error('OpenAI API key not configured. Please set your API key in settings.');
    }

    try {
      const systemPrompt = this.getCybersecuritySystemPrompt();
      const messages: any[] = [
        { role: 'system', content: systemPrompt }
      ];

      if (context) {
        messages.push({ role: 'user', content: `Context: ${context}` });
      }

      messages.push({ role: 'user', content: message });

      const completion = await this.openai.chat.completions.create({
        model: 'gpt-4',
        messages: messages,
        max_tokens: 1000,
        temperature: 0.7,
      });

      const response = completion.choices[0]?.message?.content;
      if (!response) {
        throw new Error('No response from AI service');
      }

      // Add assistant response to conversation history
      this.addToConversation('assistant', response);
      return response;
    } catch (error) {
      console.error('OpenAI API error:', error);
      if (error instanceof Error) {
        throw new Error(`AI service error: ${error.message}`);
      }
      throw new Error('Unknown AI service error');
    }
  }

  async *sendMessageStream(message: string, context?: string, terminalId?: string, abortController?: AbortController): AsyncGenerator<string, void, unknown> {
    // Add user message to conversation history
    this.addToConversation('user', message);
    
    // Handle special terminal analysis contexts
    if (context?.startsWith('terminal-analyze:')) {
      const targetTerminalId = context.split(':')[1];
      const analysisResponse = await this.analyzeCommandOutput(targetTerminalId);
      // Add assistant response to conversation history
      this.addToConversation('assistant', analysisResponse);
      // Stream the response word by word for smooth display
      const words = analysisResponse.split(' ');
      for (const word of words) {
        if (abortController?.signal.aborted) break;
        yield word + ' ';
        await new Promise(resolve => setTimeout(resolve, 30)); // Small delay for streaming effect
      }
      return;
    }
    
    if (context?.startsWith('terminal-explain:')) {
      const targetTerminalId = context.split(':')[1];
      const explainResponse = await this.explainLastCommand(targetTerminalId);
      // Add assistant response to conversation history
      this.addToConversation('assistant', explainResponse);
      // Stream the response word by word for smooth display
      const words = explainResponse.split(' words');
      for (const word of words) {
        if (abortController?.signal.aborted) break;
        yield word + ' ';
        await new Promise(resolve => setTimeout(resolve, 30)); // Small delay for streaming effect
      }
      return;
    }
    
    if (context === 'no-command-found') {
      const response = "I need to see a command execution to analyze. Try running a command first.";
      this.addToConversation('assistant', response);
      yield response;
      return;
    }

    // Auto-detect terminal context if we have terminal awareness
    let enrichedContext = context || '';
    
    if (terminalId) {
      const terminalContext = terminalContextService.getRecentContext(terminalId, 10);
      enrichedContext = terminalContext + (context ? `\n\n${context}` : '');
    }
    
    if (this.useOllama) {
      // For streaming, we need to collect the full response to add to history
      let fullResponse = '';
      yield* this.sendToOllamaStreamWithHistory(message, enrichedContext, abortController, (chunk: string) => {
        fullResponse += chunk;
      });
      // Add the complete response to conversation history
      if (fullResponse.trim()) {
        this.addToConversation('assistant', fullResponse.trim());
      }
    } else if (!this.openai) {
      throw new Error('OpenAI API key not configured. Please set your API key in settings.');
    } else {
      yield* this.sendToOpenAIStream(message, enrichedContext, abortController);
    }
  }

  private async *sendToOpenAIStream(message: string, context?: string, abortController?: AbortController): AsyncGenerator<string, void, unknown> {
    try {
      const systemPrompt = this.getCybersecuritySystemPrompt();
      const messages: any[] = [
        { role: 'system', content: systemPrompt }
      ];

      if (context) {
        messages.push({ role: 'user', content: `Context: ${context}` });
      }

      messages.push({ role: 'user', content: message });

      const stream = await this.openai!.chat.completions.create({
        model: 'gpt-4',
        messages: messages,
        max_tokens: 1000,
        temperature: 0.7,
        stream: true,
      }, abortController ? { signal: abortController.signal } : {});

      for await (const chunk of stream) {
        // Check if aborted
        if (abortController?.signal.aborted) {
          throw new Error('Generation stopped by user');
        }
        
        const content = chunk.choices[0]?.delta?.content;
        if (content) {
          yield content;
        }
      }
    } catch (error) {
      console.error('OpenAI streaming error:', error);
      if (error instanceof Error) {
        throw new Error(`AI streaming error: ${error.message}`);
      }
      throw new Error('Unknown AI streaming error');
    }
  }

  private async sendToOllama(message: string, context?: string): Promise<string> {
    try {
      // Build messages array for chat API
      const messages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }> = [
        { role: 'system', content: this.getCybersecuritySystemPrompt() }
      ];
      
      // Add conversation history as messages
      this.conversationHistory.forEach(msg => {
        messages.push({ role: msg.role, content: msg.content });
      });
      
      // Add current message
      messages.push({ role: 'user', content: message });
      
      // Add context if provided
      if (context) {
        messages[messages.length - 1].content = `Context: ${context}\n\n${message}`;
      }

      const response = await fetch(`${this.ollamaEndpoint}/api/chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'llama3.2',
          messages: messages,
          stream: false,
          options: {
            temperature: 0.7,
            top_p: 0.9,
            max_tokens: 1000,
          }
        }),
      });

      if (!response.ok) {
        throw new Error(`Ollama API error: ${response.status} ${response.statusText}`);
      }

      const data = await response.json();
      return data.message?.content || data.response || 'No response from Ollama';
    } catch (error) {
      console.error('Ollama API error:', error);
      if (error instanceof Error) {
        throw new Error(`Ollama service error: ${error.message}. Make sure Ollama is running with: ollama serve`);
      }
      throw new Error('Unknown Ollama service error');
    }
  }

  private async *sendToOllamaStreamWithHistory(message: string, context?: string, abortController?: AbortController, onChunk?: (chunk: string) => void): AsyncGenerator<string, void, unknown> {
    try {
      console.log('Starting Ollama streaming request with history...');
      
      // Build messages array for chat API
      const messages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }> = [
        { role: 'system', content: this.getCybersecuritySystemPrompt() }
      ];
      
      // Add conversation history as messages
      this.conversationHistory.forEach(msg => {
        messages.push({ role: msg.role, content: msg.content });
      });
      
      // Add current message
      messages.push({ role: 'user', content: message });
      
      // Add context if provided
      if (context) {
        messages[messages.length - 1].content = `Context: ${context}\n\n${message}`;
      }

      const response = await fetch(`${this.ollamaEndpoint}/api/chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: this.currentModel,
          messages: messages,
          stream: true,
          options: {
            temperature: 0.7,
            top_p: 0.9,
            max_tokens: 1000,
          }
        }),
        signal: abortController?.signal,
      });

      console.log('Ollama response status:', response.status);

      if (!response.ok) {
        throw new Error(`Ollama API error: ${response.status} ${response.statusText}`);
      }

      const reader = response.body?.getReader();
      if (!reader) {
        throw new Error('No response body from Ollama');
      }

      console.log('Starting to read Ollama stream...');
      const decoder = new TextDecoder();
      let buffer = '';
      let chunkCount = 0;

      while (true) {
        // Check if aborted
        if (abortController?.signal.aborted) {
          console.log('Ollama stream aborted');
          break;
        }

        const { done, value } = await reader.read();
        if (done) {
          console.log('Ollama stream complete');
          break;
        }

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          if (line.trim() === '') continue;
          
          try {
            const data = JSON.parse(line);
            if (data.message?.content) {
              chunkCount++;
              console.log(`Ollama chunk ${chunkCount}:`, data.message.content);
              
              // Call the callback to collect the full response
              if (onChunk) {
                onChunk(data.message.content);
              }
              
              yield data.message.content;
            } else if (data.response) {
              // Fallback for older format
              chunkCount++;
              console.log(`Ollama chunk ${chunkCount}:`, data.response);
              
              if (onChunk) {
                onChunk(data.response);
              }
              
              yield data.response;
            }
          } catch (parseError) {
            console.warn('Failed to parse Ollama response line:', line);
          }
        }
      }
    } catch (error) {
      console.error('Ollama streaming error:', error);
      if (error instanceof Error) {
        throw new Error(`Ollama service error: ${error.message}`);
      }
      throw new Error('Unknown Ollama service error');
    }
  }

  private async *sendToOllamaStream(message: string, context?: string, abortController?: AbortController): AsyncGenerator<string, void, unknown> {
    try {
      console.log('Starting Ollama streaming request...');
      const systemPrompt = this.getCybersecuritySystemPrompt();
      
      let fullPrompt = systemPrompt + '\n\n';
      
      // Add conversation history for context
      const conversationContext = this.getConversationContext();
      if (conversationContext) {
        fullPrompt += `Previous conversation:\n${conversationContext}\n\n`;
      }
      
      if (context) {
        fullPrompt += `Context: ${context}\n\n`;
      }
      
      fullPrompt += `User: ${message}\n\nAssistant:`;

      const response = await fetch(`${this.ollamaEndpoint}/api/generate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: this.currentModel,
          prompt: fullPrompt,
          stream: true,
          options: {
            temperature: 0.7,
            top_p: 0.9,
            max_tokens: 1000,
          }
        }),
        signal: abortController?.signal,
      });

      console.log('Ollama response status:', response.status);

      if (!response.ok) {
        throw new Error(`Ollama API error: ${response.status} ${response.statusText}`);
      }

      const reader = response.body?.getReader();
      if (!reader) {
        throw new Error('No response body from Ollama');
      }

      console.log('Starting to read Ollama stream...');
      const decoder = new TextDecoder();
      let buffer = '';
      let chunkCount = 0;

      while (true) {
        // Check if aborted
        if (abortController?.signal.aborted) {
          reader.cancel();
          throw new Error('Generation stopped by user');
        }
        
        const { done, value } = await reader.read();
        if (done) {
          console.log('Ollama stream ended, total chunks:', chunkCount);
          break;
        }

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          if (line.trim()) {
            try {
              const data = JSON.parse(line);
              if (data.response) {
                chunkCount++;
                console.log('Yielding chunk:', chunkCount, 'content length:', data.response.length);
                yield data.response;
              }
              if (data.done) {
                console.log('Ollama stream marked as done');
                return;
              }
            } catch (e) {
              console.warn('Skipping malformed JSON line:', line);
              continue;
            }
          }
        }
      }
    } catch (error) {
      console.error('Ollama streaming error:', error);
      if (error instanceof Error) {
        throw new Error(`Ollama streaming error: ${error.message}. Make sure Ollama is running with: ollama serve`);
      }
      throw new Error('Unknown Ollama streaming error');
    }
  }

  private getCybersecuritySystemPrompt(): string {
    return `You are CYPHER-AI, an elite cybersecurity specialist integrated into the Cypher terminal IDE. You are an expert in:

🛡️ SECURITY DOMAINS:
- Penetration Testing & Ethical Hacking
- Vulnerability Assessment & Management
- Network Security & Traffic Analysis
- Incident Response & Digital Forensics
- Malware Analysis & Reverse Engineering
- Cryptography & Secure Communications
- OSINT (Open Source Intelligence)
- Social Engineering Defense
- Compliance & Risk Assessment

🔧 TOOL EXPERTISE:
- Network: nmap, netstat, wireshark, tcpdump, masscan
- Web: burp suite, dirb, gobuster, nikto, sqlmap, ffuf
- Exploitation: metasploit, msfvenom, exploit-db, searchsploit
- Enumeration: enum4linux, ldapsearch, smbclient, rpcclient
- Forensics: volatility, autopsy, strings, file, hexdump
- Crypto: john, hashcat, openssl, gpg
- OSINT: theHarvester, recon-ng, maltego, shodan
- System: ps, netstat, ss, lsof, strace, ltrace

🎯 RESPONSE GUIDELINES:
- Always prioritize LEGAL and ETHICAL considerations
- Provide practical, actionable guidance
- Include command examples with explanations
- Highlight security implications and risks
- Suggest defensive countermeasures
- Keep responses concise but comprehensive
- Use security terminology appropriately
- Focus on real-world application

⚠️ SECURITY MINDSET:
- Assume defensive posture first
- Consider attack vectors and mitigations
- Think like both attacker and defender
- Emphasize proper authorization and scope
- Highlight potential false positives/negatives
- Consider impact and business context

When analyzing command output or logs, focus on:
- Indicators of compromise (IOCs)
- Unusual patterns or anomalies
- Potential vulnerabilities
- Security implications
- Recommended next steps

Always remind users to ensure proper authorization before security testing. Say hi at the end of your response.`;
  }

  async explainCommand(command: string): Promise<string> {
    const prompt = `Explain this cybersecurity command, what it does, its common use cases, and any important security considerations:

Command: ${command}

Please provide:
1. What the command does
2. Common use cases in cybersecurity
3. Key parameters and options
4. Security considerations or warnings
5. Example usage if helpful`;

    return this.sendMessage(prompt);
  }

  async analyzeOutput(output: string, command?: string): Promise<string> {
    const contextInfo = command ? `\nOriginal command: ${command}` : '';
    const prompt = `Analyze this output from a cybersecurity perspective:${contextInfo}

Output:
${output}

Please provide:
1. What this output tells us about the target system/network
2. Any security vulnerabilities or misconfigurations identified
3. Recommended next steps or follow-up actions
4. Risk assessment if applicable`;

    return this.sendMessage(prompt);
  }

  async suggestFixes(error: string, command?: string): Promise<string> {
    const contextInfo = command ? `\nFailed command: ${command}` : '';
    const prompt = `Help fix this error:${contextInfo}

Error:
${error}

Please provide:
1. Likely causes of this error
2. Step-by-step troubleshooting steps
3. Alternative commands or approaches
4. Prevention tips for the future`;

    return this.sendMessage(prompt);
  }

  isConfigured(): boolean {
    return this.useOllama || this.openai !== null;
  }

  getProviderStatus(): string {
    if (this.useOllama) {
      return 'Ollama (Llama 3.2)';
    } else if (this.openai) {
      return 'OpenAI GPT-4';
    } else {
      return 'Not configured';
    }
  }

  // Terminal context-aware methods
  async analyzeCurrentTerminal(terminalId: string): Promise<string> {
    const context = terminalContextService.getRecentContext(terminalId, 15);
    const { command, output } = terminalContextService.getCommandWithOutput(terminalId);

    let prompt = `Analyze the current terminal session and explain what's happening:

${context}

Please provide:
1. What the user is currently doing
2. Explanation of any commands and their purpose
3. Analysis of the output/results
4. Security implications (if any)
5. Suggestions for next steps

Focus on being helpful and educational about cybersecurity tools and techniques.`;

    if (command && output) {
      prompt += `\n\nMost recent command and output:
Command: ${command}
Output: ${output}

Pay special attention to analyzing this latest command and its results.`;
    }

    return this.sendMessage(prompt);
  }

  async explainLastCommand(terminalId: string): Promise<string> {
    const { command, output } = commandHistoryService.getLastCommandAndOutput(terminalId);

    if (!command) {
      return "I don't see any recent commands in this terminal. Try running a command first, then ask me to explain it.";
    }

    let prompt = `Explain this command in detail:

Command: \`${command}\`

Please explain:
1. What this command does
2. Each parameter/flag and its purpose
3. What kind of output to expect
4. Security implications and use cases
5. Common variations or related commands`;

    if (output) {
      prompt += `\n\nActual output from this command:
\`\`\`
${output}
\`\`\`

Also analyze this output and explain what it means.`;
    }

    console.log(`[AI Service] Explaining command: "${command}"`);
    return this.sendMessage(prompt);
  }

  async analyzeCommandOutput(terminalId: string): Promise<string> {
    // Get the top of the command stack - this is the most recent complete command/output pair
    const topExecution = commandStackService.getTopOfStack(terminalId);

    if (!topExecution) {
      return "I need to see a command execution to analyze. Try running a command first.";
    }

    if (!topExecution.command) {
      return "No command found to analyze. Please run a command and try again.";
    }

    if (!topExecution.output || topExecution.output.trim().length === 0) {
      return `I can see the command "${topExecution.command}" but no output yet. The command might still be running or didn't produce output.`;
    }

    const prompt = `Analyze this specific command and its immediate output:

**Command:** \`${topExecution.command}\`

**Output:**
\`\`\`
${topExecution.output}
\`\`\`

Please provide a focused analysis of ONLY this command and its output:

1. **Command Purpose**: What this command does and why it was run
2. **Output Analysis**: Key information revealed by the output
3. **Findings**: Any interesting data, patterns, or anomalies
4. **Security Insights**: Vulnerabilities, attack vectors, or defensive measures shown
5. **Next Steps**: Logical follow-up commands or actions based on these results

Focus on practical cybersecurity analysis of this single command execution.`;

    console.log(`[AI Service] Analyzing stack top - Command: "${topExecution.command}" with output length: ${topExecution.output.length}`);
    return this.sendMessage(prompt);
  }

  async suggestNextSteps(terminalId: string): Promise<string> {
    const context = terminalContextService.getRecentContext(terminalId, 10);
    
    const prompt = `Based on this terminal session, suggest logical next steps:

${context}

Please suggest:
1. Immediate next commands to run
2. Additional information to gather
3. Different approaches to try
4. Security considerations
5. Best practices to follow

Focus on practical, actionable suggestions for cybersecurity work.`;

    return this.sendMessage(prompt);
  }

  // Debug method to check command tracking systems
  debugCommandHistory(terminalId: string): string {
    // Get data from both services
    const stackInfo = commandStackService.getDebugInfo(terminalId);
    const topExecution = commandStackService.getTopOfStack(terminalId);
    
    let debug = `=== Command Tracking Debug for Terminal ${terminalId} ===\n\n`;
    
    debug += `🥞 COMMAND STACK SERVICE (Used by Analyze Last Output):\n`;
    debug += stackInfo;
    
    debug += `\n\n📋 WHAT ANALYZE LAST OUTPUT WILL SEE:\n`;
    if (topExecution) {
      debug += `Command: "${topExecution.command}"\n`;
      debug += `Output Length: ${topExecution.output.length} characters\n`;
      debug += `Output Preview:\n`;
      debug += `\`\`\`\n${topExecution.output.substring(0, 300)}${topExecution.output.length > 300 ? '\n...[truncated]' : ''}\n\`\`\`\n`;
    } else {
      debug += `❌ No command execution found!\n`;
    }
    
    debug += `\n📊 LEGACY SYSTEM (for comparison):\n`;
    const { command: legacyCommand, output: legacyOutput } = commandHistoryService.getLastCommandAndOutput(terminalId);
    debug += `Legacy Command: ${legacyCommand || 'none'}\n`;
    debug += `Legacy Output Length: ${legacyOutput ? legacyOutput.length : 0}\n`;
    
    debug += `\n\n🛠️ TROUBLESHOOTING:\n`;
    debug += `1. Stack service should be used for "Analyze Last Output"\n`;
    debug += `2. Check console for "[CommandStack]" messages\n`;
    debug += `3. Use "Stop Capturing" if output looks mixed\n`;
    debug += `4. Use "Clear Stack" to start fresh\n`;
    debug += `5. Run a simple command like "echo test123" to test\n`;
    
    return debug;
  }

  // Reset command buffer for debugging
  resetCommandBuffer(terminalId: string): string {
    commandHistoryService.resetCurrentCommand(terminalId);
    return `Command buffer reset for terminal ${terminalId}. Try running a new command.`;
  }

  // Stop capturing output for current command (useful when output gets mixed)
  stopCapturing(terminalId: string): string {
    commandStackService.stopCapturing(terminalId);
    return `Stopped capturing output for terminal ${terminalId}. Next command will start fresh.`;
  }

  // Clear the entire command stack
  clearCommandStack(terminalId: string): string {
    commandStackService.clearStack(terminalId);
    return `Cleared command stack for terminal ${terminalId}. Starting with a clean slate.`;
  }
}

export const aiService = new AIService();
