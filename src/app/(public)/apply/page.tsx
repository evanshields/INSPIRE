"use client";

import { useState, useEffect, useCallback } from "react";
import Image from "next/image";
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
    propertyAddress2: "",
    propertyCity: "",
    propertyZip: "",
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

  const handleSubmit = useCallback(async (overrideData?: typeof formData) => {
    if (submitting) return;
    setSubmitting(true);
    setError(null);
    try {
      let utm: Record<string, string> = {};
      try {
        utm = JSON.parse(localStorage.getItem("quickAppUtm") || "{}");
      } catch {}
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
      if (optionalData.propertyAddress2) payload.propertyAddress2 = optionalData.propertyAddress2;
      if (optionalData.propertyCity) payload.propertyCity = optionalData.propertyCity;
      if (optionalData.propertyZip) payload.propertyZip = optionalData.propertyZip;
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
        <header className="border-b bg-black">
          <div className="container mx-auto px-4 py-4 flex items-center justify-center">
            <a href="/">
              <Image
                src="/assets/usdv-logo-white.png"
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
              <div className="mx-auto w-12 h-12 bg-green-100 rounded-full flex items-center justify-center mb-4">
                <Check className="w-6 h-6 text-green-600" />
              </div>
              <h1 className="font-heading font-normal text-3xl md:text-4xl mb-3">
                Thanks, {formData.fullName.split(" ")[0]}!
              </h1>
              <p className="text-gray-500 text-lg">
                We&apos;re reviewing your deal now. You&apos;ll hear from us within 24 hours.
              </p>
            </div>

            <div className="bg-gray-50 border border-gray-200 rounded-lg p-6 mb-8">
              <h3 className="font-semibold mb-4 text-lg text-gray-900">Application Summary</h3>
              <div className="space-y-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-500">Name</span>
                  <span className="text-gray-900 font-medium">{formData.fullName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Email</span>
                  <span className="text-gray-900 font-medium">{formData.email}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Phone</span>
                  <span className="text-gray-900 font-medium">{formData.phone}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Loan Type</span>
                  <span className="text-gray-900 font-medium">{loanTypeLabel}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">State</span>
                  <span className="text-gray-900 font-medium">
                    {STATE_NAMES[formData.propertyState] || formData.propertyState}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Property Value</span>
                  <span className="text-gray-900 font-medium">{formData.propertyValue}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Financing Needed</span>
                  <span className="text-gray-900 font-medium">{formData.financingNeeded}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Experience</span>
                  <span className="text-gray-900 font-medium">{formData.experienceLevel} deals</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Timeline</span>
                  <span className="text-gray-900 font-medium">
                    {TIMELINE_OPTIONS.find((t) => t.value === formData.closingTimeline)?.label}
                  </span>
                </div>
              </div>
              {optionalSaved && (
                <div className="mt-4 pt-4 border-t border-gray-200 space-y-3 text-sm">
                  <p className="text-xs text-gray-400 uppercase tracking-wider font-medium">Additional Details</p>
                  {optionalData.entityName && (
                    <div className="flex justify-between">
                      <span className="text-gray-500">Entity</span>
                      <span className="text-gray-900 font-medium">{optionalData.entityName}</span>
                    </div>
                  )}
                  {optionalData.propertyAddress && (
                    <div className="flex justify-between">
                      <span className="text-gray-500">Property Address</span>
                      <span className="text-gray-900 font-medium text-right">
                        {optionalData.propertyAddress}
                        {optionalData.propertyAddress2 && `, ${optionalData.propertyAddress2}`}
                        {optionalData.propertyCity && <br />}
                        {[optionalData.propertyCity, formData.propertyState, optionalData.propertyZip].filter(Boolean).join(", ")}
                      </span>
                    </div>
                  )}
                  {optionalData.rehabBudget && optionalData.rehabBudget !== "$0" && (
                    <div className="flex justify-between">
                      <span className="text-gray-500">Rehab/Construction Budget</span>
                      <span className="text-gray-900 font-medium">{optionalData.rehabBudget}</span>
                    </div>
                  )}
                  {optionalData.monthlyRent && optionalData.monthlyRent !== "$0" && (
                    <div className="flex justify-between">
                      <span className="text-gray-500">Monthly Rental Income</span>
                      <span className="text-gray-900 font-medium">{optionalData.monthlyRent}</span>
                    </div>
                  )}
                  {optionalData.creditScoreRange && (
                    <div className="flex justify-between">
                      <span className="text-gray-500">Credit Score Range</span>
                      <span className="text-gray-900 font-medium">{optionalData.creditScoreRange}</span>
                    </div>
                  )}
                </div>
              )}
            </div>

            {!optionalSaved && (
              <div className="bg-gray-50 border border-gray-200 rounded-lg p-6">
                <h3 className="font-semibold mb-1 text-lg text-gray-900">
                  Speed up your approval
                </h3>
                <p className="text-gray-500 text-sm mb-5">A few more details help us prepare your term sheet faster. Takes about 60 seconds.</p>
                <div className="space-y-4">
                  <div>
                    <label className="text-sm font-medium mb-1.5 block text-gray-700">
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
                    <label className="text-sm font-medium mb-1.5 block text-gray-700">
                      Property Address
                    </label>
                    <Input
                      placeholder="123 Main St"
                      value={optionalData.propertyAddress}
                      onChange={(e) =>
                        setOptionalData((p) => ({ ...p, propertyAddress: e.target.value }))
                      }
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium mb-1.5 block text-gray-700">
                      Address Line 2 <span className="text-gray-400 font-normal">(optional)</span>
                    </label>
                    <Input
                      placeholder="Suite, Unit, Floor"
                      value={optionalData.propertyAddress2}
                      onChange={(e) =>
                        setOptionalData((p) => ({ ...p, propertyAddress2: e.target.value }))
                      }
                    />
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    <div className="col-span-1">
                      <label className="text-sm font-medium mb-1.5 block text-gray-700">City</label>
                      <Input
                        placeholder="Miami"
                        value={optionalData.propertyCity}
                        onChange={(e) =>
                          setOptionalData((p) => ({ ...p, propertyCity: e.target.value }))
                        }
                      />
                    </div>
                    <div className="col-span-1">
                      <label className="text-sm font-medium mb-1.5 block text-gray-700">State</label>
                      <Input
                        value={formData.propertyState}
                        disabled
                        className="bg-gray-100"
                      />
                    </div>
                    <div className="col-span-1">
                      <label className="text-sm font-medium mb-1.5 block text-gray-700">Zip Code</label>
                      <Input
                        placeholder="33101"
                        value={optionalData.propertyZip}
                        onChange={(e) =>
                          setOptionalData((p) => ({ ...p, propertyZip: e.target.value.replace(/\D/g, "").slice(0, 5) }))
                        }
                      />
                    </div>
                  </div>
                  {showRehabBudget && (
                    <div>
                      <label className="text-sm font-medium mb-1.5 block text-gray-700">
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
                      <label className="text-sm font-medium mb-1.5 block text-gray-700">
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
                    <label className="text-sm font-medium mb-1.5 block text-gray-700">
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
                    className="w-full bg-[#0171E2] hover:bg-[#0160c0]"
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
      <header className="border-b bg-black">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <a href="/">
            <Image
              src="/assets/usdv-logo-white.png"
              alt="USDV Capital"
              width={160}
              height={40}
              className="h-10 w-auto"
            />
          </a>
          <span className="text-xs text-white/60 hidden sm:inline">
            Pre-Approval in 3 Minutes
          </span>
        </div>
      </header>

      <div className="w-full bg-muted">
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
                  <h2 className="font-heading font-normal text-2xl md:text-3xl text-center">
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
                  <h2 className="font-heading font-normal text-2xl md:text-3xl text-center">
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
                        className={`w-full text-left p-4 rounded-md border-2 transition-colors ${
                          formData.loanType === opt.value
                            ? "border-[#0171E2] bg-blue-50"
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
                  <h2 className="font-heading font-normal text-2xl md:text-3xl text-center">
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
                  <h2 className="font-heading font-normal text-2xl md:text-3xl text-center">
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
                  <h2 className="font-heading font-normal text-2xl md:text-3xl text-center">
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
                  <h2 className="font-heading font-normal text-2xl md:text-3xl text-center">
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
                        className={`p-4 rounded-md border-2 transition-colors text-center ${
                          formData.experienceLevel === opt.value
                            ? "border-[#0171E2] bg-blue-50"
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
                  <h2 className="font-heading font-normal text-2xl md:text-3xl text-center">
                    When are you looking to close?
                  </h2>
                  <div className="space-y-3">
                    {TIMELINE_OPTIONS.map((opt) => (
                      <button
                        key={opt.value}
                        onClick={() => {
                          const newData = { ...formData, closingTimeline: opt.value };
                          updateField("closingTimeline", opt.value);
                          handleSubmit(newData);
                        }}
                        className={`w-full text-left p-4 rounded-md border-2 transition-colors ${
                          formData.closingTimeline === opt.value
                            ? "border-[#0171E2] bg-blue-50"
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
              <Button variant="outline" onClick={goBack}>
                <ArrowLeft className="mr-2 h-4 w-4" /> Back
              </Button>
            ) : (
              <div />
            )}
            {step !== 1 && step !== 5 && step !== 6 && (
              <Button onClick={goNext} disabled={!canAdvance() || submitting} className="bg-[#0171E2] hover:bg-[#0160c0]">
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
