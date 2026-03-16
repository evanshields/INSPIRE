"use client";

import { useState } from "react";
import { Mail, Send, Loader2, CheckCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";

interface ChecklistItemData {
  id: string;
  itemKey: string;
  label: string;
  status: string;
  required: boolean;
  group: string;
}

export function RequestDocumentsDialog({
  dealId,
  borrowerEmail,
  borrowerName,
  missingItems,
  open,
  onClose,
  onSent,
}: {
  dealId: string;
  borrowerEmail: string;
  borrowerName: string;
  missingItems: ChecklistItemData[];
  open: boolean;
  onClose: () => void;
  onSent: () => void;
}) {
  const [email, setEmail] = useState(borrowerEmail);
  const [message, setMessage] = useState("");
  const [selectedIds, setSelectedIds] = useState<Set<string>>(
    new Set(missingItems.filter((i) => i.required).map((i) => i.id))
  );
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  const toggleItem = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleSend = async () => {
    if (!email.trim() || selectedIds.size === 0) return;
    setSending(true);
    setError("");
    try {
      const res = await fetch("/api/admin/checklist/request-documents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          dealId,
          recipientEmail: email.trim(),
          recipientName: borrowerName,
          itemIds: Array.from(selectedIds),
          message: message.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to send request");
      } else {
        setSent(true);
        onSent();
      }
    } catch {
      setError("Network error");
    }
    setSending(false);
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50" onClick={onClose}>
      <div
        className="bg-card border border-border rounded-xl shadow-2xl w-full max-w-lg mx-4 max-h-[85vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {sent ? (
          <div className="p-8 text-center">
            <CheckCircle className="w-12 h-12 text-green-500 mx-auto mb-4" />
            <h3 className="text-lg font-semibold mb-2">Request Sent</h3>
            <p className="text-sm text-muted-foreground mb-4">
              Document request emailed to {email}. Items have been marked as &quot;Requested&quot;.
            </p>
            <Button onClick={onClose}>Close</Button>
          </div>
        ) : (
          <>
            <div className="p-4 border-b border-border">
              <div className="flex items-center gap-2">
                <Mail className="w-5 h-5 text-primary" />
                <h3 className="text-sm font-semibold">Request Documents from Borrower</h3>
              </div>
            </div>

            <div className="p-4 space-y-4">
              {/* Email */}
              <div className="space-y-1">
                <label className="text-xs font-medium">Borrower Email</label>
                <Input
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  type="email"
                  className="h-8 text-sm"
                />
              </div>

              {/* Items to request */}
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-medium">
                    Items to Request ({selectedIds.size} selected)
                  </label>
                  <button
                    className="text-[10px] text-primary hover:underline"
                    onClick={() =>
                      setSelectedIds(new Set(missingItems.map((i) => i.id)))
                    }
                  >
                    Select All
                  </button>
                </div>
                <div className="border border-border rounded-md max-h-48 overflow-y-auto divide-y divide-border/50">
                  {missingItems.map((item) => (
                    <label
                      key={item.id}
                      className="flex items-center gap-2 px-3 py-2 hover:bg-muted/50 cursor-pointer"
                    >
                      <Checkbox
                        checked={selectedIds.has(item.id)}
                        onCheckedChange={() => toggleItem(item.id)}
                      />
                      <span className="text-xs flex-1">{item.label}</span>
                      {item.required && (
                        <span className="text-[9px] text-red-500">Required</span>
                      )}
                    </label>
                  ))}
                </div>
              </div>

              {/* Personal message */}
              <div className="space-y-1">
                <label className="text-xs font-medium">
                  Personal Message <span className="text-muted-foreground font-normal">(optional)</span>
                </label>
                <Textarea
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Add a note to the borrower..."
                  className="resize-none text-sm min-h-[60px]"
                />
              </div>

              {error && (
                <p className="text-xs text-red-500">{error}</p>
              )}
            </div>

            <div className="p-4 border-t border-border flex items-center justify-end gap-2">
              <Button variant="outline" size="sm" onClick={onClose}>
                Cancel
              </Button>
              <Button
                size="sm"
                onClick={handleSend}
                disabled={sending || selectedIds.size === 0 || !email.trim()}
              >
                {sending ? (
                  <><Loader2 className="w-3 h-3 mr-1.5 animate-spin" /> Sending...</>
                ) : (
                  <><Send className="w-3 h-3 mr-1.5" /> Send Request</>
                )}
              </Button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
