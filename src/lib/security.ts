/**
 * Security utilities for the forensics application
 */

// Content Security Policy meta tag value (for reference)
export const CSP_POLICY = `
  default-src 'self';
  script-src 'self' 'unsafe-inline' 'unsafe-eval';
  style-src 'self' 'unsafe-inline';
  img-src 'self' data: https:;
  font-src 'self';
  connect-src 'self' https://*.supabase.co wss://*.supabase.co;
  frame-ancestors 'none';
`;

/**
 * Check if running in a secure context (HTTPS)
 */
export function isSecureContext(): boolean {
  return window.isSecureContext ?? window.location.protocol === 'https:';
}

/**
 * Generate a cryptographically secure random string
 */
export function generateSecureId(length = 16): string {
  const array = new Uint8Array(length);
  crypto.getRandomValues(array);
  return Array.from(array, byte => byte.toString(16).padStart(2, '0')).join('');
}

/**
 * Hash sensitive data using SHA-256 (for logging/debugging without exposing actual values)
 */
export async function hashForLogging(data: string): Promise<string> {
  const encoder = new TextEncoder();
  const dataBuffer = encoder.encode(data);
  const hashBuffer = await crypto.subtle.digest('SHA-256', dataBuffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.slice(0, 8).map(b => b.toString(16).padStart(2, '0')).join('');
}

/**
 * Check for common XSS patterns in user input
 */
export function containsXSSPattern(input: string): boolean {
  const xssPatterns = [
    /<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi,
    /javascript:/gi,
    /on\w+\s*=/gi,
    /<iframe/gi,
    /<object/gi,
    /<embed/gi,
    /data:text\/html/gi,
  ];

  return xssPatterns.some(pattern => pattern.test(input));
}

/**
 * Check for SQL injection patterns
 */
export function containsSQLInjectionPattern(input: string): boolean {
  const sqlPatterns = [
    /(\b(SELECT|INSERT|UPDATE|DELETE|DROP|UNION|ALTER|CREATE|TRUNCATE)\b)/gi,
    /(--)|(;)|(\/\*)/g,
    /(\bOR\b|\bAND\b)\s*\d+\s*=\s*\d+/gi,
    /'(\s*OR\s*'|\s*AND\s*')/gi,
  ];

  return sqlPatterns.some(pattern => pattern.test(input));
}

/**
 * Mask sensitive data for display (e.g., email, IP)
 */
export function maskSensitiveData(data: string, type: 'email' | 'ip' | 'generic' = 'generic'): string {
  switch (type) {
    case 'email':
      const [local, domain] = data.split('@');
      if (!domain) return data;
      const maskedLocal = local.length > 2
        ? local[0] + '*'.repeat(local.length - 2) + local[local.length - 1]
        : '*'.repeat(local.length);
      return `${maskedLocal}@${domain}`;
    
    case 'ip':
      const parts = data.split('.');
      if (parts.length !== 4) return data;
      return `${parts[0]}.${parts[1]}.***.***`;
    
    default:
      if (data.length <= 4) return '*'.repeat(data.length);
      return data[0] + '*'.repeat(data.length - 2) + data[data.length - 1];
  }
}

/**
 * Secure session storage wrapper
 */
export const secureStorage = {
  set(key: string, value: unknown): void {
    try {
      // Only store non-sensitive data
      const data = JSON.stringify({ value, timestamp: Date.now() });
      sessionStorage.setItem(key, data);
    } catch (e) {
      console.warn('Failed to store data securely');
    }
  },

  get<T>(key: string, maxAge = 3600000): T | null {
    try {
      const data = sessionStorage.getItem(key);
      if (!data) return null;
      
      const parsed = JSON.parse(data);
      
      // Check if data has expired
      if (Date.now() - parsed.timestamp > maxAge) {
        sessionStorage.removeItem(key);
        return null;
      }
      
      return parsed.value as T;
    } catch (e) {
      return null;
    }
  },

  remove(key: string): void {
    sessionStorage.removeItem(key);
  },

  clear(): void {
    sessionStorage.clear();
  },
};

/**
 * Check if a URL is safe to navigate to
 */
export function isSafeUrl(url: string): boolean {
  try {
    const parsed = new URL(url, window.location.origin);
    
    // Only allow same-origin or HTTPS URLs
    if (parsed.origin === window.location.origin) return true;
    if (parsed.protocol === 'https:') return true;
    
    return false;
  } catch {
    return false;
  }
}

/**
 * Audit logger for security events (non-sensitive)
 */
export function logSecurityEvent(event: string, details?: Record<string, unknown>): void {
  // In production, this would send to a secure logging service
  if (process.env.NODE_ENV === 'development') {
    console.info('[Security Event]', event, details ? JSON.stringify(details) : '');
  }
}
