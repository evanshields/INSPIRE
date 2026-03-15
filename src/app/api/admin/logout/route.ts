import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { adminSessions } from "@/lib/db/schema";
import { eq } from "drizzle-orm";

const COOKIE_DOMAIN =
  process.env.NODE_ENV === "production" ? ".usdvcapital.com" : undefined;

// POST /api/admin/logout
export async function POST(request: NextRequest) {
  const token = request.cookies.get("admin_session")?.value;
  if (token) {
    await db.delete(adminSessions).where(eq(adminSessions.id, token));
  }

  const response = NextResponse.json({ success: true });
  response.cookies.set("admin_session", "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 0,
    path: "/",
    ...(COOKIE_DOMAIN ? { domain: COOKIE_DOMAIN } : {}),
  });
  return response;
}
