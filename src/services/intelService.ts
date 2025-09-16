export interface IntelNote {
  id: string;
  title: string;
  content: string;
  tags: string[];
  createdAt: Date;
  updatedAt: Date;
  type: 'finding' | 'vulnerability' | 'infrastructure' | 'threat' | 'indicator' | 'timeline';
  priority?: 'low' | 'medium' | 'high' | 'critical';
  status?: 'open' | 'investigating' | 'resolved' | 'false-positive';
  linkedItems: {
    cves: string[];
    ips: string[];
    hashes: string[];
    cases: string[];
    osVersions?: string[];
    openPorts?: string[];
    softwareVersions?: string[];
    domains?: string[];
    userAgents?: string[];
    filePaths?: string[];
  };
}

export interface IntelFeed {
  id: string;
  name: string;
  type: 'mitre' | 'cve' | 'threat-actor';
  url: string;
  lastUpdated: Date;
  unreadCount: number;
}

export interface PinnedReference {
  id: string;
  title: string;
  type: 'playbook' | 'sop' | 'guideline';
  url: string;
  description: string;
}

class IntelService {
  private readonly STORAGE_KEYS = {
    NOTES: 'cypher_intel_notes',
    FEEDS: 'cypher_intel_feeds',
    REFERENCES: 'cypher_intel_references'
  };

  // Notes management
  async getNotes(): Promise<IntelNote[]> {
    try {
      const stored = localStorage.getItem(this.STORAGE_KEYS.NOTES);
      if (stored) {
        const notes = JSON.parse(stored);
        return notes.map((note: any) => ({
          ...note,
          createdAt: new Date(note.createdAt),
          updatedAt: new Date(note.updatedAt)
        }));
      }
      return this.getDefaultNotes();
    } catch (error) {
      console.error('Error loading notes:', error);
      return this.getDefaultNotes();
    }
  }

  async saveNote(note: IntelNote): Promise<void> {
    try {
      const notes = await this.getNotes();
      const existingIndex = notes.findIndex(n => n.id === note.id);
      
      if (existingIndex >= 0) {
        notes[existingIndex] = { ...note, updatedAt: new Date() };
      } else {
        notes.unshift({ ...note, createdAt: new Date(), updatedAt: new Date() });
      }
      
      localStorage.setItem(this.STORAGE_KEYS.NOTES, JSON.stringify(notes));
    } catch (error) {
      console.error('Error saving note:', error);
    }
  }

  async deleteNote(noteId: string): Promise<void> {
    try {
      const notes = await this.getNotes();
      const filteredNotes = notes.filter(n => n.id !== noteId);
      localStorage.setItem(this.STORAGE_KEYS.NOTES, JSON.stringify(filteredNotes));
    } catch (error) {
      console.error('Error deleting note:', error);
    }
  }

  // Feeds management
  async getFeeds(): Promise<IntelFeed[]> {
    try {
      const stored = localStorage.getItem(this.STORAGE_KEYS.FEEDS);
      if (stored) {
        const feeds = JSON.parse(stored);
        return feeds.map((feed: any) => ({
          ...feed,
          lastUpdated: new Date(feed.lastUpdated)
        }));
      }
      return this.getDefaultFeeds();
    } catch (error) {
      console.error('Error loading feeds:', error);
      return this.getDefaultFeeds();
    }
  }

  async updateFeedUnreadCount(feedId: string, count: number): Promise<void> {
    try {
      const feeds = await this.getFeeds();
      const feed = feeds.find(f => f.id === feedId);
      if (feed) {
        feed.unreadCount = count;
        feed.lastUpdated = new Date();
        localStorage.setItem(this.STORAGE_KEYS.FEEDS, JSON.stringify(feeds));
      }
    } catch (error) {
      console.error('Error updating feed:', error);
    }
  }

  // References management
  async getReferences(): Promise<PinnedReference[]> {
    try {
      const stored = localStorage.getItem(this.STORAGE_KEYS.REFERENCES);
      if (stored) {
        return JSON.parse(stored);
      }
      return this.getDefaultReferences();
    } catch (error) {
      console.error('Error loading references:', error);
      return this.getDefaultReferences();
    }
  }

  async saveReference(reference: PinnedReference): Promise<void> {
    try {
      const references = await this.getReferences();
      const existingIndex = references.findIndex(r => r.id === reference.id);
      
      if (existingIndex >= 0) {
        references[existingIndex] = reference;
      } else {
        references.push(reference);
      }
      
      localStorage.setItem(this.STORAGE_KEYS.REFERENCES, JSON.stringify(references));
    } catch (error) {
      console.error('Error saving reference:', error);
    }
  }

  async deleteReference(referenceId: string): Promise<void> {
    try {
      const references = await this.getReferences();
      const filteredReferences = references.filter(r => r.id !== referenceId);
      localStorage.setItem(this.STORAGE_KEYS.REFERENCES, JSON.stringify(filteredReferences));
    } catch (error) {
      console.error('Error deleting reference:', error);
    }
  }

  // Search functionality
  async searchNotes(query: string): Promise<IntelNote[]> {
    const notes = await this.getNotes();
    const lowerQuery = query.toLowerCase();
    
    return notes.filter(note =>
      note.title.toLowerCase().includes(lowerQuery) ||
      note.content.toLowerCase().includes(lowerQuery) ||
      note.tags.some(tag => tag.toLowerCase().includes(lowerQuery)) ||
      note.linkedItems.cves.some(cve => cve.toLowerCase().includes(lowerQuery)) ||
      note.linkedItems.ips.some(ip => ip.toLowerCase().includes(lowerQuery)) ||
      note.linkedItems.hashes.some(hash => hash.toLowerCase().includes(lowerQuery))
    );
  }

  // Get all unique tags
  async getAllTags(): Promise<string[]> {
    const notes = await this.getNotes();
    const allTags = notes.flatMap(note => note.tags);
    return Array.from(new Set(allTags)).sort();
  }

  // Get notes by tag
  async getNotesByTag(tag: string): Promise<IntelNote[]> {
    const notes = await this.getNotes();
    return notes.filter(note => note.tags.includes(tag));
  }

  // Default data
  private getDefaultNotes(): IntelNote[] {
    return [
      {
        id: '1',
        title: 'Suspicious Network Activity',
        content: 'Detected unusual outbound connections to known C2 servers. Multiple connections to IPs in suspicious ranges. Need to investigate further.',
        tags: ['network', 'c2', 'malware', 'investigation'],
        createdAt: new Date('2024-01-15'),
        updatedAt: new Date('2024-01-15'),
        type: 'finding',
        linkedItems: {
          cves: ['CVE-2024-1234'],
          ips: ['192.168.1.100', '10.0.0.50'],
          hashes: ['abc123def456...'],
          cases: ['CASE-001']
        }
      },
      {
        id: '2',
        title: 'Phishing Campaign Analysis',
        content: 'New spear-phishing campaign targeting finance department. Emails contain malicious attachments with embedded macros. Similar to recent campaigns.',
        tags: ['phishing', 'social-engineering', 'finance', 'malware'],
        createdAt: new Date('2024-01-14'),
        updatedAt: new Date('2024-01-14'),
        type: 'hypothesis',
        linkedItems: {
          cves: [],
          ips: ['10.0.0.50'],
          hashes: ['def456ghi789...'],
          cases: ['CASE-002']
        }
      }
    ];
  }

  private getDefaultFeeds(): IntelFeed[] {
    return [
      {
        id: '1',
        name: 'MITRE ATT&CK Updates',
        type: 'mitre',
        url: 'https://attack.mitre.org/',
        lastUpdated: new Date('2024-01-15'),
        unreadCount: 3
      },
      {
        id: '2',
        name: 'CVE Database',
        type: 'cve',
        url: 'https://nvd.nist.gov/vuln/data-feeds',
        lastUpdated: new Date('2024-01-15'),
        unreadCount: 15
      },
      {
        id: '3',
        name: 'Threat Actor Reports',
        type: 'threat-actor',
        url: 'https://example.com/threat-intel',
        lastUpdated: new Date('2024-01-14'),
        unreadCount: 2
      }
    ];
  }

  private getDefaultReferences(): PinnedReference[] {
    return [
      {
        id: '1',
        title: 'Incident Response Playbook',
        type: 'playbook',
        url: '/playbooks/ir-playbook',
        description: 'Standard procedures for incident response and containment'
      },
      {
        id: '2',
        title: 'Malware Analysis SOP',
        type: 'sop',
        url: '/sops/malware-analysis',
        description: 'Step-by-step malware analysis and reverse engineering process'
      },
      {
        id: '3',
        title: 'Network Forensics Guide',
        type: 'guideline',
        url: '/guidelines/network-forensics',
        description: 'Best practices for network traffic analysis and investigation'
      }
    ];
  }
}

export const intelService = new IntelService();
