"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { useParams } from "next/navigation";
import {
  Upload,
  FileText,
  Loader2,
  CheckCircle,
  AlertTriangle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ACCEPTED_EXTENSIONS } from "@/lib/documents";

export default function PublicUploadPage() {
  const params = useParams();
  const token = params.token as string;

  const [tokenInfo, setTokenInfo] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [invalid, setInvalid] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [uploadedFiles, setUploadedFiles] = useState<
    { name: string; status: string }[]
  >([]);
  const [dragging, setDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch(`/api/upload/${token}`);
        if (res.ok) {
          const json = await res.json();
          setTokenInfo(json);
        } else {
          setInvalid(true);
        }
      } catch {
        setInvalid(true);
      }
      setLoading(false);
    })();
  }, [token]);

  const handleUpload = useCallback(
    async (file: File) => {
      setUploading(true);
      setError("");
      try {
        const formData = new FormData();
        formData.append("file", file);

        const res = await fetch(`/api/upload/${token}`, {
          method: "POST",
          body: formData,
        });

        const json = await res.json();
        if (!res.ok) {
          setError(json.error || "Upload failed");
          setUploadedFiles((prev) => [
            { name: file.name, status: "error" },
            ...prev,
          ]);
        } else {
          setUploadedFiles((prev) => [
            { name: file.name, status: "success" },
            ...prev,
          ]);
          // Refresh token info for updated count
          const infoRes = await fetch(`/api/upload/${token}`);
          if (infoRes.ok) setTokenInfo(await infoRes.json());
        }
      } catch {
        setError("Network error — please try again");
        setUploadedFiles((prev) => [
          { name: file.name, status: "error" },
          ...prev,
        ]);
      }
      setUploading(false);
    },
    [token]
  );

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setDragging(false);
      const files = Array.from(e.dataTransfer.files);
      if (files.length > 0) handleUpload(files[0]);
    },
    [handleUpload]
  );

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (invalid) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-6">
        <div className="text-center max-w-md">
          <AlertTriangle className="w-12 h-12 text-amber-500 mx-auto mb-4" />
          <h1 className="text-xl font-bold mb-2">Invalid or Expired Link</h1>
          <p className="text-muted-foreground text-sm">
            This upload link is no longer valid. Please contact your loan officer
            at USDV Capital for a new link.
          </p>
        </div>
      </div>
    );
  }

  const remaining = (tokenInfo?.maxUploads || 50) - (tokenInfo?.uploadCount || 0);

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="border-b border-border bg-card">
        <div className="max-w-2xl mx-auto px-6 py-4">
          <h1 className="text-lg font-bold">USDV Capital</h1>
          <p className="text-xs text-muted-foreground">Secure Document Upload</p>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-2xl mx-auto px-6 py-8 space-y-6">
        {/* Info */}
        <div className="rounded-lg border border-border p-4">
          <p className="text-sm text-muted-foreground">
            {tokenInfo?.label
              ? `Upload documents for: ${tokenInfo.label}`
              : "Upload documents for your loan application"}
          </p>
          <p className="text-xs text-muted-foreground mt-1">
            Deal: {tokenInfo?.dealId} · {remaining} uploads remaining
          </p>
        </div>

        {/* Drop zone */}
        {remaining > 0 ? (
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className={`border-2 border-dashed rounded-xl p-10 text-center cursor-pointer transition-all ${
              dragging
                ? "border-primary bg-primary/5 scale-[1.01]"
                : "border-border hover:border-primary/50"
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              className="hidden"
              accept={[...ACCEPTED_EXTENSIONS].join(",")}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleUpload(file);
                if (fileInputRef.current) fileInputRef.current.value = "";
              }}
            />
            {uploading ? (
              <div className="flex flex-col items-center gap-3">
                <Loader2 className="w-10 h-10 animate-spin text-primary" />
                <p className="text-sm text-muted-foreground">Uploading...</p>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-3">
                <Upload className="w-10 h-10 text-muted-foreground/40" />
                <div>
                  <p className="text-sm font-medium">
                    Drop a file here, or tap to browse
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    PDF, JPG, PNG, DOC, DOCX, XLS, XLSX — max 50MB
                  </p>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="rounded-lg border border-border p-6 text-center">
            <p className="text-sm text-muted-foreground">
              Maximum uploads reached. Contact your loan officer for a new link.
            </p>
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="rounded-lg border border-red-500/30 bg-red-500/5 p-3">
            <p className="text-sm text-red-500">{error}</p>
          </div>
        )}

        {/* Uploaded files */}
        {uploadedFiles.length > 0 && (
          <div className="space-y-2">
            <h3 className="text-sm font-semibold">Uploaded Files</h3>
            {uploadedFiles.map((f, i) => (
              <div
                key={i}
                className="flex items-center gap-2 p-2 rounded-lg border border-border"
              >
                {f.status === "success" ? (
                  <CheckCircle className="w-4 h-4 text-green-500 shrink-0" />
                ) : (
                  <AlertTriangle className="w-4 h-4 text-red-500 shrink-0" />
                )}
                <span className="text-sm truncate">{f.name}</span>
                <span
                  className={`text-[10px] ml-auto shrink-0 ${f.status === "success" ? "text-green-500" : "text-red-500"}`}
                >
                  {f.status === "success" ? "Uploaded" : "Failed"}
                </span>
              </div>
            ))}
          </div>
        )}

        {/* Footer */}
        <p className="text-[10px] text-muted-foreground text-center">
          Documents are securely stored and classified automatically.
          <br />
          Questions? Contact underwriting@usdvcapital.com
        </p>
      </div>
    </div>
  );
}
