export interface Reference {
  id: string;
  title: string;
  type: 'playbook' | 'sop' | 'guideline' | 'template' | 'checklist';
  description: string;
  content: string;
  tags: string[];
  category: string;
  author?: string;
  lastModified: string;
  isUserCreated: boolean;
}

export interface ReferenceCategory {
  id: string;
  name: string;
  description: string;
  references: Reference[];
}

class ReferencesService {
  private references: Reference[] = [];
  private categories: ReferenceCategory[] = [];
  private isLoaded = false;
  private contentCache = new Map<string, string>();

  async loadReferences(): Promise<void> {
    if (this.isLoaded) return;

    try {
      console.log('Loading reference data...');
      
      // Load lightweight reference stubs first for instant UI
      this.references = this.getLightweightReferences();
      this.categories = this.organizeIntoCategories();
      this.isLoaded = true;
      
      console.log(`Loaded ${this.references.length} reference stubs in ${this.categories.length} categories`);
    } catch (error) {
      console.error('Failed to load references:', error);
      throw error;
    }
  }

  // Get reference content on demand
  getReferenceContent(id: string): string {
    if (this.contentCache.has(id)) {
      return this.contentCache.get(id)!;
    }

    const content = this.loadFullContent(id);
    this.contentCache.set(id, content);
    return content;
  }

  private getLightweightReferences(): Reference[] {
    return [
      {
        id: 'incident-response-playbook',
        title: 'Incident Response Playbook',
        type: 'playbook',
        description: 'Comprehensive incident response procedures for security teams',
        content: '', // Empty content for fast loading
        tags: ['incident-response', 'security', 'emergency', 'procedures'],
        category: 'Incident Response',
        author: 'Security Team',
        lastModified: '2024-01-15',
        isUserCreated: false
      },
      {
        id: 'ransomware-response-playbook',
        title: 'Ransomware Response Playbook',
        type: 'playbook',
        description: 'Step-by-step procedures for responding to ransomware attacks',
        content: '', // Empty content for fast loading
        tags: ['ransomware', 'incident-response', 'malware', 'emergency'],
        category: 'Incident Response',
        author: 'Security Team',
        lastModified: '2024-01-10',
        isUserCreated: false
      },
      {
        id: 'vulnerability-management-sop',
        title: 'Vulnerability Management SOP',
        type: 'sop',
        description: 'Standard operating procedures for vulnerability assessment and remediation',
        content: '', // Empty content for fast loading
        tags: ['vulnerability', 'patch-management', 'security', 'procedures'],
        category: 'Security Operations',
        author: 'Security Team',
        lastModified: '2024-01-12',
        isUserCreated: false
      },
      {
        id: 'access-control-sop',
        title: 'Access Control Management SOP',
        type: 'sop',
        description: 'Procedures for managing user access and permissions',
        content: '', // Empty content for fast loading
        tags: ['access-control', 'identity-management', 'security', 'compliance'],
        category: 'Security Operations',
        author: 'Security Team',
        lastModified: '2024-01-08',
        isUserCreated: false
      },
      {
        id: 'secure-coding-guidelines',
        title: 'Secure Coding Guidelines',
        type: 'guideline',
        description: 'Best practices and guidelines for secure software development',
        content: '', // Empty content for fast loading
        tags: ['secure-coding', 'development', 'security', 'best-practices'],
        category: 'Development',
        author: 'Development Team',
        lastModified: '2024-01-05',
        isUserCreated: false
      },
      {
        id: 'network-security-guidelines',
        title: 'Network Security Guidelines',
        type: 'guideline',
        description: 'Network security best practices and configuration guidelines',
        content: '', // Empty content for fast loading
        tags: ['network-security', 'firewall', 'vpn', 'monitoring'],
        category: 'Infrastructure',
        author: 'Network Team',
        lastModified: '2024-01-03',
        isUserCreated: false
      },
      {
        id: 'incident-report-template',
        title: 'Incident Report Template',
        type: 'template',
        description: 'Standard template for documenting security incidents',
        content: '', // Empty content for fast loading
        tags: ['incident-report', 'template', 'documentation', 'compliance'],
        category: 'Templates',
        author: 'Security Team',
        lastModified: '2024-01-01',
        isUserCreated: false
      },
      {
        id: 'security-audit-checklist',
        title: 'Security Audit Checklist',
        type: 'checklist',
        description: 'Comprehensive checklist for conducting security audits',
        content: '', // Empty content for fast loading
        tags: ['audit', 'checklist', 'compliance', 'assessment'],
        category: 'Compliance',
        author: 'Audit Team',
        lastModified: '2023-12-28',
        isUserCreated: false
      }
    ];
  }

  private loadFullContent(id: string): string {
    const contentMap: Record<string, string> = {
      'incident-response-playbook': `# Incident Response Playbook

## 1. Preparation Phase
- Establish incident response team
- Define roles and responsibilities
- Create communication plans
- Set up monitoring and detection tools

## 2. Identification Phase
- Monitor security alerts
- Analyze suspicious activities
- Validate potential incidents
- Document initial findings

## 3. Containment Phase
- Short-term containment (immediate threat isolation)
- Long-term containment (system restoration)
- Evidence preservation
- Communication with stakeholders

## 4. Eradication Phase
- Remove threat from environment
- Patch vulnerabilities
- Update security controls
- Validate system integrity

## 5. Recovery Phase
- Restore systems to normal operation
- Monitor for recurring issues
- Validate security controls
- Gradual service restoration

## 6. Lessons Learned
- Conduct post-incident review
- Document lessons learned
- Update procedures and controls
- Share knowledge with team`,

      'ransomware-response-playbook': `# Ransomware Response Playbook

## Immediate Actions (0-1 hour)
1. **Isolate affected systems**
   - Disconnect from network immediately
   - Power down if necessary
   - Preserve evidence

2. **Assess scope of infection**
   - Identify all affected systems
   - Check for lateral movement
   - Document timeline

3. **Notify stakeholders**
   - Incident response team
   - Legal department
   - Executive leadership
   - Law enforcement (if required)

## Short-term Response (1-24 hours)
1. **Containment**
   - Network segmentation
   - Disable compromised accounts
   - Block malicious domains/IPs

2. **Investigation**
   - Forensic analysis
   - Identify attack vector
   - Assess data impact

3. **Communication**
   - Internal notifications
   - Customer notifications (if required)
   - Regulatory reporting

## Recovery Phase (24+ hours)
1. **System restoration**
   - Clean backups verification
   - System rebuilding
   - Security hardening

2. **Prevention measures**
   - Patch vulnerabilities
   - Update security controls
   - Employee training

## Post-Incident
1. **Lessons learned**
2. **Process improvements**
3. **Security enhancements**`,

      'vulnerability-management-sop': `# Vulnerability Management Standard Operating Procedure

## 1. Vulnerability Discovery
### Automated Scanning
- Weekly network vulnerability scans
- Daily web application scans
- Continuous asset discovery

### Manual Assessment
- Penetration testing (quarterly)
- Code review processes
- Threat intelligence analysis

## 2. Vulnerability Assessment
### Severity Classification
- **Critical (9.0-10.0)**: Immediate action required
- **High (7.0-8.9)**: Action within 24 hours
- **Medium (4.0-6.9)**: Action within 7 days
- **Low (0.1-3.9)**: Action within 30 days

### Risk Assessment
- Asset criticality evaluation
- Exploitability analysis
- Business impact assessment

## 3. Remediation Process
### Patch Management
- Test patches in non-production
- Deploy during maintenance windows
- Verify patch effectiveness

### Workarounds
- Implement temporary mitigations
- Document workaround procedures
- Monitor for effectiveness

## 4. Verification and Reporting
- Verify remediation completion
- Update vulnerability database
- Generate management reports`,

      'access-control-sop': `# Access Control Management SOP

## 1. Access Request Process
### New User Access
1. Submit access request form
2. Manager approval required
3. IT provisioning
4. Access verification

### Access Modifications
1. Change request documentation
2. Business justification
3. Approval workflow
4. Implementation and testing

## 2. Access Review Process
### Quarterly Reviews
- Review all user accounts
- Verify business need
- Remove unnecessary access
- Document findings

### Annual Reviews
- Comprehensive access audit
- Role-based access review
- Privileged account review
- Compliance verification

## 3. Access Termination
### Employee Departure
- Immediate account disable
- Access revocation
- Data transfer procedures
- Equipment return

### Contract Termination
- Vendor access removal
- System access cleanup
- Documentation update

## 4. Privileged Access Management
- Separate privileged accounts
- Multi-factor authentication
- Session recording
- Regular access reviews`,

      'secure-coding-guidelines': `# Secure Coding Guidelines

## 1. Input Validation
### Data Validation
- Validate all input data
- Use whitelist validation
- Implement length limits
- Sanitize special characters

### SQL Injection Prevention
- Use parameterized queries
- Avoid dynamic SQL construction
- Implement stored procedures
- Regular security testing

## 2. Authentication and Authorization
### Authentication
- Strong password policies
- Multi-factor authentication
- Session management
- Account lockout policies

### Authorization
- Principle of least privilege
- Role-based access control
- Regular permission reviews
- Secure token handling

## 3. Data Protection
### Encryption
- Encrypt sensitive data at rest
- Use TLS for data in transit
- Secure key management
- Regular encryption audits

### Data Handling
- Minimize data collection
- Implement data retention policies
- Secure data disposal
- Privacy by design

## 4. Error Handling
- Generic error messages
- Log security events
- Avoid information disclosure
- Implement proper logging

## 5. Security Testing
- Static code analysis
- Dynamic testing
- Penetration testing
- Security code reviews`,

      'network-security-guidelines': `# Network Security Guidelines

## 1. Network Segmentation
### Network Zones
- DMZ for public-facing services
- Internal network segmentation
- Guest network isolation
- Critical system protection

### Firewall Configuration
- Default deny policies
- Specific allow rules
- Regular rule reviews
- Logging and monitoring

## 2. Wireless Security
### WPA3 Implementation
- Use WPA3 encryption
- Strong passphrase policies
- Guest network separation
- Regular key rotation

### Access Point Security
- Disable unnecessary services
- Regular firmware updates
- Physical security measures
- Monitoring and alerting

## 3. VPN and Remote Access
### VPN Configuration
- Strong encryption protocols
- Multi-factor authentication
- Split tunneling policies
- Session timeouts

### Remote Access Policies
- Device compliance requirements
- Network access control
- Regular access reviews
- Incident response procedures

## 4. Network Monitoring
### Traffic Analysis
- Network flow monitoring
- Anomaly detection
- Threat intelligence integration
- Regular security assessments

### Log Management
- Centralized logging
- Log retention policies
- Regular log analysis
- Incident correlation`,

      'incident-report-template': `# Security Incident Report Template

## Incident Information
- **Incident ID**: [Unique identifier]
- **Date/Time**: [When incident occurred]
- **Reported By**: [Who reported the incident]
- **Incident Type**: [Category of incident]
- **Severity**: [Critical/High/Medium/Low]

## Incident Description
- **Summary**: [Brief description of the incident]
- **Detailed Description**: [Comprehensive account of what happened]
- **Systems Affected**: [List of affected systems/services]
- **Data Impact**: [Information about data exposure/compromise]

## Timeline
- **Discovery**: [When incident was first detected]
- **Containment**: [When threat was contained]
- **Recovery**: [When systems were restored]
- **Resolution**: [When incident was fully resolved]

## Response Actions
- **Immediate Actions**: [Steps taken to contain the incident]
- **Investigation**: [Forensic analysis performed]
- **Communication**: [Stakeholders notified]
- **Recovery**: [Steps taken to restore services]

## Root Cause Analysis
- **Cause**: [What caused the incident]
- **Contributing Factors**: [Additional factors that enabled the incident]
- **Vulnerabilities**: [Security gaps identified]

## Lessons Learned
- **What Went Well**: [Positive aspects of response]
- **Areas for Improvement**: [What could be done better]
- **Recommendations**: [Suggested improvements]

## Follow-up Actions
- [ ] [Action item 1]
- [ ] [Action item 2]
- [ ] [Action item 3]

**Report Prepared By**: [Name and title]
**Date**: [Report preparation date]
**Approved By**: [Manager approval]`,

      'security-audit-checklist': `# Security Audit Checklist

## Pre-Audit Preparation
- [ ] Define audit scope and objectives
- [ ] Assemble audit team
- [ ] Schedule audit activities
- [ ] Prepare audit tools and templates
- [ ] Notify stakeholders

## Access Control Review
- [ ] Review user account management
- [ ] Verify role-based access controls
- [ ] Check privileged account usage
- [ ] Validate access review processes
- [ ] Test access termination procedures

## Network Security Assessment
- [ ] Review firewall configurations
- [ ] Check network segmentation
- [ ] Verify VPN configurations
- [ ] Assess wireless security
- [ ] Review network monitoring

## System Security Review
- [ ] Check patch management processes
- [ ] Verify antivirus/antimalware
- [ ] Review system hardening
- [ ] Check backup procedures
- [ ] Validate disaster recovery plans

## Application Security
- [ ] Review secure coding practices
- [ ] Check input validation
- [ ] Verify authentication mechanisms
- [ ] Assess session management
- [ ] Review error handling

## Data Protection
- [ ] Check data encryption
- [ ] Verify data classification
- [ ] Review data retention policies
- [ ] Check data disposal procedures
- [ ] Validate privacy controls

## Incident Response
- [ ] Review incident response procedures
- [ ] Check communication plans
- [ ] Verify escalation procedures
- [ ] Test incident response capabilities
- [ ] Review lessons learned process

## Compliance and Governance
- [ ] Check policy compliance
- [ ] Review training programs
- [ ] Verify vendor management
- [ ] Check third-party assessments
- [ ] Review risk management processes

## Post-Audit Activities
- [ ] Compile audit findings
- [ ] Prepare audit report
- [ ] Present findings to management
- [ ] Develop remediation plan
- [ ] Schedule follow-up activities`
    };

    return contentMap[id] || '';
  }


  private organizeIntoCategories(): ReferenceCategory[] {
    const categoryMap = new Map<string, Reference[]>();
    
    this.references.forEach(reference => {
      if (!categoryMap.has(reference.category)) {
        categoryMap.set(reference.category, []);
      }
      categoryMap.get(reference.category)!.push(reference);
    });

    return Array.from(categoryMap.entries()).map(([name, references]) => ({
      id: name.toLowerCase().replace(/\s+/g, '-'),
      name,
      description: `${references.length} reference${references.length !== 1 ? 's' : ''} in this category`,
      references: references.sort((a, b) => a.title.localeCompare(b.title))
    }));
  }

  getCategories(): ReferenceCategory[] {
    return this.categories;
  }

  getReferences(): Reference[] {
    return this.references;
  }

  searchReferences(query: string): Reference[] {
    if (!query.trim()) return this.references;

    const searchQuery = query.toLowerCase();
    return this.references.filter(reference => {
      // Search in immediate fields (fast)
      const basicMatch = reference.title.toLowerCase().includes(searchQuery) ||
        reference.description.toLowerCase().includes(searchQuery) ||
        reference.tags.some(tag => tag.toLowerCase().includes(searchQuery)) ||
        reference.category.toLowerCase().includes(searchQuery);
      
      // If no basic match, optionally search content (lazy loaded)
      if (!basicMatch) {
        const content = this.getReferenceContent(reference.id);
        return content.toLowerCase().includes(searchQuery);
      }
      
      return basicMatch;
    });
  }

  addUserReference(reference: Omit<Reference, 'id' | 'lastModified' | 'isUserCreated'>): Reference {
    const newReference: Reference = {
      ...reference,
      id: `user-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      lastModified: new Date().toISOString().split('T')[0],
      isUserCreated: true
    };

    this.references.push(newReference);
    this.categories = this.organizeIntoCategories();
    
    return newReference;
  }

  updateUserReference(id: string, updates: Partial<Reference>): Reference | null {
    const index = this.references.findIndex(ref => ref.id === id && ref.isUserCreated);
    if (index === -1) return null;

    this.references[index] = {
      ...this.references[index],
      ...updates,
      lastModified: new Date().toISOString().split('T')[0]
    };

    this.categories = this.organizeIntoCategories();
    return this.references[index];
  }

  deleteUserReference(id: string): boolean {
    const index = this.references.findIndex(ref => ref.id === id && ref.isUserCreated);
    if (index === -1) return false;

    this.references.splice(index, 1);
    this.categories = this.organizeIntoCategories();
    return true;
  }

  getReferenceById(id: string): Reference | undefined {
    return this.references.find(ref => ref.id === id);
  }

  isDataLoaded(): boolean {
    return this.isLoaded;
  }
}

export const referencesService = new ReferencesService();
