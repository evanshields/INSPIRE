import { NextRequest, NextResponse } from "next/server";
import { getAuthUser } from "@/lib/db/admin-auth";
import { db } from "@/lib/db";
import { fullApplications } from "@/lib/db/schema";
import { desc } from "drizzle-orm";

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
