"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { X, Clock, User, Loader2, Maximize2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { EditableSection, EditableArraySection, FieldDef } from "./editable-section";

// ─── Label Maps ──────────────────────────────────────────────────────────────

const LOAN_TYPE_LABELS: Record<string, string> = {
  fix_and_flip: "Fix & Flip",
  bridge: "Bridge",
  ground_up: "Ground-Up Construction",
  dscr_rental: "DSCR Rental",
  not_sure: "Not Sure",
};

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

// ─── API Helpers ─────────────────────────────────────────────────────────────

function apiUrl(appType: string, id: string) {
  if (appType === "quick") return `/api/admin/quick-applications/${id}`;
  if (appType === "full") return `/api/admin/full-applications/${id}`;
  return `/api/admin/preapproval/${id}`;
}

async function patchApp(appType: string, id: string, data: Record<string, any>) {
  const res = await fetch(apiUrl(appType, id), {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error("Save failed");
}

// ─── Main Component ──────────────────────────────────────────────────────────

export function ApplicationDetail({
  app: initialApp,
  onClose,
  onStatusChange,
  onAppUpdated,
}: {
  app: any;
  onClose: () => void;
  onStatusChange: (id: string, status: string) => void;
  onAppUpdated?: () => void;
}) {
  const router = useRouter();
  const [app, setApp] = useState(initialApp);
  const [activityLogs, setActivityLogs] = useState<any[]>([]);
  const [logsLoading, setLogsLoading] = useState(false);
  const appType = app._type || "prequal";

  // Refresh app data after edits
  const refreshApp = useCallback(async () => {
    try {
      const res = await fetch(apiUrl(appType, app.id), { credentials: "include" });
      if (res.ok) {
        const json = await res.json();
        const fresh = json.application || json;
        fresh._type = appType;
        setApp(fresh);
        onAppUpdated?.();
      }
    } catch {}
  }, [appType, app.id, onAppUpdated]);

  const fetchLogs = useCallback(async () => {
    setLogsLoading(true);
    try {
      const res = await fetch(`/api/admin/activity-logs?applicationId=${app.id}`, { credentials: "include" });
      if (res.ok) {
        const json = await res.json();
        setActivityLogs(json.logs || []);
      }
    } catch {}
    setLogsLoading(false);
  }, [app.id]);

  // Save helper that patches + refreshes
  const saveSection = async (fields: Record<string, any>) => {
    await patchApp(appType, app.id, fields);
    await refreshApp();
  };

  // Save JSONB section (wraps value under a key)
  const saveJsonbSection = (key: string) => async (data: Record<string, any>) => {
    await patchApp(appType, app.id, { [key]: data });
    await refreshApp();
  };

  // Save JSONB array section
  const saveJsonbArray = (key: string) => async (items: any[]) => {
    await patchApp(appType, app.id, { [key]: items });
    await refreshApp();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex justify-end">
      <div className="w-full max-w-2xl bg-background h-full overflow-y-auto shadow-xl border-l border-border">
        {/* Header */}
        <div className="sticky top-0 z-10 bg-background border-b border-border p-4 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-foreground">{app.id}</h2>
            <p className="text-xs text-muted-foreground">
              {appType === "quick" ? "Quick Application" : appType === "full" ? "Full Application" : "Pre-Qualification"}
            </p>
          </div>
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="sm"
              className="text-xs text-muted-foreground"
              onClick={() => {
                onClose();
                router.push(`/loans/${app.id}?type=${appType}`);
              }}
            >
              <Maximize2 className="w-4 h-4 mr-1" /> Full View
            </Button>
            <Button variant="ghost" size="icon" onClick={onClose}>
              <X className="w-5 h-5" />
            </Button>
          </div>
        </div>

        {/* Tabs */}
        <Tabs defaultValue="details" className="p-4">
          <TabsList className="w-full">
            <TabsTrigger value="details" className="flex-1">Details</TabsTrigger>
            <TabsTrigger value="activity" className="flex-1" onClick={fetchLogs}>Activity</TabsTrigger>
            <TabsTrigger value="admin" className="flex-1">Admin</TabsTrigger>
          </TabsList>

          {/* ─── Details Tab ──────────────────────────────────────── */}
          <TabsContent value="details" className="space-y-6 mt-4">
            {appType === "quick" && <QuickAppDetails app={app} onSave={saveSection} />}
            {appType === "prequal" && <PrequalDetails app={app} onSave={saveSection} onSaveJsonb={saveJsonbSection} onSaveArray={saveJsonbArray} />}
            {appType === "full" && <FullAppDetails app={app} onSave={saveSection} onSaveJsonb={saveJsonbSection} onSaveArray={saveJsonbArray} />}

            {/* Timestamps */}
            <div className="text-xs text-muted-foreground space-y-1 border-t border-border pt-4">
              <p>Created: {new Date(app.createdAt).toLocaleString()}</p>
              {app.updatedAt && <p>Updated: {new Date(app.updatedAt).toLocaleString()}</p>}
              {app.submittedAt && <p>Submitted: {new Date(app.submittedAt).toLocaleString()}</p>}
            </div>
          </TabsContent>

          {/* ─── Activity Tab ─────────────────────────────────────── */}
          <TabsContent value="activity" className="mt-4">
            <ActivityTimeline logs={activityLogs} loading={logsLoading} onRefresh={fetchLogs} />
          </TabsContent>

          {/* ─── Admin Tab ────────────────────────────────────────── */}
          <TabsContent value="admin" className="space-y-6 mt-4">
            <AdminPanel app={app} appType={appType} onSave={saveSection} onStatusChange={onStatusChange} />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}

// ─── Quick App Details ───────────────────────────────────────────────────────

function QuickAppDetails({ app, onSave }: { app: any; onSave: (d: Record<string, any>) => Promise<void> }) {
  const contactFields: FieldDef[] = [
    { key: "fullName", label: "Full Name" },
    { key: "email", label: "Email" },
    { key: "phone", label: "Phone" },
    { key: "entityName", label: "Entity Name" },
  ];

  const loanFields: FieldDef[] = [
    { key: "loanType", label: "Loan Type", type: "select", options: LOAN_TYPE_OPTIONS },
    { key: "propertyState", label: "Property State" },
    { key: "propertyValue", label: "Property Value" },
    { key: "financingNeeded", label: "Financing Needed" },
    { key: "closingTimeline", label: "Closing Timeline", type: "select", options: TIMELINE_OPTIONS },
  ];

  const propertyFields: FieldDef[] = [
    { key: "propertyAddress", label: "Address" },
    { key: "propertyAddress2", label: "Address Line 2" },
    { key: "propertyCity", label: "City" },
    { key: "propertyZip", label: "Zip" },
  ];

  const profileFields: FieldDef[] = [
    { key: "experienceLevel", label: "Experience Level", type: "select", options: EXPERIENCE_OPTIONS },
    { key: "creditScoreRange", label: "Credit Score Range" },
    { key: "rehabBudget", label: "Rehab/Construction Budget" },
    { key: "monthlyRent", label: "Monthly Rental Income" },
  ];

  const linkedFields: FieldDef[] = [
    { key: "linkedPrequalId", label: "Pre-Qualification ID", type: "readonly" },
    { key: "linkedFullAppId", label: "Full Application ID", type: "readonly" },
  ];

  return (
    <>
      <EditableSection title="Contact" fields={contactFields} data={app} onSave={onSave} />
      <EditableSection title="Loan Details" fields={loanFields} data={app} onSave={onSave} />
      <EditableSection title="Property" fields={propertyFields} data={app} onSave={onSave} />
      <EditableSection title="Borrower Profile" fields={profileFields} data={app} onSave={onSave} />
      <EditableSection title="Linked Applications" fields={linkedFields} data={app} editable={false} onSave={onSave} />
    </>
  );
}

// ─── Pre-Qual Details ────────────────────────────────────────────────────────

function PrequalDetails({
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
  const applicantFields: FieldDef[] = [
    { key: "firstName", label: "First Name" },
    { key: "lastName", label: "Last Name" },
    { key: "email", label: "Email" },
    { key: "phone", label: "Phone" },
  ];

  const loanDetailFields: FieldDef[] = [
    { key: "loanType", label: "Loan Type" },
    { key: "loanAmount", label: "Loan Amount" },
    { key: "purchasePrice", label: "Purchase Price" },
    { key: "afterRepairValue", label: "After Repair Value" },
    { key: "rehabBudget", label: "Rehab Budget" },
    { key: "propertyValue", label: "Property Value" },
  ];

  const propertyFields: FieldDef[] = [
    { key: "propertyType", label: "Property Type" },
    { key: "propertyAddress", label: "Address" },
    { key: "propertyCity", label: "City" },
    { key: "propertyState", label: "State" },
    { key: "propertyZip", label: "Zip" },
    { key: "propertyCounty", label: "County" },
    { key: "numberOfUnits", label: "Number of Units" },
  ];

  const entityFields: FieldDef[] = [
    { key: "entityName", label: "Entity Name" },
    { key: "entityType", label: "Entity Type" },
    { key: "ein", label: "EIN" },
    { key: "stateOfFormation", label: "State of Formation" },
  ];

  const assetFields: FieldDef[] = [
    { key: "bankStatements", label: "Bank Statements" },
    { key: "cashReserves", label: "Cash Reserves" },
    { key: "otherAssets", label: "Other Assets" },
  ];

  const guarantorFields: FieldDef[] = [
    { key: "fullName", label: "Full Name" },
    { key: "email", label: "Email" },
    { key: "phone", label: "Phone" },
    { key: "creditScore", label: "Credit Score" },
    { key: "netWorth", label: "Net Worth" },
    { key: "experienceLevel", label: "Experience Level" },
  ];

  return (
    <>
      <EditableSection title="Applicant" fields={applicantFields} data={app} onSave={onSave} />
      <EditableSection
        title="Loan Details"
        fields={loanDetailFields}
        data={app.loanDetails || {}}
        onSave={onSaveJsonb("loanDetails")}
      />
      <EditableSection
        title="Property Information"
        fields={propertyFields}
        data={app.propertyInfo || {}}
        onSave={onSaveJsonb("propertyInfo")}
      />
      <EditableSection
        title="Entity Information"
        fields={entityFields}
        data={app.entityInfo || {}}
        onSave={onSaveJsonb("entityInfo")}
      />
      <EditableSection
        title="Assets"
        fields={assetFields}
        data={app.assets || {}}
        onSave={onSaveJsonb("assets")}
      />
      <EditableArraySection
        title="Guarantors"
        fields={guarantorFields}
        items={app.guarantors || []}
        onSave={onSaveArray("guarantors")}
        itemLabel="Guarantor"
      />
      <EditableSection
        title="Additional"
        fields={[{ key: "additionalComments", label: "Comments", type: "textarea" }]}
        data={app}
        onSave={onSave}
      />
    </>
  );
}

// ─── Full App Details ────────────────────────────────────────────────────────

function FullAppDetails({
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
  // Primary Guarantor
  const guarantorFields: FieldDef[] = [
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
  ];

  // Entity Info
  const entityFields: FieldDef[] = [
    { key: "entityName", label: "Entity Name" },
    { key: "entityType", label: "Entity Type" },
    { key: "ein", label: "EIN", placeholder: "Leave blank to keep current" },
    { key: "stateOfFormation", label: "State of Formation" },
    { key: "yearsInBusiness", label: "Years in Business" },
    { key: "entityAddress", label: "Entity Address" },
    { key: "entityCity", label: "City" },
    { key: "entityState", label: "State" },
    { key: "entityZip", label: "Zip" },
  ];

  // Ownership Structure
  const ownerFields: FieldDef[] = [
    { key: "name", label: "Name" },
    { key: "title", label: "Title" },
    { key: "ownershipPercentage", label: "Ownership %" },
    { key: "email", label: "Email" },
    { key: "phone", label: "Phone" },
  ];

  // Background Answers
  const bgData = app.backgroundAnswers || {};
  const backgroundFields: FieldDef[] = Object.keys(bgData).length > 0
    ? Object.keys(bgData).map((k) => ({
        key: k,
        label: k.replace(/([A-Z])/g, " $1").replace(/_/g, " ").trim(),
        type: "select" as const,
        options: [
          { value: "true", label: "Yes" },
          { value: "false", label: "No" },
        ],
      }))
    : [
        { key: "bankruptcyForeclosure", label: "Bankruptcy/Foreclosure", type: "select" as const, options: [{ value: "true", label: "Yes" }, { value: "false", label: "No" }] },
        { key: "outstandingJudgments", label: "Outstanding Judgments", type: "select" as const, options: [{ value: "true", label: "Yes" }, { value: "false", label: "No" }] },
        { key: "partyToLawsuit", label: "Party to Lawsuit", type: "select" as const, options: [{ value: "true", label: "Yes" }, { value: "false", label: "No" }] },
        { key: "felonyConviction", label: "Felony Conviction", type: "select" as const, options: [{ value: "true", label: "Yes" }, { value: "false", label: "No" }] },
      ];

  // Financial Statement
  const financialFields: FieldDef[] = [
    { key: "cashAndEquivalents", label: "Cash & Equivalents" },
    { key: "stocksBonds", label: "Stocks & Bonds" },
    { key: "realEstateOwned", label: "Real Estate Owned" },
    { key: "retirementAccounts", label: "Retirement Accounts" },
    { key: "otherAssets", label: "Other Assets" },
    { key: "totalAssets", label: "Total Assets" },
    { key: "mortgages", label: "Mortgages" },
    { key: "creditCardDebt", label: "Credit Card Debt" },
    { key: "otherLiabilities", label: "Other Liabilities" },
    { key: "totalLiabilities", label: "Total Liabilities" },
    { key: "netWorth", label: "Net Worth" },
    { key: "annualIncome", label: "Annual Income" },
  ];

  // Experience
  const experienceFields: FieldDef[] = [
    { key: "totalProjectsCompleted", label: "Total Projects Completed" },
    { key: "fixAndFlipCount", label: "Fix & Flip Projects" },
    { key: "groundUpCount", label: "Ground-Up Projects" },
    { key: "rentalCount", label: "Rental Properties" },
    { key: "yearsExperience", label: "Years Experience" },
    { key: "description", label: "Description", type: "textarea" },
  ];

  // SREO fields
  const sreoFields: FieldDef[] = [
    { key: "propertyAddress", label: "Address" },
    { key: "propertyCity", label: "City" },
    { key: "propertyState", label: "State" },
    { key: "propertyType", label: "Property Type" },
    { key: "marketValue", label: "Market Value" },
    { key: "mortgageBalance", label: "Mortgage Balance" },
    { key: "monthlyRent", label: "Monthly Rent" },
    { key: "status", label: "Status" },
  ];

  // Properties
  const propertyFields: FieldDef[] = [
    { key: "address", label: "Address" },
    { key: "city", label: "City" },
    { key: "state", label: "State" },
    { key: "zip", label: "Zip" },
    { key: "propertyType", label: "Property Type" },
    { key: "units", label: "Units" },
    { key: "purchasePrice", label: "Purchase Price" },
    { key: "afterRepairValue", label: "After Repair Value" },
    { key: "currentValue", label: "Current Value" },
  ];

  // Scope of Work
  const scopeFields: FieldDef[] = [
    { key: "totalBudget", label: "Total Budget" },
    { key: "timeline", label: "Timeline" },
    { key: "exitStrategy", label: "Exit Strategy" },
    { key: "scopeDescription", label: "Scope Description", type: "textarea" },
    { key: "contractorName", label: "Contractor Name" },
    { key: "contractorPhone", label: "Contractor Phone" },
    { key: "permitStatus", label: "Permit Status" },
  ];

  // Third Party Contacts
  const contactFields: FieldDef[] = [
    { key: "role", label: "Role" },
    { key: "name", label: "Name" },
    { key: "company", label: "Company" },
    { key: "email", label: "Email" },
    { key: "phone", label: "Phone" },
  ];

  // Additional Guarantors
  const addlGuarantorFields: FieldDef[] = [
    { key: "fullName", label: "Full Name" },
    { key: "email", label: "Email" },
    { key: "phone", label: "Phone" },
    { key: "ssn", label: "SSN", placeholder: "Leave blank to keep current" },
    { key: "dateOfBirth", label: "Date of Birth", type: "date" },
    { key: "ownershipPercentage", label: "Ownership %" },
  ];

  // Signatures
  const signatureFields: FieldDef[] = [
    { key: "certificationSigned", label: "Certification Signed", type: "boolean" },
    { key: "creditAuthSigned", label: "Credit Auth Signed", type: "boolean" },
    { key: "signatureName", label: "Signer Name", type: "readonly" },
    { key: "signatureDate", label: "Signature Date", type: "readonly" },
  ];

  // Linked
  const linkedFields: FieldDef[] = [
    { key: "linkedPrequalId", label: "Pre-Qualification ID", type: "readonly" },
    { key: "linkedQuickAppId", label: "Quick Application ID", type: "readonly" },
  ];

  return (
    <>
      <EditableSection
        title="Primary Guarantor"
        fields={guarantorFields}
        data={app.primaryGuarantor || {}}
        onSave={onSaveJsonb("primaryGuarantor")}
      />
      <EditableSection
        title="Entity Information"
        fields={entityFields}
        data={app.entityInfo || {}}
        onSave={onSaveJsonb("entityInfo")}
      />
      <EditableArraySection
        title="Ownership Structure"
        fields={ownerFields}
        items={app.ownershipStructure || []}
        onSave={onSaveArray("ownershipStructure")}
        itemLabel="Owner"
      />
      <EditableArraySection
        title="Additional Guarantors"
        fields={addlGuarantorFields}
        items={app.additionalGuarantors || []}
        onSave={onSaveArray("additionalGuarantors")}
        itemLabel="Guarantor"
      />
      <EditableSection
        title="Background Answers"
        fields={backgroundFields}
        data={stringifyBooleans(bgData)}
        onSave={async (d) => {
          const parsed: Record<string, any> = {};
          for (const [k, v] of Object.entries(d)) parsed[k] = v === "true";
          await onSaveJsonb("backgroundAnswers")(parsed);
        }}
      />
      <EditableSection
        title="Financial Statement"
        fields={financialFields}
        data={app.financialStatement || {}}
        onSave={onSaveJsonb("financialStatement")}
      />
      <EditableSection
        title="Experience"
        fields={experienceFields}
        data={app.experience || {}}
        onSave={onSaveJsonb("experience")}
      />
      <EditableArraySection
        title="SREO - Owned"
        fields={sreoFields}
        items={app.sreoOwned || []}
        onSave={onSaveArray("sreoOwned")}
        itemLabel="Property"
      />
      <EditableArraySection
        title="SREO - Sold (Last 36 Months)"
        fields={sreoFields}
        items={app.sreoSold || []}
        onSave={onSaveArray("sreoSold")}
        itemLabel="Property"
      />
      <EditableArraySection
        title="Subject Properties"
        fields={propertyFields}
        items={Array.isArray(app.properties) ? app.properties : app.properties ? [app.properties] : []}
        onSave={onSaveArray("properties")}
        itemLabel="Property"
      />
      <EditableSection
        title="Scope of Work"
        fields={scopeFields}
        data={app.scopeOfWork || {}}
        onSave={onSaveJsonb("scopeOfWork")}
      />
      <EditableArraySection
        title="Third Party Contacts"
        fields={contactFields}
        items={Array.isArray(app.thirdPartyContacts) ? app.thirdPartyContacts : app.thirdPartyContacts ? [app.thirdPartyContacts] : []}
        onSave={onSaveArray("thirdPartyContacts")}
        itemLabel="Contact"
      />
      <DocumentsSection documents={app.documents} scopeOfWorkFiles={app.scopeOfWorkFiles} />
      <EditableSection
        title="Signatures & Certifications"
        fields={signatureFields}
        data={{
          ...app,
          signatureDate: app.signatureDate ? new Date(app.signatureDate).toLocaleDateString() : "",
        }}
        onSave={onSave}
      />
      <EditableSection title="Linked Applications" fields={linkedFields} data={app} editable={false} onSave={onSave} />
    </>
  );
}

// ─── Documents Section (read-only) ──────────────────────────────────────────

function DocumentsSection({ documents, scopeOfWorkFiles }: { documents: any; scopeOfWorkFiles: any }) {
  const docs = documents || {};
  const sowFiles = scopeOfWorkFiles || {};
  const allEmpty = Object.keys(docs).length === 0 && Object.keys(sowFiles).length === 0;
  if (allEmpty) return null;

  return (
    <div>
      <h3 className="font-medium text-primary text-xs uppercase tracking-wider mb-2">Documents</h3>
      <div className="space-y-2 text-sm">
        {Object.entries(docs).map(([key, value]) => (
          <div key={key}>
            <p className="text-xs text-muted-foreground">{key.replace(/([A-Z])/g, " $1").trim()}</p>
            <p className="text-sm text-foreground truncate">{String(value)}</p>
          </div>
        ))}
        {Object.entries(sowFiles).map(([key, value]) => (
          <div key={key}>
            <p className="text-xs text-muted-foreground">SOW: {key}</p>
            <p className="text-sm text-foreground truncate">{String(value)}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Activity Timeline ───────────────────────────────────────────────────────

function ActivityTimeline({ logs, loading, onRefresh }: { logs: any[]; loading: boolean; onRefresh: () => void }) {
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
    <div className="space-y-0">
      {logs.map((log, i) => (
        <div key={log.id} className="relative pl-6 pb-6">
          {/* Connector line */}
          {i < logs.length - 1 && (
            <div className="absolute left-[11px] top-6 bottom-0 w-px bg-border" />
          )}
          {/* Dot */}
          <div className="absolute left-0 top-1.5 w-[22px] h-[22px] rounded-full bg-background border-2 border-primary flex items-center justify-center">
            <div className="w-2 h-2 rounded-full bg-primary" />
          </div>
          {/* Content */}
          <div className="ml-2">
            <p className="text-sm text-foreground">{log.description}</p>
            <div className="flex items-center gap-2 mt-1 text-xs text-muted-foreground">
              <User className="w-3 h-3" />
              <span>{log.performedByName || log.performedBy || "System"}</span>
              <Clock className="w-3 h-3 ml-2" />
              <span>{new Date(log.createdAt).toLocaleString()}</span>
            </div>
            {/* Diff */}
            {(log.previousValue || log.newValue) && (
              <DiffView previous={log.previousValue} next={log.newValue} />
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

function DiffView({ previous, next }: { previous: any; next: any }) {
  if (!previous && !next) return null;
  const prev = previous || {};
  const nxt = next || {};
  const allKeys = [...new Set([...Object.keys(prev), ...Object.keys(nxt)])];
  if (allKeys.length === 0) return null;

  return (
    <div className="mt-2 rounded border border-border bg-muted/30 p-2 text-xs space-y-2 overflow-hidden">
      {allKeys.map((key) => {
        const oldVal = prev[key];
        const newVal = nxt[key];
        const isArray = Array.isArray(oldVal) || Array.isArray(newVal);

        if (isArray) {
          return (
            <ArrayDiffView
              key={key}
              fieldName={key}
              oldItems={Array.isArray(oldVal) ? oldVal : []}
              newItems={Array.isArray(newVal) ? newVal : []}
            />
          );
        }

        return (
          <div key={key} className="flex flex-wrap items-start gap-1 min-w-0">
            <span className="text-muted-foreground font-medium shrink-0">{formatFieldLabel(key)}:</span>
            <div className="min-w-0 break-words">
              {oldVal !== undefined && (
                <span className="text-red-400 line-through mr-1">{formatDiffVal(oldVal)}</span>
              )}
              {newVal !== undefined && (
                <span className="text-green-400">{formatDiffVal(newVal)}</span>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function ArrayDiffView({ fieldName, oldItems, newItems }: { fieldName: string; oldItems: any[]; newItems: any[] }) {
  // Find what changed per item by comparing arrays index-by-index
  const maxLen = Math.max(oldItems.length, newItems.length);
  const changes: { index: number; field: string; oldVal: any; newVal: any }[] = [];

  for (let i = 0; i < maxLen; i++) {
    const oldItem = oldItems[i] || {};
    const newItem = newItems[i] || {};
    const itemKeys = [...new Set([...Object.keys(oldItem), ...Object.keys(newItem)])];
    for (const k of itemKeys) {
      const ov = JSON.stringify(oldItem[k] ?? null);
      const nv = JSON.stringify(newItem[k] ?? null);
      if (ov !== nv) {
        changes.push({ index: i, field: k, oldVal: oldItem[k], newVal: newItem[k] });
      }
    }
  }

  if (changes.length === 0) return null;

  // Group by item index
  const byIndex = changes.reduce<Record<number, typeof changes>>((acc, c) => {
    (acc[c.index] = acc[c.index] || []).push(c);
    return acc;
  }, {});

  const itemLabel = fieldName.replace(/s$/, ""); // "guarantors" → "guarantor"

  return (
    <div className="space-y-1">
      <span className="text-muted-foreground font-medium">{formatFieldLabel(fieldName)}:</span>
      {Object.entries(byIndex).map(([idx, itemChanges]) => {
        const itemNum = Number(idx) + 1;
        // Try to find a name for context
        const newItem = newItems[Number(idx)];
        const itemName = newItem?.fullName || newItem?.name || newItem?.firstName || "";
        const label = itemName ? `${formatFieldLabel(itemLabel)} ${itemNum} (${itemName})` : `${formatFieldLabel(itemLabel)} ${itemNum}`;

        return (
          <div key={idx} className="ml-2 space-y-0.5">
            <span className="text-muted-foreground text-[11px]">{label}</span>
            {itemChanges.map((c) => (
              <div key={c.field} className="flex flex-wrap items-start gap-1 ml-2 min-w-0">
                <span className="text-muted-foreground shrink-0">{formatFieldLabel(c.field)}:</span>
                <div className="min-w-0 break-words">
                  {c.oldVal !== undefined && c.oldVal !== null && (
                    <span className="text-red-400 line-through mr-1">{formatDiffVal(c.oldVal)}</span>
                  )}
                  {c.newVal !== undefined && c.newVal !== null && (
                    <span className="text-green-400">{formatDiffVal(c.newVal)}</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        );
      })}
    </div>
  );
}

function formatFieldLabel(field: string): string {
  return field
    .replace(/([A-Z])/g, " $1")
    .replace(/_/g, " ")
    .trim()
    .replace(/\b\w/g, (c) => c.toUpperCase())
    .replace(/^./, (c) => c.toLowerCase());
}

function formatDiffVal(v: any): string {
  if (v === null || v === undefined) return "null";
  if (typeof v === "object" && !Array.isArray(v)) {
    // Show object as "key: value" pairs
    return Object.entries(v)
      .map(([k, val]) => `${k}: ${val}`)
      .join(", ");
  }
  if (Array.isArray(v)) return `${v.length} items`;
  return String(v);
}

// ─── Admin Panel ─────────────────────────────────────────────────────────────

function AdminPanel({
  app,
  appType,
  onSave,
  onStatusChange,
}: {
  app: any;
  appType: string;
  onSave: (d: Record<string, any>) => Promise<void>;
  onStatusChange: (id: string, status: string) => void;
}) {
  const statusFields: FieldDef[] = [
    { key: "status", label: "Status", type: "select", options: STATUS_OPTIONS },
  ];

  const adminFields: FieldDef[] = [
    { key: "adminNotes", label: "Admin Notes", type: "textarea" },
    { key: "assignedTo", label: "Assigned To" },
  ];

  // Pre-qual and quick app have decision field
  const decisionFields: FieldDef[] =
    appType !== "full"
      ? [{ key: "decision", label: "Decision", type: "select", options: DECISION_OPTIONS }]
      : [];

  const scoreFields: FieldDef[] =
    appType !== "full"
      ? [{ key: "score", label: "Score" }]
      : [];

  const allAdminFields = [...adminFields, ...decisionFields, ...scoreFields];

  return (
    <>
      <EditableSection
        title="Status"
        fields={statusFields}
        data={app}
        onSave={async (d) => {
          if (d.status && d.status !== app.status) {
            onStatusChange(app.id, d.status);
          }
          await onSave(d);
        }}
      />
      <EditableSection
        title="Admin"
        fields={allAdminFields}
        data={app}
        onSave={onSave}
      />
    </>
  );
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function stringifyBooleans(obj: Record<string, any>): Record<string, any> {
  const result: Record<string, any> = {};
  for (const [k, v] of Object.entries(obj)) {
    result[k] = typeof v === "boolean" ? String(v) : v;
  }
  return result;
}
