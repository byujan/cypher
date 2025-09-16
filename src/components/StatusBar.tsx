import React, { useState, useEffect } from 'react';
import { useTerminal } from '../contexts/TerminalContext';
import { useSettings } from '../contexts/SettingsContext';
import { aiService } from '../services/aiService';

interface StatusBarProps {
  platform: string;
  sidebarOpen: boolean;
  intelPanelOpen: boolean;
  onToggleSidebar: () => void;
  onToggleIntelPanel: () => void;
}

const StatusBar: React.FC<StatusBarProps> = ({ platform, sidebarOpen, intelPanelOpen, onToggleSidebar, onToggleIntelPanel }) => {
  const [currentTime, setCurrentTime] = useState(new Date());
  const [systemInfo, setSystemInfo] = useState<any>(null);
  const { terminals, activeTerminalId, socket } = useTerminal();
  const { settings } = useSettings();

  // Update time every second
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  // Fetch system info
  useEffect(() => {
    const fetchSystemInfo = async () => {
      try {
        const response = await fetch('http://localhost:3001/api/system');
        if (response.ok) {
          const info = await response.json();
          setSystemInfo(info);
        }
      } catch (error) {
        console.error('Failed to fetch system info:', error);
      }
    };

    fetchSystemInfo();
  }, []);

  const activeTerminal = terminals.find(t => t.id === activeTerminalId);
  const connectionStatus = socket?.connected ? 'connected' : 'disconnected';
  const aiStatus = aiService.isConfigured() ? 'ready' : 'not configured';

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const getConnectionStatusColor = () => {
    switch (connectionStatus) {
      case 'connected': return 'text-green-400';
      case 'disconnected': return 'text-red-400';
      default: return 'text-yellow-400';
    }
  };

  const getAIStatusColor = () => {
    switch (aiStatus) {
      case 'ready': return 'text-green-400';
      case 'not configured': return 'text-yellow-400';
      default: return 'text-red-400';
    }
  };

  return (
    <div className="bg-gray-800 border-t border-gray-700 px-4 py-2 flex items-center justify-between text-sm text-gray-300">
      {/* Left side - Terminal info */}
      <div className="flex items-center space-x-6">
        {/* Connection status */}
        <div className="flex items-center space-x-2">
          <div className={`w-2 h-2 rounded-full ${connectionStatus === 'connected' ? 'bg-green-400' : 'bg-red-400'}`}></div>
          <span className={getConnectionStatusColor()}>
            {connectionStatus === 'connected' ? 'Connected' : 'Disconnected'}
          </span>
        </div>

        {/* Terminal count */}
        <div className="flex items-center space-x-2">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l3 3-3 3m5 0h3M5 20h14a2 2 0 002-2V6a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
          </svg>
          <span>{terminals.length} terminal{terminals.length !== 1 ? 's' : ''}</span>
        </div>

        {/* Active shell */}
        {activeTerminal && (
          <div className="flex items-center space-x-2">
            <span className="text-gray-400">Shell:</span>
            <span className="font-mono text-blue-400">
              {activeTerminal.shell.split('/').pop() || activeTerminal.shell}
            </span>
          </div>
        )}

        {/* Platform info */}
        {systemInfo && (
          <div className="flex items-center space-x-2">
            <span className="text-gray-400">OS:</span>
            <span className="text-blue-400">
              {platform} {systemInfo.arch}
            </span>
          </div>
        )}
      </div>

      {/* Right side - AI status and controls */}
      <div className="flex items-center space-x-6">
        {/* AI status */}
        <div className="flex items-center space-x-2">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
          </svg>
          <span className="text-gray-400">AI:</span>
          <span className={getAIStatusColor()}>{aiStatus}</span>
        </div>

        {/* Intel Panel toggle button */}
        <button
          onClick={onToggleIntelPanel}
          className={`flex items-center space-x-2 px-3 py-1 rounded transition-colors ${
            intelPanelOpen 
              ? 'bg-green-600 text-white' 
              : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
          }`}
          title={intelPanelOpen ? 'Close Intel Panel' : 'Open Intel Panel'}
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <span>Intel</span>
        </button>

        {/* AI toggle button */}
        <button
          onClick={onToggleSidebar}
          className={`flex items-center space-x-2 px-3 py-1 rounded transition-colors ${
            sidebarOpen 
              ? 'bg-blue-600 text-white' 
              : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
          }`}
          title={sidebarOpen ? 'Close AI Assistant' : 'Open AI Assistant'}
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
          </svg>
          <span>AI</span>
        </button>

        {/* Current time */}
        <div className="text-gray-400 font-mono">
          {formatTime(currentTime)}
        </div>
      </div>
    </div>
  );
};

export default StatusBar;
