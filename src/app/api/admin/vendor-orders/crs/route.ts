import { NextRequest, NextResponse } from "next/server";
import { getAuthUser } from "@/lib/db/admin-auth";
import { db } from "@/lib/db";
import {
  deals,
  fullApplications,
  preapprovalApplications,
  checklistItems,
} from "@/lib/db/schema";
import { eq, or } from "drizzle-orm";
import { decrypt } from "@/lib/encryption";
import { logActivity } from "@/lib/db/audit";
import {
  pullTriMergeCredit,
  pullCriminalReport,
  pullEvictionReport,
  pullOFACSearch,
  pullLienJudgmentSearch,
  type CRSBorrowerInfo,
} from "@/lib/crs-credit";

// Map checklist item keys to CRS product types
const PRODUCT_MAP: Record<string, string> = {
  credit_report: "tri_merge_credit",
  background_check: "criminal_and_eviction",
};

// Additional standalone products that can be ordered
const STANDALONE_PRODUCTS = [
  "tri_merge_credit",
  "criminal",
  "eviction",
  "ofac",
  "lien_judgment",
] as const;

type Product = (typeof STANDALONE_PRODUCTS)[number] | "criminal_and_eviction";

export async function POST(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { dealId, checklistItemId, product: explicitProduct } = body as {
      dealId: string;
      checklistItemId?: string;
      product?: Product;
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

    // Execute the order
    const results = await executeOrder(product, borrower);

    // Update checklist item(s) if applicable
    const now = new Date();
    if (checklistItem) {
      await db
        .update(checklistItems)
        .set({
          status: "ordered",
          vendorName: "CRS Credit",
          vendorNotes: summarizeResults(results),
          orderedAt: now,
          updatedAt: now,
        })
        .where(eq(checklistItems.id, checklistItem.id));

      logActivity({
        applicationId: dealId,
        activityType: "checklist_item_updated",
        description: `Ordered via CRS API: ${checklistItem.label}`,
        newValue: {
          itemKey: checklistItem.itemKey,
          status: "ordered",
          vendorName: "CRS Credit",
          product,
          results: summarizeResults(results),
        },
        performedBy: user.email,
        performedByName:
          [user.firstName, user.lastName].filter(Boolean).join(" ") || user.email,
      }).catch(() => {});
    }

    return NextResponse.json({
      success: true,
      product,
      borrowerName: `${borrower.firstName} ${borrower.lastName}`,
      results,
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

// ─── Execute CRS orders ─────────────────────────────────────────────────────

async function executeOrder(product: Product, borrower: CRSBorrowerInfo) {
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

    case "lien_judgment":
      return { type: "lien_judgment", ...(await pullLienJudgmentSearch(borrower)) };

    default:
      throw new Error(`Unknown product: ${product}`);
  }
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
