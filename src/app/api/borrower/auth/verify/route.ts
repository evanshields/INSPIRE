import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { borrowerSessions } from "@/lib/db/schema";
import { eq, and, gt } from "drizzle-orm";
import crypto from "crypto";

// GET /api/borrower/auth/verify?token=xxx — verify magic link and set session cookie
export async function GET(request: NextRequest) {
  try {
    const token = request.nextUrl.searchParams.get("token");

    if (!token) {
      return redirectWithError("Missing token");
    }

    // Find valid, unused token that hasn't expired
    const [session] = await db
      .select()
      .from(borrowerSessions)
      .where(
        and(
          eq(borrowerSessions.token, token),
          eq(borrowerSessions.isUsed, false),
          gt(borrowerSessions.expiresAt, new Date())
        )
      )
      .limit(1);

    if (!session) {
      return redirectWithError("This link has expired or already been used. Please request a new one.");
    }

    // Mark token as used
    await db
      .update(borrowerSessions)
      .set({ isUsed: true })
      .where(eq(borrowerSessions.id, session.id));

    // Create a session token (lasts 7 days)
    const sessionToken = crypto.randomBytes(32).toString("hex");
    const sessionExpires = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    await db.insert(borrowerSessions).values({
      email: session.email,
      token: sessionToken,
      isUsed: true, // session tokens are "used" by design
      expiresAt: sessionExpires,
    });

    // Set cookie and redirect to my-applications
    const base = process.env.NODE_ENV === "production"
      ? "https://borrow.usdvcapital.com"
      : "http://localhost:3001";
    const response = NextResponse.redirect(
      new URL("/my-applications", base)
    );

    const cookieOptions: any = {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax" as const,
      path: "/",
      maxAge: 7 * 24 * 60 * 60, // 7 days
    };

    if (process.env.NODE_ENV === "production") {
      cookieOptions.domain = ".usdvcapital.com";
    }

    response.cookies.set("borrower_session", sessionToken, cookieOptions);

    return response;
  } catch (error) {
    console.error("Verify magic link error:", error);
    return redirectWithError("Something went wrong. Please try again.");
  }
}

function redirectWithError(message: string) {
  const base = process.env.NODE_ENV === "production"
    ? "https://borrow.usdvcapital.com"
    : "http://localhost:3001";
  const url = new URL("/my-applications", base);
  url.searchParams.set("error", message);
  return NextResponse.redirect(url);
}
