// ─── INSPIRE Pricing Engine ──────────────────────────────────────────────────
// Pure business logic: rate calculation for RTL and DSCR loan products.
// RTL uses USDV rate-adjustment system.
// DSCR uses Eastview price-based LLPA system (sheet dated 8/20/2026).
// No DB, no API — fully importable client-side.

import type { BorrowerTier, LoanType, TransactionType } from "./deal-sizing";

// ─── Types ───────────────────────────────────────────────────────────────────

export interface RTLPricingInput {
  loanType: "fix_and_flip" | "bridge" | "ground_up";
  borrowerTier: BorrowerTier;
  creditScore: number;
  ltv: number; // Actual LTV percentage (e.g., 75 = 75%)
  loanAmount: number;
  propertyType: string;
  transactionType: TransactionType;
}

export type DSCRPrepayTerm =
  | "none"
  | "1yr"
  | "2yr_stepdown"
  | "3yr_stepdown"
  | "5yr_stepdown"
  | "5yr_min_interest"
  | "7yr_stepdown"
  | "7yr_min_interest";

export interface DSCRPricingInput {
  creditScore: number;
  ltv: number;
  dscr: number;
  propertyType: string;
  loanAmount: number;
  prepayTerm: DSCRPrepayTerm;
  isInterestOnly: boolean;
  isCashOut: boolean;
  isPortfolio?: boolean;
}

export interface PricingAdjustment {
  factor: string;
  adjustment: number; // Price points for DSCR, rate bps for RTL
}

export interface PricingResult {
  rate: number;
  baseRate: number;
  points: number;
  lenderFee: number;
  totalOriginationCost: number;
  monthlyPayment: number;
  estimatedCashToClose: number;
  adjustments: PricingAdjustment[];
  // DSCR-specific
  exitPrice?: number;
  baseCoupon?: number;
  basePrice?: number;
  meetsMinPrice?: boolean;
}

// ─── Shared Helpers ─────────────────────────────────────────────────────────

interface Band {
  min: number;
  max: number;
  adj: number;
}

function findBandAdj(value: number, bands: Band[]): number {
  for (const b of bands) {
    if (value >= b.min && value < b.max) return b.adj;
  }
  return 0;
}

// ═══════════════════════════════════════════════════════════════════════════════
// RTL PRICING (Rate-adjustment system — USDV Underwriting Manual §11.1–11.3)
// ═══════════════════════════════════════════════════════════════════════════════

const RTL_BASE_RATES: Record<string, Record<BorrowerTier, number>> = {
  fix_and_flip: { "A+": 10.0, A: 10.5, B: 11.0, C: 12.0 },
  bridge: { "A+": 9.5, A: 10.0, B: 10.5, C: 11.5 },
  ground_up: { "A+": 10.5, A: 11.0, B: 11.5, C: 12.5 },
};

const RTL_CREDIT_ADJ: Band[] = [
  { min: 760, max: 851, adj: -0.25 },
  { min: 740, max: 760, adj: -0.125 },
  { min: 720, max: 740, adj: 0 },
  { min: 700, max: 720, adj: 0 },
  { min: 680, max: 700, adj: 0.25 },
  { min: 660, max: 680, adj: 0.5 },
  { min: 0, max: 660, adj: 0.75 },
];

const RTL_LTV_ADJ: Band[] = [
  { min: 0, max: 65, adj: -0.25 },
  { min: 65, max: 75, adj: 0 },
  { min: 75, max: 80, adj: 0.25 },
  { min: 80, max: 85, adj: 0.5 },
  { min: 85, max: 101, adj: 0.75 },
];

const RTL_SIZE_ADJ: Band[] = [
  { min: 0, max: 150_000, adj: 0.5 },
  { min: 150_000, max: 500_000, adj: 0 },
  { min: 500_000, max: 1_000_000, adj: -0.125 },
  { min: 1_000_000, max: 2_000_000, adj: -0.25 },
  { min: 2_000_000, max: Infinity, adj: 0.25 },
];

const RTL_PROPERTY_ADJ: Record<string, number> = {
  "Single Family": 0,
  Townhouse: 0,
  "Multi-Family (2-4 units)": 0.25,
  "2-4 Unit": 0.25,
  Condo: 0.25,
  "Multifamily (5+)": 0.5,
  "Mixed Use": 0.375,
  Commercial: 0.5,
  Land: 0.75,
};

const RTL_BASE_POINTS: Record<BorrowerTier, number> = {
  "A+": 1.5,
  A: 1.75,
  B: 2.0,
  C: 2.5,
};

const RTL_LENDER_FEE = 1_295;

export function calculateRTLPricing(input: RTLPricingInput): PricingResult {
  const adjustments: PricingAdjustment[] = [];

  const typeRates = RTL_BASE_RATES[input.loanType];
  const baseRate = typeRates?.[input.borrowerTier] ?? 11.0;
  let rate = baseRate;

  const creditAdj = findBandAdj(input.creditScore, RTL_CREDIT_ADJ);
  if (creditAdj !== 0) {
    adjustments.push({ factor: `Credit Score ${input.creditScore}`, adjustment: creditAdj });
    rate += creditAdj;
  }

  const ltvAdj = findBandAdj(input.ltv, RTL_LTV_ADJ);
  if (ltvAdj !== 0) {
    adjustments.push({ factor: `LTV ${input.ltv.toFixed(1)}%`, adjustment: ltvAdj });
    rate += ltvAdj;
  }

  const sizeAdj = findBandAdj(input.loanAmount, RTL_SIZE_ADJ);
  if (sizeAdj !== 0) {
    adjustments.push({ factor: `Loan Size $${(input.loanAmount / 1000).toFixed(0)}K`, adjustment: sizeAdj });
    rate += sizeAdj;
  }

  const propAdj = RTL_PROPERTY_ADJ[input.propertyType] ?? 0;
  if (propAdj !== 0) {
    adjustments.push({ factor: `Property: ${input.propertyType}`, adjustment: propAdj });
    rate += propAdj;
  }

  if (input.transactionType === "refinance_cash_out") {
    adjustments.push({ factor: "Cash-Out Refinance", adjustment: 0.25 });
    rate += 0.25;
  }

  rate = Math.max(rate, baseRate - 1.0);
  rate = Math.round(rate * 1000) / 1000;

  const points = RTL_BASE_POINTS[input.borrowerTier];
  const lenderFee = RTL_LENDER_FEE;
  const pointsDollars = (input.loanAmount * points) / 100;
  const totalOriginationCost = pointsDollars + lenderFee;
  const monthlyPayment = (input.loanAmount * rate) / 100 / 12;

  let estimatedCashToClose = totalOriginationCost;
  if (input.transactionType === "purchase" && input.ltv > 0) {
    const downPayment = input.loanAmount * ((100 - input.ltv) / input.ltv);
    estimatedCashToClose += downPayment;
  }

  return {
    rate,
    baseRate,
    points,
    lenderFee,
    totalOriginationCost,
    monthlyPayment: Math.round(monthlyPayment),
    estimatedCashToClose: Math.round(estimatedCashToClose),
    adjustments,
  };
}

// ═══════════════════════════════════════════════════════════════════════════════
// DSCR PRICING — Eastview Price-Based LLPA System
// Source: Eastview DSCR Pricing 8/20/2026
// ═══════════════════════════════════════════════════════════════════════════════

// ─── Rate Sheet: Coupon → Base Price (5/0 ARM, 30-day avg SOFR) ─────────────
// Prices interpolated from Eastview sheet; anchor: 7.250% = 103.051
const DSCR_RATE_SHEET: Array<{ coupon: number; price: number }> = [
  { coupon: 8.375, price: 106.426 },
  { coupon: 8.250, price: 106.051 },
  { coupon: 8.125, price: 105.676 },
  { coupon: 8.000, price: 105.301 },
  { coupon: 7.875, price: 104.926 },
  { coupon: 7.750, price: 104.551 },
  { coupon: 7.625, price: 104.176 },
  { coupon: 7.500, price: 103.801 },
  { coupon: 7.375, price: 103.426 },
  { coupon: 7.250, price: 103.051 },
  { coupon: 7.125, price: 102.676 },
  { coupon: 7.000, price: 102.301 },
  { coupon: 6.875, price: 101.926 },
  { coupon: 6.750, price: 101.551 },
  { coupon: 6.625, price: 101.176 },
  { coupon: 6.500, price: 100.801 },
  { coupon: 6.375, price: 100.426 },
  { coupon: 6.250, price: 100.051 },
  { coupon: 6.125, price: 99.676 },
  { coupon: 6.000, price: 99.301 },
  { coupon: 5.875, price: 98.926 },
  { coupon: 5.750, price: 98.551 },
  { coupon: 5.625, price: 98.176 },
];

// Program limits
const DSCR_MIN_LOAN = 100_000;
const DSCR_MAX_LOAN = 3_000_000;
const DSCR_MIN_PRICE = 98.500;
const DSCR_LENDER_FEE = 1_495;
const DSCR_BASE_POINTS = 1.0;

// Default base coupon for pricing (mid-range starting point)
const DSCR_DEFAULT_COUPON = 7.000;

// ─── LTV Tiers ──────────────────────────────────────────────────────────────
const LTV_TIERS = [50, 55, 60, 65, 70, 75, 80] as const;

/** Find the LTV tier index (0-6). Clamps to nearest tier. */
function ltvTierIndex(ltv: number): number {
  if (ltv <= 50) return 0;
  if (ltv <= 52.5) return 0;
  if (ltv <= 57.5) return 1;
  if (ltv <= 62.5) return 2;
  if (ltv <= 67.5) return 3;
  if (ltv <= 72.5) return 4;
  if (ltv <= 77.5) return 5;
  return 6;
}

// ─── FICO × LTV LLPA Table ─────────────────────────────────────────────────
// Source: Eastview DSCR sheet + USDV Underwriting Manual §11.4
// Positive = price credit (better pricing), Negative = price hit
// Columns: [50%, 55%, 60%, 65%, 70%, 75%, 80%]
type LLPARow = [number, number, number, number, number, number, number];
type NullableLLPARow = [
  number | null, number | null, number | null, number | null,
  number | null, number | null, number | null,
];

const FICO_LLPA: Record<string, NullableLLPARow> = {
  "780+":    [1.000, 0.875, 0.750, 0.625, 0.500, 0.375, 0.125],
  "760-779": [0.875, 0.750, 0.625, 0.500, 0.375, 0.250, 0.000],
  "740-759": [0.750, 0.625, 0.500, 0.375, 0.250, 0.125, -0.125],
  "720-739": [0.675, 0.500, 0.375, 0.250, 0.125, 0.000, -0.250],
  "700-719": [0.500, 0.375, 0.250, 0.125, 0.000, -0.250, -0.500],
  "680-699": [0.375, 0.250, 0.125, -0.250, -0.750, -1.000, null],
  "660-679": [0.000, -0.375, -0.625, -1.125, -1.850, null, null],
  "640-659": [null, null, null, null, null, null, null],
  "FN":      [-0.375, -0.625, -1.000, -1.500, -2.750, null, null],
};

function ficoBucket(score: number): string {
  if (score >= 780) return "780+";
  if (score >= 760) return "760-779";
  if (score >= 740) return "740-759";
  if (score >= 720) return "720-739";
  if (score >= 700) return "700-719";
  if (score >= 680) return "680-699";
  if (score >= 660) return "660-679";
  if (score >= 640) return "640-659";
  return "640-659"; // Below 640 — will be N/A
}

// ─── DSCR Ratio × LTV LLPA Table ───────────────────────────────────────────
// Source: Eastview DSCR sheet §11.5
const DSCR_RATIO_LLPA: Record<string, NullableLLPARow> = {
  "below_1.00": [null, null, null, null, null, null, null],
  "1.00-1.10":  [0.000, 0.000, 0.000, 0.000, -0.125, -0.250, -0.375],
  "1.10-1.15":  [0.000, 0.000, 0.000, 0.000, 0.000, 0.000, 0.000],
  "1.15+":      [0.500, 0.500, 0.500, 0.500, 0.500, 0.500, 0.500],
};

function dscrBucket(dscr: number): string {
  if (dscr < 1.00) return "below_1.00";
  if (dscr < 1.10) return "1.00-1.10";
  if (dscr < 1.15) return "1.10-1.15";
  return "1.15+";
}

// ─── Loan Size × LTV LLPA Table ────────────────────────────────────────────
// Source: Eastview DSCR sheet §11.6
const SIZE_LLPA: Record<string, NullableLLPARow> = {
  "small":  [0.000, 0.000, 0.000, 0.000, -0.250, -0.500, -1.000],
  "normal": [0.000, 0.000, 0.000, 0.000, 0.000, 0.000, 0.000],
  "large":  [-0.500, -0.500, -0.750, -1.750, -2.000, -3.000, null],
};

function sizeBucket(amount: number): string {
  if (amount <= 150_000) return "small";
  if (amount > 2_000_000) return "large";
  return "normal";
}

// ─── Property Type × LTV LLPA Table ────────────────────────────────────────
// Source: Eastview DSCR sheet §11.7
const PROPERTY_LLPA: Record<string, NullableLLPARow> = {
  "sfr":          [0.000, 0.000, 0.000, 0.000, 0.000, 0.000, 0.000],
  "condo_w":      [0.000, 0.000, 0.000, 0.000, -0.250, -0.500, -1.000],
  "condo_nw":     [-0.500, -0.500, -0.500, -0.500, -0.500, null, null],
  "2-4_unit":     [0.000, 0.000, 0.000, 0.000, -0.250, -0.500, -1.000],
  "5-8_unit":     [-4.000, -4.250, -4.500, -5.375, -6.000, -7.500, null],
};

function propertyBucket(type: string): string {
  const t = type.toLowerCase();
  if (t.includes("non-warrantable") || t.includes("nonwarrantable") || t.includes("condo (nw)"))
    return "condo_nw";
  if (t.includes("5-") || t.includes("5+") || t.includes("multifamily (5") || t.includes("5-8") || t.includes("5-9"))
    return "5-8_unit";
  if (t.includes("2-4") || t.includes("multi-family (2") || t.includes("duplex") || t.includes("triplex") || t.includes("quadplex"))
    return "2-4_unit";
  if (t.includes("condo"))
    return "condo_w";
  return "sfr"; // SFR, Townhouse, default
}

// ─── Cash-Out Refinance × LTV LLPA ─────────────────────────────────────────
// Source: Eastview DSCR sheet §11.8
const CASHOUT_LLPA: LLPARow = [0.000, 0.000, 0.000, -0.250, -0.375, -0.375, -6.000];

// ─── Interest-Only × LTV LLPA ──────────────────────────────────────────────
// Source: Eastview DSCR sheet §11.9
const IO_LLPA: LLPARow = [0.000, 0.000, 0.000, 0.000, -0.250, -0.375, -0.750];

// ─── Prepayment Penalty LLPAs (flat across all LTVs) ───────────────────────
// Source: Eastview DSCR Pricing 8/20/2026
const PREPAY_LLPA: Record<DSCRPrepayTerm, number> = {
  "7yr_min_interest": 2.000,
  "7yr_stepdown":     1.750,
  "5yr_min_interest": 0.750,
  "5yr_stepdown":     0.500,
  "3yr_stepdown":     0.000,
  "2yr_stepdown":    -1.000,
  "1yr":             -2.000,
  "none":            -4.000,
};

// ─── Cross-Collateralized Portfolio × LTV LLPA ─────────────────────────────
// Source: Eastview DSCR sheet §11.11
const PORTFOLIO_LLPA: LLPARow = [-0.125, -0.125, -0.125, -0.125, -0.250, -0.250, -0.500];

// ─── 2D LLPA Lookup ─────────────────────────────────────────────────────────

function lookup2D(row: NullableLLPARow, ltvIdx: number): number | null {
  return row[ltvIdx] ?? null;
}

// ─── Price ↔ Coupon Conversion ──────────────────────────────────────────────

/** Given a target exit price, find the highest coupon (lowest rate) where
 *  base_price + totalLLPA >= minPrice. Returns the coupon rate. */
function priceToCoupon(exitPrice: number): number {
  // Walk the rate sheet from lowest coupon (lowest price) to highest
  // Find the highest coupon where exit price still meets minimum
  for (let i = DSCR_RATE_SHEET.length - 1; i >= 0; i--) {
    if (exitPrice >= DSCR_MIN_PRICE) {
      return DSCR_RATE_SHEET[i].coupon;
    }
  }
  return DSCR_RATE_SHEET[0].coupon; // Fallback to highest coupon
}

/** Given a total LLPA sum, find the best (lowest) coupon rate where
 *  base_price + llpaSum >= DSCR_MIN_PRICE */
function findBestCoupon(llpaSum: number): {
  coupon: number;
  basePrice: number;
  exitPrice: number;
} {
  // Start from lowest coupon (cheapest rate) and work up
  // We want the lowest rate where the exit price is still viable
  for (let i = DSCR_RATE_SHEET.length - 1; i >= 0; i--) {
    const entry = DSCR_RATE_SHEET[i];
    const exitPrice = entry.price + llpaSum;
    if (exitPrice >= DSCR_MIN_PRICE) {
      return { coupon: entry.coupon, basePrice: entry.price, exitPrice };
    }
  }
  // If nothing meets min price, return highest coupon
  const top = DSCR_RATE_SHEET[0];
  return {
    coupon: top.coupon,
    basePrice: top.price,
    exitPrice: top.price + llpaSum,
  };
}

// ─── DSCR Pricing Calculator ────────────────────────────────────────────────

export function calculateDSCRPricing(input: DSCRPricingInput): PricingResult {
  const adjustments: PricingAdjustment[] = [];
  const ltvIdx = ltvTierIndex(input.ltv);
  let totalLLPA = 0;

  // FICO LLPA
  const ficoBkt = ficoBucket(input.creditScore);
  const ficoRow = FICO_LLPA[ficoBkt];
  if (ficoRow) {
    const ficoAdj = lookup2D(ficoRow, ltvIdx);
    if (ficoAdj === null) {
      // Ineligible at this FICO/LTV combo — still compute but flag it
      adjustments.push({
        factor: `FICO ${input.creditScore} (${ficoBkt}) — ineligible at ${LTV_TIERS[ltvIdx]}% LTV`,
        adjustment: -5.000,
      });
      totalLLPA += -5.000;
    } else if (ficoAdj !== 0) {
      adjustments.push({
        factor: `FICO ${input.creditScore} (${ficoBkt}) @ ${LTV_TIERS[ltvIdx]}% LTV`,
        adjustment: ficoAdj,
      });
      totalLLPA += ficoAdj;
    }
  }

  // DSCR Ratio LLPA
  const dscrBkt = dscrBucket(input.dscr);
  const dscrRow = DSCR_RATIO_LLPA[dscrBkt];
  if (dscrRow) {
    const dscrAdj = lookup2D(dscrRow, ltvIdx);
    if (dscrAdj === null) {
      adjustments.push({
        factor: `DSCR ${input.dscr.toFixed(2)}x — ineligible`,
        adjustment: -10.000,
      });
      totalLLPA += -10.000;
    } else if (dscrAdj !== 0) {
      adjustments.push({
        factor: `DSCR ${input.dscr.toFixed(2)}x (${dscrBkt})`,
        adjustment: dscrAdj,
      });
      totalLLPA += dscrAdj;
    }
  }

  // Loan Size LLPA
  const szBkt = sizeBucket(input.loanAmount);
  const szRow = SIZE_LLPA[szBkt];
  if (szRow) {
    const szAdj = lookup2D(szRow, ltvIdx);
    if (szAdj === null) {
      adjustments.push({
        factor: `Loan $${(input.loanAmount / 1000).toFixed(0)}K — ineligible at this LTV`,
        adjustment: -5.000,
      });
      totalLLPA += -5.000;
    } else if (szAdj !== 0) {
      adjustments.push({
        factor: `Loan Size $${(input.loanAmount / 1000).toFixed(0)}K`,
        adjustment: szAdj,
      });
      totalLLPA += szAdj;
    }
  }

  // Property Type LLPA
  const propBkt = propertyBucket(input.propertyType);
  const propRow = PROPERTY_LLPA[propBkt];
  if (propRow) {
    const propAdj = lookup2D(propRow, ltvIdx);
    if (propAdj === null) {
      adjustments.push({
        factor: `Property: ${input.propertyType} — ineligible at this LTV`,
        adjustment: -5.000,
      });
      totalLLPA += -5.000;
    } else if (propAdj !== 0) {
      adjustments.push({
        factor: `Property: ${input.propertyType}`,
        adjustment: propAdj,
      });
      totalLLPA += propAdj;
    }
  }

  // Prepayment Penalty LLPA (flat across LTV)
  const prepayAdj = PREPAY_LLPA[input.prepayTerm] ?? 0;
  if (prepayAdj !== 0) {
    adjustments.push({
      factor: `Prepay: ${input.prepayTerm}`,
      adjustment: prepayAdj,
    });
    totalLLPA += prepayAdj;
  }

  // Interest-Only LLPA
  if (input.isInterestOnly) {
    const ioAdj = IO_LLPA[ltvIdx];
    if (ioAdj !== 0) {
      adjustments.push({ factor: "Interest Only", adjustment: ioAdj });
      totalLLPA += ioAdj;
    }
  }

  // Cash-Out LLPA
  if (input.isCashOut) {
    const coAdj = CASHOUT_LLPA[ltvIdx];
    if (coAdj !== 0) {
      adjustments.push({ factor: "Cash-Out Refinance", adjustment: coAdj });
      totalLLPA += coAdj;
    }
  }

  // Cross-Collateralized Portfolio LLPA
  if (input.isPortfolio) {
    const portAdj = PORTFOLIO_LLPA[ltvIdx];
    if (portAdj !== 0) {
      adjustments.push({ factor: "Cross-Collateralized Portfolio", adjustment: portAdj });
      totalLLPA += portAdj;
    }
  }

  // Find the best coupon rate given total LLPAs
  const { coupon, basePrice, exitPrice } = findBestCoupon(totalLLPA);
  const meetsMinPrice = exitPrice >= DSCR_MIN_PRICE;

  // Use the default coupon as the "base" for display purposes
  const defaultEntry = DSCR_RATE_SHEET.find(
    (e) => e.coupon === DSCR_DEFAULT_COUPON
  );
  const baseCoupon = DSCR_DEFAULT_COUPON;

  const rate = coupon;
  const points = DSCR_BASE_POINTS;
  const lenderFee = DSCR_LENDER_FEE;
  const pointsDollars = (input.loanAmount * points) / 100;
  const totalOriginationCost = pointsDollars + lenderFee;

  // Monthly payment: I/O = principal × rate / 12
  const monthlyPayment = (input.loanAmount * rate) / 100 / 12;

  // Cash to close estimate
  let estimatedCashToClose = totalOriginationCost;
  if (!input.isCashOut && input.ltv > 0) {
    const downPayment = input.loanAmount * ((100 - input.ltv) / input.ltv);
    estimatedCashToClose += downPayment;
  }

  return {
    rate,
    baseRate: baseCoupon,
    points,
    lenderFee,
    totalOriginationCost,
    monthlyPayment: Math.round(monthlyPayment),
    estimatedCashToClose: Math.round(estimatedCashToClose),
    adjustments,
    exitPrice: Math.round(exitPrice * 1000) / 1000,
    baseCoupon,
    basePrice: defaultEntry?.price,
    meetsMinPrice,
  };
}

// ─── Unified Dispatcher ─────────────────────────────────────────────────────

export function calculatePricing(
  loanType: LoanType,
  input: RTLPricingInput | DSCRPricingInput
): PricingResult {
  if (loanType === "dscr_rental") {
    return calculateDSCRPricing(input as DSCRPricingInput);
  }
  return calculateRTLPricing(input as RTLPricingInput);
}
