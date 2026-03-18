// ─── USDV Capital PDF Brand Constants ─────────────────────────────────────────
import fs from "fs";
import path from "path";

// Colors
export const COLORS = {
  primary: "#1a56db",        // USDV Blue
  primaryLight: "#e8eefb",   // Light blue tint (table headers, backgrounds)
  primaryDark: "#0f3a8a",    // Dark blue (footer)
  black: "#111827",          // Near-black for text
  gray: "#6b7280",           // Secondary text
  grayLight: "#f3f4f6",     // Alternating row background
  white: "#ffffff",
  green: "#16a34a",          // CLEAR / pass
  greenLight: "#dcfce7",     // Green background
  red: "#dc2626",            // RECORDS FOUND / fail
  redLight: "#fee2e2",       // Red background
  amber: "#d97706",          // Warning / review
  amberLight: "#fef3c7",    // Amber background
  border: "#d1d5db",         // Table borders
};

// Typography
export const FONTS = {
  heading: "Helvetica-Bold",
  body: "Helvetica",
  mono: "Courier",
};

// Spacing
export const SPACING = {
  pageMargin: 40,
  sectionGap: 16,
  rowPadding: 6,
};

// Page size
export const PAGE = {
  size: "LETTER" as const,
  orientation: "portrait" as const,
};

// Logo — read once and cache as base64
let cachedLogo: string | null = null;

export function getLogoBase64(): string {
  if (cachedLogo) return cachedLogo;
  try {
    const logoPath = path.join(process.cwd(), "public/assets/usdv-logo-main.png");
    const buffer = fs.readFileSync(logoPath);
    cachedLogo = `data:image/png;base64,${buffer.toString("base64")}`;
  } catch {
    // Fallback: empty 1px transparent PNG if logo not found
    cachedLogo = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";
  }
  return cachedLogo;
}
