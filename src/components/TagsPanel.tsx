import React, { useState, useEffect } from 'react';
import { TagIcon, PlusIcon, XMarkIcon, DocumentTextIcon, PencilIcon } from '@heroicons/react/24/outline';
import { intelService } from '../services/intelService';

interface TagInfo {
  name: string;
  description: string;
  count: number;
  notes: string[];
}

const TagsPanel: React.FC = () => {
  const [tags, setTags] = useState<TagInfo[]>([]);
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [newTagName, setNewTagName] = useState('');
  const [newTagDescription, setNewTagDescription] = useState('');
  const [isAddingTag, setIsAddingTag] = useState(false);
  const [editingTag, setEditingTag] = useState<string | null>(null);
  const [editDescription, setEditDescription] = useState('');

  useEffect(() => {
    loadTags();
  }, []);

  const loadTags = async () => {
    try {
      const allTags = await intelService.getAllTags();
      const notes = await intelService.getNotes();
      
      const tagInfo: TagInfo[] = allTags.map(tag => {
        const notesWithTag = notes.filter(note => note.tags.includes(tag));
        return {
          name: tag,
          description: '', // Default empty description for existing tags
          count: notesWithTag.length,
          notes: notesWithTag.map(note => note.title)
        };
      });
      
      setTags(tagInfo);
    } catch (error) {
      console.error('Error loading tags:', error);
    }
  };

  const addTag = async () => {
    if (newTagName.trim() && !tags.find(t => t.name === newTagName.trim())) {
      try {
        // Create a new note with this tag to demonstrate
        const newNote = {
          id: Date.now().toString(),
          title: `Note with tag: ${newTagName}`,
          content: 'This note was created to demonstrate the new tag.',
          tags: [newTagName.trim()],
          createdAt: new Date(),
          updatedAt: new Date(),
          type: 'observation' as const,
          linkedItems: { cves: [], ips: [], hashes: [], cases: [] }
        };
        
        await intelService.saveNote(newNote);
        
        // Add the new tag to our local state
        const newTag: TagInfo = {
          name: newTagName.trim(),
          description: newTagDescription.trim(),
          count: 1,
          notes: [newNote.title]
        };
        
        setTags(prev => [...prev, newTag]);
        setNewTagName('');
        setNewTagDescription('');
        setIsAddingTag(false);
      } catch (error) {
        console.error('Error adding tag:', error);
      }
    }
  };

  const removeTag = async (tagName: string) => {
    try {
      // Remove tag from all notes that have it
      const notes = await intelService.getNotes();
      const notesWithTag = notes.filter(note => note.tags.includes(tagName));
      
      for (const note of notesWithTag) {
        const updatedNote = {
          ...note,
          tags: note.tags.filter(tag => tag !== tagName)
        };
        await intelService.saveNote(updatedNote);
      }
      
      loadTags(); // Reload tags
    } catch (error) {
      console.error('Error removing tag:', error);
    }
  };

  const updateTagDescription = async (tagName: string, description: string) => {
    try {
      // Update the tag description in our local state
      setTags(prev => prev.map(tag => 
        tag.name === tagName 
          ? { ...tag, description: description.trim() }
          : tag
      ));
      
      setEditingTag(null);
      setEditDescription('');
    } catch (error) {
      console.error('Error updating tag description:', error);
    }
  };

  const startEditingTag = (tagName: string, currentDescription: string) => {
    // Ensure the tag is selected when editing
    setSelectedTag(tagName);
    setEditingTag(tagName);
    setEditDescription(currentDescription);
  };

  const getTagColor = (tagName: string) => {
    const colors = [
      'bg-blue-600', 'bg-green-600', 'bg-purple-600', 'bg-red-600',
      'bg-yellow-600', 'bg-pink-600', 'bg-indigo-600', 'bg-teal-600'
    ];
    const index = tagName.charCodeAt(0) % colors.length;
    return colors[index];
  };

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="p-3 border-b border-gray-700 bg-gray-800">
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-sm font-medium text-white">All Tags</h3>
          <button
            onClick={() => setIsAddingTag(!isAddingTag)}
            className="text-gray-400 hover:text-white p-1 hover:bg-gray-700 rounded transition-colors"
            title="Add new tag"
          >
            <PlusIcon className="w-4 h-4" />
          </button>
        </div>
        
        {isAddingTag && (
          <div className="space-y-3">
            <input
              type="text"
              placeholder="New tag name..."
              value={newTagName}
              onChange={(e) => setNewTagName(e.target.value)}
              className="w-full bg-gray-700 border border-gray-600 rounded px-2 py-1 text-sm text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
              onKeyPress={(e) => e.key === 'Enter' && addTag()}
            />
            <textarea
              placeholder="Tag description (optional)..."
              value={newTagDescription}
              onChange={(e) => setNewTagDescription(e.target.value)}
              className="w-full bg-gray-700 border border-gray-600 rounded px-2 py-1 text-sm text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
              rows={2}
            />
            <div className="flex space-x-2">
              <button
                onClick={addTag}
                className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-1 rounded text-sm transition-colors"
              >
                Add
              </button>
              <button
                onClick={() => {
                  setIsAddingTag(false);
                  setNewTagName('');
                  setNewTagDescription('');
                }}
                className="flex-1 bg-gray-600 hover:bg-gray-700 text-white px-3 py-1 rounded text-sm transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Tags List */}
      <div className="flex-1 overflow-y-auto p-3">
        {tags.length === 0 ? (
          <div className="text-center text-gray-400 py-8">
            <TagIcon className="w-12 h-12 mx-auto mb-2 opacity-50" />
            <p>No tags found</p>
            <p className="text-sm opacity-75">Create notes with tags to see them here</p>
          </div>
        ) : (
          <div className="space-y-2">
            {tags.map((tag) => (
              <div
                key={tag.name}
                className={`p-3 rounded border border-gray-600 transition-colors ${
                  selectedTag === tag.name ? 'bg-indigo-700 border-indigo-400' : 'bg-gray-800 hover:bg-gray-700'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div 
                    className="flex items-center space-x-2 cursor-pointer flex-1"
                    onClick={() => setSelectedTag(selectedTag === tag.name ? null : tag.name)}
                  >
                    <span className={`inline-block w-3 h-3 rounded-full ${getTagColor(tag.name)}`}></span>
                    <span className={`font-medium ${selectedTag === tag.name ? 'text-white' : 'text-gray-100'}`}>
                      {tag.name}
                    </span>
                    <span className={`text-xs px-2 py-1 rounded ${
                      selectedTag === tag.name ? 'bg-indigo-600 text-white' : 'bg-gray-600 text-gray-200'
                    }`}>
                      {tag.count}
                    </span>
                  </div>
                  
                  <div className="flex items-center space-x-1">
                    <button
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        startEditingTag(tag.name, tag.description);
                      }}
                      onMouseDown={(e) => e.stopPropagation()}
                      className={`p-1 rounded transition-colors ${
                        selectedTag === tag.name ? 'text-indigo-200 hover:bg-indigo-600' : 'text-gray-300 hover:bg-gray-600'
                      }`}
                      title="Edit tag description"
                    >
                      <PencilIcon className="w-3 h-3" />
                    </button>
                    <button
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        removeTag(tag.name);
                      }}
                      onMouseDown={(e) => e.stopPropagation()}
                      className={`p-1 rounded transition-colors ${
                        selectedTag === tag.name ? 'text-indigo-200 hover:bg-indigo-600' : 'text-gray-300 hover:bg-gray-600'
                      }`}
                      title="Remove tag"
                    >
                      <XMarkIcon className="w-3 h-3" />
                    </button>
                  </div>
                </div>
                
                {selectedTag === tag.name && (
                  <div className="mt-3 pt-3 border-t border-gray-600">
                    {editingTag === tag.name ? (
                      <div className="mb-3">
                        <div className="text-xs text-gray-200 mb-1 font-medium">Edit Description:</div>
                        <textarea
                          value={editDescription}
                          onChange={(e) => setEditDescription(e.target.value)}
                          className="w-full bg-gray-700 border border-gray-600 rounded px-2 py-1 text-sm text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                          rows={2}
                          placeholder="Enter tag description..."
                        />
                        <div className="flex space-x-2 mt-2">
                          <button
                            onClick={() => updateTagDescription(tag.name, editDescription)}
                            className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white px-2 py-1 rounded text-xs transition-colors"
                          >
                            Save
                          </button>
                          <button
                            onClick={() => {
                              setEditingTag(null);
                              setEditDescription('');
                            }}
                            className="flex-1 bg-gray-600 hover:bg-gray-700 text-white px-2 py-1 rounded text-xs transition-colors"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="mb-3">
                        <div className="text-xs text-gray-200 mb-1 font-medium">Description:</div>
                        <div className="text-sm text-gray-100 bg-gray-700 p-2 rounded">
                          {tag.description || <span className="text-gray-400 italic">No description</span>}
                        </div>
                      </div>
                    )}
                    {tag.notes.length > 0 && (
                      <div>
                        <div className="text-xs text-gray-200 mb-2 font-medium">Notes with this tag:</div>
                        <div className="space-y-1">
                          {tag.notes.map((noteTitle, index) => (
                            <div key={index} className="flex items-center space-x-2 text-sm text-gray-100">
                              <DocumentTextIcon className="w-3 h-3 text-gray-400" />
                              <span className="truncate">{noteTitle}</span>
                            </div>
                          ))}
                        </div>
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

export default TagsPanel;
