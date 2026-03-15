import { NextRequest, NextResponse } from "next/server";
import { getAuthUser } from "@/lib/db/admin-auth";
import { db } from "@/lib/db";
import { quickApplications } from "@/lib/db/schema";
import { desc } from "drizzle-orm";
import { logActivity } from "@/lib/db/audit";

// GET /api/admin/quick-applications
export async function GET(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user) {
    return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
  }

  const applications = await db
    .select()
    .from(quickApplications)
    .orderBy(desc(quickApplications.createdAt));

  return NextResponse.json({ success: true, applications });
}

// POST /api/admin/quick-applications — manual creation
export async function POST(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();

  const required = ["fullName", "email", "phone", "loanType", "propertyState", "propertyValue", "financingNeeded", "experienceLevel", "closingTimeline"];
  for (const field of required) {
    if (!body[field]) {
      return NextResponse.json({ error: `${field} is required` }, { status: 400 });
    }
  }

  const id = `QA-${Date.now().toString(36).toUpperCase()}${Math.random().toString(36).slice(2, 6).toUpperCase()}`;

  const [inserted] = await db
    .insert(quickApplications)
    .values({
      id,
      fullName: body.fullName,
      email: body.email,
      phone: body.phone,
      loanType: body.loanType,
      propertyState: body.propertyState,
      propertyValue: body.propertyValue,
      financingNeeded: body.financingNeeded,
      experienceLevel: body.experienceLevel,
      closingTimeline: body.closingTimeline,
      entityName: body.entityName || null,
      propertyAddress: body.propertyAddress || null,
      propertyCity: body.propertyCity || null,
      propertyZip: body.propertyZip || null,
      creditScoreRange: body.creditScoreRange || null,
      rehabBudget: body.rehabBudget || null,
      monthlyRent: body.monthlyRent || null,
      status: "submitted",
    })
    .returning({ id: quickApplications.id });

  await logActivity({
    applicationId: inserted.id,
    activityType: "application_created_manual",
    description: `Quick application created manually by ${user.email}`,
    newValue: { fullName: body.fullName, email: body.email, loanType: body.loanType },
    performedBy: user.email,
    performedByName: [user.firstName, user.lastName].filter(Boolean).join(" ") || user.email,
  });

  return NextResponse.json({ success: true, id: inserted.id });
}
