import { NextResponse } from "next/server";
import {
  AUTH_COOKIE_NAME,
  SESSION_TTL_SECONDS,
  VALID_USER_ROLES,
  createSignedSessionToken,
  type SessionPayload,
  type UserRole,
} from "./auth";

export interface LiveSessionUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  gr_number: string | null;
  active: boolean;
  email_verified: boolean;
}

export type SessionRevalidationResult =
  | { status: "valid"; user: LiveSessionUser }
  | { status: "invalid"; httpStatus: number; code?: string; message: string }
  | { status: "unavailable"; httpStatus: number; message: string };

function resolveBackendBaseUrl(): string {
  return (
    process.env.BACKEND_URL ||
    process.env.NEXT_PUBLIC_BACKEND_URL ||
    ""
  )
    .trim()
    .replace(/\/+$/, "");
}

function resolveBackendAuthSecret(): string {
  return (process.env.BACKEND_API_SECRET || "").trim();
}

/**
 * Revalidates a signed session token against authoritative MongoDB state via backend
 * GET /api/auth/session. Compatible with both Next.js Edge middleware and Node.js routes.
 * Fails closed when the user is deleted, inactive, unverified, or when backend is unavailable.
 */
export async function revalidateSessionWithBackend(
  session: SessionPayload
): Promise<SessionRevalidationResult> {
  const backendBase = resolveBackendBaseUrl();
  const backendSecret = resolveBackendAuthSecret();

  if (!backendBase || !backendSecret) {
    return {
      status: "unavailable",
      httpStatus: 503,
      message: "Authentication service is not configured.",
    };
  }

  try {
    const upstream = await fetch(`${backendBase}/api/auth/session`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${backendSecret}`,
        "X-Operator-Id": session.sub,
      },
      cache: "no-store",
    });

    const data = await upstream.json().catch(() => null);

    if (upstream.status === 401 || upstream.status === 403) {
      return {
        status: "invalid",
        httpStatus: upstream.status,
        ...(data?.code ? { code: String(data.code) } : {}),
        message: data?.message || "Your session is no longer valid.",
      };
    }

    if (!upstream.ok || !data?.valid || !data?.user) {
      return {
        status: "unavailable",
        httpStatus: upstream.status >= 500 ? 503 : 502,
        message: "Unable to verify session status right now.",
      };
    }

    const rawRole = String(data.user.role || "").trim().toLowerCase();
    const resolvedRole: UserRole = (VALID_USER_ROLES as readonly string[]).includes(rawRole)
      ? (rawRole as UserRole)
      : "staff";

    return {
      status: "valid",
      user: {
        id: String(data.user.id),
        name: String(data.user.name || session.name),
        email: String(data.user.email || ""),
        role: resolvedRole,
        gr_number:
          typeof data.user.gr_number === "string" && data.user.gr_number.trim()
            ? data.user.gr_number.trim()
            : null,
        active: data.user.active === true,
        email_verified: data.user.email_verified === true,
      },
    };
  } catch (err) {
    console.error("Session revalidation network error:", err);
    return {
      status: "unavailable",
      httpStatus: 503,
      message: "Unable to reach the authentication server.",
    };
  }
}

export function clearSessionCookie(response: NextResponse): void {
  response.cookies.set(AUTH_COOKIE_NAME, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}

/**
 * Refreshes the signed session cookie when the user's authoritative role or name
 * changed in MongoDB, keeping cookie metadata aligned with DB state.
 */
export async function syncSessionCookieIfChanged(
  response: NextResponse,
  session: SessionPayload,
  liveUser: LiveSessionUser,
  authSecret: string
): Promise<void> {
  if (!authSecret) return;
  if (session.role === liveUser.role && session.name === liveUser.name) {
    return;
  }
  const remainingTtl = Math.max(
    60,
    Math.min(
      SESSION_TTL_SECONDS,
      session.exp - Math.floor(Date.now() / 1000)
    )
  );
  const refreshedToken = await createSignedSessionToken(
    authSecret,
    {
      id: liveUser.id,
      name: liveUser.name,
      role: liveUser.role,
    },
    remainingTtl
  );
  response.cookies.set(AUTH_COOKIE_NAME, refreshedToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: remainingTtl,
  });
}
