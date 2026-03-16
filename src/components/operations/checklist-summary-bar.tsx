"use client";

import { AlertTriangle, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

interface Summary {
  borrower: { total: number; required: number; received: number; missing: number };
  internal: { total: number; required: number; received: number; missing: number };
  expiringSoon: number;
}

export function ChecklistSummaryBar({
  summary,
  onRequestDocuments,
}: {
  summary: Summary | null;
  onRequestDocuments: () => void;
}) {
  if (!summary) return null;

  const { borrower, internal, expiringSoon } = summary;

  return (
    <div className="flex items-center justify-between gap-4 p-3 rounded-lg border border-border bg-card flex-wrap">
      <div className="flex items-center gap-3 flex-wrap">
        <div className="flex items-center gap-1.5">
          <span className="text-xs text-muted-foreground">Borrower:</span>
          <Badge
            variant="outline"
            className={`text-[10px] ${borrower.missing > 0 ? "border-amber-300 text-amber-700" : "border-green-300 text-green-700"}`}
          >
            {borrower.received}/{borrower.required} received
          </Badge>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="text-xs text-muted-foreground">Internal:</span>
          <Badge
            variant="outline"
            className={`text-[10px] ${internal.missing > 0 ? "border-amber-300 text-amber-700" : "border-green-300 text-green-700"}`}
          >
            {internal.received}/{internal.required}
          </Badge>
        </div>
        {expiringSoon > 0 && (
          <div className="flex items-center gap-1 text-amber-600">
            <AlertTriangle className="w-3.5 h-3.5" />
            <span className="text-xs font-medium">{expiringSoon} expiring soon</span>
          </div>
        )}
      </div>
      <Button
        variant="outline"
        size="sm"
        className="h-7 text-xs"
        onClick={onRequestDocuments}
      >
        <Mail className="w-3 h-3 mr-1.5" />
        Request Missing Items
      </Button>
    </div>
  );
}
