"use client";

import { useState } from "react";
import { Pencil, Check, X, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

// ─── Field Definition ─────────────────────────────────────────────────────────

export interface FieldDef {
  key: string;
  label: string;
  type?: "text" | "select" | "currency" | "textarea" | "boolean" | "date" | "readonly";
  options?: { value: string; label: string }[];
  placeholder?: string;
}

// ─── Editable Section ─────────────────────────────────────────────────────────

export function EditableSection({
  title,
  fields,
  data,
  onSave,
  editable = true,
  columns = 2,
  showEmpty = false,
}: {
  title: string;
  fields: FieldDef[];
  data: Record<string, any>;
  onSave: (updated: Record<string, any>) => Promise<void>;
  editable?: boolean;
  columns?: 2 | 3;
  showEmpty?: boolean;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<Record<string, any>>({});
  const [saving, setSaving] = useState(false);

  const startEdit = () => {
    const d: Record<string, any> = {};
    for (const f of fields) {
      d[f.key] = data[f.key] ?? "";
    }
    setDraft(d);
    setEditing(true);
  };

  const cancel = () => {
    setEditing(false);
    setDraft({});
  };

  const save = async () => {
    setSaving(true);
    try {
      await onSave(draft);
      setEditing(false);
    } catch {}
    setSaving(false);
  };

  const updateField = (key: string, value: any) => {
    setDraft((d) => ({ ...d, [key]: value }));
  };

  // Filter out empty fields in view mode (unless showEmpty is true)
  const visibleFields = editing || showEmpty
    ? fields
    : fields.filter((f) => {
        const v = data[f.key];
        return v !== null && v !== undefined && v !== "";
      });

  if (visibleFields.length === 0 && !editing && !showEmpty) return null;

  return (
    <div>
      <div className="flex items-center justify-between mb-2">
        <h3 className="font-medium text-primary text-xs uppercase tracking-wider">{title}</h3>
        {editable && !editing && (
          <Button variant="ghost" size="sm" className="h-6 px-2 text-xs text-muted-foreground" onClick={startEdit}>
            <Pencil className="size-3 mr-1" /> Edit
          </Button>
        )}
        {editing && (
          <div className="flex items-center gap-1">
            <Button variant="ghost" size="sm" className="h-6 px-2 text-xs" onClick={cancel} disabled={saving}>
              <X className="size-3 mr-1" /> Cancel
            </Button>
            <Button size="sm" className="h-6 px-2 text-xs" onClick={save} disabled={saving}>
              <Check className="size-3 mr-1" /> {saving ? "Saving..." : "Save"}
            </Button>
          </div>
        )}
      </div>

      <div className={`grid gap-3 text-sm grid-cols-1 ${columns === 3 ? "sm:grid-cols-2 md:grid-cols-3" : "sm:grid-cols-2"}`}>
        {visibleFields.map((f) => (
          <div key={f.key} className={f.type === "textarea" ? (columns === 3 ? "sm:col-span-2 md:col-span-3" : "sm:col-span-2") : ""}>
            <p className="text-xs text-muted-foreground mb-1">{f.label}</p>
            {editing && f.type !== "readonly" ? (
              <FieldInput field={f} value={draft[f.key] ?? ""} onChange={(v) => updateField(f.key, v)} />
            ) : (
              <p className="text-sm text-foreground">
                {formatDisplayValue(f, data[f.key])}
              </p>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Editable Array Section ───────────────────────────────────────────────────

export function EditableArraySection({
  title,
  fields,
  items,
  onSave,
  editable = true,
  itemLabel = "Item",
  columns = 2,
  showEmpty = false,
}: {
  title: string;
  fields: FieldDef[];
  items: any[];
  onSave: (updated: any[]) => Promise<void>;
  editable?: boolean;
  itemLabel?: string;
  columns?: 2 | 3;
  showEmpty?: boolean;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<any[]>([]);
  const [saving, setSaving] = useState(false);

  const startEdit = () => {
    setDraft(items.map((item) => ({ ...item })));
    setEditing(true);
  };

  const cancel = () => {
    setEditing(false);
    setDraft([]);
  };

  const save = async () => {
    setSaving(true);
    try {
      await onSave(draft);
      setEditing(false);
    } catch {}
    setSaving(false);
  };

  const addItem = () => {
    const empty: Record<string, any> = {};
    for (const f of fields) empty[f.key] = "";
    setDraft([...draft, empty]);
  };

  const removeItem = (i: number) => {
    setDraft(draft.filter((_, idx) => idx !== i));
  };

  const updateItem = (i: number, key: string, value: any) => {
    setDraft(draft.map((item, idx) => (idx === i ? { ...item, [key]: value } : item)));
  };

  if ((!items || items.length === 0) && !editing && !showEmpty) return null;

  return (
    <div>
      <div className="flex items-center justify-between mb-2">
        <h3 className="font-medium text-primary text-xs uppercase tracking-wider">{title}</h3>
        {editable && !editing && (
          <Button variant="ghost" size="sm" className="h-6 px-2 text-xs text-muted-foreground" onClick={startEdit}>
            <Pencil className="size-3 mr-1" /> Edit
          </Button>
        )}
        {editing && (
          <div className="flex items-center gap-1">
            <Button variant="ghost" size="sm" className="h-6 px-2 text-xs" onClick={cancel} disabled={saving}>
              <X className="size-3 mr-1" /> Cancel
            </Button>
            <Button size="sm" className="h-6 px-2 text-xs" onClick={save} disabled={saving}>
              <Check className="size-3 mr-1" /> {saving ? "Saving..." : "Save"}
            </Button>
          </div>
        )}
      </div>

      <div className="space-y-3">
        {(editing ? draft : items).map((item, i) => (
          <div key={i} className="rounded-lg border border-border p-3">
            <div className="flex items-center justify-between mb-2">
              <p className="text-xs font-medium text-muted-foreground">{itemLabel} {i + 1}</p>
              {editing && (
                <Button variant="ghost" size="sm" className="h-5 px-1 text-xs text-red-400" onClick={() => removeItem(i)}>
                  <Trash2 className="size-3" />
                </Button>
              )}
            </div>
            <div className={`grid gap-2 text-sm grid-cols-1 ${columns === 3 ? "sm:grid-cols-2 md:grid-cols-3" : "sm:grid-cols-2"}`}>
              {fields.map((f) => {
                const val = item[f.key];
                if (!editing && (val === null || val === undefined || val === "")) return null;
                return (
                  <div key={f.key}>
                    <p className="text-xs text-muted-foreground mb-1">{f.label}</p>
                    {editing ? (
                      <FieldInput field={f} value={item[f.key] ?? ""} onChange={(v) => updateItem(i, f.key, v)} />
                    ) : (
                      <p className="text-sm">{formatDisplayValue(f, val)}</p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        ))}

        {editing && (
          <Button variant="outline" size="sm" className="w-full text-xs" onClick={addItem}>
            <Plus className="size-3 mr-1" /> Add {itemLabel}
          </Button>
        )}
      </div>
    </div>
  );
}

// ─── Field Input ──────────────────────────────────────────────────────────────

function FieldInput({
  field,
  value,
  onChange,
}: {
  field: FieldDef;
  value: any;
  onChange: (v: any) => void;
}) {
  const type = field.type || "text";

  if (type === "select" && field.options) {
    return (
      <Select value={value || ""} onValueChange={(v) => v && onChange(v)}>
        <SelectTrigger className="h-8 text-xs">
          <SelectValue placeholder={field.placeholder || "Select..."} />
        </SelectTrigger>
        <SelectContent>
          {field.options.map((o) => (
            <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
          ))}
        </SelectContent>
      </Select>
    );
  }

  if (type === "textarea") {
    return (
      <Textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="text-xs min-h-[60px] resize-none"
        placeholder={field.placeholder}
      />
    );
  }

  if (type === "boolean") {
    return (
      <label className="flex items-center gap-2 text-xs">
        <input
          type="checkbox"
          checked={value === true || value === "true"}
          onChange={(e) => onChange(e.target.checked)}
          className="rounded"
        />
        <span>{value ? "Yes" : "No"}</span>
      </label>
    );
  }

  return (
    <Input
      type={type === "date" ? "date" : "text"}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="h-8 text-xs"
      placeholder={field.placeholder}
    />
  );
}

// ─── Display Formatting ───────────────────────────────────────────────────────

function formatDisplayValue(field: FieldDef, value: any): string {
  if (value === null || value === undefined || value === "") return "—";

  if (field.type === "boolean") {
    return value === true || value === "true" ? "Yes" : "No";
  }

  if (field.type === "select" && field.options) {
    const opt = field.options.find((o) => o.value === value);
    if (opt) return opt.label;
  }

  if (typeof value === "object") {
    return JSON.stringify(value);
  }

  return String(value);
}
