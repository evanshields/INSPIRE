"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
import Link from "next/link";

declare global {
  interface Window {
    Roam?: {
      initLobbyEmbed: (config: {
        url: string;
        parentElement: HTMLElement;
        lobbyConfiguration: string;
        accentColor: string;
        theme: string;
        onSizeChange: (width: number, height: number) => void;
      }) => void;
    };
  }
}

export default function ScheduleCall() {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const script = document.createElement("script");
    script.src = "https://ro.am/lobbylinks/embed.js";
    script.async = true;

    script.onload = () => {
      if (containerRef.current && window.Roam) {
        window.Roam.initLobbyEmbed({
          url: "https://ro.am/usdv-capital/borrower-consults",
          parentElement: containerRef.current,
          lobbyConfiguration: "booking_only",
          accentColor: "#0059DC",
          theme: "light",
          onSizeChange: (width, height) => {
            if (containerRef.current) {
              containerRef.current.style.height = `${height}px`;
            }
          },
        });
      }
    };

    document.body.appendChild(script);

    return () => {
      if (script.parentNode) {
        script.parentNode.removeChild(script);
      }
    };
  }, []);

  return (
    <div className="min-h-screen bg-white text-gray-900">
      <header className="sticky top-0 z-50 bg-white/95 backdrop-blur border-b border-gray-200">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16 md:h-20">
            <Link href="/" className="flex items-center">
              <Image
                src="/assets/usdv-logo-main.png"
                alt="USDV Capital"
                width={160}
                height={40}
                className="h-8 md:h-10 w-auto"
              />
            </Link>
            <nav className="hidden md:flex items-center gap-6">
              <Link href="/" className="text-sm font-medium hover:text-[#0171E2] transition-colors">
                Home
              </Link>
              <Link href="/prequal" className="text-sm font-medium hover:text-[#0171E2] transition-colors">
                Get Pre-Qualified
              </Link>
              <span className="text-sm font-medium text-[#0171E2]">
                Consultation
              </span>
            </nav>
          </div>
        </div>
      </header>

      <main className="py-12 md:py-16">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-4xl">
          <div className="text-center mb-8">
            <h1 className="font-heading font-normal text-3xl md:text-4xl mb-4">
              Schedule a Consultation
            </h1>
            <p className="text-lg text-gray-600 max-w-2xl mx-auto">
              Have questions? Speak with a lending specialist to explore your options.
            </p>
          </div>

          <div
            ref={containerRef}
            id="roam-lobby"
            className="min-w-[320px] w-full"
            style={{ minHeight: "500px" }}
          />
        </div>
      </main>

      <footer className="border-t border-gray-200 py-8">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <p className="text-sm text-gray-500 text-center">
            &copy; {new Date().getFullYear()} USDV Capital. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}
