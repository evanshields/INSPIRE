"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Button } from "@/components/ui/button";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";

function formatCurrency(value: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value);
}

const SHORT_TERMS = [
  { label: "6mo", months: 6 },
  { label: "12mo", months: 12 },
  { label: "18mo", months: 18 },
  { label: "24mo", months: 24 },
  { label: "36mo", months: 36 },
  { label: "60mo", months: 60 },
];

const LONG_TERMS = [
  { label: "10yr", months: 120 },
  { label: "15yr", months: 180 },
  { label: "20yr", months: 240 },
  { label: "30yr", months: 360 },
];

function formatTermLabel(months: number) {
  if (months < 60) return `${months} months`;
  if (months === 60) return "60 months";
  return `${months / 12} years`;
}

export default function LoanCalculator() {
  const router = useRouter();
  const [propertyValue, setPropertyValue] = useState(500000);
  const [ltvRatio, setLtvRatio] = useState(70);
  const [interestRate, setInterestRate] = useState(8);
  const [loanTermMonths, setLoanTermMonths] = useState(12);
  const [paymentType, setPaymentType] = useState<"io" | "amortizing">("io");

  const loanAmount = (propertyValue * ltvRatio) / 100;
  const monthlyRate = interestRate / 100 / 12;

  let monthlyPayment: number;
  if (paymentType === "io" || monthlyRate === 0) {
    monthlyPayment = loanAmount * monthlyRate;
  } else {
    // Standard amortization: M = P[r(1+r)^n] / [(1+r)^n - 1]
    const n = loanTermMonths;
    const factor = Math.pow(1 + monthlyRate, n);
    monthlyPayment = (loanAmount * (monthlyRate * factor)) / (factor - 1);
  }

  const totalPaid = monthlyPayment * loanTermMonths;
  const totalInterest = totalPaid - loanAmount;
  const totalPayback = loanAmount + totalInterest;

  function handleTermSelect(months: number) {
    setLoanTermMonths(months);
    // Auto-suggest amortizing only for 15yr+ (IO available up to 10yr)
    if (months >= 180 && paymentType === "io") {
      setPaymentType("amortizing");
    }
    // Auto-suggest IO for short-term products (under 10yr)
    if (months < 120 && paymentType === "amortizing") {
      setPaymentType("io");
    }
  }

  return (
    <section className="py-16 md:py-24 bg-[#f9fafb]">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-6xl">
        <h2 className="font-heading font-normal text-3xl md:text-4xl text-center mb-12">
          Estimate Your Loan Payment
        </h2>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Inputs */}
          <Card>
            <CardHeader>
              <CardTitle className="font-heading font-normal text-xl">
                Loan Parameters
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-8">
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <Label htmlFor="propertyValue">Property Value</Label>
                  <span className="text-sm font-medium">
                    {formatCurrency(propertyValue)}
                  </span>
                </div>
                <Slider
                  id="propertyValue"
                  min={150000}
                  max={10000000}
                  step={50000}
                  value={[propertyValue]}
                  onValueChange={(v) => setPropertyValue(Array.isArray(v) ? v[0] : v)}
                />
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>$150K</span>
                  <span>$10M</span>
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <Label htmlFor="ltvRatio">LTV Ratio</Label>
                  <span className="text-sm font-medium">{ltvRatio}%</span>
                </div>
                <Slider
                  id="ltvRatio"
                  min={25}
                  max={85}
                  step={5}
                  value={[ltvRatio]}
                  onValueChange={(v) => setLtvRatio(Array.isArray(v) ? v[0] : v)}
                />
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>25%</span>
                  <span>85%</span>
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <Label htmlFor="interestRate">Interest Rate</Label>
                  <span className="text-sm font-medium">
                    {interestRate.toFixed(2)}%
                  </span>
                </div>
                <Slider
                  id="interestRate"
                  min={4}
                  max={12}
                  step={0.1}
                  value={[interestRate]}
                  onValueChange={(v) => setInterestRate(Array.isArray(v) ? v[0] : v)}
                />
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>4%</span>
                  <span>12%</span>
                </div>
              </div>

              {/* Loan Term — preset buttons */}
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <Label>Loan Term</Label>
                  <span className="text-sm font-medium">
                    {formatTermLabel(loanTermMonths)}
                  </span>
                </div>
                <div className="space-y-2">
                  {/* Short-term row */}
                  <div className="flex gap-1.5 flex-wrap">
                    {SHORT_TERMS.map(({ label, months }) => (
                      <button
                        key={months}
                        type="button"
                        onClick={() => handleTermSelect(months)}
                        className={cn(
                          "flex-1 min-w-0 px-2 py-1.5 rounded text-xs font-medium border transition-colors",
                          loanTermMonths === months
                            ? "bg-[#0171E2] text-white border-[#0171E2]"
                            : "bg-white text-gray-600 border-gray-200 hover:border-[#0171E2] hover:text-[#0171E2]"
                        )}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                  {/* Divider */}
                  <div className="flex items-center gap-2">
                    <div className="flex-1 h-px bg-gray-100" />
                    <span className="text-[10px] text-muted-foreground uppercase tracking-wider">long-term</span>
                    <div className="flex-1 h-px bg-gray-100" />
                  </div>
                  {/* Long-term row */}
                  <div className="flex gap-1.5">
                    {LONG_TERMS.map(({ label, months }) => (
                      <button
                        key={months}
                        type="button"
                        onClick={() => handleTermSelect(months)}
                        className={cn(
                          "flex-1 px-2 py-1.5 rounded text-xs font-medium border transition-colors",
                          loanTermMonths === months
                            ? "bg-[#0171E2] text-white border-[#0171E2]"
                            : "bg-white text-gray-600 border-gray-200 hover:border-[#0171E2] hover:text-[#0171E2]"
                        )}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Payment Type toggle */}
              <div className="space-y-3">
                <Label>Payment Type</Label>
                <div className="inline-flex rounded-lg border border-gray-200 p-0.5 bg-gray-50 w-full">
                  <button
                    type="button"
                    onClick={() => setPaymentType("io")}
                    className={cn(
                      "flex-1 px-3 py-2 rounded-md text-sm font-medium transition-colors",
                      paymentType === "io"
                        ? "bg-white text-[#0171E2] shadow-sm border border-gray-200"
                        : "text-gray-500 hover:text-gray-700"
                    )}
                  >
                    Interest Only
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentType("amortizing")}
                    className={cn(
                      "flex-1 px-3 py-2 rounded-md text-sm font-medium transition-colors",
                      paymentType === "amortizing"
                        ? "bg-white text-[#0171E2] shadow-sm border border-gray-200"
                        : "text-gray-500 hover:text-gray-700"
                    )}
                  >
                    Amortizing (P&amp;I)
                  </button>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Outputs */}
          <div className="space-y-6">
            <Card className="bg-[#0171E2] text-white">
              <CardContent className="p-6 md:p-8">
                <div className="text-sm mb-2 text-white/80">Loan Amount</div>
                <div className="font-heading text-4xl md:text-5xl">
                  {formatCurrency(loanAmount)}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6 md:p-8">
                <div className="text-sm text-muted-foreground mb-2">
                  Monthly Payment ({paymentType === "io" ? "Interest Only" : "Principal & Interest"})
                </div>
                <div className="font-heading text-3xl md:text-4xl">
                  {formatCurrency(monthlyPayment)}
                </div>
              </CardContent>
            </Card>

            <div className="grid grid-cols-2 gap-4">
              <Card>
                <CardContent className="p-4 md:p-6">
                  <div className="text-xs text-muted-foreground mb-2">
                    Total Interest
                  </div>
                  <div className="font-heading text-xl md:text-2xl">
                    {formatCurrency(totalInterest)}
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4 md:p-6">
                  <div className="text-xs text-muted-foreground mb-2">
                    Total Payback
                  </div>
                  <div className="font-heading text-xl md:text-2xl">
                    {formatCurrency(totalPayback)}
                  </div>
                </CardContent>
              </Card>
            </div>

            <Button
              size="lg"
              variant="default"
              className="w-full"
              onClick={() => router.push("/apply")}
            >
              Get Pre-Qualified in 3 Minutes
              <ArrowRight className="ml-2 h-5 w-5" />
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
