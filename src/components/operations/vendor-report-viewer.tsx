"use client";

import { useState, useEffect, useCallback } from "react";
import {
  ChevronDown,
  ChevronRight,
  FileJson,
  ExternalLink,
  Loader2,
  ShieldCheck,
  ShieldAlert,
  AlertTriangle,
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
  requestedByName: string | null;
  createdAt: string;
  completedAt: string | null;
}

const REPORT_LABELS: Record<string, string> = {
  tri_merge_credit: "Tri-Merge Credit",
  criminal: "Criminal",
  eviction: "Eviction",
  criminal_and_eviction: "Criminal + Eviction",
  ofac: "OFAC Screening",
  global_watchlist: "Global Watchlist",
  lien_judgment: "Lien & Judgment",
  bankruptcy: "Bankruptcy",
  pitchpoint_blj: "BLJ Report",
  pitchpoint_foreclosure: "Foreclosure",
  pitchpoint_property: "Property Report",
  motor_vehicle: "Motor Vehicle",
};

function MetadataSummary({ meta }: { meta: Record<string, unknown> | null }) {
  if (!meta) return null;
  const type = meta.type as string;

  if (type === "tri_merge_credit") {
    return (
      <div className="flex gap-2 text-[10px]">
        {["equifax", "experian", "transunion"].map((b) => {
          const r = meta[b] as { success: boolean; requestId?: string } | undefined;
          return (
            <span key={b} className={r?.success ? "text-green-600" : "text-red-500"}>
              {b.charAt(0).toUpperCase() + b.slice(1)}: {r?.success ? "OK" : "FAIL"}
            </span>
          );
        })}
      </div>
    );
  }

  if (type === "ofac" || type === "global_watchlist") {
    const count = (meta.recordCount as number) || 0;
    return (
      <div className="flex items-center gap-1 text-[10px]">
        {count === 0 ? (
          <>
            <ShieldCheck className="w-3 h-3 text-green-500" />
            <span className="text-green-600">Clear — 0 matches</span>
          </>
        ) : (
          <>
            <ShieldAlert className="w-3 h-3 text-red-500" />
            <span className="text-red-600">{count} match{count !== 1 ? "es" : ""} found</span>
          </>
        )}
      </div>
    );
  }

  if (type === "bankruptcy") {
    const count = (meta.recordCount as number) || 0;
    return (
      <span className="text-[10px]">
        {count === 0 ? (
          <span className="text-green-600">No bankruptcies found</span>
        ) : (
          <span className="text-amber-600">{count} record{count !== 1 ? "s" : ""}</span>
        )}
      </span>
    );
  }

  if (type === "criminal_and_eviction") {
    const c = meta.criminal as { success: boolean } | undefined;
    const e = meta.eviction as { success: boolean } | undefined;
    return (
      <div className="flex gap-2 text-[10px]">
        <span className={c?.success ? "text-green-600" : "text-red-500"}>
          Criminal: {c?.success ? "OK" : "FAIL"}
        </span>
        <span className={e?.success ? "text-green-600" : "text-red-500"}>
          Eviction: {e?.success ? "OK" : "FAIL"}
        </span>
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

export function VendorReportViewer({ dealId }: { dealId: string }) {
  const [reports, setReports] = useState<VendorReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});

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
        {reports.map((report) => (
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
              <FileJson className="w-4 h-4 text-blue-500 shrink-0" />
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
                </div>
                <MetadataSummary meta={report.metadata as Record<string, unknown>} />
              </div>
              <div className="text-[10px] text-muted-foreground shrink-0 text-right">
                <div>{report.requestedByName}</div>
                <div>{new Date(report.createdAt).toLocaleDateString()}</div>
              </div>
            </button>

            {expanded[report.id] && (
              <div className="px-3 pb-3">
                {report.pdfDocumentId && (
                  <a
                    href={`/api/admin/documents/${report.pdfDocumentId}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs text-blue-500 hover:underline mb-2"
                  >
                    <ExternalLink className="w-3 h-3" />
                    View in Google Drive
                  </a>
                )}
                <pre className="bg-muted rounded-md p-2 text-[10px] overflow-x-auto max-h-96 overflow-y-auto">
                  {JSON.stringify(report.responsePayload, null, 2)}
                </pre>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
