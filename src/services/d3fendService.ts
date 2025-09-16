export interface D3fendTechnique {
  id: string;
  tactic: string;
  technique: string;
  level0: string;
  level1: string;
  definition: string;
}

export interface D3fendCategory {
  id: string;
  name: string;
  description: string;
  techniques: D3fendTechnique[];
}

class D3fendService {
  private d3fendData: D3fendTechnique[] = [];
  private categories: D3fendCategory[] = [];

  async loadD3fendData(): Promise<void> {
    try {
      // Try different paths for the CSV file
      const possiblePaths = [
        '/data/d3fend.csv',
        './data/d3fend.csv',
        '/public/data/d3fend.csv'
      ];
      
      let csvText = '';
      let lastError: Error | null = null;
      
      for (const path of possiblePaths) {
        try {
          console.log(`Trying to load D3FEND data from: ${path}`);
          const response = await fetch(path);
          if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
          }
          csvText = await response.text();
          console.log(`Successfully loaded CSV from ${path}, length:`, csvText.length);
          break;
        } catch (error) {
          console.warn(`Failed to load from ${path}:`, error);
          lastError = error as Error;
        }
      }
      
      if (!csvText) {
        throw lastError || new Error('Failed to load D3FEND data from any path');
      }
      
      this.parseCsvData(csvText);
      console.log('Parsed techniques:', this.d3fendData.length);
      this.organizeIntoCategories();
      console.log('Organized categories:', this.categories.length);
    } catch (error) {
      console.error('Error loading D3FEND data:', error);
      throw error;
    }
  }

  private parseCsvData(csvText: string): void {
    const lines = csvText.split('\n');
    
    this.d3fendData = lines.slice(1)
      .filter(line => line.trim())
      .map(line => {
        // Handle CSV parsing with proper comma handling
        const values = this.parseCsvLine(line);
        return {
          id: values[0]?.trim() || '',
          tactic: values[1]?.trim() || '',
          technique: values[2]?.trim() || '',
          level0: values[3]?.trim() || '',
          level1: values[4]?.trim() || '',
          definition: values[5]?.trim() || ''
        };
      })
      .filter(item => item.id && item.tactic && item.id.startsWith('D3-')); // Filter out empty rows and ensure valid D3FEND IDs
  }

  private parseCsvLine(line: string): string[] {
    const result: string[] = [];
    let current = '';
    let inQuotes = false;
    
    for (let i = 0; i < line.length; i++) {
      const char = line[i];
      
      if (char === '"') {
        inQuotes = !inQuotes;
      } else if (char === ',' && !inQuotes) {
        result.push(current.trim());
        current = '';
      } else {
        current += char;
      }
    }
    
    result.push(current.trim());
    return result;
  }

  private organizeIntoCategories(): void {
    const categoryMap = new Map<string, D3fendCategory>();

    this.d3fendData.forEach(technique => {
      const categoryId = technique.tactic;
      const categoryName = this.getCategoryDisplayName(technique.tactic);
      
      if (!categoryMap.has(categoryId)) {
        categoryMap.set(categoryId, {
          id: categoryId,
          name: categoryName,
          description: this.getCategoryDescription(technique.tactic),
          techniques: []
        });
      }
      
      categoryMap.get(categoryId)!.techniques.push(technique);
    });

    this.categories = Array.from(categoryMap.values())
      .sort((a, b) => a.name.localeCompare(b.name));
  }

  private getCategoryDisplayName(tactic: string): string {
    const displayNames: { [key: string]: string } = {
      'Model': 'Modeling & Assessment',
      'Harden': 'System Hardening',
      'Detect': 'Detection & Analysis',
      'Isolate': 'Isolation & Access Control',
      'Deceive': 'Deception & Honeypots',
      'Evict': 'Eviction & Removal',
      'Restore': 'Restoration & Recovery'
    };
    return displayNames[tactic] || tactic;
  }

  private getCategoryDescription(tactic: string): string {
    const descriptions: { [key: string]: string } = {
      'Model': 'Techniques for modeling and assessing organizational assets, networks, and systems',
      'Harden': 'Techniques for hardening systems, applications, and platforms against attacks',
      'Detect': 'Techniques for detecting and analyzing malicious activities and anomalies',
      'Isolate': 'Techniques for isolating systems and controlling access to resources',
      'Deceive': 'Techniques for deploying deception and honeypot systems',
      'Evict': 'Techniques for evicting malicious processes and removing threats',
      'Restore': 'Techniques for restoring systems and access after security incidents'
    };
    return descriptions[tactic] || `Techniques related to ${tactic.toLowerCase()}`;
  }

  getCategories(): D3fendCategory[] {
    return this.categories;
  }

  getTechniques(): D3fendTechnique[] {
    return this.d3fendData;
  }

  searchTechniques(query: string): D3fendTechnique[] {
    if (!query.trim()) return this.d3fendData;
    
    const lowerQuery = query.toLowerCase();
    return this.d3fendData.filter(technique =>
      technique.id.toLowerCase().includes(lowerQuery) ||
      technique.technique.toLowerCase().includes(lowerQuery) ||
      technique.level0.toLowerCase().includes(lowerQuery) ||
      technique.level1.toLowerCase().includes(lowerQuery) ||
      technique.definition.toLowerCase().includes(lowerQuery)
    );
  }

  getTechniqueById(id: string): D3fendTechnique | undefined {
    return this.d3fendData.find(technique => technique.id === id);
  }

  getTechniquesByTactic(tactic: string): D3fendTechnique[] {
    return this.d3fendData.filter(technique => technique.tactic === tactic);
  }

  getTechniquesByLevel0(level0: string): D3fendTechnique[] {
    return this.d3fendData.filter(technique => technique.level0 === level0);
  }

  getTechniquesByLevel1(level1: string): D3fendTechnique[] {
    return this.d3fendData.filter(technique => technique.level1 === level1);
  }

  // Get all unique level0 categories
  getLevel0Categories(): string[] {
    const level0s = this.d3fendData
      .map(technique => technique.level0)
      .filter(level0 => level0.trim())
      .filter((value, index, self) => self.indexOf(value) === index);
    
    return level0s.sort();
  }

  // Get all unique level1 categories
  getLevel1Categories(): string[] {
    const level1s = this.d3fendData
      .map(technique => technique.level1)
      .filter(level1 => level1.trim())
      .filter((value, index, self) => self.indexOf(value) === index);
    
    return level1s.sort();
  }

  // Get techniques grouped by level0
  getTechniquesGroupedByLevel0(): { [level0: string]: D3fendTechnique[] } {
    const grouped: { [level0: string]: D3fendTechnique[] } = {};
    
    this.d3fendData.forEach(technique => {
      if (technique.level0) {
        if (!grouped[technique.level0]) {
          grouped[technique.level0] = [];
        }
        grouped[technique.level0].push(technique);
      }
    });
    
    return grouped;
  }

  // Get techniques grouped by level1
  getTechniquesGroupedByLevel1(): { [level1: string]: D3fendTechnique[] } {
    const grouped: { [level1: string]: D3fendTechnique[] } = {};
    
    this.d3fendData.forEach(technique => {
      if (technique.level1) {
        if (!grouped[technique.level1]) {
          grouped[technique.level1] = [];
        }
        grouped[technique.level1].push(technique);
      }
    });
    
    return grouped;
  }
}

export const d3fendService = new D3fendService();
