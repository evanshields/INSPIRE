"use client";

import { useState, useEffect, useCallback } from "react";
import {
  ChevronDown,
  ChevronRight,
  FileJson,
  FileText,
  ExternalLink,
  Loader2,
  ShieldCheck,
  ShieldAlert,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  User,
  Building,
  Scale,
  Search,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";

interface VendorReport {
  id: string;
  reportType: string;
  vendorName: string;
  status: string;
  metadata: Record<string, unknown> | null;
  responsePayload: unknown;
  pdfDocumentId: string | null;
  driveUrl: string | null;
  docMimeType: string | null;
  requestedByName: string | null;
  createdAt: string;
  completedAt: string | null;
}

const REPORT_LABELS: Record<string, string> = {
  tri_merge_credit: "Tri-Merge Credit",
  equifax_credit: "Equifax Credit",
  experian_credit: "Experian Credit",
  transunion_credit: "TransUnion Credit",
  criminal: "Criminal Search",
  eviction: "Eviction Search",
  criminal_and_eviction: "Criminal + Eviction",
  ofac: "OFAC Screening",
  global_watchlist: "Global Watchlist",
  lien_judgment: "Liens & Judgments",
  bankruptcy: "Bankruptcy Search",
  pitchpoint_blj: "BLJ Report (FCRA)",
  pitchpoint_foreclosure: "Foreclosure Search",
  pitchpoint_property: "Property Report",
  motor_vehicle: "Motor Vehicle",
};

const REPORT_ICONS: Record<string, typeof FileText> = {
  equifax_credit: Building,
  experian_credit: Building,
  transunion_credit: Building,
  tri_merge_credit: Building,
  criminal: ShieldAlert,
  eviction: ShieldAlert,
  criminal_and_eviction: ShieldAlert,
  ofac: ShieldCheck,
  global_watchlist: ShieldCheck,
  lien_judgment: Scale,
  bankruptcy: Scale,
  pitchpoint_blj: Search,
  pitchpoint_foreclosure: Search,
  pitchpoint_property: Search,
};

// ─── Formatted Report Cards ──────────────────────────────────────────────────

function CreditReportCard({ meta }: { meta: Record<string, unknown> }) {
  const extract = meta.extract as Record<string, unknown> | undefined;
  if (!extract) return <LegacyMeta meta={meta} />;

  const score = extract.score as number | null;
  const bureau = extract.bureau as string;
  const tradelines = extract.tradelines as number;
  const inquiries = extract.inquiries as number;
  const late30 = extract.late30 as number;
  const late60 = extract.late60 as number;
  const late90 = extract.late90 as number;
  const totalBalance = extract.totalBalance as number;
  const collections = extract.collections as number;

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-3">
        <div className={`text-2xl font-bold tabular-nums ${scoreColor(score)}`}>
          {score ?? "—"}
        </div>
        <div>
          <div className="text-xs font-medium">{bureau} FICO 9</div>
          <div className="text-[10px] text-muted-foreground">{scoreLabel(score)}</div>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-x-4 gap-y-0.5">
        <Row label="Tradelines" value={tradelines} />
        <Row label="Inquiries" value={inquiries} warn={inquiries > 6} />
        <Row label="Collections" value={collections} warn={collections > 0} />
        <Row label="Total Balance" value={`$${(totalBalance || 0).toLocaleString()}`} />
        <Row label="30-Day Lates" value={late30} warn={late30 > 0} />
        <Row label="60-Day Lates" value={late60} warn={late60 > 0} />
        <Row label="90-Day Lates" value={late90} warn={late90 > 0} />
      </div>
    </div>
  );
}

function CriminalCard({ meta }: { meta: Record<string, unknown> }) {
  const extract = meta.extract as Record<string, unknown> | undefined;
  if (!extract) return <LegacyMeta meta={meta} />;

  const hitCount = extract.hitCount as number;
  const candidates = (extract.candidates || []) as Record<string, unknown>[];

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        {hitCount === 0 ? (
          <CheckCircle2 className="w-4 h-4 text-green-500" />
        ) : (
          <AlertTriangle className="w-4 h-4 text-amber-500" />
        )}
        <span className={`text-sm font-semibold ${hitCount === 0 ? "text-green-600" : "text-amber-600"}`}>
          {hitCount === 0 ? "No criminal records found" : `${hitCount} record${hitCount !== 1 ? "s" : ""} found`}
        </span>
      </div>
      {candidates.map((c, i) => (
        <div key={i} className="rounded bg-muted/50 p-2 text-[10px] space-y-0.5">
          <div className="font-medium">{c.name as string}</div>
          <div className="text-muted-foreground">
            {c.category as string} — {c.source as string}
          </div>
          {((c.offenses || []) as Record<string, string>[]).map((o, j) => (
            <div key={j} className="text-muted-foreground pl-2">
              • {o.description}{o.disposition ? ` (${o.disposition})` : ""}{o.date ? ` — ${o.date}` : ""}
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

function EvictionCard({ meta }: { meta: Record<string, unknown> }) {
  const extract = meta.extract as Record<string, unknown> | undefined;
  if (!extract) return <LegacyMeta meta={meta} />;

  const hitCount = extract.hitCount as number;
  const records = (extract.records || []) as Record<string, unknown>[];

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        {hitCount === 0 ? (
          <CheckCircle2 className="w-4 h-4 text-green-500" />
        ) : (
          <AlertTriangle className="w-4 h-4 text-amber-500" />
        )}
        <span className={`text-sm font-semibold ${hitCount === 0 ? "text-green-600" : "text-amber-600"}`}>
          {hitCount === 0 ? "No eviction records found" : `${hitCount} eviction${hitCount !== 1 ? "s" : ""} found`}
        </span>
      </div>
      {records.slice(0, 5).map((r, i) => (
        <div key={i} className="rounded bg-muted/50 p-2 text-[10px] space-y-0.5">
          <div className="font-medium">{r.name as string}</div>
          <div className="text-muted-foreground">{r.court as string} — {r.filingDate as string}</div>
          <div className="text-muted-foreground">{r.noticeType as string}</div>
          {r.judgmentAmount && (
            <div className="text-amber-600 font-medium">Judgment: ${r.judgmentAmount as string}</div>
          )}
        </div>
      ))}
    </div>
  );
}

function WatchlistCard({ meta, label }: { meta: Record<string, unknown>; label: string }) {
  const extract = meta.extract as Record<string, unknown> | undefined;
  if (!extract) return <LegacyMeta meta={meta} />;

  const matchCount = extract.matchCount as number;
  const clear = extract.clear as boolean;
  const matches = (extract.matches || []) as Record<string, unknown>[];

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        {clear ? (
          <CheckCircle2 className="w-4 h-4 text-green-500" />
        ) : (
          <XCircle className="w-4 h-4 text-red-500" />
        )}
        <span className={`text-sm font-semibold ${clear ? "text-green-600" : "text-red-600"}`}>
          {clear ? `${label}: Clear` : `${label}: ${matchCount} match${matchCount !== 1 ? "es" : ""}`}
        </span>
      </div>
      {matches.slice(0, 5).map((m, i) => (
        <div key={i} className="rounded bg-red-500/5 p-2 text-[10px] space-y-0.5">
          <div className="font-medium text-red-700">{m.partyName as string}</div>
          <div className="text-muted-foreground">
            Source: {m.dataSource as string} — Match: {((m.matchScore as number) * 100).toFixed(0)}%
          </div>
          {(m.remarks as string[])?.slice(0, 3).map((remark, j) => (
            <div key={j} className="text-muted-foreground pl-2">• {remark}</div>
          ))}
        </div>
      ))}
    </div>
  );
}

function BankruptcyCard({ meta }: { meta: Record<string, unknown> }) {
  const extract = meta.extract as Record<string, unknown> | undefined;
  if (!extract) return <LegacyMeta meta={meta} />;

  const recordCount = extract.recordCount as number;
  const records = (extract.records || []) as Record<string, unknown>[];

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        {recordCount === 0 ? (
          <CheckCircle2 className="w-4 h-4 text-green-500" />
        ) : (
          <AlertTriangle className="w-4 h-4 text-amber-500" />
        )}
        <span className={`text-sm font-semibold ${recordCount === 0 ? "text-green-600" : "text-amber-600"}`}>
          {recordCount === 0 ? "No bankruptcy filings found" : `${recordCount} filing${recordCount !== 1 ? "s" : ""} found`}
        </span>
      </div>
      {records.map((r, i) => (
        <div key={i} className="rounded bg-muted/50 p-2 text-[10px] space-y-0.5">
          <div className="font-medium">Chapter {r.chapter as string} — {r.courtName as string}</div>
          <div className="text-muted-foreground">
            Case: {r.caseNumber as string} — Filed: {r.filingDate as string}
          </div>
          <div className="text-muted-foreground">
            {r.filerType as string} — {r.filingStatus as string}
          </div>
          {r.debtorName && <div className="text-muted-foreground">Debtor: {r.debtorName as string}</div>}
        </div>
      ))}
    </div>
  );
}

function LienJudgmentCard({ meta }: { meta: Record<string, unknown> }) {
  const extract = meta.extract as Record<string, unknown> | undefined;
  if (!extract) return <LegacyMeta meta={meta} />;

  const recordCount = extract.recordCount as number;
  const totalAmount = extract.totalAmount as number;
  const records = (extract.records || []) as Record<string, unknown>[];

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        {recordCount === 0 ? (
          <CheckCircle2 className="w-4 h-4 text-green-500" />
        ) : (
          <AlertTriangle className="w-4 h-4 text-amber-500" />
        )}
        <span className={`text-sm font-semibold ${recordCount === 0 ? "text-green-600" : "text-amber-600"}`}>
          {recordCount === 0
            ? "No liens or judgments found"
            : `${recordCount} record${recordCount !== 1 ? "s" : ""}${totalAmount > 0 ? ` — $${totalAmount.toLocaleString()}` : ""}`}
        </span>
      </div>
      {records.slice(0, 10).map((r, i) => (
        <div key={i} className="rounded bg-muted/50 p-2 text-[10px] space-y-0.5">
          <div className="font-medium">{r.type as string}</div>
          <div className="text-muted-foreground">
            Amount: ${r.amount as string} — {r.filingState as string} — {r.filingDate as string}
          </div>
          {r.creditor && <div className="text-muted-foreground">Creditor: {r.creditor as string}</div>}
          {r.status && <div className="text-muted-foreground">Status: {r.status as string}</div>}
        </div>
      ))}
    </div>
  );
}

function PitchPointCard({ meta }: { meta: Record<string, unknown> }) {
  const extract = meta.extract as Record<string, unknown> | undefined;
  if (!extract) return <LegacyMeta meta={meta} />;

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        <CheckCircle2 className="w-4 h-4 text-green-500" />
        <span className="text-sm font-semibold text-green-600">
          {extract.statusDescription as string || "Complete"}
        </span>
        {extract.hasPdf && (
          <Badge variant="outline" className="text-[8px] px-1 py-0 border-blue-300 text-blue-600">
            PDF Available
          </Badge>
        )}
      </div>
      {((extract.messages || []) as Record<string, string>[]).map((m, i) => (
        <div key={i} className="text-[10px] text-muted-foreground">
          [{m.code}] {m.description}
        </div>
      ))}
      <div className="text-[9px] text-muted-foreground">
        Transaction: {extract.transactionId as string}
      </div>
    </div>
  );
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function scoreColor(score: number | null | undefined): string {
  if (!score) return "text-muted-foreground";
  if (score >= 740) return "text-green-600";
  if (score >= 670) return "text-blue-600";
  if (score >= 580) return "text-amber-600";
  return "text-red-600";
}

function scoreLabel(score: number | null | undefined): string {
  if (!score) return "—";
  if (score >= 740) return "Excellent";
  if (score >= 670) return "Good";
  if (score >= 580) return "Fair";
  return "Poor";
}

function Row({ label, value, warn }: { label: string; value: string | number; warn?: boolean }) {
  return (
    <div className="flex justify-between py-0.5">
      <span className="text-[10px] text-muted-foreground">{label}</span>
      <span className={`text-[10px] font-medium tabular-nums ${warn ? "text-amber-600 font-semibold" : ""}`}>
        {value}
      </span>
    </div>
  );
}

function LegacyMeta({ meta }: { meta: Record<string, unknown> }) {
  const type = meta.type as string;
  if (type === "tri_merge_credit") {
    return (
      <div className="flex gap-2 text-[10px]">
        {["equifax", "experian", "transunion"].map((b) => {
          const r = meta[b] as { success: boolean } | undefined;
          return (
            <span key={b} className={r?.success ? "text-green-600" : "text-red-500"}>
              {b.charAt(0).toUpperCase() + b.slice(1)}: {r?.success ? "OK" : "FAIL"}
            </span>
          );
        })}
      </div>
    );
  }
  const success = meta.success as boolean;
  return (
    <span className={`text-[10px] ${success ? "text-green-600" : "text-red-500"}`}>
      {success ? "Completed" : "Failed"}
    </span>
  );
}

function ReportCard({ report }: { report: VendorReport }) {
  const meta = report.metadata as Record<string, unknown> | null;
  if (!meta) return null;

  const type = meta.type as string || report.reportType;

  switch (type) {
    case "equifax_credit":
    case "experian_credit":
    case "transunion_credit":
      return <CreditReportCard meta={meta} />;
    case "criminal":
      return <CriminalCard meta={meta} />;
    case "eviction":
      return <EvictionCard meta={meta} />;
    case "ofac":
      return <WatchlistCard meta={meta} label="OFAC / SDN" />;
    case "global_watchlist":
      return <WatchlistCard meta={meta} label="Global Watchlist" />;
    case "bankruptcy":
      return <BankruptcyCard meta={meta} />;
    case "lien_judgment":
      return <LienJudgmentCard meta={meta} />;
    case "pitchpoint_blj":
    case "pitchpoint_foreclosure":
    case "pitchpoint_property":
      return <PitchPointCard meta={meta} />;
    default:
      return <LegacyMeta meta={meta} />;
  }
}

// ─── MetadataSummary (compact one-liner for collapsed view) ──────────────────

function MetadataSummary({ report }: { report: VendorReport }) {
  const meta = report.metadata as Record<string, unknown> | null;
  if (!meta) return null;

  const type = meta.type as string || report.reportType;
  const extract = meta.extract as Record<string, unknown> | undefined;

  if (!extract) return <LegacyMeta meta={meta} />;

  if (["equifax_credit", "experian_credit", "transunion_credit"].includes(type)) {
    const score = extract.score as number | null;
    return (
      <span className={`text-[10px] font-semibold ${scoreColor(score)}`}>
        {extract.bureau as string}: {score ?? "—"} ({scoreLabel(score)})
      </span>
    );
  }

  if (type === "criminal") {
    const hitCount = extract.hitCount as number;
    return (
      <span className={`text-[10px] ${hitCount === 0 ? "text-green-600" : "text-amber-600"}`}>
        {hitCount === 0 ? "Clear" : `${hitCount} record${hitCount !== 1 ? "s" : ""}`}
      </span>
    );
  }

  if (type === "eviction") {
    const hitCount = extract.hitCount as number;
    return (
      <span className={`text-[10px] ${hitCount === 0 ? "text-green-600" : "text-amber-600"}`}>
        {hitCount === 0 ? "Clear" : `${hitCount} record${hitCount !== 1 ? "s" : ""}`}
      </span>
    );
  }

  if (type === "ofac" || type === "global_watchlist") {
    const clear = extract.clear as boolean;
    const matchCount = extract.matchCount as number;
    return (
      <span className={`text-[10px] ${clear ? "text-green-600" : "text-red-600 font-semibold"}`}>
        {clear ? "Clear" : `${matchCount} match${matchCount !== 1 ? "es" : ""}`}
      </span>
    );
  }

  if (type === "bankruptcy") {
    const recordCount = extract.recordCount as number;
    return (
      <span className={`text-[10px] ${recordCount === 0 ? "text-green-600" : "text-amber-600"}`}>
        {recordCount === 0 ? "No filings" : `${recordCount} filing${recordCount !== 1 ? "s" : ""}`}
      </span>
    );
  }

  if (type === "lien_judgment") {
    const recordCount = extract.recordCount as number;
    return (
      <span className={`text-[10px] ${recordCount === 0 ? "text-green-600" : "text-amber-600"}`}>
        {recordCount === 0 ? "None found" : `${recordCount} record${recordCount !== 1 ? "s" : ""}`}
      </span>
    );
  }

  return (
    <span className="text-[10px] text-green-600">
      {(extract.statusDescription as string) || "Complete"}
    </span>
  );
}

// ─── Main Component ──────────────────────────────────────────────────────────

export function VendorReportViewer({ dealId }: { dealId: string }) {
  const [reports, setReports] = useState<VendorReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [showRawJson, setShowRawJson] = useState<Record<string, boolean>>({});

  const fetchReports = useCallback(async () => {
    try {
      const res = await fetch(`/api/admin/vendor-reports?dealId=${dealId}`, {
        credentials: "include",
      });
      if (res.ok) {
        const data = await res.json();
        setReports(data.reports || []);
      }
    } catch {}
    setLoading(false);
  }, [dealId]);

  useEffect(() => {
    fetchReports();
  }, [fetchReports]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-6">
        <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (reports.length === 0) {
    return (
      <div className="rounded-lg border border-border bg-card p-4 text-center">
        <p className="text-xs text-muted-foreground">
          No vendor reports yet. Order reports from the checklist above.
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-border bg-card">
      <div className="p-3 border-b border-border">
        <h3 className="text-sm font-semibold">Vendor Reports</h3>
        <p className="text-[10px] text-muted-foreground mt-0.5">{reports.length} report{reports.length !== 1 ? "s" : ""}</p>
      </div>
      <div className="divide-y divide-border">
        {reports.map((report) => {
          const IconComponent = REPORT_ICONS[report.reportType] || FileText;
          const hasPdf = report.pdfDocumentId != null;

          return (
            <div key={report.id}>
              <button
                onClick={() =>
                  setExpanded((prev) => ({ ...prev, [report.id]: !prev[report.id] }))
                }
                className="w-full flex items-center gap-2 px-3 py-2 hover:bg-muted/50 transition-colors text-left"
              >
                {expanded[report.id] ? (
                  <ChevronDown className="w-3 h-3 text-muted-foreground shrink-0" />
                ) : (
                  <ChevronRight className="w-3 h-3 text-muted-foreground shrink-0" />
                )}
                <IconComponent className="w-4 h-4 text-blue-500 shrink-0" />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-medium">
                      {REPORT_LABELS[report.reportType] || report.reportType}
                    </span>
                    <Badge
                      variant="outline"
                      className={`text-[9px] px-1 py-0 ${
                        report.status === "completed"
                          ? "border-green-300 text-green-700"
                          : "border-amber-300 text-amber-700"
                      }`}
                    >
                      {report.status}
                    </Badge>
                    {hasPdf && (
                      <Badge variant="outline" className="text-[8px] px-1 py-0 border-blue-300 text-blue-600">
                        PDF
                      </Badge>
                    )}
                  </div>
                  <MetadataSummary report={report} />
                </div>
                <div className="text-[10px] text-muted-foreground shrink-0 text-right">
                  <div>{report.requestedByName}</div>
                  <div>{new Date(report.createdAt).toLocaleDateString()}</div>
                </div>
              </button>

              {expanded[report.id] && (
                <div className="px-3 pb-3 space-y-2">
                  {/* Links */}
                  <div className="flex items-center gap-3">
                    {(report.driveUrl || report.pdfDocumentId) && (
                      <a
                        href={report.driveUrl || `/api/admin/documents/${report.pdfDocumentId}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs text-blue-500 hover:underline"
                      >
                        <ExternalLink className="w-3 h-3" />
                        {report.docMimeType === "application/pdf" ? "View PDF in Drive" : "View in Google Drive"}
                      </a>
                    )}
                    <button
                      onClick={() => setShowRawJson(prev => ({ ...prev, [report.id]: !prev[report.id] }))}
                      className="inline-flex items-center gap-1 text-[10px] text-muted-foreground hover:text-foreground"
                    >
                      <FileJson className="w-3 h-3" />
                      {showRawJson[report.id] ? "Hide" : "Show"} Raw JSON
                    </button>
                  </div>

                  {/* Formatted report card */}
                  <div className="rounded-md bg-muted/30 p-3">
                    <ReportCard report={report} />
                  </div>

                  {/* Raw JSON (toggled) */}
                  {showRawJson[report.id] && (
                    <pre className="bg-muted rounded-md p-2 text-[10px] overflow-x-auto max-h-96 overflow-y-auto">
                      {JSON.stringify(report.responsePayload, null, 2)}
                    </pre>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
