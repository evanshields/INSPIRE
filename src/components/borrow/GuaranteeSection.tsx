import Link from "next/link";
import { Shield, ArrowRight } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default function GuaranteeSection() {
  return (
    <section className="py-12 md:py-16 bg-[#0171E2]">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto text-center">
          <div className="flex justify-center mb-6">
            <div className="w-16 h-16 rounded-full bg-white/20 flex items-center justify-center">
              <Shield className="h-8 w-8 text-white" />
            </div>
          </div>
          <h2 className="font-heading font-normal text-3xl md:text-4xl text-white mb-4">
            Our Guarantee
          </h2>
          <p className="text-2xl md:text-3xl font-semibold text-white mb-6">
            Close in 28 Days—Or We Pay You $1,000
          </p>
          <p className="text-lg text-white/90 mb-8 max-w-2xl mx-auto">
            Because we work for you — not for one lender — we match every deal to the right institutional capital source and back our execution with a personal guarantee. Typical closing: 14–21 days. If we miss 28, we pay you $1,000. Period.
          </p>
          <Link
            href="/apply"
            className={cn(
              buttonVariants({ variant: "outline", size: "lg" }),
              "bg-white/10 backdrop-blur-sm text-white border-white/30 hover:bg-white/20"
            )}
          >
            Apply Now with Confidence
            <ArrowRight className="ml-2 h-5 w-5" />
          </Link>
        </div>
      </div>
    </section>
  );
}
