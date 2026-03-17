import { NextRequest, NextResponse } from "next/server";
import { getAuthUser } from "@/lib/db/admin-auth";
import { db } from "@/lib/db";
import { fullApplications, vendorReports, checklistItems } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { logActivity } from "@/lib/db/audit";
import { isConfigured, orderOfacScreening, CRSCreditError } from "@/lib/crs-credit";

export async function POST(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!isConfigured()) {
    return NextResponse.json(
      { error: "CRS Credit not configured. Set CRS_CREDIT_* environment variables." },
      { status: 400 }
    );
  }

  try {
    const { dealId, checklistItemId, fullAppId } = await request.json();

    if (!dealId || !checklistItemId || !fullAppId) {
      return NextResponse.json(
        { error: "dealId, checklistItemId, and fullAppId are required" },
        { status: 400 }
      );
    }

    const [app] = await db
      .select()
      .from(fullApplications)
      .where(eq(fullApplications.id, fullAppId));

    if (!app) {
      return NextResponse.json({ error: "Full application not found" }, { status: 404 });
    }

    const guarantor = app.primaryGuarantor as Record<string, string> | null;
    if (!guarantor) {
      return NextResponse.json({ error: "Primary guarantor info required" }, { status: 400 });
    }

    // Update checklist item to "ordered"
    await db
      .update(checklistItems)
      .set({
        status: "ordered",
        vendorName: "CRS Credit (Bridger XG)",
        vendorNotes: "OFAC / Sanctions screening",
        orderedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(checklistItems.id, checklistItemId));

    // Create vendor_reports row
    const [report] = await db
      .insert(vendorReports)
      .values({
        dealId,
        checklistItemId,
        reportType: "ofac",
        vendorName: "CRS Credit (Bridger XG)",
        requestPayload: {
          firstName: guarantor.firstName || guarantor.first_name,
          lastName: guarantor.lastName || guarantor.last_name,
        },
        status: "submitted",
        requestedBy: user.email,
        requestedByName: [user.firstName, user.lastName].filter(Boolean).join(" ") || user.email,
      })
      .returning();

    // Call OFAC screening API
    const result = await orderOfacScreening({
      firstName: (guarantor.firstName || guarantor.first_name || "") as string,
      lastName: (guarantor.lastName || guarantor.last_name || "") as string,
      middleName: (guarantor.middleName || guarantor.middle_name || "") as string,
      dob: (guarantor.dob || guarantor.dateOfBirth || "") as string,
      address: {
        street: (guarantor.address || guarantor.street1 || "") as string,
        city: (guarantor.city || "") as string,
        state: (guarantor.state || "") as string,
        zip: (guarantor.zip || guarantor.zipCode || "") as string,
      },
    });

    const metadata = {
      isClean: result.isClean,
      matchCount: result.matches.length,
    };

    // Update vendor_reports
    await db
      .update(vendorReports)
      .set({
        status: "completed",
        responsePayload: result.rawResponse,
        metadata,
        completedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(vendorReports.id, report.id));

    // Update checklist item to "received"
    const now = new Date();
    await db
      .update(checklistItems)
      .set({
        status: "received",
        receivedAt: now,
        vendorNotes: result.isClean
          ? "OFAC Clear — no matches found"
          : `OFAC FLAGGED — ${result.matches.length} match(es) found. Manual review required.`,
        updatedAt: now,
      })
      .where(eq(checklistItems.id, checklistItemId));

    await logActivity({
      applicationId: dealId,
      activityType: "vendor_report_completed",
      description: result.isClean
        ? "OFAC screening completed — CLEAR, no matches"
        : `OFAC screening completed — ${result.matches.length} MATCH(ES) FOUND`,
      newValue: { reportId: report.id, metadata },
      performedBy: user.email,
      performedByName: [user.firstName, user.lastName].filter(Boolean).join(" ") || user.email,
    });

    return NextResponse.json({
      success: true,
      reportId: report.id,
      isClean: result.isClean,
      matchCount: result.matches.length,
    });
  } catch (error) {
    const message = error instanceof CRSCreditError
      ? `CRS Credit error: ${error.message}`
      : error instanceof Error
        ? error.message
        : "Unknown error";
    console.error("OFAC screening failed:", message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
