"use client";

import { useState, useEffect, useCallback } from "react";
import {
  FileText,
  ExternalLink,
  Trash2,
  Loader2,
  RefreshCw,
  AlertTriangle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CATEGORY_LABELS } from "@/lib/documents";

const STATUS_COLORS: Record<string, string> = {
  pending: "bg-amber-100 text-amber-800",
  classified: "bg-green-100 text-green-800",
  rejected: "bg-red-100 text-red-800",
  expired: "bg-gray-100 text-gray-800",
};

const METHOD_LABELS: Record<string, string> = {
  admin: "Admin",
  portal: "Borrower",
  public: "Public Link",
  email: "Email",
};

export function DocumentList({
  dealId,
  onRefresh,
}: {
  dealId: string;
  onRefresh?: () => void;
}) {
  const [docs, setDocs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState<string | null>(null);

  const fetchDocs = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(
        `/api/admin/documents?dealId=${dealId}`,
        { credentials: "include" }
      );
      if (res.ok) {
        const json = await res.json();
        setDocs(json.documents || []);
      }
    } catch {}
    setLoading(false);
  }, [dealId]);

  useEffect(() => {
    fetchDocs();
  }, [fetchDocs]);

  const handleDelete = async (doc: any) => {
    if (!confirm(`Delete "${doc.originalFilename}"?`)) return;
    setDeleting(doc.id);
    try {
      const res = await fetch(`/api/admin/documents/${doc.id}`, {
        method: "DELETE",
        credentials: "include",
      });
      if (res.ok) {
        fetchDocs();
        onRefresh?.();
      }
    } catch {}
    setDeleting(null);
  };

  const refresh = () => {
    fetchDocs();
    onRefresh?.();
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-8">
        <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-semibold">
          Documents ({docs.length})
        </h3>
        <Button variant="outline" size="sm" className="h-7 text-xs" onClick={refresh}>
          <RefreshCw className="w-3 h-3 mr-1" /> Refresh
        </Button>
      </div>

      {docs.length === 0 ? (
        <div className="text-center py-8 text-muted-foreground text-sm border border-dashed border-border rounded-lg">
          No documents uploaded yet
        </div>
      ) : (
        <div className="space-y-2">
          {docs.map((doc) => {
            const isExpiring =
              doc.expirationDate &&
              new Date(doc.expirationDate) < new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
            const isExpired =
              doc.expirationDate && new Date(doc.expirationDate) < new Date();

            return (
              <div
                key={doc.id}
                className="flex items-center gap-3 p-3 rounded-lg border border-border bg-card"
              >
                <FileText className="w-4 h-4 text-muted-foreground shrink-0" />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-medium truncate">
                      {doc.originalFilename}
                    </span>
                    {doc.category && (
                      <Badge variant="secondary" className="text-[10px]">
                        {CATEGORY_LABELS[doc.category] || doc.category}
                      </Badge>
                    )}
                    <Badge
                      className={`text-[10px] ${STATUS_COLORS[doc.status] || ""}`}
                    >
                      {doc.status}
                    </Badge>
                  </div>
                  <div className="flex items-center gap-2 mt-0.5 text-[10px] text-muted-foreground">
                    <span>{METHOD_LABELS[doc.uploadMethod] || doc.uploadMethod}</span>
                    <span>·</span>
                    <span>{doc.uploadedByName || doc.uploadedBy || "—"}</span>
                    <span>·</span>
                    <span>{new Date(doc.createdAt).toLocaleDateString()}</span>
                    {doc.fileSize && (
                      <>
                        <span>·</span>
                        <span>{(doc.fileSize / 1024).toFixed(0)}KB</span>
                      </>
                    )}
                    {doc.classificationConfidence && (
                      <>
                        <span>·</span>
                        <span>{doc.classificationConfidence}% conf</span>
                      </>
                    )}
                  </div>
                  {(isExpiring || isExpired) && (
                    <div className="flex items-center gap-1 mt-1">
                      <AlertTriangle className="w-3 h-3 text-amber-500" />
                      <span className="text-[10px] text-amber-500">
                        {isExpired
                          ? "Expired"
                          : `Expires ${new Date(doc.expirationDate).toLocaleDateString()}`}
                      </span>
                    </div>
                  )}
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  {doc.fileUrl && (
                    <a
                      href={doc.fileUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <Button variant="ghost" size="icon" className="h-7 w-7">
                        <ExternalLink className="w-3.5 h-3.5" />
                      </Button>
                    </a>
                  )}
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 text-red-400 hover:text-red-500"
                    onClick={() => handleDelete(doc)}
                    disabled={deleting === doc.id}
                  >
                    {deleting === doc.id ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Trash2 className="w-3.5 h-3.5" />
                    )}
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
