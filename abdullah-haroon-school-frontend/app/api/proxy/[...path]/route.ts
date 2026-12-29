import { NextResponse, type NextRequest } from "next/server";
import {
  AUTH_COOKIE_NAME,
  getAuthSecret,
  verifySignedSessionToken,
} from "../../../../utils/auth";
import { canAccessProxyEndpoint, normalizeRole } from "../../../../utils/rbac";
import {
  clearSessionCookie,
  revalidateSessionWithBackend,
  syncSessionCookieIfChanged,
} from "../../../../utils/session-server";

const ALLOWED_TOP_SEGMENTS = new Set([
  "data",
  "fee",
  "vouchers",
  "audit",
  "teachers",
  "attendance",
  "student-attendance",
  "accounts",
]);

function resolveBackendBaseUrl(): string {
  const raw = (
    process.env.BACKEND_URL ||
    process.env.NEXT_PUBLIC_BACKEND_URL ||
    ""
  ).trim();
  return raw.replace(/\/+$/, "");
}

function resolveBackendAuthSecret(): string {
  return (
    process.env.BACKEND_API_SECRET ||
    ""
  ).trim();
}

async function handleProxy(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> }
): Promise<NextResponse> {
  const authSecret = getAuthSecret();
  const sessionToken = request.cookies.get(AUTH_COOKIE_NAME)?.value;
  const session = await verifySignedSessionToken(sessionToken, authSecret);

  if (!session) {
    return NextResponse.json(
      { success: false, message: "Unauthorized: active session required." },
      { status: 401 }
    );
  }

  const backendBase = resolveBackendBaseUrl();
  if (!backendBase) {
    return NextResponse.json(
      {
        success: false,
        message: "Service configuration error. Please contact the school IT administrator.",
      },
      { status: 503 }
    );
  }

  const backendSecret = resolveBackendAuthSecret();
  if (!backendSecret) {
    return NextResponse.json(
      {
        success: false,
        message:
          "Service authentication is not configured. Please contact the school IT administrator.",
      },
      { status: 503 }
    );
  }

  const { path: segments } = await context.params;
  if (!Array.isArray(segments) || segments.length === 0) {
    return NextResponse.json(
      { success: false, message: "Invalid API proxy path." },
      { status: 400 }
    );
  }

  // Strip optional leading "api" segment and validate allowed backend prefixes
  const cleanSegments = segments[0] === "api" ? segments.slice(1) : segments;
  if (
    cleanSegments.length === 0 ||
    !ALLOWED_TOP_SEGMENTS.has(cleanSegments[0]!) ||
    cleanSegments.some((s) => s === ".." || s.includes("\\"))
  ) {
    return NextResponse.json(
      { success: false, message: "Forbidden API endpoint." },
      { status: 403 }
    );
  }

  // Revalidate active, email_verified, role, and student gr_number against MongoDB
  const revalidated = await revalidateSessionWithBackend(session);
  if (revalidated.status === "invalid") {
    const res = NextResponse.json(
      {
        success: false,
        ...(revalidated.code ? { code: revalidated.code } : {}),
        message: revalidated.message,
      },
      { status: revalidated.httpStatus }
    );
    clearSessionCookie(res);
    return res;
  }
  if (revalidated.status === "unavailable") {
    return NextResponse.json(
      { success: false, message: revalidated.message },
      { status: revalidated.httpStatus }
    );
  }

  const liveUser = revalidated.user;

  // Enforce strict role-based API proxy permissions (including student GR binding) using live DB state
  const role = normalizeRole(liveUser.role);
  const topSegment = cleanSegments[0]!;
  const subPath = cleanSegments.slice(1).join("/");
  if (
    !canAccessProxyEndpoint(
      role,
      topSegment,
      subPath,
      request.method,
      liveUser.gr_number
    )
  ) {
    const deniedMessage =
      role === "student" && !liveUser.gr_number
        ? "Your student account is not yet linked to a GR Number. Contact the school administrator."
        : role === "student" && topSegment === "data"
        ? "Access denied: students may only view their own bound GR number fee statement."
        : "Access denied: your account role does not have permission for this action.";
    const res = NextResponse.json(
      { success: false, message: deniedMessage },
      { status: 403 }
    );
    await syncSessionCookieIfChanged(res, session, liveUser, authSecret);
    return res;
  }

  const encodedPath = cleanSegments.map((s) => encodeURIComponent(s)).join("/");
  const queryString = request.nextUrl.search || "";
  const targetUrl = `${backendBase}/api/${encodedPath}${queryString}`;

  const forwardHeaders: Record<string, string> = {
    Authorization: `Bearer ${backendSecret}`,
    "X-Operator-Id": liveUser.id,
    "X-Operator-Name": liveUser.name,
    "X-Operator-Role": role,
  };

  const contentType = request.headers.get("content-type");
  if (contentType) {
    forwardHeaders["Content-Type"] = contentType;
  }

  const idempotencyKey = request.headers.get("idempotency-key");
  if (idempotencyKey) {
    forwardHeaders["Idempotency-Key"] = idempotencyKey;
  }

  let body: string | undefined;
  if (request.method !== "GET" && request.method !== "HEAD") {
    body = await request.text();
  }

  try {
    const upstream = await fetch(targetUrl, {
      method: request.method,
      headers: forwardHeaders,
      ...(body !== undefined ? { body } : {}),
      cache: "no-store",
    });

    const rawText = await upstream.text();
    let parsed: any;
    try {
      parsed = rawText ? JSON.parse(rawText) : { success: upstream.ok };
    } catch {
      parsed = {
        success: false,
        message: upstream.ok
          ? "Unexpected response from the server. Please try again."
          : `Unable to complete the request (Error ${upstream.status}).`,
      };
    }

    const res = NextResponse.json(parsed, { status: upstream.status });
    await syncSessionCookieIfChanged(res, session, liveUser, authSecret);
    return res;
  } catch (err) {
    console.error("BFF proxy error:", err);
    return NextResponse.json(
      {
        success: false,
        message: "Unable to reach the school server. Please try again.",
      },
      { status: 502 }
    );
  }
}

export const GET = handleProxy;
export const POST = handleProxy;
export const PUT = handleProxy;
export const PATCH = handleProxy;
export const DELETE = handleProxy;
