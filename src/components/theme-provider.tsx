"use client";

import { createContext, useContext, useEffect, useState } from "react";

export const THEMES = [
  { id: "palantir", label: "Palantir Ops", dark: true },
  { id: "bloomberg", label: "Bloomberg Terminal", dark: true },
  { id: "apple", label: "Apple Exec", dark: false },
  { id: "notion", label: "Notion Premium", dark: false },
  { id: "arctic", label: "Arctic Ice", dark: false },
  { id: "tokyo-night", label: "Tokyo Night", dark: true },
  { id: "atlas-dark", label: "Atlas Dark", dark: true },
  { id: "atlas-light", label: "Atlas Light", dark: false },
  { id: "usdv-capital", label: "USDV Capital", dark: false },
] as const;

export type ThemeId = (typeof THEMES)[number]["id"];

interface ThemeContextType {
  theme: ThemeId;
  setTheme: (theme: ThemeId) => void;
  isDark: boolean;
}

const ThemeContext = createContext<ThemeContextType>({
  theme: "palantir",
  setTheme: () => {},
  isDark: true,
});

export function useTheme() {
  return useContext(ThemeContext);
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<ThemeId>("palantir");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem("rtl-theme") as ThemeId | null;
    if (saved && THEMES.some((t) => t.id === saved)) {
      setThemeState(saved);
    }
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted) return;
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("rtl-theme", theme);
  }, [theme, mounted]);

  const setTheme = (newTheme: ThemeId) => {
    setThemeState(newTheme);
  };

  const isDark = THEMES.find((t) => t.id === theme)?.dark ?? true;

  // Set initial theme on mount to avoid flash
  if (!mounted) {
    return (
      <ThemeContext.Provider value={{ theme, setTheme, isDark }}>
        {children}
      </ThemeContext.Provider>
    );
  }

  return (
    <ThemeContext.Provider value={{ theme, setTheme, isDark }}>
      {children}
    </ThemeContext.Provider>
  );
}
