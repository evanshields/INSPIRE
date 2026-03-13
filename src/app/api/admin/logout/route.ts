import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { adminSessions } from "@/lib/db/schema";
import { eq } from "drizzle-orm";

// POST /api/admin/logout
export async function POST(request: NextRequest) {
  const token = request.cookies.get("admin_session")?.value;
  if (token) {
    await db.delete(adminSessions).where(eq(adminSessions.id, token));
  }

  const response = NextResponse.json({ success: true });
  response.cookies.delete("admin_session");
  return response;
}
