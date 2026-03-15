import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { borrowerSessions } from "@/lib/db/schema";
import { eq, and, gt } from "drizzle-orm";

// GET /api/borrower/auth/session — check if borrower is authenticated
export async function GET(request: NextRequest) {
  try {
    const token = request.cookies.get("borrower_session")?.value;

    if (!token) {
      return NextResponse.json({ authenticated: false });
    }

    const [session] = await db
      .select({ email: borrowerSessions.email, expiresAt: borrowerSessions.expiresAt })
      .from(borrowerSessions)
      .where(
        and(
          eq(borrowerSessions.token, token),
          gt(borrowerSessions.expiresAt, new Date())
        )
      )
      .limit(1);

    if (!session) {
      return NextResponse.json({ authenticated: false });
    }

    return NextResponse.json({
      authenticated: true,
      email: session.email,
    });
  } catch (error) {
    console.error("Session check error:", error);
    return NextResponse.json({ authenticated: false });
  }
}
