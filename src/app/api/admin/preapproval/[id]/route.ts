import { NextRequest, NextResponse } from "next/server";
import { getAuthUser } from "@/lib/db/admin-auth";
import { db } from "@/lib/db";
import { preapprovalApplications } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { logActivity, diffFields, describeChanges } from "@/lib/db/audit";

const EDITABLE_FIELDS = [
  "firstName", "lastName", "email", "phone",
  "loanDetails", "propertyInfo", "entityInfo", "assets", "guarantors",
  "additionalComments", "termsAccepted",
  "status", "statusReason", "decision", "decisionReason",
  "adminNotes", "assignedTo", "score",
];

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getAuthUser(request);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const [app] = await db
    .select()
    .from(preapprovalApplications)
    .where(eq(preapprovalApplications.id, id));

  if (!app) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  return NextResponse.json({ success: true, application: app });
}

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

  // Fetch current for diff
  const [current] = await db
    .select()
    .from(preapprovalApplications)
    .where(eq(preapprovalApplications.id, id));

  if (!current) {
    return NextResponse.json({ success: false, message: "Not found" }, { status: 404 });
  }

  const updateData: Record<string, any> = { updatedAt: new Date() };
  for (const field of EDITABLE_FIELDS) {
    if (body[field] !== undefined) {
      updateData[field] = body[field];
    }
  }

  // Compute diff and log
  const diff = diffFields(current as any, body, EDITABLE_FIELDS);
  if (diff.changed) {
    await logActivity({
      applicationId: id,
      activityType: diff.changedFields.includes("status") ? "status_changed" : "field_edited",
      description: describeChanges(diff.changedFields),
      previousValue: diff.previousValue,
      newValue: diff.newValue,
      performedBy: user.email,
      performedByName: [user.firstName, user.lastName].filter(Boolean).join(" ") || user.email,
    });
  }

  await db
    .update(preapprovalApplications)
    .set(updateData)
    .where(eq(preapprovalApplications.id, id));

  return NextResponse.json({ success: true, message: "Application updated" });
}
