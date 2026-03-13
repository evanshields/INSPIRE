import { NextRequest, NextResponse } from "next/server";
import { adminSessions, adminUsers } from "../auth/route";
import { quickApplications } from "../../quick-apply/route";

function getAuthUser(request: NextRequest) {
  const token = request.cookies.get("admin_session")?.value;
  if (!token) return null;
  const session = adminSessions.get(token);
  if (!session || session.expiresAt < Date.now()) return null;
  return adminUsers.get(session.userId) || null;
}

// GET /api/admin/quick-applications
export async function GET(request: NextRequest) {
  const user = getAuthUser(request);
  if (!user) {
    return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
  }

  const applications = Array.from(quickApplications.values())
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  return NextResponse.json({ success: true, applications });
}
