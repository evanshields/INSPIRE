"use client";

import Link from "next/link";
import type { PipelineDeal } from "@/app/(operations)/pipeline/page";

interface PipelineCardProps {
  deal: PipelineDeal;
  isMoving: boolean;
  onDragStart: (e: React.DragEvent, deal: PipelineDeal) => void;
  onDragEnd: (e: React.DragEvent) => void;
  onOpenTasks: () => void;
}

function formatCurrency(value: string | null): string {
  if (!value) return "—";
  const num = parseFloat(value.replace(/[^0-9.]/g, ""));
  if (isNaN(num)) return value;
  if (num >= 1_000_000) return `$${(num / 1_000_000).toFixed(2)}M`;
  if (num >= 1_000) return `$${(num / 1_000).toFixed(0)}K`;
  return `$${num.toFixed(0)}`;
}

function getDealLink(deal: PipelineDeal): string {
  if (deal.fullAppId) return `/loans/${deal.fullAppId}`;
  if (deal.prequalId) return `/loans/${deal.prequalId}`;
  if (deal.quickAppId) return `/loans/${deal.quickAppId}`;
  return "#";
}

function getPriorityIndicator(priority: string) {
  switch (priority) {
    case "urgent":
      return { color: "bg-red-500", label: "Urgent" };
    case "high":
      return { color: "bg-orange-500", label: "High" };
    default:
      return null;
  }
}

function getHealthColor(deal: PipelineDeal): string {
  // Red: overdue tasks or >14 days in stage
  if (deal.overdueTaskCount > 0 || deal.daysInStage > 14) return "border-l-red-500";
  // Yellow: >7 days in stage or high open tasks
  if (deal.daysInStage > 7 || deal.openTaskCount > 3) return "border-l-amber-500";
  // Green: healthy
  return "border-l-emerald-500";
}

export function PipelineCard({
  deal,
  isMoving,
  onDragStart,
  onDragEnd,
  onOpenTasks,
}: PipelineCardProps) {
  const priorityInfo = getPriorityIndicator(deal.priority);
  const healthColor = getHealthColor(deal);
  const link = getDealLink(deal);

  return (
    <div
      draggable
      onDragStart={(e) => onDragStart(e, deal)}
      onDragEnd={onDragEnd}
      className={`bg-background rounded-md border border-l-[3px] ${healthColor} shadow-sm hover:shadow-md transition-all cursor-grab active:cursor-grabbing ${
        isMoving ? "opacity-50 pointer-events-none" : ""
      }`}
    >
      <div className="p-3 space-y-2">
        {/* Header row: borrower + priority */}
        <div className="flex items-start justify-between gap-2">
          <Link
            href={link}
            className="text-sm font-medium leading-tight hover:underline line-clamp-1"
            onClick={(e) => e.stopPropagation()}
          >
            {deal.borrowerName || "Unknown Borrower"}
          </Link>
          {priorityInfo && (
            <span
              className={`flex-shrink-0 size-2 rounded-full ${priorityInfo.color}`}
              title={priorityInfo.label}
            />
          )}
        </div>

        {/* Property address */}
        {deal.propertyAddress && (
          <p className="text-xs text-muted-foreground line-clamp-1">
            {deal.propertyAddress}
            {deal.propertyState ? `, ${deal.propertyState}` : ""}
          </p>
        )}

        {/* Loan info row */}
        <div className="flex items-center justify-between text-xs">
          <span className="font-medium text-foreground">
            {formatCurrency(deal.loanAmount)}
          </span>
          {deal.loanType && (
            <span className="text-muted-foreground truncate ml-2">
              {deal.loanType}
            </span>
          )}
        </div>

        {/* Footer: days in stage, tasks, assignee */}
        <div className="flex items-center justify-between pt-1 border-t border-border/50">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            {/* Days in stage */}
            <span
              className={
                deal.daysInStage > 14
                  ? "text-red-500 font-medium"
                  : deal.daysInStage > 7
                  ? "text-amber-500"
                  : ""
              }
              title="Days in stage"
            >
              {deal.daysInStage}d
            </span>

            {/* Task count */}
            {deal.openTaskCount > 0 && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onOpenTasks();
                }}
                className={`flex items-center gap-0.5 hover:text-foreground ${
                  deal.overdueTaskCount > 0 ? "text-red-500" : ""
                }`}
                title={`${deal.openTaskCount} open task${deal.openTaskCount !== 1 ? "s" : ""}${
                  deal.overdueTaskCount > 0
                    ? ` (${deal.overdueTaskCount} overdue)`
                    : ""
                }`}
              >
                <svg className="size-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                </svg>
                {deal.openTaskCount}
              </button>
            )}
          </div>

          {/* Assignee avatar */}
          {deal.assignedTo && (
            <span
              className="size-5 rounded-full bg-primary/10 text-primary flex items-center justify-center text-[10px] font-medium"
              title={deal.assignedTo}
            >
              {deal.assignedTo.charAt(0).toUpperCase()}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
