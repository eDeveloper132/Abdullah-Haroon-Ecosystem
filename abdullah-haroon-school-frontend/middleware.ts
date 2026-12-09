import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import {
  AUTH_COOKIE_NAME,
  getSecretCode,
  sanitizeRedirectPath,
  verifySignedSessionToken,
} from "./utils/auth";

export async function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  const secretCode = getSecretCode();
  const sessionToken = request.cookies.get(AUTH_COOKIE_NAME)?.value;
  const session = secretCode
    ? await verifySignedSessionToken(sessionToken, secretCode)
    : null;
  const isAuthenticated = session !== null;

  if (pathname === "/login") {
    if (isAuthenticated) {
      return NextResponse.redirect(new URL("/", request.url));
    }
    return NextResponse.next();
  }

  if (!isAuthenticated) {
    const loginUrl = new URL("/login", request.url);
    const safeTarget = sanitizeRedirectPath(pathname + search);
    if (safeTarget && safeTarget !== "/") {
      loginUrl.searchParams.set("from", safeTarget);
    }
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for:
     * - api/auth (authentication endpoints)
     * - api/proxy (handles its own session auth and returns JSON 401)
     * - _next/static, _next/image, PWA manifest/service worker, and static files
     */
    "/((?!api/auth|api/proxy|_next/static|_next/image|favicon.ico|manifest.json|sw.js|sitemap.xml|robots.txt|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
