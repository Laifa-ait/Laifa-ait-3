import type { CustomPageTheme } from "../../../../domains/seller/customPage.types";
import { resolveArabicFontFamily } from "../../../../components/Store/storeThemeVars";

export interface FontSelectOption {
  value: string;
  label: string;
  familyName: string;
  fallback: "serif" | "sans-serif";
  isArabic?: boolean;
}

export const OFFICIAL_FONT_SELECT_OPTIONS: readonly FontSelectOption[] = [
  { value: "'Instrument Serif', serif", label: "Instrument Serif (Éditorial)", familyName: "Instrument Serif", fallback: "serif" },
  { value: "'Cormorant Garamond', serif", label: "Cormorant Garamond (Luxe)", familyName: "Cormorant Garamond", fallback: "serif" },
  { value: "'DM Serif Display', serif", label: "DM Serif Display (Studio)", familyName: "DM Serif Display", fallback: "serif" },
  { value: "'Playfair Display', serif", label: "Playfair Display (Galerie)", familyName: "Playfair Display", fallback: "serif" },
  { value: "'Manrope', sans-serif", label: "Manrope (Moderne)", familyName: "Manrope", fallback: "sans-serif" },
  { value: "'Montserrat', sans-serif", label: "Montserrat (Structuré)", familyName: "Montserrat", fallback: "sans-serif" },
  { value: "'DM Sans', sans-serif", label: "DM Sans (Minimal)", familyName: "DM Sans", fallback: "sans-serif" },
  { value: "'Plus Jakarta Sans', sans-serif", label: "Plus Jakarta Sans (Digital)", familyName: "Plus Jakarta Sans", fallback: "sans-serif" },
  { value: "'Inter', sans-serif", label: "Inter (Conversion)", familyName: "Inter", fallback: "sans-serif" },
  { value: "'IBM Plex Sans Arabic', sans-serif", label: "IBM Plex Sans Arabic (Arabe)", familyName: "IBM Plex Sans Arabic", fallback: "sans-serif", isArabic: true },
  { value: "'Cairo', sans-serif", label: "Cairo (Arabe / FR)", familyName: "Cairo", fallback: "sans-serif", isArabic: true },
  { value: "'Tajawal', sans-serif", label: "Tajawal (Arabe moderne)", familyName: "Tajawal", fallback: "sans-serif", isArabic: true },
];

/**
 * Extracts the primary font family from a combined CSS font-family stack
 * (e.g. "'Instrument Serif', 'IBM Plex Sans Arabic', serif") so <select> controls
 * always show the active font accurately.
 */
export function resolveFontSelectValue(
  fontStack: string | undefined,
  fallbackValue = "'Instrument Serif', serif"
): string {
  if (!fontStack) return fallbackValue;
  const firstToken = fontStack.split(",")[0]?.replace(/['"]/g, "").trim().toLowerCase() || "";
  const match = OFFICIAL_FONT_SELECT_OPTIONS.find(
    (opt) => opt.familyName.toLowerCase() === firstToken
  );
  if (match) return match.value;
  const lowerStack = fontStack.toLowerCase();
  const partialMatch = OFFICIAL_FONT_SELECT_OPTIONS.find((opt) =>
    lowerStack.includes(opt.familyName.toLowerCase())
  );
  return partialMatch ? partialMatch.value : fallbackValue;
}

/**
 * Rebuilds a font-family CSS stack when the merchant changes a font <select>,
 * preserving the theme's active official Arabic font (IBM Plex Sans Arabic / Cairo / Tajawal).
 */
export function buildFontStackPreservingArabic(
  selectedOptionValue: string,
  currentTheme?: CustomPageTheme | null
): string {
  const opt = OFFICIAL_FONT_SELECT_OPTIONS.find((o) => o.value === selectedOptionValue);
  if (!opt) return selectedOptionValue;
  if (opt.isArabic) return `'${opt.familyName}', sans-serif`;
  const activeArabic = resolveArabicFontFamily(currentTheme);
  return `'${opt.familyName}', '${activeArabic}', ${opt.fallback}`;
}
