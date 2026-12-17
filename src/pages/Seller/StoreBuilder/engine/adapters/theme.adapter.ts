import type { CustomPageTheme } from "../../../../../domains/seller/customPage.types";
import { DEFAULT_MODERN_THEME } from "../../constants/studioThemeDefaults";
import type { ResponsiveVisibilityValue } from "../puck.types";

export interface ThemeColorSwatchOption {
  id: string;
  label: string;
  value: string;
}

export function buildThemeColorSwatches(theme?: CustomPageTheme | null): ThemeColorSwatchOption[] {
  const t = { ...DEFAULT_MODERN_THEME, ...(theme || {}) };
  return [
    { id: "primary", label: "Principale", value: t.primaryColor || "#0F172A" },
    { id: "secondary", label: "Secondaire", value: t.secondaryColor || "#334155" },
    { id: "accent", label: "Accent", value: t.accentColor || "#005BD3" },
    { id: "canvas", label: "Fond vitrine", value: t.canvasColor || "#FFFFFF" },
    { id: "surface", label: "Surface", value: t.surfaceColor || "#F8FAFC" },
    { id: "text", label: "Texte", value: t.textColor || "#0F172A" },
    { id: "muted", label: "Texte discret", value: t.mutedTextColor || "#64748B" },
    { id: "border", label: "Bordure", value: t.borderColor || "#E2E8F0" },
  ];
}

export function resolveContainerMaxWidthClass(
  maxWidth: "full" | "wide" | "contained" | "narrow"
): string {
  switch (maxWidth) {
    case "full":
      return "w-full";
    case "wide":
      return "w-full max-w-[1360px] mx-auto";
    case "narrow":
      return "w-full max-w-3xl mx-auto";
    case "contained":
    default:
      return "w-full max-w-7xl mx-auto";
  }
}

export function resolvePaddingYClass(paddingY: "none" | "sm" | "md" | "lg" | "xl"): string {
  switch (paddingY) {
    case "none":
      return "py-0";
    case "sm":
      return "py-4 @md/store:py-6";
    case "lg":
      return "py-10 @md/store:py-16";
    case "xl":
      return "py-14 @md/store:py-24";
    case "md":
    default:
      return "py-7 @md/store:py-11";
  }
}

export function resolvePaddingXClass(paddingX: "none" | "sm" | "md" | "lg"): string {
  switch (paddingX) {
    case "none":
      return "px-0";
    case "sm":
      return "px-3 @md/store:px-4";
    case "lg":
      return "px-6 @md/store:px-10";
    case "md":
    default:
      return "px-4 @md/store:px-6";
  }
}

export function resolveBorderRadiusClass(
  radius: "none" | "sm" | "md" | "lg" | "xl"
): string {
  switch (radius) {
    case "none":
      return "rounded-none";
    case "sm":
      return "rounded-md";
    case "md":
      return "rounded-xl";
    case "lg":
      return "rounded-2xl";
    case "xl":
      return "rounded-3xl";
    default:
      return "rounded-none";
  }
}

export function resolveColumnsGridClass(
  columns: "2" | "3" | "2-1" | "1-2",
  stackOnMobile: boolean
): string {
  const mobileBase = stackOnMobile ? "grid-cols-1" : "grid-cols-2";
  switch (columns) {
    case "3":
      return `grid ${mobileBase} @md/store:grid-cols-3`;
    case "2-1":
      return `grid ${mobileBase} @md/store:grid-cols-[2fr_1fr]`;
    case "1-2":
      return `grid ${mobileBase} @md/store:grid-cols-[1fr_2fr]`;
    case "2":
    default:
      return `grid ${mobileBase} @md/store:grid-cols-2`;
  }
}

export function resolveVisibilityClasses(
  visibility: ResponsiveVisibilityValue | undefined,
  isEditable: boolean,
  previewViewport?: "mobile" | "tablet" | "desktop"
): { hiddenInPublic: boolean; className: string; hiddenLabel: string | null } {
  const hideMobile = Boolean(visibility?.hideOnMobile);
  const hideTablet = Boolean(visibility?.hideOnTablet);
  const hideDesktop = Boolean(visibility?.hideOnDesktop);

  if (isEditable && previewViewport) {
    const hiddenForPreview =
      (previewViewport === "mobile" && hideMobile) ||
      (previewViewport === "tablet" && hideTablet) ||
      (previewViewport === "desktop" && hideDesktop);
    return {
      hiddenInPublic: false,
      className: hiddenForPreview ? "opacity-45 grayscale" : "",
      hiddenLabel: hiddenForPreview
        ? previewViewport === "mobile"
          ? "Masqué sur Mobile"
          : previewViewport === "tablet"
          ? "Masqué sur Tablette"
          : "Masqué sur Desktop"
        : null,
    };
  }

  const classes: string[] = [];
  if (hideMobile) classes.push("hidden @sm/store:block");
  if (hideTablet) classes.push("@sm/store:hidden @lg/store:block");
  if (hideDesktop) classes.push("@lg/store:hidden");

  return {
    hiddenInPublic: hideMobile && hideTablet && hideDesktop,
    className: classes.join(" "),
    hiddenLabel: null,
  };
}

export function resolveTextAlignClass(align?: "left" | "center" | "right"): string {
  if (align === "center") return "text-center items-center";
  if (align === "right") return "text-end items-end";
  return "text-start items-start";
}
