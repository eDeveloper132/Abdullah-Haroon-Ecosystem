import { NextResponse, type NextRequest } from "next/server";
import {
  AUTH_COOKIE_NAME,
  getAuthSecret,
  verifySignedSessionToken,
} from "../../../../../utils/auth";
import {
  clearSessionCookie,
  revalidateSessionWithBackend,
  syncSessionCookieIfChanged,
} from "../../../../../utils/session-server";

function resolveBackendBaseUrl(): string {
  return (
    process.env.BACKEND_URL ||
    process.env.NEXT_PUBLIC_BACKEND_URL ||
    ""
  )
    .trim()
    .replace(/\/+$/, "");
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const authSecret = getAuthSecret();
  const session = await verifySignedSessionToken(
    request.cookies.get(AUTH_COOKIE_NAME)?.value,
    authSecret
  );
  if (!session) {
    return NextResponse.json(
      { success: false, message: "Unauthorized." },
      { status: 401 }
    );
  }

  // Revalidate active, email_verified, and role from MongoDB before allowing admin mutation
  const revalidated = await revalidateSessionWithBackend(session);
  if (revalidated.status === "invalid") {
    const res = NextResponse.json(
      { success: false, message: revalidated.message },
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
  if (liveUser.role !== "admin") {
    const res = NextResponse.json(
      { success: false, message: "Administrator privileges are required." },
      { status: 403 }
    );
    await syncSessionCookieIfChanged(res, session, liveUser, authSecret);
    return res;
  }

  const backendBase = resolveBackendBaseUrl();
  const backendSecret = (process.env.BACKEND_API_SECRET || "").trim();
  if (!backendBase || !backendSecret) {
    return NextResponse.json(
      { success: false, message: "Service is not configured." },
      { status: 503 }
    );
  }

  const { id } = await context.params;
  const body = await request.text();

  try {
    const upstream = await fetch(
      `${backendBase}/api/auth/users/${encodeURIComponent(id)}`,
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${backendSecret}`,
          "X-Operator-Id": liveUser.id,
          "X-Operator-Name": liveUser.name,
          "X-Operator-Role": liveUser.role,
        },
        body,
        cache: "no-store",
      }
    );
    const data = await upstream.json().catch(() => ({
      success: false,
      message: "Unable to update user.",
    }));
    const res = NextResponse.json(data, { status: upstream.status });
    await syncSessionCookieIfChanged(res, session, liveUser, authSecret);
    return res;
  } catch (err) {
    console.error("Admin update user error:", err);
    return NextResponse.json(
      { success: false, message: "Unable to reach the school server." },
      { status: 502 }
    );
  }
}
