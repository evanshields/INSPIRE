import { NextRequest, NextResponse } from "next/server";
import { getAuthUser } from "@/lib/db/admin-auth";
import { db } from "@/lib/db";
import { fullApplications, vendorReports, documents, checklistItems } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { decrypt } from "@/lib/encryption";
import { logActivity } from "@/lib/db/audit";
import { isConfigured, orderCreditReport, CRSCreditError } from "@/lib/crs-credit";
import { uploadFileToDrive, getTargetFolderId } from "@/lib/google-drive";
import { generateFilename } from "@/lib/documents";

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

    // Load full application to get guarantor data
    const [app] = await db
      .select()
      .from(fullApplications)
      .where(eq(fullApplications.id, fullAppId));

    if (!app) {
      return NextResponse.json({ error: "Full application not found" }, { status: 404 });
    }

    const guarantor = app.primaryGuarantor as Record<string, string> | null;
    if (!guarantor?.ssn) {
      return NextResponse.json(
        { error: "Primary guarantor SSN is required for credit report" },
        { status: 400 }
      );
    }

    // Decrypt SSN
    let ssn: string;
    try {
      ssn = decrypt(guarantor.ssn);
    } catch {
      return NextResponse.json(
        { error: "Failed to decrypt SSN. Ensure it was encrypted properly." },
        { status: 400 }
      );
    }

    // Build address from guarantor or property data
    const address = {
      street1: guarantor.address || guarantor.street1 || "",
      city: guarantor.city || "",
      state: guarantor.state || "",
      zip: guarantor.zip || guarantor.zipCode || "",
    };

    // Update checklist item to "ordered" immediately
    await db
      .update(checklistItems)
      .set({
        status: "ordered",
        vendorName: "CRS Credit",
        vendorNotes: "Tri-merge credit report (Equifax + Experian + TransUnion)",
        orderedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(checklistItems.id, checklistItemId));

    // Create vendor_reports row (pending)
    const [report] = await db
      .insert(vendorReports)
      .values({
        dealId,
        checklistItemId,
        reportType: "credit",
        vendorName: "CRS Credit",
        requestPayload: {
          firstName: guarantor.firstName || guarantor.first_name,
          lastName: guarantor.lastName || guarantor.last_name,
          city: address.city,
          state: address.state,
          // SSN intentionally excluded from stored payload
        },
        status: "submitted",
        requestedBy: user.email,
        requestedByName: [user.firstName, user.lastName].filter(Boolean).join(" ") || user.email,
      })
      .returning();

    // Call CRS Credit API
    const result = await orderCreditReport({
      firstName: (guarantor.firstName || guarantor.first_name || "") as string,
      lastName: (guarantor.lastName || guarantor.last_name || "") as string,
      middleName: (guarantor.middleName || guarantor.middle_name || "") as string,
      ssn: ssn.replace(/\D/g, ""),
      dob: (guarantor.dob || guarantor.dateOfBirth || "") as string,
      street1: address.street1,
      city: address.city,
      state: address.state,
      zip: address.zip,
    });

    // Upload PDF to Google Drive if available
    let pdfDocId: string | null = null;
    if (result.pdfBuffer) {
      try {
        const folderId = await getTargetFolderId(dealId, "third_party_other");
        const filename = generateFilename("credit_report_trimerge", dealId, "credit-report.pdf");

        const { fileId, webViewLink } = await uploadFileToDrive({
          folderId,
          fileName: filename,
          mimeType: "application/pdf",
          fileBuffer: result.pdfBuffer,
        });

        const [doc] = await db
          .insert(documents)
          .values({
            dealId,
            dealType: "full",
            filename,
            originalFilename: "Tri-Merge Credit Report.pdf",
            fileUrl: webViewLink,
            driveFileId: fileId,
            fileSize: result.pdfBuffer.length,
            mimeType: "application/pdf",
            uploadedBy: user.email,
            uploadedByName: [user.firstName, user.lastName].filter(Boolean).join(" ") || user.email,
            uploadMethod: "vendor_api",
            category: "third_party_other",
            documentType: "credit_report_trimerge",
            status: "received",
          })
          .returning();

        pdfDocId = doc.id;
      } catch (err) {
        console.error("Failed to upload credit report PDF to Drive:", err);
      }
    }

    // Update vendor_reports with results
    await db
      .update(vendorReports)
      .set({
        status: "completed",
        responsePayload: result.reportJson,
        vendorRequestId: result.requestId,
        pdfDocumentId: pdfDocId,
        metadata: { scores: result.scores },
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
        documentId: pdfDocId,
        expiresAt: new Date(now.getTime() + 120 * 24 * 60 * 60 * 1000), // 120 day currency
        updatedAt: now,
      })
      .where(eq(checklistItems.id, checklistItemId));

    // Log activity
    await logActivity({
      applicationId: dealId,
      activityType: "vendor_report_completed",
      description: `Credit Report (Tri-Merge) received from CRS Credit. Scores: EQF=${result.scores.equifax || "N/A"}, EXP=${result.scores.experian || "N/A"}, TU=${result.scores.transunion || "N/A"}`,
      newValue: { reportId: report.id, scores: result.scores },
      performedBy: user.email,
      performedByName: [user.firstName, user.lastName].filter(Boolean).join(" ") || user.email,
    });

    return NextResponse.json({
      success: true,
      reportId: report.id,
      scores: result.scores,
      pdfDocumentId: pdfDocId,
    });
  } catch (error) {
    const message = error instanceof CRSCreditError
      ? `CRS Credit error: ${error.message}`
      : error instanceof Error
        ? error.message
        : "Unknown error";
    console.error("Credit report order failed:", message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
