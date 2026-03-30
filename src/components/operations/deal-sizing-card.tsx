"use client";

import {
  classifyBorrower,
  sizeDeal,
  calculateDSCR,
  formatCurrency,
  formatPercent,
  type DealSizingResult,
  type DSCRResult,
  type LoanType,
  type TransactionType,
} from "@/lib/deal-sizing";
import { MetricsBar, MetricCard } from "./metrics-bar";

// ─── Helper: Extract sizing inputs from any app type ─────────────────────────

export function extractSizingInputs(app: any, appType: string) {
  let creditScore = 0;
  let experience36mo = 0;
  let purchasePrice = 0;
  let asIsValue = 0;
  let rehabBudget = 0;
  let completedRehab = 0;
  let arv = 0;
  let loanType: LoanType = "fix_and_flip";
  let transactionType: TransactionType = "purchase";

  // DSCR fields
  let monthlyRent = 0;
  let annualTaxes = 0;
  let annualInsurance = 0;
  let monthlyHOA = 0;
  let requestedLoanAmount = 0;

  if (appType === "quick") {
    const lt = app.loanType || "";
    if (lt === "dscr_rental") loanType = "dscr_rental";
    else if (lt === "ground_up") loanType = "ground_up";
    else if (lt === "bridge") loanType = "bridge";
    else loanType = "fix_and_flip";

    purchasePrice = parseNum(app.propertyValue);
    asIsValue = purchasePrice;
    rehabBudget = parseNum(app.rehabBudget);
    arv = parseNum(app.afterRepairValue) || purchasePrice;
    requestedLoanAmount = parseNum(app.financingNeeded);
    monthlyRent = parseNum(app.monthlyRent);
    creditScore = parseCreditScore(app.creditScoreRange);
    experience36mo = parseExperience(app.experienceLevel);
  } else if (appType === "prequal") {
    const ld = app.loanDetails || {};
    const pi = app.propertyInfo || {};
    const guarantors = app.guarantors || [];

    const lt = ld.loanType || app.loanType || "";
    if (lt === "dscr_rental" || lt === "dscr") loanType = "dscr_rental";
    else if (lt === "ground_up") loanType = "ground_up";
    else if (lt === "bridge") loanType = "bridge";
    else loanType = "fix_and_flip";

    purchasePrice = parseNum(ld.purchasePrice);
    asIsValue = parseNum(ld.propertyValue || pi.propertyValue) || purchasePrice;
    rehabBudget = parseNum(ld.rehabBudget);
    arv = parseNum(ld.afterRepairValue) || asIsValue;
    requestedLoanAmount = parseNum(ld.loanAmount);
    monthlyRent = parseNum(ld.monthlyRent);
    annualTaxes = parseNum(ld.annualTaxes);
    annualInsurance = parseNum(ld.annualInsurance);
    monthlyHOA = parseNum(ld.monthlyHOA);

    if (guarantors.length > 0) {
      creditScore = parseCreditScore(guarantors[0].creditScore || guarantors[0].creditScoreRange);
      experience36mo = parseExperience(guarantors[0].experienceLevel);
    }
  } else {
    // full app
    const pg = app.primaryGuarantor || {};
    const exp = app.experience || {};
    const props = Array.isArray(app.properties)
      ? app.properties[0] || {}
      : app.properties || {};
    const sow = app.scopeOfWork || {};

    const lt = app.loanType || "";
    if (lt === "dscr_rental" || lt === "dscr") loanType = "dscr_rental";
    else if (lt === "ground_up") loanType = "ground_up";
    else if (lt === "bridge") loanType = "bridge";
    else loanType = "fix_and_flip";

    purchasePrice = parseNum(props.purchasePrice);
    asIsValue = parseNum(props.currentValue) || purchasePrice;
    rehabBudget = parseNum(sow.totalBudget);
    arv = parseNum(props.afterRepairValue) || asIsValue;
    creditScore = parseCreditScore(pg.creditScore);
    experience36mo = parseNum(exp.totalProjectsCompleted);
    monthlyRent = parseNum(props.monthlyRent);
    annualTaxes = parseNum(props.annualTaxes);
    annualInsurance = parseNum(props.annualInsurance);
    monthlyHOA = parseNum(props.monthlyHOA);
    requestedLoanAmount = parseNum(app.requestedLoanAmount);
    completedRehab = parseNum(sow.completedAmount);
  }

  return {
    creditScore,
    experience36mo,
    purchasePrice,
    asIsValue,
    rehabBudget,
    completedRehab,
    arv,
    loanType,
    transactionType,
    monthlyRent,
    annualTaxes,
    annualInsurance,
    monthlyHOA,
    requestedLoanAmount,
  };
}

export function parseNum(v: any): number {
  if (!v) return 0;
  const n = typeof v === "string" ? parseFloat(v.replace(/[,$]/g, "")) : Number(v);
  return isNaN(n) ? 0 : n;
}

export function parseCreditScore(v: any): number {
  if (!v) return 0;
  const s = String(v);
  // Handle ranges like "700-739", "780+"
  const match = s.match(/(\d{3})/);
  if (match) return parseInt(match[1]);
  return parseNum(v);
}

export function parseExperience(v: any): number {
  if (!v) return 0;
  const s = String(v);
  if (s.includes("10+") || s.includes("10")) return 10;
  if (s.includes("4-10") || s.includes("4")) return 5;
  if (s.includes("1-3") || s.includes("1")) return 2;
  return parseNum(v);
}

// ─── Compact Deal Sizing Card (for Overview tab) ─────────────────────────────

export function DealSizingCompact({
  app,
  appType,
}: {
  app: any;
  appType: string;
}) {
  const inputs = extractSizingInputs(app, appType);
  const hasData =
    inputs.asIsValue > 0 || inputs.purchasePrice > 0 || inputs.creditScore > 0;

  if (!hasData) {
    return (
      <div className="rounded-lg border border-border p-6 text-center text-muted-foreground text-sm">
        Add property values and borrower info to see deal sizing
      </div>
    );
  }

  const borrower = classifyBorrower(inputs.creditScore, inputs.experience36mo);

  let sizing: DealSizingResult | null = null;
  let dscr: DSCRResult | null = null;

  if (inputs.loanType !== "dscr_rental" && inputs.asIsValue > 0) {
    sizing = sizeDeal({
      loanType: inputs.loanType,
      transactionType: inputs.transactionType,
      asIsValue: inputs.asIsValue,
      purchasePrice: inputs.purchasePrice,
      rehabBudget: inputs.rehabBudget,
      completedRehab: inputs.completedRehab,
      arv: inputs.arv,
      creditScore: inputs.creditScore,
      experience36mo: inputs.experience36mo,
    });
  }

  if (inputs.loanType === "dscr_rental" && inputs.monthlyRent > 0) {
    const loanAmt = inputs.requestedLoanAmount || inputs.asIsValue * 0.75;
    dscr = calculateDSCR({
      qualifyingMonthlyRent: inputs.monthlyRent,
      loanAmount: loanAmt,
      interestRate: 0.08,
      annualTaxes: inputs.annualTaxes,
      annualInsurance: inputs.annualInsurance,
      monthlyHOA: inputs.monthlyHOA,
      creditScore: inputs.creditScore,
    });
  }

  const tierColors: Record<string, string> = {
    "A+": "success",
    A: "success",
    B: "warning",
    C: "danger",
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <MetricCard
          label="Borrower Tier"
          value={borrower.tier}
          sublabel={`${borrower.creditPoints} credit + ${borrower.experiencePoints} exp = ${borrower.totalPoints} pts`}
          variant={(tierColors[borrower.tier] || "default") as any}
        />
        {sizing && (
          <>
            <MetricCard
              label="Max Loan"
              value={formatCurrency(sizing.totalLoanAmount)}
              sublabel={`Constrained by ${sizing.constrainingMetric}`}
              variant="primary"
            />
            <MetricCard
              label="LTV"
              value={formatPercent(sizing.actualLTV)}
              sublabel={`Max ${formatPercent(sizing.adjustedLimits.maxLTV)}`}
              variant={sizing.actualLTV > 85 ? "danger" : sizing.actualLTV > 75 ? "warning" : "success"}
            />
            <MetricCard
              label="LTARV"
              value={formatPercent(sizing.actualLTARV)}
              sublabel={`Max ${formatPercent(sizing.adjustedLimits.maxLTARV)}`}
              variant={sizing.actualLTARV > 70 ? "danger" : sizing.actualLTARV > 60 ? "warning" : "success"}
            />
          </>
        )}
        {dscr && (
          <>
            <MetricCard
              label="DSCR"
              value={dscr.dscr.toFixed(2) + "x"}
              sublabel={`Min ${dscr.minimumDSCR.toFixed(2)}x`}
              variant={dscr.meetsMinimum ? "success" : "danger"}
            />
            <MetricCard
              label="Monthly PITIA"
              value={formatCurrency(dscr.monthlyPITIA)}
              sublabel={`Rent: ${formatCurrency(dscr.qualifyingRent)}`}
            />
          </>
        )}
      </div>
    </div>
  );
}

// ─── Expanded Deal Sizing (for Deal Sizing tab) ──────────────────────────────

export function DealSizingExpanded({
  app,
  appType,
}: {
  app: any;
  appType: string;
}) {
  const inputs = extractSizingInputs(app, appType);
  const hasData =
    inputs.asIsValue > 0 || inputs.purchasePrice > 0 || inputs.creditScore > 0;

  if (!hasData) {
    return (
      <div className="rounded-lg border border-border p-8 text-center">
        <p className="text-muted-foreground text-sm">
          No deal data available yet. Add property values and borrower information
          on the Property & Loan and Borrower tabs to see deal sizing calculations.
        </p>
      </div>
    );
  }

  const borrower = classifyBorrower(inputs.creditScore, inputs.experience36mo);

  let sizing: DealSizingResult | null = null;
  let dscr: DSCRResult | null = null;

  if (inputs.loanType !== "dscr_rental" && (inputs.asIsValue > 0 || inputs.purchasePrice > 0)) {
    sizing = sizeDeal({
      loanType: inputs.loanType,
      transactionType: inputs.transactionType,
      asIsValue: inputs.asIsValue || inputs.purchasePrice,
      purchasePrice: inputs.purchasePrice,
      rehabBudget: inputs.rehabBudget,
      completedRehab: inputs.completedRehab,
      arv: inputs.arv,
      creditScore: inputs.creditScore,
      experience36mo: inputs.experience36mo,
    });
  }

  if (inputs.loanType === "dscr_rental" && inputs.monthlyRent > 0) {
    const loanAmt = inputs.requestedLoanAmount || inputs.asIsValue * 0.75;
    dscr = calculateDSCR({
      qualifyingMonthlyRent: inputs.monthlyRent,
      loanAmount: loanAmt,
      interestRate: 0.08,
      annualTaxes: inputs.annualTaxes,
      annualInsurance: inputs.annualInsurance,
      monthlyHOA: inputs.monthlyHOA,
      creditScore: inputs.creditScore,
    });
  }

  const tierColors: Record<string, string> = {
    "A+": "text-green-500 bg-green-500/10 border-green-500/30",
    A: "text-green-500 bg-green-500/10 border-green-500/30",
    B: "text-amber-500 bg-amber-500/10 border-amber-500/30",
    C: "text-red-500 bg-red-500/10 border-red-500/30",
  };

  return (
    <div className="space-y-6">
      {/* Borrower Classification */}
      <div className="rounded-lg border border-border p-5">
        <h3 className="text-sm font-semibold text-foreground mb-4">
          Borrower Classification
        </h3>
        <div className="grid grid-cols-3 gap-4">
          <div>
            <p className="text-xs text-muted-foreground mb-1">Credit Score</p>
            <p className="text-lg font-bold">{inputs.creditScore || "—"}</p>
            <p className="text-xs text-muted-foreground">
              {borrower.creditPoints} pts (
              {borrower.creditPoints === 3
                ? "≥700"
                : borrower.creditPoints === 1
                  ? "680-699"
                  : "<680"}
              )
            </p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground mb-1">
              Experience (36mo)
            </p>
            <p className="text-lg font-bold">
              {inputs.experience36mo} deals
            </p>
            <p className="text-xs text-muted-foreground">
              {borrower.experiencePoints} pts (
              {borrower.experiencePoints === 7
                ? "10+"
                : borrower.experiencePoints === 5
                  ? "3-9"
                  : "0-2"}
              )
            </p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground mb-1">
              Classification
            </p>
            <span
              className={`inline-flex items-center px-3 py-1 rounded-full text-lg font-bold border ${tierColors[borrower.tier] || ""}`}
            >
              {borrower.tier}
            </span>
            <p className="text-xs text-muted-foreground mt-1">
              {borrower.totalPoints} total points
            </p>
          </div>
        </div>
      </div>

      {/* RTL Deal Sizing */}
      {sizing && (
        <>
          {/* Leverage Limits */}
          <div className="rounded-lg border border-border p-5">
            <h3 className="text-sm font-semibold text-foreground mb-4">
              Leverage Limits — {borrower.tier} Tier
            </h3>
            <div className="space-y-3">
              {sizing.adjustedLimits.maxLTV > 0 && (
                <MetricsBar
                  label="Loan-to-Value (LTV)"
                  value={sizing.actualLTV}
                  max={sizing.adjustedLimits.maxLTV}
                />
              )}
              {sizing.adjustedLimits.maxLTC > 0 && (
                <MetricsBar
                  label="Loan-to-Cost (LTC)"
                  value={sizing.actualLTC}
                  max={sizing.adjustedLimits.maxLTC}
                />
              )}
              {sizing.adjustedLimits.maxLTARV > 0 && (
                <MetricsBar
                  label="Loan-to-ARV (LTARV)"
                  value={sizing.actualLTARV}
                  max={sizing.adjustedLimits.maxLTARV}
                />
              )}
            </div>

            {sizing.reductions.length > 0 && (
              <div className="mt-4 pt-3 border-t border-border">
                <p className="text-xs font-medium text-muted-foreground mb-2">
                  Leverage Reductions Applied
                </p>
                {sizing.reductions.map((r, i) => (
                  <p key={i} className="text-xs text-amber-500">
                    {r}
                  </p>
                ))}
              </div>
            )}
          </div>

          {/* Loan Amount Breakdown */}
          <div className="rounded-lg border border-border p-5">
            <h3 className="text-sm font-semibold text-foreground mb-4">
              Loan Amount Calculation
            </h3>
            <div className="grid grid-cols-3 gap-4 mb-4">
              {sizing.maxLoanByLTV > 0 && (
                <div
                  className={`p-3 rounded-lg border ${sizing.constrainingMetric === "LTV" ? "border-primary bg-primary/5" : "border-border"}`}
                >
                  <p className="text-xs text-muted-foreground">
                    By LTV{" "}
                    {sizing.constrainingMetric === "LTV" && (
                      <span className="text-primary font-medium">
                        (binding)
                      </span>
                    )}
                  </p>
                  <p className="text-lg font-bold">
                    {formatCurrency(sizing.maxLoanByLTV)}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {formatCurrency(inputs.asIsValue)} x{" "}
                    {formatPercent(sizing.adjustedLimits.maxLTV)}
                  </p>
                </div>
              )}
              {sizing.maxLoanByLTC > 0 && (
                <div
                  className={`p-3 rounded-lg border ${sizing.constrainingMetric === "LTC" ? "border-primary bg-primary/5" : "border-border"}`}
                >
                  <p className="text-xs text-muted-foreground">
                    By LTC{" "}
                    {sizing.constrainingMetric === "LTC" && (
                      <span className="text-primary font-medium">
                        (binding)
                      </span>
                    )}
                  </p>
                  <p className="text-lg font-bold">
                    {formatCurrency(sizing.maxLoanByLTC)}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {formatCurrency(sizing.costBasis)} x{" "}
                    {formatPercent(sizing.adjustedLimits.maxLTC)}
                  </p>
                </div>
              )}
              {sizing.maxLoanByLTARV > 0 && (
                <div
                  className={`p-3 rounded-lg border ${sizing.constrainingMetric === "LTARV" ? "border-primary bg-primary/5" : "border-border"}`}
                >
                  <p className="text-xs text-muted-foreground">
                    By LTARV{" "}
                    {sizing.constrainingMetric === "LTARV" && (
                      <span className="text-primary font-medium">
                        (binding)
                      </span>
                    )}
                  </p>
                  <p className="text-lg font-bold">
                    {formatCurrency(sizing.maxLoanByLTARV)}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {formatCurrency(inputs.arv)} x{" "}
                    {formatPercent(sizing.adjustedLimits.maxLTARV)}
                  </p>
                </div>
              )}
            </div>

            <div className="grid grid-cols-3 gap-4 pt-4 border-t border-border">
              <div>
                <p className="text-xs text-muted-foreground">
                  Initial Loan Amount
                </p>
                <p className="text-lg font-bold">
                  {formatCurrency(sizing.initialLoanAmount)}
                </p>
              </div>
              {sizing.rehabHoldback > 0 && (
                <div>
                  <p className="text-xs text-muted-foreground">
                    + Rehab Holdback
                  </p>
                  <p className="text-lg font-bold">
                    {formatCurrency(sizing.rehabHoldback)}
                  </p>
                </div>
              )}
              <div>
                <p className="text-xs text-muted-foreground font-medium">
                  Total Loan Amount
                </p>
                <p className="text-2xl font-bold text-primary">
                  {formatCurrency(sizing.totalLoanAmount)}
                </p>
              </div>
            </div>
          </div>

          {/* Eligibility */}
          {!sizing.isEligible && (
            <div className="rounded-lg border border-red-500/30 bg-red-500/5 p-4">
              <p className="text-sm font-medium text-red-500 mb-2">
                Eligibility Issues
              </p>
              {sizing.ineligibilityReasons.map((r, i) => (
                <p key={i} className="text-xs text-red-400">
                  {r}
                </p>
              ))}
            </div>
          )}
        </>
      )}

      {/* DSCR Analysis */}
      {dscr && (
        <div className="rounded-lg border border-border p-5">
          <h3 className="text-sm font-semibold text-foreground mb-4">
            DSCR Analysis
          </h3>
          <div className="grid grid-cols-2 gap-4 mb-4">
            <div>
              <p className="text-xs text-muted-foreground">DSCR Ratio</p>
              <p
                className={`text-3xl font-bold ${dscr.meetsMinimum ? "text-green-500" : "text-red-500"}`}
              >
                {dscr.dscr.toFixed(2)}x
              </p>
              <p className="text-xs text-muted-foreground">
                Minimum: {dscr.minimumDSCR.toFixed(2)}x
              </p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Qualifying Rent</p>
              <p className="text-2xl font-bold">
                {formatCurrency(dscr.qualifyingRent)}
              </p>
              <p className="text-xs text-muted-foreground">/month</p>
            </div>
          </div>
          <div className="border-t border-border pt-3">
            <p className="text-xs font-medium text-muted-foreground mb-2">
              Monthly PITIA Breakdown
            </p>
            <div className="grid grid-cols-4 gap-3 text-sm">
              <div>
                <p className="text-xs text-muted-foreground">Interest</p>
                <p className="font-medium">
                  {formatCurrency(dscr.monthlyInterest)}
                </p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Taxes</p>
                <p className="font-medium">
                  {formatCurrency(dscr.monthlyTaxes)}
                </p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Insurance</p>
                <p className="font-medium">
                  {formatCurrency(dscr.monthlyInsurance)}
                </p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">HOA</p>
                <p className="font-medium">
                  {formatCurrency(dscr.monthlyHOA)}
                </p>
              </div>
            </div>
            <div className="mt-2 pt-2 border-t border-border flex justify-between">
              <p className="text-sm font-medium text-muted-foreground">
                Total PITIA
              </p>
              <p className="text-sm font-bold">
                {formatCurrency(dscr.monthlyPITIA)}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* No sizing data */}
      {!sizing && !dscr && (
        <div className="rounded-lg border border-border p-6 text-center text-muted-foreground text-sm">
          Add property values and deal economics to calculate deal sizing.
        </div>
      )}
    </div>
  );
}
