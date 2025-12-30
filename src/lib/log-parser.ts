// Log Parser Utilities for different log formats

export type LogLevel = 'debug' | 'info' | 'warn' | 'error' | 'critical';
export type LogFormat = 'apache' | 'nginx' | 'syslog' | 'windows' | 'json' | 'csv' | 'generic';

export interface ParsedLogEntry {
  id: string;
  lineNumber: number;
  timestamp: Date | null;
  level: LogLevel;
  message: string;
  rawContent: string;
  source?: string;
  ip?: string;
  url?: string;
  method?: string;
  statusCode?: number;
  userAgent?: string;
  metadata: Record<string, string>;
}

export interface ParsedLogFile {
  id: string;
  name: string;
  size: number;
  format: LogFormat;
  entries: ParsedLogEntry[];
  dateRange: {
    start: Date | null;
    end: Date | null;
  };
  stats: {
    totalLines: number;
    errorCount: number;
    warnCount: number;
    infoCount: number;
    debugCount: number;
    criticalCount: number;
  };
  uploadedAt: Date;
}

// Regex patterns for different log formats
const PATTERNS = {
  // Apache/Nginx combined log format
  apache: /^(\S+)\s+\S+\s+\S+\s+\[([^\]]+)\]\s+"(\S+)\s+(\S+)\s+\S+"\s+(\d+)\s+(\d+)\s+"([^"]*)"\s+"([^"]*)"/,
  
  // Nginx error log
  nginxError: /^(\d{4}\/\d{2}\/\d{2}\s+\d{2}:\d{2}:\d{2})\s+\[(\w+)\]\s+(.*)$/,
  
  // Syslog format
  syslog: /^(\w{3}\s+\d+\s+\d{2}:\d{2}:\d{2})\s+(\S+)\s+(\S+)(?:\[\d+\])?:\s+(.*)$/,
  
  // Windows Event Log
  windows: /^(\d{4}-\d{2}-\d{2}\s+\d{2}:\d{2}:\d{2})\s+(\w+)\s+(.*)$/,
  
  // Generic timestamp patterns
  timestamp: /\b(\d{4}[-/]\d{2}[-/]\d{2}[T\s]\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:?\d{2})?)\b/,
  
  // IP address pattern
  ip: /\b(\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3})\b/g,
  
  // URL pattern
  url: /(https?:\/\/[^\s"'<>]+|\/[a-zA-Z0-9._\-~:/?#\[\]@!$&'()*+,;=%]+)/g,
  
  // Log level patterns
  level: /\b(DEBUG|INFO|NOTICE|WARN(?:ING)?|ERROR|ERR|CRIT(?:ICAL)?|FATAL|EMERG(?:ENCY)?|ALERT)\b/i,
};

function generateId(): string {
  return Math.random().toString(36).substring(2, 15);
}

function detectLogLevel(line: string): LogLevel {
  const match = line.match(PATTERNS.level);
  if (!match) return 'info';
  
  const level = match[1].toUpperCase();
  
  if (['DEBUG'].includes(level)) return 'debug';
  if (['INFO', 'NOTICE'].includes(level)) return 'info';
  if (['WARN', 'WARNING'].includes(level)) return 'warn';
  if (['ERROR', 'ERR'].includes(level)) return 'error';
  if (['CRIT', 'CRITICAL', 'FATAL', 'EMERG', 'EMERGENCY', 'ALERT'].includes(level)) return 'critical';
  
  return 'info';
}

function parseTimestamp(line: string): Date | null {
  const match = line.match(PATTERNS.timestamp);
  if (match) {
    const date = new Date(match[1]);
    if (!isNaN(date.getTime())) return date;
  }
  
  // Try syslog format
  const syslogMatch = line.match(/^(\w{3}\s+\d+\s+\d{2}:\d{2}:\d{2})/);
  if (syslogMatch) {
    const currentYear = new Date().getFullYear();
    const date = new Date(`${syslogMatch[1]} ${currentYear}`);
    if (!isNaN(date.getTime())) return date;
  }
  
  return null;
}

function extractIPs(line: string): string[] {
  const matches = line.match(PATTERNS.ip);
  return matches ? [...new Set(matches)] : [];
}

function extractURLs(line: string): string[] {
  const matches = line.match(PATTERNS.url);
  return matches ? [...new Set(matches)] : [];
}

function detectFormat(content: string): LogFormat {
  const lines = content.split('\n').filter(line => line.trim()).slice(0, 10);
  
  for (const line of lines) {
    if (PATTERNS.apache.test(line)) return 'apache';
    if (PATTERNS.nginxError.test(line)) return 'nginx';
    if (PATTERNS.syslog.test(line)) return 'syslog';
    if (PATTERNS.windows.test(line)) return 'windows';
    
    // Check if JSON
    try {
      JSON.parse(line);
      return 'json';
    } catch {
      // Not JSON
    }
    
    // Check if CSV-like
    if (line.includes(',') && lines[0].split(',').length > 2) {
      return 'csv';
    }
  }
  
  return 'generic';
}

function parseApacheLine(line: string, lineNumber: number): ParsedLogEntry {
  const match = line.match(PATTERNS.apache);
  const entry: ParsedLogEntry = {
    id: generateId(),
    lineNumber,
    timestamp: null,
    level: 'info',
    message: line,
    rawContent: line,
    metadata: {},
  };
  
  if (match) {
    entry.ip = match[1];
    entry.timestamp = new Date(match[2].replace(':', ' '));
    entry.method = match[3];
    entry.url = match[4];
    entry.statusCode = parseInt(match[5], 10);
    entry.userAgent = match[8];
    entry.message = `${match[3]} ${match[4]} - ${match[5]}`;
    
    // Determine level based on status code
    if (entry.statusCode >= 500) entry.level = 'error';
    else if (entry.statusCode >= 400) entry.level = 'warn';
    else entry.level = 'info';
  }
  
  return entry;
}

function parseJSONLine(line: string, lineNumber: number): ParsedLogEntry {
  try {
    const parsed = JSON.parse(line);
    
    return {
      id: generateId(),
      lineNumber,
      timestamp: parsed.timestamp || parsed.time || parsed.date 
        ? new Date(parsed.timestamp || parsed.time || parsed.date) 
        : null,
      level: (parsed.level || parsed.severity || 'info').toLowerCase() as LogLevel,
      message: parsed.message || parsed.msg || line,
      rawContent: line,
      ip: parsed.ip || parsed.client_ip || parsed.remote_addr,
      url: parsed.url || parsed.path || parsed.request_uri,
      method: parsed.method || parsed.request_method,
      statusCode: parsed.status || parsed.status_code,
      metadata: parsed,
    };
  } catch {
    return {
      id: generateId(),
      lineNumber,
      timestamp: null,
      level: 'info',
      message: line,
      rawContent: line,
      metadata: {},
    };
  }
}

function parseGenericLine(line: string, lineNumber: number): ParsedLogEntry {
  const ips = extractIPs(line);
  const urls = extractURLs(line);
  
  return {
    id: generateId(),
    lineNumber,
    timestamp: parseTimestamp(line),
    level: detectLogLevel(line),
    message: line,
    rawContent: line,
    ip: ips[0],
    url: urls[0],
    metadata: {},
  };
}

export function parseLogContent(content: string, fileName: string, fileSize: number): ParsedLogFile {
  const format = detectFormat(content);
  const lines = content.split('\n');
  const entries: ParsedLogEntry[] = [];
  
  const stats = {
    totalLines: 0,
    errorCount: 0,
    warnCount: 0,
    infoCount: 0,
    debugCount: 0,
    criticalCount: 0,
  };
  
  lines.forEach((line, index) => {
    if (!line.trim()) return;
    
    stats.totalLines++;
    
    let entry: ParsedLogEntry;
    
    switch (format) {
      case 'apache':
      case 'nginx':
        entry = parseApacheLine(line, index + 1);
        break;
      case 'json':
        entry = parseJSONLine(line, index + 1);
        break;
      default:
        entry = parseGenericLine(line, index + 1);
    }
    
    // Update stats
    switch (entry.level) {
      case 'debug': stats.debugCount++; break;
      case 'info': stats.infoCount++; break;
      case 'warn': stats.warnCount++; break;
      case 'error': stats.errorCount++; break;
      case 'critical': stats.criticalCount++; break;
    }
    
    entries.push(entry);
  });
  
  // Calculate date range
  const timestamps = entries
    .map(e => e.timestamp)
    .filter((t): t is Date => t !== null)
    .sort((a, b) => a.getTime() - b.getTime());
  
  return {
    id: generateId(),
    name: fileName,
    size: fileSize,
    format,
    entries,
    dateRange: {
      start: timestamps[0] || null,
      end: timestamps[timestamps.length - 1] || null,
    },
    stats,
    uploadedAt: new Date(),
  };
}

export function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

export function formatTimestamp(date: Date | null): string {
  if (!date) return 'N/A';
  return date.toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });
}

export function getFormatLabel(format: LogFormat): string {
  const labels: Record<LogFormat, string> = {
    apache: 'Apache/Nginx',
    nginx: 'Nginx Error',
    syslog: 'Syslog',
    windows: 'Windows Event',
    json: 'JSON',
    csv: 'CSV',
    generic: 'Generic',
  };
  return labels[format];
}
