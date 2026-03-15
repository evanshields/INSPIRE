import { NextRequest, NextResponse } from "next/server";
import { getAuthUser } from "@/lib/db/admin-auth";
import { db } from "@/lib/db";
import { preapprovalApplications } from "@/lib/db/schema";
import { logActivity } from "@/lib/db/audit";

// POST /api/admin/preapproval — manual creation
export async function POST(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();

  if (!body.firstName || !body.lastName || !body.email || !body.phone) {
    return NextResponse.json({ error: "firstName, lastName, email, and phone are required" }, { status: 400 });
  }

  const id = `USDV-${Date.now().toString(36).toUpperCase()}${Math.random().toString(36).slice(2, 6).toUpperCase()}`;

  const [inserted] = await db
    .insert(preapprovalApplications)
    .values({
      id,
      firstName: body.firstName,
      lastName: body.lastName,
      email: body.email,
      phone: body.phone,
      loanDetails: body.loanDetails || null,
      propertyInfo: body.propertyInfo || null,
      entityInfo: body.entityInfo || null,
      assets: body.assets || null,
      guarantors: body.guarantors || null,
      additionalComments: body.additionalComments || null,
      status: "submitted",
      currentStep: 6,
    })
    .returning({ id: preapprovalApplications.id });

  await logActivity({
    applicationId: inserted.id,
    activityType: "application_created_manual",
    description: `Pre-qualification created manually by ${user.email}`,
    newValue: { firstName: body.firstName, lastName: body.lastName, email: body.email },
    performedBy: user.email,
    performedByName: [user.firstName, user.lastName].filter(Boolean).join(" ") || user.email,
  });

  return NextResponse.json({ success: true, id: inserted.id });
}
