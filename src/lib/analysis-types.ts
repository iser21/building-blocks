// Analysis types and mock data for forensics analysis

export type ThreatLevel = 'critical' | 'high' | 'medium' | 'low' | 'info';
export type AnomalyCategory = 'brute_force' | 'sql_injection' | 'xss' | 'suspicious_ip' | 'unusual_traffic' | 'privilege_escalation' | 'data_exfiltration' | 'malware' | 'other';

export interface Anomaly {
  id: string;
  title: string;
  description: string;
  category: AnomalyCategory;
  threatLevel: ThreatLevel;
  timestamp: Date;
  sourceIp?: string;
  targetUrl?: string;
  affectedLines: number[];
  confidence: number; // 0-100
  isFalsePositive: boolean;
  tags: string[];
  relatedLogEntries: string[];
}

export interface AnalysisResult {
  id: string;
  fileId: string;
  fileName: string;
  analyzedAt: Date;
  duration: number; // ms
  totalEntries: number;
  anomalies: Anomaly[];
  stats: {
    criticalCount: number;
    highCount: number;
    mediumCount: number;
    lowCount: number;
    infoCount: number;
  };
  timelineData: TimelineDataPoint[];
  topIPs: { ip: string; count: number; threatLevel: ThreatLevel }[];
  topURLs: { url: string; count: number; threatLevel: ThreatLevel }[];
}

export interface TimelineDataPoint {
  timestamp: Date;
  hour: string;
  totalEvents: number;
  anomalies: number;
  errors: number;
  warnings: number;
}

export function getThreatLevelColor(level: ThreatLevel): string {
  switch (level) {
    case 'critical': return 'text-destructive';
    case 'high': return 'text-destructive';
    case 'medium': return 'text-warning';
    case 'low': return 'text-info';
    case 'info': return 'text-muted-foreground';
  }
}

export function getThreatLevelBg(level: ThreatLevel): string {
  switch (level) {
    case 'critical': return 'bg-destructive/10 border-destructive/30';
    case 'high': return 'bg-destructive/10 border-destructive/20';
    case 'medium': return 'bg-warning/10 border-warning/20';
    case 'low': return 'bg-info/10 border-info/20';
    case 'info': return 'bg-muted border-border';
  }
}

export function getCategoryLabel(category: AnomalyCategory): string {
  const labels: Record<AnomalyCategory, string> = {
    brute_force: 'Brute Force Attack',
    sql_injection: 'SQL Injection',
    xss: 'Cross-Site Scripting',
    suspicious_ip: 'Suspicious IP',
    unusual_traffic: 'Unusual Traffic',
    privilege_escalation: 'Privilege Escalation',
    data_exfiltration: 'Data Exfiltration',
    malware: 'Malware Activity',
    other: 'Other',
  };
  return labels[category];
}

export function getCategoryIcon(category: AnomalyCategory): string {
  const icons: Record<AnomalyCategory, string> = {
    brute_force: '🔓',
    sql_injection: '💉',
    xss: '📜',
    suspicious_ip: '🌐',
    unusual_traffic: '📊',
    privilege_escalation: '⬆️',
    data_exfiltration: '📤',
    malware: '🦠',
    other: '⚠️',
  };
  return icons[category];
}

// Generate mock analysis data for demo purposes
export function generateMockAnalysis(fileId: string, fileName: string): AnalysisResult {
  const now = new Date();
  const anomalies: Anomaly[] = [
    {
      id: 'anom-1',
      title: 'Multiple Failed Login Attempts',
      description: 'Detected 47 failed login attempts from a single IP address within 5 minutes, suggesting a brute force attack.',
      category: 'brute_force',
      threatLevel: 'high',
      timestamp: new Date(now.getTime() - 3600000),
      sourceIp: '192.168.1.105',
      targetUrl: '/api/auth/login',
      affectedLines: [124, 125, 126, 127, 128, 129, 130],
      confidence: 94,
      isFalsePositive: false,
      tags: ['authentication', 'brute-force', 'high-volume'],
      relatedLogEntries: [],
    },
    {
      id: 'anom-2',
      title: 'SQL Injection Attempt',
      description: 'Suspicious SQL syntax detected in query parameter, potential SQL injection attack.',
      category: 'sql_injection',
      threatLevel: 'critical',
      timestamp: new Date(now.getTime() - 7200000),
      sourceIp: '10.0.0.55',
      targetUrl: '/api/users?id=1 OR 1=1--',
      affectedLines: [256],
      confidence: 89,
      isFalsePositive: false,
      tags: ['injection', 'database', 'critical'],
      relatedLogEntries: [],
    },
    {
      id: 'anom-3',
      title: 'Unusual Traffic Spike',
      description: 'Traffic volume increased by 340% compared to baseline, potentially indicating a DDoS attack or bot activity.',
      category: 'unusual_traffic',
      threatLevel: 'medium',
      timestamp: new Date(now.getTime() - 1800000),
      affectedLines: [300, 301, 302, 303, 304, 305],
      confidence: 72,
      isFalsePositive: false,
      tags: ['traffic', 'volume', 'ddos'],
      relatedLogEntries: [],
    },
    {
      id: 'anom-4',
      title: 'Suspicious IP Access',
      description: 'Access from known malicious IP address listed in threat intelligence database.',
      category: 'suspicious_ip',
      threatLevel: 'high',
      timestamp: new Date(now.getTime() - 5400000),
      sourceIp: '45.33.32.156',
      targetUrl: '/admin/dashboard',
      affectedLines: [189],
      confidence: 98,
      isFalsePositive: false,
      tags: ['blacklist', 'threat-intel', 'admin-access'],
      relatedLogEntries: [],
    },
    {
      id: 'anom-5',
      title: 'XSS Payload Detected',
      description: 'Script tag detected in user input, potential cross-site scripting attack.',
      category: 'xss',
      threatLevel: 'medium',
      timestamp: new Date(now.getTime() - 9000000),
      sourceIp: '172.16.0.22',
      targetUrl: '/api/comments',
      affectedLines: [412],
      confidence: 85,
      isFalsePositive: false,
      tags: ['xss', 'injection', 'user-input'],
      relatedLogEntries: [],
    },
  ];

  // Generate timeline data
  const timelineData: TimelineDataPoint[] = [];
  for (let i = 23; i >= 0; i--) {
    const hour = new Date(now.getTime() - i * 3600000);
    timelineData.push({
      timestamp: hour,
      hour: hour.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
      totalEvents: Math.floor(Math.random() * 500) + 100,
      anomalies: Math.floor(Math.random() * 10),
      errors: Math.floor(Math.random() * 20),
      warnings: Math.floor(Math.random() * 50),
    });
  }

  return {
    id: `analysis-${fileId}`,
    fileId,
    fileName,
    analyzedAt: now,
    duration: 3420,
    totalEntries: 15847,
    anomalies,
    stats: {
      criticalCount: anomalies.filter(a => a.threatLevel === 'critical').length,
      highCount: anomalies.filter(a => a.threatLevel === 'high').length,
      mediumCount: anomalies.filter(a => a.threatLevel === 'medium').length,
      lowCount: anomalies.filter(a => a.threatLevel === 'low').length,
      infoCount: anomalies.filter(a => a.threatLevel === 'info').length,
    },
    timelineData,
    topIPs: [
      { ip: '192.168.1.105', count: 47, threatLevel: 'high' },
      { ip: '10.0.0.55', count: 23, threatLevel: 'critical' },
      { ip: '45.33.32.156', count: 15, threatLevel: 'high' },
      { ip: '172.16.0.22', count: 8, threatLevel: 'medium' },
      { ip: '8.8.8.8', count: 5, threatLevel: 'info' },
    ],
    topURLs: [
      { url: '/api/auth/login', count: 67, threatLevel: 'high' },
      { url: '/api/users', count: 34, threatLevel: 'critical' },
      { url: '/admin/dashboard', count: 21, threatLevel: 'high' },
      { url: '/api/comments', count: 12, threatLevel: 'medium' },
      { url: '/static/js/app.js', count: 8, threatLevel: 'info' },
    ],
  };
}
