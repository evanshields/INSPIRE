"use client";

import Link from "next/link";
import Image from "next/image";
import { buttonVariants } from "@/components/ui/button";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";

const TRUST_STATS = [
  { value: "$1.3B+", label: "Deals Closed" },
  { value: "15+ Yrs", label: "Operating History" },
  { value: "42 States", label: "Coverage" },
];


export default function HeroSection() {
  return (
    <section className="relative min-h-[640px] md:min-h-[740px] flex items-center justify-center overflow-hidden">
      <div className="absolute inset-0 z-0">
        <Image
          src="/assets/hero-construction.png"
          alt="Residential construction framing"
          fill
          className="object-cover"
          priority
        />
        <div className="absolute inset-0 bg-gradient-to-br from-black/75 via-black/65 to-black/75" />
        <div className="absolute inset-x-0 bottom-0 h-32 md:h-40 bg-gradient-to-t from-[#ffffff] via-[#ffffff]/80 to-transparent" />
      </div>

      <div className="relative z-10 container mx-auto px-4 sm:px-6 lg:px-8 py-24 md:py-32">
        <div className="max-w-3xl mx-auto text-center">

          {/* Eyebrow — positioning statement */}
          <p className="text-xs font-semibold tracking-widest uppercase text-white/60 mb-5">
            Trusted Capital Advisor &nbsp;·&nbsp; Institutional Access &nbsp;·&nbsp; We Work For You
          </p>

          {/* Headline — guarantee-led, advisor-framed */}
          <h1 className="font-heading font-normal text-4xl md:text-5xl lg:text-6xl mb-5 text-white leading-tight">
            Fund Your Deal in 28 Days —{" "}
            <br className="hidden sm:block" />
            Or We Pay You{" "}
            <span className="text-[#0171E2]">$1,000</span>
          </h1>

          {/* Subheadline — the real differentiation */}
          <p className="text-base md:text-lg text-white/80 mb-8 max-w-2xl mx-auto">
            We don&apos;t work for one lender. We work for you — accessing the full
            institutional capital market to find the best terms for your deal.
            Bridge, fix & flip, ground-up, and DSCR rental from{" "}
            <span className="text-white font-medium">$150K to $10M</span>.
          </p>

          {/* CTA */}
          <div className="flex justify-center mb-5">
            <Link
              href="/apply"
              className={cn(
                buttonVariants({ size: "lg", variant: "default" }),
                "w-full sm:w-auto min-w-[240px] text-base"
              )}
            >
              Get Pre-Qualified in 3 Minutes
              <ArrowRight className="ml-2 h-5 w-5" />
            </Link>
          </div>

          {/* Authority stat bar */}
          <div className="inline-flex divide-x divide-white/20 bg-white/10 backdrop-blur-sm border border-white/20 rounded-xl overflow-hidden">
            {TRUST_STATS.map(({ value, label }) => (
              <div key={label} className="px-6 py-3 text-center">
                <p className="text-lg font-semibold text-white">{value}</p>
                <p className="text-xs text-white/60 mt-0.5">{label}</p>
              </div>
            ))}
          </div>

        </div>
      </div>
    </section>
  );
}
