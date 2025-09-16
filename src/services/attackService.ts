export interface AttackTechnique {
  id: string;
  name: string;
  description: string;
  tactic: string;
  subTechniqueOf?: string;
  platforms: string[];
  dataSources: string[];
  permissionsRequired: string[];
  effectivePermissions: string[];
  systemRequirements: string[];
  networkRequirements: string[];
  remoteSupport: boolean;
  impactType: string[];
  killChainPhases: string[];
  mitreId: string;
  url: string;
}

export interface AttackTactic {
  id: string;
  name: string;
  description: string;
  techniques: AttackTechnique[];
}

class AttackService {
  private attackData: AttackTechnique[] = [];
  private tactics: AttackTactic[] = [];

  async loadAttackData(): Promise<void> {
    try {
      // Try to load from Excel file first, fallback to mock data
      try {
        await this.loadFromExcelFile();
      } catch (excelError) {
        console.warn('Failed to load from Excel file, using mock data:', excelError);
        this.loadMockAttackData();
      }
      this.organizeIntoTactics();
    } catch (error) {
      console.error('Error loading ATT&CK data:', error);
      throw error;
    }
  }

  private async loadFromExcelFile(): Promise<void> {
    try {
      // Import xlsx dynamically to avoid build issues
      const XLSX = await import('xlsx');
      
      // Fetch the Excel file
      const response = await fetch('/data/enterprise-attack-v17.1.xlsx');
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const arrayBuffer = await response.arrayBuffer();
      const workbook = XLSX.read(arrayBuffer, { type: 'array' });
      
      // Get the techniques sheet
      const sheetName = workbook.SheetNames.find(name => 
        name.toLowerCase().includes('technique') || name.toLowerCase() === 'techniques'
      ) || workbook.SheetNames[0];
      
      const worksheet = workbook.Sheets[sheetName];
      const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 });
      
      console.log('Excel file loaded, rows:', jsonData.length);
      
      if (jsonData.length < 2) {
        throw new Error('Excel file appears to be empty or invalid');
      }
      
      // Get headers (first row)
      const headers = jsonData[0] as string[];
      console.log('Excel headers:', headers);
      
      // Parse data rows
      this.attackData = [];
      for (let i = 1; i < jsonData.length; i++) {
        const row = jsonData[i] as any[];
        if (!row || row.length === 0) continue;
        
        try {
          const technique = this.parseExcelRow(headers, row);
          if (technique) {
            this.attackData.push(technique);
          }
        } catch (error) {
          console.warn(`Error parsing row ${i}:`, error);
        }
      }
      
      console.log('Parsed techniques from Excel:', this.attackData.length);
    } catch (error) {
      console.error('Error loading Excel file:', error);
      throw error;
    }
  }

  private parseExcelRow(headers: string[], row: any[]): AttackTechnique | null {
    try {
      // Create a map of header to value
      const rowData: { [key: string]: any } = {};
      headers.forEach((header, index) => {
        if (header && row[index] !== undefined) {
          rowData[header] = row[index];
        }
      });
      
      // Extract technique data
      const id = rowData['ID']?.toString().trim();
      const name = rowData['name']?.toString().trim();
      const description = rowData['description']?.toString().trim();
      const url = rowData['url']?.toString().trim();
      const tactics = this.parseTactics(rowData['tactics']);
      const platforms = this.parsePlatforms(rowData['platforms']);
      const dataSources = this.parseDataSources(rowData['data sources']);
      const isSubTechnique = rowData['is sub-technique'] === true || rowData['is sub-technique'] === 'True';
      const subTechniqueOf = rowData['sub-technique of']?.toString().trim();
      const impactType = this.parseImpactType(rowData['impact type']);
      const supportsRemote = rowData['supports remote'] === true || rowData['supports remote'] === 'True';
      
      if (!id || !name) {
        return null; // Skip rows without required fields
      }
      
      return {
        id,
        name,
        description: description || '',
        tactic: tactics[0] || 'Unknown', // Use first tactic as primary
        subTechniqueOf: isSubTechnique ? subTechniqueOf : undefined,
        platforms,
        dataSources,
        permissionsRequired: [], // Not available in Excel
        effectivePermissions: [], // Not available in Excel
        systemRequirements: [], // Not available in Excel
        networkRequirements: supportsRemote ? ['Internet'] : [],
        remoteSupport: supportsRemote,
        impactType,
        killChainPhases: [], // Not available in Excel
        mitreId: id,
        url: url || `https://attack.mitre.org/techniques/${id}/`
      };
    } catch (error) {
      console.warn('Error parsing Excel row:', error);
      return null;
    }
  }

  private parseTactics(tacticsData: any): string[] {
    if (!tacticsData) return [];
    const tactics = tacticsData.toString().split(',').map((t: string) => t.trim()).filter((t: string) => t);
    return tactics;
  }

  private parsePlatforms(platformsData: any): string[] {
    if (!platformsData) return [];
    const platforms = platformsData.toString().split(',').map((p: string) => p.trim()).filter((p: string) => p);
    return platforms;
  }

  private parseDataSources(dataSourcesData: any): string[] {
    if (!dataSourcesData) return [];
    const sources = dataSourcesData.toString().split(',').map((s: string) => s.trim()).filter((s: string) => s);
    return sources;
  }

  private parseImpactType(impactTypeData: any): string[] {
    if (!impactTypeData) return [];
    const impactTypes = impactTypeData.toString().split(',').map((i: string) => i.trim()).filter((i: string) => i);
    return impactTypes;
  }

  private loadMockAttackData(): void {
    // This is mock data representing the structure of MITRE ATT&CK Enterprise
    // In production, this would be parsed from the Excel file
    this.attackData = [
      {
        id: 'T1566',
        name: 'Phishing',
        description: 'Adversaries may send phishing messages to gain access to victim systems.',
        tactic: 'Initial Access',
        platforms: ['Windows', 'macOS', 'Linux'],
        dataSources: ['Email Gateway', 'Mail Server', 'User Interface'],
        permissionsRequired: ['User'],
        effectivePermissions: ['User'],
        systemRequirements: [],
        networkRequirements: ['Internet'],
        remoteSupport: true,
        impactType: ['Initial Access'],
        killChainPhases: ['Delivery'],
        mitreId: 'T1566',
        url: 'https://attack.mitre.org/techniques/T1566/'
      },
      {
        id: 'T1190',
        name: 'Exploit Public-Facing Application',
        description: 'Adversaries may attempt to take advantage of a weakness in an Internet-facing computer or program.',
        tactic: 'Initial Access',
        platforms: ['Windows', 'macOS', 'Linux'],
        dataSources: ['Application Logs', 'Network Traffic'],
        permissionsRequired: ['None'],
        effectivePermissions: ['User', 'Administrator'],
        systemRequirements: [],
        networkRequirements: ['Internet'],
        remoteSupport: true,
        impactType: ['Initial Access'],
        killChainPhases: ['Exploitation'],
        mitreId: 'T1190',
        url: 'https://attack.mitre.org/techniques/T1190/'
      },
      {
        id: 'T1059',
        name: 'Command and Scripting Interpreter',
        description: 'Adversaries may abuse command and script interpreters to execute commands, scripts, or binaries.',
        tactic: 'Execution',
        platforms: ['Windows', 'macOS', 'Linux'],
        dataSources: ['Command', 'Process', 'Script'],
        permissionsRequired: ['User'],
        effectivePermissions: ['User'],
        systemRequirements: [],
        networkRequirements: [],
        remoteSupport: false,
        impactType: ['Execution'],
        killChainPhases: ['Execution'],
        mitreId: 'T1059',
        url: 'https://attack.mitre.org/techniques/T1059/'
      },
      {
        id: 'T1547',
        name: 'Boot or Logon Autostart Execution',
        description: 'Adversaries may configure system settings to automatically execute a program during system boot or logon.',
        tactic: 'Persistence',
        platforms: ['Windows', 'macOS', 'Linux'],
        dataSources: ['Registry', 'File', 'Process'],
        permissionsRequired: ['Administrator', 'User'],
        effectivePermissions: ['Administrator', 'User'],
        systemRequirements: [],
        networkRequirements: [],
        remoteSupport: false,
        impactType: ['Persistence'],
        killChainPhases: ['Persistence'],
        mitreId: 'T1547',
        url: 'https://attack.mitre.org/techniques/T1547/'
      },
      {
        id: 'T1071',
        name: 'Application Layer Protocol',
        description: 'Adversaries may communicate using application layer protocols to avoid detection/network filtering.',
        tactic: 'Command and Control',
        platforms: ['Windows', 'macOS', 'Linux'],
        dataSources: ['Network Traffic', 'Packet Capture'],
        permissionsRequired: ['User'],
        effectivePermissions: ['User'],
        systemRequirements: [],
        networkRequirements: ['Internet'],
        remoteSupport: true,
        impactType: ['Command and Control'],
        killChainPhases: ['Command and Control'],
        mitreId: 'T1071',
        url: 'https://attack.mitre.org/techniques/T1071/'
      },
      {
        id: 'T1005',
        name: 'Data from Local System',
        description: 'Adversaries may search local system sources, such as file systems and configuration files.',
        tactic: 'Collection',
        platforms: ['Windows', 'macOS', 'Linux'],
        dataSources: ['File', 'Process', 'Registry'],
        permissionsRequired: ['User'],
        effectivePermissions: ['User'],
        systemRequirements: [],
        networkRequirements: [],
        remoteSupport: false,
        impactType: ['Collection'],
        killChainPhases: ['Collection'],
        mitreId: 'T1005',
        url: 'https://attack.mitre.org/techniques/T1005/'
      },
      {
        id: 'T1041',
        name: 'Exfiltration Over C2 Channel',
        description: 'Adversaries may steal data by exfiltrating it over an existing command and control channel.',
        tactic: 'Exfiltration',
        platforms: ['Windows', 'macOS', 'Linux'],
        dataSources: ['Network Traffic', 'Packet Capture'],
        permissionsRequired: ['User'],
        effectivePermissions: ['User'],
        systemRequirements: [],
        networkRequirements: ['Internet'],
        remoteSupport: true,
        impactType: ['Exfiltration'],
        killChainPhases: ['Exfiltration'],
        mitreId: 'T1041',
        url: 'https://attack.mitre.org/techniques/T1041/'
      },
      {
        id: 'T1485',
        name: 'Data Destruction',
        description: 'Adversaries may destroy data and files on specific systems or in large numbers on a network.',
        tactic: 'Impact',
        platforms: ['Windows', 'macOS', 'Linux'],
        dataSources: ['File', 'Process'],
        permissionsRequired: ['User', 'Administrator'],
        effectivePermissions: ['User', 'Administrator'],
        systemRequirements: [],
        networkRequirements: [],
        remoteSupport: false,
        impactType: ['Impact'],
        killChainPhases: ['Actions on Objectives'],
        mitreId: 'T1485',
        url: 'https://attack.mitre.org/techniques/T1485/'
      }
    ];
  }

  private organizeIntoTactics(): void {
    const tacticMap = new Map<string, AttackTactic>();

    this.attackData.forEach(technique => {
      const tacticId = this.getTacticId(technique.tactic);
      const tacticName = technique.tactic;
      
      if (!tacticMap.has(tacticId)) {
        tacticMap.set(tacticId, {
          id: tacticId,
          name: tacticName,
          description: this.getTacticDescription(technique.tactic),
          techniques: []
        });
      }
      
      tacticMap.get(tacticId)!.techniques.push(technique);
    });

    this.tactics = Array.from(tacticMap.values())
      .sort((a, b) => a.name.localeCompare(b.name));
  }

  private getTacticId(tactic: string): string {
    const tacticIds: { [key: string]: string } = {
      'Initial Access': 'TA0001',
      'Execution': 'TA0002',
      'Persistence': 'TA0003',
      'Privilege Escalation': 'TA0004',
      'Defense Evasion': 'TA0005',
      'Credential Access': 'TA0006',
      'Discovery': 'TA0007',
      'Lateral Movement': 'TA0008',
      'Collection': 'TA0009',
      'Command and Control': 'TA0011',
      'Exfiltration': 'TA0010',
      'Impact': 'TA0040'
    };
    return tacticIds[tactic] || tactic;
  }

  private getTacticDescription(tactic: string): string {
    const descriptions: { [key: string]: string } = {
      'Initial Access': 'Techniques used to gain an initial foothold within a network',
      'Execution': 'Techniques that result in adversary-controlled code running on a local or remote system',
      'Persistence': 'Techniques used to maintain access to systems across restarts',
      'Privilege Escalation': 'Techniques used to gain higher-level permissions on a system or network',
      'Defense Evasion': 'Techniques used to avoid detection throughout their compromise',
      'Credential Access': 'Techniques used to steal account names and passwords',
      'Discovery': 'Techniques used to gain knowledge about the system and internal network',
      'Lateral Movement': 'Techniques used to enter and control remote systems on a network',
      'Collection': 'Techniques used to gather information of interest to their goal',
      'Command and Control': 'Techniques used to communicate with systems under their control',
      'Exfiltration': 'Techniques used to steal data from your network',
      'Impact': 'Techniques used to disrupt availability or compromise integrity'
    };
    return descriptions[tactic] || `Techniques related to ${tactic.toLowerCase()}`;
  }

  getTactics(): AttackTactic[] {
    return this.tactics;
  }

  getTechniques(): AttackTechnique[] {
    return this.attackData;
  }

  searchTechniques(query: string): AttackTechnique[] {
    if (!query.trim()) return this.attackData;
    
    const lowerQuery = query.toLowerCase();
    return this.attackData.filter(technique =>
      technique.id.toLowerCase().includes(lowerQuery) ||
      technique.name.toLowerCase().includes(lowerQuery) ||
      technique.description.toLowerCase().includes(lowerQuery) ||
      technique.tactic.toLowerCase().includes(lowerQuery) ||
      technique.platforms.some(platform => platform.toLowerCase().includes(lowerQuery)) ||
      technique.dataSources.some(source => source.toLowerCase().includes(lowerQuery))
    );
  }

  getTechniqueById(id: string): AttackTechnique | undefined {
    return this.attackData.find(technique => technique.id === id);
  }

  getTechniquesByTactic(tactic: string): AttackTechnique[] {
    return this.attackData.filter(technique => technique.tactic === tactic);
  }

  getTechniquesByPlatform(platform: string): AttackTechnique[] {
    return this.attackData.filter(technique => 
      technique.platforms.some(p => p.toLowerCase().includes(platform.toLowerCase()))
    );
  }

  // Get all unique platforms
  getAllPlatforms(): string[] {
    const platforms = this.attackData
      .flatMap(technique => technique.platforms)
      .filter((value, index, self) => self.indexOf(value) === index);
    
    return platforms.sort();
  }

  // Get all unique data sources
  getAllDataSources(): string[] {
    const dataSources = this.attackData
      .flatMap(technique => technique.dataSources)
      .filter((value, index, self) => self.indexOf(value) === index);
    
    return dataSources.sort();
  }

  // Get techniques grouped by platform
  getTechniquesGroupedByPlatform(): { [platform: string]: AttackTechnique[] } {
    const grouped: { [platform: string]: AttackTechnique[] } = {};
    
    this.attackData.forEach(technique => {
      technique.platforms.forEach(platform => {
        if (!grouped[platform]) {
          grouped[platform] = [];
        }
        grouped[platform].push(technique);
      });
    });
    
    return grouped;
  }
}

export const attackService = new AttackService();
