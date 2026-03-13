import { NextRequest, NextResponse } from "next/server";
import { getAuthUser } from "@/lib/db/admin-auth";
import { db } from "@/lib/db";
import { preapprovalApplications } from "@/lib/db/schema";
import { eq } from "drizzle-orm";

// PATCH /api/admin/preapproval/:id — update status, notes, etc.
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getAuthUser(request);
  if (!user) {
    return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const body = await request.json();

  const updateData: Record<string, any> = { updatedAt: new Date() };
  const allowedFields = ["status", "statusReason", "adminNotes", "decision"];
  for (const field of allowedFields) {
    if (body[field] !== undefined) {
      updateData[field] = body[field];
    }
  }

  const [updated] = await db
    .update(preapprovalApplications)
    .set(updateData)
    .where(eq(preapprovalApplications.id, id))
    .returning({ id: preapprovalApplications.id });

  if (!updated) {
    return NextResponse.json({ success: false, message: "Application not found" }, { status: 404 });
  }

  return NextResponse.json({ success: true, message: "Application updated" });
}
