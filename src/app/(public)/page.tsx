"use client";

import { useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import HeroSection from "@/components/borrow/HeroSection";
import TrustBadges from "@/components/borrow/TrustBadges";
import GuaranteeSection from "@/components/borrow/GuaranteeSection";
import PainPoints from "@/components/borrow/PainPoints";
import ProcessSteps from "@/components/borrow/ProcessSteps";
import LoanProducts from "@/components/borrow/LoanProducts";
import LoanCalculator from "@/components/borrow/LoanCalculator";

export default function HomePage() {
  useEffect(() => {
    // Capture and store UTM parameters on page load
    const urlParams = new URLSearchParams(window.location.search);
    const utmParams: Record<string, string> = {};

    urlParams.forEach((value, key) => {
      if (key.startsWith("utm_") || key.startsWith("ref_")) {
        utmParams[key] = value;
      }
    });

    if (Object.keys(utmParams).length > 0) {
      localStorage.setItem("utmParams", JSON.stringify(utmParams));
    }

    // Handle anchor navigation
    const hash = window.location.hash;
    if (hash) {
      setTimeout(() => {
        const element = document.querySelector(hash);
        element?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 100);
    }
  }, []);

  return (
    <div className="min-h-screen bg-white text-gray-900">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-white/95 backdrop-blur border-b border-gray-200">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16 md:h-20">
            <a
              href="https://usdvcapital.com"
              className="flex items-center"
            >
              <Image
                src="/assets/usdv-logo-main.png"
                alt="USDV Capital"
                width={160}
                height={40}
                className="h-8 md:h-10 w-auto"
              />
            </a>
            <nav className="hidden md:flex items-center gap-6">
              <Link
                href="/schedule-call"
                className="text-sm font-medium hover:text-[#0171E2] transition-colors"
              >
                Consultation
              </Link>
              <Link
                href="/my-applications"
                className="text-sm font-medium hover:text-[#0171E2] transition-colors"
              >
                My Applications
              </Link>
              <Link
                href="/apply"
                className="text-sm font-medium text-white bg-[#0171E2] hover:bg-[#0160c0] px-4 py-2 rounded-md transition-colors"
              >
                Apply Now
              </Link>
            </nav>
          </div>
        </div>
      </header>

      <HeroSection />
      <TrustBadges />
      <GuaranteeSection />
      <PainPoints />
      <ProcessSteps />
      <LoanProducts />
      <LoanCalculator />

      {/* Footer */}
      <footer className="border-t border-gray-200 py-12 md:py-16 bg-white">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-7xl">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 md:gap-12 mb-12">
            {/* Company Info */}
            <div className="flex flex-col gap-4">
              <a href="https://usdvcapital.com">
                <Image
                  src="/assets/usdv-logo-main.png"
                  alt="USDV Capital"
                  width={160}
                  height={40}
                  className="h-8 md:h-10 w-auto"
                />
              </a>
              <p className="text-sm text-gray-500">
                Fast, flexible commercial real estate financing for your next
                project.
              </p>
            </div>

            {/* Quick Links */}
            <div>
              <h3 className="font-semibold text-sm mb-4">Quick Links</h3>
              <ul className="space-y-3">
                <li>
                  <Link
                    href="/apply"
                    className="text-sm text-gray-500 hover:text-gray-900 transition-colors"
                  >
                    Quick Application
                  </Link>
                </li>
                <li>
                  <Link
                    href="/prequal"
                    className="text-sm text-gray-500 hover:text-gray-900 transition-colors"
                  >
                    Detailed Pre-Qualification
                  </Link>
                </li>
                <li>
                  <Link
                    href="/schedule-call"
                    className="text-sm text-gray-500 hover:text-gray-900 transition-colors"
                  >
                    Schedule Consultation
                  </Link>
                </li>
                <li>
                  <Link
                    href="/my-applications"
                    className="text-sm text-gray-500 hover:text-gray-900 transition-colors"
                  >
                    My Applications
                  </Link>
                </li>
                <li>
                  <a
                    href="https://markets.usdvcapital.com/states"
                    className="text-sm text-gray-500 hover:text-gray-900 transition-colors"
                  >
                    Explore Our Markets
                  </a>
                </li>
                <li>
                  <a
                    href="https://usdvcapital.com"
                    className="text-sm text-gray-500 hover:text-gray-900 transition-colors"
                  >
                    Main Website
                  </a>
                </li>
              </ul>
            </div>

            {/* Contact Info */}
            <div>
              <h3 className="font-semibold text-sm mb-4">Contact Us</h3>
              <ul className="space-y-3">
                <li>
                  <a
                    href="tel:8885998738"
                    className="text-sm text-gray-500 hover:text-gray-900 transition-colors"
                  >
                    (888) 599-8738
                  </a>
                </li>
                <li>
                  <a
                    href="mailto:borrow@usdvcapital.com"
                    className="text-sm text-gray-500 hover:text-gray-900 transition-colors"
                  >
                    borrow@usdvcapital.com
                  </a>
                </li>
              </ul>
            </div>

            {/* Legal */}
            <div>
              <h3 className="font-semibold text-sm mb-4">Legal</h3>
              <ul className="space-y-3">
                <li>
                  <a
                    href="https://usdvcapital.com/privacy"
                    className="text-sm text-gray-500 hover:text-gray-900 transition-colors"
                  >
                    Privacy Policy
                  </a>
                </li>
                <li>
                  <a
                    href="https://usdvcapital.com/terms"
                    className="text-sm text-gray-500 hover:text-gray-900 transition-colors"
                  >
                    Terms of Service
                  </a>
                </li>
              </ul>
            </div>
          </div>

          <div className="pt-8 border-t border-gray-200">
            <p className="text-sm text-gray-500 text-center">
              &copy; 2024 USDV Capital. All rights reserved.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
