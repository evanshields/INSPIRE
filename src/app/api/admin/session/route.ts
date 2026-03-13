import { NextRequest, NextResponse } from "next/server";
import { adminUsers, adminSessions } from "../auth/route";

// GET /api/admin/session — check current session
export async function GET(request: NextRequest) {
  const token = request.cookies.get("admin_session")?.value;

  if (!token) {
    return NextResponse.json({ authenticated: false });
  }

  const session = adminSessions.get(token);
  if (!session || session.expiresAt < Date.now()) {
    if (session) adminSessions.delete(token);
    return NextResponse.json({ authenticated: false });
  }

  const user = adminUsers.get(session.userId);
  if (!user || user.isActive !== "true") {
    return NextResponse.json({ authenticated: false });
  }

  return NextResponse.json({
    authenticated: true,
    user: {
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      role: user.role,
    },
  });
}
