"use client";

import {
  classifyBorrower,
} from "@/lib/deal-sizing";
import {
  calculateRTLPricing,
  calculateDSCRPricing,
  type PricingResult,
  type RTLPricingInput,
  type DSCRPricingInput,
} from "@/lib/pricing";
import { extractSizingInputs } from "./deal-sizing-card";

// ─── Suggested Rate Card ─────────────────────────────────────────────────────

export function SuggestedRateCard({
  app,
  appType,
}: {
  app: any;
  appType: string;
}) {
  const inputs = extractSizingInputs(app, appType);
  const hasData =
    inputs.creditScore > 0 &&
    (inputs.asIsValue > 0 || inputs.purchasePrice > 0);

  if (!hasData) {
    return (
      <div className="rounded-lg border border-border p-6 text-center text-muted-foreground text-sm">
        Add borrower credit score and property values to see suggested pricing
      </div>
    );
  }

  const borrower = classifyBorrower(inputs.creditScore, inputs.experience36mo);
  const loanAmount =
    inputs.requestedLoanAmount ||
    (inputs.asIsValue || inputs.purchasePrice) * 0.75;
  const ltv =
    inputs.asIsValue > 0
      ? (loanAmount / inputs.asIsValue) * 100
      : inputs.purchasePrice > 0
        ? (loanAmount / inputs.purchasePrice) * 100
        : 75;

  let pricing: PricingResult | null = null;
  const isDSCR = inputs.loanType === "dscr_rental";

  if (isDSCR) {
    const pitia =
      (loanAmount * 0.08) / 12 +
      inputs.annualTaxes / 12 +
      inputs.annualInsurance / 12 +
      inputs.monthlyHOA;
    const dscr =
      inputs.monthlyRent > 0 && pitia > 0
        ? inputs.monthlyRent / pitia
        : 1.2;

    const dscrInput: DSCRPricingInput = {
      creditScore: inputs.creditScore,
      ltv: Math.min(ltv, 80),
      dscr,
      propertyType: app.propertyType || app.propertyInfo?.propertyType || "Single Family",
      loanAmount,
      prepayTerm: "3yr_stepdown",
      isInterestOnly: true,
      isCashOut: inputs.transactionType === "refinance_cash_out",
    };
    pricing = calculateDSCRPricing(dscrInput);
  } else {
    const rtlInput: RTLPricingInput = {
      loanType: inputs.loanType as "fix_and_flip" | "bridge" | "ground_up",
      borrowerTier: borrower.tier,
      creditScore: inputs.creditScore,
      ltv: Math.min(ltv, 90),
      loanAmount,
      propertyType: app.propertyType || app.propertyInfo?.propertyType || "Single Family",
      transactionType: inputs.transactionType,
    };
    pricing = calculateRTLPricing(rtlInput);
  }

  if (!pricing) return null;

  const fmt = (n: number) =>
    n.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });

  return (
    <div className="rounded-lg border border-border p-5">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-semibold text-foreground">
          Suggested Pricing
        </h3>
        <div className="flex items-center gap-2">
          {isDSCR && pricing.meetsMinPrice !== undefined && (
            <span
              className={`text-xs px-2 py-0.5 rounded-full ${
                pricing.meetsMinPrice
                  ? "bg-green-500/10 text-green-500"
                  : "bg-red-500/10 text-red-500"
              }`}
            >
              {pricing.meetsMinPrice ? "Eligible" : "Below Min Price"}
            </span>
          )}
          <span className="text-xs text-muted-foreground px-2 py-0.5 rounded-full bg-muted">
            {isDSCR ? "Eastview DSCR" : "RTL"} Engine
          </span>
        </div>
      </div>

      {/* Rate + Points hero */}
      <div className="flex items-baseline gap-4 mb-4">
        <div>
          <p className="text-3xl font-bold text-primary">
            {pricing.rate.toFixed(3)}%
          </p>
          <p className="text-xs text-muted-foreground">Interest Rate</p>
        </div>
        <div>
          <p className="text-2xl font-bold">
            {pricing.points.toFixed(2)} pts
          </p>
          <p className="text-xs text-muted-foreground">Origination</p>
        </div>
        {isDSCR && pricing.exitPrice !== undefined && (
          <div>
            <p className="text-lg font-semibold text-muted-foreground">
              {pricing.exitPrice.toFixed(3)}
            </p>
            <p className="text-xs text-muted-foreground">Exit Price</p>
          </div>
        )}
      </div>

      {/* Metrics row */}
      <div className="grid grid-cols-3 gap-3 mb-4">
        <div className="p-3 rounded-lg bg-muted/50">
          <p className="text-xs text-muted-foreground">Monthly Payment</p>
          <p className="text-sm font-semibold">{fmt(pricing.monthlyPayment)}</p>
        </div>
        <div className="p-3 rounded-lg bg-muted/50">
          <p className="text-xs text-muted-foreground">Lender Fee</p>
          <p className="text-sm font-semibold">{fmt(pricing.lenderFee)}</p>
        </div>
        <div className="p-3 rounded-lg bg-muted/50">
          <p className="text-xs text-muted-foreground">Est. Cash to Close</p>
          <p className="text-sm font-semibold">
            {fmt(pricing.estimatedCashToClose)}
          </p>
        </div>
      </div>

      {/* Price-based LLPA adjustments (DSCR) */}
      {pricing.adjustments.length > 0 && (
        <details className="group">
          <summary className="text-xs text-muted-foreground cursor-pointer hover:text-foreground transition-colors">
            {pricing.adjustments.length} LLPA
            {pricing.adjustments.length !== 1 ? "s" : ""}
            {isDSCR
              ? ` applied (base price ${pricing.basePrice?.toFixed(3) ?? "—"})`
              : ` from ${pricing.baseRate.toFixed(3)}% base`}
          </summary>
          <div className="mt-2 space-y-1">
            {pricing.adjustments.map((adj, i) => (
              <div
                key={i}
                className="flex justify-between text-xs py-1 border-b border-border/50 last:border-0"
              >
                <span className="text-muted-foreground">{adj.factor}</span>
                <span
                  className={
                    adj.adjustment > 0
                      ? "text-green-500"
                      : adj.adjustment < 0
                        ? "text-red-500"
                        : "text-muted-foreground"
                  }
                >
                  {adj.adjustment > 0 ? "+" : ""}
                  {adj.adjustment.toFixed(3)}
                  {isDSCR ? " pts" : "%"}
                </span>
              </div>
            ))}
          </div>
        </details>
      )}

      {/* Disclaimer */}
      <p className="text-[10px] text-muted-foreground mt-3 leading-relaxed">
        {isDSCR
          ? "Pricing computed using Eastview DSCR LLPA matrices. Min exit price: 98.500%. "
          : ""}
        Suggested rate based on deal inputs and current rate matrices.
        Actual pricing subject to final underwriting and lender approval.
        Not a commitment to lend.
      </p>
    </div>
  );
}
