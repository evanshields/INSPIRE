"use client";

import { useState, useEffect, useCallback } from "react";
import {
  Copy,
  Plus,
  Trash2,
  Loader2,
  Link as LinkIcon,
  Check,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";

export function UploadTokenManager({
  dealId,
  dealType,
}: {
  dealId: string;
  dealType: string;
}) {
  const [tokens, setTokens] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [label, setLabel] = useState("");
  const [expiresInDays, setExpiresInDays] = useState("30");
  const [copied, setCopied] = useState<string | null>(null);

  const fetchTokens = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(
        `/api/admin/upload-tokens?dealId=${dealId}`,
        { credentials: "include" }
      );
      if (res.ok) {
        const json = await res.json();
        setTokens(json.tokens || []);
      }
    } catch {}
    setLoading(false);
  }, [dealId]);

  useEffect(() => {
    fetchTokens();
  }, [fetchTokens]);

  const handleCreate = async () => {
    setCreating(true);
    try {
      const res = await fetch("/api/admin/upload-tokens", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          dealId,
          dealType,
          label: label || undefined,
          expiresInDays: parseInt(expiresInDays) || 30,
        }),
      });
      if (res.ok) {
        setShowForm(false);
        setLabel("");
        setExpiresInDays("30");
        fetchTokens();
      }
    } catch {}
    setCreating(false);
  };

  const handleDeactivate = async (id: string) => {
    try {
      await fetch(`/api/admin/upload-tokens/${id}`, {
        method: "DELETE",
        credentials: "include",
      });
      fetchTokens();
    } catch {}
  };

  const copyLink = (url: string, id: string) => {
    navigator.clipboard.writeText(url);
    setCopied(id);
    setTimeout(() => setCopied(null), 2000);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-4">
        <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold">
          <LinkIcon className="w-3.5 h-3.5 inline mr-1" />
          Upload Links ({tokens.length})
        </h3>
        {!showForm && (
          <Button
            variant="outline"
            size="sm"
            className="h-7 text-xs"
            onClick={() => setShowForm(true)}
          >
            <Plus className="w-3 h-3 mr-1" /> New Link
          </Button>
        )}
      </div>

      {/* Create form */}
      {showForm && (
        <div className="rounded-lg border border-border p-3 space-y-2">
          <Input
            placeholder="Label (e.g., ABC Title Company)"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            className="h-8 text-xs"
          />
          <div className="flex items-center gap-2">
            <Input
              type="number"
              placeholder="30"
              value={expiresInDays}
              onChange={(e) => setExpiresInDays(e.target.value)}
              className="h-8 text-xs w-20"
            />
            <span className="text-xs text-muted-foreground">days until expiration</span>
          </div>
          <div className="flex gap-2">
            <Button
              size="sm"
              className="h-7 text-xs"
              onClick={handleCreate}
              disabled={creating}
            >
              {creating ? (
                <Loader2 className="w-3 h-3 animate-spin mr-1" />
              ) : (
                <Plus className="w-3 h-3 mr-1" />
              )}
              Create Link
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="h-7 text-xs"
              onClick={() => setShowForm(false)}
            >
              Cancel
            </Button>
          </div>
        </div>
      )}

      {/* Token list */}
      {tokens.length === 0 && !showForm ? (
        <p className="text-xs text-muted-foreground">
          No active upload links. Create one to share with third parties.
        </p>
      ) : (
        <div className="space-y-2">
          {tokens.map((t) => {
            const uploadUrl = `https://upload.usdvcapital.com/${t.token}`;
            const isExpired = new Date(t.expiresAt) < new Date();
            return (
              <div
                key={t.id}
                className="flex items-center gap-2 p-2 rounded-lg border border-border text-xs"
              >
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-medium truncate">
                      {t.label || "Upload Link"}
                    </span>
                    <Badge
                      variant="secondary"
                      className="text-[10px] shrink-0"
                    >
                      {t.uploadCount}/{t.maxUploads}
                    </Badge>
                    {isExpired && (
                      <Badge
                        className="text-[10px] bg-red-100 text-red-800 shrink-0"
                      >
                        Expired
                      </Badge>
                    )}
                  </div>
                  <p className="text-[10px] text-muted-foreground mt-0.5 truncate">
                    Expires {new Date(t.expiresAt).toLocaleDateString()}
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 shrink-0"
                  onClick={() => copyLink(uploadUrl, t.id)}
                >
                  {copied === t.id ? (
                    <Check className="w-3.5 h-3.5 text-green-500" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 text-red-400 shrink-0"
                  onClick={() => handleDeactivate(t.id)}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </Button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
