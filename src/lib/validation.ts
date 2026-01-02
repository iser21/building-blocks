import { z } from 'zod';

// === Authentication Schemas ===
export const emailSchema = z
  .string()
  .trim()
  .min(1, 'Email is required')
  .email('Invalid email address')
  .max(255, 'Email must be less than 255 characters');

export const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(72, 'Password must be less than 72 characters')
  .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
  .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
  .regex(/[0-9]/, 'Password must contain at least one number');

export const fullNameSchema = z
  .string()
  .trim()
  .max(100, 'Name must be less than 100 characters')
  .optional();

export const signUpSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
  fullName: fullNameSchema,
});

export const signInSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Password is required'),
});

// === Incident Schemas ===
export const incidentSeveritySchema = z.enum(['critical', 'high', 'medium', 'low']);
export const incidentStatusSchema = z.enum(['open', 'investigating', 'resolved', 'closed']);

export const createIncidentSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, 'Title is required')
    .max(200, 'Title must be less than 200 characters'),
  description: z
    .string()
    .trim()
    .max(2000, 'Description must be less than 2000 characters')
    .optional(),
  severity: incidentSeveritySchema,
  status: incidentStatusSchema.optional().default('open'),
  related_anomaly_ids: z.array(z.string().uuid()).optional().default([]),
  tags: z
    .array(z.string().trim().max(50))
    .max(10, 'Maximum 10 tags allowed')
    .optional()
    .default([]),
  notes: z
    .string()
    .trim()
    .max(5000, 'Notes must be less than 5000 characters')
    .optional(),
});

export const updateIncidentSchema = createIncidentSchema.partial();

// === Search Schemas ===
export const searchQuerySchema = z.object({
  query: z
    .string()
    .trim()
    .max(500, 'Search query must be less than 500 characters'),
  useRegex: z.boolean().optional().default(false),
});

export const ipAddressSchema = z
  .string()
  .regex(
    /^(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/,
    'Invalid IP address format'
  );

// === File Upload Schemas ===
export const fileUploadSchema = z.object({
  filename: z
    .string()
    .trim()
    .min(1, 'Filename is required')
    .max(255, 'Filename must be less than 255 characters')
    .regex(/^[a-zA-Z0-9._\-\s]+$/, 'Filename contains invalid characters'),
  size: z
    .number()
    .positive('File size must be positive')
    .max(50 * 1024 * 1024, 'File size must be less than 50MB'),
  type: z.enum(['log', 'txt', 'json', 'csv']),
});

// === Sanitization Utilities ===

/**
 * Sanitize a string for safe display (prevent XSS)
 */
export function sanitizeString(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;');
}

/**
 * Sanitize user input for log content display
 */
export function sanitizeLogContent(content: string, maxLength = 10000): string {
  // Truncate if too long
  const truncated = content.length > maxLength
    ? content.substring(0, maxLength) + '... [truncated]'
    : content;
  
  return sanitizeString(truncated);
}

/**
 * Validate and sanitize a regex pattern
 */
export function validateRegex(pattern: string): { valid: boolean; error?: string } {
  if (pattern.length > 200) {
    return { valid: false, error: 'Regex pattern too long (max 200 characters)' };
  }
  
  // Block potentially dangerous regex patterns (ReDoS prevention)
  const dangerousPatterns = [
    /\(\?[^\)]*\)/, // Look-ahead/behind (can be slow)
    /\{[0-9]+,\s*[0-9]*\}\s*\+/, // Nested quantifiers
    /(\+|\*)\s*(\+|\*)/, // Adjacent quantifiers
  ];
  
  for (const dangerous of dangerousPatterns) {
    if (dangerous.test(pattern)) {
      return { valid: false, error: 'Regex pattern contains potentially slow constructs' };
    }
  }
  
  try {
    new RegExp(pattern);
    return { valid: true };
  } catch (e) {
    return { valid: false, error: 'Invalid regex pattern' };
  }
}

/**
 * Rate limiting helper for client-side use
 */
export class RateLimiter {
  private requests: number[] = [];
  private readonly maxRequests: number;
  private readonly windowMs: number;

  constructor(maxRequests: number, windowMs: number) {
    this.maxRequests = maxRequests;
    this.windowMs = windowMs;
  }

  canMakeRequest(): boolean {
    const now = Date.now();
    this.requests = this.requests.filter(time => now - time < this.windowMs);
    
    if (this.requests.length >= this.maxRequests) {
      return false;
    }
    
    this.requests.push(now);
    return true;
  }

  getTimeUntilNextRequest(): number {
    if (this.requests.length < this.maxRequests) return 0;
    
    const oldestRequest = Math.min(...this.requests);
    return Math.max(0, this.windowMs - (Date.now() - oldestRequest));
  }
}

// Analysis rate limiter: 5 requests per minute
export const analysisRateLimiter = new RateLimiter(5, 60 * 1000);

// Search rate limiter: 30 requests per minute
export const searchRateLimiter = new RateLimiter(30, 60 * 1000);
