import React, { useState, useEffect } from 'react';
import { FolderIcon, DocumentIcon, ChevronRightIcon, ChevronDownIcon } from '@heroicons/react/24/outline';

interface FileNode {
  name: string;
  type: 'file' | 'folder';
  path: string;
  children?: FileNode[];
  expanded?: boolean;
}

const FileExplorer: React.FC = () => {
  const [files, setFiles] = useState<FileNode[]>([]);
  const [selectedFile, setSelectedFile] = useState<string | null>(null);

  // Sample file structure for demonstration
  useEffect(() => {
    setFiles([
      {
        name: 'cypher',
        type: 'folder',
        path: '/cypher',
        expanded: true,
        children: [
          {
            name: 'electron',
            type: 'folder',
            path: '/cypher/electron',
            expanded: true,
            children: [
              { name: 'main.js', type: 'file', path: '/cypher/electron/main.js' },
              { name: 'menu.js', type: 'file', path: '/cypher/electron/menu.js' },
              { name: 'preload.js', type: 'file', path: '/cypher/electron/preload.js' },
              { name: 'server.js', type: 'file', path: '/cypher/electron/server.js' }
            ]
          },
          {
            name: 'src',
            type: 'folder',
            path: '/cypher/src',
            expanded: true,
            children: [
              {
                name: 'components',
                type: 'folder',
                path: '/cypher/src/components',
                expanded: true,
                children: [
                  { name: 'IntelPanel.tsx', type: 'file', path: '/cypher/src/components/IntelPanel.tsx' },
                  { name: 'LeftPanel.tsx', type: 'file', path: '/cypher/src/components/LeftPanel.tsx' },
                  { name: 'Sidebar.tsx', type: 'file', path: '/cypher/src/components/Sidebar.tsx' },
                  { name: 'StatusBar.tsx', type: 'file', path: '/cypher/src/components/StatusBar.tsx' },
                  { name: 'Terminal.tsx', type: 'file', path: '/cypher/src/components/Terminal.tsx' }
                ]
              },
              {
                name: 'services',
                type: 'folder',
                path: '/cypher/src/services',
                expanded: true,
                children: [
                  { name: 'aiService.ts', type: 'file', path: '/cypher/src/services/aiService.ts' },
                  { name: 'intelService.ts', type: 'file', path: '/cypher/src/services/intelService.ts' },
                  { name: 'agentService.ts', type: 'file', path: '/cypher/src/services/agentService.ts' }
                ]
              }
            ]
          },
          { name: 'package.json', type: 'file', path: '/cypher/package.json' },
          { name: 'README.md', type: 'file', path: '/cypher/README.md' }
        ]
      }
    ]);
  }, []);

  const toggleFolder = (path: string) => {
    const updateExpanded = (nodes: FileNode[]): FileNode[] => {
      return nodes.map(node => {
        if (node.path === path) {
          return { ...node, expanded: !node.expanded };
        }
        if (node.children) {
          return { ...node, children: updateExpanded(node.children) };
        }
        return node;
      });
    };
    
    setFiles(updateExpanded(files));
  };

  const renderFileNode = (node: FileNode, depth: number = 0) => {
    const isExpanded = node.expanded;
    const isSelected = selectedFile === node.path;
    
    return (
      <div key={node.path}>
        <div
          className={`flex items-center px-2 py-1 cursor-pointer hover:bg-gray-800 transition-colors ${
            isSelected ? 'bg-blue-600 text-white' : 'text-gray-300'
          }`}
          style={{ paddingLeft: `${depth * 16 + 8}px` }}
          onClick={() => {
            if (node.type === 'folder') {
              toggleFolder(node.path);
            } else {
              setSelectedFile(node.path);
            }
          }}
        >
          {node.type === 'folder' ? (
            <>
              {isExpanded ? (
                <ChevronDownIcon className="w-4 h-4 mr-1" />
              ) : (
                <ChevronRightIcon className="w-4 h-4 mr-1" />
              )}
              <FolderIcon className="w-4 h-4 mr-2 text-blue-400" />
            </>
          ) : (
            <DocumentIcon className="w-4 h-4 mr-2 text-gray-400" />
          )}
          <span className="text-sm truncate">{node.name}</span>
        </div>
        
        {node.type === 'folder' && isExpanded && node.children && (
          <div>
            {node.children.map(child => renderFileNode(child, depth + 1))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="flex flex-col h-full">
      {/* Toolbar */}
      <div className="p-2 border-b border-gray-700 bg-gray-800">
        <div className="flex space-x-1">
          <button className="p-1 text-gray-400 hover:text-white hover:bg-gray-700 rounded transition-colors" title="New File">
            <DocumentIcon className="w-4 h-4" />
          </button>
          <button className="p-1 text-gray-400 hover:text-white hover:bg-gray-700 rounded transition-colors" title="New Folder">
            <FolderIcon className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* File Tree */}
      <div className="flex-1 overflow-y-auto">
        {files.map(file => renderFileNode(file))}
      </div>
    </div>
  );
};

export default FileExplorer;
