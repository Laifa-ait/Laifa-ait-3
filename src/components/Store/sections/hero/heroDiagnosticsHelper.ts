import type { CustomPageTheme, HeroBannerSettings, HeroLayoutModelId } from "../../../../domains/seller/customPage.types";
import { getWcagContrastRatio } from "../../../../pages/Seller/StoreBuilder/utils/storeQualityAuditor";
import { DEFAULT_MODERN_THEME } from "../../../../pages/Seller/StoreBuilder/constants/studioThemeDefaults";

export interface HeroContrastDiagnostics {
  level: "HIGH" | "MEDIUM" | "LOW";
  ratio: number;
  warningMessage: string | null;
  suggestedPatch: Partial<HeroBannerSettings>;
}

export interface HeroTextDensityDiagnostics {
  isDense: boolean;
  warnings: string[];
}

const VALID_MODELS: HeroLayoutModelId[] = ["cinema-full", "editorial-split", "arch-palace", "atelier-collage", "bento-hero"];

function normalizeLayout(val?: unknown): HeroLayoutModelId {
  return typeof val === "string" && VALID_MODELS.includes(val as HeroLayoutModelId) ? (val as HeroLayoutModelId) : "editorial-split";
}

function clampInt(val: unknown, min: number, max: number, fallback: number): number {
  const num = Number(val);
  return Number.isNaN(num) ? fallback : Math.min(max, Math.max(min, Math.round(num)));
}

function parseHexRgb(hex: string | undefined, fallback: [number, number, number]): [number, number, number] {
  if (!hex || typeof hex !== "string") return fallback;
  const clean = hex.trim().replace(/^#/, "");
  if (clean.length === 3 && /^[0-9a-fA-F]{3}$/.test(clean)) {
    return [parseInt(clean[0] + clean[0], 16), parseInt(clean[1] + clean[1], 16), parseInt(clean[2] + clean[2], 16)];
  }
  if (clean.length === 6 && /^[0-9a-fA-F]{6}$/.test(clean)) {
    return [parseInt(clean.slice(0, 2), 16), parseInt(clean.slice(2, 4), 16), parseInt(clean.slice(4, 6), 16)];
  }
  return fallback;
}

function blendHex(fgHex: string, alpha: number, bgHex: string): string {
  const a = Math.min(1, Math.max(0, alpha));
  const [fr, fg, fb] = parseHexRgb(fgHex, [10, 12, 16]);
  const [br, bg, bb] = parseHexRgb(bgHex, [100, 116, 139]);
  const toHex = (c: number) => Math.min(255, Math.max(0, Math.round(c))).toString(16).padStart(2, "0");
  return `#${toHex(fr * a + br * (1 - a))}${toHex(fg * a + bg * (1 - a))}${toHex(fb * a + bb * (1 - a))}`;
}

export function isLightHexColor(hex: string | undefined): boolean {
  const [r, g, b] = parseHexRgb(hex, [15, 23, 42]);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.58;
}

function evalSurfaceContrast(surfaceHex: string, fgHex: string, label: string): HeroContrastDiagnostics {
  const ratio = getWcagContrastRatio(surfaceHex, fgHex);
  if (ratio < 3.5) {
    const bestTitle = getWcagContrastRatio(surfaceHex, "#111827") >= getWcagContrastRatio(surfaceHex, "#FFFFFF") ? "#111827" : "#FFFFFF";
    return {
      level: "LOW", ratio,
      warningMessage: `Le texte manque de contraste ${label} (${ratio.toFixed(1)}:1).`,
      suggestedPatch: { titleColor: bestTitle, subtitleColor: bestTitle === "#111827" ? "#3F3F46" : "#F4F4F5" },
    };
  }
  return { level: ratio >= 4.5 ? "HIGH" : "MEDIUM", ratio, warningMessage: null, suggestedPatch: {} };
}

export function computeHeroContrastDiagnostics(
  raw: Partial<HeroBannerSettings>,
  theme?: Partial<CustomPageTheme>
): HeroContrastDiagnostics {
  if (raw.hideAllText) return { level: "HIGH", ratio: 21, warningMessage: null, suggestedPatch: {} };

  const layout = normalizeLayout(raw.heroLayout);
  const hasPhoto = Boolean((raw.imageUrl || raw.backgroundImage || "").trim());
  const themeSurface = theme?.surfaceColor || DEFAULT_MODERN_THEME.surfaceColor || "#FFFFFF";
  const themeCanvas = theme?.canvasColor || DEFAULT_MODERN_THEME.canvasColor || "#F8FAFC";
  const themeTitle = theme?.secondaryColor || DEFAULT_MODERN_THEME.secondaryColor || "#0F172A";
  const solidDefaultBg = layout === "arch-palace" ? themeCanvas : themeSurface;

  const tf = raw.textFrame;
  const isGalleryDocked = layout === "atelier-collage" && (tf?.placement === "docked-below" || tf?.placement === "docked-above");
  const hasActiveTextCard =
    (layout === "cinema-full" && tf?.enabled === true) ||
    (layout === "atelier-collage" && !isGalleryDocked && tf?.enabled !== false);

  if (hasActiveTextCard) {
    const cardOpacity = clampInt(tf?.opacity, 0, 100, layout === "atelier-collage" ? 92 : 85);
    if (cardOpacity >= 35) {
      const cardBg = tf?.bgColor || (layout === "atelier-collage" ? raw.bannerBgColor || themeSurface : "#0F172A");
      const effectiveCardBg = blendHex(cardBg, cardOpacity / 100, "#64748B");
      const fg = raw.titleColor || (layout === "cinema-full" ? "#FFFFFF" : themeTitle);
      return evalSurfaceContrast(effectiveCardBg, fg, "dans son cadre");
    }
  }

  if (layout === "cinema-full" && hasPhoto) {
    const overlayOpacity = raw.overlayEnabled === false ? 0 : clampInt(raw.overlayOpacity, 0, 80, 0);
    if (overlayOpacity < 30 && raw.textShadow !== "soft" && raw.textShadow !== "strong") {
      return {
        level: "LOW",
        ratio: Number((1.8 + overlayOpacity * 0.05).toFixed(2)),
        warningMessage: "Texte difficile à lire sur cette photo : activez un voile sombre (35% ou plus) pour améliorer le contraste.",
        suggestedPatch: { overlayEnabled: true, overlayColor: "#0A0C10", overlayOpacity: 40, textShadow: "soft", titleColor: "#FFFFFF", subtitleColor: "#F4F4F5" },
      };
    }
    const scrimHex = raw.overlayColor || "#0A0C10";
    const scrimIsLight = isLightHexColor(scrimHex);
    const effectiveAlpha = Math.min(0.95, (overlayOpacity / 100) * 1.15 + 0.18);
    const effectivePhotoSurface = blendHex(scrimHex, effectiveAlpha, scrimIsLight ? "#CBD5E1" : "#525B6B");
    const fg = raw.titleColor || "#FFFFFF";
    const ratio = getWcagContrastRatio(effectivePhotoSurface, fg);
    if (ratio < 3.5) {
      const bestTitle = scrimIsLight ? "#0F172A" : "#FFFFFF";
      return {
        level: "LOW", ratio,
        warningMessage: `Le texte manque de contraste sur le voile photo (${ratio.toFixed(1)}:1).`,
        suggestedPatch: {
          overlayEnabled: true, overlayOpacity: Math.max(40, overlayOpacity),
          titleColor: bestTitle, subtitleColor: bestTitle === "#0F172A" ? "#334155" : "#F4F4F5",
        },
      };
    }
    return { level: ratio >= 4.5 ? "HIGH" : "MEDIUM", ratio, warningMessage: null, suggestedPatch: {} };
  }

  const bg = raw.bannerBgColor || solidDefaultBg;
  const fg = raw.titleColor || (layout === "cinema-full" && !raw.bannerBgColor ? "#FFFFFF" : themeTitle);
  return evalSurfaceContrast(bg, fg, "sur ce fond");
}

export function computeHeroTextDensityDiagnostics(raw: Partial<HeroBannerSettings>): HeroTextDensityDiagnostics {
  if (raw.hideAllText) return { isDense: false, warnings: [] };
  const warnings: string[] = [];
  if ((raw.title || "").trim().length > 65) warnings.push("Titre long (plus de 65 caractères)");
  if ((raw.subtitle || "").trim().length > 140) warnings.push("Texte sous le titre long (plus de 140 caractères)");
  if ((raw.badgeText || "").trim().length > 28) warnings.push("Badge trop long (plus de 28 caractères)");
  return { isDense: warnings.length > 0, warnings };
}

export function buildHeroModelSwitchPatch(
  settings: Record<string, unknown>,
  previousModel: string,
  targetModel: string,
  presetDefaults: Record<string, unknown> | undefined,
  theme?: Partial<CustomPageTheme>
): Record<string, unknown> {
  const patch: Record<string, unknown> = {};
  if (presetDefaults) {
    for (const [k, v] of Object.entries(presetDefaults)) {
      if (settings[k] === undefined) patch[k] = v;
    }
  }
  const themeSurface = theme?.surfaceColor || DEFAULT_MODERN_THEME.surfaceColor || "#FFFFFF";
  const themeCanvas = theme?.canvasColor || DEFAULT_MODERN_THEME.canvasColor || "#F8FAFC";
  const themeTitle = theme?.secondaryColor || DEFAULT_MODERN_THEME.secondaryColor || "#0F172A";
  const themeMuted = theme?.mutedTextColor || DEFAULT_MODERN_THEME.mutedTextColor || "#475569";
  const currentTitle = typeof settings.titleColor === "string" ? settings.titleColor : "";

  const neutralDark = new Set(["#000", "#000000", "#09090B", "#0F172A", "#111827", "#18181B", "#1E293B"]);
  const neutralLight = new Set(["#FFF", "#FFFFFF", "#F8FAFC", "#FAF8F5", "#F4F4F5"]);
  const upperTitle = currentTitle.trim().toUpperCase();

  if (targetModel === "cinema-full") {
    const curOpacity = typeof settings.overlayOpacity === "number" ? settings.overlayOpacity : 0;
    if (curOpacity < 30 || settings.overlayEnabled === false) {
      patch.overlayEnabled = true;
      patch.overlayOpacity = Math.max(35, curOpacity);
    }
    const scrimHex = typeof settings.overlayColor === "string" && settings.overlayColor ? settings.overlayColor : "#0A0C10";
    const scrimIsLight = isLightHexColor(scrimHex);
    if (!upperTitle || (!scrimIsLight && neutralDark.has(upperTitle)) || (scrimIsLight && neutralLight.has(upperTitle))) {
      patch.titleColor = scrimIsLight ? "#0F172A" : "#FFFFFF";
      patch.subtitleColor = scrimIsLight ? "#334155" : "#F4F4F5";
    }
    if (!settings.bannerFloating && presetDefaults?.containerMode) patch.containerMode = presetDefaults.containerMode;
  } else {
    const targetBg = (typeof settings.bannerBgColor === "string" && settings.bannerBgColor) || (targetModel === "arch-palace" ? themeCanvas : themeSurface);
    const bgIsLight = isLightHexColor(targetBg);
    if (bgIsLight && neutralLight.has(upperTitle)) {
      patch.titleColor = themeTitle;
      patch.subtitleColor = themeMuted;
    } else if (!bgIsLight && neutralDark.has(upperTitle)) {
      patch.titleColor = "#FFFFFF";
      patch.subtitleColor = "#E2E8F0";
    }
    if (previousModel === "cinema-full") {
      if (presetDefaults?.containerMode) patch.containerMode = presetDefaults.containerMode;
      if (settings.borderRadiusPx === 0 && typeof presetDefaults?.borderRadiusPx === "number") {
        patch.borderRadiusPx = presetDefaults.borderRadiusPx;
      }
    }
  }
  return patch;
}
