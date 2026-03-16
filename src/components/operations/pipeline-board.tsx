"use client";

import { useState, useRef, useCallback } from "react";
import { PIPELINE_STAGE_CONFIG } from "@/lib/constants";
import type { PipelineDeal, StageSummary } from "@/app/(operations)/pipeline/page";
import { PipelineCard } from "./pipeline-card";
import { TaskPanel } from "./task-panel";

const VISIBLE_STAGES = [
  "prospect",
  "application",
  "quote",
  "initial_uw",
  "processing",
  "underwriting",
  "closing",
  "funded",
] as const;

interface PipelineBoardProps {
  deals: PipelineDeal[];
  grouped: Record<string, PipelineDeal[]>;
  stageSummaries: StageSummary[];
  onMoveStage: (dealId: string, newStage: string, reason?: string) => Promise<void>;
  onRefresh: () => Promise<void>;
}

function formatValue(value: number): string {
  if (value >= 1_000_000) return `$${(value / 1_000_000).toFixed(1)}M`;
  if (value >= 1_000) return `$${(value / 1_000).toFixed(0)}K`;
  return `$${value.toFixed(0)}`;
}

export function PipelineBoard({
  deals,
  grouped,
  stageSummaries,
  onMoveStage,
  onRefresh,
}: PipelineBoardProps) {
  const [draggedDeal, setDraggedDeal] = useState<PipelineDeal | null>(null);
  const [dragOverStage, setDragOverStage] = useState<string | null>(null);
  const [movingDeal, setMovingDeal] = useState<string | null>(null);
  const [reasonDialog, setReasonDialog] = useState<{
    dealId: string;
    fromStage: string;
    toStage: string;
  } | null>(null);
  const [reason, setReason] = useState("");
  const [taskPanelDeal, setTaskPanelDeal] = useState<PipelineDeal | null>(null);
  const [showArchived, setShowArchived] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  const summaryMap = new Map(stageSummaries.map((s) => [s.stage, s]));

  const handleDragStart = useCallback(
    (e: React.DragEvent, deal: PipelineDeal) => {
      setDraggedDeal(deal);
      e.dataTransfer.effectAllowed = "move";
      e.dataTransfer.setData("text/plain", deal.id);
      // Add a slight delay to show the drag ghost
      const target = e.currentTarget as HTMLElement;
      setTimeout(() => target.classList.add("opacity-30"), 0);
    },
    []
  );

  const handleDragEnd = useCallback((e: React.DragEvent) => {
    const target = e.currentTarget as HTMLElement;
    target.classList.remove("opacity-30");
    setDraggedDeal(null);
    setDragOverStage(null);
  }, []);

  const handleDragOver = useCallback(
    (e: React.DragEvent, stage: string) => {
      e.preventDefault();
      e.dataTransfer.dropEffect = "move";
      setDragOverStage(stage);
    },
    []
  );

  const handleDragLeave = useCallback(() => {
    setDragOverStage(null);
  }, []);

  const handleDrop = useCallback(
    async (e: React.DragEvent, targetStage: string) => {
      e.preventDefault();
      setDragOverStage(null);

      if (!draggedDeal || draggedDeal.pipelineStage === targetStage) return;

      const stageOrder = VISIBLE_STAGES as readonly string[];
      const fromIdx = stageOrder.indexOf(draggedDeal.pipelineStage);
      const toIdx = stageOrder.indexOf(targetStage);
      const isBackward = toIdx < fromIdx;

      if (isBackward) {
        // Need a reason for backward moves
        setReasonDialog({
          dealId: draggedDeal.id,
          fromStage: draggedDeal.pipelineStage,
          toStage: targetStage,
        });
        return;
      }

      setMovingDeal(draggedDeal.id);
      try {
        await onMoveStage(draggedDeal.id, targetStage);
      } finally {
        setMovingDeal(null);
      }
    },
    [draggedDeal, onMoveStage]
  );

  const handleReasonSubmit = async () => {
    if (!reasonDialog || !reason.trim()) return;
    setMovingDeal(reasonDialog.dealId);
    try {
      await onMoveStage(reasonDialog.dealId, reasonDialog.toStage, reason.trim());
    } finally {
      setMovingDeal(null);
      setReasonDialog(null);
      setReason("");
    }
  };

  const archivedDeals = grouped["archived"] || [];

  return (
    <>
      {/* Kanban Board */}
      <div
        ref={scrollRef}
        className="flex gap-3 overflow-x-auto pb-4 -mx-2 px-2"
        style={{ minHeight: "calc(100vh - 220px)" }}
      >
        {VISIBLE_STAGES.map((stage) => {
          const stageDeals = grouped[stage] || [];
          const config = PIPELINE_STAGE_CONFIG[stage];
          const summary = summaryMap.get(stage);
          const isDropTarget = dragOverStage === stage;
          const canDrop =
            draggedDeal &&
            draggedDeal.pipelineStage !== stage;

          return (
            <div
              key={stage}
              className={`flex flex-col flex-shrink-0 rounded-lg border transition-colors ${
                isDropTarget && canDrop
                  ? "border-primary bg-primary/5 ring-2 ring-primary/20"
                  : "border-border bg-muted/30"
              }`}
              style={{ width: 280 }}
              onDragOver={(e) => handleDragOver(e, stage)}
              onDragLeave={handleDragLeave}
              onDrop={(e) => handleDrop(e, stage)}
            >
              {/* Column Header */}
              <div className="flex items-center justify-between p-3 border-b border-border/50">
                <div className="flex items-center gap-2">
                  <div
                    className="size-2.5 rounded-full"
                    style={{ backgroundColor: config.color }}
                  />
                  <span className="text-sm font-semibold">{config.label}</span>
                  <span className="text-xs text-muted-foreground bg-muted rounded-full px-1.5 py-0.5">
                    {stageDeals.length}
                  </span>
                </div>
                {summary && summary.totalValue > 0 && (
                  <span className="text-xs text-muted-foreground font-medium">
                    {formatValue(summary.totalValue)}
                  </span>
                )}
              </div>

              {/* Cards */}
              <div className="flex-1 overflow-y-auto p-2 space-y-2" style={{ maxHeight: "calc(100vh - 320px)" }}>
                {stageDeals.length === 0 ? (
                  <div className="flex items-center justify-center py-8 text-xs text-muted-foreground">
                    {draggedDeal ? "Drop here" : "No deals"}
                  </div>
                ) : (
                  stageDeals.map((deal) => (
                    <PipelineCard
                      key={deal.id}
                      deal={deal}
                      isMoving={movingDeal === deal.id}
                      onDragStart={handleDragStart}
                      onDragEnd={handleDragEnd}
                      onOpenTasks={() => setTaskPanelDeal(deal)}
                    />
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Archived Toggle */}
      {archivedDeals.length > 0 && (
        <div className="mt-2">
          <button
            onClick={() => setShowArchived(!showArchived)}
            className="text-sm text-muted-foreground hover:text-foreground flex items-center gap-1"
          >
            <svg
              className={`size-4 transition-transform ${showArchived ? "rotate-90" : ""}`}
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
            </svg>
            Archived ({archivedDeals.length})
          </button>
          {showArchived && (
            <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
              {archivedDeals.map((deal) => (
                <PipelineCard
                  key={deal.id}
                  deal={deal}
                  isMoving={movingDeal === deal.id}
                  onDragStart={handleDragStart}
                  onDragEnd={handleDragEnd}
                  onOpenTasks={() => setTaskPanelDeal(deal)}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* Reason Dialog for backward moves */}
      {reasonDialog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="bg-background border rounded-lg shadow-lg p-6 w-full max-w-md mx-4">
            <h3 className="text-lg font-semibold mb-2">Move Backward?</h3>
            <p className="text-sm text-muted-foreground mb-4">
              Moving from{" "}
              <strong>{PIPELINE_STAGE_CONFIG[reasonDialog.fromStage]?.label}</strong> back to{" "}
              <strong>{PIPELINE_STAGE_CONFIG[reasonDialog.toStage]?.label}</strong> requires a
              reason.
            </p>
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Why is this deal moving back?"
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm resize-none"
              rows={3}
              autoFocus
            />
            <div className="flex justify-end gap-2 mt-4">
              <button
                onClick={() => {
                  setReasonDialog(null);
                  setReason("");
                }}
                className="rounded-md px-3 py-2 text-sm border border-input hover:bg-muted"
              >
                Cancel
              </button>
              <button
                onClick={handleReasonSubmit}
                disabled={!reason.trim() || movingDeal !== null}
                className="rounded-md bg-primary px-3 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
              >
                {movingDeal ? "Moving..." : "Confirm Move"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Task Panel Slide-out */}
      {taskPanelDeal && (
        <TaskPanel
          deal={taskPanelDeal}
          onClose={() => {
            setTaskPanelDeal(null);
            onRefresh();
          }}
        />
      )}
    </>
  );
}
