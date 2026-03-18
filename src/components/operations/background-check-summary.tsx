"use client";

import {
  ShieldCheck,
  ShieldAlert,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Search,
} from "lucide-react";

interface BackgroundFlags {
  criminal?: { hitCount: number; clear: boolean; pulledAt: string };
  eviction?: { hitCount: number; clear: boolean; pulledAt: string };
  ofac?: { matchCount: number; clear: boolean; pulledAt: string };
  global_watchlist?: { matchCount: number; clear: boolean; pulledAt: string };
  bankruptcy?: { recordCount: number; clear: boolean; pulledAt: string };
  lien_judgment?: { recordCount: number; totalAmount: number; clear: boolean; pulledAt: string };
  pitchpoint_blj?: { completed: boolean; pulledAt: string };
  pitchpoint_foreclosure?: { completed: boolean; pulledAt: string };
  pitchpoint_property?: { completed: boolean; pulledAt: string };
  [key: string]: unknown;
}

const CHECK_CONFIG: {
  key: string;
  label: string;
  critical?: boolean;
  format: (data: Record<string, unknown>) => { status: "clear" | "flag" | "warn"; text: string };
}[] = [
  {
    key: "ofac",
    label: "OFAC / SDN",
    critical: true,
    format: (d) => {
      const count = Number(d.matchCount) || 0;
      return count === 0
        ? { status: "clear", text: "No matches" }
        : { status: "flag", text: `${count} match${count !== 1 ? "es" : ""}` };
    },
  },
  {
    key: "global_watchlist",
    label: "Global Watchlist",
    critical: true,
    format: (d) => {
      const count = Number(d.matchCount) || 0;
      return count === 0
        ? { status: "clear", text: "No matches" }
        : { status: "flag", text: `${count} record${count !== 1 ? "s" : ""}` };
    },
  },
  {
    key: "criminal",
    label: "Criminal",
    format: (d) => {
      const count = Number(d.hitCount) || 0;
      return count === 0
        ? { status: "clear", text: "No records" }
        : { status: "warn", text: `${count} record${count !== 1 ? "s" : ""}` };
    },
  },
  {
    key: "eviction",
    label: "Eviction",
    format: (d) => {
      const count = Number(d.hitCount) || 0;
      return count === 0
        ? { status: "clear", text: "No records" }
        : { status: "warn", text: `${count} record${count !== 1 ? "s" : ""}` };
    },
  },
  {
    key: "bankruptcy",
    label: "Bankruptcy",
    format: (d) => {
      const count = Number(d.recordCount) || 0;
      return count === 0
        ? { status: "clear", text: "No filings" }
        : { status: "warn", text: `${count} filing${count !== 1 ? "s" : ""}` };
    },
  },
  {
    key: "lien_judgment",
    label: "Liens & Judgments",
    format: (d) => {
      const count = Number(d.recordCount) || 0;
      const amount = Number(d.totalAmount) || 0;
      if (count === 0) return { status: "clear", text: "None found" };
      return {
        status: "warn",
        text: `${count} record${count !== 1 ? "s" : ""}${amount > 0 ? ` ($${amount.toLocaleString()})` : ""}`,
      };
    },
  },
  {
    key: "pitchpoint_blj",
    label: "BLJ (FCRA)",
    format: (d) => ({ status: d.completed ? "clear" : "warn", text: d.completed ? "Complete" : "Pending" }),
  },
  {
    key: "pitchpoint_foreclosure",
    label: "Foreclosure",
    format: (d) => ({ status: d.completed ? "clear" : "warn", text: d.completed ? "Complete" : "Pending" }),
  },
];

function StatusIcon({ status }: { status: "clear" | "flag" | "warn" }) {
  switch (status) {
    case "clear":
      return <CheckCircle2 className="w-3.5 h-3.5 text-green-500" />;
    case "flag":
      return <XCircle className="w-3.5 h-3.5 text-red-500" />;
    case "warn":
      return <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />;
  }
}

export function BackgroundCheckSummary({ backgroundFlags }: { backgroundFlags: BackgroundFlags | null | undefined }) {
  if (!backgroundFlags) return null;

  const completedChecks = CHECK_CONFIG.filter(c => backgroundFlags[c.key] != null);
  if (completedChecks.length === 0) return null;

  const hasFlags = completedChecks.some(c => {
    const data = backgroundFlags[c.key] as Record<string, unknown>;
    const result = c.format(data);
    return result.status === "flag";
  });

  const hasWarnings = completedChecks.some(c => {
    const data = backgroundFlags[c.key] as Record<string, unknown>;
    const result = c.format(data);
    return result.status === "warn";
  });

  return (
    <div className="rounded-lg border border-border bg-card">
      <div className="flex items-center gap-2 p-3 border-b border-border">
        {hasFlags ? (
          <ShieldAlert className="w-4 h-4 text-red-500" />
        ) : hasWarnings ? (
          <AlertTriangle className="w-4 h-4 text-amber-500" />
        ) : (
          <ShieldCheck className="w-4 h-4 text-green-500" />
        )}
        <h3 className="text-sm font-semibold">Background Checks</h3>
        <span className="ml-auto text-[10px] text-muted-foreground">
          {completedChecks.length}/{CHECK_CONFIG.length} complete
        </span>
      </div>

      <div className="divide-y divide-border">
        {CHECK_CONFIG.map((check) => {
          const data = backgroundFlags[check.key] as Record<string, unknown> | undefined;
          if (!data) {
            return (
              <div key={check.key} className="flex items-center gap-2 px-3 py-2">
                <Search className="w-3.5 h-3.5 text-muted-foreground/40" />
                <span className="text-xs text-muted-foreground/60 flex-1">{check.label}</span>
                <span className="text-[10px] text-muted-foreground/40">Not ordered</span>
              </div>
            );
          }

          const result = check.format(data);
          const pulledAt = data.pulledAt as string | undefined;

          return (
            <div key={check.key} className={`flex items-center gap-2 px-3 py-2 ${
              result.status === "flag" ? "bg-red-500/5" :
              result.status === "warn" ? "bg-amber-500/5" : ""
            }`}>
              <StatusIcon status={result.status} />
              <span className="text-xs font-medium flex-1">
                {check.label}
                {check.critical && result.status === "flag" && (
                  <span className="ml-1 text-[8px] font-bold text-red-600 uppercase">Critical</span>
                )}
              </span>
              <span className={`text-[10px] font-medium ${
                result.status === "clear" ? "text-green-600" :
                result.status === "flag" ? "text-red-600" : "text-amber-600"
              }`}>
                {result.text}
              </span>
              {pulledAt && (
                <span className="text-[9px] text-muted-foreground ml-1">
                  {new Date(pulledAt).toLocaleDateString()}
                </span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
