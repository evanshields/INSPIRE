"use client";

import { useState, useRef } from "react";
import {
  CheckCircle,
  Circle,
  Clock,
  ChevronDown,
  ChevronRight,
  ShoppingCart,
  Plus,
  Zap,
  Loader2,
  Upload,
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
  orderedAt: string | null;
  receivedAt: string | null;
  vendorName: string | null;
  vendorNotes: string | null;
  conditional: string | null;
  notes: string | null;
}

const STATUS_OPTIONS = [
  { value: "missing", label: "Not Ordered" },
  { value: "ordered", label: "Ordered" },
  { value: "received", label: "Received" },
  { value: "approved", label: "Approved" },
  { value: "na", label: "N/A" },
];

function StatusIcon({ status }: { status: string }) {
  switch (status) {
    case "received":
    case "approved":
      return <CheckCircle className="w-4 h-4 text-green-500 shrink-0" />;
    case "ordered":
      return <Clock className="w-4 h-4 text-blue-500 shrink-0" />;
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

// Items that can be ordered via CRS API
const CRS_ITEMS: Record<string, { product: string; label: string }> = {
  credit_report: { product: "tri_merge_credit", label: "Tri-Merge Credit (CRS)" },
  background_check: { product: "criminal_and_eviction", label: "Criminal + Eviction (CRS)" },
  ofac_screening: { product: "ofac", label: "OFAC Screening (CRS)" },
  global_watchlist: { product: "global_watchlist", label: "Global Watchlist (CRS)" },
  bankruptcy_search: { product: "bankruptcy", label: "Bankruptcy (CRS)" },
  lien_judgment: { product: "lien_judgment", label: "Lien & Judgment (CRS)" },
  pitchpoint_blj: { product: "pitchpoint_blj", label: "BLJ Report (CRS)" },
  foreclosure_search: { product: "pitchpoint_foreclosure", label: "Foreclosure (CRS)" },
  property_report: { product: "pitchpoint_property", label: "Property Report (CRS)" },
  motor_vehicle: { product: "motor_vehicle", label: "Motor Vehicle (CRS)" },
};

export function InternalChecklistPanel({
  items,
  dealId,
  onUpdateStatus,
  onOrder,
  onCRSOrder,
  onAddItem,
  onUploadForItem,
}: {
  items: ChecklistItemData[];
  dealId?: string;
  onUpdateStatus: (id: string, status: string) => void;
  onOrder: (id: string, vendorName: string, vendorNotes?: string) => void;
  onCRSOrder?: (itemId: string, product: string) => Promise<void>;
  onAddItem: (label: string) => void;
  onUploadForItem?: (itemId: string, category: string | null, file: File) => Promise<void>;
}) {
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  const [orderingId, setOrderingId] = useState<string | null>(null);
  const [orderVendor, setOrderVendor] = useState("");
  const [orderNotes, setOrderNotes] = useState("");
  const [showAddForm, setShowAddForm] = useState(false);
  const [newItemLabel, setNewItemLabel] = useState("");
  const [crsLoading, setCrsLoading] = useState<string | null>(null);
  const [uploadingId, setUploadingId] = useState<string | null>(null);
  const fileInputRefs = useRef<Record<string, HTMLInputElement | null>>({});
  const [crsError, setCrsError] = useState<Record<string, string>>({});

  // Group items
  const groups: Record<string, ChecklistItemData[]> = {};
  for (const item of items) {
    if (!groups[item.group]) groups[item.group] = [];
    groups[item.group].push(item);
  }

  const toggleGroup = (group: string) => {
    setCollapsed((prev) => ({ ...prev, [group]: !prev[group] }));
  };

  const handleOrder = (id: string) => {
    if (orderVendor.trim()) {
      onOrder(id, orderVendor.trim(), orderNotes.trim() || undefined);
      setOrderingId(null);
      setOrderVendor("");
      setOrderNotes("");
    }
  };

  const totalRequired = items.filter((i) => i.required).length;
  const receivedRequired = items.filter(
    (i) => i.required && (i.status === "received" || i.status === "approved")
  ).length;

  return (
    <div className="rounded-lg border border-border bg-card">
      <div className="p-3 border-b border-border">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold">Internal / UW Items</h3>
          <Badge
            variant="outline"
            className={`text-[10px] ${receivedRequired < totalRequired ? "border-amber-300 text-amber-700" : "border-green-300 text-green-700"}`}
          >
            {receivedRequired}/{totalRequired}
          </Badge>
        </div>
        <div className="mt-1.5 h-1 bg-muted rounded-full overflow-hidden">
          <div
            className={`h-full rounded-full transition-all ${receivedRequired >= totalRequired ? "bg-green-500" : "bg-blue-500"}`}
            style={{ width: `${(receivedRequired / Math.max(totalRequired, 1)) * 100}%` }}
          />
        </div>
      </div>

      {Object.entries(groups).map(([groupName, groupItems]) => {
        const groupReceived = groupItems.filter(
          (i) => i.status === "received" || i.status === "approved"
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
                  <div key={item.id} className="px-3 py-1.5">
                    <div className="flex items-center gap-2">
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
                        {item.vendorName && (
                          <span className="text-[10px] text-blue-500 ml-1">
                            — {item.vendorName}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <CurrencyBadge item={item} />
                        {item.status === "missing" ? (
                          <div className="flex items-center gap-1">
                            {CRS_ITEMS[item.itemKey] && dealId && onCRSOrder && (
                              <Button
                                variant="default"
                                size="sm"
                                className="h-6 text-[10px] px-2"
                                disabled={crsLoading === item.id}
                                onClick={async () => {
                                  setCrsLoading(item.id);
                                  setCrsError((prev) => { const next = { ...prev }; delete next[item.id]; return next; });
                                  try {
                                    await onCRSOrder(item.id, CRS_ITEMS[item.itemKey].product);
                                  } catch (e) {
                                    setCrsError((prev) => ({ ...prev, [item.id]: e instanceof Error ? e.message : String(e) }));
                                  } finally {
                                    setCrsLoading(null);
                                  }
                                }}
                              >
                                {crsLoading === item.id ? (
                                  <Loader2 className="w-3 h-3 mr-1 animate-spin" />
                                ) : (
                                  <Zap className="w-3 h-3 mr-1" />
                                )}
                                {CRS_ITEMS[item.itemKey].label}
                              </Button>
                            )}
                            <Button
                              variant="outline"
                              size="sm"
                              className="h-6 text-[10px] px-2"
                              onClick={() => {
                                setOrderingId(item.id);
                                setOrderVendor("");
                                setOrderNotes("");
                              }}
                            >
                              <ShoppingCart className="w-3 h-3 mr-1" />
                              Order
                            </Button>
                          </div>
                        ) : (
                          <div className="flex items-center gap-1">
                            {onUploadForItem && (
                              <>
                                <input
                                  type="file"
                                  className="hidden"
                                  ref={(el) => { fileInputRefs.current[item.id] = el; }}
                                  accept=".pdf,.jpg,.jpeg,.png,.doc,.docx,.xls,.xlsx,.json"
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
                        )}
                      </div>
                    </div>

                    {/* Inline order form */}
                    {orderingId === item.id && (
                      <div className="mt-2 ml-6 flex items-center gap-2">
                        <Input
                          placeholder="Vendor name"
                          value={orderVendor}
                          onChange={(e) => setOrderVendor(e.target.value)}
                          className="h-7 text-xs flex-1"
                          autoFocus
                        />
                        <Input
                          placeholder="Ref/notes (optional)"
                          value={orderNotes}
                          onChange={(e) => setOrderNotes(e.target.value)}
                          className="h-7 text-xs flex-1"
                        />
                        <Button
                          size="sm"
                          className="h-7 text-xs"
                          onClick={() => handleOrder(item.id)}
                          disabled={!orderVendor.trim()}
                        >
                          Confirm
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-7 text-xs"
                          onClick={() => setOrderingId(null)}
                        >
                          Cancel
                        </Button>
                      </div>
                    )}

                    {crsError[item.id] && (
                      <div className="mt-1 ml-6 text-[10px] text-red-500">
                        {crsError[item.id]}
                      </div>
                    )}

                    {item.orderedAt && item.vendorNotes && (
                      <div className="mt-0.5 ml-6 text-[10px] text-muted-foreground">
                        {item.vendorNotes}
                      </div>
                    )}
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
              placeholder="e.g. 2nd Appraisal, CDA, RentRange, AirDNA..."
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
