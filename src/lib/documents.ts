// ─── INSPIRE Document Management Constants & Helpers ─────────────────────────

export const DOCUMENT_CATEGORIES = [
  { value: "borrower_entity", label: "Entity Documents", folder: "01_Borrower_Docs" },
  { value: "borrower_identity", label: "Identity Documents", folder: "01_Borrower_Docs" },
  { value: "borrower_financial", label: "Financial Documents", folder: "01_Borrower_Docs" },
  { value: "property_acquisition", label: "Property Acquisition", folder: "02_Property_Docs" },
  { value: "property_construction", label: "Construction / SOW", folder: "02_Property_Docs" },
  { value: "property_rental", label: "Rental / Lease Documents", folder: "02_Property_Docs" },
  { value: "third_party_valuation", label: "Valuation Reports", folder: "03_Third_Party_Reports" },
  { value: "third_party_title", label: "Title & Survey", folder: "03_Third_Party_Reports" },
  { value: "third_party_other", label: "Other Third-Party", folder: "03_Third_Party_Reports" },
  { value: "closing", label: "Closing Documents", folder: "04_Closing_Docs" },
] as const;

export type DocumentCategory = (typeof DOCUMENT_CATEGORIES)[number]["value"];

export const CATEGORY_LABELS: Record<string, string> = Object.fromEntries(
  DOCUMENT_CATEGORIES.map((c) => [c.value, c.label])
);

export const CATEGORY_TO_FOLDER: Record<string, string> = Object.fromEntries(
  DOCUMENT_CATEGORIES.map((c) => [c.value, c.folder])
);

export const DOCUMENT_TYPES: Record<string, { value: string; label: string }[]> = {
  borrower_entity: [
    { value: "articles_of_organization", label: "Articles of Organization" },
    { value: "operating_agreement", label: "Operating Agreement" },
    { value: "certificate_good_standing", label: "Certificate of Good Standing" },
    { value: "ein_letter", label: "EIN Letter" },
    { value: "w9", label: "W-9" },
    { value: "business_license", label: "Business License" },
  ],
  borrower_identity: [
    { value: "drivers_license", label: "Driver's License" },
    { value: "passport", label: "Passport" },
    { value: "state_id", label: "State ID" },
    { value: "green_card", label: "Green Card" },
  ],
  borrower_financial: [
    { value: "bank_statements", label: "Bank Statements" },
    { value: "pfs", label: "Personal Financial Statement" },
    { value: "sreo", label: "Schedule of Real Estate Owned" },
    { value: "tax_returns_personal", label: "Personal Tax Returns" },
    { value: "tax_returns_corporate", label: "Corporate Tax Returns" },
    { value: "proof_of_funds", label: "Proof of Funds" },
  ],
  property_acquisition: [
    { value: "purchase_contract", label: "Purchase Contract" },
    { value: "assignment", label: "Assignment Agreement" },
    { value: "psa", label: "Purchase & Sale Agreement" },
  ],
  property_construction: [
    { value: "scope_of_work", label: "Scope of Work" },
    { value: "construction_budget", label: "Construction Budget" },
    { value: "plans_specs", label: "Plans & Specifications" },
    { value: "permits", label: "Permits" },
    { value: "contractor_info", label: "Contractor Information" },
    { value: "before_photos", label: "Before Photos" },
  ],
  property_rental: [
    { value: "lease", label: "Lease Agreement" },
    { value: "rent_roll", label: "Rent Roll" },
    { value: "tenant_verification", label: "Tenant Verification Letter" },
    { value: "property_management", label: "Property Management Agreement" },
  ],
  third_party_valuation: [
    { value: "appraisal", label: "Appraisal" },
    { value: "bpo", label: "Broker Price Opinion" },
    { value: "feasibility_study", label: "Feasibility Study" },
    { value: "rent_range", label: "RentRange Report" },
  ],
  third_party_title: [
    { value: "title_commitment", label: "Title Commitment" },
    { value: "title_policy", label: "Title Policy" },
    { value: "survey", label: "Survey" },
    { value: "payoff_letter", label: "Payoff Letter" },
  ],
  third_party_other: [
    { value: "flood_cert", label: "Flood Certification" },
    { value: "insurance_binder", label: "Insurance Binder" },
    { value: "insurance_certificate", label: "Insurance Certificate" },
    { value: "tax_certificate", label: "Tax Certificate" },
    { value: "credit_report", label: "Credit Report" },
    { value: "credit_report_trimerge", label: "Tri-Merge Credit Report" },
    { value: "background_check", label: "Background Check" },
    { value: "criminal_background", label: "Criminal Background Check" },
    { value: "ofac_screening", label: "OFAC Screening Report" },
  ],
  closing: [
    { value: "hud1", label: "HUD-1 / Closing Statement" },
    { value: "closing_disclosure", label: "Closing Disclosure" },
    { value: "note", label: "Executed Note" },
    { value: "deed_of_trust", label: "Deed of Trust / Mortgage" },
    { value: "closing_instructions", label: "Closing Instructions" },
    { value: "cpl", label: "Closing Protection Letter" },
    { value: "personal_guarantee", label: "Personal Guarantee" },
  ],
};

// ─── File Validation ─────────────────────────────────────────────────────────

export const ACCEPTED_MIME_TYPES = new Set([
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/heic",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
]);

export const ACCEPTED_EXTENSIONS = new Set([
  ".pdf", ".jpg", ".jpeg", ".png", ".webp", ".heic",
  ".doc", ".docx", ".xls", ".xlsx",
]);

export const MAX_FILE_SIZE = 50 * 1024 * 1024; // 50MB

export function validateFile(file: { name: string; size: number; type: string }): string | null {
  if (file.size > MAX_FILE_SIZE) {
    return `File too large (${(file.size / 1024 / 1024).toFixed(1)}MB). Maximum is 50MB.`;
  }
  const ext = "." + file.name.split(".").pop()?.toLowerCase();
  if (!ACCEPTED_EXTENSIONS.has(ext) && !ACCEPTED_MIME_TYPES.has(file.type)) {
    return `File type not accepted. Allowed: PDF, JPG, PNG, DOC, DOCX, XLS, XLSX.`;
  }
  return null;
}

// ─── Filename Generation ─────────────────────────────────────────────────────

export function generateFilename(
  documentType: string,
  identifier: string,
  originalFilename: string
): string {
  const ext = originalFilename.includes(".")
    ? "." + originalFilename.split(".").pop()?.toLowerCase()
    : ".pdf";
  const date = new Date().toISOString().slice(0, 10);
  const cleanType = documentType
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase())
    .replace(/\s/g, "_");
  const cleanId = identifier.replace(/[^a-zA-Z0-9]/g, "_").slice(0, 30);
  return `${cleanType}_${cleanId}_${date}${ext}`;
}

// ─── Drive Subfolder Mapping ─────────────────────────────────────────────────

export const DRIVE_SUBFOLDERS = [
  "01_Borrower_Docs",
  "02_Property_Docs",
  "03_Third_Party_Reports",
  "04_Closing_Docs",
  "05_Internal",
] as const;

export function getSubfolderForCategory(category: string | null): string {
  if (!category) return "05_Internal";
  return CATEGORY_TO_FOLDER[category] || "05_Internal";
}
