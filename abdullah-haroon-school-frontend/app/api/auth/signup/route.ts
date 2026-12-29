import { NextResponse } from "next/server";

// Rate limit signup attempts (5 requests per IP per 15-minute window)
const MAX_SIGNUPS = 5;
const WINDOW_MS = 15 * 60 * 1000;
const signupAttempts = new Map<string, { count: number; resetAt: number }>();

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
    if (signupAttempts.size > 5000) {
      for (const [key, entry] of signupAttempts.entries()) {
        if (entry.resetAt <= now) signupAttempts.delete(key);
      }
    }

    const record = signupAttempts.get(ip);
    if (record && record.resetAt > now && record.count >= MAX_SIGNUPS) {
      const retrySec = Math.ceil((record.resetAt - now) / 1000);
      return NextResponse.json(
        {
          success: false,
          message: `Too many signup attempts. Try again in ${Math.ceil(retrySec / 60)} minute(s).`,
        },
        { status: 429, headers: { "Retry-After": String(retrySec) } }
      );
    }

    const body = await request.json().catch(() => ({}));
    const { name, email, password, confirmPassword } = body;

    if (
      typeof name !== "string" ||
      typeof email !== "string" ||
      typeof password !== "string" ||
      typeof confirmPassword !== "string"
    ) {
      return NextResponse.json(
        { success: false, message: "Complete all signup fields." },
        { status: 400 }
      );
    }
    if (password !== confirmPassword) {
      return NextResponse.json(
        { success: false, message: "Passwords do not match." },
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

    signupAttempts.set(ip, {
      count: record && record.resetAt > now ? record.count + 1 : 1,
      resetAt: record && record.resetAt > now ? record.resetAt : now + WINDOW_MS,
    });

    const upstream = await fetch(`${backendBase}/api/auth/signup`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${backendSecret}`,
      },
      body: JSON.stringify({
        name: name.trim(),
        email: email.trim(),
        password,
      }),
      cache: "no-store",
    });

    const data = await upstream.json().catch(() => null);

    return NextResponse.json(
      data || { success: false, message: "Unable to create account." },
      { status: upstream.status }
    );
  } catch (error) {
    console.error("Auth signup error:", error);
    return NextResponse.json(
      { success: false, message: "Internal server error during signup." },
      { status: 500 }
    );
  }
}
