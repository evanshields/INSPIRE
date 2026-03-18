"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  LENDING_STATES,
  CREDIT_SCORE_RANGES,
  STATE_NAMES,
} from "@/lib/constants";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Loader2,
} from "lucide-react";

// ─── Constants ──────────────────────────────────────────────────────────────

const LOAN_TYPE_OPTIONS = [
  { value: "fix_and_flip", label: "Fix & Flip", desc: "Short-term financing for purchase and renovation" },
  { value: "bridge", label: "Bridge", desc: "Short-term financing to bridge between transactions" },
  { value: "ground_up", label: "Ground-Up Construction", desc: "Finance new construction from the ground up" },
  { value: "dscr_rental", label: "DSCR Rental", desc: "Long-term rental property financing based on property cash flow" },
  { value: "not_sure", label: "Not Sure", desc: "We'll help you figure out the best option" },
];

const EXPERIENCE_OPTIONS = [
  { value: "0", label: "0", desc: "This is my first" },
  { value: "1-2", label: "1-2", desc: "" },
  { value: "3-5", label: "3-5", desc: "" },
  { value: "6-10", label: "6-10", desc: "" },
  { value: "10+", label: "10+", desc: "" },
];

const TIMELINE_OPTIONS = [
  { value: "asap", label: "ASAP" },
  { value: "30_days", label: "Within 30 days" },
  { value: "60_days", label: "Within 60 days" },
  { value: "90_plus", label: "90+ days" },
  { value: "exploring", label: "Just exploring" },
];

// Step identifiers — the actual steps shown depend on loan type
type StepId =
  | "contact"
  | "loan_type"
  | "state"
  | "value_financing"
  | "construction_budget"
  | "arv"
  | "dscr_details"
  | "experience"
  | "credit_score"
  | "timeline";

function getStepsForLoanType(loanType: string): StepId[] {
  const base: StepId[] = ["contact", "loan_type", "state", "value_financing"];

  switch (loanType) {
    case "fix_and_flip":
    case "ground_up":
      return [...base, "construction_budget", "arv", "experience", "credit_score", "timeline"];
    case "bridge":
      return [...base, "arv", "experience", "credit_score", "timeline"];
    case "dscr_rental":
      return [...base, "dscr_details", "experience", "credit_score", "timeline"];
    case "not_sure":
    default:
      return [...base, "experience", "credit_score", "timeline"];
  }
}

function formatCurrency(value: string): string {
  const num = value.replace(/[^0-9]/g, "");
  if (!num) return "";
  return "$" + parseInt(num).toLocaleString("en-US");
}

function parseCurrencyToRaw(value: string): string {
  return value.replace(/[^0-9]/g, "");
}

// ─── Component ──────────────────────────────────────────────────────────────

export default function QuickApply() {
  const router = useRouter();
  const [stepIndex, setStepIndex] = useState(0);
  const [submitted, setSubmitted] = useState(false);
  const [applicationId, setApplicationId] = useState<string | null>(null);
  const [direction, setDirection] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [decision, setDecision] = useState<string | null>(null);
  const [score, setScore] = useState<number | null>(null);
  const [preApprovalDone, setPreApprovalDone] = useState(false);
  const [preApprovalDecision, setPreApprovalDecision] = useState<string | null>(null);
  const [preApprovalSubmitting, setPreApprovalSubmitting] = useState(false);
  const [preApprovalData, setPreApprovalData] = useState({
    ssn: "",
    dob: "",
    guarantorAddress: "",
    guarantorCity: "",
    guarantorState: "",
    guarantorZip: "",
  });

  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    phone: "",
    loanType: "",
    propertyState: "",
    propertyValue: "",
    financingNeeded: "",
    constructionBudget: "",
    arv: "",
    monthlyRent: "",
    estimatedInsurance: "",
    monthlyHoa: "",
    experienceLevel: "",
    creditScoreRange: "",
    closingTimeline: "",
  });

  const steps = useMemo(
    () => getStepsForLoanType(formData.loanType),
    [formData.loanType]
  );

  const currentStep = steps[stepIndex] || "contact";
  const totalSteps = steps.length;

  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const utmData: Record<string, string> = {};
      ["utm_source", "utm_medium", "utm_campaign"].forEach((param) => {
        const val = params.get(param);
        if (val) utmData[param] = val;
      });
      if (Object.keys(utmData).length > 0) {
        localStorage.setItem("quickAppUtm", JSON.stringify(utmData));
      }
    } catch {}
  }, []);

  const updateField = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = useCallback(async (overrideData?: typeof formData) => {
    if (submitting) return;
    setSubmitting(true);
    setError(null);
    try {
      let utm: Record<string, string> = {};
      try { utm = JSON.parse(localStorage.getItem("quickAppUtm") || "{}"); } catch {}
      const submitData = overrideData || formData;
      const payload = {
        ...submitData,
        utmSource: utm.utm_source || undefined,
        utmMedium: utm.utm_medium || undefined,
        utmCampaign: utm.utm_campaign || undefined,
      };
      const res = await fetch("/api/quick-apply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Submission failed");
      setApplicationId(data.id);
      setDecision(data.decision || null);
      setScore(data.score || null);
      setSubmitted(true);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Please try again.");
    } finally {
      setSubmitting(false);
    }
  }, [formData, submitting]);

  const canAdvance = useCallback(() => {
    switch (currentStep) {
      case "contact":
        return (
          formData.fullName.length >= 2 &&
          /\S+@\S+\.\S+/.test(formData.email) &&
          formData.phone.replace(/\D/g, "").length >= 10
        );
      case "loan_type": return !!formData.loanType;
      case "state": return !!formData.propertyState;
      case "value_financing":
        return parseCurrencyToRaw(formData.propertyValue).length >= 5 &&
               parseCurrencyToRaw(formData.financingNeeded).length >= 5;
      case "construction_budget": return parseCurrencyToRaw(formData.constructionBudget).length >= 4;
      case "arv": return parseCurrencyToRaw(formData.arv).length >= 5;
      case "dscr_details": return parseCurrencyToRaw(formData.monthlyRent).length >= 3;
      case "experience": return !!formData.experienceLevel;
      case "credit_score": return !!formData.creditScoreRange;
      case "timeline": return !!formData.closingTimeline;
      default: return false;
    }
  }, [currentStep, formData]);

  const isLastStep = stepIndex === totalSteps - 1;
  const isAutoAdvanceStep = currentStep === "loan_type" || currentStep === "experience" || currentStep === "timeline" || currentStep === "credit_score";

  const goNext = useCallback(() => {
    if (!canAdvance()) return;
    if (isLastStep) {
      handleSubmit();
    } else {
      setDirection(1);
      setStepIndex((s) => s + 1);
    }
  }, [canAdvance, isLastStep, handleSubmit]);

  const goBack = () => {
    setDirection(-1);
    setStepIndex((s) => Math.max(0, s - 1));
  };

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Enter" && !submitted && !isAutoAdvanceStep) {
        e.preventDefault();
        goNext();
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [goNext, submitted, isAutoAdvanceStep]);

  const loanTypeLabel =
    LOAN_TYPE_OPTIONS.find((o) => o.value === formData.loanType)?.label || formData.loanType;

  const handlePreApproval = async () => {
    if (!applicationId || preApprovalSubmitting) return;
    setPreApprovalSubmitting(true);
    setError(null);
    try {
      const res = await fetch(`/api/quick-apply/${applicationId}/pre-approve`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(preApprovalData),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Pre-approval failed");
      setPreApprovalDecision(data.decision);
      setPreApprovalDone(true);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Please try again.");
    } finally {
      setPreApprovalSubmitting(false);
    }
  };

  const canSubmitPreApproval =
    preApprovalData.ssn.replace(/\D/g, "").length >= 9 &&
    preApprovalData.dob.length >= 1 &&
    preApprovalData.guarantorAddress.length >= 3;

  const formatSSN = (value: string) => {
    const digits = value.replace(/\D/g, "").slice(0, 9);
    if (digits.length <= 3) return digits;
    if (digits.length <= 5) return `${digits.slice(0, 3)}-${digits.slice(3)}`;
    return `${digits.slice(0, 3)}-${digits.slice(3, 5)}-${digits.slice(5)}`;
  };

  // ─── Thank You Screen ───────────────────────────────────────────────────

  if (submitted) {
    return (
      <div className="min-h-screen bg-white text-gray-900">
        <header className="border-b bg-black">
          <div className="container mx-auto px-4 py-4 flex items-center justify-center">
            <a href="/"><Image src="/assets/usdv-logo-white.png" alt="USDV Capital" width={160} height={40} className="h-10 w-auto" /></a>
          </div>
        </header>
        <div className="container mx-auto px-4 py-12 max-w-2xl">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
            <div className="text-center mb-8">
              <div className="mx-auto w-12 h-12 bg-green-100 rounded-full flex items-center justify-center mb-4">
                <Check className="w-6 h-6 text-green-600" />
              </div>
              <h1 className="font-heading font-normal text-3xl md:text-4xl mb-3">
                Thanks, {formData.fullName.split(" ")[0]}!
              </h1>
              <p className="text-gray-500 text-lg">
                {preApprovalDone
                  ? "Your pre-approval decision is below."
                  : "Complete the next step to get pre-approved."}
              </p>
            </div>

            {/* Application Summary */}
            <div className="bg-gray-50 border border-gray-200 rounded-lg p-6 mb-8">
              <h3 className="font-semibold mb-4 text-lg text-gray-900">Application Summary</h3>
              <div className="space-y-3 text-sm">
                <SummaryRow label="Name" value={formData.fullName} />
                <SummaryRow label="Loan Type" value={loanTypeLabel} />
                <SummaryRow label="State" value={STATE_NAMES[formData.propertyState] || formData.propertyState} />
                <SummaryRow label="Property Value" value={formData.propertyValue} />
                <SummaryRow label="Financing Needed" value={formData.financingNeeded} />
                {formData.constructionBudget && <SummaryRow label="Construction Budget" value={formData.constructionBudget} />}
                {formData.arv && <SummaryRow label="After Repair Value" value={formData.arv} />}
                {formData.monthlyRent && <SummaryRow label="Monthly Rent" value={formData.monthlyRent} />}
                <SummaryRow label="Experience" value={`${formData.experienceLevel} deals`} />
                <SummaryRow label="Credit Score" value={formData.creditScoreRange} />
              </div>
            </div>

            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 rounded-md p-3 text-sm text-center mb-6">{error}</div>
            )}

            {/* Pre-Approval Decision Result */}
            {preApprovalDone && preApprovalDecision && (
              <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
                {preApprovalDecision === "approved" && (
                  <div className="bg-green-50 border-2 border-green-300 rounded-lg p-6 text-center mb-6">
                    <div className="mx-auto w-10 h-10 bg-green-100 rounded-full flex items-center justify-center mb-3">
                      <Check className="w-5 h-5 text-green-600" />
                    </div>
                    <h3 className="text-xl font-semibold text-green-800 mb-1">Pre-Approved!</h3>
                    <p className="text-green-700 text-sm">Congratulations! Based on your information, you are pre-approved. Complete the full application to lock in your terms.</p>
                  </div>
                )}
                {preApprovalDecision === "in_review" && (
                  <div className="bg-amber-50 border-2 border-amber-300 rounded-lg p-6 text-center mb-6">
                    <h3 className="text-xl font-semibold text-amber-800 mb-1">In Review</h3>
                    <p className="text-amber-700 text-sm">Your application needs additional review by our team. We&apos;ll contact you within 24 hours. You can still start the full application.</p>
                  </div>
                )}
                {preApprovalDecision === "not_approved" && (
                  <div className="bg-red-50 border-2 border-red-300 rounded-lg p-6 text-center mb-6">
                    <h3 className="text-xl font-semibold text-red-800 mb-1">Not Pre-Approved</h3>
                    <p className="text-red-700 text-sm">Based on the information provided, we&apos;re unable to pre-approve at this time. Our team will review your application and reach out to discuss options.</p>
                  </div>
                )}
                <div className="text-center space-y-3">
                  {preApprovalDecision !== "not_approved" && (
                    <Button
                      onClick={() => router.push(`/application?prefill=${applicationId}`)}
                      className="bg-[#0171E2] hover:bg-[#0160c0] min-w-[280px]"
                      size="lg"
                    >
                      Continue to Full Application
                      <ArrowRight className="ml-2 h-5 w-5" />
                    </Button>
                  )}
                  <p className="text-xs text-gray-400">
                    A link to access your application has been sent to {formData.email}
                  </p>
                </div>
              </motion.div>
            )}

            {/* Pre-Approval Form (shown before decision) */}
            {!preApprovalDone && (
              <div className="bg-gray-50 border border-gray-200 rounded-lg p-6">
                <h3 className="font-semibold mb-1 text-lg text-gray-900">Get Pre-Approved Now</h3>
                <p className="text-gray-500 text-sm mb-5">A few more details and we&apos;ll give you an instant decision.</p>
                <div className="space-y-4">
                  <div>
                    <label className="text-sm font-medium mb-1.5 block text-gray-700">Social Security Number</label>
                    <Input
                      type="text"
                      inputMode="numeric"
                      placeholder="XXX-XX-XXXX"
                      value={preApprovalData.ssn}
                      onChange={(e) => setPreApprovalData((p) => ({ ...p, ssn: formatSSN(e.target.value) }))}
                      autoComplete="off"
                    />
                    <p className="text-[10px] text-gray-400 mt-1">Encrypted and stored securely. Required for credit authorization.</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium mb-1.5 block text-gray-700">Date of Birth</label>
                    <Input
                      type="date"
                      value={preApprovalData.dob}
                      onChange={(e) => setPreApprovalData((p) => ({ ...p, dob: e.target.value }))}
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium mb-1.5 block text-gray-700">Home Address</label>
                    <Input
                      placeholder="123 Main St"
                      value={preApprovalData.guarantorAddress}
                      onChange={(e) => setPreApprovalData((p) => ({ ...p, guarantorAddress: e.target.value }))}
                    />
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label className="text-sm font-medium mb-1.5 block text-gray-700">City</label>
                      <Input placeholder="Miami" value={preApprovalData.guarantorCity}
                        onChange={(e) => setPreApprovalData((p) => ({ ...p, guarantorCity: e.target.value }))} />
                    </div>
                    <div>
                      <label className="text-sm font-medium mb-1.5 block text-gray-700">State</label>
                      <Select value={preApprovalData.guarantorState} onValueChange={(v) => setPreApprovalData((p) => ({ ...p, guarantorState: v as string }))}>
                        <SelectTrigger><SelectValue placeholder="State" /></SelectTrigger>
                        <SelectContent>
                          {LENDING_STATES.map((s) => (<SelectItem key={s} value={s}>{s}</SelectItem>))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <label className="text-sm font-medium mb-1.5 block text-gray-700">Zip</label>
                      <Input placeholder="33101" value={preApprovalData.guarantorZip}
                        onChange={(e) => setPreApprovalData((p) => ({ ...p, guarantorZip: e.target.value.replace(/\D/g, "").slice(0, 5) }))} />
                    </div>
                  </div>
                  <Button
                    onClick={handlePreApproval}
                    disabled={!canSubmitPreApproval || preApprovalSubmitting}
                    className="w-full bg-[#0171E2] hover:bg-[#0160c0]"
                    size="lg"
                  >
                    {preApprovalSubmitting ? (<><Loader2 className="mr-2 h-4 w-4 animate-spin" />Processing...</>) : "Get Pre-Approved"}
                  </Button>
                </div>
              </div>
            )}
          </motion.div>
        </div>
      </div>
    );
  }

  // ─── Form Steps ─────────────────────────────────────────────────────────

  const variants = {
    enter: (d: number) => ({ x: d > 0 ? 300 : -300, opacity: 0 }),
    center: { x: 0, opacity: 1 },
    exit: (d: number) => ({ x: d > 0 ? -300 : 300, opacity: 0 }),
  };

  return (
    <div className="min-h-screen bg-white text-gray-900 flex flex-col">
      <header className="border-b bg-black">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <a href="/"><Image src="/assets/usdv-logo-white.png" alt="USDV Capital" width={160} height={40} className="h-10 w-auto" /></a>
          <span className="text-xs text-white/60 hidden sm:inline">Pre-Qualification in 3 Minutes</span>
        </div>
      </header>

      <div className="w-full bg-muted">
        <div className="h-1.5 bg-[#0171E2] transition-all duration-500 ease-out" style={{ width: `${((stepIndex + 1) / totalSteps) * 100}%` }} />
      </div>

      {error && (
        <div className="container mx-auto px-4 mt-4 max-w-lg">
          <div className="bg-red-50 border border-red-200 text-red-700 rounded-md p-3 text-sm text-center">{error}</div>
        </div>
      )}

      <div className="flex-1 flex items-center justify-center px-4 py-8 md:py-16">
        <div className="w-full max-w-lg">
          <p className="text-xs text-gray-400 mb-6 text-center">Step {stepIndex + 1} of {totalSteps}</p>

          <AnimatePresence mode="wait" custom={direction}>
            <motion.div key={currentStep} custom={direction} variants={variants} initial="enter" animate="center" exit="exit" transition={{ duration: 0.3, ease: "easeInOut" }}>

              {/* Step: Contact Info */}
              {currentStep === "contact" && (
                <div className="space-y-6">
                  <h2 className="font-heading font-normal text-2xl md:text-3xl text-center">Let&apos;s start with your info</h2>
                  <div className="space-y-4">
                    <div>
                      <label className="text-sm font-medium mb-1.5 block">Full Name</label>
                      <Input autoFocus placeholder="John Smith" value={formData.fullName} onChange={(e) => updateField("fullName", e.target.value)} />
                    </div>
                    <div>
                      <label className="text-sm font-medium mb-1.5 block">Email</label>
                      <Input type="email" placeholder="john@example.com" value={formData.email} onChange={(e) => updateField("email", e.target.value)} />
                    </div>
                    <div>
                      <label className="text-sm font-medium mb-1.5 block">Phone</label>
                      <Input type="tel" placeholder="(555) 123-4567" value={formData.phone} onChange={(e) => updateField("phone", e.target.value)} />
                    </div>
                  </div>
                </div>
              )}

              {/* Step: Loan Type */}
              {currentStep === "loan_type" && (
                <div className="space-y-6">
                  <h2 className="font-heading font-normal text-2xl md:text-3xl text-center">What type of loan are you looking for?</h2>
                  <div className="space-y-3">
                    {LOAN_TYPE_OPTIONS.map((opt) => (
                      <button key={opt.value} onClick={() => { updateField("loanType", opt.value); setDirection(1); setStepIndex((s) => s + 1); }}
                        className={`w-full text-left p-4 rounded-md border-2 transition-colors ${formData.loanType === opt.value ? "border-[#0171E2] bg-blue-50" : "border-gray-200 hover:border-gray-300"}`}>
                        <span className="font-medium block">{opt.label}</span>
                        <span className="text-sm text-gray-500">{opt.desc}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Step: State */}
              {currentStep === "state" && (
                <div className="space-y-6">
                  <h2 className="font-heading font-normal text-2xl md:text-3xl text-center">What state is the property in?</h2>
                  <Select value={formData.propertyState} onValueChange={(v) => updateField("propertyState", v as string)}>
                    <SelectTrigger className="w-full"><SelectValue placeholder="Search for a state..." /></SelectTrigger>
                    <SelectContent>
                      {LENDING_STATES.map((s) => (<SelectItem key={s} value={s}>{STATE_NAMES[s]} ({s})</SelectItem>))}
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-gray-400 text-center">We currently lend in 42 states. If your state isn&apos;t listed, call us at (888) 599-8738.</p>
                </div>
              )}

              {/* Step: Property Value + Financing */}
              {currentStep === "value_financing" && (
                <div className="space-y-6">
                  <h2 className="font-heading font-normal text-2xl md:text-3xl text-center">Tell us about the deal</h2>
                  <div className="space-y-4">
                    <div>
                      <label className="text-sm font-medium mb-1.5 block">Estimated Purchase Price / Property Value</label>
                      <Input autoFocus placeholder="$500,000" value={formData.propertyValue}
                        onChange={(e) => updateField("propertyValue", formatCurrency(e.target.value))} className="text-lg text-center h-12" />
                      <p className="text-xs text-gray-400 mt-1 text-center">Range: $150K - $10M</p>
                    </div>
                    <div>
                      <label className="text-sm font-medium mb-1.5 block">How much financing do you need?</label>
                      <Input placeholder="$350,000" value={formData.financingNeeded}
                        onChange={(e) => updateField("financingNeeded", formatCurrency(e.target.value))} className="text-lg text-center h-12" />
                    </div>
                  </div>
                </div>
              )}

              {/* Step: Construction/Rehab Budget (Fix & Flip + Ground-Up only) */}
              {currentStep === "construction_budget" && (
                <div className="space-y-6">
                  <h2 className="font-heading font-normal text-2xl md:text-3xl text-center">
                    {formData.loanType === "ground_up" ? "What is your construction budget?" : "What is your rehab / construction budget?"}
                  </h2>
                  <Input autoFocus placeholder="$150,000" value={formData.constructionBudget}
                    onChange={(e) => updateField("constructionBudget", formatCurrency(e.target.value))} className="text-xl text-center h-14" />
                </div>
              )}

              {/* Step: ARV (Fix & Flip, Ground-Up, Bridge) */}
              {currentStep === "arv" && (
                <div className="space-y-6">
                  <h2 className="font-heading font-normal text-2xl md:text-3xl text-center">What is your estimated After Repair Value?</h2>
                  <Input autoFocus placeholder="$750,000" value={formData.arv}
                    onChange={(e) => updateField("arv", formatCurrency(e.target.value))} className="text-xl text-center h-14" />
                  <p className="text-xs text-gray-400 text-center">The estimated market value after renovations are complete</p>
                </div>
              )}

              {/* Step: DSCR Details (DSCR Rental only) */}
              {currentStep === "dscr_details" && (
                <div className="space-y-6">
                  <h2 className="font-heading font-normal text-2xl md:text-3xl text-center">Tell us about the rental income</h2>
                  <div className="space-y-4">
                    <div>
                      <label className="text-sm font-medium mb-1.5 block">Expected Monthly Rental Income</label>
                      <Input autoFocus placeholder="$3,000" value={formData.monthlyRent}
                        onChange={(e) => updateField("monthlyRent", formatCurrency(e.target.value))} className="text-lg text-center h-12" />
                    </div>
                    <div>
                      <label className="text-sm font-medium mb-1.5 block">Estimated Annual Insurance</label>
                      <Input placeholder="$2,400" value={formData.estimatedInsurance}
                        onChange={(e) => updateField("estimatedInsurance", formatCurrency(e.target.value))} className="text-lg text-center h-12" />
                    </div>
                    <div>
                      <label className="text-sm font-medium mb-1.5 block">Monthly HOA <span className="text-gray-400 font-normal">(if applicable)</span></label>
                      <Input placeholder="$0" value={formData.monthlyHoa}
                        onChange={(e) => updateField("monthlyHoa", formatCurrency(e.target.value))} className="text-lg text-center h-12" />
                    </div>
                  </div>
                </div>
              )}

              {/* Step: Experience */}
              {currentStep === "experience" && (
                <div className="space-y-6">
                  <h2 className="font-heading font-normal text-2xl md:text-3xl text-center">How many real estate deals have you completed in the last 3 years?</h2>
                  <div className="grid grid-cols-5 gap-3">
                    {EXPERIENCE_OPTIONS.map((opt) => (
                      <button key={opt.value} onClick={() => { updateField("experienceLevel", opt.value); setDirection(1); setStepIndex((s) => s + 1); }}
                        className={`p-4 rounded-md border-2 transition-colors text-center ${formData.experienceLevel === opt.value ? "border-[#0171E2] bg-blue-50" : "border-gray-200 hover:border-gray-300"}`}>
                        <span className="font-semibold text-lg block">{opt.label}</span>
                        {opt.desc && <span className="text-xs text-gray-500">{opt.desc}</span>}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Step: Credit Score */}
              {currentStep === "credit_score" && (
                <div className="space-y-6">
                  <h2 className="font-heading font-normal text-2xl md:text-3xl text-center">What is your estimated credit score?</h2>
                  <div className="space-y-3">
                    {CREDIT_SCORE_RANGES.map((range) => (
                      <button key={range} onClick={() => { updateField("creditScoreRange", range); setDirection(1); setStepIndex((s) => s + 1); }}
                        className={`w-full text-left p-4 rounded-md border-2 transition-colors ${formData.creditScoreRange === range ? "border-[#0171E2] bg-blue-50" : "border-gray-200 hover:border-gray-300"}`}>
                        <span className="font-medium">{range}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Step: Timeline (final — auto-submits) */}
              {currentStep === "timeline" && (
                <div className="space-y-6">
                  <h2 className="font-heading font-normal text-2xl md:text-3xl text-center">When are you looking to close?</h2>
                  <div className="space-y-3">
                    {TIMELINE_OPTIONS.map((opt) => (
                      <button key={opt.value} onClick={() => {
                        const newData = { ...formData, closingTimeline: opt.value };
                        updateField("closingTimeline", opt.value);
                        handleSubmit(newData);
                      }}
                        className={`w-full text-left p-4 rounded-md border-2 transition-colors ${formData.closingTimeline === opt.value ? "border-[#0171E2] bg-blue-50" : "border-gray-200 hover:border-gray-300"}`}>
                        <span className="font-medium">{opt.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

            </motion.div>
          </AnimatePresence>

          <div className="flex justify-between items-center mt-8">
            {stepIndex > 0 ? (
              <Button variant="outline" onClick={goBack}><ArrowLeft className="mr-2 h-4 w-4" /> Back</Button>
            ) : (<div />)}
            {!isAutoAdvanceStep && (
              <Button onClick={goNext} disabled={!canAdvance() || submitting} className="bg-[#0171E2] hover:bg-[#0160c0]">
                {submitting ? (<><Loader2 className="mr-2 h-4 w-4 animate-spin" />Submitting...</>) : (<>Continue <ArrowRight className="ml-2 h-4 w-4" /></>)}
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  if (!value) return null;
  return (
    <div className="flex justify-between">
      <span className="text-gray-500">{label}</span>
      <span className="text-gray-900 font-medium">{value}</span>
    </div>
  );
}
