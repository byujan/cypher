export interface TerminalData {
  id: string;
  data: string;
}

export interface TerminalInfo {
  id: string;
  shell: string;
  cwd?: string;
  title?: string;
}

export interface AIMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: Date;
  context?: string;
}

export interface Settings {
  shell: string;
  theme: 'dark' | 'light';
  fontSize: number;
  fontFamily: string;
  aiProvider: 'openai' | 'anthropic' | 'local';
  openaiApiKey: string;
  anthropicApiKey?: string;
  localEndpoint?: string;
  customPrompts: CustomPrompt[];
}

export interface CustomPrompt {
  id: string;
  name: string;
  prompt: string;
  shortcut?: string;
}

export interface SystemInfo {
  platform: string;
  arch: string;
  hostname: string;
  homedir: string;
  shell: string;
}

declare global {
  interface Window {
    electronAPI: {
      getPlatform: () => Promise<string>;
      getAppVersion: () => Promise<string>;
      createTerminal: (cols: number, rows: number) => Promise<void>;
      writeToTerminal: (id: string, data: string) => Promise<void>;
      resizeTerminal: (id: string, cols: number, rows: number) => Promise<void>;
      closeTerminal: (id: string) => Promise<void>;
      onTerminalData: (callback: (data: TerminalData) => void) => () => void;
      onTerminalExit: (callback: (data: { id: string; code: number }) => void) => () => void;
      sendToAI: (message: string, context?: string) => Promise<string>;
      getSettings: () => Promise<Settings>;
      saveSettings: (settings: Settings) => Promise<void>;
      readFile: (filePath: string) => Promise<string>;
      writeFile: (filePath: string, content: string) => Promise<void>;
      minimizeWindow: () => Promise<void>;
      maximizeWindow: () => Promise<void>;
      closeWindow: () => Promise<void>;
    };
    socketAPI: {
      connect: () => string;
    };
  }
}
