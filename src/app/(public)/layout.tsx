"use client";

import { useEffect } from "react";

export default function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  useEffect(() => {
    // Force USDV Capital theme on all public/borrower routes
    document.documentElement.setAttribute("data-theme", "usdv-capital");

    return () => {
      // Restore user's chosen theme when leaving public routes
      const saved = localStorage.getItem("rtl-theme");
      if (saved) {
        document.documentElement.setAttribute("data-theme", saved);
      }
    };
  }, []);

  return <>{children}</>;
}
