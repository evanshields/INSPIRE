import { NextRequest, NextResponse } from "next/server";
import { getAuthUser } from "@/lib/db/admin-auth";
import { db } from "@/lib/db";
import { fullApplications } from "@/lib/db/schema";
import { desc } from "drizzle-orm";
import { logActivity } from "@/lib/db/audit";

// GET /api/admin/full-applications
export async function GET(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user) {
    return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
  }

  const rows = await db
    .select()
    .from(fullApplications)
    .orderBy(desc(fullApplications.createdAt));

  // Mask SSN fields for list view
  const applications = rows.map((app) => {
    const masked = { ...app };
    const guarantor = masked.primaryGuarantor as any;
    if (guarantor?.ssn) {
      masked.primaryGuarantor = {
        ...guarantor,
        ssn: "***-**-" + guarantor.ssn.slice(-4),
      };
    }
    return masked;
  });

  return NextResponse.json({ success: true, applications });
}

// POST /api/admin/full-applications — manual creation
export async function POST(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();

  if (!body.loanType) {
    return NextResponse.json({ error: "loanType is required" }, { status: 400 });
  }

  const id = `USDV-FA-${Date.now().toString(36).toUpperCase()}${Math.random().toString(36).slice(2, 6).toUpperCase()}`;

  const [inserted] = await db
    .insert(fullApplications)
    .values({
      id,
      loanType: body.loanType,
      status: "draft",
      primaryGuarantor: body.primaryGuarantor || null,
      entityInfo: body.entityInfo || null,
    })
    .returning({ id: fullApplications.id });

  await logActivity({
    applicationId: inserted.id,
    activityType: "application_created_manual",
    description: `Full application created manually by ${user.email}`,
    newValue: { loanType: body.loanType, guarantor: body.primaryGuarantor?.fullName },
    performedBy: user.email,
    performedByName: [user.firstName, user.lastName].filter(Boolean).join(" ") || user.email,
  });

  return NextResponse.json({ success: true, id: inserted.id });
}
