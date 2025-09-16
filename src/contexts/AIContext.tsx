import React, { createContext, useContext, useState, useCallback } from 'react';
import { AIMessage } from '../types';
import { aiService } from '../services/aiService';

interface AIContextType {
  messages: AIMessage[];
  isLoading: boolean;
  sendMessage: (content: string, context?: string, terminalId?: string) => Promise<void>;
  sendMessageStream: (content: string, context?: string, terminalId?: string, abortController?: AbortController) => Promise<void>;
  addMessage: (message: Omit<AIMessage, 'id' | 'timestamp'>) => AIMessage;
  clearMessages: () => void;
  explainCommand: (command: string, output?: string) => Promise<void>;
  analyzeOutput: (output: string, command?: string) => Promise<void>;
  suggestFixes: (error: string, command?: string) => Promise<void>;
  stopGeneration: () => void;
}

const AIContext = createContext<AIContextType | undefined>(undefined);

export function AIProvider({ children }: { children: React.ReactNode }) {
  const [messages, setMessages] = useState<AIMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [currentAbortController, setCurrentAbortController] = useState<AbortController | null>(null);

  const addMessage = useCallback((message: Omit<AIMessage, 'id' | 'timestamp'>) => {
    const newMessage: AIMessage = {
      ...message,
      id: Date.now().toString(),
      timestamp: new Date()
    };
    setMessages(prev => [...prev, newMessage]);
    return newMessage;
  }, []);

  const sendMessage = useCallback(async (content: string, context?: string, terminalId?: string) => {
    if (!content.trim()) return;

    // Add user message
    addMessage({ role: 'user', content, context });
    setIsLoading(true);

    try {
      const response = await aiService.sendMessage(content, context);
      addMessage({ role: 'assistant', content: response });
    } catch (error) {
      console.error('AI service error:', error);
      addMessage({ 
        role: 'system', 
        content: `Error: ${error instanceof Error ? error.message : 'Unknown error occurred'}` 
      });
    } finally {
      setIsLoading(false);
    }
  }, [addMessage]);

  const sendMessageStream = useCallback(async (content: string, context?: string, terminalId?: string, abortController?: AbortController) => {
    if (!content.trim()) return;

    // Add user message
    addMessage({ role: 'user', content, context });
    setIsLoading(true);
    
    // Set the current abort controller
    if (abortController) {
      setCurrentAbortController(abortController);
    }

    // Add initial empty assistant message for streaming
    const assistantMessage = addMessage({ role: 'assistant', content: '' });
    let streamedContent = '';

    try {
      const stream = aiService.sendMessageStream(content, context, terminalId, abortController);
      let hasReceivedData = false;
      
      for await (const chunk of stream) {
        // Check if aborted
        if (abortController?.signal.aborted) {
          throw new Error('Generation stopped by user');
        }
        
        hasReceivedData = true;
        streamedContent += chunk;
        
        // Update the assistant message with streaming content
        setMessages(prev => 
          prev.map(msg => 
            msg.id === assistantMessage.id && msg.role === 'assistant'
              ? { ...msg, content: streamedContent }
              : msg
          )
        );
      }
      
      // Fallback to non-streaming if no data received
      if (!hasReceivedData) {
        console.log('No streaming data received, falling back to regular sendMessage');
        const response = await aiService.sendMessage(content, context);
        setMessages(prev => 
          prev.map(msg => 
            msg.id === assistantMessage.id && msg.role === 'assistant'
              ? { ...msg, content: response }
              : msg
          )
        );
      }
    } catch (error) {
      if (error instanceof Error && error.message.includes('stopped by user')) {
        // User stopped generation - update the message to show it was stopped
        setMessages(prev => 
          prev.map(msg => 
            msg.id === assistantMessage.id && msg.role === 'assistant'
              ? { ...msg, content: streamedContent + '\n\n*[Generation stopped by user]*' }
              : msg
          )
        );
      } else {
        console.error('AI streaming error:', error);
        // Fallback to regular message sending if not aborted
        if (!abortController?.signal.aborted) {
          try {
            console.log('Streaming failed, trying regular sendMessage');
            const response = await aiService.sendMessage(content, context);
            setMessages(prev => 
              prev.map(msg => 
                msg.id === assistantMessage.id && msg.role === 'assistant'
                  ? { ...msg, content: response }
                  : msg
              )
            );
          } catch (fallbackError) {
            console.error('Fallback also failed:', fallbackError);
            setMessages(prev => 
              prev.map(msg => 
                msg.id === assistantMessage.id && msg.role === 'assistant'
                  ? { 
                      ...msg, 
                      content: `Error: ${error instanceof Error ? error.message : 'Unknown error occurred'}`
                    }
                  : msg
              )
            );
          }
        }
      }
    } finally {
      setIsLoading(false);
      setCurrentAbortController(null);
    }
  }, [addMessage]);

  const clearMessages = useCallback(() => {
    setMessages([]);
  }, []);

  const stopGeneration = useCallback(() => {
    if (currentAbortController) {
      currentAbortController.abort();
      setCurrentAbortController(null);
    }
    // Immediately set loading to false so the stop button disappears
    setIsLoading(false);
  }, [currentAbortController]);

  const explainCommand = useCallback(async (command: string, output?: string) => {
    const context = output ? `Command: ${command}\nOutput: ${output}` : `Command: ${command}`;
    const prompt = output 
      ? `Explain this command and its output in the context of cybersecurity:`
      : `Explain this cybersecurity command and what it does:`;
    
    await sendMessage(`${prompt}\n\n${command}`, context);
  }, [sendMessage]);

  const analyzeOutput = useCallback(async (output: string, command?: string) => {
    const context = command ? `Command: ${command}\nOutput: ${output}` : `Output: ${output}`;
    const prompt = `Analyze this output from a cybersecurity perspective. What does it tell us about the system or network?`;
    
    await sendMessage(`${prompt}\n\n${output}`, context);
  }, [sendMessage]);

  const suggestFixes = useCallback(async (error: string, command?: string) => {
    const context = command ? `Command: ${command}\nError: ${error}` : `Error: ${error}`;
    const prompt = `This command failed. Please suggest how to fix it or alternative approaches:`;
    
    await sendMessage(`${prompt}\n\n${error}`, context);
  }, [sendMessage]);

  const value: AIContextType = {
    messages,
    isLoading,
    sendMessage,
    sendMessageStream,
    addMessage,
    clearMessages,
    explainCommand,
    analyzeOutput,
    suggestFixes,
    stopGeneration
  };

  return (
    <AIContext.Provider value={value}>
      {children}
    </AIContext.Provider>
  );
}

export function useAI() {
  const context = useContext(AIContext);
  if (context === undefined) {
    throw new Error('useAI must be used within an AIProvider');
  }
  return context;
}
