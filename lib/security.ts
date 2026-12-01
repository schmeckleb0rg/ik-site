import { createHash } from "crypto";

// ============================================================
// In-memory rate limiter
// ============================================================

const rateLimitMap = new Map<string, { count: number; resetAt: number }>();

export function rateLimit(
  ip: string,
  limit = 5,
  windowMs = 60_000
): { allowed: boolean; remaining: number } {
  const now = Date.now();
  const key = hashIP(ip);

  if (rateLimitMap.size > 500) {
    for (const [k, entry] of rateLimitMap) {
      if (now > entry.resetAt) rateLimitMap.delete(k);
      if (rateLimitMap.size <= 250) break;
    }
  }

  const entry = rateLimitMap.get(key);
  if (!entry || now > entry.resetAt) {
    rateLimitMap.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, remaining: limit - 1 };
  }

  if (entry.count >= limit) {
    return { allowed: false, remaining: 0 };
  }

  entry.count++;
  return { allowed: true, remaining: limit - entry.count };
}

// ============================================================
// IP Privacy — SHA-256 hash before storage
// ============================================================

export function hashIP(ip: string): string {
  return createHash("sha256").update(ip).digest("hex").slice(0, 16);
}

// ============================================================
// Input Sanitization
// ============================================================

export function sanitizeText(input: string): string {
  return input
    .replace(/\0/g, "")
    .replace(/&(?:#x?[0-9a-f]+|[a-z]+);/gi, "")
    .replace(/<[^>]*>/g, "")
    .replace(/javascript\s*:/gi, "")
    .replace(/vbscript\s*:/gi, "")
    .replace(/data\s*:[^,]*;base64/gi, "")
    .replace(/on\w+\s*=/gi, "")
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, "")
    .trim();
}

export function sanitizeUrl(input: string): string | null {
  try {
    const url = new URL(input);
    if (url.protocol !== "https:") return null;
    const allowedHosts = [
      /^[a-z0-9-]+\.supabase\.co$/,
    ];
    if (!allowedHosts.some((pattern) => pattern.test(url.hostname))) return null;
    return url.toString();
  } catch {
    return null;
  }
}

// ============================================================
// Validation Helpers
// ============================================================

export function validateFileUpload(
  file: { type: string; size: number },
  options: { allowedCategories?: string[]; maxSizeMB?: number } = {}
): { valid: boolean; error?: string } {
  const ALLOWED: Record<string, string[]> = {
    image: ["image/jpeg", "image/png", "image/gif", "image/webp", "image/svg+xml"],
    video: ["video/mp4", "video/webm"],
    favicon: ["image/x-icon", "image/vnd.microsoft.icon", "image/png", "image/svg+xml"],
  };

  const { allowedCategories = ["image"], maxSizeMB = 10 } = options;
  const allowedTypes = allowedCategories.flatMap((cat) => ALLOWED[cat] || []);

  if (!allowedTypes.includes(file.type)) {
    return { valid: false, error: `File type ${file.type} not allowed` };
  }

  const maxBytes = maxSizeMB * 1024 * 1024;
  if (file.size > maxBytes) {
    return { valid: false, error: `File too large. Maximum ${maxSizeMB}MB allowed.` };
  }

  return { valid: true };
}

// ============================================================
// Request Helpers
// ============================================================

export function getClientIp(request: Request): string {
  return (
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "unknown"
  );
}
