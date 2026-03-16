"use client";

import { Suspense, useState, useEffect, useCallback, useRef } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { US_STATES } from "@/lib/constants";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Users,
  DollarSign,
  FileText,
  Shield,
  User,
  Home,
  Phone,
  Plus,
  Trash2,
  Check,
  AlertCircle,
  Briefcase,
  ClipboardList,
  Send,
  Upload,
  Loader2,
  CheckCircle,
} from "lucide-react";
import { ACCEPTED_EXTENSIONS } from "@/lib/documents";

// ─── Constants ───────────────────────────────────────────────────────────────

const US_STATES_FULL = US_STATES.map((s) => ({ value: s, label: s }));

const LOAN_TYPE_LABELS: Record<string, string> = {
  fix_and_flip: "Fix & Flip",
  bridge: "Bridge Loan",
  ground_up: "Ground-Up Construction",
  dscr_rental: "DSCR Rental",
};

const TRACK_LABELS: Record<string, string> = {
  fix_and_flip: "Track A - Fix & Flip / Bridge",
  bridge: "Track A - Fix & Flip / Bridge",
  ground_up: "Track B - Ground-Up Construction",
  dscr_rental: "Track C - DSCR Rental",
};

function getTrack(loanType: string | null): "A" | "B" | "C" | null {
  if (!loanType) return null;
  if (loanType === "fix_and_flip" || loanType === "bridge") return "A";
  if (loanType === "ground_up") return "B";
  if (loanType === "dscr_rental") return "C";
  return null;
}

interface SectionDef {
  id: string;
  title: string;
  icon: any;
  track?: "A" | "B" | "C" | null;
}

function getSections(loanType: string | null): SectionDef[] {
  const track = getTrack(loanType);
  const shared: SectionDef[] = [
    { id: "loan_type", title: "Loan Type", icon: FileText },
    { id: "entity", title: "Borrowing Entity", icon: Building2 },
    { id: "ownership", title: "Ownership Structure", icon: Users },
    { id: "guarantor", title: "Guarantor Info", icon: User },
    { id: "background", title: "Background Questions", icon: Shield },
    { id: "liquid_assets", title: "Liquid Assets", icon: DollarSign },
    { id: "experience", title: "Real Estate Experience", icon: Briefcase },
  ];

  const trackSections: SectionDef[] = [];
  if (track === "A") {
    trackSections.push({ id: "track_a_property", title: "Property Details", icon: Home, track: "A" });
    trackSections.push({ id: "track_a_scope", title: "Exit Strategy", icon: ClipboardList, track: "A" });
  } else if (track === "B") {
    trackSections.push({ id: "track_b_property", title: "Property & Plans", icon: Home, track: "B" });
    trackSections.push({ id: "track_b_budget", title: "Construction Budget", icon: DollarSign, track: "B" });
  } else if (track === "C") {
    trackSections.push({ id: "track_c_property", title: "Rental Property Details", icon: Home, track: "C" });
    trackSections.push({ id: "track_c_income", title: "Rental Income & DSCR", icon: DollarSign, track: "C" });
  }

  const closing: SectionDef[] = [
    { id: "contacts", title: "Third Party Contacts", icon: Phone },
    { id: "certification", title: "Certification & Submit", icon: Send },
    { id: "documents", title: "Documents", icon: FileText },
  ];

  return [...shared, ...trackSections, ...closing];
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function formatCurrency(value: string): string {
  const num = value.replace(/[^0-9.]/g, "");
  if (!num) return "";
  const parts = num.split(".");
  parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return parts.length > 1 ? `$${parts[0]}.${parts[1].slice(0, 2)}` : `$${parts[0]}`;
}

function parseCurrency(value: string): string {
  return value.replace(/[^0-9.]/g, "");
}

function CurrencyInput({ value, onChange, placeholder, id, testId }: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  id?: string;
  testId?: string;
}) {
  return (
    <Input
      id={id}
      data-testid={testId}
      value={value ? formatCurrency(value) : ""}
      onChange={(e) => onChange(parseCurrency(e.target.value))}
      placeholder={placeholder || "$0"}
    />
  );
}

function FieldRow({ children, cols = 2 }: { children: React.ReactNode; cols?: number }) {
  return <div className={`grid gap-4 ${cols === 3 ? "sm:grid-cols-3" : cols === 1 ? "grid-cols-1" : "sm:grid-cols-2"}`}>{children}</div>;
}

function FieldGroup({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label className="text-sm font-medium">{label}</Label>
      {children}
    </div>
  );
}

// ─── Main Component ──────────────────────────────────────────────────────────

export default function FullApplicationPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-gray-50 flex items-center justify-center"><div className="animate-pulse text-gray-400">Loading...</div></div>}>
      <FullApplication />
    </Suspense>
  );
}

function FullApplication() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const prefillRef = searchParams.get("ref");

  const [applicationId, setApplicationId] = useState<string | null>(null);
  const [currentSection, setCurrentSection] = useState(0);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const autoSaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Form state
  const [loanType, setLoanType] = useState<string | null>(null);
  const [transactionType, setTransactionType] = useState<string | null>(null);
  const [entityInfo, setEntityInfo] = useState<any>({});
  const [ownership, setOwnership] = useState<any[]>([{ type: "person", name: "", title: "", ownershipPct: "", email: "", phone: "" }]);
  const [primaryGuarantor, setPrimaryGuarantor] = useState<any>({});
  const [additionalGuarantors, setAdditionalGuarantors] = useState<any[]>([]);
  const [backgroundAnswers, setBackgroundAnswers] = useState<any>({});
  const [financialStatement, setFinancialStatement] = useState<any>({});
  const [experience, setExperience] = useState<any>({});
  const [properties, setProperties] = useState<any[]>([{}]);
  const [scopeOfWork, setScopeOfWork] = useState<any>({});
  const [thirdPartyContacts, setThirdPartyContacts] = useState<any>({});
  const [documents, setDocuments] = useState<any>({});
  const [certificationSigned, setCertificationSigned] = useState(false);
  const [creditAuthSigned, setCreditAuthSigned] = useState(false);
  const [signatureName, setSignatureName] = useState("");

  const sections = getSections(loanType);

  // Resume draft full app or prefill from Quick App / Pre-Qual
  useEffect(() => {
    if (!prefillRef || applicationId) return;

    // Resume existing draft full application
    if (prefillRef.startsWith("USDV-FA-")) {
      fetch(`/api/full-application/${encodeURIComponent(prefillRef)}`)
        .then((r) => r.json())
        .then((data) => {
          if (data.application) {
            const app = data.application;
            setApplicationId(app.id);
            if (app.loanType) setLoanType(app.loanType);
            if (app.entityInfo) setEntityInfo(app.entityInfo);
            if (app.ownershipStructure?.length) setOwnership(app.ownershipStructure);
            if (app.primaryGuarantor) setPrimaryGuarantor(app.primaryGuarantor);
            if (app.additionalGuarantors?.length) setAdditionalGuarantors(app.additionalGuarantors);
            if (app.backgroundAnswers) setBackgroundAnswers(app.backgroundAnswers);
            if (app.financialStatement) setFinancialStatement(app.financialStatement);
            if (app.experience) setExperience(app.experience);
            if (app.properties?.length) setProperties(app.properties);
            if (app.scopeOfWork) setScopeOfWork(app.scopeOfWork);
            if (app.thirdPartyContacts) setThirdPartyContacts(app.thirdPartyContacts);
            if (app.documents) setDocuments(app.documents);
            if (app.status !== "draft") {
              setIsSubmitted(true);
              // Navigate to Documents section for submitted apps
              const secs = getSections(app.loanType);
              const docsIdx = secs.findIndex(s => s.id === "documents");
              if (docsIdx >= 0) setCurrentSection(docsIdx);
            } else if (app.currentSection) {
              setCurrentSection(app.currentSection);
            }
          }
        })
        .catch(() => {});
      return;
    }

    // Prefill from Quick App or Pre-Qual
    fetch(`/api/full-application/prefill?ref=${encodeURIComponent(prefillRef)}`)
      .then((r) => r.json())
      .then((data) => {
        if (data.prefillData) {
          const d = data.prefillData;
          if (d.loanType) setLoanType(d.loanType);
          if (d.transactionType) setTransactionType(d.transactionType);
          if (d.entityInfo) setEntityInfo(d.entityInfo);
          if (d.primaryGuarantor) setPrimaryGuarantor(d.primaryGuarantor);
          if (d.properties?.length) setProperties(d.properties);
        }
      })
      .catch(() => {});
  }, [prefillRef, applicationId]);

  const gatherData = useCallback(() => {
    return {
      loanType,
      transactionType,
      entityInfo,
      ownershipStructure: ownership,
      primaryGuarantor,
      additionalGuarantors,
      backgroundAnswers,
      financialStatement,
      experience,
      properties,
      scopeOfWork,
      thirdPartyContacts,
      documents,
      certificationSigned,
      creditAuthSigned,
      signatureName,
      currentSection,
    };
  }, [loanType, transactionType, entityInfo, ownership, primaryGuarantor, additionalGuarantors, backgroundAnswers, financialStatement, experience, properties, scopeOfWork, thirdPartyContacts, documents, certificationSigned, creditAuthSigned, signatureName, currentSection]);

  const saveProgress = useCallback(async (data: any) => {
    if (!applicationId || isSubmitted) return;
    setIsSaving(true);
    try {
      await fetch(`/api/full-application/${applicationId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
    } catch {
      // Silent fail for auto-save
    } finally {
      setIsSaving(false);
    }
  }, [applicationId, isSubmitted]);

  // Auto-save with 2-second debounce
  const autoSave = useCallback(() => {
    if (!applicationId || isSubmitted) return;
    if (autoSaveTimer.current) clearTimeout(autoSaveTimer.current);
    autoSaveTimer.current = setTimeout(() => {
      saveProgress(gatherData());
    }, 2000);
  }, [applicationId, isSubmitted, gatherData, saveProgress]);

  useEffect(() => {
    autoSave();
    return () => {
      if (autoSaveTimer.current) clearTimeout(autoSaveTimer.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loanType, transactionType, entityInfo, ownership, primaryGuarantor, additionalGuarantors, backgroundAnswers, financialStatement, experience, properties, scopeOfWork, thirdPartyContacts, documents, certificationSigned, creditAuthSigned, signatureName]);

  const handleCreateAndContinue = async () => {
    if (!loanType || !transactionType) {
      setToastMessage("Please select both a transaction type and loan type");
      return;
    }
    if (!applicationId) {
      setIsCreating(true);
      try {
        const res = await fetch("/api/full-application", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ loanType, transactionType }),
        });
        const data = await res.json();
        if (data.application?.id) {
          setApplicationId(data.application.id);
          setCurrentSection(1);
        }
      } catch {
        setToastMessage("Failed to create application");
      } finally {
        setIsCreating(false);
      }
    } else {
      saveProgress(gatherData());
      setCurrentSection(1);
    }
  };

  const goNext = () => {
    if (currentSection < sections.length - 1) {
      saveProgress(gatherData());
      setCurrentSection(currentSection + 1);
      window.scrollTo(0, 0);
    }
  };

  const goBack = () => {
    if (currentSection > 0) {
      setCurrentSection(currentSection - 1);
      window.scrollTo(0, 0);
    }
  };

  const goToSection = (idx: number) => {
    // For submitted apps, only allow navigating to Documents section
    if (isSubmitted) {
      const targetSection = sections[idx];
      if (targetSection?.id !== "documents") return;
    }
    if (applicationId || idx === 0) {
      if (!isSubmitted) saveProgress(gatherData());
      setCurrentSection(idx);
      window.scrollTo(0, 0);
    }
  };

  const handleSubmit = async () => {
    if (!certificationSigned || !creditAuthSigned) {
      setToastMessage("Please sign both certifications");
      return;
    }
    if (!signatureName.trim()) {
      setToastMessage("Please type your full legal name as signature");
      return;
    }
    setIsSubmitting(true);
    try {
      await saveProgress({
        ...gatherData(),
        certificationSigned: true,
        creditAuthSigned: true,
        signatureName,
        signatureDate: new Date().toISOString(),
      });
      const res = await fetch(`/api/full-application/${applicationId}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      });
      const data = await res.json();
      if (data.success) {
        setIsSubmitted(true);
      } else {
        setToastMessage(data.message || "Submission failed");
      }
    } catch {
      setToastMessage("Failed to submit application");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Toast auto-dismiss
  useEffect(() => {
    if (toastMessage) {
      const t = setTimeout(() => setToastMessage(null), 4000);
      return () => clearTimeout(t);
    }
  }, [toastMessage]);

  // ─── Submitted Success ─────────────────────────────────────────────────────

  // Show submitted confirmation only if user just submitted (not resuming from My Applications)
  if (isSubmitted && !prefillRef?.startsWith("USDV-FA-")) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-blue-50 flex items-center justify-center p-4">
        <Card className="max-w-lg w-full text-center">
          <CardContent className="pt-8 pb-8 space-y-6">
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto">
              <Check className="w-8 h-8 text-green-600" />
            </div>
            <h2 className="text-2xl font-bold">Application Submitted</h2>
            <p className="text-muted-foreground">
              Your full application <span className="font-semibold">{applicationId}</span> has been submitted successfully.
              Our underwriting team will review your application and reach out within 1-2 business days.
            </p>
            <p className="text-sm text-muted-foreground">
              For questions, contact us at{" "}
              <a href="tel:8885998738" className="text-[#0171E2] font-medium">(888) 599-8738</a> or{" "}
              <a href="mailto:borrow@usdvcapital.com" className="text-[#0171E2] font-medium">borrow@usdvcapital.com</a>
            </p>
            <Link
              href="/"
              className={cn(buttonVariants({ variant: "default" }), "bg-[#0171E2] hover:bg-[#0160c0]")}
            >
              Back to Home
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  // ─── Main Layout ───────────────────────────────────────────────────────────

  const currentSectionDef = sections[currentSection];

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Toast */}
      {toastMessage && (
        <div className="fixed top-4 right-4 z-[100] bg-red-600 text-white px-4 py-3 rounded-lg shadow-lg text-sm max-w-sm animate-in fade-in slide-in-from-top-2">
          {toastMessage}
        </div>
      )}

      {/* Header */}
      <header className="bg-black text-white py-4 px-6 flex items-center justify-between gap-4 sticky top-0 z-50">
        <Link href="/" className="flex items-center gap-2">
          <Image src="/assets/usdv-logo-white.png" alt="USDV Capital" width={120} height={32} className="h-8 w-auto" />
        </Link>
        <div className="text-sm text-gray-400 hidden sm:block">
          Full Application {applicationId && <span className="text-gray-500">| {applicationId}</span>}
        </div>
        {isSaving && <span className="text-xs text-gray-400 animate-pulse">Saving...</span>}
      </header>

      <div className="flex min-h-[calc(100vh-64px)]">
        {/* Sidebar */}
        <aside className="w-64 bg-white border-r hidden lg:block p-4 sticky top-16 h-[calc(100vh-64px)] overflow-y-auto">
          <nav className="space-y-1">
            {sections.map((section, idx) => {
              const isActive = idx === currentSection;
              const isDocSection = section.id === "documents";
              const isAccessible = isSubmitted ? isDocSection : (!!applicationId || idx === 0);
              const isPast = idx < currentSection && !isSubmitted;
              return (
                <button
                  key={section.id}
                  onClick={() => isAccessible && goToSection(idx)}
                  disabled={!isAccessible}
                  className={`w-full text-left flex items-center gap-3 px-3 py-2.5 rounded-md text-sm transition-colors ${
                    isActive
                      ? "bg-[#0171E2] text-white font-medium"
                      : isPast
                      ? "text-green-700 bg-green-50"
                      : isSubmitted && !isDocSection
                      ? "text-gray-300 cursor-not-allowed"
                      : isAccessible
                      ? "text-gray-700 hover:bg-gray-100"
                      : "text-gray-400 cursor-not-allowed"
                  }`}
                >
                  <section.icon className="w-4 h-4 flex-shrink-0" />
                  <span className="truncate">{section.title}</span>
                  {(isPast || (isSubmitted && !isDocSection)) && <Check className="w-3.5 h-3.5 ml-auto text-green-600" />}
                </button>
              );
            })}
          </nav>
          <div className="mt-6 pt-4 border-t text-xs text-gray-400">
            {currentSection + 1} of {sections.length} sections
          </div>
        </aside>

        {/* Main Content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-4xl">
          {/* Mobile nav */}
          <div className="lg:hidden mb-4">
            <div className="flex items-center gap-2 text-sm text-gray-500 overflow-x-auto pb-2">
              {sections.map((s, i) => {
                const isDocSection = s.id === "documents";
                const canClick = isSubmitted ? isDocSection : (!!applicationId || i === 0);
                return (
                  <button
                    key={s.id}
                    onClick={() => canClick && goToSection(i)}
                    disabled={!canClick}
                    className={`flex items-center gap-1 whitespace-nowrap px-2 py-1 rounded text-xs ${
                      i === currentSection ? "bg-[#0171E2] text-white" : (isSubmitted && !isDocSection) ? "text-gray-300" : i < currentSection ? "text-green-700" : "text-gray-400"
                    }`}
                  >
                    {(i < currentSection || (isSubmitted && !isDocSection)) ? <Check className="w-3 h-3" /> : null}
                    {s.title}
                  </button>
                );
              })}
            </div>
          </div>

          <Card>
            <CardHeader className="flex flex-row items-center gap-3 flex-wrap">
              {currentSectionDef && <currentSectionDef.icon className="w-5 h-5 text-[#0171E2]" />}
              <CardTitle className="text-xl">{currentSectionDef?.title}</CardTitle>
              {currentSectionDef?.track && (
                <span className="text-xs bg-blue-100 text-blue-800 px-2 py-0.5 rounded-full ml-auto">
                  {TRACK_LABELS[loanType || ""] || `Track ${currentSectionDef.track}`}
                </span>
              )}
            </CardHeader>
            <CardContent className="space-y-6">
              {currentSectionDef?.id === "loan_type" && (
                <SectionLoanType loanType={loanType} setLoanType={setLoanType} transactionType={transactionType} setTransactionType={setTransactionType} onContinue={handleCreateAndContinue} isLoading={isCreating} />
              )}
              {currentSectionDef?.id === "entity" && (
                <SectionEntity data={entityInfo} onChange={setEntityInfo} />
              )}
              {currentSectionDef?.id === "ownership" && (
                <SectionOwnership data={ownership} onChange={setOwnership} />
              )}
              {currentSectionDef?.id === "guarantor" && (
                <SectionGuarantor primary={primaryGuarantor} onChangePrimary={setPrimaryGuarantor} additional={additionalGuarantors} onChangeAdditional={setAdditionalGuarantors} />
              )}
              {currentSectionDef?.id === "background" && (
                <SectionBackground data={backgroundAnswers} onChange={setBackgroundAnswers} />
              )}
              {currentSectionDef?.id === "liquid_assets" && (
                <SectionLiquidAssets data={financialStatement} onChange={setFinancialStatement} />
              )}
              {currentSectionDef?.id === "experience" && (
                <SectionExperience data={experience} onChange={setExperience} />
              )}
              {currentSectionDef?.id === "track_a_property" && (
                <SectionTrackAProperty properties={properties} onChange={setProperties} />
              )}
              {currentSectionDef?.id === "track_a_scope" && (
                <SectionTrackAScope data={scopeOfWork} onChange={setScopeOfWork} />
              )}
              {currentSectionDef?.id === "track_b_property" && (
                <SectionTrackBProperty properties={properties} onChange={setProperties} />
              )}
              {currentSectionDef?.id === "track_b_budget" && (
                <SectionTrackBBudget data={scopeOfWork} onChange={setScopeOfWork} />
              )}
              {currentSectionDef?.id === "track_c_property" && (
                <SectionTrackCProperty properties={properties} onChange={setProperties} />
              )}
              {currentSectionDef?.id === "track_c_income" && (
                <SectionTrackCIncome data={scopeOfWork} onChange={setScopeOfWork} />
              )}
              {currentSectionDef?.id === "contacts" && (
                <SectionContacts data={thirdPartyContacts} onChange={setThirdPartyContacts} />
              )}
              {currentSectionDef?.id === "documents" && (
                <SectionDocuments data={documents} onChange={setDocuments} applicationId={applicationId} />
              )}
              {currentSectionDef?.id === "certification" && (
                <SectionCertification
                  certificationSigned={certificationSigned}
                  setCertificationSigned={setCertificationSigned}
                  creditAuthSigned={creditAuthSigned}
                  setCreditAuthSigned={setCreditAuthSigned}
                  signatureName={signatureName}
                  setSignatureName={setSignatureName}
                  onSubmit={handleSubmit}
                  isSubmitting={isSubmitting}
                  loanType={loanType}
                  entityInfo={entityInfo}
                  primaryGuarantor={primaryGuarantor}
                  properties={properties}
                  applicationId={applicationId}
                />
              )}
            </CardContent>
          </Card>

          {!isSubmitted && currentSectionDef?.id !== "loan_type" && currentSectionDef?.id !== "certification" && (
            <div className="flex justify-between mt-6 gap-4">
              <Button variant="outline" onClick={goBack}>
                <ArrowLeft className="w-4 h-4 mr-2" /> Back
              </Button>
              <Button onClick={goNext} className="bg-[#0171E2] hover:bg-[#0160c0]">
                Save & Continue <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </div>
          )}
          {isSubmitted && (
            <div className="mt-6">
              <Link href="/my-applications" className={cn(buttonVariants({ variant: "outline" }))}>
                <ArrowLeft className="w-4 h-4 mr-2" /> Back to My Applications
              </Link>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

// ─── Section: Loan Type ──────────────────────────────────────────────────────

function SectionLoanType({ loanType, setLoanType, transactionType, setTransactionType, onContinue, isLoading }: {
  loanType: string | null;
  setLoanType: (v: string) => void;
  transactionType: string | null;
  setTransactionType: (v: string) => void;
  onContinue: () => void;
  isLoading: boolean;
}) {
  const types = [
    { value: "fix_and_flip", label: "Fix & Flip", desc: "Purchase and renovate residential properties for resale" },
    { value: "bridge", label: "Bridge Loan", desc: "Short-term financing for property acquisition or refinance" },
    { value: "ground_up", label: "Ground-Up Construction", desc: "New construction financing for 1-4 unit residential" },
    { value: "dscr_rental", label: "DSCR Rental", desc: "Long-term rental property financing based on rental income" },
  ];
  const transactions = [
    { value: "purchase", label: "Purchase", desc: "Financing to acquire a new property" },
    { value: "refinance", label: "Refinance", desc: "Refinancing an existing property you already own" },
  ];
  return (
    <div className="space-y-6">
      <div className="space-y-4">
        <p className="text-muted-foreground">Is this a purchase or a refinance?</p>
        <div className="grid gap-3 sm:grid-cols-2">
          {transactions.map((t) => (
            <button
              key={t.value}
              onClick={() => setTransactionType(t.value)}
              className={`text-left p-4 rounded-md border-2 transition-colors ${
                transactionType === t.value ? "border-[#0171E2] bg-blue-50" : "border-gray-200 hover:border-gray-300"
              }`}
            >
              <div className="font-medium">{t.label}</div>
              <div className="text-sm text-muted-foreground mt-1">{t.desc}</div>
            </button>
          ))}
        </div>
      </div>
      <div className="space-y-4">
        <p className="text-muted-foreground">Select the type of loan you are applying for. This determines which sections you&apos;ll need to complete.</p>
        <div className="grid gap-3 sm:grid-cols-2">
          {types.map((t) => (
            <button
              key={t.value}
              onClick={() => setLoanType(t.value)}
              className={`text-left p-4 rounded-md border-2 transition-colors ${
                loanType === t.value ? "border-[#0171E2] bg-blue-50" : "border-gray-200 hover:border-gray-300"
              }`}
            >
              <div className="font-medium">{t.label}</div>
              <div className="text-sm text-muted-foreground mt-1">{t.desc}</div>
            </button>
          ))}
        </div>
      </div>
      {loanType && (
        <div className="pt-2 text-sm text-muted-foreground">
          <AlertCircle className="w-4 h-4 inline mr-1" />
          You&apos;ll follow <strong>{TRACK_LABELS[loanType]}</strong>. Your progress is saved automatically.
        </div>
      )}
      <div className="flex justify-end pt-4">
        <Button
          onClick={onContinue}
          disabled={!loanType || !transactionType || isLoading}
          className="bg-[#0171E2] hover:bg-[#0160c0]"
        >
          {isLoading ? "Creating..." : "Start Application"} <ArrowRight className="w-4 h-4 ml-2" />
        </Button>
      </div>
    </div>
  );
}

// ─── Section: Entity ─────────────────────────────────────────────────────────

function SectionEntity({ data, onChange }: { data: any; onChange: (v: any) => void }) {
  const update = (k: string, v: any) => onChange({ ...data, [k]: v });
  return (
    <div className="space-y-4">
      <p className="text-muted-foreground text-sm">Provide details about the borrowing entity that will hold the loan.</p>
      <FieldRow>
        <FieldGroup label="Entity Name">
          <Input value={data.entityName || ""} onChange={(e) => update("entityName", e.target.value)} placeholder="ABC Properties LLC" />
        </FieldGroup>
        <FieldGroup label="Entity Type">
          <Select value={data.entityType || ""} onValueChange={(v) => update("entityType", v)}>
            <SelectTrigger><SelectValue placeholder="Select type" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="llc">LLC</SelectItem>
              <SelectItem value="corporation">Corporation</SelectItem>
              <SelectItem value="partnership">Partnership</SelectItem>
              <SelectItem value="s_corp">S-Corp</SelectItem>
              <SelectItem value="trust">Trust</SelectItem>
              <SelectItem value="individual">Individual</SelectItem>
            </SelectContent>
          </Select>
        </FieldGroup>
      </FieldRow>
      <FieldRow>
        <FieldGroup label="State of Formation">
          <Select value={data.stateOfFormation || ""} onValueChange={(v) => update("stateOfFormation", v)}>
            <SelectTrigger><SelectValue placeholder="Select state" /></SelectTrigger>
            <SelectContent>
              {US_STATES_FULL.map((s) => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
            </SelectContent>
          </Select>
        </FieldGroup>
        <FieldGroup label="EIN">
          <Input value={data.ein || ""} onChange={(e) => update("ein", e.target.value)} placeholder="XX-XXXXXXX" />
        </FieldGroup>
      </FieldRow>
      <FieldRow cols={1}>
        <FieldGroup label="Entity Address">
          <Input value={data.address || ""} onChange={(e) => update("address", e.target.value)} placeholder="123 Main St" />
        </FieldGroup>
      </FieldRow>
      <FieldRow cols={1}>
        <FieldGroup label="Address Line 2">
          <Input value={data.address2 || ""} onChange={(e) => update("address2", e.target.value)} placeholder="Suite, Floor, Unit (optional)" />
        </FieldGroup>
      </FieldRow>
      <FieldRow cols={3}>
        <FieldGroup label="City">
          <Input value={data.city || ""} onChange={(e) => update("city", e.target.value)} />
        </FieldGroup>
        <FieldGroup label="State">
          <Select value={data.addressState || ""} onValueChange={(v) => update("addressState", v)}>
            <SelectTrigger><SelectValue placeholder="State" /></SelectTrigger>
            <SelectContent>
              {US_STATES_FULL.map((s) => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
            </SelectContent>
          </Select>
        </FieldGroup>
        <FieldGroup label="ZIP">
          <Input value={data.zip || ""} onChange={(e) => update("zip", e.target.value)} />
        </FieldGroup>
      </FieldRow>
      <FieldRow>
        <FieldGroup label="Date Formed">
          <Input type="date" value={data.dateFormed || ""} onChange={(e) => update("dateFormed", e.target.value)} />
        </FieldGroup>
        <FieldGroup label="Number of Properties Owned">
          <Input type="number" value={data.propertiesOwned || ""} onChange={(e) => update("propertiesOwned", e.target.value)} placeholder="0" />
        </FieldGroup>
      </FieldRow>
    </div>
  );
}

// ─── Section: Ownership ──────────────────────────────────────────────────────

function SectionOwnership({ data, onChange }: { data: any[]; onChange: (v: any[]) => void }) {
  const addOwner = () => onChange([...data, { type: "person", name: "", title: "", ownershipPct: "", email: "", phone: "" }]);
  const removeOwner = (i: number) => onChange(data.filter((_, idx) => idx !== i));
  const updateOwner = (i: number, k: string, v: string) => {
    const updated = [...data];
    updated[i] = { ...updated[i], [k]: v };
    onChange(updated);
  };
  return (
    <div className="space-y-4">
      <p className="text-muted-foreground text-sm">List all individuals or entities with ownership stake. Total must equal 100%.</p>
      {data.map((owner, i) => (
        <Card key={i} className="relative">
          <CardContent className="pt-4 space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="font-medium text-sm">Owner {i + 1}</span>
              {data.length > 1 && (
                <Button variant="ghost" size="icon" onClick={() => removeOwner(i)}>
                  <Trash2 className="w-4 h-4 text-red-500" />
                </Button>
              )}
            </div>
            <FieldRow>
              <FieldGroup label="Owner Type">
                <Select value={owner.type || "person"} onValueChange={(v) => updateOwner(i, "type", v)}>
                  <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="person">Individual / Person</SelectItem>
                    <SelectItem value="entity">Entity (LLC, Corp, Trust, etc.)</SelectItem>
                  </SelectContent>
                </Select>
              </FieldGroup>
              <FieldGroup label="Ownership %">
                <Input type="number" value={owner.ownershipPct || ""} onChange={(e) => updateOwner(i, "ownershipPct", e.target.value)} placeholder="50" />
              </FieldGroup>
            </FieldRow>
            {owner.type === "entity" ? (
              <>
                <FieldRow>
                  <FieldGroup label="Entity Name">
                    <Input value={owner.entityName || ""} onChange={(e) => updateOwner(i, "entityName", e.target.value)} placeholder="ABC Holdings LLC" />
                  </FieldGroup>
                  <FieldGroup label="Entity Type">
                    <Select value={owner.entityType || ""} onValueChange={(v) => updateOwner(i, "entityType", v)}>
                      <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="llc">LLC</SelectItem>
                        <SelectItem value="corporation">Corporation</SelectItem>
                        <SelectItem value="partnership">Partnership</SelectItem>
                        <SelectItem value="s_corp">S-Corp</SelectItem>
                        <SelectItem value="trust">Trust</SelectItem>
                      </SelectContent>
                    </Select>
                  </FieldGroup>
                </FieldRow>
                <FieldRow>
                  <FieldGroup label="State of Formation">
                    <Select value={owner.stateOfFormation || ""} onValueChange={(v) => updateOwner(i, "stateOfFormation", v)}>
                      <SelectTrigger><SelectValue placeholder="Select state" /></SelectTrigger>
                      <SelectContent>
                        {US_STATES_FULL.map((s) => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </FieldGroup>
                  <FieldGroup label="EIN">
                    <Input value={owner.ein || ""} onChange={(e) => updateOwner(i, "ein", e.target.value)} placeholder="XX-XXXXXXX" />
                  </FieldGroup>
                </FieldRow>
                <FieldRow>
                  <FieldGroup label="Contact Person">
                    <Input value={owner.contactPerson || ""} onChange={(e) => updateOwner(i, "contactPerson", e.target.value)} />
                  </FieldGroup>
                  <FieldGroup label="Contact Email">
                    <Input type="email" value={owner.email || ""} onChange={(e) => updateOwner(i, "email", e.target.value)} />
                  </FieldGroup>
                </FieldRow>
              </>
            ) : (
              <>
                <FieldRow>
                  <FieldGroup label="Full Name">
                    <Input value={owner.name || ""} onChange={(e) => updateOwner(i, "name", e.target.value)} />
                  </FieldGroup>
                  <FieldGroup label="Title">
                    <Input value={owner.title || ""} onChange={(e) => updateOwner(i, "title", e.target.value)} placeholder="Managing Member" />
                  </FieldGroup>
                </FieldRow>
                <FieldRow>
                  <FieldGroup label="Email">
                    <Input type="email" value={owner.email || ""} onChange={(e) => updateOwner(i, "email", e.target.value)} />
                  </FieldGroup>
                  <FieldGroup label="Phone">
                    <Input value={owner.phone || ""} onChange={(e) => updateOwner(i, "phone", e.target.value)} />
                  </FieldGroup>
                </FieldRow>
              </>
            )}
          </CardContent>
        </Card>
      ))}
      <Button variant="outline" onClick={addOwner}>
        <Plus className="w-4 h-4 mr-2" /> Add Owner
      </Button>
    </div>
  );
}

// ─── Section: Guarantor ──────────────────────────────────────────────────────

function SectionGuarantor({ primary, onChangePrimary, additional, onChangeAdditional }: {
  primary: any;
  onChangePrimary: (v: any) => void;
  additional: any[];
  onChangeAdditional: (v: any[]) => void;
}) {
  const updatePrimary = (k: string, v: any) => onChangePrimary({ ...primary, [k]: v });
  const addGuarantor = () => onChangeAdditional([...additional, {}]);
  const removeGuarantor = (i: number) => onChangeAdditional(additional.filter((_, idx) => idx !== i));
  const updateAdditional = (i: number, k: string, v: any) => {
    const updated = [...additional];
    updated[i] = { ...updated[i], [k]: v };
    onChangeAdditional(updated);
  };

  return (
    <div className="space-y-6">
      <div>
        <h3 className="font-medium mb-3">Primary Guarantor</h3>
        <div className="space-y-4">
          <FieldRow>
            <FieldGroup label="Full Legal Name">
              <Input value={primary.fullName || ""} onChange={(e) => updatePrimary("fullName", e.target.value)} />
            </FieldGroup>
            <FieldGroup label="Date of Birth">
              <Input type="date" value={primary.dob || ""} onChange={(e) => updatePrimary("dob", e.target.value)} />
            </FieldGroup>
          </FieldRow>
          <FieldRow>
            <FieldGroup label="SSN">
              <Input value={primary.ssn || ""} onChange={(e) => updatePrimary("ssn", e.target.value)} placeholder="XXX-XX-XXXX" type="password" />
            </FieldGroup>
            <FieldGroup label="Phone">
              <Input value={primary.phone || ""} onChange={(e) => updatePrimary("phone", e.target.value)} />
            </FieldGroup>
          </FieldRow>
          <FieldRow>
            <FieldGroup label="Email">
              <Input type="email" value={primary.email || ""} onChange={(e) => updatePrimary("email", e.target.value)} />
            </FieldGroup>
            <FieldGroup label="Credit Score">
              <Select value={primary.creditScore || ""} onValueChange={(v) => updatePrimary("creditScore", v)}>
                <SelectTrigger><SelectValue placeholder="Select range" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="780+">780+</SelectItem>
                  <SelectItem value="740-779">740-779</SelectItem>
                  <SelectItem value="700-739">700-739</SelectItem>
                  <SelectItem value="660-699">660-699</SelectItem>
                  <SelectItem value="620-659">620-659</SelectItem>
                  <SelectItem value="below-620">Below 620</SelectItem>
                </SelectContent>
              </Select>
            </FieldGroup>
          </FieldRow>
          <FieldRow cols={1}>
            <FieldGroup label="Home Address">
              <Input value={primary.address || ""} onChange={(e) => updatePrimary("address", e.target.value)} placeholder="123 Main St" />
            </FieldGroup>
          </FieldRow>
          <FieldRow cols={1}>
            <FieldGroup label="Address Line 2">
              <Input value={primary.address2 || ""} onChange={(e) => updatePrimary("address2", e.target.value)} placeholder="Apt, Suite, Unit (optional)" />
            </FieldGroup>
          </FieldRow>
          <FieldRow cols={3}>
            <FieldGroup label="City">
              <Input value={primary.city || ""} onChange={(e) => updatePrimary("city", e.target.value)} />
            </FieldGroup>
            <FieldGroup label="State">
              <Select value={primary.state || ""} onValueChange={(v) => updatePrimary("state", v)}>
                <SelectTrigger><SelectValue placeholder="State" /></SelectTrigger>
                <SelectContent>
                  {US_STATES_FULL.map((s) => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </FieldGroup>
            <FieldGroup label="ZIP">
              <Input value={primary.zip || ""} onChange={(e) => updatePrimary("zip", e.target.value)} />
            </FieldGroup>
          </FieldRow>
          <FieldRow>
            <FieldGroup label="Citizenship Status">
              <Select value={primary.citizenshipStatus || ""} onValueChange={(v) => updatePrimary("citizenshipStatus", v)}>
                <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="us_citizen">US Citizen</SelectItem>
                  <SelectItem value="permanent_resident">Permanent Resident</SelectItem>
                  <SelectItem value="foreign_national">Foreign National</SelectItem>
                </SelectContent>
              </Select>
            </FieldGroup>
            <FieldGroup label="Marital Status">
              <Select value={primary.maritalStatus || ""} onValueChange={(v) => updatePrimary("maritalStatus", v)}>
                <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="single">Single</SelectItem>
                  <SelectItem value="married">Married</SelectItem>
                  <SelectItem value="divorced">Divorced</SelectItem>
                  <SelectItem value="widowed">Widowed</SelectItem>
                </SelectContent>
              </Select>
            </FieldGroup>
          </FieldRow>
        </div>
      </div>

      {additional.length > 0 && (
        <div className="space-y-4">
          <h3 className="font-medium">Additional Guarantors</h3>
          {additional.map((g, i) => (
            <Card key={i}>
              <CardContent className="pt-4 space-y-3">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="text-sm font-medium">Guarantor {i + 2}</span>
                  <Button variant="ghost" size="icon" onClick={() => removeGuarantor(i)}>
                    <Trash2 className="w-4 h-4 text-red-500" />
                  </Button>
                </div>
                <FieldRow>
                  <FieldGroup label="Full Legal Name">
                    <Input value={g.fullName || ""} onChange={(e) => updateAdditional(i, "fullName", e.target.value)} />
                  </FieldGroup>
                  <FieldGroup label="Email">
                    <Input type="email" value={g.email || ""} onChange={(e) => updateAdditional(i, "email", e.target.value)} />
                  </FieldGroup>
                </FieldRow>
                <FieldRow>
                  <FieldGroup label="Phone">
                    <Input value={g.phone || ""} onChange={(e) => updateAdditional(i, "phone", e.target.value)} />
                  </FieldGroup>
                  <FieldGroup label="SSN">
                    <Input value={g.ssn || ""} onChange={(e) => updateAdditional(i, "ssn", e.target.value)} type="password" placeholder="XXX-XX-XXXX" />
                  </FieldGroup>
                </FieldRow>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
      <Button variant="outline" onClick={addGuarantor}>
        <Plus className="w-4 h-4 mr-2" /> Add Guarantor
      </Button>
    </div>
  );
}

// ─── Section: Background ─────────────────────────────────────────────────────

function SectionBackground({ data, onChange }: { data: any; onChange: (v: any) => void }) {
  const update = (k: string, v: any) => onChange({ ...data, [k]: v });
  const questions = [
    { key: "outstandingJudgments", label: "Are there any outstanding judgments against you or any principal?" },
    { key: "bankruptcyFiled", label: "Have you or any principal declared bankruptcy within the past 7 years?" },
    { key: "foreclosure", label: "Have you had any property foreclosed upon in the last 7 years?" },
    { key: "lawsuit", label: "Are you a party to any lawsuits?" },
    { key: "delinquentDebt", label: "Are you presently delinquent on any debt, including federal debt?" },
    { key: "taxLiens", label: "Are there any federal, state, or local tax liens filed against you or any principal?" },
  ];
  return (
    <div className="space-y-4">
      <p className="text-muted-foreground text-sm">Please answer the following background questions honestly. Selecting &quot;Yes&quot; to any question does not automatically disqualify your application.</p>
      {questions.map((q) => (
        <div key={q.key} className="flex items-start gap-4 p-3 border rounded-md">
          <div className="flex-1 text-sm">{q.label}</div>
          <div className="flex gap-3">
            <button
              onClick={() => update(q.key, true)}
              className={`px-3 py-1 rounded text-sm border ${data[q.key] === true ? "bg-red-50 border-red-300 text-red-700" : "border-gray-200"}`}
            >
              Yes
            </button>
            <button
              onClick={() => update(q.key, false)}
              className={`px-3 py-1 rounded text-sm border ${data[q.key] === false ? "bg-green-50 border-green-300 text-green-700" : "border-gray-200"}`}
            >
              No
            </button>
          </div>
        </div>
      ))}
      <FieldGroup label="If yes to any of the above, please explain:">
        <Textarea value={data.explanation || ""} onChange={(e) => update("explanation", e.target.value)} placeholder="Provide details..." className="resize-none" />
      </FieldGroup>
    </div>
  );
}

// ─── Section: Liquid Assets ──────────────────────────────────────────────────

function SectionLiquidAssets({ data, onChange }: { data: any; onChange: (v: any) => void }) {
  const update = (k: string, v: any) => onChange({ ...data, [k]: v });
  const totalLiquid = Number(data.cash || 0) + Number(data.investments || 0) + Number(data.retirement || 0) + Number(data.otherLiquid || 0);
  return (
    <div className="space-y-6">
      <p className="text-muted-foreground text-sm">Provide an estimate of your liquid assets.</p>
      <div className="space-y-3">
        <FieldRow>
          <FieldGroup label="Cash & Bank Accounts">
            <CurrencyInput value={data.cash || ""} onChange={(v) => update("cash", v)} />
          </FieldGroup>
          <FieldGroup label="Stocks, Bonds & Investments">
            <CurrencyInput value={data.investments || ""} onChange={(v) => update("investments", v)} />
          </FieldGroup>
        </FieldRow>
        <FieldRow>
          <FieldGroup label="Retirement Accounts (IRA, 401k)">
            <CurrencyInput value={data.retirement || ""} onChange={(v) => update("retirement", v)} />
          </FieldGroup>
          <FieldGroup label="Other Liquid Assets">
            <CurrencyInput value={data.otherLiquid || ""} onChange={(v) => update("otherLiquid", v)} />
          </FieldGroup>
        </FieldRow>
        <FieldRow>
          <FieldGroup label="Total Liquid Assets">
            <div className="h-9 flex items-center px-3 bg-blue-50 border border-blue-200 rounded-md text-sm font-semibold text-[#0171E2]">
              {formatCurrency(String(totalLiquid))}
            </div>
          </FieldGroup>
        </FieldRow>
      </div>
    </div>
  );
}

// ─── Section: Experience ─────────────────────────────────────────────────────

function SectionExperience({ data, onChange }: { data: any; onChange: (v: any) => void }) {
  const update = (k: string, v: any) => onChange({ ...data, [k]: v });
  return (
    <div className="space-y-6">
      <p className="text-muted-foreground text-sm">Describe your real estate investment experience.</p>
      <FieldRow>
        <FieldGroup label="Years of Experience">
          <Input type="number" value={data.yearsExperience || ""} onChange={(e) => update("yearsExperience", e.target.value)} />
        </FieldGroup>
        <FieldGroup label="Total Projects Completed">
          <Input type="number" value={data.projectsCompleted || ""} onChange={(e) => update("projectsCompleted", e.target.value)} />
        </FieldGroup>
      </FieldRow>
      <FieldRow>
        <FieldGroup label="Total Projects Last 36 Months">
          <Input type="number" value={data.recentProjects || ""} onChange={(e) => update("recentProjects", e.target.value)} />
        </FieldGroup>
        <FieldGroup label="Primary Investment Strategy">
          <Select value={data.strategy || ""} onValueChange={(v) => update("strategy", v)}>
            <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="fix_flip">Fix & Flip</SelectItem>
              <SelectItem value="buy_hold">Buy & Hold</SelectItem>
              <SelectItem value="ground_up">Ground-Up Construction</SelectItem>
              <SelectItem value="mixed">Mixed</SelectItem>
            </SelectContent>
          </Select>
        </FieldGroup>
      </FieldRow>
    </div>
  );
}

// ─── Property Fields (shared) ────────────────────────────────────────────────

function PropertyFields({ property, index, onChange, showRehab, showRental, showConstruction }: {
  property: any;
  index: number;
  onChange: (k: string, v: any) => void;
  showRehab?: boolean;
  showRental?: boolean;
  showConstruction?: boolean;
}) {
  return (
    <div className="space-y-3">
      <FieldRow cols={1}>
        <FieldGroup label="Property Address">
          <Input value={property.address || ""} onChange={(e) => onChange("address", e.target.value)} placeholder="123 Main St" />
        </FieldGroup>
      </FieldRow>
      <FieldRow cols={3}>
        <FieldGroup label="City">
          <Input value={property.city || ""} onChange={(e) => onChange("city", e.target.value)} />
        </FieldGroup>
        <FieldGroup label="State">
          <Select value={property.state || ""} onValueChange={(v) => onChange("state", v)}>
            <SelectTrigger><SelectValue placeholder="State" /></SelectTrigger>
            <SelectContent>
              {US_STATES_FULL.map((s) => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
            </SelectContent>
          </Select>
        </FieldGroup>
        <FieldGroup label="ZIP">
          <Input value={property.zip || ""} onChange={(e) => onChange("zip", e.target.value)} />
        </FieldGroup>
      </FieldRow>
      <FieldRow>
        <FieldGroup label="Property Type">
          <Select value={property.propertyType || ""} onValueChange={(v) => onChange("propertyType", v)}>
            <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="sfr">Single Family</SelectItem>
              <SelectItem value="duplex">Duplex</SelectItem>
              <SelectItem value="triplex">Triplex</SelectItem>
              <SelectItem value="fourplex">Fourplex</SelectItem>
              <SelectItem value="condo">Condo</SelectItem>
              <SelectItem value="townhouse">Townhouse</SelectItem>
              <SelectItem value="mixed_use">Mixed Use</SelectItem>
            </SelectContent>
          </Select>
        </FieldGroup>
        <FieldGroup label="Number of Units">
          <Input type="number" value={property.units || ""} onChange={(e) => onChange("units", e.target.value)} placeholder="1" />
        </FieldGroup>
      </FieldRow>
      <FieldRow>
        <FieldGroup label="Purchase Price">
          <CurrencyInput value={property.purchasePrice || ""} onChange={(v) => onChange("purchasePrice", v)} />
        </FieldGroup>
        <FieldGroup label="Estimated After-Repair Value (ARV)">
          <CurrencyInput value={property.arv || ""} onChange={(v) => onChange("arv", v)} />
        </FieldGroup>
      </FieldRow>
      <FieldRow>
        <FieldGroup label="Requested Loan Amount">
          <CurrencyInput value={property.financingNeeded || ""} onChange={(v) => onChange("financingNeeded", v)} />
        </FieldGroup>
        <FieldGroup label="Sq Ft">
          <Input type="number" value={property.sqft || ""} onChange={(e) => onChange("sqft", e.target.value)} />
        </FieldGroup>
      </FieldRow>
      {showRehab && (
        <FieldRow>
          <FieldGroup label="Rehab Budget">
            <CurrencyInput value={property.rehabBudget || ""} onChange={(v) => onChange("rehabBudget", v)} />
          </FieldGroup>
          <FieldGroup label="Rehab Timeline (months)">
            <Input type="number" value={property.rehabMonths || ""} onChange={(e) => onChange("rehabMonths", e.target.value)} />
          </FieldGroup>
        </FieldRow>
      )}
      {showConstruction && (
        <FieldRow>
          <FieldGroup label="Construction Budget">
            <CurrencyInput value={property.constructionBudget || ""} onChange={(v) => onChange("constructionBudget", v)} />
          </FieldGroup>
          <FieldGroup label="Construction Timeline (months)">
            <Input type="number" value={property.constructionMonths || ""} onChange={(e) => onChange("constructionMonths", e.target.value)} />
          </FieldGroup>
        </FieldRow>
      )}
      {showRental && (
        <>
          <FieldRow>
            <FieldGroup label="Monthly Rental Income">
              <CurrencyInput value={property.monthlyRent || ""} onChange={(v) => onChange("monthlyRent", v)} />
            </FieldGroup>
            <FieldGroup label="Annual Property Taxes">
              <CurrencyInput value={property.annualTaxes || ""} onChange={(v) => onChange("annualTaxes", v)} />
            </FieldGroup>
          </FieldRow>
          <FieldRow>
            <FieldGroup label="Annual Insurance">
              <CurrencyInput value={property.annualInsurance || ""} onChange={(v) => onChange("annualInsurance", v)} />
            </FieldGroup>
            <FieldGroup label="Monthly HOA (if any)">
              <CurrencyInput value={property.monthlyHOA || ""} onChange={(v) => onChange("monthlyHOA", v)} />
            </FieldGroup>
          </FieldRow>
        </>
      )}
      <FieldRow cols={1}>
        <FieldGroup label="Additional Notes">
          <Textarea value={property.notes || ""} onChange={(e) => onChange("notes", e.target.value)} className="resize-none" placeholder="Any additional details about this property..." />
        </FieldGroup>
      </FieldRow>
    </div>
  );
}

function MultiPropertyWrapper({ properties, onChange, showRehab, showRental, showConstruction, trackLabel }: {
  properties: any[];
  onChange: (v: any[]) => void;
  showRehab?: boolean;
  showRental?: boolean;
  showConstruction?: boolean;
  trackLabel: string;
}) {
  const addProperty = () => onChange([...properties, {}]);
  const removeProperty = (i: number) => onChange(properties.filter((_, idx) => idx !== i));
  const updateProperty = (i: number, k: string, v: any) => {
    const updated = [...properties];
    updated[i] = { ...updated[i], [k]: v };
    onChange(updated);
  };

  return (
    <div className="space-y-4">
      <p className="text-muted-foreground text-sm">Enter details for each property in this {trackLabel} application.</p>
      {properties.map((prop, i) => (
        <Card key={i}>
          <CardContent className="pt-4 space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="font-medium">Property {i + 1}</span>
              {properties.length > 1 && (
                <Button variant="ghost" size="icon" onClick={() => removeProperty(i)}>
                  <Trash2 className="w-4 h-4 text-red-500" />
                </Button>
              )}
            </div>
            <PropertyFields
              property={prop}
              index={i}
              onChange={(k, v) => updateProperty(i, k, v)}
              showRehab={showRehab}
              showRental={showRental}
              showConstruction={showConstruction}
            />
          </CardContent>
        </Card>
      ))}
      <Button variant="outline" onClick={addProperty}>
        <Plus className="w-4 h-4 mr-2" /> Add Property
      </Button>
    </div>
  );
}

// ─── Track-specific sections ─────────────────────────────────────────────────

function SectionTrackAProperty({ properties, onChange }: { properties: any[]; onChange: (v: any[]) => void }) {
  return <MultiPropertyWrapper properties={properties} onChange={onChange} showRehab trackLabel="Fix & Flip / Bridge" />;
}

function SectionTrackAScope({ data, onChange }: { data: any; onChange: (v: any) => void }) {
  const update = (k: string, v: any) => onChange({ ...data, [k]: v });
  return (
    <div className="space-y-4">
      <p className="text-muted-foreground text-sm">Describe the scope of renovation work planned.</p>
      <FieldRow>
        <FieldGroup label="Will GC be Used?">
          <Select value={data.useGC || ""} onValueChange={(v) => update("useGC", v)}>
            <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="yes">Yes - Licensed GC</SelectItem>
              <SelectItem value="self">Self-managed with subs</SelectItem>
            </SelectContent>
          </Select>
        </FieldGroup>
        <FieldGroup label="Exit Strategy">
          <Select value={data.exitStrategy || ""} onValueChange={(v) => update("exitStrategy", v)}>
            <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="sell">Sell after renovation</SelectItem>
              <SelectItem value="hold">Hold after renovation</SelectItem>
            </SelectContent>
          </Select>
        </FieldGroup>
      </FieldRow>
      <FieldRow cols={1}>
        <FieldGroup label="Scope of Work Description">
          <Textarea value={data.description || ""} onChange={(e) => update("description", e.target.value)} className="resize-none min-h-[120px]" placeholder="Describe the planned renovations in detail..." />
        </FieldGroup>
      </FieldRow>
    </div>
  );
}

function SectionTrackBProperty({ properties, onChange }: { properties: any[]; onChange: (v: any[]) => void }) {
  return <MultiPropertyWrapper properties={properties} onChange={onChange} showConstruction trackLabel="Ground-Up Construction" />;
}

function SectionTrackBBudget({ data, onChange }: { data: any; onChange: (v: any) => void }) {
  const update = (k: string, v: any) => onChange({ ...data, [k]: v });
  return (
    <div className="space-y-4">
      <p className="text-muted-foreground text-sm">Provide construction budget details and project plan.</p>
      <FieldRow>
        <FieldGroup label="Land Cost">
          <CurrencyInput value={data.landCost || ""} onChange={(v) => update("landCost", v)} />
        </FieldGroup>
        <FieldGroup label="Hard Construction Costs">
          <CurrencyInput value={data.hardCosts || ""} onChange={(v) => update("hardCosts", v)} />
        </FieldGroup>
      </FieldRow>
      <FieldRow>
        <FieldGroup label="Soft Costs (permits, plans, etc.)">
          <CurrencyInput value={data.softCosts || ""} onChange={(v) => update("softCosts", v)} />
        </FieldGroup>
        <FieldGroup label="Contingency">
          <CurrencyInput value={data.contingency || ""} onChange={(v) => update("contingency", v)} />
        </FieldGroup>
      </FieldRow>
      <FieldRow>
        <FieldGroup label="Total Project Budget">
          <div className="h-9 flex items-center px-3 bg-gray-50 border rounded-md text-sm font-medium">
            {formatCurrency(String(
              Number(data.landCost || 0) + Number(data.hardCosts || 0) + Number(data.softCosts || 0) + Number(data.contingency || 0)
            ))}
          </div>
        </FieldGroup>
        <FieldGroup label="Do you have approved plans/permits?">
          <Select value={data.plansApproved || ""} onValueChange={(v) => update("plansApproved", v)}>
            <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="approved">Yes - Fully Approved</SelectItem>
              <SelectItem value="in_review">In Review</SelectItem>
              <SelectItem value="not_submitted">Not Yet Submitted</SelectItem>
            </SelectContent>
          </Select>
        </FieldGroup>
      </FieldRow>
      <FieldRow cols={1}>
        <FieldGroup label="General Contractor">
          <Input value={data.gcName || ""} onChange={(e) => update("gcName", e.target.value)} placeholder="GC Name / Company" />
        </FieldGroup>
      </FieldRow>
      <FieldRow cols={1}>
        <FieldGroup label="Project Description">
          <Textarea value={data.projectDescription || ""} onChange={(e) => update("projectDescription", e.target.value)} className="resize-none min-h-[100px]" placeholder="Describe the construction project..." />
        </FieldGroup>
      </FieldRow>
    </div>
  );
}

function SectionTrackCProperty({ properties, onChange }: { properties: any[]; onChange: (v: any[]) => void }) {
  return <MultiPropertyWrapper properties={properties} onChange={onChange} showRental trackLabel="DSCR Rental" />;
}

function SectionTrackCIncome({ data, onChange }: { data: any; onChange: (v: any) => void }) {
  const update = (k: string, v: any) => onChange({ ...data, [k]: v });
  return (
    <div className="space-y-4">
      <p className="text-muted-foreground text-sm">Provide rental income details for DSCR calculation.</p>
      <FieldRow>
        <FieldGroup label="Loan Purpose">
          <Select value={data.loanPurpose || ""} onValueChange={(v) => update("loanPurpose", v)}>
            <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="purchase">Purchase</SelectItem>
              <SelectItem value="refinance">Refinance</SelectItem>
              <SelectItem value="cash_out_refinance">Cash-Out Refinance</SelectItem>
            </SelectContent>
          </Select>
        </FieldGroup>
        <FieldGroup label="Property Management">
          <Select value={data.propertyManagement || ""} onValueChange={(v) => update("propertyManagement", v)}>
            <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="self">Self-Managed</SelectItem>
              <SelectItem value="professional">Professional PM Company</SelectItem>
            </SelectContent>
          </Select>
        </FieldGroup>
      </FieldRow>
      <FieldRow>
        <FieldGroup label="Lease Status">
          <Select value={data.leaseStatus || ""} onValueChange={(v) => update("leaseStatus", v)}>
            <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="leased">Currently Leased</SelectItem>
              <SelectItem value="vacant">Vacant</SelectItem>
              <SelectItem value="pending">Lease Pending</SelectItem>
            </SelectContent>
          </Select>
        </FieldGroup>
        <FieldGroup label="Desired Loan Term">
          <Select value={data.loanTerm || ""} onValueChange={(v) => update("loanTerm", v)}>
            <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="30yr_fixed">30-Year Fixed</SelectItem>
              <SelectItem value="5_1_arm">5/1 ARM</SelectItem>
              <SelectItem value="7_1_arm">7/1 ARM</SelectItem>
              <SelectItem value="interest_only">Interest Only</SelectItem>
            </SelectContent>
          </Select>
        </FieldGroup>
      </FieldRow>
      <FieldRow cols={1}>
        <FieldGroup label="Additional Notes">
          <Textarea value={data.dscrNotes || ""} onChange={(e) => update("dscrNotes", e.target.value)} className="resize-none" placeholder="Any other details about the rental property or income..." />
        </FieldGroup>
      </FieldRow>
    </div>
  );
}

// ─── Section: Contacts ───────────────────────────────────────────────────────

function SectionContacts({ data, onChange }: { data: any; onChange: (v: any) => void }) {
  const update = (k: string, v: any) => onChange({ ...data, [k]: v });
  return (
    <div className="space-y-6">
      <p className="text-muted-foreground text-sm">Provide contact information for third parties involved in this transaction.</p>
      <div>
        <h3 className="font-medium mb-3">Real Estate Attorney / Title Company</h3>
        <FieldRow>
          <FieldGroup label="Company / Attorney Name">
            <Input value={data.attorneyName || ""} onChange={(e) => update("attorneyName", e.target.value)} />
          </FieldGroup>
          <FieldGroup label="Phone">
            <Input value={data.attorneyPhone || ""} onChange={(e) => update("attorneyPhone", e.target.value)} />
          </FieldGroup>
        </FieldRow>
        <div className="mt-3">
          <FieldRow cols={1}>
            <FieldGroup label="Email">
              <Input type="email" value={data.attorneyEmail || ""} onChange={(e) => update("attorneyEmail", e.target.value)} />
            </FieldGroup>
          </FieldRow>
        </div>
      </div>
      <div>
        <h3 className="font-medium mb-3">Insurance Agent</h3>
        <FieldRow>
          <FieldGroup label="Agent / Company Name">
            <Input value={data.insuranceName || ""} onChange={(e) => update("insuranceName", e.target.value)} />
          </FieldGroup>
          <FieldGroup label="Phone">
            <Input value={data.insurancePhone || ""} onChange={(e) => update("insurancePhone", e.target.value)} />
          </FieldGroup>
        </FieldRow>
        <div className="mt-3">
          <FieldRow cols={1}>
            <FieldGroup label="Email">
              <Input type="email" value={data.insuranceEmail || ""} onChange={(e) => update("insuranceEmail", e.target.value)} />
            </FieldGroup>
          </FieldRow>
        </div>
      </div>
      <div>
        <h3 className="font-medium mb-3">Real Estate Broker (if applicable)</h3>
        <FieldRow>
          <FieldGroup label="Broker Name">
            <Input value={data.brokerName || ""} onChange={(e) => update("brokerName", e.target.value)} />
          </FieldGroup>
          <FieldGroup label="Phone">
            <Input value={data.brokerPhone || ""} onChange={(e) => update("brokerPhone", e.target.value)} />
          </FieldGroup>
        </FieldRow>
        <div className="mt-3">
          <FieldRow cols={1}>
            <FieldGroup label="Email">
              <Input type="email" value={data.brokerEmail || ""} onChange={(e) => update("brokerEmail", e.target.value)} />
            </FieldGroup>
          </FieldRow>
        </div>
      </div>
    </div>
  );
}

// ─── Section: Documents ──────────────────────────────────────────────────────

function DocRowUpload({ docKey, label, desc, category, applicationId, data, update, serverDocs, onUploaded }: {
  docKey: string;
  label: string;
  desc: string;
  category: string;
  applicationId: string | null;
  data: any;
  update: (k: string, v: any) => void;
  serverDocs?: any[];
  onUploaded?: () => void;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  // Combine local uploads with server docs for this category
  const localUploaded: string[] = data[`${docKey}_files`] || [];
  const serverFilenames = (serverDocs || [])
    .filter(d => d.category === category)
    .map(d => d.originalFilename);
  // Merge and deduplicate
  const uploaded = [...new Set([...serverFilenames, ...localUploaded])];

  const handleFile = async (file: File) => {
    if (!applicationId) return;
    setUploading(true);
    setError("");
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("category", category);
      const res = await fetch(`/api/full-application/${applicationId}/upload`, { method: "POST", body: fd });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Upload failed");
      } else {
        update(`${docKey}_files`, [...uploaded, file.name]);
        update(docKey, "uploaded");
        onUploaded?.();
      }
    } catch {
      setError("Network error");
    }
    setUploading(false);
  };

  return (
    <div className="border rounded-md p-3 space-y-2">
      <div className="flex items-start gap-3">
        <div className="flex-1 min-w-0">
          <div className="text-sm font-medium">{label}</div>
          <div className="text-xs text-muted-foreground">{desc}</div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {uploaded.length > 0 ? (
            <span className="text-xs text-green-600 flex items-center gap-1">
              <CheckCircle className="w-3.5 h-3.5" /> {uploaded.length} uploaded
            </span>
          ) : null}
          <input ref={fileRef} type="file" className="hidden" accept={[...ACCEPTED_EXTENSIONS].join(",")}
            onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f); if (fileRef.current) fileRef.current.value = ""; }} />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            disabled={uploading || !applicationId}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-gray-200 bg-white hover:bg-gray-50 transition-colors disabled:opacity-50"
          >
            {uploading ? <Loader2 className="w-3 h-3 animate-spin" /> : <Upload className="w-3 h-3" />}
            {uploading ? "Uploading..." : "Upload"}
          </button>
        </div>
      </div>
      {uploaded.length > 0 && (
        <div className="pl-0 space-y-1">
          {uploaded.map((name, i) => (
            <div key={i} className="flex items-center gap-2 text-xs text-green-700 bg-green-50 rounded px-2 py-1">
              <FileText className="w-3 h-3 shrink-0" />
              <span className="truncate">{name}</span>
            </div>
          ))}
        </div>
      )}
      {error && <p className="text-xs text-red-500">{error}</p>}
    </div>
  );
}

function SectionDocuments({ data, onChange, applicationId }: { data: any; onChange: (v: any) => void; applicationId: string | null }) {
  const update = (k: string, v: any) => onChange({ ...data, [k]: v });
  const [otherCategory, setOtherCategory] = useState("");
  const [serverDocs, setServerDocs] = useState<any[]>([]);

  // Fetch uploaded documents from server
  useEffect(() => {
    if (!applicationId) return;
    fetch(`/api/full-application/${applicationId}/documents`)
      .then(r => r.json())
      .then(d => { if (d.documents) setServerDocs(d.documents); })
      .catch(() => {});
  }, [applicationId]);

  // Refresh doc list after each upload
  const refreshDocs = useCallback(() => {
    if (!applicationId) return;
    fetch(`/api/full-application/${applicationId}/documents`)
      .then(r => r.json())
      .then(d => { if (d.documents) setServerDocs(d.documents); })
      .catch(() => {});
  }, [applicationId]);

  const docTypes = [
    { key: "govId", label: "Government-Issued Photo ID", desc: "Driver's license or passport", category: "borrower_identity" },
    { key: "entityDocs", label: "Entity Documents", desc: "Operating agreement, articles of organization", category: "borrower_entity" },
    { key: "bankStatements", label: "Bank Statements", desc: "Last 2 months of business and personal bank statements", category: "borrower_financial" },
    { key: "purchaseContract", label: "Purchase Contract", desc: "Fully executed purchase agreement (if applicable)", category: "property_acquisition" },
    { key: "scopeOfWorkDoc", label: "Scope of Work / Budget", desc: "Detailed renovation or construction budget", category: "property_construction" },
    { key: "insuranceQuote", label: "Insurance Quote", desc: "Property insurance quote or binder", category: "third_party_other" },
    { key: "appraisal", label: "Appraisal (if available)", desc: "Recent property appraisal", category: "third_party_valuation" },
    { key: "leases", label: "Leases (if rental)", desc: "Current executed leases for rental properties", category: "property_rental" },
    { key: "constructionPlans", label: "Construction Plans (if ground-up)", desc: "Architectural plans and permits", category: "property_construction" },
  ];

  const otherCategories = [
    { value: "borrower_financial", label: "Financial Document" },
    { value: "borrower_entity", label: "Entity Document" },
    { value: "property_acquisition", label: "Property / Acquisition" },
    { value: "third_party_other", label: "Third Party Report" },
    { value: "closing", label: "Closing Document" },
  ];

  return (
    <div className="space-y-5">
      <p className="text-muted-foreground text-sm">
        Upload each document using the button next to it. You can also email documents to{" "}
        <a href="mailto:underwriting@usdvcapital.com" className="text-[#0171E2] font-medium">underwriting@usdvcapital.com</a>{" "}
        after submission.
      </p>

      <div className="space-y-2">
        {docTypes.map((doc) => (
          <DocRowUpload
            key={doc.key}
            docKey={doc.key}
            label={doc.label}
            desc={doc.desc}
            category={doc.category}
            applicationId={applicationId}
            data={data}
            update={update}
            serverDocs={serverDocs}
            onUploaded={refreshDocs}
          />
        ))}
      </div>

      {/* Other documents */}
      <div className="border rounded-md p-3 space-y-3">
        <div className="text-sm font-medium">Other Documents</div>
        <div className="text-xs text-muted-foreground">Upload any additional documents not listed above.</div>
        <div className="flex items-center gap-2 flex-wrap">
          <Select value={otherCategory} onValueChange={(v) => v && setOtherCategory(v)}>
            <SelectTrigger className="h-8 text-xs w-52">
              <SelectValue placeholder="Select document type" />
            </SelectTrigger>
            <SelectContent>
              {otherCategories.map((c) => (
                <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <DocRowUpload
          docKey="otherDocs"
          label={otherCategory ? otherCategories.find(c => c.value === otherCategory)?.label || "Other" : "Other"}
          desc="Select a category above, then upload"
          category={otherCategory || "borrower_financial"}
          applicationId={applicationId}
          data={data}
          update={update}
          serverDocs={serverDocs}
          onUploaded={refreshDocs}
        />
      </div>

      <FieldRow cols={1}>
        <FieldGroup label="Additional Notes">
          <Textarea value={data.additionalNotes || ""} onChange={(e) => update("additionalNotes", e.target.value)} className="resize-none" placeholder="Any notes about the documents you're providing..." />
        </FieldGroup>
      </FieldRow>
    </div>
  );
}

// ─── Section: Certification ──────────────────────────────────────────────────

function SectionCertification({ certificationSigned, setCertificationSigned, creditAuthSigned, setCreditAuthSigned, signatureName, setSignatureName, onSubmit, isSubmitting, loanType, entityInfo, primaryGuarantor, properties, applicationId }: {
  certificationSigned: boolean;
  setCertificationSigned: (v: boolean) => void;
  creditAuthSigned: boolean;
  setCreditAuthSigned: (v: boolean) => void;
  signatureName: string;
  setSignatureName: (v: string) => void;
  onSubmit: () => void;
  isSubmitting: boolean;
  loanType: string | null;
  entityInfo: any;
  primaryGuarantor: any;
  properties: any[];
  applicationId: string | null;
}) {
  return (
    <div className="space-y-6">
      <div className="bg-gray-50 border rounded-md p-4">
        <h3 className="font-medium mb-2">Application Summary</h3>
        <div className="grid gap-2 text-sm">
          <div className="flex justify-between gap-2"><span className="text-muted-foreground">Application ID:</span><span className="font-medium">{applicationId || "N/A"}</span></div>
          <div className="flex justify-between gap-2"><span className="text-muted-foreground">Loan Type:</span><span className="font-medium">{LOAN_TYPE_LABELS[loanType || ""] || "N/A"}</span></div>
          <div className="flex justify-between gap-2"><span className="text-muted-foreground">Entity:</span><span className="font-medium">{entityInfo?.entityName || "N/A"}</span></div>
          <div className="flex justify-between gap-2"><span className="text-muted-foreground">Guarantor:</span><span className="font-medium">{primaryGuarantor?.fullName || "N/A"}</span></div>
          <div className="flex justify-between gap-2"><span className="text-muted-foreground">Properties:</span><span className="font-medium">{properties.filter((p: any) => p.address).length}</span></div>
        </div>
      </div>

      <div className="border rounded-md p-4 space-y-3">
        <h3 className="font-medium">Borrower Certification</h3>
        <p className="text-sm text-muted-foreground">
          I/We certify that the information provided in this application is true and complete to the best of my/our knowledge.
          I/We understand that any intentional misrepresentation of information may result in civil liability and/or criminal
          penalties including but not limited to fine or imprisonment or both under the provisions of applicable federal statutes.
        </p>
        <div className="flex items-start gap-3">
          <Checkbox
            checked={certificationSigned}
            onCheckedChange={(v) => setCertificationSigned(!!v)}
          />
          <Label className="text-sm font-normal cursor-pointer" onClick={() => setCertificationSigned(!certificationSigned)}>
            I certify that all information provided is true and accurate
          </Label>
        </div>
      </div>

      <div className="border rounded-md p-4 space-y-3">
        <h3 className="font-medium">Credit Authorization</h3>
        <p className="text-sm text-muted-foreground">
          I/We authorize USDV Capital LLC and its affiliates to obtain credit reports and verify the information
          contained in this application, including but not limited to income, assets, debts, and employment.
        </p>
        <div className="flex items-start gap-3">
          <Checkbox
            checked={creditAuthSigned}
            onCheckedChange={(v) => setCreditAuthSigned(!!v)}
          />
          <Label className="text-sm font-normal cursor-pointer" onClick={() => setCreditAuthSigned(!creditAuthSigned)}>
            I authorize credit checks and information verification
          </Label>
        </div>
      </div>

      <div className="border rounded-md p-4 space-y-3">
        <h3 className="font-medium">Electronic Signature</h3>
        <FieldGroup label="Type your full legal name as your electronic signature">
          <Input
            value={signatureName}
            onChange={(e) => setSignatureName(e.target.value)}
            placeholder="John A. Smith"
            className="font-serif italic text-lg"
          />
        </FieldGroup>
        <p className="text-xs text-muted-foreground">Date: {new Date().toLocaleDateString()}</p>
      </div>

      <div className="flex items-center justify-between gap-4 pt-4 flex-wrap">
        <p className="text-xs text-muted-foreground max-w-md">
          By clicking &quot;Submit Application&quot; you agree to the certifications above and authorize USDV Capital
          to process your application.
        </p>
        <Button
          onClick={onSubmit}
          disabled={isSubmitting || !certificationSigned || !creditAuthSigned || !signatureName.trim()}
          className="bg-[#0171E2] hover:bg-[#0160c0] min-w-[200px]"
        >
          {isSubmitting ? "Submitting..." : "Submit Application"}
          <Send className="w-4 h-4 ml-2" />
        </Button>
      </div>
    </div>
  );
}
