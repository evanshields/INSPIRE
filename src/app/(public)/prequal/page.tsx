"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  LOAN_TYPES,
  PREAPPROVAL_PROPERTY_TYPES,
  ENTITY_TYPES,
  US_STATES,
  CREDIT_SCORE_RANGES,
  EXPERIENCE_LEVELS,
} from "@/lib/constants";
import {
  ArrowLeft,
  ArrowRight,
  Plus,
  Trash2,
  Check,
  Building2,
  Home,
  Users,
  DollarSign,
  FileText,
  Shield,
  User,
} from "lucide-react";

const STEPS = [
  { id: 0, title: "Contact Info", icon: User },
  { id: 1, title: "Loan Details", icon: FileText },
  { id: 2, title: "Property Info", icon: Home },
  { id: 3, title: "Entity", icon: Building2 },
  { id: 4, title: "Assets", icon: DollarSign },
  { id: 5, title: "Guarantor", icon: Users },
  { id: 6, title: "Review", icon: Shield },
];

const guarantorSchema = z.object({
  firstName: z.string().min(1, "First name is required"),
  lastName: z.string().min(1, "Last name is required"),
  email: z.string().email("Please enter a valid email"),
  phone: z.string().min(10, "Please enter a valid phone number"),
  creditScoreRange: z.enum(CREDIT_SCORE_RANGES),
  experienceLevel: z.enum(EXPERIENCE_LEVELS),
});

type Guarantor = z.infer<typeof guarantorSchema>;

const emptyGuarantor: Guarantor = {
  firstName: "",
  lastName: "",
  email: "",
  phone: "",
  creditScoreRange: "700-739",
  experienceLevel: "1-2 projects",
};

const wizardSchema = z.object({
  firstName: z.string().min(1, "First name is required"),
  lastName: z.string().min(1, "Last name is required"),
  email: z.string().email("Please enter a valid email"),
  phone: z.string().min(10, "Please enter a valid phone number"),
  loanType: z.enum(LOAN_TYPES, { message: "Please select a loan type" }),
  propertyType: z.enum(PREAPPROVAL_PROPERTY_TYPES, { message: "Please select a property type" }),
  address: z.string().min(1, "Address is required"),
  city: z.string().min(1, "City is required"),
  state: z.enum(US_STATES, { message: "Please select a state" }),
  zipCode: z.string().min(5, "ZIP code is required"),
  purchaseDate: z.string().optional(),
  purchasePrice: z.string().min(1, "Purchase price is required"),
  currentValue: z.string().min(1, "Current value is required"),
  requestedLoanAmount: z.string().min(1, "Requested loan amount is required"),
  monthlyRentalIncome: z.string().optional(),
  annualPropertyTaxes: z.string().optional(),
  annualHazardInsurance: z.string().optional(),
  annualFloodInsurance: z.string().optional(),
  monthlyHoaFees: z.string().optional(),
  entityName: z.string().min(1, "Entity name is required"),
  entityType: z.enum(ENTITY_TYPES, { message: "Please select an entity type" }),
  stateOfFormation: z.enum(US_STATES, { message: "Please select a state" }),
  liquidAssets: z.string().min(1, "Liquid assets amount is required"),
  guarantors: z.array(guarantorSchema).min(1, "At least one guarantor is required"),
  additionalComments: z.string().optional(),
  termsAccepted: z.boolean().refine((val) => val === true, "You must accept the terms"),
});

type WizardData = z.infer<typeof wizardSchema>;

const getStoredData = (): Partial<WizardData> & { applicationId?: string } => {
  try {
    const stored = localStorage.getItem("prequalWizardData");
    return stored ? JSON.parse(stored) : {};
  } catch {
    return {};
  }
};

const storeData = (data: Partial<WizardData> & { applicationId?: string }) => {
  try {
    localStorage.setItem("prequalWizardData", JSON.stringify(data));
  } catch {}
};

const clearStoredData = () => {
  try {
    localStorage.removeItem("prequalWizardData");
  } catch {}
};

const QUICK_TO_PREQUAL_LOAN_MAP: Record<string, string> = {
  fix_and_flip: "Fix & Flip",
  bridge: "Bridge Loan",
  ground_up: "Ground-Up Construction",
  dscr_rental: "Rental DSCR",
  not_sure: "Bridge Loan",
};

function formatCurrency(value: string): string {
  const num = value.replace(/[^0-9]/g, "");
  if (!num) return "";
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(parseInt(num));
}

function formatPhone(value: string): string {
  const digits = value.replace(/\D/g, "").slice(0, 10);
  if (digits.length <= 3) return digits;
  if (digits.length <= 6) return `(${digits.slice(0, 3)}) ${digits.slice(3)}`;
  return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`;
}

export default function PrequalWizard() {
  const [currentStep, setCurrentStep] = useState(0);
  const [applicationId, setApplicationId] = useState<string | null>(null);
  const [prefillLoading, setPrefillLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  const storedData = getStoredData();

  useEffect(() => {
    if (storedData.applicationId) {
      setApplicationId(storedData.applicationId);
    }
  }, []);

  const form = useForm<WizardData>({
    resolver: zodResolver(wizardSchema),
    defaultValues: {
      firstName: storedData.firstName || "",
      lastName: storedData.lastName || "",
      email: storedData.email || "",
      phone: storedData.phone || "",
      loanType: storedData.loanType || undefined,
      propertyType: storedData.propertyType || undefined,
      address: storedData.address || "",
      city: storedData.city || "",
      state: storedData.state || undefined,
      zipCode: storedData.zipCode || "",
      purchaseDate: storedData.purchaseDate || "",
      purchasePrice: storedData.purchasePrice || "",
      currentValue: storedData.currentValue || "",
      requestedLoanAmount: storedData.requestedLoanAmount || "",
      monthlyRentalIncome: storedData.monthlyRentalIncome || "",
      annualPropertyTaxes: storedData.annualPropertyTaxes || "",
      annualHazardInsurance: storedData.annualHazardInsurance || "",
      annualFloodInsurance: storedData.annualFloodInsurance || "",
      monthlyHoaFees: storedData.monthlyHoaFees || "",
      entityName: storedData.entityName || "",
      entityType: storedData.entityType || undefined,
      stateOfFormation: storedData.stateOfFormation || undefined,
      liquidAssets: storedData.liquidAssets || "",
      guarantors: storedData.guarantors || [{ ...emptyGuarantor }],
      additionalComments: storedData.additionalComments || "",
      termsAccepted: storedData.termsAccepted || false,
    },
    mode: "onChange",
  });

  const {
    fields: guarantorFields,
    append: addGuarantor,
    remove: removeGuarantor,
  } = useFieldArray({ control: form.control, name: "guarantors" });

  const watchLoanType = form.watch("loanType");
  const isRentalDSCR = watchLoanType === "Rental DSCR";

  // Prefill from quick app
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const prefillId = params.get("prefill");
    if (!prefillId) return;

    setPrefillLoading(true);
    fetch(`/api/quick-apply/${prefillId}`)
      .then((res) => res.json())
      .then((data) => {
        if (!data.success || !data.application) return;
        const qa = data.application;
        const nameParts = (qa.fullName || "").split(" ");

        const prefilled: Partial<WizardData> = {
          firstName: nameParts[0] || "",
          lastName: nameParts.slice(1).join(" ") || "",
          email: qa.email || "",
          phone: qa.phone || "",
          loanType: QUICK_TO_PREQUAL_LOAN_MAP[qa.loanType] as any,
          state: qa.propertyState as any,
          purchasePrice: qa.propertyValue || "",
          currentValue: qa.propertyValue || "",
          requestedLoanAmount: qa.financingNeeded || "",
        };
        if (qa.propertyAddress) prefilled.address = qa.propertyAddress;
        if (qa.entityName) prefilled.entityName = qa.entityName;
        if (qa.monthlyRent) prefilled.monthlyRentalIncome = qa.monthlyRent;

        // Map quick app experience to prequal format ("3-5" → "3-5 projects")
        const expMap: Record<string, string> = {
          "0": "0 projects",
          "1-2": "1-2 projects",
          "3-5": "3-5 projects",
          "6-10": "6-10 projects",
          "10+": "10+ projects",
        };

        // Map quick app credit score ranges to prequal format
        const creditMap: Record<string, string> = {
          "Below 620": "Below 620",
          "620-659": "620-659",
          "660-699": "660-699",
          "700-719": "700-739",
          "720-739": "700-739",
          "740-759": "740-779",
          "760-779": "740-779",
          "780+": "780+",
          "800+": "780+",
        };

        // Prefill guarantor fields from quick app
        const guarantor: any = {
          firstName: nameParts[0] || "",
          lastName: nameParts.slice(1).join(" ") || "",
          email: qa.email || "",
          phone: qa.phone || "",
          creditScoreRange: creditMap[qa.creditScoreRange] || "700-739",
          experienceLevel: expMap[qa.experienceLevel] || "1-2 projects",
        };
        prefilled.guarantors = [guarantor];

        Object.entries(prefilled).forEach(([key, value]) => {
          if (value) form.setValue(key as any, value);
        });
        storeData({ ...form.getValues() } as any);
      })
      .catch(() => {})
      .finally(() => setPrefillLoading(false));
  }, []);

  // Auto-save on form changes
  useEffect(() => {
    const subscription = form.watch((values) => {
      storeData({
        ...(values as Partial<WizardData>),
        applicationId: applicationId || undefined,
      });
    });
    return () => subscription.unsubscribe();
  }, [form, applicationId]);

  const validateStep = async (step: number): Promise<boolean> => {
    let fieldsToValidate: (keyof WizardData)[] = [];
    switch (step) {
      case 0: fieldsToValidate = ["firstName", "lastName", "email", "phone"]; break;
      case 1: fieldsToValidate = ["loanType", "propertyType"]; break;
      case 2:
        fieldsToValidate = ["address", "city", "state", "zipCode", "purchasePrice", "currentValue", "requestedLoanAmount"];
        if (isRentalDSCR) fieldsToValidate.push("monthlyRentalIncome", "annualPropertyTaxes", "annualHazardInsurance");
        break;
      case 3: fieldsToValidate = ["entityName", "entityType", "stateOfFormation"]; break;
      case 4: fieldsToValidate = ["liquidAssets"]; break;
      case 5: fieldsToValidate = ["guarantors"]; break;
      case 6: fieldsToValidate = ["termsAccepted"]; break;
    }
    return form.trigger(fieldsToValidate);
  };

  const saveStepData = async (step: number) => {
    if (!applicationId) return;
    const data = form.getValues();
    let updates: any = { currentStep: step + 1 };

    switch (step) {
      case 1:
        updates.loanDetails = { loanType: data.loanType, propertyType: data.propertyType };
        break;
      case 2:
        updates.propertyInfo = {
          address: data.address, city: data.city, state: data.state,
          zipCode: data.zipCode, purchaseDate: data.purchaseDate,
          purchasePrice: data.purchasePrice, currentValue: data.currentValue,
          requestedLoanAmount: data.requestedLoanAmount,
          monthlyRentalIncome: data.monthlyRentalIncome,
          annualPropertyTaxes: data.annualPropertyTaxes,
          annualHazardInsurance: data.annualHazardInsurance,
          annualFloodInsurance: data.annualFloodInsurance,
          monthlyHoaFees: data.monthlyHoaFees,
        };
        break;
      case 3:
        updates.entityInfo = { entityName: data.entityName, entityType: data.entityType, stateOfFormation: data.stateOfFormation };
        break;
      case 4:
        updates.assets = { liquidAssets: data.liquidAssets };
        break;
      case 5:
        updates.guarantors = data.guarantors;
        updates.additionalComments = data.additionalComments;
        break;
    }

    try {
      await fetch(`/api/preapproval/${applicationId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updates),
      });
    } catch (err) {
      console.error("Failed to save step:", err);
    }
  };

  const handleNext = async () => {
    const isValid = await validateStep(currentStep);
    if (!isValid) return;

    if (currentStep === 0) {
      setSaving(true);
      setError(null);
      try {
        const data = form.getValues();
        let utm: Record<string, string> = {};
        try { utm = JSON.parse(localStorage.getItem("utmParams") || "{}"); } catch {}
        const params = new URLSearchParams(window.location.search);
        const prefillId = params.get("prefill") || undefined;

        const res = await fetch("/api/preapproval/start", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            firstName: data.firstName,
            lastName: data.lastName,
            email: data.email,
            phone: data.phone,
            quickAppId: prefillId,
            utmSource: utm.utm_source,
            utmMedium: utm.utm_medium,
            utmCampaign: utm.utm_campaign,
          }),
        });
        const result = await res.json();
        if (!res.ok) throw new Error(result.message || "Failed to start application");
        setApplicationId(result.id);
        storeData({ ...form.getValues(), applicationId: result.id });
        setCurrentStep(1);
        window.scrollTo({ top: 0, behavior: "smooth" });
      } catch (err: any) {
        setError(err.message || "Failed to start application. Please try again.");
      } finally {
        setSaving(false);
      }
    } else if (currentStep < 6) {
      await saveStepData(currentStep);
      setCurrentStep(currentStep + 1);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handlePrevious = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handleSubmit = async (data: WizardData) => {
    if (!applicationId) return;
    setSubmitting(true);
    setError(null);
    try {
      const payload = {
        loanDetails: { loanType: data.loanType, propertyType: data.propertyType },
        propertyInfo: {
          address: data.address, city: data.city, state: data.state, zipCode: data.zipCode,
          purchaseDate: data.purchaseDate, purchasePrice: data.purchasePrice,
          currentValue: data.currentValue, requestedLoanAmount: data.requestedLoanAmount,
          monthlyRentalIncome: data.monthlyRentalIncome, annualPropertyTaxes: data.annualPropertyTaxes,
          annualHazardInsurance: data.annualHazardInsurance, annualFloodInsurance: data.annualFloodInsurance,
          monthlyHoaFees: data.monthlyHoaFees,
        },
        entityInfo: { entityName: data.entityName, entityType: data.entityType, stateOfFormation: data.stateOfFormation },
        assets: { liquidAssets: data.liquidAssets },
        guarantors: data.guarantors,
        additionalComments: data.additionalComments,
      };

      const res = await fetch(`/api/preapproval/${applicationId}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.message || "Submission failed");

      clearStoredData();
      const searchParams = new URLSearchParams();
      if (result.decision) searchParams.set("decision", result.decision);
      if (result.score) searchParams.set("score", result.score.toString());
      if (result.id) searchParams.set("id", result.id);
      router.push(`/prequal/thank-you?${searchParams.toString()}`);
    } catch (err: any) {
      setError(err.message || "Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-white text-gray-900">
      <header className="sticky top-0 z-50 border-b border-gray-200 bg-white/95 backdrop-blur">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-7xl h-16 flex items-center justify-between gap-4">
          <a href="/" className="flex items-center">
            <Image src="/assets/usdv-logo-main.png" alt="USDV Capital" width={160} height={40} className="h-8 md:h-10 w-auto" />
          </a>
          <nav className="hidden md:flex items-center gap-6">
            <Link href="/" className="text-sm font-medium hover:text-[#0171E2] transition-colors">Home</Link>
            <Link href="/schedule-call" className="text-sm font-medium hover:text-[#0171E2] transition-colors">Consultation</Link>
          </nav>
        </div>
      </header>

      <main className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-4xl py-8 md:py-12">
        <div className="text-center mb-8">
          <h1 className="font-heading font-normal text-3xl md:text-4xl mb-2">Get Pre-Qualified</h1>
          <p className="text-gray-500 mb-3">Complete this form to receive your term sheet in as little as 48 hours</p>
        </div>

        {/* Step indicators */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            {STEPS.map((step, index) => {
              const Icon = step.icon;
              const isCompleted = currentStep > step.id;
              const isCurrent = currentStep === step.id;
              return (
                <div key={step.id} className="flex items-center flex-1">
                  <div className="flex flex-col items-center">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center border-2 transition-colors ${
                      isCompleted ? "bg-[#0171E2] border-[#0171E2] text-white"
                        : isCurrent ? "border-[#0171E2] text-[#0171E2] bg-white"
                        : "border-gray-300 text-gray-400"
                    }`}>
                      {isCompleted ? <Check className="w-5 h-5" /> : <Icon className="w-5 h-5" />}
                    </div>
                    <span className={`text-xs mt-1.5 hidden md:block ${isCompleted ? "text-[#0171E2]" : isCurrent ? "text-[#0171E2] font-medium" : "text-gray-400"}`}>
                      {step.title}
                    </span>
                  </div>
                  {index < STEPS.length - 1 && (
                    <div className={`flex-1 h-0.5 mx-2 ${isCompleted ? "bg-[#0171E2]" : "bg-gray-300"}`} />
                  )}
                </div>
              );
            })}
          </div>
          <div className="text-center md:hidden">
            <span className="text-sm font-medium">Step {currentStep + 1}: {STEPS[currentStep].title}</span>
          </div>
        </div>

        {error && (
          <div className="mb-6 bg-red-50 border border-red-200 text-red-700 rounded-md p-3 text-sm text-center">
            {error}
          </div>
        )}

        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)}>
            <Card className="mb-6">
              <CardHeader>
                <CardTitle className="font-heading font-normal text-xl flex items-center gap-2">
                  {(() => { const Icon = STEPS[currentStep].icon; return <Icon className="w-5 h-5 text-[#0171E2]" />; })()}
                  {STEPS[currentStep].title}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Step 0: Contact Info */}
                {currentStep === 0 && (
                  <>
                    <p className="text-gray-500 text-sm mb-4">
                      Let&apos;s start with your contact information so we can save your progress and reach out with your pre-approval.
                    </p>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <FormField control={form.control} name="firstName" render={({ field }) => (
                        <FormItem><FormLabel>First Name</FormLabel><FormControl><Input placeholder="John" {...field} /></FormControl><FormMessage /></FormItem>
                      )} />
                      <FormField control={form.control} name="lastName" render={({ field }) => (
                        <FormItem><FormLabel>Last Name</FormLabel><FormControl><Input placeholder="Smith" {...field} /></FormControl><FormMessage /></FormItem>
                      )} />
                    </div>
                    <FormField control={form.control} name="email" render={({ field }) => (
                      <FormItem><FormLabel>Email Address</FormLabel><FormControl><Input type="email" placeholder="john@example.com" {...field} /></FormControl><FormMessage /></FormItem>
                    )} />
                    <FormField control={form.control} name="phone" render={({ field }) => (
                      <FormItem><FormLabel>Phone Number</FormLabel><FormControl><Input placeholder="(555) 123-4567" {...field} onChange={(e) => field.onChange(formatPhone(e.target.value))} /></FormControl><FormMessage /></FormItem>
                    )} />
                  </>
                )}

                {/* Step 1: Loan Details */}
                {currentStep === 1 && (
                  <>
                    <FormField control={form.control} name="loanType" render={({ field }) => (
                      <FormItem>
                        <FormLabel>Loan Type</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl><SelectTrigger className="w-full"><SelectValue placeholder="Select loan type" /></SelectTrigger></FormControl>
                          <SelectContent>{LOAN_TYPES.map((type) => <SelectItem key={type} value={type}>{type}</SelectItem>)}</SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={form.control} name="propertyType" render={({ field }) => (
                      <FormItem>
                        <FormLabel>Property Type</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl><SelectTrigger className="w-full"><SelectValue placeholder="Select property type" /></SelectTrigger></FormControl>
                          <SelectContent>{PREAPPROVAL_PROPERTY_TYPES.map((type) => <SelectItem key={type} value={type}>{type}</SelectItem>)}</SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )} />
                  </>
                )}

                {/* Step 2: Property Info */}
                {currentStep === 2 && (
                  <>
                    <FormField control={form.control} name="address" render={({ field }) => (
                      <FormItem><FormLabel>Property Address</FormLabel><FormControl><Input placeholder="123 Main Street" {...field} /></FormControl><FormMessage /></FormItem>
                    )} />
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      <FormField control={form.control} name="city" render={({ field }) => (
                        <FormItem className="col-span-2"><FormLabel>City</FormLabel><FormControl><Input placeholder="City" {...field} /></FormControl><FormMessage /></FormItem>
                      )} />
                      <FormField control={form.control} name="state" render={({ field }) => (
                        <FormItem>
                          <FormLabel>State</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl><SelectTrigger className="w-full"><SelectValue placeholder="State" /></SelectTrigger></FormControl>
                            <SelectContent>{US_STATES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )} />
                      <FormField control={form.control} name="zipCode" render={({ field }) => (
                        <FormItem><FormLabel>ZIP Code</FormLabel><FormControl><Input placeholder="12345" {...field} /></FormControl><FormMessage /></FormItem>
                      )} />
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <FormField control={form.control} name="purchasePrice" render={({ field }) => (
                        <FormItem><FormLabel>Purchase Price</FormLabel><FormControl><Input placeholder="$500,000" {...field} onChange={(e) => field.onChange(formatCurrency(e.target.value))} /></FormControl><FormMessage /></FormItem>
                      )} />
                      <FormField control={form.control} name="currentValue" render={({ field }) => (
                        <FormItem><FormLabel>Current/After Repair Value</FormLabel><FormControl><Input placeholder="$750,000" {...field} onChange={(e) => field.onChange(formatCurrency(e.target.value))} /></FormControl><FormMessage /></FormItem>
                      )} />
                    </div>
                    <FormField control={form.control} name="requestedLoanAmount" render={({ field }) => (
                      <FormItem>
                        <FormLabel>Requested Loan Amount</FormLabel>
                        <FormControl><Input placeholder="$500,000" {...field} onChange={(e) => field.onChange(formatCurrency(e.target.value))} /></FormControl>
                        <p className="text-xs text-gray-400">The total loan amount you are requesting</p>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={form.control} name="purchaseDate" render={({ field }) => (
                      <FormItem><FormLabel>Purchase Date (if already purchased)</FormLabel><FormControl><Input type="date" {...field} /></FormControl><FormMessage /></FormItem>
                    )} />

                    {isRentalDSCR && (
                      <div className="space-y-4 p-4 bg-gray-50 rounded-lg">
                        <h4 className="font-medium text-sm">DSCR/Rental Information</h4>
                        <FormField control={form.control} name="monthlyRentalIncome" render={({ field }) => (
                          <FormItem><FormLabel>Monthly Rental Income</FormLabel><FormControl><Input placeholder="$3,000" {...field} onChange={(e) => field.onChange(formatCurrency(e.target.value))} /></FormControl><FormMessage /></FormItem>
                        )} />
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <FormField control={form.control} name="annualPropertyTaxes" render={({ field }) => (
                            <FormItem><FormLabel>Annual Property Taxes</FormLabel><FormControl><Input placeholder="$6,000" {...field} onChange={(e) => field.onChange(formatCurrency(e.target.value))} /></FormControl><FormMessage /></FormItem>
                          )} />
                          <FormField control={form.control} name="annualHazardInsurance" render={({ field }) => (
                            <FormItem><FormLabel>Annual Hazard Insurance</FormLabel><FormControl><Input placeholder="$2,400" {...field} onChange={(e) => field.onChange(formatCurrency(e.target.value))} /></FormControl><FormMessage /></FormItem>
                          )} />
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <FormField control={form.control} name="annualFloodInsurance" render={({ field }) => (
                            <FormItem><FormLabel>Annual Flood Insurance (if applicable)</FormLabel><FormControl><Input placeholder="$0" {...field} onChange={(e) => field.onChange(formatCurrency(e.target.value))} /></FormControl><FormMessage /></FormItem>
                          )} />
                          <FormField control={form.control} name="monthlyHoaFees" render={({ field }) => (
                            <FormItem><FormLabel>Monthly HOA Fees (if applicable)</FormLabel><FormControl><Input placeholder="$0" {...field} onChange={(e) => field.onChange(formatCurrency(e.target.value))} /></FormControl><FormMessage /></FormItem>
                          )} />
                        </div>
                      </div>
                    )}
                  </>
                )}

                {/* Step 3: Entity */}
                {currentStep === 3 && (
                  <>
                    <FormField control={form.control} name="entityName" render={({ field }) => (
                      <FormItem><FormLabel>Entity Name</FormLabel><FormControl><Input placeholder="ABC Holdings LLC" {...field} /></FormControl><FormMessage /></FormItem>
                    )} />
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <FormField control={form.control} name="entityType" render={({ field }) => (
                        <FormItem>
                          <FormLabel>Entity Type</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl><SelectTrigger className="w-full"><SelectValue placeholder="Select entity type" /></SelectTrigger></FormControl>
                            <SelectContent>{ENTITY_TYPES.map((type) => <SelectItem key={type} value={type}>{type}</SelectItem>)}</SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )} />
                      <FormField control={form.control} name="stateOfFormation" render={({ field }) => (
                        <FormItem>
                          <FormLabel>State of Formation</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl><SelectTrigger className="w-full"><SelectValue placeholder="Select state" /></SelectTrigger></FormControl>
                            <SelectContent>{US_STATES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )} />
                    </div>
                  </>
                )}

                {/* Step 4: Assets */}
                {currentStep === 4 && (
                  <FormField control={form.control} name="liquidAssets" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Total Liquid Assets</FormLabel>
                      <FormControl><Input placeholder="$250,000" {...field} onChange={(e) => field.onChange(formatCurrency(e.target.value))} /></FormControl>
                      <p className="text-sm text-gray-400 mt-1">Include cash, savings, stocks, bonds, and other easily accessible funds</p>
                      <FormMessage />
                    </FormItem>
                  )} />
                )}

                {/* Step 5: Guarantor */}
                {currentStep === 5 && (
                  <>
                    <div className="space-y-6">
                      {guarantorFields.map((field, index) => (
                        <div key={field.id} className="p-4 border rounded-lg space-y-4">
                          <div className="flex justify-between items-center">
                            <h4 className="font-medium">Guarantor {index + 1}</h4>
                            <div className="flex items-center gap-2">
                              {index === 0 && (
                                <Button type="button" variant="outline" size="sm" onClick={() => {
                                  const ci = form.getValues();
                                  form.setValue("guarantors.0.firstName", ci.firstName);
                                  form.setValue("guarantors.0.lastName", ci.lastName);
                                  form.setValue("guarantors.0.email", ci.email);
                                  form.setValue("guarantors.0.phone", ci.phone);
                                }}>
                                  <User className="w-4 h-4 mr-1" /> Copy from Contact Info
                                </Button>
                              )}
                              {index > 0 && (
                                <Button type="button" variant="ghost" size="sm" onClick={() => removeGuarantor(index)}>
                                  <Trash2 className="w-4 h-4" />
                                </Button>
                              )}
                            </div>
                          </div>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <FormField control={form.control} name={`guarantors.${index}.firstName`} render={({ field }) => (
                              <FormItem><FormLabel>First Name</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                            )} />
                            <FormField control={form.control} name={`guarantors.${index}.lastName`} render={({ field }) => (
                              <FormItem><FormLabel>Last Name</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                            )} />
                          </div>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <FormField control={form.control} name={`guarantors.${index}.email`} render={({ field }) => (
                              <FormItem><FormLabel>Email</FormLabel><FormControl><Input type="email" {...field} /></FormControl><FormMessage /></FormItem>
                            )} />
                            <FormField control={form.control} name={`guarantors.${index}.phone`} render={({ field }) => (
                              <FormItem><FormLabel>Phone</FormLabel><FormControl><Input {...field} onChange={(e) => field.onChange(formatPhone(e.target.value))} /></FormControl><FormMessage /></FormItem>
                            )} />
                          </div>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <FormField control={form.control} name={`guarantors.${index}.creditScoreRange`} render={({ field }) => (
                              <FormItem>
                                <FormLabel>Credit Score Range</FormLabel>
                                <Select onValueChange={field.onChange} defaultValue={field.value}>
                                  <FormControl><SelectTrigger className="w-full"><SelectValue placeholder="Select range" /></SelectTrigger></FormControl>
                                  <SelectContent>{CREDIT_SCORE_RANGES.map((r) => <SelectItem key={r} value={r}>{r}</SelectItem>)}</SelectContent>
                                </Select>
                                <FormMessage />
                              </FormItem>
                            )} />
                            <FormField control={form.control} name={`guarantors.${index}.experienceLevel`} render={({ field }) => (
                              <FormItem>
                                <FormLabel>Real Estate Experience</FormLabel>
                                <Select onValueChange={field.onChange} defaultValue={field.value}>
                                  <FormControl><SelectTrigger className="w-full"><SelectValue placeholder="Select experience" /></SelectTrigger></FormControl>
                                  <SelectContent>{EXPERIENCE_LEVELS.map((l) => <SelectItem key={l} value={l}>{l}</SelectItem>)}</SelectContent>
                                </Select>
                                <FormMessage />
                              </FormItem>
                            )} />
                          </div>
                        </div>
                      ))}
                      <Button type="button" variant="outline" onClick={() => addGuarantor({ ...emptyGuarantor })} className="w-full">
                        <Plus className="w-4 h-4 mr-2" /> Add Another Guarantor
                      </Button>
                    </div>
                    <FormField control={form.control} name="additionalComments" render={({ field }) => (
                      <FormItem>
                        <FormLabel>Additional Comments (Optional)</FormLabel>
                        <FormControl><Textarea placeholder="Any additional information about your loan request..." className="resize-none" {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                  </>
                )}

                {/* Step 6: Review */}
                {currentStep === 6 && (
                  <div className="space-y-4">
                    <h3 className="font-medium">Application Summary</h3>
                    <div className="bg-gray-50 p-4 rounded-lg">
                      <h4 className="font-medium text-sm mb-2">Contact Information</h4>
                      <dl className="space-y-1 text-sm">
                        <div className="flex justify-between"><dt className="text-gray-500">Name:</dt><dd className="font-medium">{form.getValues("firstName")} {form.getValues("lastName")}</dd></div>
                        <div className="flex justify-between"><dt className="text-gray-500">Email:</dt><dd className="font-medium">{form.getValues("email")}</dd></div>
                        <div className="flex justify-between"><dt className="text-gray-500">Phone:</dt><dd className="font-medium">{form.getValues("phone")}</dd></div>
                      </dl>
                    </div>
                    <div className="bg-gray-50 p-4 rounded-lg">
                      <h4 className="font-medium text-sm mb-2">Loan Details</h4>
                      <dl className="space-y-1 text-sm">
                        <div className="flex justify-between"><dt className="text-gray-500">Loan Type:</dt><dd className="font-medium">{form.getValues("loanType")}</dd></div>
                        <div className="flex justify-between"><dt className="text-gray-500">Property Type:</dt><dd className="font-medium">{form.getValues("propertyType")}</dd></div>
                        <div className="flex justify-between"><dt className="text-gray-500">Property Address:</dt><dd className="font-medium text-right">{form.getValues("address")}, {form.getValues("city")}, {form.getValues("state")} {form.getValues("zipCode")}</dd></div>
                        <div className="flex justify-between"><dt className="text-gray-500">Purchase Price:</dt><dd className="font-medium">{form.getValues("purchasePrice")}</dd></div>
                        <div className="flex justify-between"><dt className="text-gray-500">Current Value:</dt><dd className="font-medium">{form.getValues("currentValue")}</dd></div>
                        <div className="flex justify-between"><dt className="text-gray-500">Requested Loan:</dt><dd className="font-medium">{form.getValues("requestedLoanAmount")}</dd></div>
                        <div className="flex justify-between"><dt className="text-gray-500">Entity:</dt><dd className="font-medium">{form.getValues("entityName")} ({form.getValues("entityType")})</dd></div>
                        <div className="flex justify-between"><dt className="text-gray-500">Liquid Assets:</dt><dd className="font-medium">{form.getValues("liquidAssets")}</dd></div>
                        <div className="flex justify-between"><dt className="text-gray-500">Guarantors:</dt><dd className="font-medium">{form.getValues("guarantors").length} guarantor(s)</dd></div>
                      </dl>
                    </div>
                    <FormField control={form.control} name="termsAccepted" render={({ field }) => (
                      <FormItem className="flex flex-row items-start space-x-3 space-y-0">
                        <FormControl>
                          <Checkbox checked={field.value} onCheckedChange={field.onChange} />
                        </FormControl>
                        <div className="space-y-1 leading-none">
                          <FormLabel className="text-sm font-normal">I agree to the Terms of Service and Privacy Policy</FormLabel>
                          <FormMessage />
                        </div>
                      </FormItem>
                    )} />
                  </div>
                )}
              </CardContent>
            </Card>

            <div className="flex justify-between mt-6 gap-4">
              <Button type="button" variant="outline" onClick={handlePrevious} disabled={currentStep === 0}>
                <ArrowLeft className="w-4 h-4 mr-2" /> Previous
              </Button>
              {currentStep < 6 ? (
                <Button type="button" onClick={handleNext} disabled={saving} className="bg-[#0171E2] hover:bg-[#0160c0]">
                  {saving ? "Saving..." : "Next"} <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              ) : (
                <Button type="submit" disabled={submitting} className="bg-[#0171E2] hover:bg-[#0160c0]">
                  {submitting ? "Submitting..." : "Submit"}
                </Button>
              )}
            </div>
          </form>
        </Form>
      </main>
    </div>
  );
}
