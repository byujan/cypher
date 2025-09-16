import React, { useState, useEffect } from 'react';
import { DocumentTextIcon, PlusIcon, PencilIcon, TrashIcon, TagIcon } from '@heroicons/react/24/outline';
import { intelService, IntelNote } from '../services/intelService';

const NotesPanel: React.FC = () => {
  const [notes, setNotes] = useState<IntelNote[]>([]);
  const [selectedNote, setSelectedNote] = useState<IntelNote | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [isAdding, setIsAdding] = useState(false);
  const [editForm, setEditForm] = useState<Partial<IntelNote>>({});

  useEffect(() => {
    loadNotes();
  }, []);

  const loadNotes = async () => {
    try {
      const notesData = await intelService.getNotes();
      setNotes(notesData);
    } catch (error) {
      console.error('Error loading notes:', error);
    }
  };

  const addNote = async () => {
    if (editForm.title && editForm.content) {
      try {
        const newNote: IntelNote = {
          id: Date.now().toString(),
          title: editForm.title,
          content: editForm.content,
          tags: editForm.tags || [],
          createdAt: new Date(),
          updatedAt: new Date(),
          type: editForm.type || 'observation',
          linkedItems: { cves: [], ips: [], hashes: [], cases: [] }
        };
        
        await intelService.saveNote(newNote);
        setEditForm({});
        setIsAdding(false);
        loadNotes();
      } catch (error) {
        console.error('Error adding note:', error);
      }
    }
  };

  const updateNote = async () => {
    if (selectedNote && editForm.title && editForm.content) {
      try {
        const updatedNote: IntelNote = {
          ...selectedNote,
          title: editForm.title,
          content: editForm.content,
          tags: editForm.tags || [],
          type: editForm.type || 'observation',
          updatedAt: new Date()
        };
        
        await intelService.saveNote(updatedNote);
        setEditForm({});
        setIsEditing(false);
        setSelectedNote(null);
        loadNotes();
      } catch (error) {
        console.error('Error updating note:', error);
      }
    }
  };

  const deleteNote = async (noteId: string) => {
    try {
      await intelService.deleteNote(noteId);
      if (selectedNote?.id === noteId) {
        setSelectedNote(null);
        setIsEditing(false);
      }
      loadNotes();
    } catch (error) {
      console.error('Error deleting note:', error);
    }
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'observation': return 'bg-blue-600';
      case 'threat': return 'bg-red-600';
      case 'technique': return 'bg-purple-600';
      case 'vulnerability': return 'bg-orange-600';
      default: return 'bg-gray-600';
    }
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'observation': return '👁️';
      case 'threat': return '⚠️';
      case 'technique': return '🔧';
      case 'vulnerability': return '🛡️';
      default: return '📄';
    }
  };

  const startEdit = (note: IntelNote) => {
    setSelectedNote(note);
    setEditForm({
      title: note.title,
      content: note.content,
      tags: note.tags,
      type: note.type
    });
    setIsEditing(true);
  };

  const startAdd = () => {
    setEditForm({
      title: '',
      content: '',
      tags: [],
      type: 'observation'
    });
    setIsAdding(true);
    setSelectedNote(null);
  };

  const cancelEdit = () => {
    setEditForm({});
    setIsEditing(false);
    setIsAdding(false);
    setSelectedNote(null);
  };

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="p-3 border-b border-gray-700 bg-gray-800">
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-sm font-medium text-white">All Notes</h3>
          <button
            onClick={startAdd}
            className="text-gray-400 hover:text-white p-1 hover:bg-gray-700 rounded transition-colors"
            title="Add new note"
          >
            <PlusIcon className="w-4 h-4" />
          </button>
        </div>
        
        {(isAdding || isEditing) && (
          <div className="space-y-2">
            <input
              type="text"
              placeholder="Title"
              value={editForm.title || ''}
              onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
              className="w-full bg-gray-700 border border-gray-600 rounded px-2 py-1 text-sm text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            
            <select
              value={editForm.type || 'observation'}
              onChange={(e) => setEditForm({ ...editForm, type: e.target.value as any })}
              className="w-full bg-gray-700 border border-gray-600 rounded px-2 py-1 text-sm text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="observation">Observation</option>
              <option value="threat">Threat</option>
              <option value="technique">Technique</option>
              <option value="vulnerability">Vulnerability</option>
            </select>
            
            <textarea
              placeholder="Note content..."
              value={editForm.content || ''}
              onChange={(e) => setEditForm({ ...editForm, content: e.target.value })}
              className="w-full bg-gray-700 border border-gray-600 rounded px-2 py-1 text-sm text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 h-20 resize-none"
            />
            
            <div className="flex space-x-2">
              <button
                onClick={isAdding ? addNote : updateNote}
                className="text-xs bg-blue-600 hover:bg-blue-700 text-white px-3 py-1 rounded transition-colors"
              >
                {isAdding ? 'Add' : 'Update'}
              </button>
              <button
                onClick={cancelEdit}
                className="text-xs bg-gray-600 hover:bg-gray-700 text-white px-3 py-1 rounded transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Notes List */}
      <div className="flex-1 overflow-y-auto p-3">
        {notes.length === 0 ? (
          <div className="text-center text-gray-400 py-8">
            <DocumentTextIcon className="w-12 h-12 mx-auto mb-2 opacity-50" />
            <p>No notes found</p>
            <p className="text-sm opacity-75">Create notes and observations</p>
          </div>
        ) : (
          <div className="space-y-2">
            {notes.map((note) => (
              <div
                key={note.id}
                className={`p-3 rounded border border-gray-700 transition-colors ${
                  selectedNote?.id === note.id ? 'bg-blue-600 border-blue-500' : 'bg-gray-800 hover:bg-gray-700'
                }`}
                onClick={() => setSelectedNote(selectedNote?.id === note.id ? null : note)}
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-start space-x-2 flex-1 min-w-0">
                    <span className="text-lg">{getTypeIcon(note.type)}</span>
                    <div className="flex-1 min-w-0">
                      <div className={`font-medium truncate ${
                        selectedNote?.id === note.id ? 'text-white' : 'text-gray-300'
                      }`}>
                        {note.title}
                      </div>
                      <div className={`text-xs mt-1 ${
                        selectedNote?.id === note.id ? 'text-blue-200' : 'text-gray-500'
                      }`}>
                        {/* {note.content.substring(0, 100)}... */}
                      </div>
                      <div className="flex items-center space-x-2 mt-2">
                        <span className={`text-xs px-2 py-0.5 rounded ${
                          selectedNote?.id === note.id ? 'bg-blue-700 text-blue-200' : getTypeColor(note.type) + ' text-white'
                        }`}>
                          {note.type.toUpperCase()}
                        </span>
                        {note.tags.length > 0 && (
                          <div className="flex items-center space-x-1">
                            <TagIcon className="w-3 h-3 text-gray-500" />
                            <span className="text-xs text-gray-500">
                              {note.tags.slice(0, 2).join(', ')}
                              {note.tags.length > 2 && '...'}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex space-x-1 ml-2">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        startEdit(note);
                      }}
                      className={`p-1 rounded transition-colors ${
                        selectedNote?.id === note.id ? 'text-blue-200 hover:bg-blue-700' : 'text-gray-400 hover:bg-gray-600'
                      }`}
                      title="Edit note"
                    >
                      <PencilIcon className="w-3 h-3" />
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteNote(note.id);
                      }}
                      className={`p-1 rounded transition-colors ${
                        selectedNote?.id === note.id ? 'text-blue-200 hover:bg-blue-700' : 'text-gray-400 hover:bg-gray-600'
                      }`}
                      title="Delete note"
                    >
                      <TrashIcon className="w-3 h-3" />
                    </button>
                  </div>
                </div>
                
                {selectedNote?.id === note.id && (
                  <div className="mt-3 pt-3 border-t border-gray-600">
                    <div className="text-sm text-gray-300 whitespace-pre-wrap">
                      {note.content}
                    </div>
                    {note.tags.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1">
                        {note.tags.map((tag, index) => (
                          <span 
                            key={index}
                            className="text-xs bg-gray-700 text-gray-300 px-2 py-1 rounded"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default NotesPanel;
