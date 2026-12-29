import { NextResponse } from "next/server";
import {
  AUTH_COOKIE_NAME,
  SESSION_TTL_SECONDS,
  VALID_USER_ROLES,
  createSignedSessionToken,
  getAuthSecret,
  type UserRole,
} from "../../../../utils/auth";
import { getRoleHomeRoute } from "../../../../utils/rbac";

// In-memory brute-force limiter (10 failed attempts per IP per 15-minute window)
const MAX_ATTEMPTS = 10;
const WINDOW_MS = 15 * 60 * 1000;
const failedAttempts = new Map<string, { count: number; resetAt: number }>();

function getClientIp(request: Request): string {
  const xff = request.headers.get("x-forwarded-for");
  if (xff) return xff.split(",")[0]?.trim() || "unknown";
  return request.headers.get("x-real-ip")?.trim() || "unknown";
}

function resolveBackendBaseUrl(): string {
  return (
    process.env.BACKEND_URL ||
    process.env.NEXT_PUBLIC_BACKEND_URL ||
    ""
  )
    .trim()
    .replace(/\/+$/, "");
}

export async function POST(request: Request) {
  try {
    const authSecret = getAuthSecret();
    if (!authSecret) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Authentication is not configured on the server. Contact the IT administrator.",
        },
        { status: 503 }
      );
    }

    const backendBase = resolveBackendBaseUrl();
    const backendSecret = (process.env.BACKEND_API_SECRET || "").trim();
    if (!backendBase || !backendSecret) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Authentication service is not configured. Contact the IT administrator.",
        },
        { status: 503 }
      );
    }

    const ip = getClientIp(request);
    const now = Date.now();
    if (failedAttempts.size > 5000) {
      for (const [key, entry] of failedAttempts.entries()) {
        if (entry.resetAt <= now) failedAttempts.delete(key);
      }
    }

    const record = failedAttempts.get(ip);
    if (record && record.resetAt > now && record.count >= MAX_ATTEMPTS) {
      const retrySec = Math.ceil((record.resetAt - now) / 1000);
      return NextResponse.json(
        {
          success: false,
          message: `Too many failed login attempts. Try again in ${Math.ceil(retrySec / 60)} minute(s).`,
        },
        { status: 429, headers: { "Retry-After": String(retrySec) } }
      );
    }

    const body = await request.json().catch(() => ({}));
    const { email, password } = body;

    if (
      typeof email !== "string" ||
      !email.trim() ||
      typeof password !== "string" ||
      !password
    ) {
      return NextResponse.json(
        { success: false, message: "Email and password are required." },
        { status: 400 }
      );
    }

    const upstream = await fetch(`${backendBase}/api/auth/login`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${backendSecret}`,
      },
      body: JSON.stringify({ email: email.trim(), password }),
      cache: "no-store",
    });

    const data = await upstream.json().catch(() => null);
    if (!upstream.ok || !data?.success || !data.user) {
      if (upstream.status === 401) {
        const nextCount = record && record.resetAt > now ? record.count + 1 : 1;
        failedAttempts.set(ip, {
          count: nextCount,
          resetAt: record && record.resetAt > now ? record.resetAt : now + WINDOW_MS,
        });
      }
      return NextResponse.json(
        {
          success: false,
          ...(data?.code ? { code: data.code } : {}),
          ...(typeof data?.emailVerified === "boolean"
            ? { emailVerified: data.emailVerified }
            : {}),
          ...(data?.email ? { email: data.email } : {}),
          message:
            data?.message ||
            (upstream.status >= 500
              ? "Authentication service is temporarily unavailable."
              : "Invalid email or password."),
        },
        { status: upstream.status >= 400 ? upstream.status : 502 }
      );
    }

    // Clear failed attempts on successful login
    failedAttempts.delete(ip);

    const resolvedRole: UserRole =
      typeof data.user.role === "string" &&
      (VALID_USER_ROLES as readonly string[]).includes(data.user.role)
        ? (data.user.role as UserRole)
        : "staff";

    const token = await createSignedSessionToken(
      authSecret,
      {
        id: String(data.user.id),
        name: String(data.user.name),
        role: resolvedRole,
      },
      SESSION_TTL_SECONDS
    );

    const response = NextResponse.json({
      success: true,
      message: "Access granted. Welcome to Lady Nusrat Haroon School Portal.",
      user: {
        id: String(data.user.id),
        name: String(data.user.name),
        email: String(data.user.email || ""),
        role: resolvedRole,
        gr_number:
          typeof data.user.gr_number === "string" && data.user.gr_number.trim()
            ? data.user.gr_number.trim()
            : null,
      },
      redirectTo: getRoleHomeRoute(resolvedRole),
    });

    response.cookies.set(AUTH_COOKIE_NAME, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: SESSION_TTL_SECONDS,
    });

    return response;
  } catch (error) {
    console.error("Auth login error:", error);
    return NextResponse.json(
      { success: false, message: "Internal server error during authentication." },
      { status: 500 }
    );
  }
}
