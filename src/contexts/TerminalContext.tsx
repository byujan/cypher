import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { io, Socket } from 'socket.io-client';
import { TerminalInfo, TerminalData } from '../types';

interface TerminalContextType {
  terminals: TerminalInfo[];
  activeTerminalId: string | null;
  socket: Socket | null;
  createTerminal: (shell?: string) => Promise<void>;
  closeTerminal: (id: string) => void;
  setActiveTerminal: (id: string) => void;
  sendInput: (id: string, input: string) => void;
  resizeTerminal: (id: string, cols: number, rows: number) => void;
  onTerminalData: (callback: (data: TerminalData) => void) => () => void;
  onTerminalExit: (callback: (data: { id: string; code: number }) => void) => () => void;
}

const TerminalContext = createContext<TerminalContextType | undefined>(undefined);

export function TerminalProvider({ children }: { children: React.ReactNode }) {
  const [terminals, setTerminals] = useState<TerminalInfo[]>([]);
  const [activeTerminalId, setActiveTerminalId] = useState<string | null>(null);
  const [socket, setSocket] = useState<Socket | null>(null);

  // Initialize socket connection
  useEffect(() => {
    const socketInstance = io('http://localhost:3001');
    setSocket(socketInstance);

    socketInstance.on('connect', () => {
      console.log('Connected to terminal server');
    });

    socketInstance.on('disconnect', () => {
      console.log('Disconnected from terminal server');
    });

    socketInstance.on('terminal-created', (data: TerminalInfo) => {
      setTerminals(prev => [...prev, data]);
      if (!activeTerminalId) {
        setActiveTerminalId(data.id);
      }
    });

    socketInstance.on('terminal-exit', (data: { id: string; code: number }) => {
      setTerminals(prev => prev.filter(t => t.id !== data.id));
      if (activeTerminalId === data.id) {
        const remaining = terminals.filter(t => t.id !== data.id);
        setActiveTerminalId(remaining.length > 0 ? remaining[0].id : null);
      }
    });

    return () => {
      socketInstance.disconnect();
    };
  }, []);

  const createTerminal = useCallback(async (shell?: string) => {
    if (socket) {
      socket.emit('create-terminal', {
        cols: 80,
        rows: 24,
        shell
      });
    }
  }, [socket]);

  const closeTerminal = useCallback((id: string) => {
    if (socket) {
      socket.emit('close-terminal', { id });
    }
  }, [socket]);

  const setActiveTerminal = useCallback((id: string) => {
    setActiveTerminalId(id);
  }, []);

  const sendInput = useCallback((id: string, input: string) => {
    if (socket) {
      socket.emit('terminal-input', { id, input });
    }
  }, [socket]);

  const resizeTerminal = useCallback((id: string, cols: number, rows: number) => {
    if (socket) {
      socket.emit('terminal-resize', { id, cols, rows });
    }
  }, [socket]);

  const onTerminalData = useCallback((callback: (data: TerminalData) => void) => {
    if (socket) {
      socket.on('terminal-data', callback);
      return () => socket.off('terminal-data', callback);
    }
    return () => {};
  }, [socket]);

  const onTerminalExit = useCallback((callback: (data: { id: string; code: number }) => void) => {
    if (socket) {
      socket.on('terminal-exit', callback);
      return () => socket.off('terminal-exit', callback);
    }
    return () => {};
  }, [socket]);

  const value: TerminalContextType = {
    terminals,
    activeTerminalId,
    socket,
    createTerminal,
    closeTerminal,
    setActiveTerminal,
    sendInput,
    resizeTerminal,
    onTerminalData,
    onTerminalExit
  };

  return (
    <TerminalContext.Provider value={value}>
      {children}
    </TerminalContext.Provider>
  );
}

export function useTerminal() {
  const context = useContext(TerminalContext);
  if (context === undefined) {
    throw new Error('useTerminal must be used within a TerminalProvider');
  }
  return context;
}
