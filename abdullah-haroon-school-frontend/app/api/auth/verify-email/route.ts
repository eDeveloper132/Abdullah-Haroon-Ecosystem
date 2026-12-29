import { NextResponse } from "next/server";

// Rate limit OTP verification submissions (10 attempts per IP per 15-minute window)
const MAX_ATTEMPTS = 10;
const WINDOW_MS = 15 * 60 * 1000;
const verifyAttempts = new Map<string, { count: number; resetAt: number }>();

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
    if (verifyAttempts.size > 5000) {
      for (const [key, entry] of verifyAttempts.entries()) {
        if (entry.resetAt <= now) verifyAttempts.delete(key);
      }
    }

    const record = verifyAttempts.get(ip);
    if (record && record.resetAt > now && record.count >= MAX_ATTEMPTS) {
      const retrySec = Math.ceil((record.resetAt - now) / 1000);
      return NextResponse.json(
        {
          success: false,
          message: `Too many verification attempts. Try again in ${Math.ceil(retrySec / 60)} minute(s).`,
        },
        { status: 429, headers: { "Retry-After": String(retrySec) } }
      );
    }

    const body = await request.json().catch(() => ({}));
    const { email, otp } = body;

    if (
      typeof email !== "string" ||
      !email.trim() ||
      typeof otp !== "string" ||
      !/^\d{6}$/.test(otp.trim())
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Enter your email address and the 6-digit numeric verification code.",
        },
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

    const upstream = await fetch(`${backendBase}/api/auth/verify-email`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${backendSecret}`,
      },
      body: JSON.stringify({
        email: email.trim(),
        otp: otp.trim(),
      }),
      cache: "no-store",
    });

    const data = await upstream.json().catch(() => null);

    if (!upstream.ok || !data?.success) {
      if (upstream.status === 400 || upstream.status === 410 || upstream.status === 429) {
        verifyAttempts.set(ip, {
          count: record && record.resetAt > now ? record.count + 1 : 1,
          resetAt: record && record.resetAt > now ? record.resetAt : now + WINDOW_MS,
        });
      }
    } else {
      verifyAttempts.delete(ip);
    }

    return NextResponse.json(
      data || { success: false, message: "Unable to verify email address." },
      { status: upstream.status }
    );
  } catch (error) {
    console.error("Auth verify-email error:", error);
    return NextResponse.json(
      { success: false, message: "Internal server error during email verification." },
      { status: 500 }
    );
  }
}
