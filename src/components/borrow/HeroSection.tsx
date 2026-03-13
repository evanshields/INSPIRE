"use client";

import Link from "next/link";
import Image from "next/image";
import { buttonVariants } from "@/components/ui/button";
import { ArrowRight, FileText } from "lucide-react";
import { cn } from "@/lib/utils";

export default function HeroSection() {
  return (
    <section className="relative min-h-[600px] md:min-h-[700px] flex items-center justify-center overflow-hidden">
      <div className="absolute inset-0 z-0">
        <Image
          src="/assets/hero-construction.png"
          alt="Residential construction framing"
          fill
          className="object-cover"
          priority
        />
        <div className="absolute inset-0 bg-gradient-to-br from-black/70 via-black/60 to-black/70" />
        <div className="absolute inset-x-0 bottom-0 h-32 md:h-40 bg-gradient-to-t from-[#ffffff] via-[#ffffff]/80 to-transparent" />
      </div>

      <div className="relative z-10 container mx-auto px-4 sm:px-6 lg:px-8 py-24 md:py-32">
        <div className="max-w-4xl mx-auto text-center">
          <h1 className="font-heading font-normal text-4xl md:text-5xl lg:text-6xl mb-6 text-white">
            Fast, Flexible Funding for Your Real Estate Projects
          </h1>
          <p className="text-lg md:text-xl text-white/90 mb-10 max-w-2xl mx-auto">
            Close in <span className="font-semibold text-[#0171E2]">28 days</span>—or we pay you $1,000. Typical closing: 14-21 days for qualified borrowers.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
            <Link
              href="/apply"
              className={cn(
                buttonVariants({ size: "lg", variant: "default" }),
                "w-full sm:w-auto min-w-[200px]"
              )}
            >
              Quick Application
              <ArrowRight className="ml-2 h-5 w-5" />
            </Link>
            <Link
              href="/prequal"
              className={cn(
                buttonVariants({ size: "lg", variant: "outline" }),
                "w-full sm:w-auto min-w-[200px] bg-white/10 backdrop-blur-sm text-white border-white/50"
              )}
            >
              <FileText className="mr-2 h-5 w-5" />
              Detailed Pre-Qualification
            </Link>
          </div>
          <p className="text-sm text-white/60 mt-4">3-minute quick app or 10-minute detailed pre-qualification</p>
        </div>
      </div>
    </section>
  );
}
