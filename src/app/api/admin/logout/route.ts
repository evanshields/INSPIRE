import { NextRequest, NextResponse } from "next/server";
import { adminSessions } from "../auth/route";

// POST /api/admin/logout
export async function POST(request: NextRequest) {
  const token = request.cookies.get("admin_session")?.value;
  if (token) {
    adminSessions.delete(token);
  }

  const response = NextResponse.json({ success: true });
  response.cookies.delete("admin_session");
  return response;
}
