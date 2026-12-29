import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import {
  AUTH_COOKIE_NAME,
  getAuthSecret,
  sanitizeRedirectPath,
  verifySignedSessionToken,
} from "./utils/auth";
import { canAccessPage, getRoleHomeRoute, normalizeRole } from "./utils/rbac";
import {
  clearSessionCookie,
  revalidateSessionWithBackend,
  syncSessionCookieIfChanged,
} from "./utils/session-server";

export async function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  const authSecret = getAuthSecret();
  const sessionToken = request.cookies.get(AUTH_COOKIE_NAME)?.value;
  const session = authSecret
    ? await verifySignedSessionToken(sessionToken, authSecret)
    : null;

  if (!session) {
    if (pathname === "/login") {
      return NextResponse.next();
    }
    const loginUrl = new URL("/login", request.url);
    const safeTarget = sanitizeRedirectPath(pathname + search);
    if (safeTarget && safeTarget !== "/") {
      loginUrl.searchParams.set("from", safeTarget);
    }
    return NextResponse.redirect(loginUrl);
  }

  // Revalidate active, email_verified, and role directly against MongoDB
  const revalidated = await revalidateSessionWithBackend(session);

  if (revalidated.status !== "valid") {
    if (pathname === "/login") {
      const res = NextResponse.next();
      if (revalidated.status === "invalid") {
        clearSessionCookie(res);
      }
      return res;
    }
    const loginUrl = new URL("/login", request.url);
    const safeTarget = sanitizeRedirectPath(pathname + search);
    if (safeTarget && safeTarget !== "/") {
      loginUrl.searchParams.set("from", safeTarget);
    }
    const res = NextResponse.redirect(loginUrl);
    if (revalidated.status === "invalid") {
      clearSessionCookie(res);
    }
    return res;
  }

  const liveUser = revalidated.user;
  const role = normalizeRole(liveUser.role);
  const homeRoute = getRoleHomeRoute(role);

  if (pathname === "/login") {
    const res = NextResponse.redirect(new URL(homeRoute, request.url));
    await syncSessionCookieIfChanged(res, session, liveUser, authSecret);
    return res;
  }

  // Enforce strict role-based page access using authoritative DB role
  if (!canAccessPage(role, pathname)) {
    const res = NextResponse.redirect(new URL(homeRoute, request.url));
    await syncSessionCookieIfChanged(res, session, liveUser, authSecret);
    return res;
  }

  const res = NextResponse.next();
  await syncSessionCookieIfChanged(res, session, liveUser, authSecret);
  return res;
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for:
     * - api/auth (authentication endpoints)
     * - api/proxy (handles its own session + role auth and returns JSON 401/403)
     * - _next/static, _next/image, PWA manifest/service worker, and static files
     */
    "/((?!api/auth|api/proxy|_next/static|_next/image|favicon.ico|manifest.json|sw.js|sitemap.xml|robots.txt|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
