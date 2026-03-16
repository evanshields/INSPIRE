// ─── Vault Agent — Document Classifier (Stub) ───────────────────────────────
// Filename-based classification. The real AI classification (OCR + LLM)
// will plug into this same interface later.

export interface ClassificationResult {
  category: string;
  documentType: string;
  confidence: number; // 0-100
}

// Keyword patterns mapped to category + documentType
const PATTERNS: {
  keywords: string[];
  category: string;
  documentType: string;
  confidence: number;
}[] = [
  // Borrower Identity
  { keywords: ["driver", "license", "dl"], category: "borrower_identity", documentType: "drivers_license", confidence: 75 },
  { keywords: ["passport"], category: "borrower_identity", documentType: "passport", confidence: 90 },
  { keywords: ["state id", "government id", "photo id", "gov id"], category: "borrower_identity", documentType: "state_id", confidence: 70 },
  { keywords: ["green card", "permanent resident"], category: "borrower_identity", documentType: "green_card", confidence: 85 },

  // Borrower Entity
  { keywords: ["articles of organization", "articles of incorporation", "articles"], category: "borrower_entity", documentType: "articles_of_organization", confidence: 80 },
  { keywords: ["operating agreement", "llc agreement"], category: "borrower_entity", documentType: "operating_agreement", confidence: 85 },
  { keywords: ["good standing", "certificate of good"], category: "borrower_entity", documentType: "certificate_good_standing", confidence: 85 },
  { keywords: ["ein", "employer identification"], category: "borrower_entity", documentType: "ein_letter", confidence: 80 },
  { keywords: ["w-9", "w9"], category: "borrower_entity", documentType: "w9", confidence: 90 },

  // Borrower Financial
  { keywords: ["bank statement", "bank_statement", "checking", "savings"], category: "borrower_financial", documentType: "bank_statements", confidence: 75 },
  { keywords: ["financial statement", "pfs", "personal financial"], category: "borrower_financial", documentType: "pfs", confidence: 80 },
  { keywords: ["sreo", "schedule of real estate", "real estate owned"], category: "borrower_financial", documentType: "sreo", confidence: 85 },
  { keywords: ["tax return", "1040", "1120", "1065"], category: "borrower_financial", documentType: "tax_returns_personal", confidence: 70 },
  { keywords: ["proof of funds", "pof"], category: "borrower_financial", documentType: "proof_of_funds", confidence: 75 },

  // Property Acquisition
  { keywords: ["purchase contract", "purchase agreement", "contract"], category: "property_acquisition", documentType: "purchase_contract", confidence: 65 },
  { keywords: ["psa", "purchase and sale"], category: "property_acquisition", documentType: "psa", confidence: 80 },
  { keywords: ["assignment"], category: "property_acquisition", documentType: "assignment", confidence: 60 },

  // Property Construction
  { keywords: ["scope of work", "sow", "rehab budget"], category: "property_construction", documentType: "scope_of_work", confidence: 80 },
  { keywords: ["construction budget", "budget"], category: "property_construction", documentType: "construction_budget", confidence: 65 },
  { keywords: ["plans", "specs", "specifications", "blueprints"], category: "property_construction", documentType: "plans_specs", confidence: 60 },
  { keywords: ["permit"], category: "property_construction", documentType: "permits", confidence: 70 },
  { keywords: ["before photo", "property photo"], category: "property_construction", documentType: "before_photos", confidence: 60 },

  // Property Rental
  { keywords: ["lease", "rental agreement"], category: "property_rental", documentType: "lease", confidence: 75 },
  { keywords: ["rent roll"], category: "property_rental", documentType: "rent_roll", confidence: 85 },
  { keywords: ["tenant verification"], category: "property_rental", documentType: "tenant_verification", confidence: 80 },

  // Third Party Valuation
  { keywords: ["appraisal"], category: "third_party_valuation", documentType: "appraisal", confidence: 90 },
  { keywords: ["bpo", "broker price opinion"], category: "third_party_valuation", documentType: "bpo", confidence: 85 },
  { keywords: ["feasibility"], category: "third_party_valuation", documentType: "feasibility_study", confidence: 80 },

  // Third Party Title
  { keywords: ["title commitment", "title report"], category: "third_party_title", documentType: "title_commitment", confidence: 85 },
  { keywords: ["title policy", "title insurance"], category: "third_party_title", documentType: "title_policy", confidence: 80 },
  { keywords: ["survey"], category: "third_party_title", documentType: "survey", confidence: 70 },
  { keywords: ["payoff"], category: "third_party_title", documentType: "payoff_letter", confidence: 75 },

  // Third Party Other
  { keywords: ["flood"], category: "third_party_other", documentType: "flood_cert", confidence: 85 },
  { keywords: ["insurance binder", "binder"], category: "third_party_other", documentType: "insurance_binder", confidence: 70 },
  { keywords: ["insurance cert", "certificate of insurance", "coi"], category: "third_party_other", documentType: "insurance_certificate", confidence: 75 },
  { keywords: ["credit report", "credit pull"], category: "third_party_other", documentType: "credit_report", confidence: 85 },
  { keywords: ["background check", "background report"], category: "third_party_other", documentType: "background_check", confidence: 85 },

  // Closing
  { keywords: ["hud", "settlement statement", "closing statement"], category: "closing", documentType: "hud1", confidence: 80 },
  { keywords: ["closing disclosure", "cd"], category: "closing", documentType: "closing_disclosure", confidence: 75 },
  { keywords: ["promissory note", "executed note"], category: "closing", documentType: "note", confidence: 70 },
  { keywords: ["deed of trust", "mortgage", "dot"], category: "closing", documentType: "deed_of_trust", confidence: 70 },
  { keywords: ["closing instruction"], category: "closing", documentType: "closing_instructions", confidence: 75 },
  { keywords: ["cpl", "closing protection"], category: "closing", documentType: "cpl", confidence: 80 },
];

/**
 * Classify a document based on its filename.
 * Returns the best-matching category and type, or null if no match.
 */
export function classifyDocument(filename: string): ClassificationResult | null {
  const lower = filename.toLowerCase().replace(/[_\-\.]/g, " ");

  let bestMatch: ClassificationResult | null = null;
  let bestScore = 0;

  for (const pattern of PATTERNS) {
    for (const keyword of pattern.keywords) {
      if (lower.includes(keyword)) {
        // Longer keyword matches are more specific → higher priority
        const score = keyword.length * pattern.confidence;
        if (score > bestScore) {
          bestScore = score;
          bestMatch = {
            category: pattern.category,
            documentType: pattern.documentType,
            confidence: pattern.confidence,
          };
        }
      }
    }
  }

  return bestMatch;
}
