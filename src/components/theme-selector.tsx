"use client";

import { useState } from "react";
import { Palette, ChevronDown, Check } from "lucide-react";
import { THEMES, useTheme } from "@/components/theme-provider";

export function ThemeSelector() {
  const { theme, setTheme } = useTheme();
  const [open, setOpen] = useState(false);
  const currentThemeLabel = THEMES.find((t) => t.id === theme)?.label ?? theme;

  return (
    <div className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center gap-2 px-3 py-2 rounded-md text-sm
          text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground
          transition-colors"
      >
        <Palette className="size-4 shrink-0" />
        <span className="truncate">{currentThemeLabel}</span>
        <ChevronDown
          className={`ml-auto size-3.5 shrink-0 opacity-60 transition-transform duration-150 ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} />
          <div
            className="absolute bottom-full left-0 mb-1 w-full min-w-52 z-20
              bg-popover border border-border rounded-lg shadow-lg p-1
              ring-1 ring-foreground/10"
          >
            <p className="px-1.5 py-1 text-xs font-medium text-muted-foreground">Theme</p>
            <div className="-mx-1 my-1 h-px bg-border" />
            {THEMES.map((t) => (
              <button
                key={t.id}
                onClick={() => {
                  setTheme(t.id);
                  setOpen(false);
                }}
                className={`w-full flex items-center gap-2 px-1.5 py-1.5 rounded-md text-sm
                  transition-colors
                  ${
                    theme === t.id
                      ? "bg-accent text-accent-foreground"
                      : "text-foreground hover:bg-accent hover:text-accent-foreground"
                  }`}
              >
                <span
                  className={`size-2 rounded-full shrink-0 bg-primary ${
                    t.dark ? "" : "border border-border"
                  }`}
                />
                {t.label}
                {theme === t.id && <Check className="ml-auto size-3.5 opacity-70" />}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
