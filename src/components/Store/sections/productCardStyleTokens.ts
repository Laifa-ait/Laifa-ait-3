import type React from "react";
import type { CustomPageTheme } from "../../../domains/seller/customPage.types";
import type { Product } from "../../../domains/product/product.types";
import { isDarkColor, readableTextColor } from "./themeColorUtils";
import { DEFAULT_MODERN_THEME } from "../../../pages/Seller/StoreBuilder/constants/studioThemeDefaults";

const SWATCH_COLOR_MAP: Record<string, string> = {
  noir: "#141414", black: "#141414", blanc: "#F8F8F6", white: "#F8F8F6",
  ivoire: "#F5F0E6", ivory: "#F5F0E6", creme: "#F3EBDC", cream: "#F3EBDC",
  beige: "#D8C7B2", sable: "#D4C1A5", camel: "#B88B58", marron: "#6B4423",
  brown: "#6B4423", chocolat: "#4A2C1D", gris: "#737373", grey: "#737373",
  gray: "#737373", argent: "#C0C0C0", silver: "#C0C0C0", or: "#C5A059",
  gold: "#C5A059", rouge: "#9F1239", red: "#B91C1C", bordeaux: "#6B1228",
  burgundy: "#6B1228", rose: "#E2A6B8", pink: "#E2A6B8", bleu: "#1D4ED8",
  blue: "#1D4ED8", marine: "#0F2942", navy: "#0F2942", vert: "#1B4332",
  green: "#1B4332", kaki: "#6B7048", khaki: "#6B7048", olive: "#556B2F",
  jaune: "#D4A017", yellow: "#D4A017", orange: "#C2410C", violet: "#5B21B6",
  purple: "#5B21B6", prune: "#4A154B",
};

export function resolveProductSwatches(product: Product): Array<{ label: string; cssColor: string }> {
  const raw = new Set<string>();
  if (Array.isArray(product.colors)) {
    for (const c of product.colors) if (typeof c === "string" && c.trim()) raw.add(c.trim());
  }
  if (Array.isArray(product.variants)) {
    for (const v of product.variants) if (v?.isActive !== false && typeof v?.color === "string" && v.color.trim()) raw.add(v.color.trim());
  }
  const out: Array<{ label: string; cssColor: string }> = [];
  for (const label of raw) {
    if (/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(label) || /^(rgb|hsl)a?\(/i.test(label)) {
      out.push({ label, cssColor: label });
    } else {
      const normalized = label.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
      const mapped = SWATCH_COLOR_MAP[normalized];
      if (mapped) out.push({ label, cssColor: mapped });
    }
    if (out.length >= 5) break;
  }
  return out;
}

export interface ProductCardTokens {
  isGallery: boolean;
  outer: string;
  media: string;
  body: string;
  outerStyle: React.CSSProperties;
}

export function resolveCardTokens(
  cardStyle: string,
  isList: boolean,
  isArch: boolean,
  primaryColor: string,
  cardBgColor?: string,
  cardBorderColor?: string
): ProductCardTokens {
  const outerStyle: React.CSSProperties = {
    ...(cardBgColor ? { backgroundColor: cardBgColor } : {}),
    ...(cardBorderColor ? { borderColor: cardBorderColor } : {}),
  };
  if (cardStyle === "minimal") {
    return {
      isGallery: true,
      outer: "bg-transparent border-transparent shadow-none p-0 transition-transform duration-200 hover:-translate-y-0.5",
      media: isArch ? "rounded-t-[999px] rounded-b-sm" : "rounded-lg",
      body: isList ? "py-1 pe-1 flex-1" : "pt-3 pb-1 px-0.5",
      outerStyle: {},
    };
  }
  if (cardStyle === "modern" && !isList) {
    return {
      isGallery: false,
      outer: "bg-[var(--store-surface,#FFFFFF)] border border-black/8 shadow-[0_2px_10px_-4px_rgba(15,23,42,0.06)] p-2 transition-transform duration-200 hover:-translate-y-0.5 rounded-xl",
      media: isArch ? "rounded-t-[999px] rounded-b-sm" : "rounded-lg",
      body: "pt-3 pb-1 px-1",
      outerStyle,
    };
  }
  if (cardStyle === "bordered") {
    return {
      isGallery: false,
      outer: "bg-[var(--store-surface,#FFFFFF)] border p-2.5 transition-[transform,border-color] duration-200 hover:-translate-y-0.5 rounded-xl",
      media: isArch ? "rounded-t-[999px] rounded-b-lg" : "rounded-lg",
      body: isList ? "py-1 pe-1 flex-1" : "pt-3 pb-1 px-1",
      outerStyle: { borderColor: cardBorderColor || `${primaryColor}35`, ...outerStyle },
    };
  }
  if (cardStyle === "elevated") {
    return {
      isGallery: false,
      outer: "bg-[var(--store-surface,#FFFFFF)] border border-[var(--store-border,#E2E8F0)] p-2.5 shadow-[0_14px_34px_-10px_rgba(15,23,42,0.12)] transition-[transform,opacity] duration-200 hover:-translate-y-1 rounded-2xl",
      media: isArch ? "rounded-t-[999px] rounded-b-lg" : "rounded-xl",
      body: isList ? "py-1 pe-2 flex-1" : "pt-3 pb-1 px-1",
      outerStyle,
    };
  }
  return {
    isGallery: false,
    outer: "bg-[var(--store-surface,#FFFFFF)] border border-[var(--store-border,#E2E8F0)] shadow-2xs transition-[transform,border-color] duration-200 hover:-translate-y-0.5 overflow-hidden p-2.5 rounded-xl",
    media: isArch ? "rounded-t-[999px] rounded-b-lg" : "rounded-lg",
    body: isList ? "py-1 pe-2 flex-1" : "p-3 @3xl/store:p-3.5",
    outerStyle,
  };
}

export function resolveCardPalette(params: {
  theme: CustomPageTheme;
  accentColor: string;
  cardBgColor?: string;
  cardTextColor?: string;
  priceColor?: string;
  badgeBgColor?: string;
  badgeTextColor?: string;
}) {
  const { theme, accentColor, cardBgColor, cardTextColor, priceColor, badgeBgColor, badgeTextColor } = params;
  const effectiveBg = cardBgColor || theme.surfaceColor || theme.canvasColor || DEFAULT_MODERN_THEME.surfaceColor;
  const isDarkSurface = isDarkColor(effectiveBg);
  const primaryColor = accentColor || theme.accentColor || theme.primaryColor || `var(--store-primary, ${DEFAULT_MODERN_THEME.primaryColor})`;
  const titleColor = cardTextColor || theme.textColor || theme.secondaryColor || (isDarkSurface ? "#F8FAFC" : "#141414");
  const mutedColor = isDarkSurface ? "rgba(241, 245, 249, 0.72)" : "rgba(71, 85, 105, 0.92)";
  const dividerColor = isDarkSurface ? "rgba(255, 255, 255, 0.14)" : "rgba(15, 23, 42, 0.08)";
  const resolvedPriceColor = priceColor || theme.priceColor || titleColor;
  const resolvedBadgeBg = badgeBgColor || theme.accentBadgeColor || (isDarkSurface ? "#F8FAFC" : primaryColor);
  const resolvedBadgeText = badgeTextColor || theme.badgeTextColor || readableTextColor(resolvedBadgeBg);
  const buttonBg = theme.buttonColor || primaryColor;
  const buttonText = theme.buttonTextColor || readableTextColor(buttonBg);
  const buttonRadius =
    theme.buttonStyle === "pill" ? "999px" : theme.buttonStyle === "sharp" ? "0px" : theme.borderRadiusPx ? `${Math.min(12, theme.borderRadiusPx)}px` : "var(--store-btn-radius, 8px)";

  return {
    isDarkSurface,
    primaryColor,
    titleColor,
    mutedColor,
    dividerColor,
    resolvedPriceColor,
    resolvedBadgeBg,
    resolvedBadgeText,
    buttonBg,
    buttonText,
    buttonRadius,
  };
}
