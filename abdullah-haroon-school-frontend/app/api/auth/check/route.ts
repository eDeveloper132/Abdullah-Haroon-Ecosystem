import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import {
  verifySignedSessionToken,
  AUTH_COOKIE_NAME,
  getAuthSecret,
} from "../../../../utils/auth";
import {
  clearSessionCookie,
  revalidateSessionWithBackend,
  syncSessionCookieIfChanged,
} from "../../../../utils/session-server";

export async function GET() {
  try {
    const authSecret = getAuthSecret();
    const cookieStore = await cookies();
    const token = cookieStore.get(AUTH_COOKIE_NAME)?.value;
    const session = await verifySignedSessionToken(token, authSecret);

    if (!session) {
      return NextResponse.json({ authenticated: false, user: null });
    }

    const revalidated = await revalidateSessionWithBackend(session);
    if (revalidated.status !== "valid") {
      const res = NextResponse.json({ authenticated: false, user: null });
      if (revalidated.status === "invalid") {
        clearSessionCookie(res);
      }
      return res;
    }

    const liveUser = revalidated.user;
    const res = NextResponse.json({
      authenticated: true,
      user: {
        id: liveUser.id,
        name: liveUser.name,
        email: liveUser.email,
        role: liveUser.role,
        gr_number: liveUser.gr_number,
      },
    });
    await syncSessionCookieIfChanged(res, session, liveUser, authSecret);
    return res;
  } catch (error) {
    console.error("Auth check error:", error);
    return NextResponse.json({ authenticated: false, user: null });
  }
}
