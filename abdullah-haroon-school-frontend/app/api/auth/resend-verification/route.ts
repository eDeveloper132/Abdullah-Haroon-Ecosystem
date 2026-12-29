import { NextResponse } from "next/server";

// Rate limit verification link resends (5 requests per IP per 15-minute window)
const MAX_RESENDS = 5;
const WINDOW_MS = 15 * 60 * 1000;
const resendAttempts = new Map<string, { count: number; resetAt: number }>();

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
    const ip = getClientIp(request);
    const now = Date.now();
    if (resendAttempts.size > 5000) {
      for (const [key, entry] of resendAttempts.entries()) {
        if (entry.resetAt <= now) resendAttempts.delete(key);
      }
    }

    const record = resendAttempts.get(ip);
    if (record && record.resetAt > now && record.count >= MAX_RESENDS) {
      const retrySec = Math.ceil((record.resetAt - now) / 1000);
      return NextResponse.json(
        {
          success: false,
          message: `Too many verification requests. Try again in ${Math.ceil(retrySec / 60)} minute(s).`,
        },
        { status: 429, headers: { "Retry-After": String(retrySec) } }
      );
    }

    const body = await request.json().catch(() => ({}));
    const { email } = body;

    if (typeof email !== "string" || !email.trim()) {
      return NextResponse.json(
        { success: false, message: "Please provide your email address." },
        { status: 400 }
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

    resendAttempts.set(ip, {
      count: record && record.resetAt > now ? record.count + 1 : 1,
      resetAt: record && record.resetAt > now ? record.resetAt : now + WINDOW_MS,
    });

    const upstream = await fetch(`${backendBase}/api/auth/resend-verification`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${backendSecret}`,
      },
      body: JSON.stringify({ email: email.trim() }),
      cache: "no-store",
    });

    const data = await upstream.json().catch(() => null);

    return NextResponse.json(
      data || { success: false, message: "Unable to send verification link." },
      { status: upstream.status }
    );
  } catch (error) {
    console.error("Auth resend-verification error:", error);
    return NextResponse.json(
      { success: false, message: "Internal server error while sending verification link." },
      { status: 500 }
    );
  }
}
