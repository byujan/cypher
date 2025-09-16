import React, { useState, useEffect, useMemo } from 'react';
import { BookmarkIcon, PlusIcon, ShieldCheckIcon, MagnifyingGlassIcon, ExclamationTriangleIcon } from '@heroicons/react/24/outline';
import { d3fendService, D3fendCategory, D3fendTechnique } from '../services/d3fendService';
import { attackService, AttackTactic, AttackTechnique } from '../services/attackService';
import { cveService, CVE, CVESearchResult } from '../services/cveService';
import { referencesService, Reference, ReferenceCategory } from '../services/referencesService';

// Helper functions for CVE display
const getCvssColor = (score: number): string => {
  if (score >= 9.0) return 'text-red-400';
  if (score >= 7.0) return 'text-orange-400';
  if (score >= 4.0) return 'text-yellow-400';
  return 'text-green-400';
};


// ATT&CK data will be loaded from service

// D3FEND data will be loaded from CSV

const ReferencesPanel: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'references' | 'attack' | 'd3fend' | 'cve'>('references');
  
  // MITRE ATT&CK state
  const [attackTactics, setAttackTactics] = useState<AttackTactic[]>([]);
  const [selectedTactic, setSelectedTactic] = useState<string | null>(null);
  const [selectedTechnique, setSelectedTechnique] = useState<AttackTechnique | null>(null);
  const [attackSearchQuery, setAttackSearchQuery] = useState('');
  const [attackSearchResults, setAttackSearchResults] = useState<AttackTechnique[]>([]);
  const [isAttackLoaded, setIsAttackLoaded] = useState(false);
  
  // MITRE D3FEND state
  const [d3fendCategories, setD3fendCategories] = useState<D3fendCategory[]>([]);
  const [selectedD3fendCategory, setSelectedD3fendCategory] = useState<string | null>(null);
  const [selectedD3fendTechnique, setSelectedD3fendTechnique] = useState<D3fendTechnique | null>(null);
  const [d3fendSearchQuery, setD3fendSearchQuery] = useState('');
  const [d3fendSearchResults, setD3fendSearchResults] = useState<D3fendTechnique[]>([]);
  const [isD3fendLoaded, setIsD3fendLoaded] = useState(false);
  
  // CVE lookup state
  const [cveQuery, setCveQuery] = useState('');
  const [cveResults, setCveResults] = useState<CVE[]>([]);
  const [cveSearchResult, setCveSearchResult] = useState<CVESearchResult | null>(null);
  const [isSearchingCve, setIsSearchingCve] = useState(false);
  const [selectedCve, setSelectedCve] = useState<CVE | null>(null);
  const [isCveLoaded, setIsCveLoaded] = useState(false);
  const [cveError, setCveError] = useState<string | null>(null);

  // References state
  const [referenceCategories, setReferenceCategories] = useState<ReferenceCategory[]>([]);
  const [selectedReferenceCategory, setSelectedReferenceCategory] = useState<string | null>(null);
  const [expandedReferences, setExpandedReferences] = useState<Set<string>>(new Set());
  const [referenceSearchQuery, setReferenceSearchQuery] = useState('');
  const [referenceSearchResults, setReferenceSearchResults] = useState<Reference[]>([]);
  const [isReferencesLoaded, setIsReferencesLoaded] = useState(false);
  const [showAddReference, setShowAddReference] = useState(false);
  const [newReference, setNewReference] = useState({
    title: '',
    type: 'playbook' as const,
    description: '',
    content: '',
    tags: '',
    category: '',
    author: ''
  });

  // Load ATT&CK data on component mount
  useEffect(() => {
    const loadAttackData = async () => {
      try {
        console.log('Starting to load ATT&CK data...');
        await attackService.loadAttackData();
        const tactics = attackService.getTactics();
        console.log('Loaded ATT&CK tactics:', tactics.length);
        console.log('Sample tactic:', tactics[0]);
        
        if (tactics.length === 0) {
          console.warn('No tactics loaded, this might indicate a parsing issue');
        }
        
        setAttackTactics(tactics);
        setIsAttackLoaded(true);
      } catch (error) {
        console.error('Failed to load ATT&CK data:', error);
        setIsAttackLoaded(false);
        
        // Set some fallback data to show the user something
        setAttackTactics([{
          id: 'error',
          name: 'Error Loading Data',
          description: 'Failed to load ATT&CK data. Please check the console for details.',
          techniques: []
        }]);
      }
    };

    loadAttackData();
  }, []);

  // Load D3FEND data on component mount
  useEffect(() => {
    const loadD3fendData = async () => {
      try {
        console.log('Starting to load D3FEND data...');
        await d3fendService.loadD3fendData();
        const categories = d3fendService.getCategories();
        console.log('Loaded D3FEND categories:', categories.length);
        console.log('Sample category:', categories[0]);
        
        if (categories.length === 0) {
          console.warn('No categories loaded, this might indicate a parsing issue');
        }
        
        setD3fendCategories(categories);
        setIsD3fendLoaded(true);
      } catch (error) {
        console.error('Failed to load D3FEND data:', error);
        setIsD3fendLoaded(false);
        
        // Set some fallback data to show the user something
        setD3fendCategories([{
          id: 'error',
          name: 'Error Loading Data',
          description: 'Failed to load D3FEND data. Please check the console for details.',
          techniques: []
        }]);
      }
    };

    loadD3fendData();
  }, []);

  // Real-time search as user types for D3FEND
  useEffect(() => {
    if (d3fendSearchQuery.trim()) {
      const results = d3fendService.searchTechniques(d3fendSearchQuery);
      setD3fendSearchResults(results);
    } else {
      setD3fendSearchResults([]);
    }
  }, [d3fendSearchQuery]);

  // Real-time search as user types for ATT&CK
  useEffect(() => {
    if (attackSearchQuery.trim()) {
      const results = attackService.searchTechniques(attackSearchQuery);
      setAttackSearchResults(results);
    } else {
      setAttackSearchResults([]);
    }
  }, [attackSearchQuery]);

  // Load CVE data on component mount
  useEffect(() => {
    const loadCVEData = async () => {
      try {
        setIsCveLoaded(false);
        setCveError(null);
        await cveService.loadCVEData();
        setIsCveLoaded(true);
        console.log('CVE data loaded successfully');
        
        // Automatically load recent CVEs when data is loaded
        const recentCVEs = cveService.getRecentCVEs(50);
        setCveResults(recentCVEs);
        setCveSearchResult({
          cves: recentCVEs,
          totalCount: recentCVEs.length,
          searchQuery: ''
        });
      } catch (error) {
        console.error('Failed to load CVE data:', error);
        setCveError('Failed to load CVE data. Please try again.');
        setIsCveLoaded(true); // Set to true so UI doesn't stay in loading state
      }
    };

    // Only load CVE data if we're on the CVE tab to prevent errors on other tabs
    if (activeTab === 'cve') {
      loadCVEData();
    }
  }, [activeTab]);

  // Load References data when tab is accessed
  useEffect(() => {
    const loadReferencesData = async () => {
      if (isReferencesLoaded || activeTab !== 'references') return;
      
      try {
        setIsReferencesLoaded(false);
        
        // Use requestAnimationFrame to ensure UI update happens first
        await new Promise(resolve => requestAnimationFrame(resolve));
        
        await referencesService.loadReferences();
        const categories = referencesService.getCategories();
        setReferenceCategories(categories);
        setIsReferencesLoaded(true);
        console.log('References data loaded successfully');
      } catch (error) {
        console.error('Failed to load references data:', error);
        setIsReferencesLoaded(true);
      }
    };

    if (activeTab === 'references') {
      loadReferencesData();
    }
  }, [activeTab, isReferencesLoaded]);

  // Real-time search for references
  useEffect(() => {
    if (referenceSearchQuery.trim()) {
      const results = referencesService.searchReferences(referenceSearchQuery);
      setReferenceSearchResults(results);
    } else {
      setReferenceSearchResults([]);
    }
  }, [referenceSearchQuery]);

  // Add new reference function
  const addNewReference = () => {
    if (!newReference.title.trim() || !newReference.content.trim()) {
      return;
    }

    const tags = newReference.tags.split(',').map(tag => tag.trim()).filter(tag => tag);
    
    referencesService.addUserReference({
      title: newReference.title,
      type: newReference.type,
      description: newReference.description,
      content: newReference.content,
      tags,
      category: newReference.category || 'User Created',
      author: newReference.author
    });

    // Update local state
    const categories = referencesService.getCategories();
    setReferenceCategories(categories);
    
    // Reset form
    setNewReference({
      title: '',
      type: 'playbook',
      description: '',
      content: '',
      tags: '',
      category: '',
      author: ''
    });
    setShowAddReference(false);
  };

  const toggleReferenceExpansion = (referenceId: string) => {
    setExpandedReferences(prev => {
      const newSet = new Set(prev);
      if (newSet.has(referenceId)) {
        newSet.delete(referenceId);
      } else {
        newSet.add(referenceId);
      }
      return newSet;
    });
  };

  // Memoized markdown parser to prevent re-parsing on every render
  const parseMarkdownContent = useMemo(() => {
    return (content: string) => {
      return content.split('\n').map((line, index) => {
        const trimmedLine = line.trim();
        
        // Handle headers
        if (trimmedLine.startsWith('# ')) {
          return <h1 key={index} className="text-xl font-bold mb-3 mt-6 text-white border-b border-gray-600 pb-2">{trimmedLine.substring(2)}</h1>;
        }
        if (trimmedLine.startsWith('## ')) {
          return <h2 key={index} className="text-lg font-bold mb-2 mt-5 text-white">{trimmedLine.substring(3)}</h2>;
        }
        if (trimmedLine.startsWith('### ')) {
          return <h3 key={index} className="text-base font-bold mb-2 mt-4 text-gray-200">{trimmedLine.substring(4)}</h3>;
        }
        
        // Handle nested lists with proper indentation
        const indentLevel = line.length - line.trimStart().length;
        const marginLeft = Math.floor(indentLevel / 2) * 16; // 16px per indent level
        
        // Handle different list types
        if (trimmedLine.startsWith('- ')) {
          const content = trimmedLine.substring(2);
          return (
            <div key={index} className="mb-1 text-gray-300" style={{ marginLeft: `${marginLeft + 16}px` }}>
              <span className="text-blue-400 mr-2">•</span>
              <span dangerouslySetInnerHTML={{
                __html: content.replace(/\*\*(.*?)\*\*/g, '<strong class="font-bold text-white">$1</strong>')
              }} />
            </div>
          );
        }
        
        if (trimmedLine.match(/^\d+\. /)) {
          const match = trimmedLine.match(/^(\d+)\. (.*)$/);
          const content = match?.[2] || '';
          return (
            <div key={index} className="mb-1 text-gray-300" style={{ marginLeft: `${marginLeft + 16}px` }}>
              <span className="text-blue-400 mr-2">{match?.[1]}.</span>
              <span dangerouslySetInnerHTML={{
                __html: content.replace(/\*\*(.*?)\*\*/g, '<strong class="font-bold text-white">$1</strong>')
              }} />
            </div>
          );
        }
        
        // Handle checkboxes
        if (trimmedLine.startsWith('- [ ]')) {
          return (
            <div key={index} className="mb-1 text-gray-300" style={{ marginLeft: `${marginLeft + 16}px` }}>
              <span className="text-gray-500 mr-2">☐</span>
              {trimmedLine.substring(5)}
            </div>
          );
        }
        if (trimmedLine.startsWith('- [x]')) {
          return (
            <div key={index} className="mb-1 text-gray-300" style={{ marginLeft: `${marginLeft + 16}px` }}>
              <span className="text-green-400 mr-2">☑</span>
              {trimmedLine.substring(5)}
            </div>
          );
        }
        
        // Handle regular paragraphs with bold formatting
        if (trimmedLine) {
          return (
            <div key={index} className="mb-3 text-gray-300 leading-relaxed">
              <span dangerouslySetInnerHTML={{
                __html: trimmedLine.replace(/\*\*(.*?)\*\*/g, '<strong class="font-bold text-white">$1</strong>')
              }} />
            </div>
          );
        }
        
        // Empty lines for spacing
        return <div key={index} className="mb-2"></div>;
      });
    };
  }, []);

  // CVE search functionality
  const searchCve = async () => {
    if (!cveQuery.trim()) {
      // If no query, show recent CVEs
      try {
        const recentCVEs = cveService.getRecentCVEs(50);
        setCveResults(recentCVEs);
        setCveSearchResult({
          cves: recentCVEs,
          totalCount: recentCVEs.length,
          searchQuery: ''
        });
      } catch (error) {
        console.error('Error loading recent CVEs:', error);
        setCveError('Failed to load recent CVEs');
      }
      return;
    }
    
    setIsSearchingCve(true);
    setCveError(null);
    
    try {
      // Check if the query looks like a CVE ID (CVE-YYYY-NNNNN)
      const cveIdPattern = /^CVE-\d{4}-\d+$/i;
      if (cveIdPattern.test(cveQuery.trim())) {
        // Try to load the specific CVE
        const specificCVE = await cveService.loadSpecificCVE(cveQuery.trim().toUpperCase());
        if (specificCVE) {
          setCveResults([specificCVE]);
          setCveSearchResult({
            cves: [specificCVE],
            totalCount: 1,
            searchQuery: cveQuery.trim()
          });
        } else {
          // Fall back to regular search
          const searchResult = cveService.searchCVEs(cveQuery, 100);
          setCveResults(searchResult.cves);
          setCveSearchResult(searchResult);
        }
      } else {
        // Regular search
        const searchResult = cveService.searchCVEs(cveQuery, 100);
        setCveResults(searchResult.cves);
        setCveSearchResult(searchResult);
      }
    } catch (error) {
      console.error('CVE search error:', error);
      setCveError('Search failed. Please try again.');
    } finally {
      setIsSearchingCve(false);
    }
  };

  return (
    <div className="flex flex-col h-full overflow-hidden">
      {/* Tabs */}
      <div className="border-b border-gray-700 bg-gray-800">
        <div className="flex">
          <button
            onClick={() => setActiveTab('references')}
            className={`flex-1 px-2 py-2 text-xs font-medium transition-colors min-w-0 ${
              activeTab === 'references' 
                ? 'bg-blue-600 text-white border-b-2 border-blue-400' 
                : 'text-gray-400 hover:text-white hover:bg-gray-700'
            }`}
          >
            <div className="flex flex-col items-center space-y-1">
              <BookmarkIcon className="w-4 h-4" />
              <span className="truncate">Refs</span>
            </div>
          </button>
          <button
            onClick={() => setActiveTab('attack')}
            className={`flex-1 px-2 py-2 text-xs font-medium transition-colors min-w-0 ${
              activeTab === 'attack' 
                ? 'bg-red-600 text-white border-b-2 border-red-400' 
                : 'text-gray-400 hover:text-white hover:bg-gray-700'
            }`}
          >
            <div className="flex flex-col items-center space-y-1">
              <ExclamationTriangleIcon className="w-4 h-4" />
              <span className="truncate">ATT&CK</span>
            </div>
          </button>
          <button
            onClick={() => setActiveTab('d3fend')}
            className={`flex-1 px-2 py-2 text-xs font-medium transition-colors min-w-0 ${
              activeTab === 'd3fend' 
                ? 'bg-green-600 text-white border-b-2 border-green-400' 
                : 'text-gray-400 hover:text-white hover:bg-gray-700'
            }`}
          >
            <div className="flex flex-col items-center space-y-1">
              <ShieldCheckIcon className="w-4 h-4" />
              <span className="truncate">D3FEND</span>
            </div>
          </button>
          <button
            onClick={() => setActiveTab('cve')}
            className={`flex-1 px-2 py-2 text-xs font-medium transition-colors min-w-0 ${
              activeTab === 'cve' 
                ? 'bg-orange-600 text-white border-b-2 border-orange-400' 
                : 'text-gray-400 hover:text-white hover:bg-gray-700'
            }`}
          >
            <div className="flex flex-col items-center space-y-1">
              <MagnifyingGlassIcon className="w-4 h-4" />
              <span className="truncate">CVE</span>
            </div>
          </button>
        </div>
      </div>

      {/* References Tab */}
      {activeTab === 'references' && (
        <div className="flex flex-col h-full">
          <div className="p-3 border-b border-gray-700">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-medium text-white">Security References</h3>
              <button
                onClick={() => setShowAddReference(!showAddReference)}
                className="bg-blue-600 hover:bg-blue-700 text-white px-3 py-1 rounded text-sm transition-colors flex items-center space-x-1"
              >
                <PlusIcon className="w-4 h-4" />
                <span>Add Reference</span>
              </button>
            </div>
            
            {/* Add Reference Form */}
            {showAddReference && (
              <div className="bg-gray-800 rounded p-3 mb-3 border border-gray-600">
                <h4 className="text-sm font-medium text-white mb-3">Add New Reference</h4>
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <input
                      type="text"
                      placeholder="Title"
                      value={newReference.title}
                      onChange={(e) => setNewReference({...newReference, title: e.target.value})}
                      className="bg-gray-700 border border-gray-600 rounded px-2 py-1 text-sm text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                    <select
                      value={newReference.type}
                      onChange={(e) => setNewReference({...newReference, type: e.target.value as any})}
                      className="bg-gray-700 border border-gray-600 rounded px-2 py-1 text-sm text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="playbook">Playbook</option>
                      <option value="sop">SOP</option>
                      <option value="guideline">Guideline</option>
                      <option value="template">Template</option>
                      <option value="checklist">Checklist</option>
                    </select>
                  </div>
                  <input
                    type="text"
                    placeholder="Description"
                    value={newReference.description}
                    onChange={(e) => setNewReference({...newReference, description: e.target.value})}
                    className="w-full bg-gray-700 border border-gray-600 rounded px-2 py-1 text-sm text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <div className="grid grid-cols-2 gap-3">
                    <input
                      type="text"
                      placeholder="Category"
                      value={newReference.category}
                      onChange={(e) => setNewReference({...newReference, category: e.target.value})}
                      className="bg-gray-700 border border-gray-600 rounded px-2 py-1 text-sm text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                    <input
                      type="text"
                      placeholder="Author"
                      value={newReference.author}
                      onChange={(e) => setNewReference({...newReference, author: e.target.value})}
                      className="bg-gray-700 border border-gray-600 rounded px-2 py-1 text-sm text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <input
                    type="text"
                    placeholder="Tags (comma-separated)"
                    value={newReference.tags}
                    onChange={(e) => setNewReference({...newReference, tags: e.target.value})}
                    className="w-full bg-gray-700 border border-gray-600 rounded px-2 py-1 text-sm text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <textarea
                    placeholder="Content (markdown supported)"
                    value={newReference.content}
                    onChange={(e) => setNewReference({...newReference, content: e.target.value})}
                    rows={4}
                    className="w-full bg-gray-700 border border-gray-600 rounded px-2 py-1 text-sm text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <div className="flex space-x-2">
                    <button
                      onClick={addNewReference}
                      disabled={!newReference.title.trim() || !newReference.content.trim()}
                      className="bg-green-600 hover:bg-green-700 disabled:bg-gray-600 text-white px-3 py-1 rounded text-sm transition-colors"
                    >
                      Add Reference
                    </button>
                    <button
                      onClick={() => setShowAddReference(false)}
                      className="bg-gray-600 hover:bg-gray-700 text-white px-3 py-1 rounded text-sm transition-colors"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Search */}
            <div className="flex space-x-2">
              <input
                type="text"
                placeholder="Search references..."
                value={referenceSearchQuery}
                onChange={(e) => setReferenceSearchQuery(e.target.value)}
                className="flex-1 bg-gray-700 border border-gray-600 rounded px-2 py-1 text-sm text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-3">
            {!isReferencesLoaded ? (
              <div className="text-center text-gray-400 py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500 mx-auto mb-2"></div>
                Loading references...
              </div>
            ) : referenceSearchResults.length > 0 ? (
              <div className="pb-8">
                <div className="px-3 py-2 text-xs text-gray-500 border-b border-gray-700 mb-3">
                  Found {referenceSearchResults.length} reference{referenceSearchResults.length !== 1 ? 's' : ''} matching "{referenceSearchQuery}"
                </div>
                <div className="space-y-3">
                  {referenceSearchResults.map((reference) => (
                    <div
                      key={reference.id}
                      className="p-3 bg-gray-800 rounded border border-gray-600 cursor-pointer hover:bg-gray-700 transition-colors"
                      onClick={() => toggleReferenceExpansion(reference.id)}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center space-x-2 mb-1">
                            <div className="font-medium text-sm text-white break-words">{reference.title}</div>
                            <span className={`text-xs px-2 py-0.5 rounded ${
                              reference.type === 'playbook' ? 'bg-red-600' :
                              reference.type === 'sop' ? 'bg-orange-600' :
                              reference.type === 'guideline' ? 'bg-blue-600' :
                              reference.type === 'template' ? 'bg-green-600' :
                              'bg-purple-600'
                            } text-white`}>
                              {reference.type.toUpperCase()}
                            </span>
                            {reference.isUserCreated && (
                              <span className="text-xs px-2 py-0.5 rounded bg-yellow-600 text-white">
                                USER
                              </span>
                            )}
                          </div>
                          <div className="text-sm text-gray-200 mb-2 break-words leading-relaxed">
                            {reference.description}
                            {!expandedReferences.has(reference.id) && (
                              <div className="mt-2 text-xs text-gray-400 italic">
                                Click to view full content...
                              </div>
                            )}
                          </div>
                          <div className="flex items-center space-x-4 text-xs text-gray-400">
                            <span className="bg-gray-700 px-2 py-1 rounded">{reference.category}</span>
                            {reference.author && <span>By <span className="text-gray-300">{reference.author}</span></span>}
                            <span>Updated <span className="text-gray-300">{reference.lastModified}</span></span>
                          </div>
                          {reference.tags.length > 0 && (
                            <div className="flex flex-wrap gap-1 mt-2">
                              {reference.tags.map((tag) => (
                                <span key={tag} className="text-xs bg-blue-900 text-blue-200 px-2 py-1 rounded border border-blue-700">
                                  {tag}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                        <div className="text-blue-400 ml-2 flex-shrink-0">
                          {expandedReferences.has(reference.id) ? '▼' : '▶'}
                        </div>
                      </div>
                      {expandedReferences.has(reference.id) && (
                        <div className="mt-3 pt-3 border-t border-gray-600">
                          <div className="max-h-80 overflow-y-auto bg-gray-900 p-4 rounded border border-gray-700">
                            <div className="text-sm text-gray-100 leading-relaxed">
                              {parseMarkdownContent(reference.content || referencesService.getReferenceContent(reference.id))}
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="pb-8">
                <div className="space-y-0">
                  {referenceCategories.map((category) => (
                    <div key={category.id} className="border-b border-gray-700 last:border-b-0">
                      <button
                        onClick={() => setSelectedReferenceCategory(selectedReferenceCategory === category.id ? null : category.id)}
                        className="w-full px-3 py-3 text-left hover:bg-gray-750 transition-colors"
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex-1 min-w-0">
                            <div className="font-medium text-sm text-white break-words">{category.name}</div>
                            <div className="text-xs text-gray-400 mt-1">{category.description}</div>
                          </div>
                          <div className="text-gray-400 ml-2">
                            {selectedReferenceCategory === category.id ? '−' : '+'}
                          </div>
                        </div>
                      </button>
                      {selectedReferenceCategory === category.id && (
                        <div className="px-3 pb-3 bg-gray-750">
                          <div className="space-y-2 pb-4">
                            {category.references.map((reference) => (
                              <div
                                key={reference.id}
                                className="p-3 bg-gray-800 rounded border border-gray-600 cursor-pointer hover:bg-gray-700 transition-colors"
                                onClick={() => toggleReferenceExpansion(reference.id)}
                              >
                                <div className="flex items-start justify-between">
                                  <div className="flex-1 min-w-0">
                                    <div className="flex items-center space-x-2 mb-1">
                                      <div className="font-medium text-sm text-white break-words">{reference.title}</div>
                                      <span className={`text-xs px-2 py-0.5 rounded ${
                                        reference.type === 'playbook' ? 'bg-red-600' :
                                        reference.type === 'sop' ? 'bg-orange-600' :
                                        reference.type === 'guideline' ? 'bg-blue-600' :
                                        reference.type === 'template' ? 'bg-green-600' :
                                        'bg-purple-600'
                                      } text-white`}>
                                        {reference.type.toUpperCase()}
                                      </span>
                                      {reference.isUserCreated && (
                                        <span className="text-xs px-2 py-0.5 rounded bg-yellow-600 text-white">
                                          USER
                                        </span>
                                      )}
                                    </div>
                                    <div className="text-sm text-gray-200 mb-2 break-words leading-relaxed">
                                      {reference.description}
                                      {!expandedReferences.has(reference.id) && (
                                        <div className="mt-2 text-xs text-gray-400 italic">
                                          Click to view full content...
                                        </div>
                                      )}
                                    </div>
                                    <div className="flex items-center space-x-4 text-xs text-gray-500">
                                      {reference.author && <span>By {reference.author}</span>}
                                      <span>Updated {reference.lastModified}</span>
                                    </div>
                                    {reference.tags.length > 0 && (
                                      <div className="flex flex-wrap gap-1 mt-2">
                                        {reference.tags.map((tag) => (
                                          <span key={tag} className="text-xs bg-gray-700 text-gray-300 px-2 py-0.5 rounded">
                                            {tag}
                                          </span>
                                        ))}
                                      </div>
                                    )}
                                  </div>
                                  <div className="text-blue-400 ml-2 flex-shrink-0">
                                    {expandedReferences.has(reference.id) ? '▼' : '▶'}
                                  </div>
                                </div>
                                {expandedReferences.has(reference.id) && (
                                  <div className="mt-3 pt-3 border-t border-gray-600">
                                    <div className="max-h-80 overflow-y-auto bg-gray-900 p-4 rounded border border-gray-700">
                                      <div className="text-sm text-gray-100 leading-relaxed">
                                        {parseMarkdownContent(reference.content || referencesService.getReferenceContent(reference.id))}
                                      </div>
                                    </div>
                                  </div>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* MITRE ATT&CK Tab */}
      {activeTab === 'attack' && (
        <div className="flex flex-col h-full">
          <div className="p-3 border-b border-gray-700 flex-shrink-0">
            <h3 className="text-sm font-medium text-white mb-2">MITRE ATT&CK Framework</h3>
            <p className="text-xs text-gray-400 mb-3">Browse adversary tactics and techniques</p>
            <div className="flex space-x-2">
              <input
                type="text"
                placeholder="Search ATT&CK techniques..."
                value={attackSearchQuery}
                onChange={(e) => setAttackSearchQuery(e.target.value)}
                className="flex-1 bg-gray-700 border border-gray-600 rounded px-2 py-1 text-sm text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-red-500"
              />
              {attackSearchQuery && (
                <button
                  onClick={() => setAttackSearchQuery('')}
                  className="bg-gray-600 hover:bg-gray-700 text-white px-3 py-1 rounded text-sm transition-colors whitespace-nowrap"
                >
                  Clear
                </button>
              )}
            </div>
          </div>
          <div className="flex-1 overflow-y-auto min-h-0">
            {!isAttackLoaded ? (
              <div className="flex items-center justify-center h-full min-h-96">
                <div className="text-center text-gray-400">
                  <ExclamationTriangleIcon className="w-12 h-12 mx-auto mb-2 opacity-50" />
                  <p>Loading ATT&CK data...</p>
                  <button
                    onClick={() => {
                      setIsAttackLoaded(false);
                      setAttackTactics([]);
                      // Retry loading
                      const loadAttackData = async () => {
                        try {
                          console.log('Retrying to load ATT&CK data...');
                          await attackService.loadAttackData();
                          const tactics = attackService.getTactics();
                          setAttackTactics(tactics);
                          setIsAttackLoaded(true);
                        } catch (error) {
                          console.error('Retry failed:', error);
                        }
                      };
                      loadAttackData();
                    }}
                    className="mt-2 bg-red-600 hover:bg-red-700 text-white px-3 py-1 rounded text-sm transition-colors"
                  >
                    Retry
                  </button>
                </div>
              </div>
            ) : attackSearchResults.length > 0 ? (
              <div className="p-3">
                <h4 className="text-sm font-medium text-white mb-3">Search Results ({attackSearchResults.length})</h4>
                <div className="space-y-2 pb-8">
                  {attackSearchResults.map((technique) => (
                    <div
                      key={technique.id}
                      className="p-3 bg-gray-800 rounded border border-gray-600 cursor-pointer hover:bg-gray-700 transition-colors"
                      onClick={() => setSelectedTechnique(selectedTechnique?.id === technique.id ? null : technique)}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1 min-w-0">
                          <div className="font-medium text-sm text-white break-words">{technique.name}</div>
                          <div className="text-xs text-red-400 mt-1 break-all">{technique.id}</div>
                          <div className="text-xs text-orange-400 mt-1 break-words">Tactic: {technique.tactic}</div>
                          <div className="text-xs text-blue-400 mt-1 break-words">Platforms: {technique.platforms.join(', ')}</div>
                          {technique.description && (
                            <div className="text-xs text-gray-400 mt-2 leading-relaxed break-words whitespace-pre-wrap overflow-hidden">
                              {technique.description.length > 200 
                                ? `${technique.description.substring(0, 200)}...` 
                                : technique.description
                              }
                            </div>
                          )}
                        </div>
                        {selectedTechnique?.id === technique.id && (
                          <div className="text-red-400 ml-2 flex-shrink-0">✓</div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="pb-8">
                <div className="px-3 py-2 text-xs text-gray-500 border-b border-gray-700">
                  Showing {attackTactics.length} ATT&CK tactics
                </div>
                <div className="space-y-0">
                  {attackTactics.map((tactic) => (
                    <div key={tactic.id} className="border-b border-gray-700 last:border-b-0">
                  <button
                    onClick={() => setSelectedTactic(selectedTactic === tactic.id ? null : tactic.id)}
                    className="w-full p-3 text-left hover:bg-gray-700 transition-colors"
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="font-medium text-red-400 text-sm">{tactic.name}</div>
                        <div className="text-xs text-gray-500 mt-1">{tactic.id}</div>
                            <div className="text-xs text-gray-500 mt-1">{tactic.techniques.length} techniques</div>
                      </div>
                      <span className="text-gray-400">{selectedTactic === tactic.id ? '−' : '+'}</span>
                    </div>
                  </button>
                  {selectedTactic === tactic.id && (
                        <div className="px-3 pb-3 bg-gray-750">
                      <p className="text-xs text-gray-400 mb-3">{tactic.description}</p>
                          <div className="space-y-2 pb-4">
                        {tactic.techniques.map((technique) => (
                          <div
                            key={technique.id}
                                className="p-3 bg-gray-800 rounded border border-gray-600 cursor-pointer hover:bg-gray-700 transition-colors"
                                onClick={() => setSelectedTechnique(selectedTechnique?.id === technique.id ? null : technique)}
                              >
                                <div className="flex items-start justify-between">
                                  <div className="flex-1 min-w-0">
                                    <div className="font-medium text-sm text-white break-words">{technique.name}</div>
                                    <div className="text-xs text-red-400 mt-1 break-all">{technique.id}</div>
                                    <div className="text-xs text-blue-400 mt-1 break-words">Platforms: {technique.platforms.join(', ')}</div>
                                    {technique.description && (
                                      <div className="text-xs text-gray-400 mt-2 leading-relaxed break-words whitespace-pre-wrap overflow-hidden">
                                        {technique.description.length > 200 
                                          ? `${technique.description.substring(0, 200)}...` 
                                          : technique.description
                                        }
                                      </div>
                                    )}
                                  </div>
                                  {selectedTechnique?.id === technique.id && (
                                    <div className="text-red-400 ml-2 flex-shrink-0">✓</div>
                                  )}
                                </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* MITRE D3FEND Tab */}
      {activeTab === 'd3fend' && (
        <div className="flex flex-col h-full">
          <div className="p-3 border-b border-gray-700 flex-shrink-0">
            <h3 className="text-sm font-medium text-white mb-2">MITRE D3FEND Framework</h3>
            <p className="text-xs text-gray-400 mb-3">Browse defensive countermeasures</p>
            <div className="flex space-x-2">
              <input
                type="text"
                placeholder="Search D3FEND techniques..."
                value={d3fendSearchQuery}
                onChange={(e) => setD3fendSearchQuery(e.target.value)}
                className="flex-1 bg-gray-700 border border-gray-600 rounded px-2 py-1 text-sm text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-green-500"
              />
              {d3fendSearchQuery && (
                <button
                  onClick={() => setD3fendSearchQuery('')}
                  className="bg-gray-600 hover:bg-gray-700 text-white px-3 py-1 rounded text-sm transition-colors whitespace-nowrap"
                >
                  Clear
                </button>
              )}
            </div>
          </div>
          <div className="flex-1 overflow-y-auto min-h-0" style={{ maxHeight: 'calc(100vh - 300px)' }}>
            {!isD3fendLoaded ? (
              <div className="flex items-center justify-center h-full min-h-96">
                <div className="text-center text-gray-400">
                  <ShieldCheckIcon className="w-12 h-12 mx-auto mb-2 opacity-50" />
                  <p>Loading D3FEND data...</p>
                  <button
                    onClick={() => {
                      setIsD3fendLoaded(false);
                      setD3fendCategories([]);
                      // Retry loading
                      const loadD3fendData = async () => {
                        try {
                          console.log('Retrying to load D3FEND data...');
                          await d3fendService.loadD3fendData();
                          const categories = d3fendService.getCategories();
                          setD3fendCategories(categories);
                          setIsD3fendLoaded(true);
                        } catch (error) {
                          console.error('Retry failed:', error);
                        }
                      };
                      loadD3fendData();
                    }}
                    className="mt-2 bg-green-600 hover:bg-green-700 text-white px-3 py-1 rounded text-sm transition-colors"
                  >
                    Retry
                  </button>
                </div>
              </div>
            ) : d3fendSearchResults.length > 0 ? (
              <div className="p-3">
                <h4 className="text-sm font-medium text-white mb-3">Search Results ({d3fendSearchResults.length})</h4>
                <div className="space-y-2 pb-8">
                  {d3fendSearchResults.map((technique) => (
                    <div
                      key={technique.id}
                      className="p-3 bg-gray-800 rounded border border-gray-600 cursor-pointer hover:bg-gray-700 transition-colors"
                      onClick={() => setSelectedD3fendTechnique(selectedD3fendTechnique?.id === technique.id ? null : technique)}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1 min-w-0">
                          <div className="font-medium text-sm text-white break-words">{technique.technique || 'Unnamed Technique'}</div>
                          <div className="text-xs text-green-400 mt-1 break-all">{technique.id}</div>
                          <div className="text-xs text-orange-400 mt-1 break-words">Tactic: {technique.tactic}</div>
                          {technique.level0 && (
                            <div className="text-xs text-blue-400 mt-1 break-words">Level 0: {technique.level0}</div>
                          )}
                          {technique.level1 && (
                            <div className="text-xs text-purple-400 mt-1 break-words">Level 1: {technique.level1}</div>
                          )}
                          {technique.definition && (
                            <div className="text-xs text-gray-400 mt-2 leading-relaxed break-words whitespace-pre-wrap overflow-hidden">
                              {technique.definition.length > 200 
                                ? `${technique.definition.substring(0, 200)}...` 
                                : technique.definition
                              }
                            </div>
                          )}
                        </div>
                        {selectedD3fendTechnique?.id === technique.id && (
                          <div className="text-green-400 ml-2 flex-shrink-0">✓</div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="pb-8">
                <div className="px-3 py-2 text-xs text-gray-500 border-b border-gray-700">
                  Showing {d3fendCategories.length} D3FEND categories
                </div>
                <div className="space-y-0">
                  {d3fendCategories.map((category) => (
                    <div key={category.id} className="border-b border-gray-700 last:border-b-0">
                  <button
                    onClick={() => setSelectedD3fendCategory(selectedD3fendCategory === category.id ? null : category.id)}
                    className="w-full p-3 text-left hover:bg-gray-700 transition-colors"
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="font-medium text-green-400 text-sm">{category.name}</div>
                        <div className="text-xs text-gray-500 mt-1">{category.id}</div>
                            <div className="text-xs text-gray-500 mt-1">{category.techniques.length} techniques</div>
                      </div>
                      <span className="text-gray-400">{selectedD3fendCategory === category.id ? '−' : '+'}</span>
                    </div>
                  </button>
                  {selectedD3fendCategory === category.id && (
                        <div className="px-3 pb-3 bg-gray-750">
                      <p className="text-xs text-gray-400 mb-3">{category.description}</p>
                          <div className="space-y-2 pb-4">
                        {category.techniques.map((technique) => (
                          <div
                            key={technique.id}
                                className="p-3 bg-gray-800 rounded border border-gray-600 cursor-pointer hover:bg-gray-700 transition-colors"
                                onClick={() => setSelectedD3fendTechnique(selectedD3fendTechnique?.id === technique.id ? null : technique)}
                              >
                                <div className="flex items-start justify-between">
                                  <div className="flex-1 min-w-0">
                                    <div className="font-medium text-sm text-white break-words">{technique.technique || 'Unnamed Technique'}</div>
                                    <div className="text-xs text-green-400 mt-1 break-all">{technique.id}</div>
                                    {technique.level0 && (
                                      <div className="text-xs text-blue-400 mt-1 break-words">Level 0: {technique.level0}</div>
                                    )}
                                    {technique.level1 && (
                                      <div className="text-xs text-purple-400 mt-1 break-words">Level 1: {technique.level1}</div>
                                    )}
                                    {technique.definition && (
                                      <div className="text-xs text-gray-400 mt-2 leading-relaxed break-words whitespace-pre-wrap overflow-hidden">
                                        {technique.definition.length > 200 
                                          ? `${technique.definition.substring(0, 200)}...` 
                                          : technique.definition
                                        }
                                      </div>
                                    )}
                                  </div>
                                  {selectedD3fendTechnique?.id === technique.id && (
                                    <div className="text-green-400 ml-2 flex-shrink-0">✓</div>
                                  )}
                                </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* CVE Lookup Tab */}
      {activeTab === 'cve' && (
        <div className="flex flex-col h-full">
          <div className="p-3 border-b border-gray-700">
            <h3 className="text-sm font-medium text-white mb-2">CVE Database Lookup</h3>
            <div className="flex space-x-2 min-w-0">
              <input
                type="text"
                placeholder="Search CVE ID, description, or vendor..."
                value={cveQuery}
                onChange={(e) => setCveQuery(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && searchCve()}
                className="flex-1 min-w-0 bg-gray-700 border border-gray-600 rounded px-2 py-1 text-sm text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
              <button
                onClick={searchCve}
                disabled={isSearchingCve}
                className="bg-orange-600 hover:bg-orange-700 disabled:bg-gray-600 text-white px-3 py-1 rounded text-sm transition-colors whitespace-nowrap flex-shrink-0"
              >
                {isSearchingCve ? '...' : 'Search'}
              </button>
            </div>
          </div>
          <div className="flex-1 overflow-y-auto p-3">
            {!isCveLoaded ? (
              <div className="text-center text-gray-400 py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-orange-500 mx-auto mb-2"></div>
                Loading CVE database...
              </div>
            ) : isSearchingCve ? (
              <div className="text-center text-gray-400 py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-orange-500 mx-auto mb-2"></div>
                Searching CVEs...
              </div>
            ) : cveError ? (
              <div className="text-center text-gray-400 py-8">
                <ExclamationTriangleIcon className="w-12 h-12 mx-auto mb-4 text-red-500" />
                <p className="text-red-400 mb-2">{cveError}</p>
                <button
                  onClick={() => {
                    setCveError(null);
                    searchCve();
                  }}
                  className="text-orange-400 hover:text-orange-300 underline"
                >
                  Retry
                </button>
              </div>
            ) : cveResults.length > 0 ? (
              <div className="pb-8">
                {cveSearchResult && (
                  <div className="px-3 py-2 text-xs text-gray-500 border-b border-gray-700 mb-3">
                    {cveSearchResult.searchQuery 
                      ? `Found ${cveSearchResult.totalCount} CVEs matching "${cveSearchResult.searchQuery}"`
                      : `Showing ${cveSearchResult.totalCount} recent CVEs`
                    }
                  </div>
                )}
              <div className="space-y-3">
                {cveResults.map((cve) => (
                  <div
                    key={cve.id}
                      className="p-3 bg-gray-800 rounded border border-gray-600 cursor-pointer hover:bg-gray-700 transition-colors"
                    onClick={() => setSelectedCve(selectedCve?.id === cve.id ? null : cve)}
                  >
                      <div className="flex items-start justify-between">
                        <div className="flex-1 min-w-0">
                          <div className="font-medium text-sm text-white break-words">{cve.id}</div>
                          <div className="text-xs text-gray-400 mt-1 break-words leading-relaxed">
                            {cve.description.length > 200 
                              ? `${cve.description.substring(0, 200)}...` 
                              : cve.description
                            }
                          </div>
                          <div className="flex items-center space-x-4 mt-2 flex-wrap">
                            {cve.cvssScore && (
                              <span className={`text-xs font-medium ${getCvssColor(cve.cvssScore)}`}>
                                CVSS: {cve.cvssScore} ({cve.cvssSeverity})
                        </span>
                            )}
                            <span className="text-xs text-gray-500 break-words">{cve.vendor} - {cve.product}</span>
                            <span className="text-xs text-gray-500">{new Date(cve.publishedDate).toLocaleDateString()}</span>
                            {cve.cweId && (
                              <span className="text-xs text-blue-400 break-all">{cve.cweId}</span>
                            )}
                          </div>
                          {cve.platforms && cve.platforms.length > 0 && (
                            <div className="text-xs text-purple-400 mt-1 break-words">
                              Platforms: {cve.platforms.join(', ')}
                            </div>
                          )}
                        </div>
                        {selectedCve?.id === cve.id && (
                          <div className="text-orange-400 ml-2 flex-shrink-0">✓</div>
                        )}
                    </div>
                    {selectedCve?.id === cve.id && (
                      <div className="mt-3 pt-3 border-t border-gray-600">
                          <div className="space-y-2">
                            {cve.cweDescription && (
                              <div className="text-xs text-gray-300">
                                <span className="text-blue-400">CWE:</span> {cve.cweDescription}
                              </div>
                            )}
                            {cve.cvssVector && (
                              <div className="text-xs text-gray-300">
                                <span className="text-orange-400">Vector:</span> <span className="break-all">{cve.cvssVector}</span>
                              </div>
                            )}
                            {cve.solutions && (
                              <div className="text-xs text-gray-300">
                                <span className="text-green-400">Solution:</span> 
                                <div className="mt-1 break-words whitespace-pre-wrap">
                                  {cve.solutions.length > 300 
                                    ? `${cve.solutions.substring(0, 300)}...` 
                                    : cve.solutions
                                  }
                                </div>
                              </div>
                            )}
                            {cve.references && cve.references.length > 0 && (
                              <div className="text-xs text-gray-300">
                                <span className="text-cyan-400">References:</span>
                                <div className="mt-1 space-y-1">
                                  {cve.references.slice(0, 3).map((ref, idx) => (
                                    <div key={idx} className="break-all">
                                      <a href={ref} target="_blank" rel="noopener noreferrer" className="text-cyan-300 hover:text-cyan-200 underline">
                                        {ref}
                                      </a>
                                    </div>
                                  ))}
                                  {cve.references.length > 3 && (
                                    <div className="text-gray-500">... and {cve.references.length - 3} more</div>
                                  )}
                                </div>
                              </div>
                            )}
                          </div>
                          <div className="flex space-x-2 mt-3">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              window.open(`https://nvd.nist.gov/vuln/detail/${cve.id}`, '_blank');
                            }}
                            className="text-xs bg-orange-600 hover:bg-orange-700 text-white px-3 py-1 rounded transition-colors"
                          >
                            View on NVD
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              window.open(`https://cve.mitre.org/cgi-bin/cvename.cgi?name=${cve.id}`, '_blank');
                            }}
                            className="text-xs bg-gray-600 hover:bg-gray-700 text-white px-3 py-1 rounded transition-colors"
                          >
                            View on MITRE
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
                </div>
              </div>
            ) : (
              <div className="text-center text-gray-400 py-8">
                <MagnifyingGlassIcon className="w-12 h-12 mx-auto mb-4 text-gray-600" />
                <p>No CVEs found</p>
                <p className="text-xs mt-1">Try a different search term or click "Recent" to see recent CVEs</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default ReferencesPanel;