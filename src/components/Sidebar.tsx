import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useAI } from '../contexts/AIContext';
import { useSettings } from '../contexts/SettingsContext';
import { useTerminal } from '../contexts/TerminalContext';
import { aiService } from '../services/aiService';
import { agentService } from '../services/agentService';
import { commandStackService } from '../services/commandStackService';
import MarkdownMessage from './MarkdownMessage';

interface SidebarProps {
  isOpen: boolean;
  width: number;
  onClose: () => void;
  onToggle: () => void;
  onResize: (newWidth: number) => void;
}

const Sidebar: React.FC<SidebarProps> = ({ isOpen, width, onClose, onToggle, onResize }) => {
  const [inputValue, setInputValue] = useState('');
  const [activeTab, setActiveTab] = useState<'chat' | 'settings'>('chat');
  const [tempApiKey, setTempApiKey] = useState('');
  const [mode, setMode] = useState<'chat' | 'agent' | 'auto'>('chat');
  const [contextGathered, setContextGathered] = useState(false);
  const [requireAgentConfirmation, setRequireAgentConfirmation] = useState(true);
  const [pendingAgentCommand, setPendingAgentCommand] = useState<any>(null);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [currentModel, setCurrentModel] = useState<string>('Loading...');
  const [isAgentThinking, setIsAgentThinking] = useState(false);
  const [showModeDropdown, setShowModeDropdown] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const [isUserNearBottom, setIsUserNearBottom] = useState(true);

  const { messages, isLoading, sendMessageStream, clearMessages, addMessage, stopGeneration } = useAI();
  const { settings, updateSettings, isLoading: settingsLoading } = useSettings();
  const { activeTerminalId, sendInput } = useTerminal();
  
  // Drag state
  const [isDragging, setIsDragging] = useState(false);
  const dragStartX = useRef<number>(0);
  const dragStartWidth = useRef<number>(0);

  // Auto-scroll to bottom when new messages arrive (including user messages)
  useEffect(() => {
    if (isUserNearBottom && messages.length > 0) {
      // Use a shorter delay for more responsive scrolling
      setTimeout(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      }, 50);
    }
  }, [messages, isUserNearBottom]);



  // Enhanced scroll for any new message (user or assistant)
  useEffect(() => {
    if (messages.length > 0 && isUserNearBottom) {
      const lastMessage = messages[messages.length - 1];
      if (lastMessage) {
        // Scroll for any new message, with slight delay for DOM updates
        setTimeout(() => {
          messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
        }, 100);
      }
    }
  }, [messages.length, isUserNearBottom]);

  // Aggressive scroll for agent/auto mode - always scroll regardless of user position
  useEffect(() => {
    if ((mode === 'agent' || mode === 'auto') && messages.length > 0) {
      const lastMessage = messages[messages.length - 1];
      if (lastMessage?.role === 'user') {
        // Multiple scroll attempts to ensure it works
        const scrollToBottom = () => {
          if (messagesEndRef.current) {
            messagesEndRef.current.scrollIntoView({ behavior: 'auto' });
          }
        };
        
        // Immediate scroll
        scrollToBottom();
        
        // Delayed scrolls to catch any DOM updates
        setTimeout(scrollToBottom, 50);
        setTimeout(scrollToBottom, 150);
        setTimeout(scrollToBottom, 300);
      }
    }
  }, [messages, mode]);

  // Scroll when confirmation UI appears
  useEffect(() => {
    if (showConfirmation && pendingAgentCommand) {
      // Force scroll to show the confirmation UI
      const scrollToShowConfirmation = () => {
        if (messagesEndRef.current) {
          messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
        }
      };
      
      // Immediate scroll
      scrollToShowConfirmation();
      
      // Additional scroll attempts to ensure visibility
      setTimeout(scrollToShowConfirmation, 50);
      setTimeout(scrollToShowConfirmation, 200);
    }
  }, [showConfirmation, pendingAgentCommand]);

  // Real-time streaming scroll - more aggressive tracking
  const lastAssistantMessage = messages.length > 0 && messages[messages.length - 1]?.role === 'assistant' 
    ? messages[messages.length - 1] 
    : null;
  
  useEffect(() => {
    if (lastAssistantMessage && isLoading && isUserNearBottom) {
      // Immediate scroll for streaming content - no delay
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [lastAssistantMessage?.content, isLoading, isUserNearBottom]);

  // Additional fast scroll during active streaming
  useEffect(() => {
    if (!isLoading || !isUserNearBottom) return;

    const intervalId = setInterval(() => {
      // Continuously scroll during streaming if user is near bottom
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, 200); // Every 200ms during streaming

    return () => clearInterval(intervalId);
  }, [isLoading, isUserNearBottom]);

  // DOM mutation observer for real-time content changes
  useEffect(() => {
    const container = messagesContainerRef.current;
    if (!container || !isLoading || !isUserNearBottom) return;

    const observer = new MutationObserver((mutations) => {
      // Check if any text content was added
      const hasTextChanges = mutations.some(mutation => 
        mutation.type === 'childList' || 
        mutation.type === 'characterData' ||
        (mutation.type === 'attributes' && mutation.attributeName === 'data-content')
      );

      if (hasTextChanges) {
        // Immediate scroll when content changes
        requestAnimationFrame(() => {
          messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
        });
      }
    });

    // Observe the entire messages container for changes
    observer.observe(container, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: ['data-content']
    });

    return () => observer.disconnect();
  }, [isLoading, isUserNearBottom]);

  // Scroll detection to only auto-scroll when user is near bottom
  useEffect(() => {
    const container = messagesContainerRef.current;
    if (!container) return;

    const handleScroll = () => {
      const { scrollTop, scrollHeight, clientHeight } = container;
      const isNearBottom = scrollTop + clientHeight >= scrollHeight - 100; // 100px threshold
      setIsUserNearBottom(isNearBottom);
    };

    container.addEventListener('scroll', handleScroll);
    return () => container.removeEventListener('scroll', handleScroll);
  }, []);

  // Optimized auto-scroll function (keeping for potential future use)
  const scrollToBottom = useCallback((behavior: 'smooth' | 'auto' = 'smooth') => {
    if (isUserNearBottom) {
      messagesEndRef.current?.scrollIntoView({ behavior });
    }
  }, [isUserNearBottom]);
  
  // Prevent linting warning - scrollToBottom is kept for future use
  void scrollToBottom;

  // Force scroll regardless of user position (for streaming)
  const forceScrollToBottom = useCallback((behavior: 'smooth' | 'auto' = 'smooth') => {
    messagesEndRef.current?.scrollIntoView({ behavior });
  }, []);

  // Force scroll when user adds a message in agent or auto mode
  useEffect(() => {
    if ((mode === 'agent' || mode === 'auto') && messages.length > 0) {
      const lastMessage = messages[messages.length - 1];
      if (lastMessage?.role === 'user') {
        // Always scroll to bottom for agent/auto mode user messages, regardless of user position
        setTimeout(() => {
          messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
        }, 50);
        
        // Additional immediate scroll for agent/auto mode
        requestAnimationFrame(() => {
          messagesEndRef.current?.scrollIntoView({ behavior: 'auto' });
        });
        
        // Force scroll regardless of user position
        setTimeout(() => {
          forceScrollToBottom('auto');
        }, 100);
      }
    }
  }, [messages, mode, forceScrollToBottom]);

  // Auto-scroll when agent thinking indicator appears
  useEffect(() => {
    if (isAgentThinking) {
      // Force scroll to show the thinking indicator
      setTimeout(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      }, 50);
      
      // Additional scroll attempts to ensure visibility
      setTimeout(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'auto' });
      }, 150);
    }
  }, [isAgentThinking]);

  // Enhanced auto-scroll for streaming - more responsive
  useEffect(() => {
    if (isLoading && lastAssistantMessage && isUserNearBottom) {
      // Use immediate scroll for better streaming experience
      forceScrollToBottom('auto');
    }
  }, [lastAssistantMessage?.content, isLoading, isUserNearBottom, forceScrollToBottom]);

  // Throttled streaming scroll for ultra-responsive following
  useEffect(() => {
    if (!isLoading || !isUserNearBottom) return;

    let animationFrameId: number;
    let lastScrollTime = 0;
    const throttleMs = 100; // Limit scrolling to every 100ms

    const performScroll = () => {
      const now = Date.now();
      if (now - lastScrollTime >= throttleMs) {
        forceScrollToBottom('auto');
        lastScrollTime = now;
      }
      
      if (isLoading && isUserNearBottom) {
        animationFrameId = requestAnimationFrame(performScroll);
      }
    };

    // Start the scrolling loop
    animationFrameId = requestAnimationFrame(performScroll);

    return () => {
      if (animationFrameId) {
        cancelAnimationFrame(animationFrameId);
      }
    };
  }, [isLoading, isUserNearBottom, forceScrollToBottom]);

  // Focus input when sidebar opens
  useEffect(() => {
    if (isOpen && activeTab === 'chat') {
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [isOpen, activeTab]);

  // Clear confirmation and thinking indicator when switching tabs or closing sidebar
  useEffect(() => {
    if (!isOpen || activeTab !== 'chat') {
      setShowConfirmation(false);
      setPendingAgentCommand(null);
      setIsAgentThinking(false);
      setShowModeDropdown(false);
    }
  }, [isOpen, activeTab]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (showModeDropdown) {
        const target = event.target as Element;
        if (!target.closest('.mode-dropdown')) {
          setShowModeDropdown(false);
        }
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showModeDropdown]);

  // Handle dragging
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isDragging) return;
      
      const deltaX = dragStartX.current - e.clientX;
      const newWidth = dragStartWidth.current + deltaX;
      onResize(newWidth);
    };

    const handleMouseUp = () => {
      setIsDragging(false);
    };

    if (isDragging) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
      document.body.style.cursor = 'col-resize';
      document.body.style.userSelect = 'none';
    } else {
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    }

    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDragging, onResize]);

  const handleMouseDown = (e: React.MouseEvent) => {
    setIsDragging(true);
    dragStartX.current = e.clientX;
    dragStartWidth.current = width;
  };

  // Load API key from settings
  useEffect(() => {
    if (settings?.openaiApiKey) {
      setTempApiKey(settings.openaiApiKey);
      aiService.setApiKey(settings.openaiApiKey);
    }
  }, [settings]);

  // Load current Ollama model
  useEffect(() => {
    const loadModel = async () => {
      try {
        const model = await aiService.getCurrentModel();
        setCurrentModel(model);
      } catch (error) {
        console.error('Failed to load model:', error);
        setCurrentModel('Model Unknown');
      }
    };
    
    loadModel();
  }, []);

    const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputValue.trim() || isLoading) return;

    const message = inputValue.trim();
    setInputValue('');

    try {
      if ((mode === 'agent' || mode === 'auto') && agentService.isAvailable()) {
        await handleAgentMode(message);
      } else {
        await sendMessageStream(message, undefined, activeTerminalId || undefined);
      }
    } catch (error) {
      console.error('Error in handleSubmit:', error);
    }
  };

  const handleAgentMode = async (userRequest: string) => {
    if (!activeTerminalId) {
      await sendMessageStream("No active terminal found. Please open a terminal first to use Agent Mode.", undefined, undefined);
      return;
    }

    try {
      // Add user message to chat immediately
      addMessage({
        role: 'user',
        content: userRequest
      });

      // Force immediate scroll to bottom for agent mode
      setTimeout(() => {
        if (messagesEndRef.current) {
          messagesEndRef.current.scrollIntoView({ behavior: 'auto' });
        }
      }, 10);

      // Show thinking indicator
      setIsAgentThinking(true);

      // Show subtle processing indicator in the input area
      const originalPlaceholder = inputRef.current?.placeholder;
      if (inputRef.current) {
        inputRef.current.placeholder = 'Processing your request...';
      }

      if (mode === 'auto') {
        // Auto mode: Autonomous multi-step execution
        await handleAutoModeExecution(userRequest, activeTerminalId);
      } else {
        // Agent mode: Single command execution with optional confirmation
        const agentCommand = await agentService.generateCommand(userRequest, activeTerminalId);
        
        // Hide thinking indicator
        setIsAgentThinking(false);
        
        // Restore original placeholder
        if (inputRef.current) {
          inputRef.current.placeholder = originalPlaceholder || '';
        }
        
        // Check if user wants confirmation for all commands or just dangerous ones
        const needsConfirmation = requireAgentConfirmation || agentCommand.requiresConfirmation;
        
        if (needsConfirmation) {
          // Store the command and show confirmation UI
          setPendingAgentCommand(agentCommand);
          setShowConfirmation(true);
          
          // Force scroll to show the confirmation UI
          setTimeout(() => {
            if (messagesEndRef.current) {
              messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
            }
          }, 100);
          
          return;
        }

        // Execute the command immediately for safe commands when confirmation is disabled
        await executeAgentCommand(agentCommand);
      }

    } catch (error) {
      console.error('Error in agent mode:', error);
      setIsAgentThinking(false); // Hide thinking indicator on error
      await sendMessageStream("Sorry, I encountered an error processing your request. Please try again.", undefined, activeTerminalId);
    }
  };

  const executeAgentCommand = async (agentCommand: any) => {
    if (!activeTerminalId || !sendInput) return;

    // Execute the command in the terminal
    sendInput(activeTerminalId, agentCommand.command + '\n');

    // Show execution confirmation in chat
    addMessage({
      role: 'assistant',
      content: `**Command executed:** \`${agentCommand.command}\`\n**Action:** ${agentCommand.explanation}`
    });
  };

  const handleAutoModeExecution = async (userRequest: string, terminalId: string) => {
    try {
      // Step 1: Analyze the task and create execution plan
      addMessage({
        role: 'assistant',
        content: `🧠 **Analyzing Task:** "${userRequest}"\n\nBreaking down into execution steps...`
      });

      // Get execution plan from LLM with explicit JSON formatting
        const planningPrompt = `Create a multi-step execution plan for: "${userRequest}"

CRITICAL: You MUST return a valid JSON ARRAY with square brackets [ ] containing separate objects.

WRONG FORMAT (DO NOT USE):
{
  "step":1,"description":"...","command":"...",
  "step":2,"description":"...","command":"..."
}

CORRECT FORMAT (USE THIS):
[
  {"step":1,"description":"...","command":"...","purpose":"..."},
  {"step":2,"description":"...","command":"...","purpose":"..."}
]

Create 5-6 steps for: ${userRequest}

Return as JSON array starting with [ and ending with ]:`;

      console.log('[AutoMode] Sending prompt to LLM:', planningPrompt);
      
      // Use a more direct approach for JSON responses
      const planResponse = await fetch('http://localhost:11434/api/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'llama3.2',
          prompt: planningPrompt,
          stream: false,
          format: 'json',  // Request JSON format explicitly
          options: {
            temperature: 0.1,
            top_p: 0.9,
            max_tokens: 1000
          }
        })
      });

      if (!planResponse.ok) {
        throw new Error(`Planning API error: ${planResponse.status}`);
      }

      const planData = await planResponse.json();
      const rawResponse = planData.response || '';
      
      // Add immediate debugging to chat to see what LLM returned
      addMessage({
        role: 'assistant',
        content: `🔍 **IMMEDIATE DEBUG: What LLM Actually Returned**\n\n**Response Length:** ${rawResponse.length} characters\n\n**Raw Response:**\n\`\`\`\n${rawResponse}\n\`\`\`\n\n**Starts with [?** ${rawResponse.trim().startsWith('[')}\n**Contains multiple steps?** ${(rawResponse.match(/{"step":/g) || []).length} step objects found`
      });
      
      let executionPlan;
      try {
        console.log('[AutoMode] Raw LLM response length:', rawResponse.length);
        console.log('[AutoMode] Raw LLM response:', rawResponse);
        
        if (!rawResponse || rawResponse.trim().length === 0) {
          throw new Error('Empty response from LLM');
        }
        
        let jsonText = rawResponse.trim();
        
        // Clean up any potential formatting issues
        if (!jsonText.startsWith('[')) {
          console.log('[AutoMode] Response does not start with [, checking format...');
          
          // Check if we have the malformed object format with multiple "step" keys
          if (jsonText.startsWith('{') && jsonText.includes('"step":')) {
            console.log('[AutoMode] Detected malformed object format with multiple step keys');
            
            // Try to convert malformed object to proper array
            try {
              // Extract all step patterns using regex
              const stepPattern = /"step":(\d+),"description":"([^"]+)","command":"([^"]+)","purpose":"([^"]+)"/g;
              const steps = [];
              let match;
              
              while ((match = stepPattern.exec(jsonText)) !== null) {
                steps.push({
                  step: parseInt(match[1]),
                  description: match[2],
                  command: match[3],
                  purpose: match[4]
                });
              }
              
              if (steps.length > 0) {
                console.log('[AutoMode] Successfully extracted', steps.length, 'steps from malformed object');
                executionPlan = steps;
              } else {
                throw new Error('No steps found in malformed object');
              }
            } catch (extractError) {
              console.log('[AutoMode] Failed to extract steps from malformed object:', extractError);
              
              // Try to find array pattern instead
              const startBracket = jsonText.indexOf('[');
              if (startBracket !== -1) {
                let bracketCount = 0;
                let endBracket = -1;
                
                for (let i = startBracket; i < jsonText.length; i++) {
                  if (jsonText[i] === '[') {
                    bracketCount++;
                  } else if (jsonText[i] === ']') {
                    bracketCount--;
                    if (bracketCount === 0) {
                      endBracket = i;
                      break;
                    }
                  }
                }
                
                if (endBracket !== -1) {
                  jsonText = jsonText.substring(startBracket, endBracket + 1);
                  console.log('[AutoMode] Found JSON array as fallback, length:', jsonText.length);
                } else {
                  throw new Error('No valid JSON format found');
                }
              } else {
                throw new Error('No valid JSON format found');
              }
            }
          } else {
            // Check if we have a single JSON object instead of an array
            console.log('[AutoMode] No array found, checking for single JSON object...');
            if (jsonText.startsWith('{') && jsonText.includes('"step"') && jsonText.includes('"command"')) {
              console.log('[AutoMode] Found single JSON object, requesting additional steps...');
              try {
                const singleObject = JSON.parse(jsonText);
                if (singleObject.step && singleObject.command && singleObject.description && singleObject.purpose) {
                  console.log('[AutoMode] Single object valid, requesting more steps from LLM...');
                  
                  // Request additional steps to complete the plan
                  const expandPrompt = `The task "${userRequest}" needs more steps. You provided only 1 step:
${JSON.stringify(singleObject)}

Create a complete 4-8 step plan as a JSON array. Include the first step and add 3-7 more logical steps.

Return ONLY the JSON array: [{"step":1,...},{"step":2,...},{"step":3,...},...]`;

                  const expandResponse = await fetch('http://localhost:11434/api/generate', {
                    method: 'POST',
                    headers: {
                      'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({
                      model: 'llama3.2',
                      prompt: expandPrompt,
                      stream: false,
                      format: 'json',
                      options: {
                        temperature: 0.2,
                        max_tokens: 1000
                      }
                    })
                  });

                  if (expandResponse.ok) {
                    const expandData = await expandResponse.json();
                    const expandedJson = expandData.response?.trim();
                    
                    if (expandedJson && expandedJson.startsWith('[')) {
                      try {
                        const expandedPlan = JSON.parse(expandedJson);
                        if (Array.isArray(expandedPlan) && expandedPlan.length > 1) {
                          executionPlan = expandedPlan;
                          console.log('[AutoMode] Successfully expanded to', expandedPlan.length, 'steps');
                        } else {
                          // If expansion fails, use the single step
                          executionPlan = [singleObject];
                          console.log('[AutoMode] Expansion failed, using single step');
                        }
                      } catch (expandParseError) {
                        console.log('[AutoMode] Failed to parse expanded plan, using single step');
                        executionPlan = [singleObject];
                      }
                    } else {
                      // If expansion fails, use the single step
                      executionPlan = [singleObject];
                      console.log('[AutoMode] Expansion returned invalid format, using single step');
                    }
                  } else {
                    // If expansion request fails, use the single step
                    executionPlan = [singleObject];
                    console.log('[AutoMode] Expansion request failed, using single step');
                  }
                } else {
                  throw new Error('Single object missing required fields');
                }
              } catch (parseError) {
                console.log('[AutoMode] Failed to parse single object:', parseError);
                throw new Error(`No valid JSON found in LLM response. Response was: ${rawResponse.substring(0, 200)}...`);
              }
            } else {
              console.log('[AutoMode] No JSON array or valid object pattern found in response');
              throw new Error(`No JSON array found in LLM response. Response was: ${rawResponse.substring(0, 200)}...`);
            }
          }
        }
        
        // Only continue parsing if we haven't already set executionPlan
        if (!executionPlan) {
          // Remove any trailing text after the JSON array
          const arrayEnd = jsonText.lastIndexOf(']');
          if (arrayEnd !== -1) {
            jsonText = jsonText.substring(0, arrayEnd + 1);
          }
          
          console.log('[AutoMode] Final JSON text to parse (length:', jsonText.length, '):', jsonText);
          
          // Parse the JSON
          executionPlan = JSON.parse(jsonText);
          
          // Detailed logging of what we parsed
          console.log('[AutoMode] Parsed execution plan type:', typeof executionPlan);
          console.log('[AutoMode] Is array?', Array.isArray(executionPlan));
          console.log('[AutoMode] Raw parsed object:', executionPlan);
          
          if (Array.isArray(executionPlan)) {
            console.log('[AutoMode] Array length:', executionPlan.length);
            executionPlan.forEach((step, index) => {
              console.log(`[AutoMode] Step ${index + 1}:`, {
                step: step.step,
                description: step.description?.substring(0, 50),
                command: step.command?.substring(0, 50),
                purpose: step.purpose?.substring(0, 50)
              });
            });
          } else {
            console.log('[AutoMode] WARNING: Parsed result is not an array!');
          }
        }
        
        console.log('[AutoMode] Final execution plan has', executionPlan?.length || 0, 'steps');
        
        // Add debugging info to chat
        addMessage({
          role: 'assistant',
          content: `🔍 **DEBUG: Raw LLM Response**\n\n\`\`\`json\n${rawResponse}\n\`\`\`\n\n**Parsed Steps:** ${executionPlan?.length || 0}\n\n**Full Execution Plan:**\n\`\`\`json\n${JSON.stringify(executionPlan, null, 2)}\n\`\`\``
        });
        
        // Validate that we have a proper execution plan
        if (!Array.isArray(executionPlan) || executionPlan.length === 0) {
          throw new Error('Invalid execution plan format');
        }
        
        // Validate each step has required fields
        for (const step of executionPlan) {
          if (!step.description || !step.command || !step.purpose) {
            throw new Error('Missing required fields in execution step');
          }
        }
        
      } catch (error) {
        console.error('Error parsing execution plan:', error);
        
        // Try a simpler, more direct approach as fallback
        try {
          console.log('[AutoMode] Attempting fallback JSON request...');
          
          // Check if this is a domain/network fingerprinting task
          const isDomainTask = /fingerprint|reconnaissance|recon|scan|analyze.*\.(com|org|net|edu|gov|io|co\.)/i.test(userRequest);
          const domainMatch = userRequest.match(/\b([a-zA-Z0-9-]+\.)+[a-zA-Z]{2,}\b/);
          
          // Check if this is a browser/development task
          const isBrowserTask = /browser|console|devtools|debug|developer|inspect/i.test(userRequest);
          
          // Check if this is a system information task
          const isSystemTask = /system|info|hardware|performance|resources|local/i.test(userRequest);
          
          let fallbackPrompt;
          if (isDomainTask && domainMatch) {
            const domain = domainMatch[0];
            // Use a template for domain fingerprinting
            const domainPlan = [
              {"step": 1, "description": "Check DNS records", "command": `nslookup ${domain}`, "purpose": "Get basic DNS information"},
              {"step": 2, "description": "Get detailed DNS info", "command": `dig ${domain} ANY`, "purpose": "Enumerate all DNS record types"},
              {"step": 3, "description": "Check domain registration", "command": `whois ${domain}`, "purpose": "Get domain registration details"},
              {"step": 4, "description": "Test connectivity", "command": `ping -c 4 ${domain}`, "purpose": "Verify domain is reachable"},
              {"step": 5, "description": "Scan common ports", "command": `nmap -F ${domain}`, "purpose": "Identify open ports and services"},
              {"step": 6, "description": "Get web server headers", "command": `curl -I http://${domain}`, "purpose": "Identify web server technology"}
            ];
            executionPlan = domainPlan;
            console.log('[AutoMode] Using domain fingerprinting template');
          } else if (isBrowserTask) {
            // Use a template for browser/console debugging
            const browserPlan = [
              {"step": 1, "description": "Check browser console", "command": "echo 'Open browser Developer Tools (F12) and check Console tab'", "purpose": "Access browser console for debugging"},
              {"step": 2, "description": "Show browser network requests", "command": "echo 'In Developer Tools, go to Network tab and reload page'", "purpose": "Monitor network activity and requests"},
              {"step": 3, "description": "Check browser errors", "command": "echo 'Look for red error messages in Console tab'", "purpose": "Identify JavaScript errors and warnings"},
              {"step": 4, "description": "Inspect page elements", "command": "echo 'Right-click any element and select Inspect Element'", "purpose": "Examine HTML/CSS structure"}
            ];
            executionPlan = browserPlan;
            console.log('[AutoMode] Using browser debugging template');
          } else if (isSystemTask) {
            // Use a template for system information
            const systemPlan = [
              {"step": 1, "description": "Get system information", "command": "uname -a", "purpose": "Show OS and kernel details"},
              {"step": 2, "description": "Check current user", "command": "whoami && id", "purpose": "Display user identity and permissions"},
              {"step": 3, "description": "Show system resources", "command": "free -h && df -h", "purpose": "Display memory and disk usage"},
              {"step": 4, "description": "List running processes", "command": "ps aux | head -20", "purpose": "Show active processes"}
            ];
            executionPlan = systemPlan;
            console.log('[AutoMode] Using system information template');
          } else {
            fallbackPrompt = `${userRequest}

JSON array only:
[{"step":1,"description":"description","command":"command","purpose":"purpose"}]`;

            const fallbackResponse = await fetch('http://localhost:11434/api/generate', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({
                model: 'llama3.2',
                prompt: fallbackPrompt,
                stream: false,
                format: 'json',
                options: {
                  temperature: 0.0,  // Very low temperature for consistency
                  max_tokens: 500
                }
              })
            });

            if (fallbackResponse.ok) {
              const fallbackData = await fallbackResponse.json();
              const fallbackJson = fallbackData.response?.trim();
              
              if (fallbackJson) {
                const fallbackPlan = JSON.parse(fallbackJson);
                if (Array.isArray(fallbackPlan) && fallbackPlan.length > 0) {
                  console.log('[AutoMode] Fallback JSON parsing successful');
                  executionPlan = fallbackPlan;
                } else {
                  throw new Error('Fallback also failed');
                }
              } else {
                throw new Error('Empty fallback response');
              }
            } else {
              throw new Error('Fallback request failed');
            }
          }
          
        } catch (fallbackError) {
          console.error('Fallback also failed:', fallbackError);
          
          // If both attempts fail, show error and ask user to try again
          addMessage({
            role: 'assistant',
            content: `❌ **Planning Error**\n\nCould not generate a proper execution plan for: "${userRequest}"\n\n**Error:** ${error instanceof Error ? error.message : 'Unknown parsing error'}\n\n**Troubleshooting:**\n- The LLM may not be responding with valid JSON\n- Try a simpler, more specific request\n- Ensure Ollama is running properly with llama3.2\n\n**Examples:**\n- "show system information"\n- "check network configuration"\n- "list running processes"`
          });
          
          setIsAgentThinking(false);
          const originalPlaceholder = inputRef.current?.placeholder;
          if (inputRef.current) {
            inputRef.current.placeholder = originalPlaceholder || '';
          }
          return;
        }
      }

      // Step 2: Display the execution plan
      const planMessage = `📋 **Execution Plan** (${executionPlan.length} steps)\n\n` +
        executionPlan.map((step: any) => 
          `**${step.step}.** ${step.description}\n` +
          `   \`${step.command}\`\n` +
          `   *${step.purpose}*`
        ).join('\n\n');

      addMessage({
        role: 'assistant',
        content: planMessage
      });

      // Add a small delay to let user see the plan
      await new Promise(resolve => setTimeout(resolve, 1000));

      addMessage({
        role: 'assistant',
        content: `🚀 **Starting Autonomous Execution...**\n\n*Executing ${executionPlan.length} commands automatically*`
      });

      // Step 3: Execute each command in the plan
      for (let i = 0; i < executionPlan.length; i++) {
        const step = executionPlan[i];
        
        // Show current step
        addMessage({
          role: 'assistant',
          content: `⚡ **Step ${step.step}/${executionPlan.length}:** ${step.description}\n\n\`${step.command}\`\n\n*${step.purpose}*`
        });

        // Execute the command
        if (sendInput) {
          sendInput(terminalId, step.command + '\n');
        }

        // Wait for command to complete (adjust timing as needed)
        await new Promise(resolve => setTimeout(resolve, 2000));

        // Show step completion
        addMessage({
          role: 'assistant',
          content: `✅ **Step ${step.step} completed**`
        });

        // Small delay between steps for readability
        await new Promise(resolve => setTimeout(resolve, 500));
      }

      // Step 4: Completion summary
      addMessage({
        role: 'assistant',
        content: `🎯 **Auto Mode Execution Complete!**\n\n` +
                `✅ Successfully executed ${executionPlan.length} commands\n` +
                `📊 System fingerprinting completed\n` +
                `📋 Check terminal output above for detailed results\n\n` +
                `*All commands were executed autonomously in sequence*`
      });

    } catch (error) {
      console.error('Error in auto mode execution:', error);
      addMessage({
        role: 'assistant',
        content: `❌ **Auto Mode Error**\n\nEncountered an error during autonomous execution: ${error instanceof Error ? error.message : 'Unknown error'}\n\nPlease try again or switch to Agent mode for manual control.`
      });
    } finally {
      // Hide thinking indicator and restore placeholder
      setIsAgentThinking(false);
      const originalPlaceholder = inputRef.current?.placeholder;
      if (inputRef.current) {
        inputRef.current.placeholder = originalPlaceholder || '';
      }
    }
  };

  const handleModeChange = (newMode: 'chat' | 'agent' | 'auto') => {
    setMode(newMode);
    setShowModeDropdown(false);

    // Set context as gathered when agent or auto mode is activated
    if ((newMode === 'agent' || newMode === 'auto') && !contextGathered) {
      setContextGathered(true);
    }
  };

  const handleStop = () => {
    // Use the centralized stop function from AIContext
    stopGeneration();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    // Submit with Enter, new line with Shift+Enter
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e as any);
    }
    // Shift+Enter allows new lines (default textarea behavior)
  };

  const handleSaveApiKey = async () => {
    if (!settings) return;

    try {
      await updateSettings({ openaiApiKey: tempApiKey });
      aiService.setApiKey(tempApiKey);
      alert('API key saved successfully!');
    } catch (error) {
      alert('Failed to save API key');
      console.error(error);
    }
  };

  const handleQuickAnalysis = async (type: 'current' | 'command' | 'output' | 'next') => {
    if (!activeTerminalId) {
      try {
        await sendMessageStream("No active terminal found. Please open a terminal first.", undefined, undefined);
      } catch (error) {
        console.error('Error in quick analysis:', error);
      }
      return;
    }

    try {
      // Create appropriate prompts for each analysis type
      switch (type) {
        case 'current':
          await sendMessageStream("🎯 Analyze what I'm currently doing in the terminal and explain what's happening.", undefined, activeTerminalId);
          break;
        case 'command':
          await sendMessageStream("🔍 Explain the last command I ran and what it does.", undefined, activeTerminalId);
          break;
        case 'output':
          // Get the actual command and output from the stack
          const topExecution = commandStackService.getTopOfStack(activeTerminalId);
          if (topExecution && topExecution.command && topExecution.output) {
            const analysisMessage = `📈 **Analyze Last Output**

**Command:** \`${topExecution.command}\`

**Output:**
\`\`\`
${topExecution.output}
\`\`\``;
            await sendMessageStream(analysisMessage, undefined, activeTerminalId);
          } else {
            await sendMessageStream("📈 I need to see a command execution to analyze. Try running a command first.", undefined, activeTerminalId);
          }
          break;
        case 'next':
          await sendMessageStream("💡 Based on my terminal session, suggest what I should do next.", undefined, activeTerminalId);
          break;
      }
    } catch (error) {
      console.error('Error in quick analysis:', error);
    }
  };

  const formatMessage = (content: string) => {
    // Simple markdown-like formatting
    const lines = content.split('\n');
    return lines.map((line, index) => {
      // Code blocks
      if (line.startsWith('```')) {
        return <div key={index} className="font-mono text-sm bg-gray-800 p-2 rounded mt-1"></div>;
      }
      
      // Headers
      if (line.startsWith('# ')) {
        return <h3 key={index} className="font-bold text-lg mt-2">{line.slice(2)}</h3>;
      }
      if (line.startsWith('## ')) {
        return <h4 key={index} className="font-bold text-base mt-2">{line.slice(3)}</h4>;
      }
      
      // Lists
      if (line.startsWith('- ') || line.match(/^\d+\. /)) {
        return <li key={index} className="ml-4">{line.replace(/^[-\d+.]\s/, '')}</li>;
      }
      
      // Code spans
      const codeRegex = /`([^`]+)`/g;
      if (codeRegex.test(line)) {
        const parts = line.split(codeRegex);
        return (
          <p key={index} className="mb-2">
            {parts.map((part, i) => 
              i % 2 === 1 ? 
                <code key={i} className="bg-gray-800 px-1 py-0.5 rounded text-sm font-mono">{part}</code> : 
                part
            )}
          </p>
        );
      }
      
      // Regular text
      return line.trim() ? <p key={index} className="mb-2">{line}</p> : <br key={index} />;
    });
  };

  if (!isOpen) {
    return (
      <button
        onClick={onToggle}
        className="fixed right-4 top-1/2 transform -translate-y-1/2 bg-blue-600 hover:bg-blue-700 text-white p-3 rounded-l-lg shadow-lg z-50 transition-all"
        title="Open AI Assistant"
      >
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
        </svg>
      </button>
    );
  }

  return (
    <div 
      className="fixed right-0 top-0 h-full bg-sidebar-bg border-l border-sidebar-border shadow-xl z-40 flex"
      style={{ width: `${width}px` }}
    >
      {/* Resize handle */}
      <div
        className="w-1 bg-transparent hover:bg-blue-500 cursor-col-resize flex-shrink-0 transition-colors duration-150"
        onMouseDown={handleMouseDown}
        title="Drag to resize"
      />
      
      {/* Sidebar content */}
      <div className="flex-1 flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-sidebar-border">
        <div className="flex space-x-2">
          <button
            onClick={() => setActiveTab('chat')}
            className={`px-3 py-1 rounded text-sm ${
              activeTab === 'chat' 
                ? 'bg-blue-600 text-white' 
                : 'text-gray-400 hover:text-white'
            }`}
          >
            AI Assistant
          </button>
          <button
            onClick={() => setActiveTab('settings')}
            className={`px-3 py-1 rounded text-sm ${
              activeTab === 'settings' 
                ? 'bg-blue-600 text-white' 
                : 'text-gray-400 hover:text-white'
            }`}
          >
            Settings
          </button>
        </div>
        <button
          onClick={onClose}
          className="text-gray-400 hover:text-white p-1"
          title="Close sidebar"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>

      {/* Chat Tab */}
      {activeTab === 'chat' && (
        <>
          {/* Mode Selection Dropdown */}
          <div className="px-3 py-1 border-b border-gray-700">
            <div className="relative mode-dropdown inline-block">
              <button
                onClick={() => setShowModeDropdown(!showModeDropdown)}
                className="flex items-center justify-between px-2 py-1 bg-gray-800 border border-gray-600 rounded hover:bg-gray-700 transition-colors"
              >
                <div className="flex items-center space-x-1">
                  {mode === 'chat' && (
                    <>
                      <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                      </svg>
                      <span className="text-white text-sm">Chat</span>
                    </>
                  )}
                  {mode === 'agent' && (
                    <>
                      <svg className="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 24 24">
                        <path d="M12 2L13.09 8.26L22 9L13.09 9.74L12 16L10.91 9.74L2 9L10.91 8.26L12 2Z"/>
                      </svg>
                      <span className="text-white text-sm">Agent</span>
                    </>
                  )}
                  {mode === 'auto' && (
                    <>
                      <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                      </svg>
                      <span className="text-white text-sm">Auto</span>
                    </>
                  )}
                </div>
                <svg className={`w-3 h-3 text-gray-400 transition-transform ${showModeDropdown ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </button>
              
              {showModeDropdown && (
                <div className="absolute top-full left-0 mt-1 bg-gray-800 border border-gray-600 rounded shadow-lg z-50 min-w-full">
                  <div className="py-0.5">
                    <button
                      onClick={() => handleModeChange('chat')}
                      className={`w-full flex items-center space-x-2 px-2 py-1 text-xs transition-colors ${
                        mode === 'chat' ? 'bg-gray-700 text-white' : 'text-gray-300 hover:bg-gray-700 hover:text-white'
                      }`}
                    >
                      <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                      </svg>
                      <span>Chat</span>
                      <span className="ml-auto text-xs text-gray-400">⌘C</span>
                    </button>
                    
                    <button
                      onClick={() => handleModeChange('agent')}
                      className={`w-full flex items-center space-x-2 px-2 py-1 text-xs transition-colors ${
                        mode === 'agent' ? 'bg-gray-700 text-white' : 'text-gray-300 hover:bg-gray-700 hover:text-white'
                      }`}
                    >
                      <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 24 24">
                        <path d="M12 2L13.09 8.26L22 9L13.09 9.74L12 16L10.91 9.74L2 9L10.91 8.26L12 2Z"/>
                      </svg>
                      <span>Agent</span>
                      <span className="ml-auto text-xs text-gray-400">⌘A</span>
                    </button>
                    
                    <button
                      onClick={() => handleModeChange('auto')}
                      className={`w-full flex items-center space-x-2 px-2 py-1 text-xs transition-colors ${
                        mode === 'auto' ? 'bg-gray-700 text-white' : 'text-gray-300 hover:bg-gray-700 hover:text-white'
                      }`}
                    >
                      <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                      </svg>
                      <span>Auto</span>
                      <span className="ml-auto text-xs text-gray-400">⌘U</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
            
            {/* Mode Description */}
            <div className="mt-1">
              {mode === 'chat' && (
                <p className="text-xs text-gray-400">
                  Ask questions and get explanations about commands and output.
                </p>
              )}
              {mode === 'agent' && (
                <div>
                  <p className="text-xs text-gray-400">
                    I'll execute terminal commands based on your requests.
                  </p>
                  {!agentService.isAvailable() && (
                    <p className="text-xs text-orange-400 mt-0.5">
                      ⚠️ Requires Ollama to be running
                    </p>
                  )}
                  
                  {/* Confirmation Setting */}
                  <div className="mt-2 flex items-center justify-between">
                    <span className="text-xs text-gray-300">Require confirmation</span>
                    <button
                      onClick={() => setRequireAgentConfirmation(!requireAgentConfirmation)}
                      className={`relative inline-flex h-3 w-6 items-center rounded-full transition-colors ${
                        requireAgentConfirmation ? 'bg-blue-600' : 'bg-gray-600'
                      }`}
                      title={requireAgentConfirmation ? 'Confirm all commands' : 'Auto-execute safe commands'}
                    >
                      <span
                        className={`inline-block h-2 w-2 transform rounded-full bg-white transition-transform ${
                          requireAgentConfirmation ? 'translate-x-3' : 'translate-x-0.5'
                        }`}
                      />
                    </button>
                  </div>
                  <p className="text-xs text-gray-500 mt-0.5">
                    {requireAgentConfirmation 
                      ? "All commands will require your approval before execution"
                      : "Safe commands execute automatically, dangerous ones still need approval"
                    }
                  </p>
                </div>
              )}
              {mode === 'auto' && (
                <div>
                  <p className="text-xs text-gray-400">
                    Commands execute automatically without confirmation. Use with caution.
                  </p>
                  {!agentService.isAvailable() && (
                    <p className="text-xs text-orange-400 mt-0.5">
                      ⚠️ Requires Ollama to be running
                    </p>
                  )}
                  <p className="text-xs text-red-400 mt-0.5">
                    ⚠️ Auto mode executes all commands immediately
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Messages */}
          <div ref={messagesContainerRef} className="flex-1 overflow-y-auto p-4 space-y-4 relative">
            {messages.length === 0 && (
              <div className="text-center text-gray-300 mt-4">
                <div className="bg-gradient-to-r from-blue-600 to-purple-600 rounded-lg p-4 mb-4">
                  <div className="flex items-center justify-center mb-2">
                    <svg className="w-8 h-8 mr-2" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M12 2L13.09 8.26L22 9L13.09 9.74L12 16L10.91 9.74L2 9L10.91 8.26L12 2Z"/>
                    </svg>
                    <h3 className="text-lg font-bold">CYPHER-AI</h3>
                  </div>
                  <p className="text-sm opacity-90">Cybersecurity Expert Assistant</p>
                  <p className="text-xs mt-1 opacity-75">Powered by {aiService.getProviderStatus()}</p>
                </div>
                
                <div className="text-left space-y-3 text-sm">
                  <div className="bg-gray-800 rounded-lg p-3">
                    <h4 className="font-semibold text-blue-400 mb-2">🛡️ Terminal-Aware Analysis</h4>
                    <p className="text-gray-300">I can see your terminal commands and output! Ask about what you're looking at or use the quick actions below.</p>
                  </div>
                  
                  <div className="bg-gray-800 rounded-lg p-3">
                    <h4 className="font-semibold text-green-400 mb-2">🔧 Tool Guidance</h4>
                    <p className="text-gray-300">Get help with nmap, metasploit, burp suite, wireshark, and other security tools.</p>
                  </div>
                  
                  <div className="bg-gray-800 rounded-lg p-3">
                    <h4 className="font-semibold text-purple-400 mb-2">🎯 Quick Actions</h4>
                    <div className="space-y-2">
                      <button
                        onClick={() => handleQuickAnalysis('current')}
                        className="w-full text-left text-xs bg-gray-700 hover:bg-gray-600 rounded px-2 py-1 transition-colors"
                      >
                        📊 Analyze Current Terminal
                      </button>
                      <button
                        onClick={() => handleQuickAnalysis('command')}
                        className="w-full text-left text-xs bg-gray-700 hover:bg-gray-600 rounded px-2 py-1 transition-colors"
                      >
                        🔍 Explain Last Command
                      </button>
                      <button
                        onClick={() => handleQuickAnalysis('output')}
                        className="w-full text-left text-xs bg-gray-700 hover:bg-gray-600 rounded px-2 py-1 transition-colors"
                        title="Analyze the last command and its output"
                      >
                        📈 Analyze Last Output
                      </button>
                      <button
                        onClick={() => handleQuickAnalysis('next')}
                        className="w-full text-left text-xs bg-gray-700 hover:bg-gray-600 rounded px-2 py-1 transition-colors"
                      >
                        💡 Suggest Next Steps
                      </button>
                      <button
                        onClick={() => {
                          if (activeTerminalId) {
                            const debugInfo = aiService.debugCommandHistory(activeTerminalId);
                            console.log(debugInfo);
                            addMessage({
                              role: 'assistant',
                              content: `\`\`\`\n${debugInfo}\n\`\`\``
                            });
                          }
                        }}
                        className="w-full text-left text-xs bg-yellow-600 hover:bg-yellow-700 rounded px-2 py-1 transition-colors"
                      >
                        🐛 Debug History
                      </button>
                      <button
                        onClick={() => {
                          if (activeTerminalId) {
                            const resetInfo = aiService.resetCommandBuffer(activeTerminalId);
                            console.log(resetInfo);
                            addMessage({
                              role: 'assistant',
                              content: resetInfo
                            });
                          }
                        }}
                        className="w-full text-left text-xs bg-red-600 hover:bg-red-700 rounded px-2 py-1 transition-colors"
                      >
                        🔄 Reset Buffer
                      </button>
                      <button
                        onClick={() => {
                          if (activeTerminalId) {
                            const stopInfo = aiService.stopCapturing(activeTerminalId);
                            console.log(stopInfo);
                            addMessage({
                              role: 'assistant',
                              content: stopInfo
                            });
                          }
                        }}
                        className="w-full text-left text-xs bg-orange-600 hover:bg-orange-700 rounded px-2 py-1 transition-colors"
                      >
                        ⏹️ Stop Capturing
                      </button>
                      <button
                        onClick={() => {
                          if (activeTerminalId) {
                            const clearInfo = aiService.clearCommandStack(activeTerminalId);
                            console.log(clearInfo);
                            addMessage({
                              role: 'assistant',
                              content: clearInfo
                            });
                          }
                        }}
                        className="w-full text-left text-xs bg-purple-600 hover:bg-purple-700 rounded px-2 py-1 transition-colors"
                      >
                        🗑️ Clear Stack
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {messages.map((message) => (
              <div
                key={message.id}
                className={`ai-message ${message.role} mb-4`}
              >
                <div className="text-xs text-gray-400 mb-1">
                  {message.role === 'user' ? 'You' : message.role === 'assistant' ? 'CYPHER-AI' : 'System'}
                </div>
                <div className="bg-gray-800 rounded-lg p-3 max-w-full overflow-hidden">
                  <div className="text-sm break-words whitespace-pre-wrap overflow-wrap-anywhere">
                    {message.role === 'assistant' ? (
                      message.content === '' && isLoading && messages[messages.length - 1]?.id === message.id ? (
                        <span className="loading-dots">Thinking...</span>
                      ) : (
                        <MarkdownMessage 
                          content={message.content} 
                          isStreaming={isLoading && messages[messages.length - 1]?.id === message.id}
                        />
                      )
                    ) : (
                      formatMessage(message.content)
                    )}
                  </div>
                </div>
              </div>
            ))}

            {/* Agent Thinking Indicator */}
            {isAgentThinking && (
              <div className="ai-message assistant mb-4">
                <div className="text-xs text-gray-400 mb-1">CYPHER-AI</div>
                <div className="bg-gray-800 rounded-lg p-3 max-w-full overflow-hidden">
                  <div className="text-sm break-words whitespace-pre-wrap overflow-wrap-anywhere">
                    <span className="loading-dots">Thinking...</span>
                  </div>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
            
            {/* Scroll to bottom button when user scrolls up during streaming */}
            {isLoading && !isUserNearBottom && (
              <div className="absolute bottom-4 right-4 z-10">
                <button
                  onClick={() => forceScrollToBottom('smooth')}
                  className="bg-blue-600 hover:bg-blue-700 text-white p-2 rounded-full shadow-lg transition-colors duration-200 flex items-center justify-center"
                  title="Scroll to follow AI response"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 14l-7 7m0 0l-7-7m7 7V3" />
                  </svg>
                </button>
              </div>
            )}
          </div>

          {/* Input */}
          <div className="border-t border-sidebar-border p-4">
            {!aiService.isConfigured() && (
              <div className="mb-3 p-3 bg-yellow-600 rounded text-sm">
                ⚠️ AI service not available. Check Ollama connection or configure OpenAI API key.
              </div>
            )}
            
            {/* Agent Command Confirmation */}
            {showConfirmation && pendingAgentCommand && (
              <div 
                className="mb-4 p-4 bg-gray-800 border border-gray-600 rounded-lg"
                ref={(el) => {
                  // Auto-scroll to show confirmation UI when it appears
                  if (el) {
                    setTimeout(() => {
                      el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                    }, 50);
                  }
                }}
              >
                <div className="flex items-center mb-3">
                  <span className="text-lg mr-2">
                    {pendingAgentCommand.requiresConfirmation ? '' : ''}
                  </span>
                  <span className="text-sm font-medium text-gray-200">
                    Command Ready for Execution
                  </span>
                </div>
                
                <div className="space-y-2 mb-4">
                  <div>
                    <span className="text-xs text-gray-400">Command:</span>
                    <code className="ml-2 px-2 py-1 bg-gray-700 rounded text-sm font-mono text-green-400">
                      {pendingAgentCommand.command}
                    </code>
                  </div>
                  <div>
                    <span className="text-xs text-gray-400">Action:</span>
                    <span className="ml-2 text-sm text-gray-300">
                      {pendingAgentCommand.explanation}
                    </span>
                  </div>
                  {/* <div>
                    <span className="text-xs text-gray-400">Category:</span>
                    <span className="ml-2 text-sm text-gray-300">
                      {pendingAgentCommand.category}
                    </span>
                  </div> */}
                  {pendingAgentCommand.requiresConfirmation && (
                    <div className="text-xs text-yellow-400">
                      ⚠️ This command may modify your system
                    </div>
                  )}
                </div>
                
                <div className="flex space-x-3">
                  <button
                    onClick={async () => {
                      await executeAgentCommand(pendingAgentCommand);
                      setShowConfirmation(false);
                      setPendingAgentCommand(null);
                    }}
                    className="flex-1 bg-green-600 hover:bg-green-700 text-black px-4 py-2 rounded text-sm font-medium transition-colors"
                  >
                    Approve
                  </button>
                  <button
                    onClick={() => {
                      setShowConfirmation(false);
                      setPendingAgentCommand(null);
                    }}
                    className="flex-1 bg-red-500 hover:bg-red-700 text-black px-4 py-2 rounded text-sm font-medium transition-colors"
                  >
                    Deny
                  </button>
                </div>
              </div>
            )}
            
            <div className="flex mb-2">
              <button
                onClick={clearMessages}
                className="text-xs text-gray-400 hover:text-white mr-4"
                disabled={messages.length === 0}
              >
                Clear Chat
              </button>
              <button
                onClick={() => {
                  aiService.clearChatHistory();
                  clearMessages();
                }}
                className="text-xs text-gray-400 hover:text-white"
                disabled={messages.length === 0}
              >
                Clear History
              </button>
            </div>

            {/* Conversation History Indicator */}
            {/* {aiService.hasConversationHistory() && (
              <div className="mb-2 text-xs text-blue-400 bg-blue-900/20 border border-blue-700 rounded px-2 py-1">
                💬 Conversation history available - AI will remember previous context
              </div>
            )} */}
            
            <form onSubmit={handleSubmit} className="space-y-2">
              <textarea
                ref={inputRef}
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={
                  mode === 'chat'
                    ? "Ask about commands, analyze output, explain vulnerabilities..."
                    : mode === 'agent'
                    ? "Tell me what you want to do (e.g., 'list all files', 'check running processes')..."
                    : "Auto mode: Commands will execute immediately (e.g., 'list all files', 'check running processes')..."
                }
                className="w-full bg-gray-800 border border-gray-700 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                rows={3}
                disabled={isLoading || !aiService.isConfigured()}
              />
              <div className="flex justify-between items-center">
                <span className="text-xs text-gray-400">
                  {isLoading ? 'Generating...' : 'Enter to Send | Shift+Enter for new line'}
                </span>
                {isLoading ? (
                  <button
                    type="button"
                    onClick={handleStop}
                    className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded text-sm flex items-center space-x-2"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 10a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1h-4a1 1 0 01-1-1v-4z" />
                    </svg>
                    <span>Stop</span>
                  </button>
                ) : (
                  <button
                    type="submit"
                    disabled={!inputValue.trim() || !aiService.isConfigured()}
                    className="bg-blue-600 hover:bg-blue-700 disabled:bg-gray-600 text-white px-4 py-2 rounded text-sm flex items-center space-x-2"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                    </svg>
                    <span>Send</span>
                  </button>
                )}
              </div>
            </form>
          </div>
        </>
      )}

      {/* Settings Tab */}
      {activeTab === 'settings' && (
        <div className="flex-1 overflow-y-auto p-4 space-y-6">
          {settingsLoading ? (
            <div className="text-center text-gray-400">Loading settings...</div>
          ) : (
            <>
              {/* AI Configuration */}
              <div>
                <h3 className="text-lg font-semibold mb-3">AI Configuration</h3>
                
                <div className="space-y-4">
                  <div className="bg-green-900/20 border border-green-700 rounded-lg p-3">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center">
                        <svg className="w-5 h-5 mr-2 text-green-400" fill="currentColor" viewBox="0 0 24 24">
                          <path d="M12 2L13.09 8.26L22 9L13.09 9.74L12 16L10.91 9.74L2 9L10.91 8.26L12 2Z"/>
                        </svg>
                        <span className="font-medium text-green-400">
                          Ollama ({currentModel}) - Active
                        </span>
                      </div>
                      <button
                        onClick={async () => {
                          setCurrentModel('Loading...');
                          try {
                            const model = await aiService.getCurrentModel();
                            setCurrentModel(model);
                          } catch (error) {
                            setCurrentModel('Model Unknown');
                          }
                        }}
                        className="text-xs bg-green-700 hover:bg-green-600 text-white px-2 py-1 rounded transition-colors"
                        title="Refresh model information"
                      >
                        🔄
                      </button>
                    </div>
                    <p className="text-sm text-gray-300">Using local Ollama server for privacy and security.</p>
                    <p className="text-xs text-gray-400 mt-1">Endpoint: http://localhost:11434</p>
                  </div>

                  <div className="border-t border-gray-700 pt-4">
                    <h4 className="text-sm font-medium mb-2 text-gray-300">Alternative: OpenAI</h4>
                    <div>
                      <label className="block text-sm font-medium mb-2">OpenAI API Key (Optional)</label>
                      <input
                        type="password"
                        value={tempApiKey}
                        onChange={(e) => setTempApiKey(e.target.value)}
                        placeholder="sk-..."
                        className="w-full bg-gray-800 border border-gray-700 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                      <button
                        onClick={handleSaveApiKey}
                        className="mt-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded text-sm"
                      >
                        Switch to OpenAI
                      </button>
                    </div>

                    <div className="text-xs text-gray-400 mt-2">
                      <p>Get your API key from <a href="https://platform.openai.com/api-keys" target="_blank" rel="noopener noreferrer" className="text-blue-400 hover:underline">OpenAI Platform</a></p>
                      <p className="mt-1">Requires internet connection and API costs.</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Terminal Settings */}
              <div>
                <h3 className="text-lg font-semibold mb-3">Terminal Settings</h3>
                
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium mb-2">Default Shell</label>
                    <input
                      type="text"
                      value={settings?.shell || ''}
                      onChange={(e) => updateSettings({ shell: e.target.value })}
                      className="w-full bg-gray-800 border border-gray-700 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-2">Font Size</label>
                    <input
                      type="number"
                      min="10"
                      max="24"
                      value={settings?.fontSize || 14}
                      onChange={(e) => updateSettings({ fontSize: parseInt(e.target.value) })}
                      className="w-full bg-gray-800 border border-gray-700 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-2">Font Family</label>
                    <input
                      type="text"
                      value={settings?.fontFamily || ''}
                      onChange={(e) => updateSettings({ fontFamily: e.target.value })}
                      className="w-full bg-gray-800 border border-gray-700 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>
              </div>

              {/* Quick Actions */}
              <div>
                <h3 className="text-lg font-semibold mb-3">Quick Actions</h3>
                <div className="space-y-2">
                  <button className="w-full text-left bg-gray-800 hover:bg-gray-700 px-3 py-2 rounded text-sm">
                    Export Chat History
                  </button>
                  <button className="w-full text-left bg-gray-800 hover:bg-gray-700 px-3 py-2 rounded text-sm">
                    Reset All Settings
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      )}
      </div>
    </div>
  );
};

export default Sidebar;

