/**
 * Authentication and Session Management Utilities
 * Uses standard Web Crypto API (supported natively across Edge runtime, Node.js 18+, and browsers)
 */

export const AUTH_COOKIE_NAME = "ah_auth_session";

/**
 * Fallback secret code if environment variable is not defined
 */
export const DEFAULT_SECRET_CODE = "LNH2027DB";

/**
 * Retrieves the secret code configured in the server environment
 */
export function getSecretCode(): string {
  return process.env.SECRET_CODE || DEFAULT_SECRET_CODE;
}

/**
 * Computes a deterministic SHA-256 session token from the secret code.
 * Ensures the actual secret code is never stored in plain text inside cookies.
 */
export async function computeAuthToken(secretCode: string): Promise<string> {
  const normalized = (secretCode || "").trim();
  const encoder = new TextEncoder();
  const data = encoder.encode(`ah_school_system_secret_token_${normalized}`);
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
}

/**
 * Verifies if a given token matches the computed hash of the active SECRET_CODE
 */
export async function verifyAuthToken(token: string | undefined | null): Promise<boolean> {
  if (!token) return false;
  const expectedToken = await computeAuthToken(getSecretCode());
  return token === expectedToken;
}
