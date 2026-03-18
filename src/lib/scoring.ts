// ========================================
// Auto-Scoring Engine for Pre-Approval Decisions
// Ported from Replit borrow.usdvcapital.com
// ========================================

interface ScoringInput {
  loanDetails?: {
    loanType?: string;
    propertyType?: string;
  } | null;
  propertyInfo?: {
    purchasePrice?: string;
    currentValue?: string;
    requestedLoanAmount?: string;
    monthlyRentalIncome?: string;
    annualPropertyTaxes?: string;
    annualHazardInsurance?: string;
    monthlyHoaFees?: string;
  } | null;
  assets?: {
    liquidAssets?: string;
  } | null;
  guarantors?: Array<{
    creditScoreRange?: string;
    experienceLevel?: string;
  }> | null;
}

interface ScoringResult {
  decision: "preliminarily_approved" | "needs_review" | "outside_programs";
  score: number;
  reasons: string[];
}

function parseCurrency(val: string | undefined | null): number {
  if (!val) return 0;
  return parseInt(val.replace(/[^0-9]/g, "")) || 0;
}

export function scoreApplication(data: ScoringInput): ScoringResult {
  let score = 0;
  const reasons: string[] = [];

  const loanDetails = data.loanDetails;
  const propertyInfo = data.propertyInfo;
  const assets = data.assets;
  const guarantors = data.guarantors;

  const purchasePrice = parseCurrency(propertyInfo?.purchasePrice);
  const currentValue = parseCurrency(propertyInfo?.currentValue);
  const requestedLoanAmount = parseCurrency(propertyInfo?.requestedLoanAmount);
  const liquidAssets = parseCurrency(assets?.liquidAssets);
  const monthlyRentalIncome = parseCurrency(propertyInfo?.monthlyRentalIncome);
  const annualPropertyTaxes = parseCurrency(propertyInfo?.annualPropertyTaxes);
  const annualHazardInsurance = parseCurrency(propertyInfo?.annualHazardInsurance);
  const monthlyHoaFees = parseCurrency(propertyInfo?.monthlyHoaFees);

  const loanAmount = requestedLoanAmount > 0 ? requestedLoanAmount : purchasePrice;

  // 1. Loan Amount: 20 pts if $150K–$10M
  if (loanAmount >= 150000 && loanAmount <= 10000000) {
    score += 20;
    reasons.push("Loan amount within program range");
  } else {
    reasons.push("Loan amount outside $150K-$10M program range");
  }

  // 2. LTV: 20 pts if ≤80%, 10 pts if ≤85%
  const ltv = currentValue > 0 ? (loanAmount / currentValue) * 100 : 100;
  if (ltv <= 80) {
    score += 20;
    reasons.push(`LTV ${ltv.toFixed(1)}% within acceptable range`);
  } else if (ltv <= 85) {
    score += 10;
    reasons.push(`LTV ${ltv.toFixed(1)}% slightly elevated`);
  } else {
    reasons.push(`LTV ${ltv.toFixed(1)}% exceeds guidelines`);
  }

  // 3. Liquid Assets: 20 pts if ≥10% of loan, 10 pts if ≥7.5%
  const requiredLiquidity = loanAmount * 0.1;
  if (liquidAssets >= requiredLiquidity) {
    score += 20;
    reasons.push("Sufficient liquid assets");
  } else if (liquidAssets >= requiredLiquidity * 0.75) {
    score += 10;
    reasons.push("Liquid assets slightly below recommended");
  } else {
    reasons.push("Insufficient liquid assets for loan size");
  }

  // 4. Credit Score: 20 (740+), 15 (700-739), 10 (660-699), 5 (620-659)
  const primaryGuarantor = guarantors?.[0];
  if (primaryGuarantor) {
    const creditRange = primaryGuarantor.creditScoreRange;
    if (creditRange === "780+" || creditRange === "740-779") {
      score += 20;
      reasons.push("Excellent credit profile");
    } else if (creditRange === "700-739") {
      score += 15;
      reasons.push("Good credit profile");
    } else if (creditRange === "660-699") {
      score += 10;
      reasons.push("Acceptable credit profile");
    } else if (creditRange === "620-659") {
      score += 5;
      reasons.push("Credit score at program minimum");
    } else {
      reasons.push("Credit score below program minimum");
    }

    // 5. Experience: 20 (6+), 15 (3-5), 10 (1-2), 5 (first)
    const experience = primaryGuarantor.experienceLevel;
    if (experience === "10+ projects" || experience === "6-10 projects") {
      score += 20;
      reasons.push("Extensive real estate experience");
    } else if (experience === "3-5 projects") {
      score += 15;
      reasons.push("Solid real estate experience");
    } else if (experience === "1-2 projects") {
      score += 10;
      reasons.push("Some real estate experience");
    } else {
      score += 5;
      reasons.push("First-time investor (additional review needed)");
    }
  }

  // 6. DSCR bonus: 10 if ≥1.25, 5 if ≥1.1 (rental only)
  if (loanDetails?.loanType === "Rental DSCR" && monthlyRentalIncome > 0) {
    const monthlyExpenses =
      annualPropertyTaxes / 12 + annualHazardInsurance / 12 + monthlyHoaFees;
    const estimatedMortgage = (purchasePrice * 0.08) / 12;
    const totalMonthlyObligations = monthlyExpenses + estimatedMortgage;
    const dscr =
      totalMonthlyObligations > 0
        ? monthlyRentalIncome / totalMonthlyObligations
        : 0;

    if (dscr >= 1.25) {
      score += 10;
      reasons.push(`Strong DSCR of ${dscr.toFixed(2)}`);
    } else if (dscr >= 1.1) {
      score += 5;
      reasons.push(`Acceptable DSCR of ${dscr.toFixed(2)}`);
    } else if (dscr > 0) {
      reasons.push(`DSCR ${dscr.toFixed(2)} below threshold`);
    }
  }

  // Thresholds: ≥70 = approved, 40-69 = needs_review, <40 = outside_programs
  let decision: ScoringResult["decision"];
  if (score >= 70) {
    decision = "preliminarily_approved";
  } else if (score >= 40) {
    decision = "needs_review";
  } else {
    decision = "outside_programs";
  }

  return { decision, score, reasons };
}

// ─── Quick App Light Scoring ─────────────────────────────────────────────────
// Lighter version using only the data available from the Quick App form.
// Max 60 pts (no liquid assets data available at this stage).

interface QuickAppScoringInput {
  loanType?: string;
  propertyValue?: string;
  financingNeeded?: string;
  arv?: string;
  creditScoreRange?: string;
  experienceLevel?: string;
}

export function scoreQuickApp(data: QuickAppScoringInput): { decision: string; score: number } {
  let score = 0;

  const propertyValue = parseCurrency(data.propertyValue);
  const financingNeeded = parseCurrency(data.financingNeeded);
  const arv = parseCurrency(data.arv);
  const loanAmount = financingNeeded > 0 ? financingNeeded : propertyValue;

  // 1. Loan Amount: 20 pts if $150K–$10M
  if (loanAmount >= 150000 && loanAmount <= 10000000) {
    score += 20;
  }

  // 2. LTV: 20 pts if ≤80%, 10 pts if ≤85% (use ARV if available, else property value)
  const valueForLTV = arv > 0 ? arv : propertyValue;
  if (valueForLTV > 0) {
    const ltv = (loanAmount / valueForLTV) * 100;
    if (ltv <= 80) score += 20;
    else if (ltv <= 85) score += 10;
  }

  // 3. Credit Score: 20 (740+), 15 (700-739), 10 (660-699), 5 (620-659)
  const credit = data.creditScoreRange;
  if (credit === "780+" || credit === "740-779") score += 20;
  else if (credit === "700-739") score += 15;
  else if (credit === "660-699") score += 10;
  else if (credit === "620-659") score += 5;

  // 4. Experience: 20 (6+), 15 (3-5), 10 (1-2), 5 (first)
  const exp = data.experienceLevel;
  if (exp === "10+" || exp === "6-10") score += 20;
  else if (exp === "3-5") score += 15;
  else if (exp === "1-2") score += 10;
  else if (exp === "0") score += 5;

  // Thresholds (adjusted for max 80 pts): ≥50 = pre-qualified, 25-49 = needs_review, <25 = outside
  let decision: string;
  if (score >= 50) {
    decision = "pre_qualified";
  } else if (score >= 25) {
    decision = "needs_review";
  } else {
    decision = "outside_programs";
  }

  return { decision, score };
}
