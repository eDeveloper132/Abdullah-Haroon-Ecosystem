import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { AUTH_COOKIE_NAME, computeAuthToken, getSecretCode } from "./utils/auth";

export async function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  // Compute expected session token dynamically
  const expectedToken = await computeAuthToken(getSecretCode());
  const sessionToken = request.cookies.get(AUTH_COOKIE_NAME)?.value;
  const isAuthenticated = Boolean(sessionToken && sessionToken === expectedToken);

  // If already logged in and visiting the login page, redirect to home
  if (pathname === "/login") {
    if (isAuthenticated) {
      return NextResponse.redirect(new URL("/", request.url));
    }
    return NextResponse.next();
  }

  // If not logged in and visiting any protected page, redirect to /login
  if (!isAuthenticated) {
    const loginUrl = new URL("/login", request.url);
    const returnTarget = pathname + search;
    if (returnTarget && returnTarget !== "/") {
      loginUrl.searchParams.set("from", returnTarget);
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
     * - _next/static (static chunks and styles)
     * - _next/image (image optimization files)
     * - favicon.ico, sitemap.xml, robots.txt
     * - static asset files ending in .svg, .png, .jpg, .jpeg, .gif, .webp, .ico
     */
    "/((?!api/auth|_next/static|_next/image|favicon.ico|sitemap.xml|robots.txt|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
