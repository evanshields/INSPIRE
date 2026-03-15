import { NextRequest, NextResponse } from "next/server";
import { getAuthUser } from "@/lib/db/admin-auth";
import { db } from "@/lib/db";
import { quickApplications } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { logActivity, diffFields, describeChanges } from "@/lib/db/audit";

const EDITABLE_FIELDS = [
  "fullName", "email", "phone", "loanType", "propertyState",
  "propertyValue", "financingNeeded", "experienceLevel", "closingTimeline",
  "entityName", "propertyAddress", "propertyAddress2", "propertyCity", "propertyZip",
  "rehabBudget", "monthlyRent", "creditScoreRange",
  "status", "score", "decision", "adminNotes",
  "linkedPrequalId", "linkedFullAppId",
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
    .from(quickApplications)
    .where(eq(quickApplications.id, id));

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
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const body = await request.json();

  // Fetch current record for diff
  const [current] = await db
    .select()
    .from(quickApplications)
    .where(eq(quickApplications.id, id));

  if (!current) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  // Build update object from allowed fields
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
      activityType: "field_edited",
      description: describeChanges(diff.changedFields),
      previousValue: diff.previousValue,
      newValue: diff.newValue,
      performedBy: user.email,
      performedByName: [user.firstName, user.lastName].filter(Boolean).join(" ") || user.email,
    });
  }

  await db
    .update(quickApplications)
    .set(updateData)
    .where(eq(quickApplications.id, id));

  return NextResponse.json({ success: true });
}
