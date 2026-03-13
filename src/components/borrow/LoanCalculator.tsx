"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Button } from "@/components/ui/button";
import { ArrowRight } from "lucide-react";

function formatCurrency(value: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value);
}

export default function LoanCalculator() {
  const router = useRouter();
  const [propertyValue, setPropertyValue] = useState(500000);
  const [ltvRatio, setLtvRatio] = useState(70);
  const [interestRate, setInterestRate] = useState(8);
  const [loanTerm, setLoanTerm] = useState(12);

  const loanAmount = (propertyValue * ltvRatio) / 100;
  const monthlyInterestRate = interestRate / 100 / 12;
  const monthlyPayment = loanAmount * monthlyInterestRate;
  const totalInterest = monthlyPayment * loanTerm;
  const totalPayback = loanAmount + totalInterest;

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

              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <Label htmlFor="loanTerm">Loan Term</Label>
                  <span className="text-sm font-medium">
                    {loanTerm} months
                  </span>
                </div>
                <Slider
                  id="loanTerm"
                  min={3}
                  max={120}
                  step={1}
                  value={[loanTerm]}
                  onValueChange={(v) => setLoanTerm(Array.isArray(v) ? v[0] : v)}
                />
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>3 months</span>
                  <span>120 months</span>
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
                  Monthly Payment (Interest Only)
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
              onClick={() => router.push("/prequal")}
            >
              Get Pre-Qualified
              <ArrowRight className="ml-2 h-5 w-5" />
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
