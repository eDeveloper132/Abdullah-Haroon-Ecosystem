import { NextResponse } from "next/server";
import { computeAuthToken, getSecretCode, AUTH_COOKIE_NAME } from "../../../../utils/auth";

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    const { code } = body;

    if (!code || typeof code !== "string" || !code.trim()) {
      return NextResponse.json(
        { success: false, message: "Please provide the secret code to proceed." },
        { status: 400 }
      );
    }

    const systemSecret = getSecretCode();

    if (code.trim() !== systemSecret.trim()) {
      return NextResponse.json(
        { success: false, message: "Invalid Secret Code. Access denied." },
        { status: 401 }
      );
    }

    // Generate secure session token
    const token = await computeAuthToken(systemSecret);

    const response = NextResponse.json({
      success: true,
      message: "Access granted. Welcome to Abdullah Haroon School Ecosystem.",
    });

    // Set secure HTTP-only cookie
    response.cookies.set(AUTH_COOKIE_NAME, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7, // 7 days session
    });

    return response;
  } catch (error) {
    console.error("Auth login error:", error);
    return NextResponse.json(
      { success: false, message: "Internal server error during authentication." },
      { status: 500 }
    );
  }
}
