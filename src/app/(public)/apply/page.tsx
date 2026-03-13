"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import Image from "next/image";
import { motion, AnimatePresence } from "framer-motion";
import { Button, buttonVariants } from "@/components/ui/button";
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
import { cn } from "@/lib/utils";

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

function formatCurrency(value: string): string {
  const num = value.replace(/[^0-9]/g, "");
  if (!num) return "";
  return "$" + parseInt(num).toLocaleString("en-US");
}

function parseCurrencyToRaw(value: string): string {
  return value.replace(/[^0-9]/g, "");
}

export default function QuickApply() {
  const [step, setStep] = useState(0);
  const [submitted, setSubmitted] = useState(false);
  const [applicationId, setApplicationId] = useState<string | null>(null);
  const [direction, setDirection] = useState(1);
  const [optionalSaved, setOptionalSaved] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [savingOptional, setSavingOptional] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    phone: "",
    loanType: "",
    propertyState: "",
    propertyValue: "",
    financingNeeded: "",
    experienceLevel: "",
    closingTimeline: "",
  });

  const [optionalData, setOptionalData] = useState({
    entityName: "",
    propertyAddress: "",
    rehabBudget: "",
    monthlyRent: "",
    creditScoreRange: "",
  });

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

  const handleSubmit = useCallback(async () => {
    if (submitting) return;
    setSubmitting(true);
    setError(null);
    try {
      let utm: Record<string, string> = {};
      try {
        utm = JSON.parse(localStorage.getItem("quickAppUtm") || "{}");
      } catch {}
      const payload = {
        ...formData,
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
      setSubmitted(true);
    } catch (err: any) {
      setError(err.message || "Please try again.");
    } finally {
      setSubmitting(false);
    }
  }, [formData, submitting]);

  const handleSaveOptional = async () => {
    if (!applicationId || savingOptional) return;
    setSavingOptional(true);
    try {
      const payload: Record<string, string> = {};
      if (optionalData.entityName) payload.entityName = optionalData.entityName;
      if (optionalData.propertyAddress) payload.propertyAddress = optionalData.propertyAddress;
      if (optionalData.rehabBudget) payload.rehabBudget = optionalData.rehabBudget;
      if (optionalData.monthlyRent) payload.monthlyRent = optionalData.monthlyRent;
      if (optionalData.creditScoreRange) payload.creditScoreRange = optionalData.creditScoreRange;
      const res = await fetch(`/api/quick-apply/${applicationId}/optional`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error("Failed to save");
      setOptionalSaved(true);
    } catch {
      setError("Failed to save additional info. Please try again.");
    } finally {
      setSavingOptional(false);
    }
  };

  const canAdvance = useCallback(() => {
    switch (step) {
      case 0:
        return (
          formData.fullName.length >= 2 &&
          /\S+@\S+\.\S+/.test(formData.email) &&
          formData.phone.replace(/\D/g, "").length >= 10
        );
      case 1: return !!formData.loanType;
      case 2: return !!formData.propertyState;
      case 3: return parseCurrencyToRaw(formData.propertyValue).length >= 5;
      case 4: return parseCurrencyToRaw(formData.financingNeeded).length >= 5;
      case 5: return !!formData.experienceLevel;
      case 6: return !!formData.closingTimeline;
      default: return false;
    }
  }, [step, formData]);

  const goNext = useCallback(() => {
    if (!canAdvance()) return;
    if (step === 6) {
      handleSubmit();
    } else {
      setDirection(1);
      setStep((s) => s + 1);
    }
  }, [step, canAdvance, handleSubmit]);

  const goBack = () => {
    setDirection(-1);
    setStep((s) => Math.max(0, s - 1));
  };

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Enter" && !submitted) {
        e.preventDefault();
        goNext();
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [goNext, submitted]);

  const updateField = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const loanTypeLabel =
    LOAN_TYPE_OPTIONS.find((o) => o.value === formData.loanType)?.label || formData.loanType;
  const showRehabBudget = formData.loanType === "fix_and_flip" || formData.loanType === "ground_up";
  const showMonthlyRent = formData.loanType === "dscr_rental";

  // Thank you screen
  if (submitted) {
    return (
      <div className="min-h-screen bg-white text-gray-900">
        <header className="border-b border-gray-200 bg-white">
          <div className="container mx-auto px-4 py-4 flex items-center justify-center">
            <a href="/">
              <Image
                src="/assets/usdv-logo-main.png"
                alt="USDV Capital"
                width={160}
                height={40}
                className="h-10 w-auto"
              />
            </a>
          </div>
        </header>
        <div className="container mx-auto px-4 py-12 max-w-2xl">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <div className="text-center mb-8">
              <div className="mx-auto w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mb-4">
                <Check className="w-8 h-8 text-green-600" />
              </div>
              <h1 className="font-heading text-3xl md:text-4xl mb-3">
                Thanks, {formData.fullName.split(" ")[0]}!
              </h1>
              <p className="text-muted-foreground text-lg">
                We&apos;re reviewing your deal now. You&apos;ll hear from us within 24 hours.
              </p>
            </div>

            <div className="bg-card border rounded-md p-6 mb-8">
              <h3 className="font-semibold mb-4 text-lg">Application Summary</h3>
              <div className="space-y-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Name</span>
                  <span className="font-medium">{formData.fullName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Email</span>
                  <span className="font-medium">{formData.email}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Phone</span>
                  <span className="font-medium">{formData.phone}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Loan Type</span>
                  <span className="font-medium">{loanTypeLabel}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">State</span>
                  <span className="font-medium">
                    {STATE_NAMES[formData.propertyState] || formData.propertyState}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Property Value</span>
                  <span className="font-medium">{formData.propertyValue}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Financing Needed</span>
                  <span className="font-medium">{formData.financingNeeded}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Experience</span>
                  <span className="font-medium">{formData.experienceLevel} deals</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Timeline</span>
                  <span className="font-medium">
                    {TIMELINE_OPTIONS.find((t) => t.value === formData.closingTimeline)?.label}
                  </span>
                </div>
              </div>
            </div>

            <div className="text-center mb-10 space-y-3">
              <Link
                href={`/prequal?prefill=${applicationId}`}
                className={cn(
                  buttonVariants({ size: "lg" }),
                  "inline-flex"
                )}
              >
                Complete Detailed Pre-Qualification
                <ArrowRight className="ml-2 h-5 w-5" />
              </Link>
              <p className="text-muted-foreground text-sm">
                Speed up your approval with additional details
              </p>
              <div>
                <Link
                  href={`/application?ref=${applicationId}`}
                  className={cn(
                    buttonVariants({ size: "lg", variant: "outline" }),
                    "inline-flex"
                  )}
                >
                  Start Full Application
                  <ArrowRight className="ml-2 h-5 w-5" />
                </Link>
                <p className="text-muted-foreground text-xs mt-1">
                  Ready to go? Skip straight to the full application
                </p>
              </div>
            </div>

            {!optionalSaved && (
              <div className="bg-card border rounded-md p-6">
                <h3 className="font-semibold mb-1 text-lg">
                  Help us prepare your term sheet faster
                </h3>
                <p className="text-muted-foreground text-sm mb-5">(Optional)</p>
                <div className="space-y-4">
                  <div>
                    <label className="text-sm font-medium mb-1.5 block">
                      Entity Name (LLC/Corp)
                    </label>
                    <Input
                      placeholder="e.g. Main Street Holdings LLC"
                      value={optionalData.entityName}
                      onChange={(e) =>
                        setOptionalData((p) => ({ ...p, entityName: e.target.value }))
                      }
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium mb-1.5 block">
                      Property Address
                    </label>
                    <Input
                      placeholder="123 Main St, City, State"
                      value={optionalData.propertyAddress}
                      onChange={(e) =>
                        setOptionalData((p) => ({ ...p, propertyAddress: e.target.value }))
                      }
                    />
                  </div>
                  {showRehabBudget && (
                    <div>
                      <label className="text-sm font-medium mb-1.5 block">
                        Estimated Rehab/Construction Budget
                      </label>
                      <Input
                        placeholder="$0"
                        value={optionalData.rehabBudget}
                        onChange={(e) =>
                          setOptionalData((p) => ({
                            ...p,
                            rehabBudget: formatCurrency(e.target.value),
                          }))
                        }
                      />
                    </div>
                  )}
                  {showMonthlyRent && (
                    <div>
                      <label className="text-sm font-medium mb-1.5 block">
                        Expected Monthly Rental Income
                      </label>
                      <Input
                        placeholder="$0"
                        value={optionalData.monthlyRent}
                        onChange={(e) =>
                          setOptionalData((p) => ({
                            ...p,
                            monthlyRent: formatCurrency(e.target.value),
                          }))
                        }
                      />
                    </div>
                  )}
                  <div>
                    <label className="text-sm font-medium mb-1.5 block">
                      Credit Score Range
                    </label>
                    <Select
                      value={optionalData.creditScoreRange}
                      onValueChange={(v) =>
                        setOptionalData((p) => ({ ...p, creditScoreRange: v as string }))
                      }
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="Select range" />
                      </SelectTrigger>
                      <SelectContent>
                        {CREDIT_SCORE_RANGES.map((r) => (
                          <SelectItem key={r} value={r}>
                            {r}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <Button
                    onClick={handleSaveOptional}
                    disabled={savingOptional}
                    className="w-full"
                  >
                    {savingOptional ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Saving...
                      </>
                    ) : (
                      "Submit Additional Info"
                    )}
                  </Button>
                </div>
              </div>
            )}
            {optionalSaved && (
              <div className="bg-green-50 border border-green-200 rounded-md p-4 text-center">
                <Check className="w-5 h-5 text-green-600 mx-auto mb-2" />
                <p className="text-sm text-green-700">
                  Additional info saved. Our team will use this to prepare your term sheet.
                </p>
              </div>
            )}
          </motion.div>
        </div>
      </div>
    );
  }

  const variants = {
    enter: (d: number) => ({ x: d > 0 ? 300 : -300, opacity: 0 }),
    center: { x: 0, opacity: 1 },
    exit: (d: number) => ({ x: d > 0 ? -300 : 300, opacity: 0 }),
  };

  return (
    <div className="min-h-screen bg-white text-gray-900 flex flex-col">
      <header className="border-b border-gray-200 bg-white">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <a href="/">
            <Image
              src="/assets/usdv-logo-main.png"
              alt="USDV Capital"
              width={160}
              height={40}
              className="h-10 w-auto"
            />
          </a>
          <span className="text-xs text-gray-400 hidden sm:inline">
            Pre-Approval in 3 Minutes
          </span>
        </div>
      </header>

      <div className="w-full bg-gray-100">
        <div
          className="h-1.5 bg-[#0171E2] transition-all duration-500 ease-out"
          style={{ width: `${((step + 1) / 7) * 100}%` }}
        />
      </div>

      {error && (
        <div className="container mx-auto px-4 mt-4 max-w-lg">
          <div className="bg-red-50 border border-red-200 text-red-700 rounded-md p-3 text-sm text-center">
            {error}
          </div>
        </div>
      )}

      <div className="flex-1 flex items-center justify-center px-4 py-8 md:py-16">
        <div className="w-full max-w-lg">
          <p className="text-xs text-gray-400 mb-6 text-center">
            Step {step + 1} of 7
          </p>

          <AnimatePresence mode="wait" custom={direction}>
            <motion.div
              key={step}
              custom={direction}
              variants={variants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: 0.3, ease: "easeInOut" }}
            >
              {step === 0 && (
                <div className="space-y-6">
                  <h2 className="font-heading text-2xl md:text-3xl text-center">
                    Let&apos;s start with your info
                  </h2>
                  <div className="space-y-4">
                    <div>
                      <label className="text-sm font-medium mb-1.5 block">Full Name</label>
                      <Input
                        autoFocus
                        placeholder="John Smith"
                        value={formData.fullName}
                        onChange={(e) => updateField("fullName", e.target.value)}
                      />
                    </div>
                    <div>
                      <label className="text-sm font-medium mb-1.5 block">Email</label>
                      <Input
                        type="email"
                        placeholder="john@example.com"
                        value={formData.email}
                        onChange={(e) => updateField("email", e.target.value)}
                      />
                    </div>
                    <div>
                      <label className="text-sm font-medium mb-1.5 block">Phone</label>
                      <Input
                        type="tel"
                        placeholder="(555) 123-4567"
                        value={formData.phone}
                        onChange={(e) => updateField("phone", e.target.value)}
                      />
                    </div>
                  </div>
                </div>
              )}

              {step === 1 && (
                <div className="space-y-6">
                  <h2 className="font-heading text-2xl md:text-3xl text-center">
                    What type of loan are you looking for?
                  </h2>
                  <div className="space-y-3">
                    {LOAN_TYPE_OPTIONS.map((opt) => (
                      <button
                        key={opt.value}
                        onClick={() => {
                          updateField("loanType", opt.value);
                          setDirection(1);
                          setStep(2);
                        }}
                        className={`w-full text-left p-4 rounded-md border-2 transition-all ${
                          formData.loanType === opt.value
                            ? "border-[#0171E2] bg-[#0171E2]/5"
                            : "border-gray-200 hover:border-gray-300"
                        }`}
                      >
                        <span className="font-medium block">{opt.label}</span>
                        <span className="text-sm text-gray-500">{opt.desc}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {step === 2 && (
                <div className="space-y-6">
                  <h2 className="font-heading text-2xl md:text-3xl text-center">
                    What state is the property in?
                  </h2>
                  <Select
                    value={formData.propertyState}
                    onValueChange={(v) => updateField("propertyState", v as string)}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Search for a state..." />
                    </SelectTrigger>
                    <SelectContent>
                      {LENDING_STATES.map((s) => (
                        <SelectItem key={s} value={s}>
                          {STATE_NAMES[s]} ({s})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-gray-400 text-center">
                    We currently lend in 42 states. If your state isn&apos;t listed, call us at
                    (888) 599-8738.
                  </p>
                </div>
              )}

              {step === 3 && (
                <div className="space-y-6">
                  <h2 className="font-heading text-2xl md:text-3xl text-center">
                    What&apos;s the estimated purchase price or property value?
                  </h2>
                  <Input
                    autoFocus
                    placeholder="$500,000"
                    value={formData.propertyValue}
                    onChange={(e) =>
                      updateField("propertyValue", formatCurrency(e.target.value))
                    }
                    className="text-xl text-center h-14"
                  />
                  <p className="text-xs text-gray-400 text-center">Range: $150K - $10M</p>
                </div>
              )}

              {step === 4 && (
                <div className="space-y-6">
                  <h2 className="font-heading text-2xl md:text-3xl text-center">
                    How much financing do you need?
                  </h2>
                  <Input
                    autoFocus
                    placeholder="$350,000"
                    value={formData.financingNeeded}
                    onChange={(e) =>
                      updateField("financingNeeded", formatCurrency(e.target.value))
                    }
                    className="text-xl text-center h-14"
                  />
                </div>
              )}

              {step === 5 && (
                <div className="space-y-6">
                  <h2 className="font-heading text-2xl md:text-3xl text-center">
                    How many real estate deals have you completed in the last 3 years?
                  </h2>
                  <div className="grid grid-cols-5 gap-3">
                    {EXPERIENCE_OPTIONS.map((opt) => (
                      <button
                        key={opt.value}
                        onClick={() => {
                          updateField("experienceLevel", opt.value);
                          setDirection(1);
                          setStep(6);
                        }}
                        className={`p-4 rounded-md border-2 transition-all text-center ${
                          formData.experienceLevel === opt.value
                            ? "border-[#0171E2] bg-[#0171E2]/5"
                            : "border-gray-200 hover:border-gray-300"
                        }`}
                      >
                        <span className="font-semibold text-lg block">{opt.label}</span>
                        {opt.desc && (
                          <span className="text-xs text-gray-500">{opt.desc}</span>
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {step === 6 && (
                <div className="space-y-6">
                  <h2 className="font-heading text-2xl md:text-3xl text-center">
                    When are you looking to close?
                  </h2>
                  <div className="space-y-3">
                    {TIMELINE_OPTIONS.map((opt) => (
                      <button
                        key={opt.value}
                        onClick={() => {
                          updateField("closingTimeline", opt.value);
                          setTimeout(() => handleSubmit(), 200);
                        }}
                        className={`w-full text-left p-4 rounded-md border-2 transition-all ${
                          formData.closingTimeline === opt.value
                            ? "border-[#0171E2] bg-[#0171E2]/5"
                            : "border-gray-200 hover:border-gray-300"
                        }`}
                      >
                        <span className="font-medium">{opt.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </motion.div>
          </AnimatePresence>

          <div className="flex justify-between items-center mt-8">
            {step > 0 ? (
              <Button variant="ghost" onClick={goBack}>
                <ArrowLeft className="mr-2 h-4 w-4" /> Back
              </Button>
            ) : (
              <div />
            )}
            {step !== 1 && step !== 5 && step !== 6 && (
              <Button onClick={goNext} disabled={!canAdvance() || submitting}>
                {submitting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Submitting...
                  </>
                ) : (
                  <>
                    Continue <ArrowRight className="ml-2 h-4 w-4" />
                  </>
                )}
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
