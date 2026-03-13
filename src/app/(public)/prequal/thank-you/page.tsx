"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CheckCircle, AlertCircle, Clock, ArrowRight, Phone } from "lucide-react";
import { cn } from "@/lib/utils";

type Decision = "preliminarily_approved" | "needs_review" | "outside_programs" | null;

const decisionConfig = {
  preliminarily_approved: {
    icon: CheckCircle,
    iconColor: "text-green-600",
    iconBg: "bg-green-100",
    title: "Congratulations! You're Preliminarily Approved",
    subtitle: "Great news! Based on your application, you meet our initial lending criteria.",
    message: "Our team will reach out within 1 business day to discuss next steps and finalize your term sheet.",
    nextSteps: [
      { title: "Personal Outreach", desc: "A lending specialist will contact you within 1 business day" },
      { title: "Term Sheet", desc: "Receive your customized term sheet with rates and terms" },
      { title: "Fast Closing", desc: "Close in as little as 14-21 days" },
    ],
  },
  needs_review: {
    icon: Clock,
    iconColor: "text-amber-600",
    iconBg: "bg-amber-100",
    title: "Application Under Review",
    subtitle: "Your application is close to meeting our criteria and needs a closer look.",
    message: "A lending specialist will review your application and contact you within 1-2 business days to discuss options.",
    nextSteps: [
      { title: "Expert Review", desc: "Our underwriting team will review your deal in detail" },
      { title: "Personal Call", desc: "A specialist will reach out to discuss your options" },
      { title: "Custom Solutions", desc: "We may be able to structure a deal that works for you" },
    ],
  },
  outside_programs: {
    icon: AlertCircle,
    iconColor: "text-blue-600",
    iconBg: "bg-blue-100",
    title: "Let's Talk About Your Options",
    subtitle: "Your application doesn't match our standard programs, but we may still be able to help.",
    message: "Schedule a call with our team to discuss alternative financing solutions that might work for your situation.",
    nextSteps: [
      { title: "Alternative Solutions", desc: "We have lending partners who may be able to assist" },
      { title: "Advisory Call", desc: "Schedule a free consultation to explore your options" },
      { title: "Future Opportunities", desc: "We'll keep your profile on file for future programs" },
    ],
  },
};

function formatApplicationNumber(id: string): string {
  const shortId = id.replace(/-/g, "").substring(0, 8).toUpperCase();
  return `USDV-${shortId}`;
}

export default function PrequalThankYou() {
  const [decision, setDecision] = useState<Decision>(null);
  const [score, setScore] = useState<number | null>(null);
  const [applicationId, setApplicationId] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const decisionParam = params.get("decision") as Decision;
    const scoreParam = params.get("score");
    const idParam = params.get("id");

    if (decisionParam && decisionConfig[decisionParam]) setDecision(decisionParam);
    if (scoreParam) setScore(parseInt(scoreParam));
    if (idParam) setApplicationId(idParam);
  }, []);

  const config = decision ? decisionConfig[decision] : null;
  const Icon = config?.icon || CheckCircle;

  return (
    <div className="min-h-screen bg-white text-gray-900">
      <header className="border-b border-gray-200 bg-white">
        <div className="container mx-auto px-4 py-4 flex items-center justify-center">
          <a href="/">
            <Image src="/assets/usdv-logo-main.png" alt="USDV Capital" width={160} height={40} className="h-10 w-auto" />
          </a>
        </div>
      </header>

      <main className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-3xl py-12 md:py-16">
        {/* Decision header */}
        <div className="text-center mb-10">
          <div className={`mx-auto w-20 h-20 rounded-full flex items-center justify-center mb-6 ${config?.iconBg || "bg-green-100"}`}>
            <Icon className={`w-10 h-10 ${config?.iconColor || "text-green-600"}`} />
          </div>
          <h1 className="font-heading font-normal text-3xl md:text-4xl mb-3">
            {config?.title || "Application Received!"}
          </h1>
          <p className="text-lg text-gray-600 mb-2">
            {config?.subtitle || "Thank you for your pre-qualification application."}
          </p>
          {applicationId && (
            <p className="text-sm text-gray-400">
              Application #{formatApplicationNumber(applicationId)}
            </p>
          )}
        </div>

        {/* Message */}
        <div className="text-center mb-10">
          <p className="text-gray-600 max-w-2xl mx-auto">
            {config?.message || "Our team will review your application and contact you shortly."}
          </p>
        </div>

        {/* Next steps */}
        {config?.nextSteps && (
          <Card className="mb-10">
            <CardHeader>
              <CardTitle className="font-heading font-normal text-xl">What Happens Next</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                {config.nextSteps.map((step, idx) => (
                  <div key={idx} className="flex gap-4">
                    <div className="flex-shrink-0 w-8 h-8 rounded-full bg-[#0171E2] text-white flex items-center justify-center text-sm font-semibold">
                      {idx + 1}
                    </div>
                    <div>
                      <h4 className="font-medium mb-1">{step.title}</h4>
                      <p className="text-sm text-gray-500">{step.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Action buttons */}
        <div className="text-center space-y-4 mb-10">
          {decision === "preliminarily_approved" && (
            <div>
              <Link
                href={`/application?ref=${applicationId}`}
                className={cn(buttonVariants({ size: "lg" }), "inline-flex")}
              >
                Start Full Application
                <ArrowRight className="ml-2 h-5 w-5" />
              </Link>
              <p className="text-sm text-gray-400 mt-2">Speed up your closing by providing full documentation</p>
            </div>
          )}
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Link
              href="/schedule-call"
              className={cn(buttonVariants({ variant: "outline", size: "lg" }), "inline-flex")}
            >
              <Phone className="mr-2 h-4 w-4" />
              Schedule a Call
            </Link>
            <Link
              href="/"
              className={cn(buttonVariants({ variant: "ghost", size: "lg" }), "inline-flex")}
            >
              Return Home
            </Link>
          </div>
        </div>

        {/* Contact footer */}
        <div className="text-center border-t border-gray-200 pt-8">
          <p className="text-sm text-gray-500 mb-2">Questions? We&apos;re here to help.</p>
          <a href="tel:8885998738" className="text-lg font-semibold text-[#0171E2] hover:underline">
            (888) 599-8738
          </a>
          <p className="text-sm text-gray-400 mt-1">
            or email{" "}
            <a href="mailto:borrow@usdvcapital.com" className="text-[#0171E2] hover:underline">
              borrow@usdvcapital.com
            </a>
          </p>
        </div>
      </main>
    </div>
  );
}
