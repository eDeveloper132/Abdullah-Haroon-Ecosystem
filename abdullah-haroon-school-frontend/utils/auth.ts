/**
 * Authentication and Session Management Utilities
 * Uses Web Crypto API (compatible with both Edge middleware and Node.js route handlers).
 * - Zero hardcoded fallback secrets (fails closed when AUTH_SECRET is missing).
 * - HMAC-SHA256 signed expiring session tokens with random jti nonce.
 * - Constant-time signature & secret comparisons.
 */

export const AUTH_COOKIE_NAME = "ah_auth_session";
export const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

export type UserRole = "admin" | "staff" | "teacher" | "cashier" | "student";

export const VALID_USER_ROLES: readonly UserRole[] = [
  "admin",
  "staff",
  "teacher",
  "cashier",
  "student",
] as const;

export interface SessionPayload {
  sub: string;
  name: string;
  role?: UserRole;
  jti: string;
  iat: number;
  exp: number;
}

/**
 * Retrieves AUTH_SECRET from environment variables.
 * Never falls back to a hardcoded password.
 */
export function getAuthSecret(): string {
  return (
    process.env.AUTH_SECRET ||
    process.env.SESSION_SECRET ||
    ""
  ).trim();
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]!);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function fromBase64Url(input: string): Uint8Array | null {
  try {
    const padded = input.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - (input.length % 4)) % 4);
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  } catch {
    return null;
  }
}

function constantTimeBytesEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a[i]! ^ b[i]!;
  }
  return diff === 0;
}

/**
 * Constant-time string comparison via SHA-256 digest equality (Edge & Node safe).
 */
export async function constantTimeStringEqual(a: string, b: string): Promise<boolean> {
  const encoder = new TextEncoder();
  const [hashA, hashB] = await Promise.all([
    crypto.subtle.digest("SHA-256", encoder.encode(a)),
    crypto.subtle.digest("SHA-256", encoder.encode(b)),
  ]);
  return constantTimeBytesEqual(new Uint8Array(hashA), new Uint8Array(hashB));
}

async function importHmacKey(secret: string): Promise<CryptoKey> {
  const encoder = new TextEncoder();
  return crypto.subtle.importKey(
    "raw",
    encoder.encode(`ah_school_hmac_v2_${secret}`),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
}

async function signPayload(encodedPayload: string, secret: string): Promise<Uint8Array> {
  const key = await importHmacKey(secret);
  const sig = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(encodedPayload)
  );
  return new Uint8Array(sig);
}

/**
 * Creates an HMAC-SHA256 signed expiring session token with a unique jti nonce.
 */
export async function createSignedSessionToken(
  authSecret: string,
  operator: { id?: string; name?: string; role?: UserRole } = {},
  ttlSeconds: number = SESSION_TTL_SECONDS
): Promise<string> {
  const secret = (authSecret || "").trim();
  if (!secret) {
    throw new Error("AUTH_SECRET is not configured.");
  }

  const normalizedRole: UserRole =
    operator.role && (VALID_USER_ROLES as readonly string[]).includes(operator.role)
      ? operator.role
      : "staff";

  const now = Math.floor(Date.now() / 1000);
  const payload: SessionPayload = {
    sub: operator.id || "SYSTEM-PORTAL",
    name: operator.name || "Portal Administrator",
    role: normalizedRole,
    jti: crypto.randomUUID(),
    iat: now,
    exp: now + ttlSeconds,
  };

  const encodedPayload = toBase64Url(
    new TextEncoder().encode(JSON.stringify(payload))
  );
  const signature = await signPayload(encodedPayload, secret);
  return `${encodedPayload}.${toBase64Url(signature)}`;
}

/**
 * Verifies an HMAC-SHA256 signed session token and enforces expiration.
 * Returns the parsed SessionPayload if valid, or null otherwise.
 */
export async function verifySignedSessionToken(
  token: string | undefined | null,
  authSecret?: string
): Promise<SessionPayload | null> {
  if (!token || typeof token !== "string") return null;
  const secret = (authSecret ?? getAuthSecret()).trim();
  if (!secret) return null;

  const parts = token.split(".");
  if (parts.length !== 2 || !parts[0] || !parts[1]) return null;

  const [encodedPayload, encodedSig] = parts;
  const providedSig = fromBase64Url(encodedSig);
  if (!providedSig) return null;

  const expectedSig = await signPayload(encodedPayload, secret);
  if (!constantTimeBytesEqual(providedSig, expectedSig)) return null;

  const payloadBytes = fromBase64Url(encodedPayload);
  if (!payloadBytes) return null;

  try {
    const parsed = JSON.parse(new TextDecoder().decode(payloadBytes)) as SessionPayload;
    const now = Math.floor(Date.now() / 1000);
    if (!parsed || typeof parsed.exp !== "number" || parsed.exp <= now) {
      return null;
    }
    if (!parsed.sub || !parsed.name) return null;
    return parsed;
  } catch {
    return null;
  }
}

/**
 * Boolean helper for quick session validity checks.
 */
export async function verifyAuthToken(
  token: string | undefined | null
): Promise<boolean> {
  const session = await verifySignedSessionToken(token);
  return session !== null;
}

/**
 * Validates post-login redirect paths to prevent Open Redirect & javascript: XSS.
 */
export function sanitizeRedirectPath(rawPath: string | null | undefined): string {
  if (!rawPath || typeof rawPath !== "string") return "/";
  const trimmed = rawPath.trim();
  if (
    !trimmed.startsWith("/") ||
    trimmed.startsWith("//") ||
    trimmed.includes("\\") ||
    /^\/https?:/i.test(trimmed) ||
    trimmed.toLowerCase().includes("javascript:")
  ) {
    return "/";
  }
  return trimmed;
}
