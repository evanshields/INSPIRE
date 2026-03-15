"use client";

import { useState } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const decisionLabels: Record<string, string> = {
  preliminarily_approved: "Pre-Approved",
  needs_review: "Needs Review",
  outside_programs: "Outside Programs",
};

const LOAN_TYPE_LABELS: Record<string, string> = {
  fix_and_flip: "Fix & Flip",
  bridge: "Bridge",
  ground_up: "Ground-Up Construction",
  dscr_rental: "DSCR Rental",
  not_sure: "Not Sure",
};

const TIMELINE_LABELS: Record<string, string> = {
  asap: "ASAP",
  "30_days": "Within 30 days",
  "60_days": "Within 60 days",
  "90_plus": "90+ days",
  exploring: "Just Exploring",
};

export function ApplicationDetail({ app, onClose, onStatusChange }: {
  app: any;
  onClose: () => void;
  onStatusChange: (id: string, status: string) => void;
}) {
  const [adminNotes, setAdminNotes] = useState(app.adminNotes || "");
  const [isSaving, setIsSaving] = useState(false);
  const appType = app._type || "prequal";

  const handleSaveNotes = async () => {
    setIsSaving(true);
    try {
      await fetch(`/api/admin/preapproval/${app.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ adminNotes }),
      });
    } catch {}
    setIsSaving(false);
  };

  const renderField = (label: string, value: any) => {
    if (value === null || value === undefined || value === "") return null;
    return (
      <div>
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="text-sm text-foreground">{typeof value === "object" ? JSON.stringify(value) : String(value)}</p>
      </div>
    );
  };

  const renderSection = (title: string, fields: [string, any][]) => {
    const validFields = fields.filter(([, v]) => v !== null && v !== undefined && v !== "");
    if (validFields.length === 0) return null;
    return (
      <div>
        <h3 className="font-medium mb-2 text-primary text-xs uppercase tracking-wider">{title}</h3>
        <div className="grid grid-cols-2 gap-3 text-sm">
          {validFields.map(([label, value]) => renderField(label, value))}
        </div>
      </div>
    );
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex justify-end">
      <div className="w-full max-w-lg bg-background h-full overflow-y-auto shadow-xl border-l border-border">
        <div className="sticky top-0 bg-background border-b border-border p-4 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-foreground">{app.id}</h2>
            <p className="text-xs text-muted-foreground">
              {appType === "quick" ? "Quick Application" : appType === "full" ? "Full Application" : "Pre-Approval"}
            </p>
          </div>
          <Button variant="ghost" size="icon" onClick={onClose}>
            <X className="w-5 h-5" />
          </Button>
        </div>
        <div className="p-4 space-y-6">

          {/* ─── Pre-Approval Fields ──────────────────────────────── */}
          {appType !== "quick" && appType !== "full" && (
            <>
              {/* Status management */}
              <div className="space-y-2">
                <Label>Status</Label>
                <Select value={app.status} onValueChange={(v) => v && onStatusChange(app.id, v)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="draft">Draft</SelectItem>
                    <SelectItem value="submitted">Submitted</SelectItem>
                    <SelectItem value="contacted">Contacted</SelectItem>
                    <SelectItem value="in_progress">In Progress</SelectItem>
                    <SelectItem value="approved">Approved</SelectItem>
                    <SelectItem value="denied">Denied</SelectItem>
                    <SelectItem value="closed">Closed</SelectItem>
                    <SelectItem value="lost">Lost</SelectItem>
                    <SelectItem value="withdrawn">Withdrawn</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {renderSection("Applicant", [
                ["Name", `${app.firstName || ""} ${app.lastName || ""}`.trim()],
                ["Email", app.email],
                ["Phone", app.phone],
                ["Decision", app.decision && decisionLabels[app.decision]],
                ["Score", app.score],
              ])}

              {app.loanDetails && renderSection("Loan Details",
                Object.entries(app.loanDetails).map(([k, v]) => [k.replace(/([A-Z])/g, " $1").trim(), v] as [string, any])
              )}

              {app.propertyInfo && renderSection("Property",
                Object.entries(app.propertyInfo).map(([k, v]) => [k.replace(/([A-Z])/g, " $1").trim(), v] as [string, any])
              )}

              {/* Admin notes */}
              <div className="space-y-2">
                <Label>Admin Notes</Label>
                <Textarea value={adminNotes} onChange={(e) => setAdminNotes(e.target.value)} className="resize-none min-h-[100px]" placeholder="Internal notes..." />
                <Button size="sm" onClick={handleSaveNotes} disabled={isSaving}>
                  {isSaving ? "Saving..." : "Save Notes"}
                </Button>
              </div>
            </>
          )}

          {/* ─── Quick App Fields ─────────────────────────────────── */}
          {appType === "quick" && (
            <>
              {renderSection("Contact", [
                ["Name", app.fullName],
                ["Email", app.email],
                ["Phone", app.phone],
              ])}

              {renderSection("Loan Details", [
                ["Loan Type", LOAN_TYPE_LABELS[app.loanType] || app.loanType],
                ["Property State", app.propertyState],
                ["Property Value", app.propertyValue],
                ["Financing Needed", app.financingNeeded],
                ["Closing Timeline", TIMELINE_LABELS[app.closingTimeline] || app.closingTimeline],
              ])}

              {renderSection("Borrower Profile", [
                ["Experience Level", app.experienceLevel ? `${app.experienceLevel} deals` : null],
                ["Credit Score Range", app.creditScoreRange],
              ])}

              {renderSection("Additional Details", [
                ["Entity Name", app.entityName],
                ["Property Address", [app.propertyAddress, app.propertyAddress2].filter(Boolean).join(", ") || null],
                ["City / State / Zip", [app.propertyCity, app.propertyState, app.propertyZip].filter(Boolean).join(", ") || null],
                ["Rehab/Construction Budget", app.rehabBudget],
                ["Monthly Rental Income", app.monthlyRent],
                ["Additional Notes", app.additionalNotes],
                ["Referral Source", app.referralSource],
              ])}

              {renderSection("Linked Applications", [
                ["Pre-Qualification ID", app.linkedPrequalId],
                ["Full Application ID", app.linkedFullAppId],
              ])}
            </>
          )}

          {/* ─── Full App Fields ──────────────────────────────────── */}
          {appType === "full" && (
            <>
              {renderSection("Status", [
                ["Status", app.status],
                ["Loan Type", LOAN_TYPE_LABELS[app.loanType] || app.loanType],
              ])}

              {app.primaryGuarantor && renderSection("Primary Guarantor", [
                ["Name", app.primaryGuarantor.fullName],
                ["Email", app.primaryGuarantor.email],
                ["Phone", app.primaryGuarantor.phone],
                ["SSN", app.primaryGuarantor.ssn ? "••••••" + app.primaryGuarantor.ssn.slice(-4) : null],
                ["Date of Birth", app.primaryGuarantor.dateOfBirth],
                ["Credit Score", app.primaryGuarantor.creditScore],
                ["Citizenship", app.primaryGuarantor.citizenship],
              ])}

              {app.entityInfo && renderSection("Entity Information", [
                ["Entity Name", app.entityInfo.entityName],
                ["Entity Type", app.entityInfo.entityType],
                ["EIN", app.entityInfo.ein ? "••••" + app.entityInfo.ein.slice(-4) : null],
                ["State of Formation", app.entityInfo.stateOfFormation],
                ["Years in Business", app.entityInfo.yearsInBusiness],
              ])}

              {app.propertyInfo && renderSection("Property",
                Object.entries(app.propertyInfo).map(([k, v]) => [k.replace(/([A-Z])/g, " $1").trim(), v] as [string, any])
              )}

              {app.loanDetails && renderSection("Loan Details",
                Object.entries(app.loanDetails).map(([k, v]) => [k.replace(/([A-Z])/g, " $1").trim(), v] as [string, any])
              )}

              {renderSection("Linked Applications", [
                ["Pre-Qualification", app.linkedPrequalId],
                ["Quick Application", app.linkedQuickAppId],
              ])}
            </>
          )}

          {/* Timestamps — all types */}
          <div className="text-xs text-muted-foreground space-y-1 border-t border-border pt-4">
            <p>Created: {new Date(app.createdAt).toLocaleString()}</p>
            {app.updatedAt && <p>Updated: {new Date(app.updatedAt).toLocaleString()}</p>}
            {app.submittedAt && <p>Submitted: {new Date(app.submittedAt).toLocaleString()}</p>}
          </div>
        </div>
      </div>
    </div>
  );
}
