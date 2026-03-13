import { NextRequest, NextResponse } from "next/server";
import { adminSessions, adminUsers } from "../../auth/route";
import { preapprovalApplications } from "../../../preapproval/route";

function getAuthUser(request: NextRequest) {
  const token = request.cookies.get("admin_session")?.value;
  if (!token) return null;
  const session = adminSessions.get(token);
  if (!session || session.expiresAt < Date.now()) return null;
  return adminUsers.get(session.userId) || null;
}

// PATCH /api/admin/preapproval/:id — update status, notes, etc.
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = getAuthUser(request);
  if (!user) {
    return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const application = preapprovalApplications.get(id);

  if (!application) {
    return NextResponse.json({ success: false, message: "Application not found" }, { status: 404 });
  }

  const body = await request.json();
  const allowedFields = ["status", "statusReason", "adminNotes", "decision"];

  for (const field of allowedFields) {
    if (body[field] !== undefined) {
      application[field] = body[field];
    }
  }

  application.updatedAt = new Date().toISOString();
  application.lastUpdatedBy = user.email;
  preapprovalApplications.set(id, application);

  return NextResponse.json({ success: true, message: "Application updated" });
}
