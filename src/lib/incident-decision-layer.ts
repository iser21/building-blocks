/**
 * Incident Decision Layer
 * Converts ML analysis outputs into actionable security incidents
 */

export type IncidentType = 
  | "authentication"
  | "brute_force"
  | "suspicious_activity"
  | "sql_injection"
  | "xss_attempt"
  | "unauthorized_access"
  | "network_anomaly"
  | "data_exfiltration"
  | "malware_indicator"
  | "policy_violation";

export interface Anomaly {
  id: string;
  severity: "critical" | "high" | "medium" | "low" | "info";
  category: string;
  title: string;
  description: string | null;
  source_ip: string | null;
  target_ip: string | null;
  log_line_number: number | null;
  log_content: string | null;
  confidence_score: number | null;
  created_at: string;
}

export interface GeneratedIncident {
  title: string;
  description: string;
  severity: "critical" | "high" | "medium" | "low";
  incidentType: IncidentType;
  sourceIp: string | null;
  confidenceScore: number;
  relatedAnomalyIds: string[];
  tags: string[];
  timestamp: string;
}

// Decision rules for incident classification
const DECISION_RULES = {
  // Authentication failure patterns
  authenticationPatterns: [
    /authentication fail/i,
    /login fail/i,
    /invalid password/i,
    /invalid credentials/i,
    /access denied/i,
    /unauthorized/i,
    /permission denied/i,
  ],
  
  // Brute force patterns (repeated failures)
  bruteForcePatterns: [
    /multiple failed/i,
    /repeated attempt/i,
    /brute force/i,
    /password spray/i,
    /credential stuff/i,
  ],
  
  // SQL injection patterns
  sqlInjectionPatterns: [
    /sql injection/i,
    /union select/i,
    /drop table/i,
    /or 1=1/i,
    /xp_cmdshell/i,
  ],
  
  // XSS patterns
  xssPatterns: [
    /xss/i,
    /cross-site script/i,
    /<script>/i,
    /javascript:/i,
    /onerror=/i,
  ],
  
  // Network anomaly patterns
  networkPatterns: [
    /port scan/i,
    /network scan/i,
    /unusual traffic/i,
    /ddos/i,
    /syn flood/i,
  ],
  
  // Categories that map to incident types
  categoryMapping: {
    "Authentication": "authentication",
    "Brute Force": "brute_force",
    "SQL Injection": "sql_injection",
    "XSS": "xss_attempt",
    "Unauthorized Access": "unauthorized_access",
    "Network": "network_anomaly",
    "Suspicious Activity": "suspicious_activity",
  } as Record<string, IncidentType>,
};

// Confidence threshold for creating incidents
const CONFIDENCE_THRESHOLD = 40;
const HIGH_ANOMALY_SCORE_THRESHOLD = 70;

/**
 * Classify anomaly into an incident type based on content analysis
 */
function classifyIncidentType(anomaly: Anomaly): IncidentType {
  const content = `${anomaly.title} ${anomaly.description || ""} ${anomaly.category}`.toLowerCase();
  
  // Check patterns in priority order
  for (const pattern of DECISION_RULES.sqlInjectionPatterns) {
    if (pattern.test(content)) return "sql_injection";
  }
  
  for (const pattern of DECISION_RULES.xssPatterns) {
    if (pattern.test(content)) return "xss_attempt";
  }
  
  for (const pattern of DECISION_RULES.bruteForcePatterns) {
    if (pattern.test(content)) return "brute_force";
  }
  
  for (const pattern of DECISION_RULES.authenticationPatterns) {
    if (pattern.test(content)) return "authentication";
  }
  
  for (const pattern of DECISION_RULES.networkPatterns) {
    if (pattern.test(content)) return "network_anomaly";
  }
  
  // Check category mapping
  const mappedType = DECISION_RULES.categoryMapping[anomaly.category];
  if (mappedType) return mappedType;
  
  // Default based on severity
  if (anomaly.severity === "critical" || anomaly.severity === "high") {
    return "suspicious_activity";
  }
  
  return "suspicious_activity";
}

/**
 * Determine incident severity based on anomaly data
 */
function determineIncidentSeverity(
  anomaly: Anomaly,
  incidentType: IncidentType
): "critical" | "high" | "medium" | "low" {
  // Critical incident types
  if (incidentType === "sql_injection" || incidentType === "data_exfiltration") {
    return "critical";
  }
  
  // High confidence anomalies
  if ((anomaly.confidence_score || 0) >= HIGH_ANOMALY_SCORE_THRESHOLD) {
    if (anomaly.severity === "critical") return "critical";
    if (anomaly.severity === "high") return "high";
  }
  
  // Map severity directly for most cases
  switch (anomaly.severity) {
    case "critical": return "critical";
    case "high": return "high";
    case "medium": return "medium";
    case "low":
    case "info":
    default: return "low";
  }
}

/**
 * Generate tags for the incident
 */
function generateTags(anomaly: Anomaly, incidentType: IncidentType): string[] {
  const tags: string[] = [incidentType];
  
  if (anomaly.source_ip) {
    tags.push("has-source-ip");
  }
  
  if (anomaly.severity === "critical" || anomaly.severity === "high") {
    tags.push("priority");
  }
  
  if ((anomaly.confidence_score || 0) >= HIGH_ANOMALY_SCORE_THRESHOLD) {
    tags.push("high-confidence");
  }
  
  // Add category as tag
  if (anomaly.category) {
    tags.push(anomaly.category.toLowerCase().replace(/\s+/g, "-"));
  }
  
  return tags;
}

/**
 * Create incident description from anomaly
 */
function createIncidentDescription(
  anomaly: Anomaly,
  incidentType: IncidentType
): string {
  const parts: string[] = [];
  
  // Type-specific intro
  switch (incidentType) {
    case "authentication":
      parts.push("Authentication security event detected.");
      break;
    case "brute_force":
      parts.push("Potential brute force attack detected.");
      break;
    case "sql_injection":
      parts.push("SQL injection attempt detected.");
      break;
    case "xss_attempt":
      parts.push("Cross-site scripting (XSS) attempt detected.");
      break;
    case "unauthorized_access":
      parts.push("Unauthorized access attempt detected.");
      break;
    case "network_anomaly":
      parts.push("Network anomaly detected.");
      break;
    default:
      parts.push("Suspicious activity detected.");
  }
  
  // Add original description
  if (anomaly.description) {
    parts.push(anomaly.description);
  }
  
  // Add IP information
  if (anomaly.source_ip) {
    parts.push(`Source IP: ${anomaly.source_ip}`);
  }
  if (anomaly.target_ip) {
    parts.push(`Target IP: ${anomaly.target_ip}`);
  }
  
  // Add log reference
  if (anomaly.log_line_number) {
    parts.push(`Log line: ${anomaly.log_line_number}`);
  }
  
  return parts.join(" ");
}

/**
 * Group anomalies by source IP to detect repeated attacks
 */
function groupAnomaliesBySourceIp(anomalies: Anomaly[]): Map<string, Anomaly[]> {
  const groups = new Map<string, Anomaly[]>();
  
  for (const anomaly of anomalies) {
    if (anomaly.source_ip) {
      const existing = groups.get(anomaly.source_ip) || [];
      existing.push(anomaly);
      groups.set(anomaly.source_ip, existing);
    }
  }
  
  return groups;
}

/**
 * Detect brute force attacks from repeated failures from same IP
 */
function detectBruteForceIncidents(
  anomalies: Anomaly[]
): GeneratedIncident[] {
  const BRUTE_FORCE_THRESHOLD = 3; // 3+ failures from same IP
  const ipGroups = groupAnomaliesBySourceIp(anomalies);
  const incidents: GeneratedIncident[] = [];
  
  for (const [ip, ipAnomalies] of ipGroups) {
    // Count authentication-related anomalies from this IP
    const authAnomalies = ipAnomalies.filter((a) => {
      const content = `${a.title} ${a.description || ""} ${a.category}`.toLowerCase();
      return DECISION_RULES.authenticationPatterns.some((p) => p.test(content));
    });
    
    if (authAnomalies.length >= BRUTE_FORCE_THRESHOLD) {
      incidents.push({
        title: `Brute Force Attack from ${ip}`,
        description: `Detected ${authAnomalies.length} authentication failures from IP ${ip}. This pattern is consistent with a brute force attack.`,
        severity: authAnomalies.length >= 5 ? "critical" : "high",
        incidentType: "brute_force",
        sourceIp: ip,
        confidenceScore: Math.min(95, 60 + authAnomalies.length * 5),
        relatedAnomalyIds: authAnomalies.map((a) => a.id),
        tags: ["brute_force", "priority", "automated-detection", "multi-failure"],
        timestamp: new Date().toISOString(),
      });
    }
  }
  
  return incidents;
}

/**
 * Process individual anomaly into an incident
 */
function processAnomalyToIncident(anomaly: Anomaly): GeneratedIncident | null {
  // Skip low confidence anomalies
  if ((anomaly.confidence_score || 0) < CONFIDENCE_THRESHOLD) {
    // Unless they are critical/high severity
    if (anomaly.severity !== "critical" && anomaly.severity !== "high") {
      return null;
    }
  }
  
  // Skip info-level anomalies
  if (anomaly.severity === "info") {
    return null;
  }
  
  const incidentType = classifyIncidentType(anomaly);
  const severity = determineIncidentSeverity(anomaly, incidentType);
  const tags = generateTags(anomaly, incidentType);
  const description = createIncidentDescription(anomaly, incidentType);
  
  return {
    title: anomaly.title,
    description,
    severity,
    incidentType,
    sourceIp: anomaly.source_ip,
    confidenceScore: anomaly.confidence_score || 50,
    relatedAnomalyIds: [anomaly.id],
    tags,
    timestamp: anomaly.created_at || new Date().toISOString(),
  };
}

/**
 * Main decision layer function
 * Processes all anomalies from an analysis and generates incidents
 */
export function processAnomaliesIntoIncidents(
  anomalies: Anomaly[],
  threatScore: number
): GeneratedIncident[] {
  const incidents: GeneratedIncident[] = [];
  const processedAnomalyIds = new Set<string>();
  
  // First, detect aggregate patterns (brute force, etc.)
  const bruteForceIncidents = detectBruteForceIncidents(anomalies);
  for (const incident of bruteForceIncidents) {
    incidents.push(incident);
    incident.relatedAnomalyIds.forEach((id) => processedAnomalyIds.add(id));
  }
  
  // Then process remaining individual anomalies
  for (const anomaly of anomalies) {
    // Skip if already processed in aggregate pattern
    if (processedAnomalyIds.has(anomaly.id)) {
      continue;
    }
    
    const incident = processAnomalyToIncident(anomaly);
    if (incident) {
      incidents.push(incident);
    }
  }
  
  // If threat score is very high but no critical incidents, create a general alert
  if (threatScore >= 80 && !incidents.some((i) => i.severity === "critical")) {
    incidents.push({
      title: "High Threat Score Alert",
      description: `Analysis detected a threat score of ${threatScore}/100. Multiple security concerns identified that require immediate attention.`,
      severity: "high",
      incidentType: "suspicious_activity",
      sourceIp: null,
      confidenceScore: threatScore,
      relatedAnomalyIds: anomalies.map((a) => a.id),
      tags: ["high-threat-score", "priority", "automated-alert"],
      timestamp: new Date().toISOString(),
    });
  }
  
  return incidents;
}

/**
 * Get incident type display name
 */
export function getIncidentTypeLabel(type: IncidentType): string {
  const labels: Record<IncidentType, string> = {
    authentication: "Authentication Incident",
    brute_force: "Brute Force Attack",
    suspicious_activity: "Suspicious Activity",
    sql_injection: "SQL Injection Attempt",
    xss_attempt: "XSS Attack",
    unauthorized_access: "Unauthorized Access",
    network_anomaly: "Network Anomaly",
    data_exfiltration: "Data Exfiltration",
    malware_indicator: "Malware Indicator",
    policy_violation: "Policy Violation",
  };
  return labels[type] || "Unknown Incident";
}
