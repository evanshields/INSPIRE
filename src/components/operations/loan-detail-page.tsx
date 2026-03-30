"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Loader2,
  User,
  Clock,
  RefreshCw,
  ArrowUpRight,
  Link as LinkIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  EditableSection,
  EditableArraySection,
  type FieldDef,
} from "./editable-section";
import { DealSizingCompact, DealSizingExpanded } from "./deal-sizing-card";
import { SuggestedRateCard } from "./suggested-rate-card";
import { DocumentUpload } from "./document-upload";
import { DocumentList } from "./document-list";
import { UploadTokenManager } from "./upload-token-manager";
import { ChecklistSummaryBar } from "./checklist-summary-bar";
import { BorrowerChecklistPanel } from "./borrower-checklist-panel";
import { InternalChecklistPanel } from "./internal-checklist-panel";
import { VendorReportViewer } from "./vendor-report-viewer";
import { CreditScoreSummary } from "./credit-score-summary";
import { BackgroundCheckSummary } from "./background-check-summary";
import { RequestDocumentsDialog } from "./request-documents-dialog";

// ─── Constants ───────────────────────────────────────────────────────────────

const STATUS_OPTIONS = [
  { value: "draft", label: "Draft" },
  { value: "submitted", label: "Submitted" },
  { value: "contacted", label: "Contacted" },
  { value: "in_progress", label: "In Progress" },
  { value: "approved", label: "Approved" },
  { value: "denied", label: "Denied" },
  { value: "closed", label: "Closed" },
  { value: "lost", label: "Lost" },
  { value: "withdrawn", label: "Withdrawn" },
];

const DECISION_OPTIONS = [
  { value: "preliminarily_approved", label: "Pre-Approved" },
  { value: "needs_review", label: "Needs Review" },
  { value: "outside_programs", label: "Outside Programs" },
];

const LOAN_TYPE_OPTIONS = [
  { value: "fix_and_flip", label: "Fix & Flip" },
  { value: "bridge", label: "Bridge" },
  { value: "ground_up", label: "Ground-Up Construction" },
  { value: "dscr_rental", label: "DSCR Rental" },
  { value: "not_sure", label: "Not Sure" },
];

const LOAN_TYPE_LABELS: Record<string, string> = {
  fix_and_flip: "Fix & Flip",
  bridge: "Bridge",
  ground_up: "Ground-Up Construction",
  dscr_rental: "DSCR Rental",
  not_sure: "Not Sure",
};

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

const BOOLEAN_OPTIONS = [
  { value: "true", label: "Yes" },
  { value: "false", label: "No" },
];

const statusColors: Record<string, string> = {
  draft: "bg-gray-100 text-gray-800",
  submitted: "bg-blue-100 text-blue-800",
  approved: "bg-green-100 text-green-800",
  denied: "bg-red-100 text-red-800",
  contacted: "bg-purple-100 text-purple-800",
  in_progress: "bg-cyan-100 text-cyan-800",
  closed: "bg-gray-200 text-gray-600",
};

// ─── API Helpers ─────────────────────────────────────────────────────────────

function apiUrl(appType: string, id: string) {
  if (appType === "quick") return `/api/admin/quick-applications/${id}`;
  if (appType === "full") return `/api/admin/full-applications/${id}`;
  return `/api/admin/preapproval/${id}`;
}

async function patchApp(
  appType: string,
  id: string,
  data: Record<string, any>
) {
  const res = await fetch(apiUrl(appType, id), {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error("Save failed");
}

// ─── Main Component ──────────────────────────────────────────────────────────

export function LoanDetailPage({
  id,
  appType,
}: {
  id: string;
  appType: "quick" | "prequal" | "full";
}) {
  const router = useRouter();
  const [app, setApp] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [activityLogs, setActivityLogs] = useState<any[]>([]);
  const [logsLoading, setLogsLoading] = useState(false);

  const fetchApp = useCallback(async () => {
    try {
      const res = await fetch(apiUrl(appType, id), { credentials: "include" });
      if (res.ok) {
        const json = await res.json();
        setApp(json.application || json);
      }
    } catch {}
    setLoading(false);
  }, [appType, id]);

  const fetchLogs = useCallback(async () => {
    setLogsLoading(true);
    try {
      const res = await fetch(
        `/api/admin/activity-logs?applicationId=${id}`,
        { credentials: "include" }
      );
      if (res.ok) {
        const json = await res.json();
        setActivityLogs(json.logs || []);
      }
    } catch {}
    setLogsLoading(false);
  }, [id]);

  useEffect(() => {
    fetchApp();
  }, [fetchApp]);

  const saveSection = async (fields: Record<string, any>) => {
    await patchApp(appType, id, fields);
    await fetchApp();
  };

  const saveJsonbSection =
    (key: string) => async (data: Record<string, any>) => {
      await patchApp(appType, id, { [key]: data });
      await fetchApp();
    };

  const saveJsonbArray = (key: string) => async (items: any[]) => {
    await patchApp(appType, id, { [key]: items });
    await fetchApp();
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!app) {
    return (
      <div className="text-center py-20">
        <p className="text-muted-foreground">Application not found</p>
        <Button
          variant="outline"
          className="mt-4"
          onClick={() => router.push("/loans")}
        >
          Back to Loans
        </Button>
      </div>
    );
  }

  // Derive display values
  const appName = getAppName(app, appType);
  const loanType = getLoanType(app, appType);
  const state = getPropertyState(app, appType);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <button
            onClick={() => router.push("/loans")}
            className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors py-1"
          >
            <ArrowLeft className="w-3 h-3" /> Back to Loans
          </button>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={fetchApp}>
              <RefreshCw className="w-4 h-4 sm:mr-1" /> <span className="hidden sm:inline">Refresh</span>
            </Button>
            <PromoteButton app={app} appType={appType} router={router} />
          </div>
        </div>
        <div>
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight">{id}</h1>
            <Badge className={statusColors[app.status] || "bg-gray-100 text-gray-800"}>
              {app.status?.replace(/_/g, " ")}
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground mt-1">
            {appType === "quick"
              ? "Quick Application"
              : appType === "full"
                ? "Full Application"
                : "Pre-Qualification"}
            {loanType && ` · ${LOAN_TYPE_LABELS[loanType] || loanType}`}
            {appName && ` · ${appName}`}
            {app.createdAt && ` · ${new Date(app.createdAt).toLocaleDateString()}`}
          </p>
        </div>
      </div>

      {/* Tabs */}
      <Tabs defaultValue="overview">
        <div className="overflow-x-auto scrollbar-hide -mx-4 px-4">
          <TabsList className="w-max flex-nowrap h-auto p-1">
            <TabsTrigger value="overview" className="flex-none">Overview</TabsTrigger>
            <TabsTrigger value="borrower" className="flex-none">Borrower</TabsTrigger>
            <TabsTrigger value="property" className="flex-none">Property</TabsTrigger>
            <TabsTrigger value="sizing" className="flex-none">Sizing</TabsTrigger>
            <TabsTrigger value="documents" className="flex-none">Documents</TabsTrigger>
            {(loanType === "fix_and_flip" || loanType === "ground_up") && (
              <TabsTrigger value="scope" className="flex-none">Scope</TabsTrigger>
            )}
            {appType !== "quick" && (
              <TabsTrigger value="experience" className="flex-none">Experience</TabsTrigger>
            )}
            <TabsTrigger value="admin" className="flex-none">Admin</TabsTrigger>
            <TabsTrigger value="activity" className="flex-none" onClick={fetchLogs}>
              Activity
            </TabsTrigger>
          </TabsList>
        </div>

        {/* ─── Overview Tab ────────────────────────────────────── */}
        <TabsContent value="overview" className="mt-6">
          <DealSizingCompact app={app} appType={appType} />

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-6">
            {/* Status & Assignment */}
            <div className="rounded-lg border border-border p-4 space-y-3">
              <h3 className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                Status
              </h3>
              <div>
                <Badge
                  className={`text-sm ${statusColors[app.status] || ""}`}
                >
                  {app.status?.replace(/_/g, " ")}
                </Badge>
              </div>
              {app.decision && (
                <div>
                  <p className="text-xs text-muted-foreground">Decision</p>
                  <p className="text-sm font-medium">
                    {app.decision?.replace(/_/g, " ")}
                  </p>
                </div>
              )}
              {app.assignedTo && (
                <div>
                  <p className="text-xs text-muted-foreground">Assigned To</p>
                  <p className="text-sm">{app.assignedTo}</p>
                </div>
              )}
              {app.score !== null && app.score !== undefined && (
                <div>
                  <p className="text-xs text-muted-foreground">Score</p>
                  <p className="text-sm font-bold">{app.score}</p>
                </div>
              )}
            </div>

            {/* Quick Info */}
            <div className="rounded-lg border border-border p-4 space-y-3">
              <h3 className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                Contact
              </h3>
              <div>
                <p className="text-sm font-medium">{appName || "—"}</p>
                <p className="text-xs text-muted-foreground">
                  {app.email || app.primaryGuarantor?.email || "—"}
                </p>
                <p className="text-xs text-muted-foreground">
                  {app.phone || app.primaryGuarantor?.phone || "—"}
                </p>
              </div>
            </div>

            {/* Timestamps */}
            <div className="rounded-lg border border-border p-4 space-y-3">
              <h3 className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                Timeline
              </h3>
              <div className="space-y-1 text-xs text-muted-foreground">
                {app.createdAt && (
                  <p>Created: {new Date(app.createdAt).toLocaleString()}</p>
                )}
                {app.updatedAt && (
                  <p>Updated: {new Date(app.updatedAt).toLocaleString()}</p>
                )}
                {app.submittedAt && (
                  <p>
                    Submitted: {new Date(app.submittedAt).toLocaleString()}
                  </p>
                )}
              </div>
            </div>
          </div>
        </TabsContent>

        {/* ─── Borrower Tab ────────────────────────────────────── */}
        <TabsContent value="borrower" className="mt-6 space-y-6">
          {appType === "quick" && (
            <QuickBorrowerTab app={app} onSave={saveSection} />
          )}
          {appType === "prequal" && (
            <PrequalBorrowerTab
              app={app}
              onSave={saveSection}
              onSaveJsonb={saveJsonbSection}
              onSaveArray={saveJsonbArray}
            />
          )}
          {appType === "full" && (
            <FullBorrowerTab
              app={app}
              onSaveJsonb={saveJsonbSection}
              onSaveArray={saveJsonbArray}
            />
          )}
        </TabsContent>

        {/* ─── Property & Loan Tab ─────────────────────────────── */}
        <TabsContent value="property" className="mt-6 space-y-6">
          {appType === "quick" && (
            <QuickPropertyTab app={app} onSave={saveSection} />
          )}
          {appType === "prequal" && (
            <PrequalPropertyTab
              app={app}
              onSaveJsonb={saveJsonbSection}
            />
          )}
          {appType === "full" && (
            <FullPropertyTab
              app={app}
              onSave={saveSection}
              onSaveJsonb={saveJsonbSection}
              onSaveArray={saveJsonbArray}
            />
          )}
        </TabsContent>

        {/* ─── Deal Sizing Tab ─────────────────────────────────── */}
        <TabsContent value="sizing" className="mt-6 space-y-6">
          <DealSizingExpanded app={app} appType={appType} />
          <SuggestedRateCard app={app} appType={appType} />
        </TabsContent>

        {/* ─── Documents Tab ───────────────────────────────────── */}
        <TabsContent value="documents" className="mt-6 space-y-6">
          <DocumentsTabContent
            dealId={id}
            dealType={appType}
            loanType={loanType}
            borrowerEmail={app.email || app.primaryGuarantor?.email || ""}
            borrowerName={appName}
            fullAppId={appType === "full" ? id : (app.linkedFullAppId || null)}
          />
        </TabsContent>

        {/* ─── Scope of Work Tab ───────────────────────────────── */}
        {(loanType === "fix_and_flip" || loanType === "ground_up") && (
          <TabsContent value="scope" className="mt-6 space-y-6">
            <ScopeTab
              app={app}
              appType={appType}
              onSaveJsonb={saveJsonbSection}
            />
          </TabsContent>
        )}

        {/* ─── Experience Tab ──────────────────────────────────── */}
        {appType !== "quick" && (
          <TabsContent value="experience" className="mt-6 space-y-6">
            <ExperienceTab
              app={app}
              appType={appType}
              onSaveJsonb={saveJsonbSection}
              onSaveArray={saveJsonbArray}
            />
          </TabsContent>
        )}

        {/* ─── Admin Tab ───────────────────────────────────────── */}
        <TabsContent value="admin" className="mt-6 space-y-6">
          <AdminTab app={app} appType={appType} onSave={saveSection} />
        </TabsContent>

        {/* ─── Activity Tab ────────────────────────────────────── */}
        <TabsContent value="activity" className="mt-6">
          <ActivityTab
            logs={activityLogs}
            loading={logsLoading}
            onRefresh={fetchLogs}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}

// ─── Quick App Tabs ──────────────────────────────────────────────────────────

function QuickBorrowerTab({
  app,
  onSave,
}: {
  app: any;
  onSave: (d: Record<string, any>) => Promise<void>;
}) {
  return (
    <>
      <EditableSection
        title="Contact Information"
        columns={3} showEmpty
        fields={[
          { key: "fullName", label: "Full Name" },
          { key: "email", label: "Email" },
          { key: "phone", label: "Phone" },
          { key: "entityName", label: "Entity Name" },
        ]}
        data={app}
        onSave={onSave}
      />
      <EditableSection
        title="Borrower Profile"
        columns={3} showEmpty
        fields={[
          { key: "experienceLevel", label: "Experience Level", type: "select", options: EXPERIENCE_OPTIONS },
          { key: "creditScoreRange", label: "Credit Score Range" },
        ]}
        data={app}
        onSave={onSave}
      />
    </>
  );
}

function QuickPropertyTab({
  app,
  onSave,
}: {
  app: any;
  onSave: (d: Record<string, any>) => Promise<void>;
}) {
  return (
    <>
      <EditableSection
        title="Loan Details"
        columns={3} showEmpty
        fields={[
          { key: "loanType", label: "Loan Type", type: "select", options: LOAN_TYPE_OPTIONS },
          { key: "propertyValue", label: "Property Value" },
          { key: "financingNeeded", label: "Financing Needed" },
          { key: "closingTimeline", label: "Closing Timeline", type: "select", options: TIMELINE_OPTIONS },
          { key: "rehabBudget", label: "Rehab/Construction Budget" },
          { key: "monthlyRent", label: "Monthly Rental Income" },
          { key: "afterRepairValue", label: "After Repair Value (ARV)" },
        ]}
        data={app}
        onSave={onSave}
      />
      <EditableSection
        title="Property"
        columns={3} showEmpty
        fields={[
          { key: "propertyAddress", label: "Address" },
          { key: "propertyAddress2", label: "Address Line 2" },
          { key: "propertyCity", label: "City" },
          { key: "propertyState", label: "State" },
          { key: "propertyZip", label: "Zip" },
        ]}
        data={app}
        onSave={onSave}
      />
    </>
  );
}

// ─── Pre-Qual Tabs ───────────────────────────────────────────────────────────

function PrequalBorrowerTab({
  app,
  onSave,
  onSaveJsonb,
  onSaveArray,
}: {
  app: any;
  onSave: (d: Record<string, any>) => Promise<void>;
  onSaveJsonb: (key: string) => (d: Record<string, any>) => Promise<void>;
  onSaveArray: (key: string) => (items: any[]) => Promise<void>;
}) {
  return (
    <>
      <EditableSection
        title="Applicant"
        columns={3} showEmpty
        fields={[
          { key: "firstName", label: "First Name" },
          { key: "lastName", label: "Last Name" },
          { key: "email", label: "Email" },
          { key: "phone", label: "Phone" },
        ]}
        data={app}
        onSave={onSave}
      />
      <EditableSection
        title="Entity Information"
        columns={3} showEmpty
        fields={[
          { key: "entityName", label: "Entity Name" },
          { key: "entityType", label: "Entity Type" },
          { key: "ein", label: "EIN" },
          { key: "stateOfFormation", label: "State of Formation" },
        ]}
        data={app.entityInfo || {}}
        onSave={onSaveJsonb("entityInfo")}
      />
      <EditableSection
        title="Assets"
        columns={3} showEmpty
        fields={[
          { key: "bankStatements", label: "Bank Statements" },
          { key: "cashReserves", label: "Cash Reserves" },
          { key: "otherAssets", label: "Other Assets" },
        ]}
        data={app.assets || {}}
        onSave={onSaveJsonb("assets")}
      />
      <EditableArraySection
        title="Guarantors"
        columns={3} showEmpty
        fields={[
          { key: "fullName", label: "Full Name" },
          { key: "email", label: "Email" },
          { key: "phone", label: "Phone" },
          { key: "creditScore", label: "Credit Score" },
          { key: "netWorth", label: "Net Worth" },
          { key: "experienceLevel", label: "Experience Level" },
        ]}
        items={app.guarantors || []}
        onSave={onSaveArray("guarantors")}
        itemLabel="Guarantor"
      />
    </>
  );
}

function PrequalPropertyTab({
  app,
  onSaveJsonb,
}: {
  app: any;
  onSaveJsonb: (key: string) => (d: Record<string, any>) => Promise<void>;
}) {
  return (
    <>
      <EditableSection
        title="Loan Details"
        columns={3} showEmpty
        fields={[
          { key: "loanType", label: "Loan Type" },
          { key: "loanAmount", label: "Loan Amount" },
          { key: "purchasePrice", label: "Purchase Price" },
          { key: "afterRepairValue", label: "After Repair Value (ARV)" },
          { key: "rehabBudget", label: "Rehab Budget" },
          { key: "propertyValue", label: "Property Value" },
          { key: "monthlyRent", label: "Monthly Rent" },
          { key: "annualTaxes", label: "Annual Taxes" },
          { key: "annualInsurance", label: "Annual Insurance" },
          { key: "monthlyHOA", label: "Monthly HOA" },
        ]}
        data={app.loanDetails || {}}
        onSave={onSaveJsonb("loanDetails")}
      />
      <EditableSection
        title="Property Information"
        columns={3} showEmpty
        fields={[
          { key: "propertyType", label: "Property Type" },
          { key: "propertyAddress", label: "Address" },
          { key: "propertyCity", label: "City" },
          { key: "propertyState", label: "State" },
          { key: "propertyZip", label: "Zip" },
          { key: "propertyCounty", label: "County" },
          { key: "numberOfUnits", label: "Number of Units" },
        ]}
        data={app.propertyInfo || {}}
        onSave={onSaveJsonb("propertyInfo")}
      />
    </>
  );
}

// ─── Full App Tabs ───────────────────────────────────────────────────────────

function FullBorrowerTab({
  app,
  onSaveJsonb,
  onSaveArray,
}: {
  app: any;
  onSaveJsonb: (key: string) => (d: Record<string, any>) => Promise<void>;
  onSaveArray: (key: string) => (items: any[]) => Promise<void>;
}) {
  const bgData = app.backgroundAnswers || {};
  const backgroundFields: FieldDef[] = [
    { key: "felonyConviction", label: "Felony / fraud conviction", type: "select", options: BOOLEAN_OPTIONS },
    { key: "outstandingLawsuits", label: "Party to outstanding lawsuits", type: "select", options: BOOLEAN_OPTIONS },
    { key: "outstandingJudgments", label: "Outstanding judgments", type: "select", options: BOOLEAN_OPTIONS },
    { key: "bankruptcyForeclosure", label: "Bankruptcy in past 4 years", type: "select", options: BOOLEAN_OPTIONS },
    { key: "foreclosureShortSale", label: "Foreclosure / short sale in past 3 years", type: "select", options: BOOLEAN_OPTIONS },
    { key: "delinquentObligations", label: "Delinquent on any mortgage / obligation", type: "select", options: BOOLEAN_OPTIONS },
    { key: "explanation", label: "Explanation (if any Yes)", type: "textarea" },
  ];

  return (
    <>
      <EditableSection
        title="Primary Guarantor"
        columns={3} showEmpty
        fields={[
          { key: "fullName", label: "Full Name" },
          { key: "email", label: "Email" },
          { key: "phone", label: "Phone" },
          { key: "dateOfBirth", label: "Date of Birth", type: "date" },
          { key: "ssn", label: "SSN", placeholder: "Leave blank to keep current" },
          { key: "citizenship", label: "Citizenship" },
          { key: "creditScore", label: "Credit Score" },
          { key: "maritalStatus", label: "Marital Status" },
          { key: "currentAddress", label: "Current Address" },
          { key: "currentCity", label: "City" },
          { key: "currentState", label: "State" },
          { key: "currentZip", label: "Zip" },
        ]}
        data={app.primaryGuarantor || {}}
        onSave={onSaveJsonb("primaryGuarantor")}
      />
      <EditableSection
        title="Entity Information"
        columns={3} showEmpty
        fields={[
          { key: "entityName", label: "Entity Name" },
          { key: "entityType", label: "Entity Type" },
          { key: "ein", label: "EIN", placeholder: "Leave blank to keep current" },
          { key: "stateOfFormation", label: "State of Formation" },
          { key: "yearsInBusiness", label: "Years in Business" },
          { key: "entityAddress", label: "Entity Address" },
          { key: "entityCity", label: "City" },
          { key: "entityState", label: "State" },
          { key: "entityZip", label: "Zip" },
        ]}
        data={app.entityInfo || {}}
        onSave={onSaveJsonb("entityInfo")}
      />
      <EditableArraySection
        title="Ownership Structure"
        columns={3} showEmpty
        fields={[
          { key: "name", label: "Name" },
          { key: "title", label: "Title" },
          { key: "ownershipPercentage", label: "Ownership %" },
          { key: "email", label: "Email" },
          { key: "phone", label: "Phone" },
        ]}
        items={app.ownershipStructure || []}
        onSave={onSaveArray("ownershipStructure")}
        itemLabel="Owner"
      />
      <EditableArraySection
        title="Additional Guarantors"
        columns={3} showEmpty
        fields={[
          { key: "fullName", label: "Full Name" },
          { key: "email", label: "Email" },
          { key: "phone", label: "Phone" },
          { key: "ssn", label: "SSN", placeholder: "Leave blank to keep current" },
          { key: "dateOfBirth", label: "Date of Birth", type: "date" },
          { key: "ownershipPercentage", label: "Ownership %" },
        ]}
        items={app.additionalGuarantors || []}
        onSave={onSaveArray("additionalGuarantors")}
        itemLabel="Guarantor"
      />
      <EditableSection
        title="Background Questions"
        columns={3} showEmpty
        fields={backgroundFields}
        data={stringifyBooleans(bgData)}
        onSave={async (d) => {
          const parsed: Record<string, any> = {};
          for (const [k, v] of Object.entries(d)) {
            if (k === "explanation") parsed[k] = v;
            else parsed[k] = v === "true";
          }
          await onSaveJsonb("backgroundAnswers")(parsed);
        }}
      />
      <EditableSection
        title="Personal Financial Statement"
        columns={3} showEmpty
        fields={[
          { key: "cashAndEquivalents", label: "Cash & Equivalents" },
          { key: "stocksBonds", label: "Stocks & Bonds" },
          { key: "retirementAccounts", label: "Retirement Accounts" },
          { key: "realEstateOwned", label: "Real Estate Owned" },
          { key: "otherAssets", label: "Other Assets" },
          { key: "totalAssets", label: "Total Assets" },
          { key: "mortgages", label: "Mortgages" },
          { key: "creditCardDebt", label: "Credit Card Debt" },
          { key: "otherLiabilities", label: "Other Liabilities" },
          { key: "totalLiabilities", label: "Total Liabilities" },
          { key: "netWorth", label: "Net Worth" },
          { key: "annualIncome", label: "Annual Income" },
        ]}
        data={app.financialStatement || {}}
        onSave={onSaveJsonb("financialStatement")}
      />
    </>
  );
}

function FullPropertyTab({
  app,
  onSave,
  onSaveJsonb,
  onSaveArray,
}: {
  app: any;
  onSave: (d: Record<string, any>) => Promise<void>;
  onSaveJsonb: (key: string) => (d: Record<string, any>) => Promise<void>;
  onSaveArray: (key: string) => (items: any[]) => Promise<void>;
}) {
  return (
    <>
      <EditableSection
        title="Loan Details"
        columns={3} showEmpty
        fields={[
          { key: "loanType", label: "Loan Type", type: "select", options: LOAN_TYPE_OPTIONS },
          { key: "loanPurpose", label: "Loan Purpose" },
          { key: "exitStrategy", label: "Exit Strategy" },
          { key: "targetCloseDate", label: "Target Close Date", type: "date" },
          { key: "requestedLoanAmount", label: "Requested Loan Amount" },
          { key: "loanTerm", label: "Loan Term (months)" },
        ]}
        data={app}
        onSave={onSave}
      />
      <EditableArraySection
        title="Subject Properties"
        columns={3} showEmpty
        fields={[
          { key: "address", label: "Address" },
          { key: "city", label: "City" },
          { key: "state", label: "State" },
          { key: "zip", label: "Zip" },
          { key: "propertyType", label: "Property Type" },
          { key: "units", label: "Units" },
          { key: "purchasePrice", label: "Purchase Price" },
          { key: "currentValue", label: "Current Value" },
          { key: "afterRepairValue", label: "After Repair Value (ARV)" },
          { key: "monthlyRent", label: "Monthly Rent" },
          { key: "annualTaxes", label: "Annual Taxes" },
          { key: "annualInsurance", label: "Annual Insurance" },
          { key: "monthlyHOA", label: "Monthly HOA" },
        ]}
        items={
          Array.isArray(app.properties)
            ? app.properties
            : app.properties
              ? [app.properties]
              : []
        }
        onSave={onSaveArray("properties")}
        itemLabel="Property"
      />
      <EditableArraySection
        title="Third Party Contacts"
        columns={3} showEmpty
        fields={[
          { key: "role", label: "Role" },
          { key: "name", label: "Name" },
          { key: "company", label: "Company" },
          { key: "email", label: "Email" },
          { key: "phone", label: "Phone" },
        ]}
        items={
          Array.isArray(app.thirdPartyContacts)
            ? app.thirdPartyContacts
            : app.thirdPartyContacts
              ? [app.thirdPartyContacts]
              : []
        }
        onSave={onSaveArray("thirdPartyContacts")}
        itemLabel="Contact"
      />
    </>
  );
}

// ─── Scope of Work Tab ───────────────────────────────────────────────────────

function ScopeTab({
  app,
  appType,
  onSaveJsonb,
}: {
  app: any;
  appType: string;
  onSaveJsonb: (key: string) => (d: Record<string, any>) => Promise<void>;
}) {
  if (appType !== "full") {
    return (
      <div className="text-center py-12 text-muted-foreground text-sm">
        Scope of work is available on Full Applications.
      </div>
    );
  }

  return (
    <EditableSection
      title="Scope of Work"
      columns={3} showEmpty
      fields={[
        { key: "totalBudget", label: "Total Budget" },
        { key: "completedAmount", label: "Completed Amount" },
        { key: "timeline", label: "Timeline" },
        { key: "exitStrategy", label: "Exit Strategy" },
        { key: "scopeDescription", label: "Scope Description", type: "textarea" },
        { key: "contractorName", label: "Contractor Name" },
        { key: "contractorPhone", label: "Contractor Phone" },
        { key: "permitStatus", label: "Permit Status" },
      ]}
      data={app.scopeOfWork || {}}
      onSave={onSaveJsonb("scopeOfWork")}
    />
  );
}

// ─── Experience Tab ──────────────────────────────────────────────────────────

function ExperienceTab({
  app,
  appType,
  onSaveJsonb,
  onSaveArray,
}: {
  app: any;
  appType: string;
  onSaveJsonb: (key: string) => (d: Record<string, any>) => Promise<void>;
  onSaveArray: (key: string) => (items: any[]) => Promise<void>;
}) {
  if (appType === "prequal") {
    return (
      <EditableSection
        title="Additional"
        columns={3} showEmpty
        fields={[
          { key: "additionalComments", label: "Comments", type: "textarea" },
        ]}
        data={app}
        onSave={async (d) => {
          // Direct save for prequal top-level fields
          const url = `/api/admin/preapproval/${app.id}`;
          const res = await fetch(url, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            credentials: "include",
            body: JSON.stringify(d),
          });
          if (!res.ok) throw new Error("Save failed");
        }}
      />
    );
  }

  // Full app
  return (
    <>
      <EditableSection
        title="Experience Summary"
        columns={3} showEmpty
        fields={[
          { key: "totalProjectsCompleted", label: "Total Projects Completed" },
          { key: "fixAndFlipCount", label: "Fix & Flip Projects" },
          { key: "groundUpCount", label: "Ground-Up Projects" },
          { key: "rentalCount", label: "Rental Properties" },
          { key: "yearsExperience", label: "Years Experience" },
          { key: "description", label: "Description", type: "textarea" },
        ]}
        data={app.experience || {}}
        onSave={onSaveJsonb("experience")}
      />
      <EditableArraySection
        title="Real Estate Owned (SREO)"
        columns={3} showEmpty
        fields={[
          { key: "propertyAddress", label: "Address" },
          { key: "propertyCity", label: "City" },
          { key: "propertyState", label: "State" },
          { key: "propertyType", label: "Property Type" },
          { key: "marketValue", label: "Market Value" },
          { key: "mortgageBalance", label: "Mortgage Balance" },
          { key: "monthlyRent", label: "Monthly Rent" },
          { key: "status", label: "Status" },
        ]}
        items={app.sreoOwned || []}
        onSave={onSaveArray("sreoOwned")}
        itemLabel="Property"
      />
      <EditableArraySection
        title="Recently Sold (Last 36 Months)"
        columns={3} showEmpty
        fields={[
          { key: "propertyAddress", label: "Address" },
          { key: "propertyCity", label: "City" },
          { key: "propertyState", label: "State" },
          { key: "propertyType", label: "Property Type" },
          { key: "purchasePrice", label: "Purchase Price" },
          { key: "rehabCost", label: "Rehab Cost" },
          { key: "dispositionPrice", label: "Sale Price" },
        ]}
        items={app.sreoSold || []}
        onSave={onSaveArray("sreoSold")}
        itemLabel="Property"
      />
    </>
  );
}

// ─── Admin Tab ───────────────────────────────────────────────────────────────

function AdminTab({
  app,
  appType,
  onSave,
}: {
  app: any;
  appType: string;
  onSave: (d: Record<string, any>) => Promise<void>;
}) {
  const statusFields: FieldDef[] = [
    {
      key: "status",
      label: "Status",
      type: "select",
      options: STATUS_OPTIONS,
    },
  ];

  const adminFields: FieldDef[] = [
    { key: "adminNotes", label: "Admin Notes", type: "textarea" },
    { key: "assignedTo", label: "Assigned To" },
  ];

  const decisionFields: FieldDef[] =
    appType !== "full"
      ? [
          {
            key: "decision",
            label: "Decision",
            type: "select",
            options: DECISION_OPTIONS,
          },
          { key: "score", label: "Score" },
        ]
      : [];

  return (
    <>
      <EditableSection
        title="Status"
        columns={3} showEmpty
        fields={statusFields}
        data={app}
        onSave={onSave}
      />
      <EditableSection
        title="Admin"
        columns={3} showEmpty
        fields={[...adminFields, ...decisionFields]}
        data={app}
        onSave={onSave}
      />
      {appType === "full" && (
        <EditableSection
          title="Signatures & Certifications"
          columns={3} showEmpty
          fields={[
            { key: "certificationSigned", label: "Certification Signed", type: "boolean" },
            { key: "creditAuthSigned", label: "Credit Auth Signed", type: "boolean" },
            { key: "signatureName", label: "Signer Name", type: "readonly" },
            { key: "signatureDate", label: "Signature Date", type: "readonly" },
          ]}
          data={{
            ...app,
            signatureDate: app.signatureDate
              ? new Date(app.signatureDate).toLocaleDateString()
              : "",
          }}
          onSave={onSave}
        />
      )}
      <LinkedApplications app={app} appType={appType} />
    </>
  );
}

// ─── Activity Tab ────────────────────────────────────────────────────────────

function ActivityTab({
  logs,
  loading,
  onRefresh,
}: {
  logs: any[];
  loading: boolean;
  onRefresh: () => void;
}) {
  useEffect(() => {
    if (logs.length === 0 && !loading) onRefresh();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (logs.length === 0) {
    return (
      <div className="text-center py-12 text-muted-foreground text-sm">
        No activity recorded yet.
      </div>
    );
  }

  return (
    <div className="space-y-0 max-w-3xl">
      {logs.map((log, i) => (
        <div key={log.id} className="relative pl-6 pb-6">
          {i < logs.length - 1 && (
            <div className="absolute left-[11px] top-6 bottom-0 w-px bg-border" />
          )}
          <div className="absolute left-0 top-1.5 w-[22px] h-[22px] rounded-full bg-background border-2 border-primary flex items-center justify-center">
            <div className="w-2 h-2 rounded-full bg-primary" />
          </div>
          <div className="ml-2">
            <p className="text-sm text-foreground">{log.description}</p>
            <div className="flex items-center gap-2 mt-1 text-xs text-muted-foreground">
              <User className="w-3 h-3" />
              <span>
                {log.performedByName || log.performedBy || "System"}
              </span>
              <Clock className="w-3 h-3 ml-2" />
              <span>{new Date(log.createdAt).toLocaleString()}</span>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

// ─── Linked Applications ─────────────────────────────────────────────────────

function LinkedApplications({ app, appType }: { app: any; appType: string }) {
  const router = useRouter();
  const links: { label: string; id: string | null; type: string }[] = [];

  if (appType === "quick") {
    links.push({ label: "Pre-Qualification", id: app.linkedPrequalId, type: "prequal" });
    links.push({ label: "Full Application", id: app.linkedFullAppId, type: "full" });
  } else if (appType === "prequal") {
    links.push({ label: "Full Application", id: app.linkedFullAppId, type: "full" });
  } else {
    links.push({ label: "Pre-Qualification", id: app.linkedPrequalId, type: "prequal" });
    links.push({ label: "Quick Application", id: app.linkedQuickAppId, type: "quick" });
  }

  return (
    <div>
      <h3 className="font-medium text-primary text-xs uppercase tracking-wider mb-2">
        Linked Applications
      </h3>
      <div className="grid grid-cols-2 gap-3 text-sm">
        {links.map((l) => (
          <div key={l.label}>
            <p className="text-xs text-muted-foreground mb-1">{l.label}</p>
            {l.id ? (
              <button
                onClick={() => router.push(`/loans/${l.id}?type=${l.type}`)}
                className="text-sm text-primary hover:underline font-medium"
              >
                {l.id}
              </button>
            ) : (
              <p className="text-sm text-muted-foreground">—</p>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Promote Button ──────────────────────────────────────────────────────────

function PromoteButton({
  app,
  appType,
  router,
}: {
  app: any;
  appType: string;
  router: any;
}) {
  const [promoting, setPromoting] = useState(false);

  if (appType === "quick" && !app.linkedPrequalId) {
    return (
      <Button
        size="sm"
        disabled={promoting}
        onClick={async () => {
          setPromoting(true);
          try {
            const res = await fetch("/api/admin/promote/quick-to-prequal", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              credentials: "include",
              body: JSON.stringify({ quickAppId: app.id }),
            });
            const json = await res.json();
            if (res.ok && json.id) {
              router.push(`/loans/${json.id}?type=prequal`);
            }
          } catch {}
          setPromoting(false);
        }}
      >
        {promoting ? (
          <Loader2 className="w-4 h-4 animate-spin mr-1" />
        ) : (
          <ArrowUpRight className="w-4 h-4 mr-1" />
        )}
        Promote to Pre-Qual
      </Button>
    );
  }

  if (appType === "quick" && app.linkedPrequalId) {
    return (
      <Button
        variant="outline"
        size="sm"
        onClick={() => router.push(`/loans/${app.linkedPrequalId}?type=prequal`)}
      >
        <LinkIcon className="w-4 h-4 mr-1" /> View Pre-Qual
      </Button>
    );
  }

  if (appType === "prequal" && !app.linkedFullAppId) {
    return (
      <Button
        size="sm"
        disabled={promoting}
        onClick={async () => {
          setPromoting(true);
          try {
            const res = await fetch("/api/admin/promote/prequal-to-full", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              credentials: "include",
              body: JSON.stringify({ prequalId: app.id }),
            });
            const json = await res.json();
            if (res.ok && json.id) {
              router.push(`/loans/${json.id}?type=full`);
            }
          } catch {}
          setPromoting(false);
        }}
      >
        {promoting ? (
          <Loader2 className="w-4 h-4 animate-spin mr-1" />
        ) : (
          <ArrowUpRight className="w-4 h-4 mr-1" />
        )}
        Start Full Application
      </Button>
    );
  }

  if (appType === "prequal" && app.linkedFullAppId) {
    return (
      <Button
        variant="outline"
        size="sm"
        onClick={() => router.push(`/loans/${app.linkedFullAppId}?type=full`)}
      >
        <LinkIcon className="w-4 h-4 mr-1" /> View Full App
      </Button>
    );
  }

  // Full app — show links back
  if (appType === "full") {
    const links = [];
    if (app.linkedPrequalId) links.push({ id: app.linkedPrequalId, type: "prequal", label: "Pre-Qual" });
    if (app.linkedQuickAppId) links.push({ id: app.linkedQuickAppId, type: "quick", label: "Quick App" });
    if (links.length === 0) return null;
    return (
      <div className="flex gap-2">
        {links.map((l) => (
          <Button
            key={l.id}
            variant="outline"
            size="sm"
            onClick={() => router.push(`/loans/${l.id}?type=${l.type}`)}
          >
            <LinkIcon className="w-4 h-4 mr-1" /> {l.label}
          </Button>
        ))}
      </div>
    );
  }

  return null;
}

// ─── Documents Tab Content ───────────────────────────────────────────────────

function DocumentsTabContent({
  dealId,
  dealType,
  loanType,
  borrowerEmail,
  borrowerName,
  fullAppId,
}: {
  dealId: string;
  dealType: string;
  loanType: string | null;
  borrowerEmail: string;
  borrowerName: string;
  fullAppId?: string | null;
}) {
  const [items, setItems] = useState<any[]>([]);
  const [summary, setSummary] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [showRequestDialog, setShowRequestDialog] = useState(false);
  const [dealData, setDealData] = useState<{ creditScores?: any; backgroundFlags?: any } | null>(null);

  const fetchChecklist = useCallback(async () => {
    try {
      const params = new URLSearchParams({ dealId, dealType });
      if (loanType) params.set("loanType", loanType);
      const res = await fetch(`/api/admin/checklist?${params}`, { credentials: "include" });
      if (res.ok) {
        const data = await res.json();
        setItems(data.items || []);
        setSummary(data.summary || null);
      }
    } catch {}
    setLoading(false);
  }, [dealId, dealType, loanType]);

  const fetchDealData = useCallback(async () => {
    try {
      const res = await fetch(`/api/admin/pipeline/deals/${dealId}`, { credentials: "include" });
      if (res.ok) {
        const data = await res.json();
        setDealData(data.deal || data);
      }
    } catch {}
  }, [dealId]);

  useEffect(() => {
    fetchChecklist();
    fetchDealData();
  }, [fetchChecklist, fetchDealData]);

  const handleUpdateStatus = async (itemId: string, status: string) => {
    try {
      await fetch(`/api/admin/checklist/${itemId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ status }),
      });
      fetchChecklist();
    } catch {}
  };

  const handleOrder = async (itemId: string, vendorName: string, vendorNotes?: string) => {
    try {
      await fetch(`/api/admin/checklist/${itemId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ status: "ordered", vendorName, vendorNotes }),
      });
      fetchChecklist();
    } catch {}
  };

  const handleAddItem = async (label: string, source: "borrower" | "internal") => {
    try {
      await fetch("/api/admin/checklist/add", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ dealId, dealType, label, source }),
      });
      fetchChecklist();
    } catch {}
  };

  const handleCRSOrder = async (checklistItemId: string, product: string) => {
    const res = await fetch("/api/admin/vendor-orders/crs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ dealId, checklistItemId, product }),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || "CRS order failed");
    }
    fetchChecklist();
    fetchDealData(); // refresh credit scores & background flags
    return data;
  };

  const borrowerItems = items.filter((i) => i.source === "borrower");
  const internalItems = items.filter((i) => i.source === "internal");
  const missingBorrowerItems = borrowerItems.filter(
    (i) => i.status === "missing" || i.status === "requested"
  );

  const handleUploadForItem = async (itemId: string, category: string | null, file: File) => {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("dealId", dealId);
    formData.append("dealType", dealType);
    if (category) formData.append("category", category);

    const res = await fetch("/api/admin/documents/upload", {
      method: "POST",
      credentials: "include",
      body: formData,
    });

    const json = await res.json();
    if (!res.ok) throw new Error(json.error || "Upload failed");

    // Link document to checklist item and mark received
    await fetch(`/api/admin/checklist/${itemId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ status: "received", documentId: json.document?.id }),
    });

    fetchChecklist();
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <ChecklistSummaryBar
        summary={summary}
        onRequestDocuments={() => setShowRequestDialog(true)}
      />

      <Tabs defaultValue="borrower-docs">
        <TabsList className="w-max h-auto p-1">
          <TabsTrigger value="borrower-docs" className="flex-none text-xs">
            Borrower Documents
          </TabsTrigger>
          <TabsTrigger value="third-party" className="flex-none text-xs">
            3rd Party Reports
          </TabsTrigger>
        </TabsList>

        <TabsContent value="borrower-docs" className="mt-4 space-y-6">
          <BorrowerChecklistPanel
            items={borrowerItems}
            onUpdateStatus={handleUpdateStatus}
            onAddItem={(label) => handleAddItem(label, "borrower")}
            onUploadForItem={handleUploadForItem}
          />
          <DocumentUpload dealId={dealId} dealType={dealType} onUploaded={() => fetchChecklist()} />
          <DocumentList dealId={dealId} />
          <div className="border-t border-border pt-6">
            <UploadTokenManager dealId={dealId} dealType={dealType} />
          </div>
        </TabsContent>

        <TabsContent value="third-party" className="mt-4 space-y-6">
          {/* Deal-level summaries */}
          {dealData && (dealData.creditScores || dealData.backgroundFlags) && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <CreditScoreSummary creditScores={dealData.creditScores} />
              <BackgroundCheckSummary backgroundFlags={dealData.backgroundFlags} />
            </div>
          )}

          <InternalChecklistPanel
            items={internalItems}
            dealId={dealId}
            onUpdateStatus={handleUpdateStatus}
            onOrder={handleOrder}
            onCRSOrder={handleCRSOrder}
            onAddItem={(label) => handleAddItem(label, "internal")}
            onUploadForItem={handleUploadForItem}
          />
          <VendorReportViewer dealId={dealId} />
        </TabsContent>
      </Tabs>

      <RequestDocumentsDialog
        dealId={dealId}
        borrowerEmail={borrowerEmail}
        borrowerName={borrowerName}
        missingItems={missingBorrowerItems}
        open={showRequestDialog}
        onClose={() => setShowRequestDialog(false)}
        onSent={() => {
          setShowRequestDialog(false);
          fetchChecklist();
        }}
      />
    </div>
  );
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function getAppName(app: any, appType: string): string {
  if (appType === "quick") return app.fullName || "";
  if (appType === "prequal")
    return [app.firstName, app.lastName].filter(Boolean).join(" ");
  return app.primaryGuarantor?.fullName || "";
}

function getLoanType(app: any, appType: string): string {
  if (appType === "prequal") return app.loanDetails?.loanType || "";
  return app.loanType || "";
}

function getPropertyState(app: any, appType: string): string {
  if (appType === "quick") return app.propertyState || "";
  if (appType === "prequal") return app.propertyInfo?.propertyState || "";
  const props = Array.isArray(app.properties) ? app.properties[0] : null;
  return props?.state || "";
}

function stringifyBooleans(obj: Record<string, any>): Record<string, any> {
  const result: Record<string, any> = {};
  for (const [k, v] of Object.entries(obj)) {
    result[k] = typeof v === "boolean" ? String(v) : v;
  }
  return result;
}
