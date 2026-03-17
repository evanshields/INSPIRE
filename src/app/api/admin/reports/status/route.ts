import { NextRequest, NextResponse } from "next/server";
import { getAuthUser } from "@/lib/db/admin-auth";
import { db } from "@/lib/db";
import { vendorReports } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { isConfigured } from "@/lib/crs-credit";

export async function GET(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const dealId = request.nextUrl.searchParams.get("dealId");
  if (!dealId) {
    return NextResponse.json({ error: "dealId is required" }, { status: 400 });
  }

  const reports = await db
    .select({
      id: vendorReports.id,
      checklistItemId: vendorReports.checklistItemId,
      reportType: vendorReports.reportType,
      vendorName: vendorReports.vendorName,
      status: vendorReports.status,
      metadata: vendorReports.metadata,
      errorMessage: vendorReports.errorMessage,
      createdAt: vendorReports.createdAt,
      completedAt: vendorReports.completedAt,
    })
    .from(vendorReports)
    .where(eq(vendorReports.dealId, dealId));

  return NextResponse.json({
    success: true,
    crsConfigured: isConfigured(),
    reports,
  });
}
