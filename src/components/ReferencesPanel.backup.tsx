import React, { useState, useEffect } from 'react';
import { BookmarkIcon, PlusIcon, PencilIcon, TrashIcon, ExternalLinkIcon, ShieldCheckIcon, MagnifyingGlassIcon, ExclamationTriangleIcon } from '@heroicons/react/24/outline';
import { intelService, PinnedReference } from '../services/intelService';

// Simple test component first
const ReferencesPanel: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'references' | 'attack' | 'd3fend' | 'cve'>('references');

  return (
    <div className="flex flex-col h-full">
      {/* Tabs */}
      <div className="border-b border-gray-700 bg-gray-800">
        <div className="flex">
          <button
            onClick={() => setActiveTab('references')}
            className={`flex-1 px-3 py-2 text-xs font-medium transition-colors ${
              activeTab === 'references' 
                ? 'bg-blue-600 text-white border-b-2 border-blue-400' 
                : 'text-gray-400 hover:text-white hover:bg-gray-700'
            }`}
          >
            <BookmarkIcon className="w-4 h-4 inline mr-1" />
            References
          </button>
          <button
            onClick={() => setActiveTab('attack')}
            className={`flex-1 px-3 py-2 text-xs font-medium transition-colors ${
              activeTab === 'attack' 
                ? 'bg-red-600 text-white border-b-2 border-red-400' 
                : 'text-gray-400 hover:text-white hover:bg-gray-700'
            }`}
          >
            <ExclamationTriangleIcon className="w-4 h-4 inline mr-1" />
            ATT&CK
          </button>
          <button
            onClick={() => setActiveTab('d3fend')}
            className={`flex-1 px-3 py-2 text-xs font-medium transition-colors ${
              activeTab === 'd3fend' 
                ? 'bg-green-600 text-white border-b-2 border-green-400' 
                : 'text-gray-400 hover:text-white hover:bg-gray-700'
            }`}
          >
            <ShieldCheckIcon className="w-4 h-4 inline mr-1" />
            D3FEND
          </button>
          <button
            onClick={() => setActiveTab('cve')}
            className={`flex-1 px-3 py-2 text-xs font-medium transition-colors ${
              activeTab === 'cve' 
                ? 'bg-orange-600 text-white border-b-2 border-orange-400' 
                : 'text-gray-400 hover:text-white hover:bg-gray-700'
            }`}
          >
            <MagnifyingGlassIcon className="w-4 h-4 inline mr-1" />
            CVE
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 p-4">
        {activeTab === 'references' && (
          <div className="text-white">
            <h3 className="text-lg font-bold mb-4">References</h3>
            <p>Original references functionality will go here.</p>
          </div>
        )}
        {activeTab === 'attack' && (
          <div className="text-white">
            <h3 className="text-lg font-bold mb-4 text-red-400">MITRE ATT&CK</h3>
            <p>MITRE ATT&CK framework browser.</p>
          </div>
        )}
        {activeTab === 'd3fend' && (
          <div className="text-white">
            <h3 className="text-lg font-bold mb-4 text-green-400">MITRE D3FEND</h3>
            <p>MITRE D3FEND defensive framework.</p>
          </div>
        )}
        {activeTab === 'cve' && (
          <div className="text-white">
            <h3 className="text-lg font-bold mb-4 text-orange-400">CVE Lookup</h3>
            <p>CVE database search functionality.</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default ReferencesPanel;
