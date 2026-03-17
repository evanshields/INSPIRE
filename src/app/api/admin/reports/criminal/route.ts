import { NextRequest, NextResponse } from "next/server";
import { getAuthUser } from "@/lib/db/admin-auth";
import { db } from "@/lib/db";
import { fullApplications, vendorReports, checklistItems } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { decrypt } from "@/lib/encryption";
import { logActivity } from "@/lib/db/audit";
import {
  isConfigured,
  orderCriminalCheck,
  getCriminalCheckResult,
  CRSCreditError,
} from "@/lib/crs-credit";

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

    let ssn: string | undefined;
    if (guarantor.ssn) {
      try {
        ssn = decrypt(guarantor.ssn);
      } catch {
        // SSN decrypt failed — proceed without it
      }
    }

    // Update checklist item to "ordered"
    await db
      .update(checklistItems)
      .set({
        status: "ordered",
        vendorName: "CRS Credit (CIC)",
        vendorNotes: "Criminal background check",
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
        reportType: "criminal",
        vendorName: "CRS Credit (CIC)",
        requestPayload: {
          firstName: guarantor.firstName || guarantor.first_name,
          lastName: guarantor.lastName || guarantor.last_name,
          city: guarantor.city,
          state: guarantor.state,
        },
        status: "processing",
        requestedBy: user.email,
        requestedByName: [user.firstName, user.lastName].filter(Boolean).join(" ") || user.email,
      })
      .returning();

    // Submit criminal check
    const result = await orderCriminalCheck({
      firstName: (guarantor.firstName || guarantor.first_name || "") as string,
      lastName: (guarantor.lastName || guarantor.last_name || "") as string,
      middleName: (guarantor.middleName || guarantor.middle_name || "") as string,
      ssn: ssn?.replace(/\D/g, ""),
      dob: (guarantor.dob || guarantor.dateOfBirth || "") as string,
      street: (guarantor.address || guarantor.street1 || "") as string,
      city: (guarantor.city || "") as string,
      state: (guarantor.state || "") as string,
      zip: (guarantor.zip || guarantor.zipCode || "") as string,
    });

    // Update vendor_reports with request ID for polling
    await db
      .update(vendorReports)
      .set({
        vendorRequestId: result.requestId,
        updatedAt: new Date(),
      })
      .where(eq(vendorReports.id, report.id));

    await logActivity({
      applicationId: dealId,
      activityType: "vendor_report_ordered",
      description: "Criminal background check submitted to CRS Credit (CIC)",
      newValue: { reportId: report.id },
      performedBy: user.email,
      performedByName: [user.firstName, user.lastName].filter(Boolean).join(" ") || user.email,
    });

    return NextResponse.json({
      success: true,
      reportId: report.id,
      status: "processing",
    });
  } catch (error) {
    const message = error instanceof CRSCreditError
      ? `CRS Credit error: ${error.message}`
      : error instanceof Error
        ? error.message
        : "Unknown error";
    console.error("Criminal check order failed:", message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function GET(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const reportId = request.nextUrl.searchParams.get("reportId");
  if (!reportId) {
    return NextResponse.json({ error: "reportId is required" }, { status: 400 });
  }

  try {
    const [report] = await db
      .select()
      .from(vendorReports)
      .where(eq(vendorReports.id, reportId));

    if (!report) {
      return NextResponse.json({ error: "Report not found" }, { status: 404 });
    }

    if (report.status === "completed" || report.status === "failed") {
      return NextResponse.json({
        success: true,
        status: report.status,
        metadata: report.metadata,
        completedAt: report.completedAt,
      });
    }

    if (!report.vendorRequestId) {
      return NextResponse.json({
        success: true,
        status: report.status,
      });
    }

    // Poll CRS for results
    const result = await getCriminalCheckResult(report.vendorRequestId);

    if (result.status === "completed") {
      const metadata = {
        hasRecords: !!(result.data as Record<string, unknown>)?.cicCriminal,
        candidateCount: ((result.data as Record<string, unknown>)?.cicCriminal as Record<string, unknown>)?.candidates
          ? (((result.data as Record<string, unknown>)?.cicCriminal as Record<string, unknown>)?.candidates as unknown[])?.length || 0
          : 0,
      };

      await db
        .update(vendorReports)
        .set({
          status: "completed",
          responsePayload: result.data as Record<string, unknown>,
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
          expiresAt: new Date(now.getTime() + 120 * 24 * 60 * 60 * 1000),
          vendorNotes: metadata.hasRecords
            ? `Criminal records found (${metadata.candidateCount} candidates)`
            : "No criminal records found",
          updatedAt: now,
        })
        .where(eq(checklistItems.id, report.checklistItemId));

      await logActivity({
        applicationId: report.dealId,
        activityType: "vendor_report_completed",
        description: `Background check completed. ${metadata.hasRecords ? `${metadata.candidateCount} records found` : "Clear — no records found"}`,
        newValue: { reportId: report.id, metadata },
        performedBy: user.email,
        performedByName: [user.firstName, user.lastName].filter(Boolean).join(" ") || user.email,
      });

      return NextResponse.json({
        success: true,
        status: "completed",
        metadata,
      });
    }

    if (result.status === "error") {
      await db
        .update(vendorReports)
        .set({
          status: "failed",
          errorMessage: result.errorMessage,
          updatedAt: new Date(),
        })
        .where(eq(vendorReports.id, report.id));
    }

    return NextResponse.json({
      success: true,
      status: result.status,
      errorMessage: result.errorMessage,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    console.error("Criminal check poll failed:", message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
