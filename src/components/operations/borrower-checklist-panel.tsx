"use client";

import { useState } from "react";
import { useRef } from "react";
import {
  CheckCircle,
  Circle,
  Clock,
  ChevronDown,
  ChevronRight,
  AlertTriangle,
  FileText,
  Plus,
  Upload,
  Loader2,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface ChecklistItemData {
  id: string;
  itemKey: string;
  label: string;
  source: string;
  group: string;
  category: string | null;
  required: boolean;
  status: string;
  documentId: string | null;
  currencyDays: number | null;
  expiresAt: string | null;
  requestedAt: string | null;
  receivedAt: string | null;
  conditional: string | null;
  notes: string | null;
}

const STATUS_OPTIONS = [
  { value: "missing", label: "Missing" },
  { value: "requested", label: "Requested" },
  { value: "received", label: "Received" },
  { value: "approved", label: "Approved" },
  { value: "waived", label: "Waived" },
  { value: "na", label: "N/A" },
];

function StatusIcon({ status }: { status: string }) {
  switch (status) {
    case "received":
    case "approved":
      return <CheckCircle className="w-4 h-4 text-green-500 shrink-0" />;
    case "requested":
      return <Clock className="w-4 h-4 text-amber-500 shrink-0" />;
    case "waived":
    case "na":
      return <CheckCircle className="w-4 h-4 text-muted-foreground/40 shrink-0" />;
    default:
      return <Circle className="w-4 h-4 text-muted-foreground/30 shrink-0" />;
  }
}

function CurrencyBadge({ item }: { item: ChecklistItemData }) {
  if (!item.expiresAt) return null;
  const daysLeft = Math.ceil(
    (new Date(item.expiresAt).getTime() - Date.now()) / (1000 * 60 * 60 * 24)
  );
  if (daysLeft <= 0) {
    return <Badge className="bg-red-100 text-red-700 text-[9px] px-1 py-0">Expired</Badge>;
  }
  if (daysLeft <= 14) {
    return <Badge className="bg-amber-100 text-amber-700 text-[9px] px-1 py-0">{daysLeft}d left</Badge>;
  }
  return <span className="text-[9px] text-muted-foreground">{daysLeft}d left</span>;
}

export function BorrowerChecklistPanel({
  items,
  onUpdateStatus,
  onAddItem,
  onUploadForItem,
}: {
  items: ChecklistItemData[];
  onUpdateStatus: (id: string, status: string) => void;
  onAddItem: (label: string) => void;
  onUploadForItem?: (itemId: string, category: string | null, file: File) => Promise<void>;
}) {
  // Group items
  const groups: Record<string, ChecklistItemData[]> = {};
  for (const item of items) {
    if (!groups[item.group]) groups[item.group] = [];
    groups[item.group].push(item);
  }

  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  const [showAddForm, setShowAddForm] = useState(false);
  const [newItemLabel, setNewItemLabel] = useState("");
  const [uploadingId, setUploadingId] = useState<string | null>(null);
  const fileInputRefs = useRef<Record<string, HTMLInputElement | null>>({});

  const toggleGroup = (group: string) => {
    setCollapsed((prev) => ({ ...prev, [group]: !prev[group] }));
  };

  const totalRequired = items.filter((i) => i.required).length;
  const receivedRequired = items.filter(
    (i) => i.required && i.status !== "missing" && i.status !== "requested"
  ).length;

  return (
    <div className="rounded-lg border border-border bg-card">
      <div className="p-3 border-b border-border">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold">Borrower Items</h3>
          <Badge
            variant="outline"
            className={`text-[10px] ${receivedRequired < totalRequired ? "border-amber-300 text-amber-700" : "border-green-300 text-green-700"}`}
          >
            {receivedRequired}/{totalRequired}
          </Badge>
        </div>
        <div className="mt-1.5 h-1 bg-muted rounded-full overflow-hidden">
          <div
            className={`h-full rounded-full transition-all ${receivedRequired >= totalRequired ? "bg-green-500" : "bg-amber-500"}`}
            style={{ width: `${(receivedRequired / Math.max(totalRequired, 1)) * 100}%` }}
          />
        </div>
      </div>

      {Object.entries(groups).map(([groupName, groupItems]) => {
        const groupReceived = groupItems.filter(
          (i) => i.status !== "missing" && i.status !== "requested"
        ).length;
        const isCollapsed = collapsed[groupName];

        return (
          <div key={groupName}>
            <button
              onClick={() => toggleGroup(groupName)}
              className="w-full flex items-center justify-between px-3 py-1.5 bg-muted/50 border-t border-border hover:bg-muted/80 transition-colors"
            >
              <div className="flex items-center gap-1.5">
                {isCollapsed ? (
                  <ChevronRight className="w-3 h-3 text-muted-foreground" />
                ) : (
                  <ChevronDown className="w-3 h-3 text-muted-foreground" />
                )}
                <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  {groupName}
                </span>
              </div>
              <span className="text-[10px] text-muted-foreground">
                {groupReceived}/{groupItems.length}
              </span>
            </button>

            {!isCollapsed && (
              <div className="divide-y divide-border/50">
                {groupItems.map((item) => (
                  <div
                    key={item.id}
                    className={`flex items-center gap-2 px-3 py-1.5 ${
                      item.status === "missing" && item.required ? "bg-red-500/5" : ""
                    }`}
                  >
                    <StatusIcon status={item.status} />

                    <div className="flex-1 min-w-0">
                      <span className={`text-xs ${item.status === "missing" ? "text-muted-foreground" : ""}`}>
                        {item.label}
                      </span>
                      {item.conditional && item.status === "missing" && (
                        <span className="text-[10px] text-muted-foreground/60 ml-1">
                          ({item.conditional})
                        </span>
                      )}
                      {item.requestedAt && item.status === "requested" && (
                        <span className="text-[10px] text-amber-600 ml-1">
                          Requested {new Date(item.requestedAt).toLocaleDateString()}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <CurrencyBadge item={item} />
                      {onUploadForItem && (
                        <>
                          <input
                            type="file"
                            className="hidden"
                            ref={(el) => { fileInputRefs.current[item.id] = el; }}
                            accept=".pdf,.jpg,.jpeg,.png,.doc,.docx,.xls,.xlsx"
                            onChange={async (e) => {
                              const file = e.target.files?.[0];
                              if (!file) return;
                              setUploadingId(item.id);
                              try {
                                await onUploadForItem(item.id, item.category, file);
                              } catch {}
                              setUploadingId(null);
                              if (fileInputRefs.current[item.id]) fileInputRefs.current[item.id]!.value = "";
                            }}
                          />
                          <button
                            onClick={() => fileInputRefs.current[item.id]?.click()}
                            className="p-1 rounded hover:bg-muted transition-colors"
                            title="Upload file"
                            disabled={uploadingId === item.id}
                          >
                            {uploadingId === item.id ? (
                              <Loader2 className="w-3 h-3 animate-spin text-muted-foreground" />
                            ) : (
                              <Upload className="w-3 h-3 text-muted-foreground" />
                            )}
                          </button>
                        </>
                      )}
                      <Select
                        value={item.status}
                        onValueChange={(v) => v && onUpdateStatus(item.id, v)}
                      >
                        <SelectTrigger className="h-6 w-24 text-[10px] border-border/50">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {STATUS_OPTIONS.map((opt) => (
                            <SelectItem key={opt.value} value={opt.value} className="text-xs">
                              {opt.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      })}

      {/* Add Item */}
      <div className="border-t border-border p-2">
        {showAddForm ? (
          <div className="flex items-center gap-2">
            <Input
              placeholder="e.g. Letter of Explanation, Proof of Insurance..."
              value={newItemLabel}
              onChange={(e) => setNewItemLabel(e.target.value)}
              className="h-7 text-xs flex-1"
              autoFocus
              onKeyDown={(e) => {
                if (e.key === "Enter" && newItemLabel.trim()) {
                  onAddItem(newItemLabel.trim());
                  setNewItemLabel("");
                  setShowAddForm(false);
                }
              }}
            />
            <Button
              size="sm"
              className="h-7 text-xs"
              disabled={!newItemLabel.trim()}
              onClick={() => {
                onAddItem(newItemLabel.trim());
                setNewItemLabel("");
                setShowAddForm(false);
              }}
            >
              Add
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="h-7 text-xs"
              onClick={() => { setShowAddForm(false); setNewItemLabel(""); }}
            >
              Cancel
            </Button>
          </div>
        ) : (
          <button
            onClick={() => setShowAddForm(true)}
            className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors px-1"
          >
            <Plus className="w-3 h-3" />
            Add Item
          </button>
        )}
      </div>
    </div>
  );
}
