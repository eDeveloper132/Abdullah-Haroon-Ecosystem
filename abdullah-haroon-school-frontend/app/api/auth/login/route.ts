import { NextResponse } from "next/server";
import {
  AUTH_COOKIE_NAME,
  SESSION_TTL_SECONDS,
  constantTimeStringEqual,
  createSignedSessionToken,
  getSecretCode,
} from "../../../../utils/auth";

// In-memory brute-force limiter (10 failed attempts per IP per 15-minute window)
const MAX_ATTEMPTS = 10;
const WINDOW_MS = 15 * 60 * 1000;
const failedAttempts = new Map<string, { count: number; resetAt: number }>();

function getClientIp(request: Request): string {
  const xff = request.headers.get("x-forwarded-for");
  if (xff) return xff.split(",")[0]?.trim() || "unknown";
  return request.headers.get("x-real-ip")?.trim() || "unknown";
}

export async function POST(request: Request) {
  try {
    const systemSecret = getSecretCode();
    if (!systemSecret) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Authentication is not configured on the server. Contact the IT administrator.",
        },
        { status: 503 }
      );
    }

    const ip = getClientIp(request);
    const now = Date.now();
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
    const { code } = body;

    if (!code || typeof code !== "string" || !code.trim()) {
      return NextResponse.json(
        { success: false, message: "Please provide the access code to proceed." },
        { status: 400 }
      );
    }

    const isValid = await constantTimeStringEqual(code.trim(), systemSecret);
    if (!isValid) {
      const nextCount = record && record.resetAt > now ? record.count + 1 : 1;
      failedAttempts.set(ip, {
        count: nextCount,
        resetAt: record && record.resetAt > now ? record.resetAt : now + WINDOW_MS,
      });
      return NextResponse.json(
        { success: false, message: "Invalid Access Code. Access denied." },
        { status: 401 }
      );
    }

    // Clear failed attempts on successful login
    failedAttempts.delete(ip);

    const token = await createSignedSessionToken(
      systemSecret,
      { id: "SYSTEM-PORTAL", name: "Portal Administrator" },
      SESSION_TTL_SECONDS
    );

    const response = NextResponse.json({
      success: true,
      message: "Access granted. Welcome to Lady Nusrat Haroon School Ecosystem.",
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
