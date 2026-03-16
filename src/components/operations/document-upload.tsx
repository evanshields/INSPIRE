"use client";

import { useState, useRef, useCallback } from "react";
import { Upload, Loader2, X, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { DOCUMENT_CATEGORIES, DOCUMENT_TYPES, ACCEPTED_EXTENSIONS } from "@/lib/documents";

export function DocumentUpload({
  dealId,
  dealType,
  onUploaded,
  uploadUrl = "/api/admin/documents/upload",
}: {
  dealId: string;
  dealType: string;
  onUploaded?: () => void;
  uploadUrl?: string;
}) {
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [category, setCategory] = useState("");
  const [uploadedFiles, setUploadedFiles] = useState<string[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleUpload = useCallback(
    async (file: File) => {
      setUploading(true);
      setError("");
      try {
        const formData = new FormData();
        formData.append("file", file);
        formData.append("dealId", dealId);
        formData.append("dealType", dealType);
        if (category) formData.append("category", category);

        const res = await fetch(uploadUrl, {
          method: "POST",
          credentials: "include",
          body: formData,
        });

        const json = await res.json();
        if (!res.ok) {
          setError(json.error || "Upload failed");
        } else {
          setUploadedFiles((prev) => [file.name, ...prev]);
          onUploaded?.();
        }
      } catch {
        setError("Network error");
      }
      setUploading(false);
    },
    [dealId, dealType, category, uploadUrl, onUploaded]
  );

  const handleMultipleUpload = useCallback(
    async (files: File[]) => {
      for (const file of files) {
        await handleUpload(file);
      }
    },
    [handleUpload]
  );

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setDragging(false);
      const files = Array.from(e.dataTransfer.files);
      if (files.length > 0) handleMultipleUpload(files);
    },
    [handleMultipleUpload]
  );

  const handleFileSelect = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const files = Array.from(e.target.files || []);
      if (files.length > 0) handleMultipleUpload(files);
      if (fileInputRef.current) fileInputRef.current.value = "";
    },
    [handleMultipleUpload]
  );

  return (
    <div className="space-y-3">
      {/* Category selector */}
      <div className="flex items-center gap-2">
        <Select value={category} onValueChange={(v) => v && setCategory(v)}>
          <SelectTrigger className="h-8 text-xs w-48">
            <SelectValue placeholder="Auto-classify" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="auto">Auto-classify</SelectItem>
            {DOCUMENT_CATEGORIES.map((c) => (
              <SelectItem key={c.value} value={c.value}>
                {c.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <span className="text-[10px] text-muted-foreground">
          Optional — leave blank to auto-classify by filename
        </span>
      </div>

      {/* Drop zone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
        className={`relative border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition-colors ${
          dragging
            ? "border-primary bg-primary/5"
            : "border-border hover:border-primary/50 hover:bg-accent/30"
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          className="hidden"
          accept={[...ACCEPTED_EXTENSIONS].join(",")}
          multiple
          onChange={handleFileSelect}
        />
        {uploading ? (
          <div className="flex flex-col items-center gap-2">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
            <p className="text-sm text-muted-foreground">Uploading...</p>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-2">
            <Upload className="w-8 h-8 text-muted-foreground/50" />
            <p className="text-sm text-muted-foreground">
              Drag & drop files, or click to browse
            </p>
            <p className="text-[10px] text-muted-foreground/60">
              PDF, JPG, PNG, DOC, DOCX, XLS, XLSX — max 50MB
            </p>
          </div>
        )}
      </div>

      {/* Error */}
      {error && (
        <div className="rounded-lg border border-red-500/30 bg-red-500/5 p-2">
          <p className="text-xs text-red-500">{error}</p>
        </div>
      )}

      {/* Recently uploaded */}
      {uploadedFiles.length > 0 && (
        <div className="space-y-1">
          <p className="text-[10px] text-muted-foreground font-medium uppercase tracking-wider">
            Just Uploaded
          </p>
          {uploadedFiles.map((name, i) => (
            <div
              key={i}
              className="flex items-center gap-2 text-xs text-green-500"
            >
              <FileText className="w-3 h-3" />
              <span>{name}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
