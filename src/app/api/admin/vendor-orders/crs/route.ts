import { NextRequest, NextResponse } from "next/server";
import { getAuthUser } from "@/lib/db/admin-auth";
import { db } from "@/lib/db";
import {
  deals,
  fullApplications,
  preapprovalApplications,
  checklistItems,
  vendorReports,
  documents,
} from "@/lib/db/schema";
import { eq, or } from "drizzle-orm";
import { decrypt } from "@/lib/encryption";
import { logActivity } from "@/lib/db/audit";
import { ensureDealFolder, uploadFileToDrive } from "@/lib/google-drive";
import {
  pullEquifaxCredit,
  pullExperianCredit,
  pullTransUnionCredit,
  pullTriMergeCredit,
  pullCriminalReport,
  pullEvictionReport,
  pullOFACSearch,
  pullGlobalWatchlistSearch,
  pullLienJudgmentSearch,
  pullBankruptcySearch,
  pullPitchPointBLJ,
  pullPitchPointForeclosure,
  pullPitchPointProperty,
  pullMotorVehicleSearch,
  getCreditReportPDF,
  type CRSBorrowerInfo,
  type CRSPropertyAddress,
} from "@/lib/crs-credit";
import { extractReportData, buildCreditScores, type CreditScoreExtract } from "@/lib/crs-extractors";
import { generateBackgroundReport, isBackgroundProduct, type BackgroundProductType } from "@/lib/pdf/generate";

// Map checklist item keys to CRS product types
const PRODUCT_MAP: Record<string, string> = {
  credit_report: "tri_merge_credit",
  background_check: "criminal_and_eviction",
  ofac_screening: "ofac",
  global_watchlist: "global_watchlist",
  bankruptcy_search: "bankruptcy",
  lien_judgment: "lien_judgment",
  pitchpoint_blj: "pitchpoint_blj",
  foreclosure_search: "pitchpoint_foreclosure",
  property_report: "pitchpoint_property",
  motor_vehicle: "motor_vehicle",
};

// Additional standalone products that can be ordered
const STANDALONE_PRODUCTS = [
  "tri_merge_credit",
  "equifax_credit",
  "experian_credit",
  "transunion_credit",
  "criminal",
  "eviction",
  "ofac",
  "global_watchlist",
  "lien_judgment",
  "bankruptcy",
  "pitchpoint_blj",
  "pitchpoint_foreclosure",
  "pitchpoint_property",
  "motor_vehicle",
] as const;

type Product = (typeof STANDALONE_PRODUCTS)[number] | "criminal_and_eviction";

export async function POST(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { dealId, checklistItemId, product: explicitProduct, propertyAddress } = body as {
      dealId: string;
      checklistItemId?: string;
      product?: Product;
      propertyAddress?: CRSPropertyAddress;
    };

    if (!dealId) {
      return NextResponse.json({ error: "dealId is required" }, { status: 400 });
    }

    // Resolve borrower info — try deal first, then fall back to direct application lookup
    let borrower: CRSBorrowerInfo | null = null;

    // Try deal lookup (dealId may be DEAL-xxx or an application ID)
    let [deal] = await db.select().from(deals).where(eq(deals.id, dealId));
    if (!deal) {
      [deal] = await db
        .select()
        .from(deals)
        .where(
          or(
            eq(deals.quickAppId, dealId),
            eq(deals.prequalId, dealId),
            eq(deals.fullAppId, dealId)
          )
        );
    }

    if (deal) {
      borrower = await resolveBorrowerFromDeal(deal);
    }

    // If no deal or deal didn't yield borrower info, try direct application lookup
    if (!borrower) {
      borrower = await resolveBorrowerFromAppId(dealId);
    }

    if (!borrower) {
      return NextResponse.json(
        { error: "Could not resolve borrower info. Ensure the application has a primary guarantor with name, SSN, DOB, and address." },
        { status: 400 }
      );
    }

    // Determine which product to order
    let product = explicitProduct;
    let checklistItem: typeof checklistItems.$inferSelect | undefined;

    if (checklistItemId) {
      const [item] = await db
        .select()
        .from(checklistItems)
        .where(eq(checklistItems.id, checklistItemId));
      if (!item) {
        return NextResponse.json({ error: "Checklist item not found" }, { status: 404 });
      }
      checklistItem = item;
      product = product || (PRODUCT_MAP[item.itemKey] as Product);
    }

    if (!product) {
      return NextResponse.json(
        { error: "Could not determine product type. Provide product or valid checklistItemId." },
        { status: 400 }
      );
    }

    // Auto-resolve property address for property report if not provided
    let resolvedPropertyAddress = propertyAddress;
    if (product === "pitchpoint_property" && !resolvedPropertyAddress) {
      resolvedPropertyAddress = await resolvePropertyAddress(deal, dealId);
    }

    // Execute the order
    const results = await executeOrder(product, borrower, resolvedPropertyAddress);

    const now = new Date();
    const borrowerName = `${borrower.firstName} ${borrower.lastName}`;
    const userName = [user.firstName, user.lastName].filter(Boolean).join(" ") || user.email;
    const resultSummary = summarizeResults(results);

    // Extract structured data from the raw response
    const extracted = extractReportData(product, results as Record<string, unknown>);
    let vendorReportId: string | undefined;

    // Persist results in vendorReports table (with rich extracted metadata)
    try {
      const [report] = await db.insert(vendorReports).values({
        dealId: deal?.id || dealId,
        checklistItemId: checklistItem?.id || "",
        reportType: product,
        vendorName: "CRS Credit",
        requestPayload: { borrowerName, product, dealId },
        responsePayload: results,
        status: "completed",
        metadata: extracted,
        requestedBy: user.email,
        requestedByName: userName,
        completedAt: now,
      }).returning();
      vendorReportId = report.id;
    } catch (err) {
      console.error("Failed to save vendor report:", err);
    }

    // Upload files to Google Drive (PDF when available, JSON as fallback/supplement)
    const effectiveDealId = deal?.id || dealId;
    let driveDocId: string | undefined;
    let pdfDriveDocId: string | undefined;
    try {
      const { subfolders } = await ensureDealFolder(effectiveDealId, deal?.propertyAddress || undefined);
      const folderId = subfolders["03_Third_Party_Reports"];
      if (folderId) {
        const dateStr = now.toISOString().slice(0, 10).replace(/-/g, "");

        // Try to fetch native PDF for credit reports
        if (isCreditProduct(product)) {
          const pdfResult = await fetchCreditPDF(product, results);
          if (pdfResult) {
            const pdfFileName = `CRS_${product}_${borrower.lastName}_${dateStr}.pdf`;
            const { fileId, webViewLink } = await uploadFileToDrive({
              folderId,
              fileName: pdfFileName,
              mimeType: "application/pdf",
              fileBuffer: Buffer.from(pdfResult),
            });
            const [doc] = await db.insert(documents).values({
              dealId: effectiveDealId,
              dealType: "full",
              filename: pdfFileName,
              originalFilename: pdfFileName,
              category: "third_party_other",
              documentType: `crs_${product}`,
              mimeType: "application/pdf",
              fileSize: pdfResult.byteLength,
              driveFileId: fileId,
              fileUrl: webViewLink,
              uploadedBy: user.email,
              uploadMethod: "api",
              status: "approved",
            }).returning();
            pdfDriveDocId = doc.id;
          }
        }

        // Extract embedded PitchPoint PDFs
        if (isPitchPointProduct(product)) {
          const pdfBuffer = extractPitchPointPDF(results);
          if (pdfBuffer) {
            const pdfFileName = `CRS_${product}_${borrower.lastName}_${dateStr}.pdf`;
            const { fileId, webViewLink } = await uploadFileToDrive({
              folderId,
              fileName: pdfFileName,
              mimeType: "application/pdf",
              fileBuffer: Buffer.from(pdfBuffer),
            });
            const [doc] = await db.insert(documents).values({
              dealId: effectiveDealId,
              dealType: "full",
              filename: pdfFileName,
              originalFilename: pdfFileName,
              category: "third_party_other",
              documentType: `crs_${product}`,
              mimeType: "application/pdf",
              fileSize: pdfBuffer.byteLength,
              driveFileId: fileId,
              fileUrl: webViewLink,
              uploadedBy: user.email,
              uploadMethod: "api",
              status: "approved",
            }).returning();
            pdfDriveDocId = doc.id;
          }
        }

        // Generate branded PDF for background check products
        if (isBackgroundProduct(product)) {
          try {
            const maskedSSN = borrower.ssn ? `*****${borrower.ssn.slice(-4)}` : "*****";
            const address = borrower.street1
              ? `${borrower.street1}, ${borrower.city}, ${borrower.state} ${borrower.zip}`.toUpperCase()
              : undefined;
            const pdfBuffer = await generateBackgroundReport(
              product as BackgroundProductType,
              extracted.extract,
              {
                subjectName: borrowerName,
                dealId: effectiveDealId,
                reportDate: now.toISOString(),
                maskedSSN,
                address,
                orderedBy: userName,
              },
            );
            const pdfFileName = `CRS_${product}_${borrower.lastName}_${dateStr}.pdf`;
            const { fileId, webViewLink } = await uploadFileToDrive({
              folderId,
              fileName: pdfFileName,
              mimeType: "application/pdf",
              fileBuffer: pdfBuffer,
            });
            const [doc] = await db.insert(documents).values({
              dealId: effectiveDealId,
              dealType: "full",
              filename: pdfFileName,
              originalFilename: pdfFileName,
              category: "third_party_other",
              documentType: `crs_${product}`,
              mimeType: "application/pdf",
              fileSize: pdfBuffer.byteLength,
              driveFileId: fileId,
              fileUrl: webViewLink,
              uploadedBy: user.email,
              uploadMethod: "api",
              status: "approved",
            }).returning();
            pdfDriveDocId = doc.id;
          } catch (pdfErr) {
            console.error(`Failed to generate ${product} PDF:`, pdfErr);
          }
        }

        // Always upload JSON as well (raw data backup)
        const jsonFileName = `CRS_${product}_${borrower.lastName}_${dateStr}.json`;
        const fileBuffer = Buffer.from(JSON.stringify(results, null, 2));
        const { fileId, webViewLink } = await uploadFileToDrive({
          folderId,
          fileName: jsonFileName,
          mimeType: "application/json",
          fileBuffer,
        });
        const [doc] = await db.insert(documents).values({
          dealId: effectiveDealId,
          dealType: "full",
          filename: jsonFileName,
          originalFilename: jsonFileName,
          category: "third_party_other",
          documentType: `crs_${product}_json`,
          mimeType: "application/json",
          fileSize: fileBuffer.length,
          driveFileId: fileId,
          fileUrl: webViewLink,
          uploadedBy: user.email,
          uploadMethod: "api",
          status: "approved",
        }).returning();
        driveDocId = doc.id;

        // Link primary document (PDF preferred, JSON fallback) to vendor report
        if (vendorReportId) {
          await db.update(vendorReports)
            .set({ pdfDocumentId: pdfDriveDocId || driveDocId })
            .where(eq(vendorReports.id, vendorReportId));
        }
      }
    } catch (err) {
      console.error("Failed to upload CRS report to Drive:", err);
    }

    // Update deal-level credit scores and background flags
    if (deal) {
      try {
        await updateDealFields(deal, product, extracted);
      } catch (err) {
        console.error("Failed to update deal fields:", err);
      }
    }

    // Update checklist item
    if (checklistItem) {
      await db
        .update(checklistItems)
        .set({
          status: "received",
          vendorName: "CRS Credit",
          vendorNotes: resultSummary,
          orderedAt: now,
          receivedAt: now,
          documentId: pdfDriveDocId || driveDocId || null,
          updatedAt: now,
        })
        .where(eq(checklistItems.id, checklistItem.id));

      logActivity({
        applicationId: dealId,
        activityType: "checklist_item_updated",
        description: `CRS report received: ${checklistItem.label}`,
        newValue: {
          itemKey: checklistItem.itemKey,
          status: "received",
          vendorName: "CRS Credit",
          product,
          results: resultSummary,
          vendorReportId,
        },
        performedBy: user.email,
        performedByName: userName,
      }).catch(() => {});
    }

    return NextResponse.json({
      success: true,
      product,
      borrowerName,
      vendorReportId,
      extracted: extracted.extract,
      hasPdf: !!pdfDriveDocId,
    });
  } catch (error) {
    console.error("CRS order error:", error);
    return NextResponse.json(
      { error: `CRS order failed: ${error instanceof Error ? error.message : String(error)}` },
      { status: 500 }
    );
  }
}

// ─── Resolve borrower info ───────────────────────────────────────────────────

function extractBorrowerFromGuarantor(g: Record<string, string>): CRSBorrowerInfo | null {
  // Handle both split name (firstName/lastName) and combined name (fullName) formats
  let firstName = g.firstName || "";
  let lastName = g.lastName || "";
  if (!firstName && !lastName && g.fullName) {
    const parts = g.fullName.trim().split(/\s+/);
    firstName = parts[0] || "";
    lastName = parts.slice(1).join(" ") || "";
  }

  if (!firstName || !lastName || !g.ssn) return null;

  let ssn = g.ssn;
  try {
    ssn = decrypt(ssn);
  } catch {
    // May already be plaintext or dash-formatted
  }

  return {
    firstName,
    middleName: g.middleName || undefined,
    lastName,
    ssn: ssn.replace(/\D/g, ""),
    dob: g.dob || g.dateOfBirth || "",
    street1: g.currentAddress || g.address || g.street1 || "",
    street2: g.address2 || g.street2 || undefined,
    city: g.currentCity || g.city || "",
    state: g.currentState || g.state || "",
    zip: g.currentZip || g.zip || g.zipCode || "",
  };
}

/** Resolve from a deal's linked applications */
async function resolveBorrowerFromDeal(
  deal: typeof deals.$inferSelect
): Promise<CRSBorrowerInfo | null> {
  if (deal.fullAppId) {
    const [fa] = await db
      .select()
      .from(fullApplications)
      .where(eq(fullApplications.id, deal.fullAppId));
    if (fa?.primaryGuarantor) {
      const result = extractBorrowerFromGuarantor(fa.primaryGuarantor as Record<string, string>);
      if (result) return result;
    }
  }

  if (deal.prequalId) {
    const [pa] = await db
      .select()
      .from(preapprovalApplications)
      .where(eq(preapprovalApplications.id, deal.prequalId));
    if (pa?.guarantors) {
      const guarantors = pa.guarantors as Record<string, string>[];
      if (guarantors?.[0]) {
        const result = extractBorrowerFromGuarantor(guarantors[0]);
        if (result) return result;
      }
    }
  }

  return null;
}

/** Resolve directly from an application ID (no deal required) */
async function resolveBorrowerFromAppId(appId: string): Promise<CRSBorrowerInfo | null> {
  // Try full application
  if (appId.startsWith("USDV-FA-")) {
    const [fa] = await db
      .select()
      .from(fullApplications)
      .where(eq(fullApplications.id, appId));
    if (fa?.primaryGuarantor) {
      return extractBorrowerFromGuarantor(fa.primaryGuarantor as Record<string, string>);
    }
  }

  // Try prequal application
  if (appId.startsWith("USDV-")) {
    const [pa] = await db
      .select()
      .from(preapprovalApplications)
      .where(eq(preapprovalApplications.id, appId));
    if (pa?.guarantors) {
      const guarantors = pa.guarantors as Record<string, string>[];
      if (guarantors?.[0]) {
        return extractBorrowerFromGuarantor(guarantors[0]);
      }
    }
  }

  return null;
}

// ─── Resolve property address ───────────────────────────────────────────────

async function resolvePropertyAddress(
  deal: typeof deals.$inferSelect | undefined,
  dealId: string
): Promise<CRSPropertyAddress | undefined> {
  // Try from deal's linked full application
  const appId = deal?.fullAppId || (dealId.startsWith("USDV-FA-") ? dealId : undefined);
  if (appId) {
    const [fa] = await db.select().from(fullApplications).where(eq(fullApplications.id, appId));
    if (fa?.properties) {
      const props = fa.properties as { address?: string; city?: string; state?: string; zip?: string; zipCode?: string }[];
      const p = props[0];
      if (p?.address) {
        return {
          addressLine1: p.address,
          city: p.city || "",
          state: p.state || "",
          postalCode: p.zip || p.zipCode || "",
        };
      }
    }
  }

  // Try from deal's property address string
  if (deal?.propertyAddress) {
    const parts = deal.propertyAddress.split(",").map((s) => s.trim());
    if (parts.length >= 3) {
      const stateZip = parts[parts.length - 1].split(/\s+/);
      return {
        addressLine1: parts[0],
        city: parts[parts.length - 2] || "",
        state: stateZip[0] || "",
        postalCode: stateZip[1] || "",
      };
    }
  }

  return undefined;
}

// ─── Execute CRS orders ─────────────────────────────────────────────────────

async function executeOrder(product: Product, borrower: CRSBorrowerInfo, propertyAddress?: CRSPropertyAddress) {
  switch (product) {
    case "tri_merge_credit": {
      const triMerge = await pullTriMergeCredit(borrower);
      return {
        type: "tri_merge_credit",
        equifax: { success: triMerge.equifax.success, requestId: triMerge.equifax.requestId, error: triMerge.equifax.error },
        experian: { success: triMerge.experian.success, requestId: triMerge.experian.requestId, error: triMerge.experian.error },
        transunion: { success: triMerge.transunion.success, requestId: triMerge.transunion.requestId, error: triMerge.transunion.error },
      };
    }

    case "equifax_credit":
      return { type: "equifax_credit", ...(await pullEquifaxCredit(borrower)) };

    case "experian_credit":
      return { type: "experian_credit", ...(await pullExperianCredit(borrower)) };

    case "transunion_credit":
      return { type: "transunion_credit", ...(await pullTransUnionCredit(borrower)) };

    case "criminal":
      return { type: "criminal", ...(await pullCriminalReport(borrower)) };

    case "eviction":
      return { type: "eviction", ...(await pullEvictionReport(borrower)) };

    case "criminal_and_eviction": {
      const [criminal, eviction] = await Promise.all([
        pullCriminalReport(borrower),
        pullEvictionReport(borrower),
      ]);
      return {
        type: "criminal_and_eviction",
        criminal: { success: criminal.success, error: criminal.error },
        eviction: { success: eviction.success, error: eviction.error },
      };
    }

    case "ofac":
      return { type: "ofac", ...(await pullOFACSearch(borrower)) };

    case "global_watchlist":
      return { type: "global_watchlist", ...(await pullGlobalWatchlistSearch(borrower)) };

    case "lien_judgment":
      return { type: "lien_judgment", ...(await pullLienJudgmentSearch(borrower)) };

    case "bankruptcy":
      return { type: "bankruptcy", ...(await pullBankruptcySearch(borrower)) };

    case "pitchpoint_blj":
      return { type: "pitchpoint_blj", ...(await pullPitchPointBLJ(borrower)) };

    case "pitchpoint_foreclosure":
      return { type: "pitchpoint_foreclosure", ...(await pullPitchPointForeclosure(borrower)) };

    case "pitchpoint_property": {
      if (!propertyAddress) {
        throw new Error("propertyAddress is required for property report. Ensure the application has a property with address details.");
      }
      return { type: "pitchpoint_property", ...(await pullPitchPointProperty(propertyAddress)) };
    }

    case "motor_vehicle":
      return { type: "motor_vehicle", ...(await pullMotorVehicleSearch(borrower)) };

    default:
      throw new Error(`Unknown product: ${product}`);
  }
}

// ─── PDF Helpers ─────────────────────────────────────────────────────────────

function isCreditProduct(product: string): boolean {
  return ["equifax_credit", "experian_credit", "transunion_credit"].includes(product);
}

function isPitchPointProduct(product: string): boolean {
  return ["pitchpoint_blj", "pitchpoint_foreclosure", "pitchpoint_property"].includes(product);
}

/** Fetch native PDF from CRS for credit reports (2-step: JSON response has requestId) */
async function fetchCreditPDF(product: string, results: unknown): Promise<ArrayBuffer | null> {
  try {
    const r = results as Record<string, unknown>;
    const requestId = (r.requestId || r.RequestID) as string;
    if (!requestId) return null;

    const bureauMap: Record<string, "equifax" | "experian" | "transunion"> = {
      equifax_credit: "equifax",
      experian_credit: "experian",
      transunion_credit: "transunion",
    };
    const bureau = bureauMap[product];
    if (!bureau) return null;

    const pdfResult = await getCreditReportPDF(bureau, requestId);
    return pdfResult.success && pdfResult.pdf ? pdfResult.pdf : null;
  } catch {
    return null;
  }
}

/** Extract embedded base64 PDF from PitchPoint JSON response */
function extractPitchPointPDF(results: unknown): Buffer | null {
  try {
    const r = results as Record<string, unknown>;
    const data = r.data as Record<string, unknown>;
    if (!data) return null;
    const attachments = data.attachments as Record<string, unknown>;
    if (!attachments) return null;
    const attachmentArr = (attachments.attachment || []) as Record<string, unknown>[];
    const pdfAttachment = attachmentArr.find(a => (a.contentType as string) === "application/pdf");
    if (!pdfAttachment) return null;
    const base64 = pdfAttachment.document as string;
    if (!base64) return null;
    return Buffer.from(base64, "base64");
  } catch {
    return null;
  }
}

// ─── Deal Field Updates ─────────────────────────────────────────────────────

/** Update deal-level creditScores and backgroundFlags from extracted report data */
async function updateDealFields(
  deal: typeof deals.$inferSelect,
  product: string,
  extracted: { type: string; extract: unknown },
) {
  const ext = extracted.extract as Record<string, unknown>;

  // Credit score products → update deals.creditScores
  if (isCreditProduct(product)) {
    const scoreExtract = ext as CreditScoreExtract;
    const existing = (deal.creditScores || {}) as Record<string, unknown>;
    const bureauKey = product.replace("_credit", ""); // equifax, experian, transunion
    existing[bureauKey] = scoreExtract.score;
    existing[`${bureauKey}Details`] = {
      score: scoreExtract.score,
      tradelines: scoreExtract.tradelines,
      collections: scoreExtract.collections,
      inquiries: scoreExtract.inquiries,
      late30: scoreExtract.late30,
      late60: scoreExtract.late60,
      late90: scoreExtract.late90,
      totalBalance: scoreExtract.totalBalance,
      pulledAt: scoreExtract.pulledAt,
    };

    // Recalculate middle score
    const scores = [existing.equifax, existing.experian, existing.transunion]
      .filter((s): s is number => typeof s === "number" && s > 0)
      .sort((a, b) => a - b);
    if (scores.length === 3) existing.middle = scores[1];
    else if (scores.length === 2) existing.middle = Math.min(...scores);
    else if (scores.length === 1) existing.middle = scores[0];
    existing.pulledAt = new Date().toISOString();

    await db.update(deals)
      .set({ creditScores: existing, updatedAt: new Date() })
      .where(eq(deals.id, deal.id));
    return;
  }

  // Non-credit products → update deals.backgroundFlags
  const existing = (deal.backgroundFlags || {}) as Record<string, unknown>;
  const flagKey = product; // criminal, eviction, ofac, etc.

  if (product === "criminal") {
    const c = ext as { hitCount: number; pulledAt: string };
    existing[flagKey] = { hitCount: c.hitCount, clear: c.hitCount === 0, pulledAt: c.pulledAt };
  } else if (product === "eviction") {
    const e = ext as { hitCount: number; pulledAt: string };
    existing[flagKey] = { hitCount: e.hitCount, clear: e.hitCount === 0, pulledAt: e.pulledAt };
  } else if (product === "ofac") {
    const o = ext as { matchCount: number; clear: boolean; pulledAt: string };
    existing[flagKey] = { matchCount: o.matchCount, clear: o.clear, pulledAt: o.pulledAt };
  } else if (product === "global_watchlist") {
    const w = ext as { matchCount: number; clear: boolean; pulledAt: string };
    existing[flagKey] = { matchCount: w.matchCount, clear: w.clear, pulledAt: w.pulledAt };
  } else if (product === "bankruptcy") {
    const b = ext as { recordCount: number; pulledAt: string };
    existing[flagKey] = { recordCount: b.recordCount, clear: b.recordCount === 0, pulledAt: b.pulledAt };
  } else if (product === "lien_judgment") {
    const l = ext as { recordCount: number; totalAmount: number; pulledAt: string };
    existing[flagKey] = { recordCount: l.recordCount, totalAmount: l.totalAmount, clear: l.recordCount === 0, pulledAt: l.pulledAt };
  } else {
    existing[flagKey] = { completed: true, pulledAt: ext.pulledAt || new Date().toISOString() };
  }

  await db.update(deals)
    .set({ backgroundFlags: existing, updatedAt: new Date() })
    .where(eq(deals.id, deal.id));
}

// ─── Summarize results for vendor notes ──────────────────────────────────────

function summarizeResults(results: Record<string, unknown>): string {
  const type = results.type as string;
  if (type === "tri_merge_credit") {
    const bureaus = ["equifax", "experian", "transunion"] as const;
    const statuses = bureaus.map((b) => {
      const r = results[b] as { success: boolean; requestId?: string } | undefined;
      return `${b.charAt(0).toUpperCase() + b.slice(1)}: ${r?.success ? `OK (${r.requestId || "done"})` : "FAILED"}`;
    });
    return statuses.join(", ");
  }
  if (type === "criminal_and_eviction") {
    const c = results.criminal as { success: boolean } | undefined;
    const e = results.eviction as { success: boolean } | undefined;
    return `Criminal: ${c?.success ? "OK" : "FAILED"}, Eviction: ${e?.success ? "OK" : "FAILED"}`;
  }
  const success = results.success as boolean;
  return success ? "Completed" : `Failed: ${results.error || "unknown"}`;
}
