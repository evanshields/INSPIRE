"use client";

import { ShieldCheck, TrendingUp, TrendingDown, Minus } from "lucide-react";

interface CreditScores {
  equifax?: number | null;
  experian?: number | null;
  transunion?: number | null;
  middle?: number | null;
  pulledAt?: string;
  equifaxDetails?: BureauDetails;
  experianDetails?: BureauDetails;
  transunionDetails?: BureauDetails;
}

interface BureauDetails {
  score: number | null;
  tradelines: number;
  collections: number;
  inquiries: number;
  late30: number;
  late60: number;
  late90: number;
  totalBalance: number;
  pulledAt: string;
}

function scoreColor(score: number | null | undefined): string {
  if (!score) return "text-muted-foreground";
  if (score >= 740) return "text-green-600";
  if (score >= 670) return "text-blue-600";
  if (score >= 580) return "text-amber-600";
  return "text-red-600";
}

function scoreBgColor(score: number | null | undefined): string {
  if (!score) return "bg-muted";
  if (score >= 740) return "bg-green-500/10";
  if (score >= 670) return "bg-blue-500/10";
  if (score >= 580) return "bg-amber-500/10";
  return "bg-red-500/10";
}

function scoreLabel(score: number | null | undefined): string {
  if (!score) return "—";
  if (score >= 740) return "Excellent";
  if (score >= 670) return "Good";
  if (score >= 580) return "Fair";
  return "Poor";
}

function ScoreGauge({ score, label, isMiddle }: { score: number | null | undefined; label: string; isMiddle?: boolean }) {
  const displayScore = score || null;

  return (
    <div className={`relative flex flex-col items-center gap-1 rounded-lg p-3 ${
      isMiddle ? "ring-2 ring-primary bg-primary/5" : "bg-muted/30"
    }`}>
      {isMiddle && (
        <span className="absolute -top-2 left-1/2 -translate-x-1/2 bg-primary text-primary-foreground text-[8px] font-bold px-1.5 py-0.5 rounded-full uppercase tracking-wider">
          Qualifying
        </span>
      )}
      <span className="text-[10px] text-muted-foreground font-medium uppercase tracking-wider">
        {label}
      </span>
      <span className={`text-2xl font-bold tabular-nums ${scoreColor(displayScore)}`}>
        {displayScore ?? "—"}
      </span>
      <span className={`text-[9px] font-medium ${scoreColor(displayScore)}`}>
        {scoreLabel(displayScore)}
      </span>
    </div>
  );
}

function DetailRow({ label, value, warn }: { label: string; value: string | number; warn?: boolean }) {
  return (
    <div className="flex justify-between items-center py-0.5">
      <span className="text-[10px] text-muted-foreground">{label}</span>
      <span className={`text-[10px] font-medium tabular-nums ${warn ? "text-amber-600" : ""}`}>
        {value}
      </span>
    </div>
  );
}

export function CreditScoreSummary({ creditScores }: { creditScores: CreditScores | null | undefined }) {
  if (!creditScores) return null;

  const { equifax, experian, transunion, middle, pulledAt } = creditScores;
  const hasAnyScore = equifax || experian || transunion;
  if (!hasAnyScore) return null;

  // Determine which bureau is the middle score
  const scores = [
    { bureau: "equifax", score: equifax },
    { bureau: "experian", score: experian },
    { bureau: "transunion", score: transunion },
  ].filter(s => s.score != null && s.score > 0);

  const sorted = [...scores].sort((a, b) => (a.score || 0) - (b.score || 0));
  let middleBureau: string | null = null;
  if (sorted.length === 3) middleBureau = sorted[1].bureau;
  else if (sorted.length === 2) middleBureau = sorted[0].bureau; // lower of 2
  else if (sorted.length === 1) middleBureau = sorted[0].bureau;

  // Pick the detail set for the most relevant bureau
  const detailKey = middleBureau ? `${middleBureau}Details` : null;
  const details = detailKey ? (creditScores as Record<string, unknown>)[detailKey] as BureauDetails | undefined : undefined;

  return (
    <div className="rounded-lg border border-border bg-card">
      <div className="flex items-center gap-2 p-3 border-b border-border">
        <ShieldCheck className="w-4 h-4 text-primary" />
        <h3 className="text-sm font-semibold">Credit Scores</h3>
        {middle && (
          <span className={`ml-auto text-xs font-bold px-2 py-0.5 rounded-full ${scoreBgColor(middle)} ${scoreColor(middle)}`}>
            Middle: {middle}
          </span>
        )}
      </div>

      {/* Score gauges */}
      <div className="grid grid-cols-3 gap-2 p-3">
        <ScoreGauge score={equifax} label="Equifax" isMiddle={middleBureau === "equifax"} />
        <ScoreGauge score={experian} label="Experian" isMiddle={middleBureau === "experian"} />
        <ScoreGauge score={transunion} label="TransUnion" isMiddle={middleBureau === "transunion"} />
      </div>

      {/* Detail breakdown for qualifying score */}
      {details && (
        <div className="px-3 pb-3">
          <div className="rounded-md bg-muted/30 p-2">
            <p className="text-[9px] text-muted-foreground font-medium uppercase tracking-wider mb-1">
              {middleBureau ? middleBureau.charAt(0).toUpperCase() + middleBureau.slice(1) : ""} Details
            </p>
            <DetailRow label="Tradelines" value={details.tradelines} />
            <DetailRow label="Collections" value={details.collections} warn={details.collections > 0} />
            <DetailRow label="Inquiries" value={details.inquiries} warn={details.inquiries > 6} />
            <DetailRow label="30-Day Lates" value={details.late30} warn={details.late30 > 0} />
            <DetailRow label="60-Day Lates" value={details.late60} warn={details.late60 > 0} />
            <DetailRow label="90-Day Lates" value={details.late90} warn={details.late90 > 0} />
            <DetailRow
              label="Total Balance"
              value={`$${details.totalBalance.toLocaleString()}`}
            />
          </div>
        </div>
      )}

      {pulledAt && (
        <div className="px-3 pb-2">
          <p className="text-[9px] text-muted-foreground">
            Pulled {new Date(pulledAt).toLocaleDateString()} {new Date(pulledAt).toLocaleTimeString()}
          </p>
        </div>
      )}
    </div>
  );
}
