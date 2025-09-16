import React, { useState } from 'react';
import { Cog6ToothIcon, SunIcon, MoonIcon, ComputerDesktopIcon } from '@heroicons/react/24/outline';

const SettingsPanel: React.FC = () => {
  const [theme, setTheme] = useState<'dark' | 'light' | 'system'>('dark');
  const [autoSave, setAutoSave] = useState(true);
  const [notifications, setNotifications] = useState(true);
  const [terminalFontSize, setTerminalFontSize] = useState(14);
  const [sidebarWidth, setSidebarWidth] = useState(420);

  const themes = [
    { id: 'dark', icon: MoonIcon, label: 'Dark', description: 'Dark theme for low-light environments' },
    { id: 'light', icon: SunIcon, label: 'Light', description: 'Light theme for bright environments' },
    { id: 'system', icon: ComputerDesktopIcon, label: 'System', description: 'Follow system preference' }
  ];

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="p-3 border-b border-gray-700 bg-gray-800">
        <h3 className="text-sm font-medium text-white">Settings</h3>
      </div>

      {/* Settings Content */}
      <div className="flex-1 overflow-y-auto p-3 space-y-6">
        {/* Theme Selection */}
        <div>
          <h4 className="text-sm font-medium text-gray-300 mb-3">Appearance</h4>
          <div className="space-y-2">
            {themes.map((themeOption) => {
              const IconComponent = themeOption.icon;
              const isSelected = theme === themeOption.id;
              
              return (
                <div
                  key={themeOption.id}
                  onClick={() => setTheme(themeOption.id as any)}
                  className={`p-3 rounded border cursor-pointer transition-colors ${
                    isSelected 
                      ? 'border-blue-500 bg-blue-600 text-white' 
                      : 'border-gray-700 bg-gray-800 text-gray-300 hover:bg-gray-700'
                  }`}
                >
                  <div className="flex items-center space-x-3">
                    <IconComponent className="w-5 h-5" />
                    <div className="flex-1">
                      <div className="font-medium">{themeOption.label}</div>
                      <div className={`text-xs ${
                        isSelected ? 'text-blue-200' : 'text-gray-500'
                      }`}>
                        {themeOption.description}
                      </div>
                    </div>
                    {isSelected && (
                      <div className="w-2 h-2 bg-white rounded-full"></div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* General Settings */}
        <div>
          <h4 className="text-sm font-medium text-gray-300 mb-3">General</h4>
          <div className="space-y-3">
            <div className="flex items-center justify-between p-3 bg-gray-800 rounded border border-gray-700">
              <div>
                <div className="text-sm font-medium text-gray-300">Auto-save notes</div>
                <div className="text-xs text-gray-500">Automatically save notes as you type</div>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={autoSave}
                  onChange={(e) => setAutoSave(e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-gray-600 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-800 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
              </label>
            </div>

            <div className="flex items-center justify-between p-3 bg-gray-800 rounded border border-gray-700">
              <div>
                <div className="text-sm font-medium text-gray-300">Notifications</div>
                <div className="text-xs text-gray-500">Show notifications for updates and alerts</div>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={notifications}
                  onChange={(e) => setNotifications(e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-gray-600 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-800 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
              </label>
            </div>
          </div>
        </div>

        {/* Terminal Settings */}
        <div>
          <h4 className="text-sm font-medium text-gray-300 mb-3">Terminal</h4>
          <div className="space-y-3">
            <div className="p-3 bg-gray-800 rounded border border-gray-700">
              <div className="flex items-center justify-between mb-2">
                <div className="text-sm font-medium text-gray-300">Font Size</div>
                <div className="text-sm text-gray-500">{terminalFontSize}px</div>
              </div>
              <input
                type="range"
                min="10"
                max="20"
                value={terminalFontSize}
                onChange={(e) => setTerminalFontSize(parseInt(e.target.value))}
                className="w-full h-2 bg-gray-600 rounded-lg appearance-none cursor-pointer slider"
              />
            </div>
          </div>
        </div>

        {/* Layout Settings */}
        <div>
          <h4 className="text-sm font-medium text-gray-300 mb-3">Layout</h4>
          <div className="space-y-3">
            <div className="p-3 bg-gray-800 rounded border border-gray-700">
              <div className="flex items-center justify-between mb-2">
                <div className="text-sm font-medium text-gray-300">Default Sidebar Width</div>
                <div className="text-sm text-gray-500">{sidebarWidth}px</div>
              </div>
              <input
                type="range"
                min="280"
                max="600"
                step="20"
                value={sidebarWidth}
                onChange={(e) => setSidebarWidth(parseInt(e.target.value))}
                className="w-full h-2 bg-gray-600 rounded-lg appearance-none cursor-pointer slider"
              />
            </div>
          </div>
        </div>

        {/* About */}
        <div>
          <h4 className="text-sm font-medium text-gray-300 mb-3">About</h4>
          <div className="p-3 bg-gray-800 rounded border border-gray-700">
            <div className="text-center">
              <Cog6ToothIcon className="w-12 h-12 mx-auto mb-2 text-blue-400" />
              <div className="text-lg font-medium text-gray-300 mb-1">Cypher IDE</div>
              <div className="text-sm text-gray-500 mb-2">Cybersecurity Terminal IDE</div>
              <div className="text-xs text-gray-600">Version 1.0.0</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SettingsPanel;
