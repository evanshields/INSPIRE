"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { PipelineBoard } from "@/components/operations/pipeline-board";

export interface PipelineDeal {
  id: string;
  quickAppId: string | null;
  prequalId: string | null;
  fullAppId: string | null;
  pipelineStage: string;
  stageEnteredAt: string;
  stageHistory: Array<{ stage: string; enteredAt: string; exitedAt?: string; reason?: string }>;
  borrowerName: string | null;
  borrowerEmail: string | null;
  loanType: string | null;
  loanAmount: string | null;
  propertyAddress: string | null;
  propertyState: string | null;
  assignedTo: string | null;
  targetCloseDate: string | null;
  priority: string;
  createdAt: string;
  updatedAt: string;
  // Computed
  taskCount: number;
  openTaskCount: number;
  overdueTaskCount: number;
  daysInStage: number;
}

export interface StageSummary {
  stage: string;
  count: number;
  totalValue: number;
}

export default function PipelinePage() {
  const [deals, setDeals] = useState<PipelineDeal[]>([]);
  const [grouped, setGrouped] = useState<Record<string, PipelineDeal[]>>({});
  const [stageSummaries, setStageSummaries] = useState<StageSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const hasSynced = useRef(false);

  // Filters
  const [loanTypeFilter, setLoanTypeFilter] = useState("");
  const [assignedFilter, setAssignedFilter] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("");

  const fetchDeals = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      if (loanTypeFilter) params.set("loanType", loanTypeFilter);
      if (assignedFilter) params.set("assignedTo", assignedFilter);
      if (priorityFilter) params.set("priority", priorityFilter);

      const res = await fetch(`/api/admin/pipeline?${params}`);
      if (!res.ok) throw new Error("Failed to fetch pipeline");
      const data = await res.json();
      setDeals(data.deals);
      setGrouped(data.grouped);
      setStageSummaries(data.stageSummaries);
      setError(null);
    } catch (err) {
      setError("Failed to load pipeline data");
    } finally {
      setLoading(false);
    }
  }, [loanTypeFilter, assignedFilter, priorityFilter]);

  // Auto-sync on first load if no deals exist
  const syncDeals = useCallback(async () => {
    setSyncing(true);
    try {
      const res = await fetch("/api/admin/pipeline/sync", { method: "POST" });
      if (!res.ok) throw new Error("Sync failed");
      const data = await res.json();
      // Refresh after sync
      await fetchDeals();
      return data;
    } catch {
      setError("Failed to sync pipeline");
    } finally {
      setSyncing(false);
    }
  }, [fetchDeals]);

  useEffect(() => {
    fetchDeals().then(() => {
      // Auto-sync on first visit if no deals
      if (!hasSynced.current) {
        hasSynced.current = true;
      }
    });
  }, [fetchDeals]);

  const moveStage = async (dealId: string, newStage: string, reason?: string) => {
    try {
      const res = await fetch(`/api/admin/pipeline/${dealId}/stage`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ stage: newStage, reason }),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to move deal");
      }
      await fetchDeals();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to move deal";
      setError(message);
      throw err;
    }
  };

  // Get unique values for filters
  const loanTypes = [...new Set(deals.map((d) => d.loanType).filter(Boolean))] as string[];
  const assignees = [...new Set(deals.map((d) => d.assignedTo).filter(Boolean))] as string[];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Pipeline</h1>
          <p className="text-muted-foreground text-sm">
            {deals.length} deal{deals.length !== 1 ? "s" : ""} in pipeline
          </p>
        </div>
        <button
          onClick={syncDeals}
          disabled={syncing}
          className="inline-flex items-center gap-2 rounded-md bg-primary px-3 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
        >
          {syncing ? (
            <>
              <svg className="size-4 animate-spin" viewBox="0 0 24 24" fill="none">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
              Syncing...
            </>
          ) : (
            <>
              <svg className="size-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
              Sync Apps
            </>
          )}
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-2">
        <select
          value={loanTypeFilter}
          onChange={(e) => setLoanTypeFilter(e.target.value)}
          className="rounded-md border border-input bg-background px-3 py-1.5 text-sm"
        >
          <option value="">All Loan Types</option>
          {loanTypes.map((t) => (
            <option key={t} value={t}>{t}</option>
          ))}
        </select>
        <select
          value={assignedFilter}
          onChange={(e) => setAssignedFilter(e.target.value)}
          className="rounded-md border border-input bg-background px-3 py-1.5 text-sm"
        >
          <option value="">All Assignees</option>
          {assignees.map((a) => (
            <option key={a} value={a}>{a}</option>
          ))}
        </select>
        <select
          value={priorityFilter}
          onChange={(e) => setPriorityFilter(e.target.value)}
          className="rounded-md border border-input bg-background px-3 py-1.5 text-sm"
        >
          <option value="">All Priorities</option>
          <option value="urgent">Urgent</option>
          <option value="high">High</option>
          <option value="normal">Normal</option>
        </select>
        {(loanTypeFilter || assignedFilter || priorityFilter) && (
          <button
            onClick={() => {
              setLoanTypeFilter("");
              setAssignedFilter("");
              setPriorityFilter("");
            }}
            className="rounded-md px-3 py-1.5 text-sm text-muted-foreground hover:text-foreground"
          >
            Clear filters
          </button>
        )}
      </div>

      {error && (
        <div className="rounded-md bg-destructive/10 border border-destructive/20 p-3 text-sm text-destructive">
          {error}
          <button onClick={() => setError(null)} className="ml-2 underline">Dismiss</button>
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <svg className="size-8 animate-spin text-muted-foreground" viewBox="0 0 24 24" fill="none">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
          </svg>
        </div>
      ) : (
        <PipelineBoard
          deals={deals}
          grouped={grouped}
          stageSummaries={stageSummaries}
          onMoveStage={moveStage}
          onRefresh={fetchDeals}
        />
      )}
    </div>
  );
}
