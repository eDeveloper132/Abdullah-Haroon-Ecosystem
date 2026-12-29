import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { verifySignedSessionToken, AUTH_COOKIE_NAME } from "../../../../utils/auth";

export async function GET() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(AUTH_COOKIE_NAME)?.value;
    const session = await verifySignedSessionToken(token);

    if (!session) {
      return NextResponse.json({ authenticated: false, user: null });
    }

    return NextResponse.json({
      authenticated: true,
      user: {
        id: session.sub,
        name: session.name,
        role: session.role || "staff",
      },
    });
  } catch (error) {
    console.error("Auth check error:", error);
    return NextResponse.json({ authenticated: false, user: null });
  }
}
