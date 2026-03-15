"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Loader2,
  Zap,
  FileText,
  ClipboardList,
  Building,
  User,
  DollarSign,
  MapPin,
  Briefcase,
  Shield,
} from "lucide-react";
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
import { Badge } from "@/components/ui/badge";

// ─── Constants ───────────────────────────────────────────────────────────────

const LOAN_TYPES = [
  { value: "fix_and_flip", label: "Fix & Flip", desc: "Short-term rehab loans (12-24 months)" },
  { value: "bridge", label: "Bridge", desc: "Short-term bridge financing (12-24 months)" },
  { value: "ground_up", label: "Ground-Up Construction", desc: "New construction loans (12-24 months)" },
  { value: "dscr_rental", label: "DSCR Rental", desc: "Buy-and-hold rental income (30 year)" },
  { value: "multifamily", label: "Multifamily", desc: "5+ unit apartment / multifamily financing" },
  { value: "btr", label: "Build-to-Rent (BTR)", desc: "New construction purpose-built rentals" },
  { value: "not_sure", label: "Not Sure", desc: "We'll help find the right product" },
];

const EXPERIENCE_LEVELS = [
  { value: "0", label: "0 deals", desc: "First-time investor" },
  { value: "1-3", label: "1-3 deals", desc: "Getting started" },
  { value: "4-10", label: "4-10 deals", desc: "Experienced" },
  { value: "10+", label: "10+ deals", desc: "Seasoned pro" },
];

const CREDIT_RANGES = [
  { value: "780+", label: "780+" },
  { value: "740-779", label: "740-779" },
  { value: "700-739", label: "700-739" },
  { value: "660-699", label: "660-699" },
  { value: "620-659", label: "620-659" },
  { value: "<620", label: "Below 620" },
];

const TIMELINES = [
  { value: "asap", label: "ASAP" },
  { value: "30_days", label: "Within 30 days" },
  { value: "60_days", label: "Within 60 days" },
  { value: "90_plus", label: "90+ days" },
  { value: "exploring", label: "Just Exploring" },
];

const PROPERTY_TYPES = [
  { value: "single_family", label: "Single Family" },
  { value: "multi_family", label: "Multi-Family" },
  { value: "townhome", label: "Townhome" },
  { value: "condo", label: "Condo" },
  { value: "commercial", label: "Commercial" },
  { value: "mixed_use", label: "Mixed Use" },
];

const ENTITY_TYPES = [
  { value: "llc", label: "LLC" },
  { value: "corporation", label: "Corporation" },
  { value: "limited_partnership", label: "Limited Partnership" },
  { value: "other", label: "Other" },
];

const US_STATES = [
  "AL","AZ","AR","CA","CO","CT","DC","DE","FL","GA","HI","ID","IL","IN","IA",
  "KS","KY","LA","ME","MD","MA","MI","MN","MS","MO","MT","NE","NV","NH","NJ",
  "NM","NY","NC","ND","OH","OK","OR","PA","RI","SC","SD","TN","TX","UT","VT",
  "VA","WA","WV","WI","WY",
];

type AppType = "quick" | "prequal" | "full";

// ─── Page Component ──────────────────────────────────────────────────────────

export default function NewApplicationPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialType = searchParams.get("type") as AppType | null;

  const [appType, setAppType] = useState<AppType | null>(initialType);
  const [step, setStep] = useState(initialType ? 0 : -1);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState<Record<string, any>>({});

  const update = (key: string, value: any) =>
    setForm((f) => ({ ...f, [key]: value }));

  // Step definitions per app type
  const steps = appType ? getSteps(appType, form) : [];
  const totalSteps = steps.length;
  const progress = totalSteps > 0 ? ((step + 1) / totalSteps) * 100 : 0;

  const canAdvance = () => {
    if (!appType || step < 0) return false;
    const s = steps[step];
    if (!s) return false;
    return s.requiredFields.every((f) => form[f] && String(form[f]).trim() !== "");
  };

  const handleCreate = async () => {
    setSaving(true);
    setError("");
    try {
      const { url, body } = buildPayload(appType!, form);
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(body),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Failed to create");
        setSaving(false);
        return;
      }
      // Navigate to the new application's full page
      router.push(`/loans/${json.id}?type=${appType}`);
    } catch {
      setError("Network error");
      setSaving(false);
    }
  };

  // ─── Type Selection ────────────────────────────────────────────────────────

  if (step === -1 || !appType) {
    return (
      <div className="max-w-2xl mx-auto py-8">
        <button
          onClick={() => router.push("/loans")}
          className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground mb-6"
        >
          <ArrowLeft className="w-3 h-3" /> Back to Loans
        </button>
        <h1 className="text-2xl font-bold mb-2">Create New Application</h1>
        <p className="text-muted-foreground text-sm mb-8">
          Choose the application type to get started.
        </p>
        <div className="space-y-3">
          {[
            {
              type: "quick" as const,
              label: "Quick Application",
              desc: "Fast intake — borrower contact, loan type, property basics. Takes about 2 minutes.",
              icon: Zap,
              color: "text-blue-500",
              steps: "6 steps",
            },
            {
              type: "prequal" as const,
              label: "Pre-Qualification",
              desc: "Detailed pre-qual with scoring — borrower, entity, assets, guarantors. Takes about 5 minutes.",
              icon: FileText,
              color: "text-green-500",
              steps: "7 steps",
            },
            {
              type: "full" as const,
              label: "Full Application",
              desc: "Comprehensive underwriting package — guarantors, financials, properties, scope of work. Takes 15-20 minutes.",
              icon: ClipboardList,
              color: "text-purple-500",
              steps: "9 steps",
            },
          ].map((opt) => (
            <button
              key={opt.type}
              onClick={() => {
                setAppType(opt.type);
                setStep(0);
              }}
              className="w-full flex items-start gap-4 p-5 rounded-xl border border-border hover:border-primary hover:bg-accent/50 transition-all text-left group"
            >
              <div className={`p-3 rounded-lg bg-muted group-hover:bg-primary/10 ${opt.color}`}>
                <opt.icon className="w-6 h-6" />
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <p className="text-base font-semibold">{opt.label}</p>
                  <Badge variant="secondary" className="text-[10px]">
                    {opt.steps}
                  </Badge>
                </div>
                <p className="text-sm text-muted-foreground mt-1">
                  {opt.desc}
                </p>
              </div>
              <ArrowRight className="w-5 h-5 text-muted-foreground group-hover:text-primary mt-3" />
            </button>
          ))}
        </div>
      </div>
    );
  }

  // ─── Step Form ─────────────────────────────────────────────────────────────

  const currentStep = steps[step];
  const isLastStep = step === totalSteps - 1;

  return (
    <div className="max-w-3xl mx-auto py-8">
      {/* Header */}
      <button
        onClick={() => {
          if (step === 0) {
            setAppType(null);
            setStep(-1);
          } else {
            setStep(step - 1);
          }
        }}
        className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground mb-4"
      >
        <ArrowLeft className="w-3 h-3" /> {step === 0 ? "Change type" : "Previous step"}
      </button>

      <div className="flex items-center justify-between mb-1">
        <h1 className="text-xl font-bold">
          {appType === "quick"
            ? "Quick Application"
            : appType === "prequal"
              ? "Pre-Qualification"
              : "Full Application"}
        </h1>
        <span className="text-xs text-muted-foreground">
          Step {step + 1} of {totalSteps}
        </span>
      </div>

      {/* Progress bar */}
      <div className="h-1.5 rounded-full bg-muted mb-8 overflow-hidden">
        <div
          className="h-full rounded-full bg-primary transition-all duration-300"
          style={{ width: `${progress}%` }}
        />
      </div>

      {/* Step indicators */}
      <div className="flex gap-2 mb-8 flex-wrap">
        {steps.map((s, i) => (
          <button
            key={i}
            onClick={() => i < step && setStep(i)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs transition-colors ${
              i === step
                ? "bg-primary text-primary-foreground"
                : i < step
                  ? "bg-primary/10 text-primary cursor-pointer hover:bg-primary/20"
                  : "bg-muted text-muted-foreground"
            }`}
          >
            {i < step ? (
              <Check className="w-3 h-3" />
            ) : (
              <s.icon className="w-3 h-3" />
            )}
            {s.title}
          </button>
        ))}
      </div>

      {/* Step content */}
      <div className="rounded-xl border border-border p-6 mb-6">
        <div className="flex items-center gap-2 mb-1">
          <currentStep.icon className="w-5 h-5 text-primary" />
          <h2 className="text-lg font-semibold">{currentStep.title}</h2>
        </div>
        {currentStep.description && (
          <p className="text-sm text-muted-foreground mb-6">
            {currentStep.description}
          </p>
        )}

        {currentStep.fields.length > 0 ? (
          <div className="space-y-4 divide-y divide-border [&>*:first-child]:pt-0 [&>*]:pt-4">
            {currentStep.fields.map((field) => (
              <FormField
                key={field.key}
                field={field}
                value={form[field.key]}
                onChange={(v) => update(field.key, v)}
              />
            ))}
          </div>
        ) : (
          <ReviewSummary form={form} steps={steps} appType={appType!} />
        )}
      </div>

      {/* Error */}
      {error && (
        <div className="rounded-lg border border-red-500/30 bg-red-500/5 p-3 mb-4">
          <p className="text-sm text-red-500">{error}</p>
        </div>
      )}

      {/* Navigation */}
      <div className="flex justify-between">
        <Button
          variant="outline"
          onClick={() => {
            if (step === 0) {
              setAppType(null);
              setStep(-1);
            } else {
              setStep(step - 1);
            }
          }}
        >
          <ArrowLeft className="w-4 h-4 mr-1" /> Back
        </Button>

        {isLastStep ? (
          <Button onClick={handleCreate} disabled={saving || !canAdvance()}>
            {saving ? (
              <Loader2 className="w-4 h-4 animate-spin mr-1" />
            ) : (
              <Check className="w-4 h-4 mr-1" />
            )}
            Create Application
          </Button>
        ) : (
          <Button onClick={() => setStep(step + 1)} disabled={!canAdvance()}>
            Next <ArrowRight className="w-4 h-4 ml-1" />
          </Button>
        )}
      </div>
    </div>
  );
}

// ─── Step Definitions ────────────────────────────────────────────────────────

interface StepField {
  key: string;
  label: string;
  type?: "text" | "email" | "tel" | "select" | "currency" | "textarea" | "button-grid" | "state-select";
  options?: { value: string; label: string; desc?: string }[];
  placeholder?: string;
  required?: boolean;
  showWhen?: (form: Record<string, any>) => boolean;
  columns?: 1 | 2 | 3;
}

interface StepDef {
  title: string;
  description?: string;
  icon: any;
  fields: StepField[];
  requiredFields: string[];
}

function getSteps(appType: AppType, form: Record<string, any>): StepDef[] {
  if (appType === "quick") return getQuickSteps(form);
  if (appType === "prequal") return getPrequalSteps(form);
  return getFullSteps(form);
}

function getQuickSteps(_form: Record<string, any>): StepDef[] {
  return [
    {
      title: "Contact",
      description: "Who is the borrower?",
      icon: User,
      fields: [
        { key: "fullName", label: "Full Name", required: true, placeholder: "John Smith" },
        { key: "email", label: "Email", type: "email", required: true, placeholder: "john@example.com" },
        { key: "phone", label: "Phone", type: "tel", required: true, placeholder: "(555) 123-4567" },
        { key: "entityName", label: "Entity Name", placeholder: "Smith Holdings LLC" },
      ],
      requiredFields: ["fullName", "email", "phone"],
    },
    {
      title: "Loan Type",
      description: "What type of loan are they looking for?",
      icon: DollarSign,
      fields: [
        { key: "loanType", label: "Loan Type", type: "button-grid", options: LOAN_TYPES, required: true },
      ],
      requiredFields: ["loanType"],
    },
    {
      title: "Property",
      description: "Where is the property?",
      icon: MapPin,
      fields: [
        { key: "propertyState", label: "Property State", type: "state-select", required: true },
        { key: "propertyAddress", label: "Property Address", placeholder: "123 Main St" },
        { key: "propertyCity", label: "City", placeholder: "Miami" },
        { key: "propertyZip", label: "Zip Code", placeholder: "33101" },
      ],
      requiredFields: ["propertyState"],
    },
    {
      title: "Deal Economics",
      description: "What are the numbers?",
      icon: DollarSign,
      fields: [
        { key: "propertyValue", label: "Property Value / Purchase Price", type: "currency", placeholder: "$500,000" },
        { key: "financingNeeded", label: "Financing Needed", type: "currency", placeholder: "$400,000" },
        { key: "rehabBudget", label: "Rehab / Construction Budget", type: "currency", placeholder: "$75,000" },
        { key: "afterRepairValue", label: "After Repair Value (ARV)", type: "currency", placeholder: "$650,000" },
        { key: "monthlyRent", label: "Monthly Rental Income (DSCR)", type: "currency", placeholder: "$3,500" },
      ],
      requiredFields: [],
    },
    {
      title: "Borrower Profile",
      description: "Experience and credit",
      icon: Briefcase,
      fields: [
        { key: "experienceLevel", label: "Experience Level", type: "button-grid", options: EXPERIENCE_LEVELS },
        { key: "creditScoreRange", label: "Estimated Credit Score", type: "button-grid", options: CREDIT_RANGES.map(r => ({ ...r, desc: "" })) },
        { key: "closingTimeline", label: "Closing Timeline", type: "button-grid", options: TIMELINES.map(t => ({ ...t, desc: "" })) },
      ],
      requiredFields: [],
    },
    {
      title: "Review",
      description: "Review and create the application",
      icon: Check,
      fields: [],
      requiredFields: [],
    },
  ];
}

function getPrequalSteps(_form: Record<string, any>): StepDef[] {
  return [
    {
      title: "Contact",
      description: "Applicant information",
      icon: User,
      fields: [
        { key: "firstName", label: "First Name", required: true, placeholder: "John" },
        { key: "lastName", label: "Last Name", required: true, placeholder: "Smith" },
        { key: "email", label: "Email", type: "email", required: true, placeholder: "john@example.com" },
        { key: "phone", label: "Phone", type: "tel", required: true, placeholder: "(555) 123-4567" },
      ],
      requiredFields: ["firstName", "lastName", "email", "phone"],
    },
    {
      title: "Loan Details",
      description: "What kind of loan and property?",
      icon: DollarSign,
      fields: [
        { key: "loanType", label: "Loan Type", type: "button-grid", options: LOAN_TYPES, required: true },
        { key: "loanAmount", label: "Requested Loan Amount", type: "currency", placeholder: "$500,000" },
        { key: "purchasePrice", label: "Purchase Price", type: "currency", placeholder: "$600,000" },
        { key: "afterRepairValue", label: "After Repair Value (ARV)", type: "currency", placeholder: "$800,000" },
        { key: "rehabBudget", label: "Rehab Budget", type: "currency", placeholder: "$100,000" },
        { key: "propertyValue", label: "Current Property Value", type: "currency", placeholder: "$500,000" },
      ],
      requiredFields: ["loanType"],
    },
    {
      title: "Property",
      description: "Property location and details",
      icon: MapPin,
      fields: [
        { key: "propertyType", label: "Property Type", type: "select", options: PROPERTY_TYPES },
        { key: "propertyAddress", label: "Property Address", placeholder: "123 Main St" },
        { key: "propertyCity", label: "City", placeholder: "Miami" },
        { key: "propertyState", label: "State", type: "state-select" },
        { key: "propertyZip", label: "Zip Code", placeholder: "33101" },
        { key: "propertyCounty", label: "County", placeholder: "Miami-Dade" },
        { key: "numberOfUnits", label: "Number of Units", placeholder: "1" },
      ],
      requiredFields: [],
    },
    {
      title: "Entity",
      description: "Borrowing entity information",
      icon: Building,
      fields: [
        { key: "entityName", label: "Entity Name", placeholder: "Smith Holdings LLC" },
        { key: "entityType", label: "Entity Type", type: "select", options: ENTITY_TYPES },
        { key: "ein", label: "EIN", placeholder: "XX-XXXXXXX" },
        { key: "stateOfFormation", label: "State of Formation", type: "state-select" },
      ],
      requiredFields: [],
    },
    {
      title: "Guarantor",
      description: "Primary guarantor details",
      icon: Shield,
      fields: [
        { key: "guarantorName", label: "Full Name", placeholder: "John Smith" },
        { key: "guarantorEmail", label: "Email", type: "email", placeholder: "john@example.com" },
        { key: "guarantorPhone", label: "Phone", type: "tel", placeholder: "(555) 123-4567" },
        { key: "guarantorCreditScore", label: "Credit Score", type: "select", options: CREDIT_RANGES },
        { key: "guarantorExperience", label: "Experience Level", type: "select", options: EXPERIENCE_LEVELS },
        { key: "guarantorNetWorth", label: "Estimated Net Worth", type: "currency", placeholder: "$1,000,000" },
      ],
      requiredFields: [],
    },
    {
      title: "Assets",
      description: "Available liquid assets",
      icon: DollarSign,
      fields: [
        { key: "bankStatements", label: "Bank Statements / Liquidity", type: "currency", placeholder: "$250,000" },
        { key: "cashReserves", label: "Cash Reserves", type: "currency", placeholder: "$100,000" },
        { key: "otherAssets", label: "Other Assets", type: "currency", placeholder: "$50,000" },
        { key: "additionalComments", label: "Additional Comments", type: "textarea", placeholder: "Any other relevant information..." },
      ],
      requiredFields: [],
    },
    {
      title: "Review",
      description: "Review and create the pre-qualification",
      icon: Check,
      fields: [],
      requiredFields: [],
    },
  ];
}

function getFullSteps(_form: Record<string, any>): StepDef[] {
  return [
    {
      title: "Loan Type",
      description: "Select the loan product",
      icon: DollarSign,
      fields: [
        { key: "loanType", label: "Loan Type", type: "button-grid", options: LOAN_TYPES, required: true },
        { key: "loanPurpose", label: "Loan Purpose", type: "select", options: [
          { value: "purchase", label: "Purchase" },
          { value: "refinance_rate_term", label: "Refinance (Rate & Term)" },
          { value: "refinance_cash_out", label: "Refinance (Cash-Out)" },
        ]},
        { key: "requestedLoanAmount", label: "Requested Loan Amount", type: "currency", placeholder: "$500,000" },
        { key: "targetCloseDate", label: "Target Close Date", placeholder: "MM/DD/YYYY" },
      ],
      requiredFields: ["loanType"],
    },
    {
      title: "Guarantor",
      description: "Primary guarantor / borrower information",
      icon: User,
      fields: [
        { key: "guarantorFullName", label: "Full Legal Name", required: true, placeholder: "John A. Smith" },
        { key: "guarantorEmail", label: "Email", type: "email", required: true, placeholder: "john@example.com" },
        { key: "guarantorPhone", label: "Phone", type: "tel", required: true, placeholder: "(555) 123-4567" },
        { key: "guarantorDOB", label: "Date of Birth", placeholder: "MM/DD/YYYY" },
        { key: "guarantorSSN", label: "Social Security Number", placeholder: "XXX-XX-XXXX" },
        { key: "guarantorCitizenship", label: "Citizenship", type: "select", options: [
          { value: "us_citizen", label: "US Citizen" },
          { value: "permanent_resident", label: "Permanent Resident" },
          { value: "foreign_national", label: "Foreign National" },
        ]},
        { key: "guarantorCreditScore", label: "Estimated Credit Score", type: "select", options: CREDIT_RANGES },
        { key: "guarantorAddress", label: "Home Address", placeholder: "123 Main St" },
        { key: "guarantorCity", label: "City", placeholder: "Miami" },
        { key: "guarantorState", label: "State", type: "state-select" },
        { key: "guarantorZip", label: "Zip", placeholder: "33101" },
      ],
      requiredFields: ["guarantorFullName", "guarantorEmail", "guarantorPhone"],
    },
    {
      title: "Entity",
      description: "Borrowing entity details",
      icon: Building,
      fields: [
        { key: "entityName", label: "Entity Name", placeholder: "Smith Holdings LLC" },
        { key: "entityType", label: "Entity Type", type: "select", options: ENTITY_TYPES },
        { key: "ein", label: "EIN", placeholder: "XX-XXXXXXX" },
        { key: "stateOfFormation", label: "State of Formation", type: "state-select" },
        { key: "yearsInBusiness", label: "Years in Business", placeholder: "5" },
        { key: "entityAddress", label: "Entity Address", placeholder: "456 Business Ave" },
        { key: "entityCity", label: "City", placeholder: "Miami" },
        { key: "entityState", label: "State", type: "state-select" },
        { key: "entityZip", label: "Zip", placeholder: "33101" },
      ],
      requiredFields: [],
    },
    {
      title: "Property",
      description: "Subject property details",
      icon: MapPin,
      fields: [
        { key: "propertyAddress", label: "Property Address", required: true, placeholder: "789 Investment Dr" },
        { key: "propertyCity", label: "City", placeholder: "Fort Lauderdale" },
        { key: "propertyState", label: "State", type: "state-select" },
        { key: "propertyZip", label: "Zip", placeholder: "33301" },
        { key: "propertyType", label: "Property Type", type: "select", options: PROPERTY_TYPES },
        { key: "propertyUnits", label: "Number of Units", placeholder: "1" },
        { key: "purchasePrice", label: "Purchase Price", type: "currency", placeholder: "$500,000" },
        { key: "currentValue", label: "Current Market Value", type: "currency", placeholder: "$500,000" },
        { key: "afterRepairValue", label: "After Repair Value (ARV)", type: "currency", placeholder: "$700,000" },
        { key: "monthlyRent", label: "Monthly Rent (if rental)", type: "currency", placeholder: "$3,500" },
        { key: "annualTaxes", label: "Annual Taxes", type: "currency", placeholder: "$6,000" },
        { key: "annualInsurance", label: "Annual Insurance", type: "currency", placeholder: "$2,400" },
      ],
      requiredFields: [],
    },
    {
      title: "Scope of Work",
      description: "Rehab or construction details",
      icon: Briefcase,
      fields: [
        { key: "totalBudget", label: "Total Rehab/Construction Budget", type: "currency", placeholder: "$150,000" },
        { key: "scopeTimeline", label: "Timeline (months)", placeholder: "6" },
        { key: "exitStrategy", label: "Exit Strategy", type: "select", options: [
          { value: "sell", label: "Sell" },
          { value: "hold_as_rental", label: "Hold as Rental" },
          { value: "refinance", label: "Refinance" },
        ]},
        { key: "contractorName", label: "Contractor Name", placeholder: "ABC Construction" },
        { key: "contractorPhone", label: "Contractor Phone", type: "tel", placeholder: "(555) 123-4567" },
        { key: "permitStatus", label: "Permit Status", type: "select", options: [
          { value: "obtained", label: "Obtained" },
          { value: "in_progress", label: "In Progress" },
          { value: "not_started", label: "Not Started" },
          { value: "not_required", label: "Not Required" },
        ]},
        { key: "scopeDescription", label: "Scope Description", type: "textarea", placeholder: "Describe the planned work..." },
      ],
      requiredFields: [],
    },
    {
      title: "Background",
      description: "Background check questions",
      icon: Shield,
      fields: [
        { key: "felonyConviction", label: "Any felony convictions or fraud-related offenses?", type: "select", options: [{ value: "false", label: "No" }, { value: "true", label: "Yes" }] },
        { key: "outstandingLawsuits", label: "Party to any outstanding lawsuits?", type: "select", options: [{ value: "false", label: "No" }, { value: "true", label: "Yes" }] },
        { key: "outstandingJudgments", label: "Any outstanding judgments?", type: "select", options: [{ value: "false", label: "No" }, { value: "true", label: "Yes" }] },
        { key: "bankruptcyForeclosure", label: "Bankruptcy in past 4 years?", type: "select", options: [{ value: "false", label: "No" }, { value: "true", label: "Yes" }] },
        { key: "foreclosureShortSale", label: "Foreclosure or short sale in past 3 years?", type: "select", options: [{ value: "false", label: "No" }, { value: "true", label: "Yes" }] },
        { key: "delinquentObligations", label: "Delinquent on any mortgage or financial obligation?", type: "select", options: [{ value: "false", label: "No" }, { value: "true", label: "Yes" }] },
        { key: "backgroundExplanation", label: "Explanation (if any Yes answers)", type: "textarea", placeholder: "Provide details..." },
      ],
      requiredFields: [],
    },
    {
      title: "Financials",
      description: "Personal financial statement",
      icon: DollarSign,
      fields: [
        { key: "cashAndEquivalents", label: "Cash & Equivalents", type: "currency", placeholder: "$100,000" },
        { key: "stocksBonds", label: "Stocks & Bonds", type: "currency", placeholder: "$50,000" },
        { key: "retirementAccounts", label: "Retirement Accounts", type: "currency", placeholder: "$200,000" },
        { key: "realEstateOwned", label: "Real Estate Owned (value)", type: "currency", placeholder: "$1,000,000" },
        { key: "otherAssets", label: "Other Assets", type: "currency", placeholder: "$25,000" },
        { key: "mortgages", label: "Mortgages", type: "currency", placeholder: "$400,000" },
        { key: "creditCardDebt", label: "Credit Card Debt", type: "currency", placeholder: "$10,000" },
        { key: "otherLiabilities", label: "Other Liabilities", type: "currency", placeholder: "$0" },
        { key: "annualIncome", label: "Annual Income", type: "currency", placeholder: "$150,000" },
      ],
      requiredFields: [],
    },
    {
      title: "Experience",
      description: "Real estate investment track record",
      icon: Briefcase,
      fields: [
        { key: "totalProjectsCompleted", label: "Total Projects Completed", placeholder: "15" },
        { key: "fixAndFlipCount", label: "Fix & Flip Projects", placeholder: "10" },
        { key: "groundUpCount", label: "Ground-Up Projects", placeholder: "2" },
        { key: "rentalCount", label: "Rental Properties Owned", placeholder: "5" },
        { key: "yearsExperience", label: "Years of RE Experience", placeholder: "8" },
      ],
      requiredFields: [],
    },
    {
      title: "Review",
      description: "Review and create the full application",
      icon: Check,
      fields: [],
      requiredFields: [],
    },
  ];
}

// ─── Form Field Component ────────────────────────────────────────────────────

function FormField({
  field,
  value,
  onChange,
}: {
  field: StepField;
  value: any;
  onChange: (v: any) => void;
}) {
  if (field.type === "button-grid") {
    return (
      <div className="py-2 first:pt-0">
        <div className="flex items-center gap-3 mb-3">
          <label className="text-sm font-semibold text-foreground">
            {field.label}
            {field.required && <span className="text-red-500 ml-0.5">*</span>}
          </label>
          {value && (
            <Badge variant="secondary" className="text-xs">
              {field.options?.find((o) => o.value === value)?.label || value}
            </Badge>
          )}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {field.options?.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => onChange(opt.value)}
              className={`p-3 rounded-lg border text-left transition-all ${
                value === opt.value
                  ? "border-primary bg-primary/10 ring-2 ring-primary shadow-sm"
                  : "border-border hover:border-primary/50 hover:bg-accent/30"
              }`}
            >
              <p className={`text-sm font-medium ${value === opt.value ? "text-primary" : ""}`}>{opt.label}</p>
              {opt.desc && (
                <p className="text-xs text-muted-foreground mt-0.5">
                  {opt.desc}
                </p>
              )}
            </button>
          ))}
        </div>
      </div>
    );
  }

  if (field.type === "state-select") {
    return (
      <div>
        <label className="text-sm font-medium text-foreground mb-1 block">
          {field.label}
          {field.required && <span className="text-red-500 ml-0.5">*</span>}
        </label>
        <Select value={value || ""} onValueChange={(v) => v && onChange(v)}>
          <SelectTrigger>
            <SelectValue placeholder="Select state..." />
          </SelectTrigger>
          <SelectContent>
            {US_STATES.map((s) => (
              <SelectItem key={s} value={s}>
                {s}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    );
  }

  if (field.type === "select") {
    return (
      <div>
        <label className="text-sm font-medium text-foreground mb-1 block">
          {field.label}
          {field.required && <span className="text-red-500 ml-0.5">*</span>}
        </label>
        <Select value={value || ""} onValueChange={(v) => v && onChange(v)}>
          <SelectTrigger>
            <SelectValue placeholder="Select..." />
          </SelectTrigger>
          <SelectContent>
            {field.options?.map((o) => (
              <SelectItem key={o.value} value={o.value}>
                {o.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    );
  }

  if (field.type === "textarea") {
    return (
      <div>
        <label className="text-sm font-medium text-foreground mb-1 block">
          {field.label}
        </label>
        <Textarea
          value={value || ""}
          onChange={(e) => onChange(e.target.value)}
          placeholder={field.placeholder}
          rows={3}
        />
      </div>
    );
  }

  return (
    <div>
      <label className="text-sm font-medium text-foreground mb-1 block">
        {field.label}
        {field.required && <span className="text-red-500 ml-0.5">*</span>}
      </label>
      <Input
        type={field.type || "text"}
        value={value || ""}
        onChange={(e) => onChange(e.target.value)}
        placeholder={field.placeholder}
      />
    </div>
  );
}

// ─── Review Summary ──────────────────────────────────────────────────────────

function ReviewSummary({
  form,
  steps,
  appType,
}: {
  form: Record<string, any>;
  steps: StepDef[];
  appType: AppType;
}) {
  // Collect all fields that have values
  const filledSections: { title: string; icon: any; entries: { label: string; value: string }[] }[] = [];

  for (const s of steps) {
    if (s.fields.length === 0) continue; // skip Review step itself
    const entries: { label: string; value: string }[] = [];
    for (const f of s.fields) {
      const val = form[f.key];
      if (!val || String(val).trim() === "") continue;
      // Resolve display label for button-grid / select options
      let display = String(val);
      if (f.options) {
        const opt = f.options.find((o) => o.value === val);
        if (opt) display = opt.label;
      }
      entries.push({ label: f.label, value: display });
    }
    if (entries.length > 0) {
      filledSections.push({ title: s.title, icon: s.icon, entries });
    }
  }

  if (filledSections.length === 0) {
    return (
      <div className="text-center py-6 text-muted-foreground text-sm">
        No data entered yet. Go back to fill in application details.
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {filledSections.map((section) => (
        <div key={section.title} className="rounded-lg border border-border p-4">
          <div className="flex items-center gap-2 mb-3">
            <section.icon className="w-4 h-4 text-primary" />
            <h3 className="text-sm font-semibold">{section.title}</h3>
          </div>
          <div className="grid grid-cols-2 gap-x-6 gap-y-2">
            {section.entries.map((e) => (
              <div key={e.label}>
                <p className="text-xs text-muted-foreground">{e.label}</p>
                <p className="text-sm font-medium">{e.value}</p>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

// ─── Build API Payload ───────────────────────────────────────────────────────

function buildPayload(appType: AppType, form: Record<string, any>): { url: string; body: any } {
  if (appType === "quick") {
    return {
      url: "/api/admin/quick-applications",
      body: {
        fullName: form.fullName,
        email: form.email,
        phone: form.phone,
        loanType: form.loanType,
        propertyState: form.propertyState || "",
        propertyValue: form.propertyValue || "",
        financingNeeded: form.financingNeeded || "",
        experienceLevel: form.experienceLevel || "",
        closingTimeline: form.closingTimeline || "",
        entityName: form.entityName || "",
        propertyAddress: form.propertyAddress || "",
        propertyCity: form.propertyCity || "",
        propertyZip: form.propertyZip || "",
        creditScoreRange: form.creditScoreRange || "",
        rehabBudget: form.rehabBudget || "",
        monthlyRent: form.monthlyRent || "",
        afterRepairValue: form.afterRepairValue || "",
      },
    };
  }

  if (appType === "prequal") {
    return {
      url: "/api/admin/preapproval",
      body: {
        firstName: form.firstName,
        lastName: form.lastName,
        email: form.email,
        phone: form.phone,
        loanDetails: {
          loanType: form.loanType || "",
          loanAmount: form.loanAmount || "",
          purchasePrice: form.purchasePrice || "",
          afterRepairValue: form.afterRepairValue || "",
          rehabBudget: form.rehabBudget || "",
          propertyValue: form.propertyValue || "",
        },
        propertyInfo: {
          propertyType: form.propertyType || "",
          propertyAddress: form.propertyAddress || "",
          propertyCity: form.propertyCity || "",
          propertyState: form.propertyState || "",
          propertyZip: form.propertyZip || "",
          propertyCounty: form.propertyCounty || "",
          numberOfUnits: form.numberOfUnits || "",
        },
        entityInfo: {
          entityName: form.entityName || "",
          entityType: form.entityType || "",
          ein: form.ein || "",
          stateOfFormation: form.stateOfFormation || "",
        },
        assets: {
          bankStatements: form.bankStatements || "",
          cashReserves: form.cashReserves || "",
          otherAssets: form.otherAssets || "",
        },
        guarantors: form.guarantorName
          ? [
              {
                fullName: form.guarantorName,
                email: form.guarantorEmail || "",
                phone: form.guarantorPhone || "",
                creditScore: form.guarantorCreditScore || "",
                experienceLevel: form.guarantorExperience || "",
                netWorth: form.guarantorNetWorth || "",
              },
            ]
          : [],
        additionalComments: form.additionalComments || "",
      },
    };
  }

  // Full application
  return {
    url: "/api/admin/full-applications",
    body: {
      loanType: form.loanType,
      loanPurpose: form.loanPurpose || "",
      requestedLoanAmount: form.requestedLoanAmount || "",
      targetCloseDate: form.targetCloseDate || "",
      primaryGuarantor: {
        fullName: form.guarantorFullName || "",
        email: form.guarantorEmail || "",
        phone: form.guarantorPhone || "",
        dateOfBirth: form.guarantorDOB || "",
        ssn: form.guarantorSSN || "",
        citizenship: form.guarantorCitizenship || "",
        creditScore: form.guarantorCreditScore || "",
        currentAddress: form.guarantorAddress || "",
        currentCity: form.guarantorCity || "",
        currentState: form.guarantorState || "",
        currentZip: form.guarantorZip || "",
      },
      entityInfo: {
        entityName: form.entityName || "",
        entityType: form.entityType || "",
        ein: form.ein || "",
        stateOfFormation: form.stateOfFormation || "",
        yearsInBusiness: form.yearsInBusiness || "",
        entityAddress: form.entityAddress || "",
        entityCity: form.entityCity || "",
        entityState: form.entityState || "",
        entityZip: form.entityZip || "",
      },
      properties: [{
        address: form.propertyAddress || "",
        city: form.propertyCity || "",
        state: form.propertyState || "",
        zip: form.propertyZip || "",
        propertyType: form.propertyType || "",
        units: form.propertyUnits || "",
        purchasePrice: form.purchasePrice || "",
        currentValue: form.currentValue || "",
        afterRepairValue: form.afterRepairValue || "",
        monthlyRent: form.monthlyRent || "",
        annualTaxes: form.annualTaxes || "",
        annualInsurance: form.annualInsurance || "",
      }],
      scopeOfWork: {
        totalBudget: form.totalBudget || "",
        timeline: form.scopeTimeline || "",
        exitStrategy: form.exitStrategy || "",
        contractorName: form.contractorName || "",
        contractorPhone: form.contractorPhone || "",
        permitStatus: form.permitStatus || "",
        scopeDescription: form.scopeDescription || "",
      },
      backgroundAnswers: {
        felonyConviction: form.felonyConviction === "true",
        outstandingLawsuits: form.outstandingLawsuits === "true",
        outstandingJudgments: form.outstandingJudgments === "true",
        bankruptcyForeclosure: form.bankruptcyForeclosure === "true",
        foreclosureShortSale: form.foreclosureShortSale === "true",
        delinquentObligations: form.delinquentObligations === "true",
        explanation: form.backgroundExplanation || "",
      },
      financialStatement: {
        cashAndEquivalents: form.cashAndEquivalents || "",
        stocksBonds: form.stocksBonds || "",
        retirementAccounts: form.retirementAccounts || "",
        realEstateOwned: form.realEstateOwned || "",
        otherAssets: form.otherAssets || "",
        mortgages: form.mortgages || "",
        creditCardDebt: form.creditCardDebt || "",
        otherLiabilities: form.otherLiabilities || "",
        annualIncome: form.annualIncome || "",
      },
      experience: {
        totalProjectsCompleted: form.totalProjectsCompleted || "",
        fixAndFlipCount: form.fixAndFlipCount || "",
        groundUpCount: form.groundUpCount || "",
        rentalCount: form.rentalCount || "",
        yearsExperience: form.yearsExperience || "",
      },
    },
  };
}
