import type { CustomPageSection, CustomPageTheme } from "../../../../domains/seller/customPage.types";
import { getContrastRatio, isValidThemeColor } from "../../../../components/Store/sections/themeColorUtils";
import { resolveUnifiedThemePreset } from "../constants/unifiedThemePresets";
import { DEFAULT_MODERN_THEME } from "../constants/studioThemeDefaults";

export interface LocalContrastViolation {
  source: "section" | "puck";
  targetId: string;
  pairLabel: string;
  foreground: string;
  background: string;
  ratio: number;
  minRatio: number;
}

const ARABIC_OR_GENERIC_FONTS = new Set([
  "ibm plex sans arabic",
  "cairo",
  "tajawal",
  "amiri",
  "almarai",
  "reem kufi",
  "aref ruqaa",
  "sans-serif",
  "serif",
  "system-ui",
  "ui-sans-serif",
  "monospace",
  "inherit",
]);

const PUCK_SLOT_KEYS = ["children", "columnOne", "columnTwo", "columnThree"] as const;

export function collectPuckNodeTypes(puckData?: Record<string, unknown> | null): Set<string> {
  const types = new Set<string>();
  const walk = (nodes: unknown, depth: number): void => {
    if (!Array.isArray(nodes) || depth > 8) return;
    nodes.forEach((n) => {
      if (!n || typeof n !== "object") return;
      const obj = n as { type?: unknown; props?: Record<string, unknown> };
      if (typeof obj.type === "string") types.add(obj.type);
      PUCK_SLOT_KEYS.forEach((k) => walk(obj.props?.[k], depth + 1));
    });
  };
  walk(puckData?.content, 0);
  return types;
}

export function resolveAuditableColor(
  rawColor: unknown,
  theme: CustomPageTheme
): string | null {
  if (typeof rawColor !== "string") return null;
  const trimmed = rawColor.trim();
  if (!trimmed) return null;

  if (/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(trimmed)) {
    return trimmed;
  }

  const varMatch = trimmed.match(/^var\(\s*(--store-[a-z0-9-]+)/i);
  if (varMatch) {
    const token = varMatch[1].toLowerCase();
    const preset = resolveUnifiedThemePreset(theme);
    const tokenMap: Record<string, string | undefined> = {
      "--store-canvas": theme.canvasColor || preset.bg60,
      "--store-surface": theme.surfaceColor || preset.surface30,
      "--store-primary": theme.primaryColor || preset.accent10,
      "--store-secondary": theme.secondaryColor || preset.ink,
      "--store-accent": theme.accentColor || preset.accent10,
      "--store-text": theme.textColor || theme.secondaryColor || preset.ink,
      "--store-muted-text": theme.mutedTextColor || preset.muted,
      "--store-btn-bg": theme.buttonColor || theme.primaryColor,
      "--store-btn-text": theme.buttonTextColor,
      "--store-badge-bg": theme.accentBadgeColor || theme.accentColor || theme.primaryColor,
      "--store-badge-text": theme.badgeTextColor,
      "--store-scheme-light-bg": preset.schemes.light.bg,
      "--store-scheme-light-ink": preset.schemes.light.ink,
      "--store-scheme-light-muted": preset.schemes.light.muted,
      "--store-scheme-light-accent": preset.schemes.light.accent,
      "--store-scheme-light-accent-text": preset.schemes.light.accentText,
      "--store-scheme-sand-bg": preset.schemes.sand.bg,
      "--store-scheme-sand-ink": preset.schemes.sand.ink,
      "--store-scheme-sand-muted": preset.schemes.sand.muted,
      "--store-scheme-sand-accent": preset.schemes.sand.accent,
      "--store-scheme-sand-accent-text": preset.schemes.sand.accentText,
      "--store-scheme-dark-bg": preset.schemes.dark.bg,
      "--store-scheme-dark-ink": preset.schemes.dark.ink,
      "--store-scheme-dark-muted": preset.schemes.dark.muted,
      "--store-scheme-dark-accent": preset.schemes.dark.accent,
      "--store-scheme-dark-accent-text": preset.schemes.dark.accentText,
    };
    const resolved = tokenMap[token];
    if (resolved && isValidThemeColor(resolved)) return resolved;
    const fallbackMatch = trimmed.match(/#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b/);
    return fallbackMatch ? fallbackMatch[0] : null;
  }

  return null;
}

function checkPair(
  violations: LocalContrastViolation[],
  source: "section" | "puck",
  targetId: string,
  pairLabel: string,
  rawFg: unknown,
  rawBg: unknown,
  minRatio: number,
  theme: CustomPageTheme
): void {
  const fg = resolveAuditableColor(rawFg, theme);
  const bg = resolveAuditableColor(rawBg, theme);
  if (!fg || !bg) return;
  const ratio = getContrastRatio(fg, bg);
  if (ratio > 0 && ratio < minRatio) {
    violations.push({ source, targetId, pairLabel, foreground: fg, background: bg, ratio, minRatio });
  }
}

export function auditLocalSectionOverrides(
  visibleSections: CustomPageSection[],
  theme: CustomPageTheme
): LocalContrastViolation[] {
  const violations: LocalContrastViolation[] = [];
  const defaultCanvas = theme.canvasColor || DEFAULT_MODERN_THEME.canvasColor;
  const defaultText = theme.textColor || theme.secondaryColor || DEFAULT_MODERN_THEME.secondaryColor;

  for (const sec of visibleSections) {
    const st = (sec.styles || {}) as Record<string, unknown>;
    const se = (sec.settings || {}) as Record<string, unknown>;
    const bgCandidate = st.backgroundColor ?? se.bannerBgColor ?? defaultCanvas;
    const hasLocalBg = Boolean(st.backgroundColor || se.bannerBgColor);

    if (st.headingColor || se.titleColor || hasLocalBg) {
      checkPair(
        violations, "section", sec.id, `${sec.title || sec.type} (titre/fond)`,
        st.headingColor ?? se.titleColor ?? defaultText, bgCandidate, 4.5, theme
      );
    }
    if (st.textColor || hasLocalBg) {
      checkPair(
        violations, "section", sec.id, `${sec.title || sec.type} (texte/fond)`,
        st.textColor ?? defaultText, bgCandidate, 4.5, theme
      );
    }
    if (st.buttonBgColor || st.buttonTextColor || se.ctaBgColor || se.ctaTextColor) {
      checkPair(
        violations, "section", sec.id, `${sec.title || sec.type} (bouton CTA)`,
        st.buttonTextColor ?? se.ctaTextColor ?? theme.buttonTextColor ?? "#FFFFFF",
        st.buttonBgColor ?? se.ctaBgColor ?? theme.buttonColor ?? theme.primaryColor,
        4.5, theme
      );
    }
    if (st.badgeBgColor || st.badgeTextColor || se.badgeBgColor || se.badgeTextColor) {
      checkPair(
        violations, "section", sec.id, `${sec.title || sec.type} (badge)`,
        st.badgeTextColor ?? se.badgeTextColor ?? theme.badgeTextColor ?? "#FFFFFF",
        st.badgeBgColor ?? se.badgeBgColor ?? theme.accentBadgeColor ?? theme.primaryColor,
        3.0, theme
      );
    }
  }
  return violations;
}

interface PuckAuditNode {
  type?: unknown;
  props?: Record<string, unknown>;
}

function walkPuckNodes(
  nodes: unknown[],
  inheritedBg: string,
  theme: CustomPageTheme,
  violations: LocalContrastViolation[],
  depth = 0
): void {
  if (depth > 6) return;
  for (const rawNode of nodes) {
    if (!rawNode || typeof rawNode !== "object") continue;
    const node = rawNode as PuckAuditNode;
    const type = typeof node.type === "string" ? node.type : "";
    const props = node.props || {};
    const id = typeof props.id === "string" && props.id.trim() ? props.id.trim() : `${type}_${depth}`;

    let currentBg = inheritedBg;
    if (type === "SectionContainer") {
      const resolvedBg = resolveAuditableColor(props.backgroundColor, theme);
      if (resolvedBg) currentBg = resolvedBg;
      if (props.backgroundColor && props.textColor) {
        checkPair(violations, "puck", id, "SectionContainer (texte/fond)", props.textColor, currentBg, 4.5, theme);
      }
    } else if (type === "RichEditorialText") {
      if (props.accentColor) {
        checkPair(violations, "puck", id, "RichEditorialText (accent/fond)", props.accentColor, currentBg, 3.0, theme);
      }
      if (props.textColor) {
        checkPair(violations, "puck", id, "RichEditorialText (texte/fond)", props.textColor, currentBg, 4.5, theme);
      }
    }

    for (const slotKey of PUCK_SLOT_KEYS) {
      const slotVal = props[slotKey];
      if (Array.isArray(slotVal)) walkPuckNodes(slotVal, currentBg, theme, violations, depth + 1);
    }
  }
}

export function auditPuckBlocksContrast(
  puckData: Record<string, unknown> | null | undefined,
  theme: CustomPageTheme
): LocalContrastViolation[] {
  const content = puckData?.content;
  if (!Array.isArray(content) || content.length === 0) return [];
  const violations: LocalContrastViolation[] = [];
  const baseBg = theme.canvasColor || DEFAULT_MODERN_THEME.canvasColor;
  walkPuckNodes(content, baseBg, theme, violations, 0);
  return violations;
}

export function countDistinctLatinFontFamilies(theme: CustomPageTheme): number {
  const rawList = [theme.headingFontFamily, theme.bodyFontFamily, theme.fontFamily]
    .filter((v): v is string => typeof v === "string" && v.trim().length > 0);
  const latin = new Set<string>();
  for (const raw of rawList) {
    for (const part of raw.split(",")) {
      const cleaned = part.replace(/['"]/g, "").trim().toLowerCase();
      if (cleaned && !ARABIC_OR_GENERIC_FONTS.has(cleaned)) latin.add(cleaned);
    }
  }
  return latin.size;
}

export function hasFlatConsecutiveBackgrounds(
  visibleSections: CustomPageSection[],
  theme: CustomPageTheme
): boolean {
  const body = visibleSections.filter(
    (s) => s.type !== "hero_banner" && s.type !== "contact_footer" && s.type !== "return_policy"
  );
  if (body.length < 4) return false;
  const fallback = theme.canvasColor || DEFAULT_MODERN_THEME.canvasColor;
  const resolved = body.map((s) => (resolveAuditableColor(s.styles?.backgroundColor, theme) || fallback).toLowerCase());
  return resolved.every((bg) => bg === resolved[0]);
}
