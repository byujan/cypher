export interface CVE {
  id: string;
  description: string;
  cvssScore?: number;
  cvssSeverity?: string;
  cvssVector?: string;
  publishedDate: string;
  lastModifiedDate?: string;
  vendor: string;
  product: string;
  platforms?: string[];
  cweId?: string;
  cweDescription?: string;
  references?: string[];
  solutions?: string;
  state: string;
  assigner: string;
  affectedVersions?: string[];
}

export interface CVESearchResult {
  cves: CVE[];
  totalCount: number;
  searchQuery: string;
}

class CVEService {
  private cveData: CVE[] = [];
  private isLoaded = false;

  async loadCVEData(): Promise<void> {
    if (this.isLoaded) return;

    try {
      console.log('Loading CVE data from JSON files...');
      
      // Get list of all CVE directories
      const response = await fetch('/data/cve_data/2024');
      if (!response.ok) {
        throw new Error(`Failed to fetch CVE directory: ${response.status}`);
      }

      // Load a sample of CVEs from directories we know have files
      const sampleDirectories = ['0xxx', '28xxx', '45xxx'];
      const allCVEs: CVE[] = [];

      for (const dir of sampleDirectories) {
        try {
          const dirResponse = await fetch(`/data/cve_data/2024/${dir}`);
          if (dirResponse.ok) {
            // Get a sample of files from each directory (first 10)
            const files = await this.getSampleFilesFromDirectory(dir);
            const cves = await this.loadCVEsFromFiles(files);
            allCVEs.push(...cves);
          }
        } catch (error) {
          console.warn(`Failed to load CVEs from ${dir}:`, error);
        }
      }

      this.cveData = allCVEs;
      this.isLoaded = true;
      console.log(`Loaded ${this.cveData.length} CVEs`);
    } catch (error) {
      console.error('Failed to load CVE data:', error);
      throw error;
    }
  }

  private async getSampleFilesFromDirectory(directory: string): Promise<string[]> {
    // Return a hardcoded list of sample files that we know exist
    // In a production system, you'd dynamically fetch the directory listing
    const sampleFiles: { [key: string]: string[] } = {
      '0xxx': ['CVE-2024-0002.json'],
      '28xxx': ['CVE-2024-28001.json'],
      '45xxx': ['CVE-2024-45022.json']
    };

    return sampleFiles[directory] || [];
  }

  private async loadCVEsFromFiles(files: string[]): Promise<CVE[]> {
    const cves: CVE[] = [];

    for (const file of files) {
      try {
        const cve = await this.loadSingleCVE(file);
        if (cve) {
          cves.push(cve);
        }
      } catch (error) {
        console.warn(`Failed to load CVE from ${file}:`, error);
      }
    }

    return cves;
  }

  private async loadSingleCVE(filename: string): Promise<CVE | null> {
    try {
      // Extract directory from filename (e.g., CVE-2024-0002.json -> 0xxx)
      const cveId = filename.replace('.json', '');
      const cveNumber = cveId.split('-')[2];
      const directory = this.getDirectoryFromCveNumber(cveNumber);

      const response = await fetch(`/data/cve_data/2024/${directory}/${filename}`);
      if (!response.ok) {
        return null;
      }

      const cveData = await response.json();
      return this.parseCVEJSON(cveData);
    } catch (error) {
      console.warn(`Failed to load CVE ${filename}:`, error);
      return null;
    }
  }

  private getDirectoryFromCveNumber(cveNumber: string): string {
    const num = parseInt(cveNumber);
    if (num < 1000) return '0xxx';
    if (num < 10000) return `${Math.floor(num / 1000)}xxx`;
    return `${Math.floor(num / 1000)}xxx`;
  }

  private parseCVEJSON(data: any): CVE | null {
    try {
      const metadata = data.cveMetadata;
      const containers = data.containers?.cna;

      if (!metadata || !containers) {
        return null;
      }

      // Extract description
      const description = containers.descriptions?.[0]?.value || 'No description available';

      // Extract vendor and product from affected items
      const affected = containers.affected?.[0];
      const vendor = affected?.vendor || 'Unknown';
      const product = affected?.product || 'Unknown';

      // Extract platforms
      const platforms = affected?.platforms || [];

      // Extract CVSS score if available
      let cvssScore: number | undefined;
      let cvssSeverity: string | undefined;
      let cvssVector: string | undefined;

      if (containers.metrics) {
        const cvssV3 = containers.metrics.find((m: any) => m.cvssV3_1 || m.cvssV3_0);
        if (cvssV3) {
          const cvss = cvssV3.cvssV3_1 || cvssV3.cvssV3_0;
          cvssScore = cvss.baseScore;
          cvssSeverity = cvss.baseSeverity;
          cvssVector = cvss.vectorString;
        }
      }

      // Extract CWE information
      const problemTypes = containers.problemTypes?.[0]?.descriptions?.[0];
      const cweId = problemTypes?.cweId;
      const cweDescription = problemTypes?.description;

      // Extract references
      const references = containers.references?.map((ref: any) => ref.url) || [];

      // Extract solutions/workarounds
      const solutions = containers.solutions?.[0]?.value;

      // Extract affected versions
      const affectedVersions = affected?.versions?.map((v: any) => v.version) || [];

      return {
        id: metadata.cveId,
        description: description.substring(0, 500) + (description.length > 500 ? '...' : ''),
        cvssScore,
        cvssSeverity,
        cvssVector,
        publishedDate: metadata.datePublished,
        lastModifiedDate: metadata.dateUpdated,
        vendor,
        product,
        platforms,
        cweId,
        cweDescription,
        references: references.slice(0, 5), // Limit to 5 references
        solutions: solutions ? solutions.substring(0, 1000) + (solutions.length > 1000 ? '...' : '') : undefined,
        state: metadata.state,
        assigner: metadata.assignerShortName,
        affectedVersions: affectedVersions.slice(0, 10) // Limit to 10 versions
      };
    } catch (error) {
      console.error('Failed to parse CVE JSON:', error);
      return null;
    }
  }

  searchCVEs(query: string, limit: number = 100): CVESearchResult {
    if (!this.isLoaded) {
      return { cves: [], totalCount: 0, searchQuery: query };
    }

    const searchQuery = query.toLowerCase().trim();
    if (!searchQuery) {
      return { cves: [], totalCount: 0, searchQuery: '' };
    }

    const results = this.cveData.filter(cve => 
      cve.id.toLowerCase().includes(searchQuery) ||
      cve.description.toLowerCase().includes(searchQuery) ||
      cve.vendor.toLowerCase().includes(searchQuery) ||
      cve.product.toLowerCase().includes(searchQuery) ||
      cve.cweId?.toLowerCase().includes(searchQuery) ||
      cve.assigner.toLowerCase().includes(searchQuery)
    );

    return {
      cves: results.slice(0, limit),
      totalCount: results.length,
      searchQuery: query
    };
  }

  getRecentCVEs(limit: number = 50): CVE[] {
    if (!this.isLoaded) {
      return [];
    }

    return this.cveData
      .sort((a, b) => new Date(b.publishedDate).getTime() - new Date(a.publishedDate).getTime())
      .slice(0, limit);
  }

  getCVEById(id: string): CVE | undefined {
    return this.cveData.find(cve => cve.id === id);
  }

  async loadSpecificCVE(cveId: string): Promise<CVE | null> {
    try {
      // Extract directory from CVE ID (e.g., CVE-2024-28001 -> 28xxx)
      const cveNumber = cveId.split('-')[2];
      const directory = this.getDirectoryFromCveNumber(cveNumber);
      const filename = `${cveId}.json`;

      const cve = await this.loadSingleCVE(filename);
      if (cve) {
        // Add to our loaded data if not already present
        const existingIndex = this.cveData.findIndex(c => c.id === cveId);
        if (existingIndex === -1) {
          this.cveData.push(cve);
        } else {
          this.cveData[existingIndex] = cve;
        }
      }
      return cve;
    } catch (error) {
      console.error(`Failed to load specific CVE ${cveId}:`, error);
      return null;
    }
  }

  getCVEsByVendor(vendor: string, limit: number = 50): CVE[] {
    if (!this.isLoaded) {
      return [];
    }

    return this.cveData
      .filter(cve => cve.vendor.toLowerCase().includes(vendor.toLowerCase()))
      .slice(0, limit);
  }

  getCVEsBySeverity(severity: string, limit: number = 50): CVE[] {
    if (!this.isLoaded) {
      return [];
    }

    return this.cveData
      .filter(cve => cve.cvssSeverity?.toLowerCase() === severity.toLowerCase())
      .slice(0, limit);
  }

  getTotalCount(): number {
    return this.cveData.length;
  }

  isDataLoaded(): boolean {
    return this.isLoaded;
  }
}

export const cveService = new CVEService();
