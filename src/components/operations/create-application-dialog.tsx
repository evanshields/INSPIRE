"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Plus, Zap, FileText, ClipboardList, Loader2 } from "lucide-react";

type AppType = "quick" | "prequal" | "full" | null;

const LOAN_TYPES = [
  { value: "fix_and_flip", label: "Fix & Flip" },
  { value: "bridge", label: "Bridge" },
  { value: "ground_up", label: "Ground-Up Construction" },
  { value: "dscr_rental", label: "DSCR Rental" },
  { value: "not_sure", label: "Not Sure" },
];

const TIMELINE_OPTIONS = [
  { value: "asap", label: "ASAP" },
  { value: "30_days", label: "Within 30 days" },
  { value: "60_days", label: "Within 60 days" },
  { value: "90_plus", label: "90+ days" },
  { value: "exploring", label: "Just Exploring" },
];

const EXPERIENCE_OPTIONS = [
  { value: "0", label: "0 deals" },
  { value: "1-3", label: "1-3 deals" },
  { value: "4-10", label: "4-10 deals" },
  { value: "10+", label: "10+ deals" },
];

export function CreateApplicationDialog({ onCreated }: { onCreated: (id: string, type: string) => void }) {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<1 | 2>(1);
  const [appType, setAppType] = useState<AppType>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState<Record<string, string>>({});

  const reset = () => {
    setStep(1);
    setAppType(null);
    setForm({});
    setError("");
    setSaving(false);
  };

  const update = (key: string, value: string) => {
    setForm((f) => ({ ...f, [key]: value }));
  };

  const handleCreate = async () => {
    setSaving(true);
    setError("");

    let url = "";
    let body: any = {};

    if (appType === "quick") {
      url = "/api/admin/quick-applications";
      body = {
        fullName: form.fullName,
        email: form.email,
        phone: form.phone,
        loanType: form.loanType,
        propertyState: form.propertyState,
        propertyValue: form.propertyValue,
        financingNeeded: form.financingNeeded,
        experienceLevel: form.experienceLevel,
        closingTimeline: form.closingTimeline,
        entityName: form.entityName || undefined,
      };
    } else if (appType === "prequal") {
      url = "/api/admin/preapproval";
      body = {
        firstName: form.firstName,
        lastName: form.lastName,
        email: form.email,
        phone: form.phone,
        loanDetails: form.loanType ? { loanType: form.loanType } : undefined,
      };
    } else if (appType === "full") {
      url = "/api/admin/full-applications";
      body = {
        loanType: form.loanType,
        primaryGuarantor: {
          fullName: form.fullName || undefined,
          email: form.email || undefined,
          phone: form.phone || undefined,
        },
        entityInfo: form.entityName ? { entityName: form.entityName } : undefined,
      };
    }

    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(body),
      });

      const json = await res.json();

      if (!res.ok) {
        setError(json.error || "Failed to create application");
        setSaving(false);
        return;
      }

      setOpen(false);
      reset();
      onCreated(json.id, appType!);
    } catch {
      setError("Network error");
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) reset(); }}>
      <DialogTrigger
        onClick={() => setOpen(true)}
        className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium h-9 px-3 bg-primary text-primary-foreground hover:bg-primary/90 cursor-pointer"
      >
        <Plus className="w-4 h-4" /> New Application
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{step === 1 ? "Create Application" : `New ${appType === "quick" ? "Quick App" : appType === "prequal" ? "Pre-Qualification" : "Full Application"}`}</DialogTitle>
        </DialogHeader>

        {/* Step 1: Pick type */}
        {step === 1 && (
          <div className="space-y-3 mt-2">
            {[
              { type: "quick" as const, label: "Quick Application", desc: "Fast intake — name, loan type, property basics", icon: Zap, color: "text-blue-500" },
              { type: "prequal" as const, label: "Pre-Qualification", desc: "Detailed pre-qual with scoring and entity info", icon: FileText, color: "text-green-500" },
              { type: "full" as const, label: "Full Application", desc: "Comprehensive application with all sections", icon: ClipboardList, color: "text-purple-500" },
            ].map((opt) => (
              <button
                key={opt.type}
                onClick={() => { setAppType(opt.type); setStep(2); }}
                className="w-full flex items-start gap-3 p-3 rounded-lg border border-border hover:border-primary hover:bg-accent/50 transition-colors text-left"
              >
                <opt.icon className={`w-5 h-5 mt-0.5 ${opt.color}`} />
                <div>
                  <p className="text-sm font-medium">{opt.label}</p>
                  <p className="text-xs text-muted-foreground">{opt.desc}</p>
                </div>
              </button>
            ))}
          </div>
        )}

        {/* Step 2: Form */}
        {step === 2 && appType === "quick" && (
          <div className="space-y-3 mt-2">
            <Field label="Full Name *" value={form.fullName} onChange={(v) => update("fullName", v)} />
            <Field label="Email *" value={form.email} onChange={(v) => update("email", v)} type="email" />
            <Field label="Phone *" value={form.phone} onChange={(v) => update("phone", v)} />
            <SelectField label="Loan Type *" value={form.loanType} onChange={(v) => update("loanType", v)} options={LOAN_TYPES} />
            <Field label="Property State *" value={form.propertyState} onChange={(v) => update("propertyState", v)} placeholder="e.g. FL" />
            <Field label="Property Value *" value={form.propertyValue} onChange={(v) => update("propertyValue", v)} placeholder="$" />
            <Field label="Financing Needed *" value={form.financingNeeded} onChange={(v) => update("financingNeeded", v)} placeholder="$" />
            <SelectField label="Experience Level *" value={form.experienceLevel} onChange={(v) => update("experienceLevel", v)} options={EXPERIENCE_OPTIONS} />
            <SelectField label="Closing Timeline *" value={form.closingTimeline} onChange={(v) => update("closingTimeline", v)} options={TIMELINE_OPTIONS} />
            <Field label="Entity Name" value={form.entityName} onChange={(v) => update("entityName", v)} />
            {error && <p className="text-sm text-red-500">{error}</p>}
            <div className="flex gap-2 justify-end pt-2">
              <Button variant="outline" onClick={() => { setStep(1); setForm({}); }}>Back</Button>
              <Button onClick={handleCreate} disabled={saving}>
                {saving ? <Loader2 className="w-4 h-4 animate-spin mr-1" /> : null}
                Create
              </Button>
            </div>
          </div>
        )}

        {step === 2 && appType === "prequal" && (
          <div className="space-y-3 mt-2">
            <Field label="First Name *" value={form.firstName} onChange={(v) => update("firstName", v)} />
            <Field label="Last Name *" value={form.lastName} onChange={(v) => update("lastName", v)} />
            <Field label="Email *" value={form.email} onChange={(v) => update("email", v)} type="email" />
            <Field label="Phone *" value={form.phone} onChange={(v) => update("phone", v)} />
            <SelectField label="Loan Type" value={form.loanType} onChange={(v) => update("loanType", v)} options={LOAN_TYPES} />
            {error && <p className="text-sm text-red-500">{error}</p>}
            <div className="flex gap-2 justify-end pt-2">
              <Button variant="outline" onClick={() => { setStep(1); setForm({}); }}>Back</Button>
              <Button onClick={handleCreate} disabled={saving}>
                {saving ? <Loader2 className="w-4 h-4 animate-spin mr-1" /> : null}
                Create
              </Button>
            </div>
          </div>
        )}

        {step === 2 && appType === "full" && (
          <div className="space-y-3 mt-2">
            <SelectField label="Loan Type *" value={form.loanType} onChange={(v) => update("loanType", v)} options={LOAN_TYPES} />
            <Field label="Guarantor Name" value={form.fullName} onChange={(v) => update("fullName", v)} />
            <Field label="Guarantor Email" value={form.email} onChange={(v) => update("email", v)} type="email" />
            <Field label="Guarantor Phone" value={form.phone} onChange={(v) => update("phone", v)} />
            <Field label="Entity Name" value={form.entityName} onChange={(v) => update("entityName", v)} />
            {error && <p className="text-sm text-red-500">{error}</p>}
            <div className="flex gap-2 justify-end pt-2">
              <Button variant="outline" onClick={() => { setStep(1); setForm({}); }}>Back</Button>
              <Button onClick={handleCreate} disabled={saving}>
                {saving ? <Loader2 className="w-4 h-4 animate-spin mr-1" /> : null}
                Create
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function Field({ label, value, onChange, type = "text", placeholder }: {
  label: string; value?: string; onChange: (v: string) => void; type?: string; placeholder?: string;
}) {
  return (
    <div>
      <Label className="text-xs">{label}</Label>
      <Input type={type} value={value || ""} onChange={(e) => onChange(e.target.value)} className="h-8 text-sm mt-1" placeholder={placeholder} />
    </div>
  );
}

function SelectField({ label, value, onChange, options }: {
  label: string; value?: string; onChange: (v: string) => void; options: { value: string; label: string }[];
}) {
  return (
    <div>
      <Label className="text-xs">{label}</Label>
      <Select value={value || ""} onValueChange={(v) => v && onChange(v)}>
        <SelectTrigger className="h-8 text-sm mt-1">
          <SelectValue placeholder="Select..." />
        </SelectTrigger>
        <SelectContent>
          {options.map((o) => (
            <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
