import React, { useState, useEffect } from 'react';
import { ChevronRightIcon, ChevronDownIcon, PlusIcon, DocumentTextIcon, LinkIcon } from '@heroicons/react/24/outline';
import { intelService, IntelNote } from '../services/intelService';



const IntelPanel: React.FC = () => {
  const [notes, setNotes] = useState<IntelNote[]>([]);
  const [expandedSections, setExpandedSections] = useState({
    notes: true
  });
  const [selectedNote, setSelectedNote] = useState<IntelNote | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  // Load data from service
  useEffect(() => {
    const loadData = async () => {
      try {
        const notesData = await intelService.getNotes();
        setNotes(notesData);
      } catch (error) {
        console.error('Error loading intel data:', error);
      }
    };
    
    loadData();
  }, []);

  const toggleSection = (section: keyof typeof expandedSections) => {
    setExpandedSections(prev => ({
      ...prev,
      [section]: !prev[section]
    }));
  };

  const addNote = () => {
    const newNote: IntelNote = {
      id: Date.now().toString(),
      title: 'New Intel Finding',
      content: '',
      tags: [],
      createdAt: new Date(),
      updatedAt: new Date(),
      type: 'finding',
      priority: 'medium',
      status: 'open',
      linkedItems: { 
        cves: [], 
        ips: [], 
        hashes: [], 
        cases: [],
        osVersions: [],
        openPorts: [],
        softwareVersions: [],
        domains: [],
        userAgents: [],
        filePaths: []
      }
    };
    setNotes(prev => [newNote, ...prev]);
    setSelectedNote(newNote);
    setIsEditing(true);
  };

  const saveNote = async (note: IntelNote) => {
    try {
      await intelService.saveNote(note);
      // Reload notes to get updated data
      const updatedNotes = await intelService.getNotes();
      setNotes(updatedNotes);
      setIsEditing(false);
    } catch (error) {
      console.error('Error saving note:', error);
    }
  };

  const deleteNote = async (noteId: string) => {
    try {
      await intelService.deleteNote(noteId);
      // Reload notes to get updated data
      const updatedNotes = await intelService.getNotes();
      setNotes(updatedNotes);
      
      if (selectedNote?.id === noteId) {
        setSelectedNote(null);
        setIsEditing(false);
      }
    } catch (error) {
      console.error('Error deleting note:', error);
    }
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'finding': return '🔍';
      case 'vulnerability': return '⚠️';
      case 'infrastructure': return '🏗️';
      case 'threat': return '🕵️';
      case 'indicator': return '🎯';
      case 'timeline': return '⏰';
      default: return '📝';
    }
  };



  const filteredNotes = notes.filter(note =>
    note.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    note.content.toLowerCase().includes(searchTerm.toLowerCase()) ||
    note.tags.some(tag => tag.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  return (
    <div className="flex flex-col h-full">
      {/* Search Bar */}
      <div className="p-3 border-b border-gray-700 bg-gray-800">
        <div className="flex items-center justify-between mb-2">
          <div className="flex space-x-1">
            <button 
              onClick={addNote}
              className="text-gray-400 hover:text-white p-1 hover:bg-gray-700 rounded transition-colors"
              title="Add new note"
            >
              <PlusIcon className="w-4 h-4" />
            </button>
            <button className="text-gray-400 hover:text-white p-1 hover:bg-gray-700 rounded transition-colors" title="Link items">
              <LinkIcon className="w-4 h-4" />
            </button>
          </div>
        </div>
        <div className="relative">
          <input
            type="text"
            placeholder="Search intel findings, CVEs, IPs, hashes..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-gray-700 border border-gray-600 rounded px-2 py-1 text-sm text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto">
        {/* Structured Notes Section */}
        <div className="border-b border-gray-700">
          <button
            onClick={() => toggleSection('notes')}
            className="w-full flex items-center justify-between p-3 text-left text-gray-300 hover:bg-gray-800 transition-colors"
          >
            <div className="flex items-center">
              <DocumentTextIcon className="w-4 h-4 mr-2" />
              <span className="font-medium">Security Intelligence</span>
              <span className="ml-2 text-xs bg-blue-600 text-white px-2 py-0.5 rounded">
                {notes.length}
              </span>
            </div>
            {expandedSections.notes ? (
              <ChevronDownIcon className="w-4 h-4" />
            ) : (
              <ChevronRightIcon className="w-4 h-4" />
            )}
          </button>
          
          {expandedSections.notes && (
            <div className="px-3 pb-3 space-y-1">
              <button
                onClick={addNote}
                className="w-full text-left text-xs bg-gray-700 hover:bg-gray-600 text-gray-300 px-2 py-1 rounded transition-colors"
              >
                + New Intel Finding
              </button>
              {filteredNotes.map(note => (
                <div
                  key={note.id}
                  onClick={() => setSelectedNote(note)}
                  className={`flex items-center p-2 rounded cursor-pointer transition-colors ${
                    selectedNote?.id === note.id ? 'bg-blue-600 text-white' : 'text-gray-300 hover:bg-gray-800'
                  }`}
                >
                  <span className="mr-2">{getTypeIcon(note.type)}</span>
                  <div className="flex-1 min-w-0">
                    <div className="truncate text-sm font-medium">{note.title}</div>
                    <div className="text-xs opacity-75 truncate">{note.content.substring(0, 30)}...</div>
                  </div>
                  {note.tags.length > 0 && (
                    <span className="text-xs bg-gray-600 text-gray-300 px-1 py-0.5 rounded ml-1">
                      {note.tags.length}
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>






      </div>

      {/* Note Editor Modal */}
      {selectedNote && (
        <div className="absolute inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-gray-800 border border-gray-600 rounded-lg w-96 max-h-96 overflow-hidden flex flex-col">
            <div className="p-3 border-b border-gray-600 bg-gray-700">
              <div className="flex items-center justify-between">
                <h3 className="text-white font-medium">Edit Intel Finding</h3>
                <div className="flex space-x-2">
                  <button
                    onClick={() => saveNote(selectedNote)}
                    className="text-xs bg-blue-600 hover:bg-blue-700 text-white px-2 py-1 rounded"
                  >
                    Save
                  </button>
                  <button
                    onClick={() => deleteNote(selectedNote.id)}
                    className="text-xs bg-red-600 hover:bg-red-700 text-white px-2 py-1 rounded"
                  >
                    Delete
                  </button>
                  <button
                    onClick={() => {
                      setIsEditing(false);
                      setSelectedNote(null);
                    }}
                    className="text-xs bg-gray-600 hover:bg-gray-700 text-white px-2 py-1 rounded"
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>
            
            <div className="p-3 space-y-3 flex-1 overflow-y-auto">
              <input
                type="text"
                value={selectedNote.title}
                onChange={(e) => setSelectedNote({ ...selectedNote, title: e.target.value })}
                className="w-full bg-gray-700 border border-gray-600 rounded px-2 py-1 text-white"
                placeholder="Note title"
              />
              
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs text-gray-400 mb-1">Type</label>
                  <select
                    value={selectedNote.type}
                    onChange={(e) => setSelectedNote({ ...selectedNote, type: e.target.value as any })}
                    className="w-full bg-gray-700 border border-gray-600 rounded px-2 py-1 text-white text-sm"
                  >
                    <option value="finding">Finding</option>
                    <option value="vulnerability">Vulnerability</option>
                    <option value="infrastructure">Infrastructure</option>
                    <option value="threat">Threat</option>
                    <option value="indicator">Indicator</option>
                    <option value="timeline">Timeline</option>
                  </select>
                </div>
                
                <div>
                  <label className="block text-xs text-gray-400 mb-1">Priority</label>
                  <select
                    value={selectedNote.priority || 'medium'}
                    onChange={(e) => setSelectedNote({ ...selectedNote, priority: e.target.value as 'low' | 'medium' | 'high' | 'critical' })}
                    className="w-full bg-gray-700 border border-gray-600 rounded px-2 py-1 text-white text-sm"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="critical">Critical</option>
                  </select>
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs text-gray-400 mb-1">Created</label>
                  <div className="text-xs text-gray-300 bg-gray-700 border border-gray-600 rounded px-2 py-1">
                    {selectedNote.createdAt.toLocaleDateString()}
                  </div>
                </div>
                
                <div>
                  <label className="block text-xs text-gray-400 mb-1">Status</label>
                  <select
                    value={selectedNote.status || 'open'}
                    onChange={(e) => setSelectedNote({ ...selectedNote, status: e.target.value as 'open' | 'investigating' | 'resolved' | 'false-positive' })}
                    className="w-full bg-gray-700 border border-gray-600 rounded px-2 py-1 text-white text-sm"
                  >
                    <option value="open">Open</option>
                    <option value="investigating">Investigating</option>
                    <option value="resolved">Resolved</option>
                    <option value="false-positive">False Positive</option>
                  </select>
                </div>
              </div>
              
              <textarea
                value={selectedNote.content}
                onChange={(e) => setSelectedNote({ ...selectedNote, content: e.target.value })}
                className="w-full bg-gray-700 border border-gray-600 rounded px-2 py-1 text-white h-32 resize-none"
                placeholder="Describe the security finding, vulnerability, or intelligence gathered..."
              />
              
              <div>
                <label className="block text-xs text-gray-400 mb-1">Tags (comma-separated)</label>
                <input
                  type="text"
                  value={selectedNote.tags.join(', ')}
                  onChange={(e) => setSelectedNote({ 
                    ...selectedNote, 
                    tags: e.target.value.split(',').map(t => t.trim()).filter(t => t) 
                  })}
                  className="w-full bg-gray-700 border border-gray-600 rounded px-2 py-1 text-white text-sm"
                  placeholder="network, malware, c2"
                />
              </div>
              
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs text-gray-400 mb-1">CVEs (comma-separated)</label>
                  <input
                    type="text"
                    value={selectedNote.linkedItems.cves.join(', ')}
                    onChange={(e) => setSelectedNote({ 
                      ...selectedNote, 
                      linkedItems: {
                        ...selectedNote.linkedItems,
                        cves: e.target.value.split(',').map(t => t.trim()).filter(t => t)
                      }
                    })}
                    className="w-full bg-gray-700 border border-gray-600 rounded px-2 py-1 text-white text-sm"
                    placeholder="CVE-2024-1234, CVE-2024-5678"
                  />
                </div>
                
                <div>
                  <label className="block text-xs text-gray-400 mb-1">IPs (comma-separated)</label>
                  <input
                    type="text"
                    value={selectedNote.linkedItems.ips.join(', ')}
                    onChange={(e) => setSelectedNote({ 
                      ...selectedNote, 
                      linkedItems: {
                        ...selectedNote.linkedItems,
                        ips: e.target.value.split(',').map(t => t.trim()).filter(t => t)
                      }
                    })}
                    className="w-full bg-gray-700 border border-gray-600 rounded px-2 py-1 text-white text-sm"
                    placeholder="192.168.1.100, 10.0.0.50"
                  />
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs text-gray-400 mb-1">Hashes (comma-separated)</label>
                  <input
                    type="text"
                    value={selectedNote.linkedItems.hashes.join(', ')}
                    onChange={(e) => setSelectedNote({ 
                      ...selectedNote, 
                      linkedItems: {
                        ...selectedNote.linkedItems,
                        hashes: e.target.value.split(',').map(t => t.trim()).filter(t => t)
                      }
                    })}
                    className="w-full bg-gray-700 border border-gray-600 rounded px-2 py-1 text-white text-sm"
                    placeholder="abc123def456..., def456ghi789..."
                  />
                </div>
                
                <div>
                  <label className="block text-xs text-gray-400 mb-1">Cases (comma-separated)</label>
                  <input
                    type="text"
                    value={selectedNote.linkedItems.cases.join(', ')}
                    onChange={(e) => setSelectedNote({ 
                      ...selectedNote, 
                      linkedItems: {
                        ...selectedNote.linkedItems,
                        cases: e.target.value.split(',').map(t => t.trim()).filter(t => t)
                      }
                    })}
                    className="w-full bg-gray-700 border border-gray-600 rounded px-2 py-1 text-white text-sm"
                    placeholder="CASE-001, CASE-002"
                  />
                </div>
              </div>
              
              {/* Security Intelligence Specific Fields */}
              <div className="border-t border-gray-600 pt-3">
                <h4 className="text-sm font-medium text-gray-200 mb-3">Technical Details</h4>
                
                <div className="grid grid-cols-2 gap-2 mb-3">
                  <div>
                    <label className="block text-xs text-gray-400 mb-1">OS Versions</label>
                    <input
                      type="text"
                      value={selectedNote.linkedItems.osVersions?.join(', ') || ''}
                      onChange={(e) => setSelectedNote({ 
                        ...selectedNote, 
                        linkedItems: {
                          ...selectedNote.linkedItems,
                          osVersions: e.target.value.split(',').map(t => t.trim()).filter(t => t)
                        }
                      })}
                      className="w-full bg-gray-700 border border-gray-600 rounded px-2 py-1 text-white text-sm"
                      placeholder="Windows 10, Ubuntu 20.04"
                    />
                  </div>
                  
                  <div>
                    <label className="block text-xs text-gray-400 mb-1">Open Ports</label>
                    <input
                      type="text"
                      value={selectedNote.linkedItems.openPorts?.join(', ') || ''}
                      onChange={(e) => setSelectedNote({ 
                        ...selectedNote, 
                        linkedItems: {
                          ...selectedNote.linkedItems,
                          openPorts: e.target.value.split(',').map(t => t.trim()).filter(t => t)
                        }
                      })}
                      className="w-full bg-gray-700 border border-gray-600 rounded px-2 py-1 text-white text-sm"
                      placeholder="22, 80, 443, 8080"
                    />
                  </div>
                </div>
                
                <div className="grid grid-cols-2 gap-2 mb-3">
                  <div>
                    <label className="block text-xs text-gray-400 mb-1">Software Versions</label>
                    <input
                      type="text"
                      value={selectedNote.linkedItems.softwareVersions?.join(', ') || ''}
                      onChange={(e) => setSelectedNote({ 
                        ...selectedNote, 
                        linkedItems: {
                          ...selectedNote.linkedItems,
                          softwareVersions: e.target.value.split(',').map(t => t.trim()).filter(t => t)
                        }
                      })}
                      className="w-full bg-gray-700 border border-gray-600 rounded px-2 py-1 text-white text-sm"
                      placeholder="Apache 2.4.41, PHP 7.4"
                    />
                  </div>
                  
                  <div>
                    <label className="block text-xs text-gray-400 mb-1">Domains</label>
                    <input
                      type="text"
                      value={selectedNote.linkedItems.domains?.join(', ') || ''}
                      onChange={(e) => setSelectedNote({ 
                        ...selectedNote, 
                        linkedItems: {
                          ...selectedNote.linkedItems,
                          domains: e.target.value.split(',').map(t => t.trim()).filter(t => t)
                        }
                      })}
                      className="w-full bg-gray-700 border border-gray-600 rounded px-2 py-1 text-white text-sm"
                      placeholder="example.com, malicious.org"
                    />
                  </div>
                </div>
                
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs text-gray-400 mb-1">User Agents</label>
                    <input
                      type="text"
                      value={selectedNote.linkedItems.userAgents?.join(', ') || ''}
                      onChange={(e) => setSelectedNote({ 
                        ...selectedNote, 
                        linkedItems: {
                          ...selectedNote.linkedItems,
                          userAgents: e.target.value.split(',').map(t => t.trim()).filter(t => t)
                        }
                      })}
                      className="w-full bg-gray-700 border border-gray-600 rounded px-2 py-1 text-white text-sm"
                      placeholder="Mozilla/5.0, curl/7.68.0"
                    />
                  </div>
                  
                  <div>
                    <label className="block text-xs text-gray-400 mb-1">File Paths</label>
                    <input
                      type="text"
                      value={selectedNote.linkedItems.filePaths?.join(', ') || ''}
                      onChange={(e) => setSelectedNote({ 
                        ...selectedNote, 
                        linkedItems: {
                          ...selectedNote.linkedItems,
                          filePaths: e.target.value.split(',').map(t => t.trim()).filter(t => t)
                        }
                      })}
                      className="w-full bg-gray-700 border border-gray-600 rounded px-2 py-1 text-white text-sm"
                      placeholder="/var/www/html, C:\Windows\System32"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default IntelPanel;
