import { useState, useEffect } from 'react';
import Terminal from './components/Terminal';
import Sidebar from './components/Sidebar';
import LeftPanel from './components/LeftPanel';
import StatusBar from './components/StatusBar';
import { TerminalProvider } from './contexts/TerminalContext';
import { AIProvider } from './contexts/AIContext';
import { SettingsProvider } from './contexts/SettingsContext';

function App() {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [intelPanelOpen, setIntelPanelOpen] = useState(true);
  const [sidebarWidth, setSidebarWidth] = useState(420); // Default 420px for better readability
  const [platform, setPlatform] = useState<string>('');

  useEffect(() => {
    // Get platform info
    if (window.electronAPI) {
      window.electronAPI.getPlatform().then(setPlatform);
    }
  }, []);

  // Global keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Cmd+L or Ctrl+L to toggle chat assistant
      if ((e.metaKey || e.ctrlKey) && e.key === 'l') {
        e.preventDefault();
        setSidebarOpen(prev => {
          const newState = !prev;
          
          // If opening the sidebar, focus the chat input
          if (newState) {
            setTimeout(() => {
              const chatInput = document.querySelector('textarea[placeholder*="Ask about commands"]') as HTMLTextAreaElement;
              if (chatInput) {
                chatInput.focus();
              }
            }, 100);
          }
          
          return newState;
        });
      }
      
      // Cmd+I or Ctrl+I to toggle intel panel
      if ((e.metaKey || e.ctrlKey) && e.key === 'i') {
        e.preventDefault();
        setIntelPanelOpen(prev => !prev);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const toggleSidebar = () => {
    setSidebarOpen(!sidebarOpen);
  };

  const handleSidebarResize = (newWidth: number) => {
    // Constrain width between 280px and 600px
    const constrainedWidth = Math.max(280, Math.min(600, newWidth));
    setSidebarWidth(constrainedWidth);
  };

  return (
    <SettingsProvider>
      <TerminalProvider>
        <AIProvider>
          <div className="flex flex-col h-screen bg-gray-900 text-white">
            {/* Title bar area for macOS */}
            <div className="h-7 bg-gray-800 flex items-center justify-center text-sm text-gray-400 drag-region">
              Cypher - Cybersecurity Terminal IDE
            </div>
            
            {/* Main content area */}
            <div className="flex flex-1 overflow-hidden">
              {/* Left Panel */}
              <LeftPanel isOpen={intelPanelOpen} />
              
              {/* Terminal area */}
              <div 
                className="flex-1 transition-all duration-200"
                style={{ 
                  marginRight: sidebarOpen ? `${sidebarWidth}px` : '0px' 
                }}
              >
                <Terminal />
              </div>
              
              {/* AI Sidebar */}
              <Sidebar 
                isOpen={sidebarOpen} 
                width={sidebarWidth}
                onClose={() => setSidebarOpen(false)} 
                onToggle={toggleSidebar}
                onResize={handleSidebarResize}
              />
            </div>
            
            {/* Status bar */}
            <StatusBar 
              platform={platform}
              sidebarOpen={sidebarOpen}
              intelPanelOpen={intelPanelOpen}
              onToggleSidebar={toggleSidebar}
              onToggleIntelPanel={() => setIntelPanelOpen(!intelPanelOpen)}
            />
          </div>
        </AIProvider>
      </TerminalProvider>
    </SettingsProvider>
  );
}

export default App;
