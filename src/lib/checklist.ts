// ─── Checklist Item Definitions & Seeder ─────────────────────────────────────
// Split into Borrower Items (collected from borrower) and Internal Items
// (ordered by ops/UW team). Based on Section 13 of the Underwriting Manual.

import { db } from "@/lib/db";
import { checklistItems } from "@/lib/db/schema";
import { eq } from "drizzle-orm";

export interface ChecklistDef {
  itemKey: string;
  label: string;
  source: "borrower" | "internal";
  group: string;
  category: string; // maps to documents.category
  required: boolean;
  currencyDays?: number;
  loanTypes?: string[]; // if set, only include for these loan types
  conditional?: string;
  sortOrder: number;
}

// ─── BORROWER ITEMS ──────────────────────────────────────────────────────────

const BORROWER_PERSONAL: ChecklistDef[] = [
  { itemKey: "gov_id", label: "Government-Issued Photo ID", source: "borrower", group: "Personal Documents", category: "borrower_identity", required: true, sortOrder: 10 },
  { itemKey: "pfs", label: "Personal Financial Statement", source: "borrower", group: "Personal Documents", category: "borrower_financial", required: true, currencyDays: 90, sortOrder: 11 },
  { itemKey: "bank_statements", label: "Bank Statements (2 months)", source: "borrower", group: "Personal Documents", category: "borrower_financial", required: true, currencyDays: 90, sortOrder: 12 },
  { itemKey: "sreo", label: "Schedule of Real Estate Owned", source: "borrower", group: "Personal Documents", category: "borrower_financial", required: true, currencyDays: 90, sortOrder: 13 },
  { itemKey: "personal_tax_returns", label: "Personal Tax Returns (2 years)", source: "borrower", group: "Personal Documents", category: "borrower_financial", required: true, sortOrder: 14 },
  { itemKey: "corporate_tax_returns", label: "Corporate/Entity Tax Returns (2 years)", source: "borrower", group: "Personal Documents", category: "borrower_financial", required: true, sortOrder: 15 },
  { itemKey: "proof_of_funds", label: "Proof of Funds (Down Payment)", source: "borrower", group: "Personal Documents", category: "borrower_financial", required: false, conditional: "If purchase with down payment", sortOrder: 16 },
];

const BORROWER_ENTITY: ChecklistDef[] = [
  { itemKey: "articles_of_org", label: "Articles of Organization / Incorporation", source: "borrower", group: "Entity Documents", category: "borrower_entity", required: true, sortOrder: 20 },
  { itemKey: "operating_agreement", label: "Operating Agreement / Bylaws", source: "borrower", group: "Entity Documents", category: "borrower_entity", required: true, sortOrder: 21 },
  { itemKey: "good_standing", label: "Certificate of Good Standing", source: "borrower", group: "Entity Documents", category: "borrower_entity", required: true, currencyDays: 90, sortOrder: 22 },
  { itemKey: "ein_w9", label: "EIN Letter or W-9", source: "borrower", group: "Entity Documents", category: "borrower_entity", required: true, sortOrder: 23 },
  { itemKey: "business_license", label: "Business License / Registration", source: "borrower", group: "Entity Documents", category: "borrower_entity", required: false, conditional: "If entity actively operating", sortOrder: 24 },
];

const BORROWER_PROPERTY: ChecklistDef[] = [
  { itemKey: "purchase_agreement", label: "Purchase Agreement / PSA", source: "borrower", group: "Property Documents", category: "property_acquisition", required: true, conditional: "Purchase transactions", sortOrder: 30 },
];

// Loan-type specific borrower items
const BORROWER_FIX_FLIP: ChecklistDef[] = [
  { itemKey: "sow", label: "Scope of Work (SOW)", source: "borrower", group: "Property Documents", category: "property_construction", required: true, loanTypes: ["fix_and_flip"], sortOrder: 31 },
  { itemKey: "construction_budget", label: "Construction Budget", source: "borrower", group: "Property Documents", category: "property_construction", required: true, loanTypes: ["fix_and_flip"], sortOrder: 32 },
  { itemKey: "contractor_info", label: "Contractor / GC Information", source: "borrower", group: "Property Documents", category: "property_construction", required: true, loanTypes: ["fix_and_flip"], sortOrder: 33 },
  { itemKey: "before_photos", label: "Before Photos (min 20)", source: "borrower", group: "Property Documents", category: "property_construction", required: true, loanTypes: ["fix_and_flip"], sortOrder: 34 },
];

const BORROWER_GUC: ChecklistDef[] = [
  { itemKey: "land_agreement", label: "Land Purchase Agreement / Deed", source: "borrower", group: "Property Documents", category: "property_acquisition", required: true, loanTypes: ["ground_up"], sortOrder: 31 },
  { itemKey: "plans_specs", label: "Plans & Specifications (architect-stamped)", source: "borrower", group: "Property Documents", category: "property_construction", required: true, loanTypes: ["ground_up"], sortOrder: 32 },
  { itemKey: "dev_timeline", label: "Development Timeline", source: "borrower", group: "Property Documents", category: "property_construction", required: true, loanTypes: ["ground_up"], sortOrder: 33 },
  { itemKey: "permit_status", label: "Permit Status Documentation", source: "borrower", group: "Property Documents", category: "property_construction", required: true, loanTypes: ["ground_up"], sortOrder: 34 },
  { itemKey: "guc_budget", label: "Construction Budget (By Phase)", source: "borrower", group: "Property Documents", category: "property_construction", required: true, loanTypes: ["ground_up"], sortOrder: 35 },
  { itemKey: "builder_credentials", label: "Contractor / Builder Credentials", source: "borrower", group: "Property Documents", category: "property_construction", required: true, loanTypes: ["ground_up"], sortOrder: 36 },
];

const BORROWER_BRIDGE: ChecklistDef[] = [
  { itemKey: "exit_strategy", label: "Exit Strategy Documentation", source: "borrower", group: "Property Documents", category: "property_acquisition", required: true, loanTypes: ["bridge"], sortOrder: 31 },
  { itemKey: "bridge_sow", label: "SOW / Construction Budget", source: "borrower", group: "Property Documents", category: "property_construction", required: false, loanTypes: ["bridge"], conditional: "If value-add component", sortOrder: 32 },
];

const BORROWER_DSCR: ChecklistDef[] = [
  { itemKey: "current_leases", label: "Current Lease(s)", source: "borrower", group: "Property Documents", category: "property_rental", required: true, loanTypes: ["dscr_rental"], sortOrder: 31 },
  { itemKey: "tenant_verification", label: "Tenant Verification Letter", source: "borrower", group: "Property Documents", category: "property_rental", required: true, loanTypes: ["dscr_rental"], sortOrder: 32 },
  { itemKey: "rent_roll", label: "Rent Roll", source: "borrower", group: "Property Documents", category: "property_rental", required: false, loanTypes: ["dscr_rental"], conditional: "If multi-unit", sortOrder: 33 },
  { itemKey: "pm_agreement", label: "Property Management Agreement", source: "borrower", group: "Property Documents", category: "property_rental", required: false, loanTypes: ["dscr_rental"], conditional: "If 3+ units", sortOrder: 34 },
];

// ─── INTERNAL / UW ITEMS ─────────────────────────────────────────────────────

const INTERNAL_CREDIT: ChecklistDef[] = [
  { itemKey: "credit_report", label: "Credit Report (Tri-Merge)", source: "internal", group: "Credit & Background", category: "third_party_other", required: true, currencyDays: 120, sortOrder: 100 },
  { itemKey: "background_check", label: "Background Check", source: "internal", group: "Credit & Background", category: "third_party_other", required: true, currencyDays: 120, sortOrder: 101 },
  { itemKey: "ofac_screening", label: "OFAC / Sanctions Screening", source: "internal", group: "Credit & Background", category: "third_party_other", required: true, sortOrder: 102 },
  { itemKey: "global_watchlist", label: "Global Watchlist Search", source: "internal", group: "Credit & Background", category: "third_party_other", required: false, sortOrder: 103 },
  { itemKey: "bankruptcy_search", label: "Bankruptcy Search", source: "internal", group: "Credit & Background", category: "third_party_other", required: true, sortOrder: 104 },
  { itemKey: "lien_judgment", label: "Lien & Judgment Search", source: "internal", group: "Credit & Background", category: "third_party_other", required: true, sortOrder: 105 },
  { itemKey: "pitchpoint_blj", label: "BLJ Report (PitchPoint)", source: "internal", group: "Credit & Background", category: "third_party_other", required: false, sortOrder: 106 },
  { itemKey: "foreclosure_search", label: "Foreclosure Search", source: "internal", group: "Credit & Background", category: "third_party_other", required: false, sortOrder: 107 },
  { itemKey: "property_report", label: "Property Report (PitchPoint)", source: "internal", group: "Valuations & Reports", category: "third_party_valuation", required: false, sortOrder: 108 },
  { itemKey: "motor_vehicle", label: "Motor Vehicle Search", source: "internal", group: "Credit & Background", category: "third_party_other", required: false, sortOrder: 109 },
];

const INTERNAL_VALUATIONS: ChecklistDef[] = [
  { itemKey: "appraisal", label: "Appraisal", source: "internal", group: "Valuations & Reports", category: "third_party_valuation", required: true, currencyDays: 120, sortOrder: 110 },
  { itemKey: "feasibility_study", label: "Feasibility Study", source: "internal", group: "Valuations & Reports", category: "third_party_valuation", required: false, loanTypes: ["fix_and_flip", "ground_up"], conditional: "If heavy rehab (>$50K)", sortOrder: 111 },
  { itemKey: "as_complete_appraisal", label: "Appraisal (As-Complete)", source: "internal", group: "Valuations & Reports", category: "third_party_valuation", required: true, loanTypes: ["ground_up"], currencyDays: 120, sortOrder: 112 },
  { itemKey: "market_rent_addendum", label: "Market Rent Addendum (Form 1007)", source: "internal", group: "Valuations & Reports", category: "third_party_valuation", required: true, loanTypes: ["dscr_rental"], sortOrder: 113 },
];

const INTERNAL_TITLE: ChecklistDef[] = [
  { itemKey: "title_commitment", label: "Title Commitment", source: "internal", group: "Title & Insurance", category: "third_party_title", required: true, currencyDays: 60, sortOrder: 120 },
  { itemKey: "flood_cert", label: "Flood Certification", source: "internal", group: "Title & Insurance", category: "third_party_other", required: true, currencyDays: 30, sortOrder: 121 },
  { itemKey: "survey", label: "Survey", source: "internal", group: "Title & Insurance", category: "third_party_title", required: false, conditional: "If unclear boundaries", sortOrder: 122 },
  { itemKey: "hazard_insurance", label: "Hazard Insurance Certificate / Binder", source: "internal", group: "Title & Insurance", category: "third_party_other", required: true, sortOrder: 123 },
];

const INTERNAL_CLOSING: ChecklistDef[] = [
  { itemKey: "closing_disclosure", label: "Closing Disclosure (CD)", source: "internal", group: "Closing", category: "closing", required: false, conditional: "At closing", sortOrder: 130 },
  { itemKey: "hud1", label: "HUD-1 / Closing Statement", source: "internal", group: "Closing", category: "closing", required: false, conditional: "At closing", sortOrder: 131 },
  { itemKey: "executed_note", label: "Executed Note", source: "internal", group: "Closing", category: "closing", required: false, conditional: "At closing", sortOrder: 132 },
  { itemKey: "deed_of_trust", label: "Deed of Trust / Mortgage", source: "internal", group: "Closing", category: "closing", required: false, conditional: "At closing", sortOrder: 133 },
  { itemKey: "title_policy", label: "Title Insurance Policy", source: "internal", group: "Closing", category: "third_party_title", required: false, conditional: "At closing", sortOrder: 134 },
  { itemKey: "personal_guarantee", label: "Personal Guarantee", source: "internal", group: "Closing", category: "closing", required: false, conditional: "At closing", sortOrder: 135 },
];

// ─── Build full list for a loan type ─────────────────────────────────────────

export function getChecklistDefinitions(loanType: string | null | undefined): ChecklistDef[] {
  const all = [
    ...BORROWER_PERSONAL,
    ...BORROWER_ENTITY,
    ...BORROWER_PROPERTY,
    ...BORROWER_FIX_FLIP,
    ...BORROWER_GUC,
    ...BORROWER_BRIDGE,
    ...BORROWER_DSCR,
    ...INTERNAL_CREDIT,
    ...INTERNAL_VALUATIONS,
    ...INTERNAL_TITLE,
    ...INTERNAL_CLOSING,
  ];

  return all.filter((def) => {
    if (!def.loanTypes) return true;
    if (!loanType) return false;
    return def.loanTypes.includes(loanType);
  });
}

// ─── Initialize checklist for a deal ─────────────────────────────────────────

export async function initializeChecklist(
  dealId: string,
  dealType: string,
  loanType: string | null | undefined
): Promise<void> {
  // Check if already initialized
  const existing = await db
    .select({ itemKey: checklistItems.itemKey })
    .from(checklistItems)
    .where(eq(checklistItems.dealId, dealId));

  const existingKeys = new Set(existing.map((r) => r.itemKey));
  const defs = getChecklistDefinitions(loanType);

  // Only insert items that don't already exist
  const toInsert = defs.filter((d) => !existingKeys.has(d.itemKey));
  if (toInsert.length === 0) return;

  await db.insert(checklistItems).values(
    toInsert.map((def) => ({
      dealId,
      dealType,
      itemKey: def.itemKey,
      label: def.label,
      source: def.source,
      group: def.group,
      category: def.category,
      required: def.required,
      currencyDays: def.currencyDays ?? null,
      conditional: def.conditional ?? null,
      sortOrder: def.sortOrder,
      status: "missing",
    }))
  );
}

// ─── Auto-link documents to checklist items by category ──────────────────────

export async function autoLinkDocuments(dealId: string): Promise<number> {
  // Get all checklist items for this deal that are still missing
  const items = await db
    .select()
    .from(checklistItems)
    .where(eq(checklistItems.dealId, dealId));

  // Get all documents for this deal
  const { documents } = await import("@/lib/db/schema");
  const { desc } = await import("drizzle-orm");
  const docs = await db
    .select()
    .from(documents)
    .where(eq(documents.dealId, dealId))
    .orderBy(desc(documents.createdAt));

  let linked = 0;
  for (const item of items) {
    if (item.status !== "missing" && item.status !== "requested") continue;
    if (item.documentId) continue;

    // Find a document matching this category
    const match = docs.find((d) => d.category === item.category);
    if (match) {
      const now = new Date();
      const expiresAt = item.currencyDays
        ? new Date(now.getTime() + item.currencyDays * 24 * 60 * 60 * 1000)
        : null;

      await db
        .update(checklistItems)
        .set({
          status: "received",
          documentId: match.id,
          receivedAt: now,
          expiresAt,
          updatedAt: now,
        })
        .where(eq(checklistItems.id, item.id));
      linked++;
    }
  }
  return linked;
}
