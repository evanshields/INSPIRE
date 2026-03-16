"use client";

import { useState, useEffect, useCallback } from "react";
import {
  CheckCircle,
  Circle,
  AlertTriangle,
  Clock,
  Loader2,
  RefreshCw,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

// ─── Full Document Requirements per Section 13 of Underwriting Manual ────────

interface DocRequirement {
  key: string;
  label: string;
  category: string; // maps to document.category in DB
  group: string; // visual grouping
  required: boolean;
  currencyDays?: number; // max age in days
  loanTypes?: string[]; // if specified, only show for these loan types
  conditional?: string; // description of when this is needed
}

// Borrower Documents (All Loans)
const BORROWER_DOCS: DocRequirement[] = [
  { key: "credit_report", label: "Credit Report (Tri-Merge)", category: "third_party_other", group: "Borrower", required: true, currencyDays: 120 },
  { key: "background_check", label: "Background Check", category: "third_party_other", group: "Borrower", required: true, currencyDays: 120 },
  { key: "gov_id", label: "Government-Issued Photo ID", category: "borrower_identity", group: "Borrower", required: true },
  { key: "pfs", label: "Personal Financial Statement", category: "borrower_financial", group: "Borrower", required: true, currencyDays: 90 },
  { key: "bank_statements", label: "Bank Statements (2 months)", category: "borrower_financial", group: "Borrower", required: true, currencyDays: 90 },
  { key: "sreo", label: "Schedule of Real Estate Owned", category: "borrower_financial", group: "Borrower", required: true, currencyDays: 90 },
  { key: "personal_tax_returns", label: "Personal Tax Returns (2 years)", category: "borrower_financial", group: "Borrower", required: true },
  { key: "corporate_tax_returns", label: "Corporate/Entity Tax Returns (2 years)", category: "borrower_financial", group: "Borrower", required: true },
  { key: "proof_of_funds", label: "Proof of Funds (Down Payment)", category: "borrower_financial", group: "Borrower", required: false, conditional: "If purchase with down payment" },
];

// Entity Documents (All Loans)
const ENTITY_DOCS: DocRequirement[] = [
  { key: "articles_of_org", label: "Articles of Organization / Incorporation", category: "borrower_entity", group: "Entity", required: true },
  { key: "operating_agreement", label: "Operating Agreement / Bylaws", category: "borrower_entity", group: "Entity", required: true },
  { key: "good_standing", label: "Certificate of Good Standing", category: "borrower_entity", group: "Entity", required: true, currencyDays: 90 },
  { key: "ein_w9", label: "EIN Letter or W-9", category: "borrower_entity", group: "Entity", required: true },
  { key: "business_license", label: "Business License / Registration", category: "borrower_entity", group: "Entity", required: false, conditional: "If entity actively operating" },
];

// Property Documents (All Loans)
const PROPERTY_DOCS: DocRequirement[] = [
  { key: "purchase_agreement", label: "Purchase Agreement / PSA", category: "property_acquisition", group: "Property", required: true, conditional: "Purchase transactions" },
  { key: "appraisal", label: "Current Appraisal", category: "third_party_valuation", group: "Property", required: true, currencyDays: 120 },
  { key: "title_commitment", label: "Title Commitment", category: "third_party_title", group: "Property", required: true, currencyDays: 60 },
  { key: "flood_cert", label: "Flood Certification", category: "third_party_other", group: "Property", required: true, currencyDays: 30 },
  { key: "survey", label: "Survey", category: "third_party_title", group: "Property", required: false, conditional: "If unclear boundaries" },
];

// Fix & Flip Specific
const FIX_FLIP_DOCS: DocRequirement[] = [
  { key: "sow", label: "Scope of Work (SOW)", category: "property_construction", group: "Fix & Flip", required: true, loanTypes: ["fix_and_flip"] },
  { key: "construction_budget", label: "Construction Budget", category: "property_construction", group: "Fix & Flip", required: true, loanTypes: ["fix_and_flip"] },
  { key: "contractor_info", label: "Contractor / GC Information", category: "property_construction", group: "Fix & Flip", required: true, loanTypes: ["fix_and_flip"] },
  { key: "before_photos", label: "Before Photos (min 20)", category: "property_construction", group: "Fix & Flip", required: true, loanTypes: ["fix_and_flip"] },
  { key: "feasibility_study", label: "Feasibility Study", category: "third_party_valuation", group: "Fix & Flip", required: false, loanTypes: ["fix_and_flip"], conditional: "If heavy rehab (>$50K)" },
];

// Ground-Up Construction Specific
const GUC_DOCS: DocRequirement[] = [
  { key: "land_agreement", label: "Land Purchase Agreement / Deed", category: "property_acquisition", group: "Ground-Up", required: true, loanTypes: ["ground_up"] },
  { key: "plans_specs", label: "Plans & Specifications (architect-stamped)", category: "property_construction", group: "Ground-Up", required: true, loanTypes: ["ground_up"] },
  { key: "dev_timeline", label: "Development Timeline", category: "property_construction", group: "Ground-Up", required: true, loanTypes: ["ground_up"] },
  { key: "permit_status", label: "Permit Status Documentation", category: "property_construction", group: "Ground-Up", required: true, loanTypes: ["ground_up"] },
  { key: "guc_budget", label: "Construction Budget (By Phase)", category: "property_construction", group: "Ground-Up", required: true, loanTypes: ["ground_up"] },
  { key: "builder_credentials", label: "Contractor / Builder Credentials", category: "property_construction", group: "Ground-Up", required: true, loanTypes: ["ground_up"] },
  { key: "as_complete_appraisal", label: "Appraisal (As-Complete)", category: "third_party_valuation", group: "Ground-Up", required: true, loanTypes: ["ground_up"], currencyDays: 120 },
];

// Bridge Specific
const BRIDGE_DOCS: DocRequirement[] = [
  { key: "exit_strategy", label: "Exit Strategy Documentation", category: "property_acquisition", group: "Bridge", required: true, loanTypes: ["bridge"] },
  { key: "bridge_sow", label: "SOW / Construction Budget", category: "property_construction", group: "Bridge", required: false, loanTypes: ["bridge"], conditional: "If value-add component" },
];

// DSCR Specific
const DSCR_DOCS: DocRequirement[] = [
  { key: "current_leases", label: "Current Lease(s)", category: "property_rental", group: "DSCR Rental", required: true, loanTypes: ["dscr_rental"] },
  { key: "tenant_verification", label: "Tenant Verification Letter", category: "property_rental", group: "DSCR Rental", required: true, loanTypes: ["dscr_rental"] },
  { key: "rent_roll", label: "Rent Roll", category: "property_rental", group: "DSCR Rental", required: false, loanTypes: ["dscr_rental"], conditional: "If multi-unit" },
  { key: "pm_agreement", label: "Property Management Agreement", category: "property_rental", group: "DSCR Rental", required: false, loanTypes: ["dscr_rental"], conditional: "If 3+ units" },
  { key: "market_rent_addendum", label: "Market Rent Addendum (Form 1007)", category: "third_party_valuation", group: "DSCR Rental", required: true, loanTypes: ["dscr_rental"] },
];

// Third-Party Reports (All Loans)
const THIRD_PARTY_DOCS: DocRequirement[] = [
  { key: "hazard_insurance", label: "Hazard Insurance Certificate / Binder", category: "third_party_other", group: "Insurance & Closing", required: true },
];

// Closing Documents (All Loans)
const CLOSING_DOCS: DocRequirement[] = [
  { key: "closing_disclosure", label: "Closing Disclosure (CD)", category: "closing", group: "Insurance & Closing", required: false, conditional: "At closing" },
  { key: "hud1", label: "HUD-1 / Closing Statement", category: "closing", group: "Insurance & Closing", required: false, conditional: "At closing" },
  { key: "executed_note", label: "Executed Note", category: "closing", group: "Insurance & Closing", required: false, conditional: "At closing" },
  { key: "deed_of_trust", label: "Deed of Trust / Mortgage", category: "closing", group: "Insurance & Closing", required: false, conditional: "At closing" },
  { key: "title_policy", label: "Title Insurance Policy", category: "third_party_title", group: "Insurance & Closing", required: false, conditional: "At closing" },
  { key: "personal_guarantee", label: "Personal Guarantee", category: "closing", group: "Insurance & Closing", required: false, conditional: "At closing" },
];

function getAllRequirements(loanType: string | null | undefined): DocRequirement[] {
  const all = [
    ...BORROWER_DOCS,
    ...ENTITY_DOCS,
    ...PROPERTY_DOCS,
    ...FIX_FLIP_DOCS,
    ...GUC_DOCS,
    ...BRIDGE_DOCS,
    ...DSCR_DOCS,
    ...THIRD_PARTY_DOCS,
    ...CLOSING_DOCS,
  ];

  return all.filter((doc) => {
    if (!doc.loanTypes) return true;
    if (!loanType) return false;
    return doc.loanTypes.includes(loanType);
  });
}

interface NeedsItem extends DocRequirement {
  status: "received" | "pending" | "missing";
  docCount: number;
}

export function DocumentNeedsList({
  dealId,
  loanType,
}: {
  dealId: string;
  loanType?: string | null;
}) {
  const [items, setItems] = useState<NeedsItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [collapsed, setCollapsed] = useState(false);

  const fetchAndBuild = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/documents?dealId=${dealId}`, {
        credentials: "include",
      });
      if (!res.ok) return;
      const json = await res.json();
      const docs: any[] = json.documents || [];

      const reqs = getAllRequirements(loanType);

      const built: NeedsItem[] = reqs.map((req) => {
        const matching = docs.filter((d) => d.category === req.category);
        return {
          ...req,
          status: matching.length > 0
            ? matching.some((d) => d.status === "pending") ? "pending" : "received"
            : "missing",
          docCount: matching.length,
        };
      });

      setItems(built);
    } catch {}
    setLoading(false);
  }, [dealId, loanType]);

  useEffect(() => {
    fetchAndBuild();
  }, [fetchAndBuild]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-6">
        <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
      </div>
    );
  }

  const totalRequired = items.filter((i) => i.required).length;
  const requiredReceived = items.filter((i) => i.required && i.status !== "missing").length;
  const requiredMissing = totalRequired - requiredReceived;

  // Group items
  const groups: Record<string, NeedsItem[]> = {};
  for (const item of items) {
    if (!groups[item.group]) groups[item.group] = [];
    groups[item.group].push(item);
  }

  return (
    <div className="rounded-lg border border-border bg-card">
      {/* Header */}
      <div
        className="flex items-center justify-between p-3 cursor-pointer"
        onClick={() => setCollapsed(!collapsed)}
      >
        <div className="flex items-center gap-3">
          <h3 className="text-sm font-semibold">Needs List</h3>
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="text-[10px] font-normal">
              {requiredReceived}/{totalRequired} required
            </Badge>
            {requiredMissing > 0 ? (
              <Badge className="bg-red-100 text-red-800 text-[10px]">
                {requiredMissing} missing
              </Badge>
            ) : (
              <Badge className="bg-green-100 text-green-800 text-[10px]">
                Complete
              </Badge>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="icon"
            className="h-6 w-6"
            onClick={(e) => { e.stopPropagation(); fetchAndBuild(); }}
          >
            <RefreshCw className="w-3 h-3" />
          </Button>
          {collapsed ? (
            <ChevronDown className="w-4 h-4 text-muted-foreground" />
          ) : (
            <ChevronUp className="w-4 h-4 text-muted-foreground" />
          )}
        </div>
      </div>

      {!collapsed && (
        <div className="border-t border-border">
          {/* Progress bar */}
          <div className="px-3 py-2">
            <div className="h-1.5 bg-muted rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all ${
                  requiredMissing === 0 ? "bg-green-500" : "bg-amber-500"
                }`}
                style={{ width: `${(requiredReceived / Math.max(totalRequired, 1)) * 100}%` }}
              />
            </div>
          </div>

          {/* Grouped items */}
          {Object.entries(groups).map(([groupName, groupItems]) => {
            const groupReceived = groupItems.filter(i => i.status !== "missing").length;
            const groupTotal = groupItems.length;
            return (
              <div key={groupName}>
                <div className="px-3 py-1.5 bg-muted/50 border-t border-border">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                      {groupName}
                    </span>
                    <span className="text-[10px] text-muted-foreground">
                      {groupReceived}/{groupTotal}
                    </span>
                  </div>
                </div>
                <div className="divide-y divide-border/50">
                  {groupItems.map((item) => (
                    <div
                      key={item.key}
                      className={`flex items-center gap-3 px-3 py-1.5 text-sm ${
                        item.status === "missing" && item.required ? "bg-red-500/5" : ""
                      }`}
                    >
                      {item.status === "received" ? (
                        <CheckCircle className="w-3.5 h-3.5 text-green-500 shrink-0" />
                      ) : item.status === "pending" ? (
                        <Clock className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                      ) : (
                        <Circle className="w-3.5 h-3.5 text-muted-foreground/30 shrink-0" />
                      )}

                      <div className="flex-1 min-w-0">
                        <span className={`text-xs ${item.status === "missing" ? "text-muted-foreground" : ""}`}>
                          {item.label}
                        </span>
                        {item.conditional && item.status === "missing" && (
                          <span className="text-[10px] text-muted-foreground/60 ml-1">
                            ({item.conditional})
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {item.currencyDays && item.status !== "missing" && (
                          <span className="text-[9px] text-muted-foreground">
                            {item.currencyDays}d max
                          </span>
                        )}
                        {item.docCount > 0 ? (
                          <span className="text-[10px] text-muted-foreground">
                            {item.docCount} file{item.docCount !== 1 ? "s" : ""}
                          </span>
                        ) : item.required ? (
                          <Badge className="bg-red-100 text-red-700 text-[9px] px-1 py-0">
                            Required
                          </Badge>
                        ) : (
                          <span className="text-[9px] text-muted-foreground/50">Optional</span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
