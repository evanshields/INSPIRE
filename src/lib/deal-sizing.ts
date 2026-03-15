// ─── INSPIRE Deal Sizing Engine ──────────────────────────────────────────────
// Pure business logic: borrower classification, leverage limits, deal sizing,
// and DSCR calculations per USDV Capital underwriting guidelines.

// ─── Types ───────────────────────────────────────────────────────────────────

export type BorrowerTier = "A+" | "A" | "B" | "C";

export type LoanType = "fix_and_flip" | "bridge" | "ground_up" | "dscr_rental";

export type TransactionType =
  | "purchase"
  | "refinance_rate_term"
  | "refinance_cash_out";

export interface BorrowerClassification {
  tier: BorrowerTier;
  creditPoints: number;
  experiencePoints: number;
  totalPoints: number;
}

export interface LeverageLimits {
  maxLTV: number; // As percentage (e.g., 90 = 90%)
  maxLTC: number;
  maxLTARV: number;
}

export interface ReductionFactors {
  hpaDeclinePercent?: number; // 0-10 triggers -5%
  zhviRatio?: number; // 200-300% triggers -5%
  loanAmount?: number; // $2M-$3M triggers -5%
  isHeavyRehab?: boolean; // rehab > $50k AND > 100% of cost
  borrowerTier?: BorrowerTier; // affects heavy rehab penalty
  unitCount?: number; // 5-9 units triggers -5% to -10%
  isConstruction?: boolean; // affects multifamily penalty
}

export interface DealSizingInput {
  loanType: LoanType;
  transactionType: TransactionType;
  asIsValue: number;
  purchasePrice: number;
  rehabBudget: number;
  completedRehab?: number;
  arv: number;
  creditScore: number;
  experience36mo: number;
  reductionFactors?: ReductionFactors;
}

export interface DealSizingResult {
  borrower: BorrowerClassification;
  baseLimits: LeverageLimits;
  adjustedLimits: LeverageLimits;
  reductions: string[];

  maxLoanByLTV: number;
  maxLoanByLTC: number;
  maxLoanByLTARV: number;
  constrainingMetric: "LTV" | "LTC" | "LTARV";
  initialLoanAmount: number;
  rehabHoldback: number;
  totalLoanAmount: number;

  actualLTV: number;
  actualLTC: number;
  actualLTARV: number;

  costBasis: number;

  isEligible: boolean;
  ineligibilityReasons: string[];
}

export interface DSCRInput {
  qualifyingMonthlyRent: number;
  loanAmount: number;
  interestRate: number; // Annual rate as decimal (e.g., 0.08 for 8%)
  annualTaxes: number;
  annualInsurance: number;
  monthlyHOA: number;
  creditScore: number;
}

export interface DSCRResult {
  dscr: number;
  monthlyInterest: number;
  monthlyTaxes: number;
  monthlyInsurance: number;
  monthlyHOA: number;
  monthlyPITIA: number;
  qualifyingRent: number;
  minimumDSCR: number;
  meetsMinimum: boolean;
}

export interface DSCRLeverageInput {
  creditScore: number;
  transactionType: TransactionType;
  dscr: number;
  unitCount?: number;
  isForeignNational?: boolean;
  isSTR?: boolean; // Short-term rental (Airbnb/VRBO)
  isSection8?: boolean;
  isVacantRefi?: boolean;
  upb?: number; // Unpaid principal balance (loan amount)
}

export interface DSCRLeverageResult {
  baseLTV: number;
  adjustments: { reason: string; adjustment: number }[];
  maxLTV: number;
}

// ─── Borrower Classification ─────────────────────────────────────────────────

export function classifyBorrower(
  creditScore: number,
  experience36mo: number
): BorrowerClassification {
  // Credit points
  let creditPoints = 0;
  if (creditScore >= 700) creditPoints = 3;
  else if (creditScore >= 680) creditPoints = 1;

  // Experience points (deals in last 36 months)
  let experiencePoints = 1;
  if (experience36mo >= 10) experiencePoints = 7;
  else if (experience36mo >= 3) experiencePoints = 5;

  const totalPoints = creditPoints + experiencePoints;

  let tier: BorrowerTier = "C";
  if (totalPoints >= 7) tier = "A+";
  else if (totalPoints >= 5) tier = "A";
  else if (totalPoints >= 2) tier = "B";

  return { tier, creditPoints, experiencePoints, totalPoints };
}

// ─── Leverage Limit Tables ───────────────────────────────────────────────────

const RTL_LEVERAGE: Record<
  string,
  Record<BorrowerTier, LeverageLimits>
> = {
  // Fix & Flip — Purchase
  "fix_and_flip:purchase": {
    "A+": { maxLTV: 90, maxLTC: 90, maxLTARV: 75 },
    A: { maxLTV: 85, maxLTC: 85, maxLTARV: 70 },
    B: { maxLTV: 82.5, maxLTC: 82.5, maxLTARV: 65 },
    C: { maxLTV: 75, maxLTC: 75, maxLTARV: 60 },
  },
  // Fix & Flip — Rate & Term Refinance
  "fix_and_flip:refinance_rate_term": {
    "A+": { maxLTV: 75, maxLTC: 0, maxLTARV: 65 },
    A: { maxLTV: 72.5, maxLTC: 0, maxLTARV: 65 },
    B: { maxLTV: 70, maxLTC: 0, maxLTARV: 60 },
    C: { maxLTV: 60, maxLTC: 0, maxLTARV: 55 },
  },
  // Fix & Flip — Cash-Out Refinance
  "fix_and_flip:refinance_cash_out": {
    "A+": { maxLTV: 70, maxLTC: 0, maxLTARV: 65 },
    A: { maxLTV: 67.5, maxLTC: 0, maxLTARV: 65 },
    B: { maxLTV: 65, maxLTC: 0, maxLTARV: 60 },
    C: { maxLTV: 0, maxLTC: 0, maxLTARV: 0 }, // Not eligible
  },
  // Bridge — Purchase
  "bridge:purchase": {
    "A+": { maxLTV: 82.5, maxLTC: 82.5, maxLTARV: 0 },
    A: { maxLTV: 80, maxLTC: 80, maxLTARV: 0 },
    B: { maxLTV: 80, maxLTC: 80, maxLTARV: 0 },
    C: { maxLTV: 75, maxLTC: 75, maxLTARV: 0 },
  },
  // Bridge — Rate & Term Refinance
  "bridge:refinance_rate_term": {
    "A+": { maxLTV: 75, maxLTC: 0, maxLTARV: 0 },
    A: { maxLTV: 72.5, maxLTC: 0, maxLTARV: 0 },
    B: { maxLTV: 70, maxLTC: 0, maxLTARV: 0 },
    C: { maxLTV: 60, maxLTC: 0, maxLTARV: 0 },
  },
};

// Ground-Up — fixed limits (not tier-dependent)
const GROUND_UP_LIMITS: LeverageLimits = {
  maxLTV: 70,
  maxLTC: 85,
  maxLTARV: 67.5,
};

export function getLeverageLimits(
  tier: BorrowerTier,
  loanType: LoanType,
  transactionType: TransactionType
): LeverageLimits {
  if (loanType === "ground_up") {
    return { ...GROUND_UP_LIMITS };
  }

  if (loanType === "dscr_rental") {
    // DSCR uses a different leverage system (see getDSCRLeverage)
    return { maxLTV: 80, maxLTC: 0, maxLTARV: 0 };
  }

  const key = `${loanType}:${transactionType}`;
  const tierLimits = RTL_LEVERAGE[key];

  if (!tierLimits) {
    // Default to most conservative
    return { maxLTV: 65, maxLTC: 65, maxLTARV: 55 };
  }

  return { ...tierLimits[tier] };
}

// ─── Leverage Reductions ─────────────────────────────────────────────────────

export function applyLeverageReductions(
  limits: LeverageLimits,
  factors: ReductionFactors
): { adjusted: LeverageLimits; reductions: string[] } {
  const adjusted = { ...limits };
  const reductions: string[] = [];

  // HPA decline 0-10%
  if (
    factors.hpaDeclinePercent !== undefined &&
    factors.hpaDeclinePercent >= 0 &&
    factors.hpaDeclinePercent <= 10
  ) {
    adjusted.maxLTV -= 5;
    adjusted.maxLTC -= 5;
    adjusted.maxLTARV -= 5;
    reductions.push(`HPA decline ${factors.hpaDeclinePercent}%: -5%`);
  }

  // ZHVI ratio 200-300%
  if (
    factors.zhviRatio !== undefined &&
    factors.zhviRatio >= 200 &&
    factors.zhviRatio <= 300
  ) {
    adjusted.maxLTV -= 5;
    adjusted.maxLTC -= 5;
    adjusted.maxLTARV -= 5;
    reductions.push(`ZHVI ratio ${factors.zhviRatio}%: -5%`);
  }

  // Loan amount $2M-$3M
  if (
    factors.loanAmount !== undefined &&
    factors.loanAmount >= 2_000_000 &&
    factors.loanAmount <= 3_000_000
  ) {
    adjusted.maxLTV -= 5;
    adjusted.maxLTC -= 5;
    adjusted.maxLTARV -= 5;
    reductions.push("Loan amount $2M-$3M: -5%");
  }

  // Heavy rehab
  if (factors.isHeavyRehab) {
    const penalty = factors.borrowerTier === "C" ? 10 : 5;
    adjusted.maxLTV -= penalty;
    adjusted.maxLTC -= penalty;
    adjusted.maxLTARV -= penalty;
    reductions.push(
      `Heavy rehab (${factors.borrowerTier === "C" ? "Class C" : "Class A/B"}): -${penalty}%`
    );
  }

  // Small multifamily (5-9 units)
  if (
    factors.unitCount !== undefined &&
    factors.unitCount >= 5 &&
    factors.unitCount <= 9
  ) {
    const penalty = factors.isConstruction ? 10 : 5;
    adjusted.maxLTV -= penalty;
    adjusted.maxLTC -= penalty;
    adjusted.maxLTARV -= penalty;
    reductions.push(
      `Small multifamily ${factors.unitCount} units: -${penalty}%`
    );
  }

  // Floor at 0
  adjusted.maxLTV = Math.max(0, adjusted.maxLTV);
  adjusted.maxLTC = Math.max(0, adjusted.maxLTC);
  adjusted.maxLTARV = Math.max(0, adjusted.maxLTARV);

  return { adjusted, reductions };
}

// ─── Deal Sizing Calculator ──────────────────────────────────────────────────

export function sizeDeal(input: DealSizingInput): DealSizingResult {
  const borrower = classifyBorrower(input.creditScore, input.experience36mo);
  const baseLimits = getLeverageLimits(
    borrower.tier,
    input.loanType,
    input.transactionType
  );

  // Apply reductions
  const { adjusted: adjustedLimits, reductions } = applyLeverageReductions(
    baseLimits,
    {
      ...input.reductionFactors,
      borrowerTier: borrower.tier,
      isConstruction: input.loanType === "ground_up",
    }
  );

  // Eligibility checks
  const ineligibilityReasons: string[] = [];
  if (input.creditScore < 620) {
    ineligibilityReasons.push("Credit score below 620 minimum");
  }
  if (input.loanType === "ground_up" && input.experience36mo === 0) {
    ineligibilityReasons.push(
      "Zero experience not eligible for ground-up construction"
    );
  }
  if (input.creditScore < 660 && input.loanType !== "dscr_rental") {
    ineligibilityReasons.push("Credit score below 660 minimum for RTL loans");
  }
  if (input.creditScore < 680 && input.loanType === "dscr_rental") {
    ineligibilityReasons.push("Credit score below 680 minimum for DSCR loans");
  }

  // Cost basis
  const costBasis =
    input.transactionType === "purchase"
      ? input.purchasePrice
      : input.purchasePrice + (input.completedRehab || 0);

  // Three-way constraint
  const maxLoanByLTV =
    adjustedLimits.maxLTV > 0
      ? (input.asIsValue * adjustedLimits.maxLTV) / 100
      : Infinity;
  const maxLoanByLTC =
    adjustedLimits.maxLTC > 0
      ? (costBasis * adjustedLimits.maxLTC) / 100
      : Infinity;
  const maxLoanByLTARV =
    adjustedLimits.maxLTARV > 0
      ? (input.arv * adjustedLimits.maxLTARV) / 100
      : Infinity;

  let constrainingMetric: "LTV" | "LTC" | "LTARV" = "LTV";
  let initialLoanAmount = maxLoanByLTV;

  if (maxLoanByLTC < initialLoanAmount) {
    initialLoanAmount = maxLoanByLTC;
    constrainingMetric = "LTC";
  }
  if (maxLoanByLTARV < initialLoanAmount) {
    initialLoanAmount = maxLoanByLTARV;
    constrainingMetric = "LTARV";
  }

  // Handle Infinity (when limits are 0 / not applicable)
  if (!isFinite(initialLoanAmount)) {
    initialLoanAmount = 0;
  }

  // Rehab holdback (Fix & Flip and Ground-Up only)
  let rehabHoldback = 0;
  if (
    input.loanType === "fix_and_flip" ||
    input.loanType === "ground_up"
  ) {
    // Holdback = MIN(rehabBudget, 60% of total loan)
    // Solve: total = initial + holdback, holdback <= 0.6 * total
    // holdback <= 0.6 * (initial + holdback) → holdback <= 0.6*initial / 0.4
    const maxHoldback = (0.6 * initialLoanAmount) / 0.4;
    rehabHoldback = Math.min(input.rehabBudget, maxHoldback);
  }

  const totalLoanAmount = initialLoanAmount + rehabHoldback;

  // Program limits
  if (totalLoanAmount > 0) {
    if (totalLoanAmount < 100_000) {
      ineligibilityReasons.push("Loan amount below $100,000 minimum");
    }
    if (totalLoanAmount > 3_000_000) {
      ineligibilityReasons.push("Loan amount exceeds $3,000,000 maximum");
    }
  }

  // Actual ratios
  const actualLTV =
    input.asIsValue > 0 ? (initialLoanAmount / input.asIsValue) * 100 : 0;
  const actualLTC =
    costBasis > 0 ? (initialLoanAmount / costBasis) * 100 : 0;
  const actualLTARV =
    input.arv > 0 ? (totalLoanAmount / input.arv) * 100 : 0;

  // Leverage limit warnings
  if (adjustedLimits.maxLTV > 0 && actualLTV >= adjustedLimits.maxLTV) {
    ineligibilityReasons.push(
      `LTV at maximum: ${actualLTV.toFixed(1)}% (limit ${adjustedLimits.maxLTV.toFixed(1)}%)`
    );
  }
  if (adjustedLimits.maxLTC > 0 && actualLTC >= adjustedLimits.maxLTC) {
    ineligibilityReasons.push(
      `LTC at maximum: ${actualLTC.toFixed(1)}% (limit ${adjustedLimits.maxLTC.toFixed(1)}%)`
    );
  }
  if (adjustedLimits.maxLTARV > 0 && actualLTARV >= adjustedLimits.maxLTARV) {
    ineligibilityReasons.push(
      `LTARV at maximum: ${actualLTARV.toFixed(1)}% (limit ${adjustedLimits.maxLTARV.toFixed(1)}%)`
    );
  }

  return {
    borrower,
    baseLimits,
    adjustedLimits,
    reductions,
    maxLoanByLTV: isFinite(maxLoanByLTV) ? maxLoanByLTV : 0,
    maxLoanByLTC: isFinite(maxLoanByLTC) ? maxLoanByLTC : 0,
    maxLoanByLTARV: isFinite(maxLoanByLTARV) ? maxLoanByLTARV : 0,
    constrainingMetric,
    initialLoanAmount,
    rehabHoldback,
    totalLoanAmount,
    actualLTV,
    actualLTC,
    actualLTARV,
    costBasis,
    isEligible: ineligibilityReasons.length === 0,
    ineligibilityReasons,
  };
}

// ─── DSCR Calculator ─────────────────────────────────────────────────────────

export function calculateDSCR(input: DSCRInput): DSCRResult {
  const monthlyInterest = (input.loanAmount * input.interestRate) / 12;
  const monthlyTaxes = input.annualTaxes / 12;
  const monthlyInsurance = input.annualInsurance / 12;
  const monthlyHOA = input.monthlyHOA || 0;

  const monthlyPITIA =
    monthlyInterest + monthlyTaxes + monthlyInsurance + monthlyHOA;

  const dscr =
    monthlyPITIA > 0 ? input.qualifyingMonthlyRent / monthlyPITIA : 0;

  // Minimum DSCR based on credit score
  const minimumDSCR = input.creditScore >= 700 ? 1.0 : 1.2;

  return {
    dscr,
    monthlyInterest,
    monthlyTaxes,
    monthlyInsurance,
    monthlyHOA,
    monthlyPITIA,
    qualifyingRent: input.qualifyingMonthlyRent,
    minimumDSCR,
    meetsMinimum: dscr >= minimumDSCR,
  };
}

// ─── DSCR Leverage Calculator ────────────────────────────────────────────────

export function getDSCRLeverage(input: DSCRLeverageInput): DSCRLeverageResult {
  const adjustments: { reason: string; adjustment: number }[] = [];

  // Base LTV by credit score and transaction type
  let baseLTV: number;
  const is5Plus = (input.unitCount || 1) >= 5;
  const isFN = input.isForeignNational || false;

  if (isFN) {
    baseLTV =
      input.transactionType === "refinance_cash_out" ? 60 : 65;
  } else if (is5Plus) {
    baseLTV =
      input.transactionType === "refinance_cash_out"
        ? 70
        : input.transactionType === "refinance_rate_term"
          ? 70
          : 75;
  } else if (input.creditScore >= 720) {
    baseLTV =
      input.transactionType === "refinance_cash_out" ? 75 : 80;
  } else if (input.creditScore >= 700) {
    baseLTV =
      input.transactionType === "refinance_cash_out" ? 70 : 75;
  } else {
    // 680-699
    baseLTV =
      input.transactionType === "refinance_cash_out" ? 70 : 75;
  }

  let maxLTV = baseLTV;

  // Positive adjustments
  if (
    input.creditScore >= 700 &&
    input.creditScore < 720 &&
    input.dscr > 1.2
  ) {
    adjustments.push({ reason: "700-719 FICO with >1.20x DSCR", adjustment: 5 });
    maxLTV += 5;
  }
  if (isFN && input.dscr > 1.3) {
    adjustments.push({
      reason: "Foreign National with >1.30x DSCR",
      adjustment: 5,
    });
    maxLTV += 5;
  }

  // Negative adjustments
  if (input.isSTR) {
    adjustments.push({ reason: "Short-term rental (STR)", adjustment: -5 });
    maxLTV -= 5;
  }
  if (input.isSection8) {
    adjustments.push({ reason: "Section 8 / Subsidized", adjustment: -5 });
    maxLTV -= 5;
  }
  if (input.isVacantRefi) {
    adjustments.push({ reason: "Vacant refinance", adjustment: -5 });
    maxLTV -= 5;
  }
  if (input.upb && input.upb > 1_000_000) {
    adjustments.push({ reason: "Luxury (>$1M UPB)", adjustment: -10 });
    maxLTV -= 10;
  }

  maxLTV = Math.max(0, maxLTV);

  return { baseLTV, adjustments, maxLTV };
}

// ─── Utility: Format Currency ────────────────────────────────────────────────

export function formatCurrency(n: number): string {
  if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(2)}M`;
  if (n >= 1_000) return `$${(n / 1_000).toFixed(0)}K`;
  return `$${n.toLocaleString()}`;
}

export function formatPercent(n: number, decimals = 1): string {
  return `${n.toFixed(decimals)}%`;
}
