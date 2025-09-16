import React, { useState } from 'react';
import { MagnifyingGlassIcon, DocumentIcon, FolderIcon, TagIcon } from '@heroicons/react/24/outline';

const SearchPanel: React.FC = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [isSearching, setIsSearching] = useState(false);

  const handleSearch = (query: string) => {
    setSearchQuery(query);
    if (query.trim()) {
      setIsSearching(true);
      // Simulate search delay
      setTimeout(() => {
        // Mock search results
        const mockResults = [
          {
            type: 'file',
            name: 'IntelPanel.tsx',
            path: 'src/components/IntelPanel.tsx',
            match: 'intel panel component',
            line: 15
          },
          {
            type: 'file',
            name: 'aiService.ts',
            path: 'src/services/aiService.ts',
            match: 'AI service implementation',
            line: 42
          },
          {
            type: 'folder',
            name: 'components',
            path: 'src/components',
            match: 'React components directory'
          }
        ];
        setSearchResults(mockResults);
        setIsSearching(false);
      }, 500);
    } else {
      setSearchResults([]);
    }
  };

  const getIcon = (type: string) => {
    switch (type) {
      case 'file':
        return <DocumentIcon className="w-4 h-4 text-blue-400" />;
      case 'folder':
        return <FolderIcon className="w-4 h-4 text-yellow-400" />;
      default:
        return <TagIcon className="w-4 h-4 text-gray-400" />;
    }
  };

  return (
    <div className="flex flex-col h-full">
      {/* Search Input */}
      <div className="p-3 border-b border-gray-700 bg-gray-800">
        <div className="relative">
          <MagnifyingGlassIcon className="absolute left-2 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search in files..."
            value={searchQuery}
            onChange={(e) => handleSearch(e.target.value)}
            className="w-full bg-gray-700 border border-gray-600 rounded pl-8 pr-3 py-2 text-sm text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        
        {/* Search Options */}
        <div className="flex space-x-2 mt-2">
          <button className="text-xs bg-gray-700 hover:bg-gray-600 text-gray-300 px-2 py-1 rounded transition-colors">
            Files
          </button>
          <button className="text-xs bg-gray-700 hover:bg-gray-600 text-gray-300 px-2 py-1 rounded transition-colors">
            Notes
          </button>
          <button className="text-xs bg-gray-700 hover:bg-gray-600 text-gray-300 px-2 py-1 rounded transition-colors">
            Tags
          </button>
        </div>
      </div>

      {/* Search Results */}
      <div className="flex-1 overflow-y-auto">
        {isSearching ? (
          <div className="flex items-center justify-center h-32 text-gray-400">
            <div className="text-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500 mx-auto mb-2"></div>
              <p>Searching...</p>
            </div>
          </div>
        ) : searchResults.length > 0 ? (
          <div className="p-2">
            <div className="text-xs text-gray-500 mb-2 px-2">
              {searchResults.length} result{searchResults.length !== 1 ? 's' : ''}
            </div>
            {searchResults.map((result, index) => (
              <div
                key={index}
                className="p-2 hover:bg-gray-800 rounded cursor-pointer transition-colors"
              >
                <div className="flex items-center space-x-2">
                  {getIcon(result.type)}
                  <div className="flex-1 min-w-0">
                    <div className="text-sm text-gray-300 font-medium truncate">
                      {result.name}
                    </div>
                    <div className="text-xs text-gray-500 truncate">
                      {result.path}
                    </div>
                    {result.match && (
                      <div className="text-xs text-gray-400 mt-1">
                        {result.match}
                        {result.line && (
                          <span className="text-blue-400 ml-2">Line {result.line}</span>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : searchQuery ? (
          <div className="flex items-center justify-center h-32 text-gray-400">
            <div className="text-center">
              <MagnifyingGlassIcon className="w-8 h-8 mx-auto mb-2 opacity-50" />
              <p>No results found</p>
              <p className="text-sm opacity-75">Try a different search term</p>
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-center h-32 text-gray-400">
            <div className="text-center">
              <MagnifyingGlassIcon className="w-8 h-8 mx-auto mb-2 opacity-50" />
              <p>Search in files</p>
              <p className="text-sm opacity-75">Type to start searching</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default SearchPanel;
