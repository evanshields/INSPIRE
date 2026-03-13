import { Card, CardContent } from "@/components/ui/card";
import { FileText, CheckCircle, Zap } from "lucide-react";

const steps = [
  {
    number: "1",
    icon: FileText,
    title: "Submit Application",
    description:
      "3-minute online application. No tax returns required. We review your deal and match it to the right institutional capital source.",
  },
  {
    number: "2",
    icon: CheckCircle,
    title: "Receive Your Term Sheet",
    description:
      "Term sheet in 48 hours with clear terms, no hidden fees, and no runaround. You'll know exactly where you stand.",
  },
  {
    number: "3",
    icon: Zap,
    title: "Close — Guaranteed",
    description:
      "Close in 28 days or we pay you $1,000. Typical closing for qualified borrowers: 14–21 days.",
  },
];

export default function ProcessSteps() {
  return (
    <section className="py-16 md:py-24 bg-[#f9fafb]">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-6xl">
        <h2 className="font-heading font-normal text-3xl md:text-4xl text-center mb-16">
          Your Path to Fast Funding
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 relative">
          {/* Connecting line */}
          <div
            className="hidden md:block absolute top-20 left-0 right-0 h-0.5 bg-border -z-10"
            style={{ width: "calc(100% - 120px)", margin: "0 60px" }}
          />

          {steps.map((step, index) => (
            <Card key={index} className="relative">
              <CardContent className="p-6 md:p-8 text-center">
                <div className="mx-auto w-16 h-16 rounded-full bg-[#0171E2] text-white flex items-center justify-center font-heading text-2xl mb-6 relative z-10">
                  {step.number}
                </div>
                <div className="mx-auto w-12 h-12 rounded-full bg-[#0171E2]/10 flex items-center justify-center mb-4">
                  <step.icon className="h-6 w-6 text-[#0171E2]" />
                </div>
                <h3 className="font-heading font-normal text-xl mb-3">
                  {step.title}
                </h3>
                <p className="text-muted-foreground text-sm">
                  {step.description}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}
