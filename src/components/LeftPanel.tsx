import React, { useState, useMemo } from 'react';
import { 
  DocumentTextIcon, 
  MagnifyingGlassIcon, 
  ShieldCheckIcon, 
  BookmarkIcon,
  TagIcon,
  ChevronUpIcon
} from '@heroicons/react/24/outline';
import ReferencesPanel from './ReferencesPanel';
import IntelPanel from './IntelPanel';
import SearchPanel from './SearchPanel';
import NotesPanel from './NotesPanel';
import TagsPanel from './TagsPanel';

type PanelView = 'search' | 'intel' | 'references' | 'notes' | 'tags';

interface LeftPanelProps {
  isOpen: boolean;
}

const LeftPanel: React.FC<LeftPanelProps> = ({ isOpen }) => {
  const [activeView, setActiveView] = useState<PanelView>('intel');
  const [showLabels, setShowLabels] = useState(false);

  const panelViews = [
    {
      id: 'search' as PanelView,
      icon: MagnifyingGlassIcon,
      label: 'Search',
      title: 'SEARCH'
    },
    {
      id: 'intel' as PanelView,
      icon: ShieldCheckIcon,
      label: 'Intel',
      title: 'INTEL'
    },
    {
      id: 'references' as PanelView,
      icon: BookmarkIcon,
      label: 'References',
      title: 'REFERENCES'
    },
    {
      id: 'notes' as PanelView,
      icon: DocumentTextIcon,
      label: 'Notes',
      title: 'NOTES'
    },
    {
      id: 'tags' as PanelView,
      icon: TagIcon,
      label: 'Tags',
      title: 'TAGS'
    }
  ];

  // Keep all components mounted but hidden to prevent mounting lag
  const componentCache = useMemo(() => ({
    search: <SearchPanel />,
    intel: <IntelPanel />,
    references: <ReferencesPanel />,
    notes: <NotesPanel />,
    tags: <TagsPanel />
  }), []);

  const handleTabSwitch = (panel: PanelView) => {
    setActiveView(panel);
  };

  if (!isOpen) return null;

  return (
    <div className="w-80 bg-gray-900 border-r border-gray-700 flex flex-col h-full">
      {/* Activity Bar */}
      <div className="bg-gray-800 border-b border-gray-700">
        <div className="flex items-center justify-center p-2">
          <div className="flex space-x-1">
            {panelViews.map((view) => {
              const IconComponent = view.icon;
              const isActive = activeView === view.id;
              
              return (
                <button
                  key={view.id}
                  onClick={() => handleTabSwitch(view.id)}
                  className={`p-2 rounded transition-colors flex items-center justify-center ${
                    isActive 
                      ? 'bg-blue-600 text-white' 
                      : 'text-gray-400 hover:text-white hover:bg-gray-700'
                  }`}
                  title={view.label}
                >
                  <IconComponent className="w-5 h-5" />
                </button>
              );
            })}
            
            {/* Expand/Collapse Button */}
            <button
              onClick={() => setShowLabels(!showLabels)}
              className="p-2 rounded transition-colors flex items-center justify-center text-gray-400 hover:text-white hover:bg-gray-700"
              title={showLabels ? "Hide labels" : "Show labels"}
            >
              <ChevronUpIcon className={`w-4 h-4 transition-transform ${showLabels ? 'rotate-180' : ''}`} />
            </button>
          </div>
        </div>
        
        {/* Expandable Labels */}
        {showLabels && (
          <div className="px-2 pb-2 space-y-1">
            {panelViews.map((view) => {
              const IconComponent = view.icon;
              const isActive = activeView === view.id;
              
              return (
                <button
                  key={`${view.id}-label`}
                  onClick={() => handleTabSwitch(view.id)}
                  className={`w-full flex items-center space-x-3 px-3 py-2 rounded text-sm transition-colors ${
                    isActive 
                      ? 'bg-blue-600 text-white' 
                      : 'text-gray-300 hover:text-white hover:bg-gray-700'
                  }`}
                >
                  <IconComponent className="w-4 h-4 flex-shrink-0" />
                  <span className="truncate">{view.label}</span>
                  <span className="text-xs opacity-60 ml-auto">
                    {view.id === 'search' && '⇧⌘F'}
                    {view.id === 'intel' && '⇧⌘I'}
                    {view.id === 'references' && '⇧⌘R'}
                    {view.id === 'notes' && '⇧⌘N'}
                    {view.id === 'tags' && '⇧⌘T'}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Panel Header */}
      <div className="px-3 py-2 border-b border-gray-700 bg-gray-800">
        <h2 className="text-sm font-semibold text-white uppercase tracking-wide">
          {panelViews.find(v => v.id === activeView)?.title}
        </h2>
      </div>

      {/* Panel Content */}
      <div className="flex-1 overflow-y-auto relative">
        {Object.entries(componentCache).map(([panelId, component]) => (
          <div
            key={panelId}
            className={`absolute inset-0 ${
              activeView === panelId ? 'block' : 'hidden'
            }`}
            style={{ height: '100%', overflow: 'auto' }}
          >
            {component}
          </div>
        ))}
      </div>
    </div>
  );
};

export default LeftPanel;
