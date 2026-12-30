import { useEffect, useState } from "react";
import type {
  CustomPageSection,
  CustomPageSectionStyles,
  CustomPageSectionType,
  CustomPageTheme,
} from "../../../domains/seller/customPage.types";

export type StudioViewportDevice = "desktop" | "tablet" | "mobile";

export const KNOWN_STUDIO_SECTION_TYPES: ReadonlySet<CustomPageSectionType> = new Set<CustomPageSectionType>([
  "hero_banner",
  "promo_carousel",
  "kinetic_marquee",
  "featured_categories",
  "curated_collections",
  "featured_products",
  "new_arrivals",
  "best_sellers",
  "product_grid",
  "brand_story",
  "showcase_video",
  "lookbook_hotspots",
  "editorial_mosaic",
  "verified_reviews",
  "delivery_info",
  "return_policy",
  "faq_accordion",
  "contact_footer",
]);

export function detectWindowViewportDevice(): StudioViewportDevice {
  if (typeof window === "undefined") return "desktop";
  const w = window.innerWidth || 1280;
  if (w < 768) return "mobile";
  if (w < 1024) return "tablet";
  return "desktop";
}

export function useStorefrontViewport(explicitViewport?: StudioViewportDevice): StudioViewportDevice {
  const [detected, setDetected] = useState<StudioViewportDevice>(() =>
    explicitViewport ?? detectWindowViewportDevice()
  );

  useEffect(() => {
    if (explicitViewport) {
      setDetected(explicitViewport);
      return;
    }
    const handleResize = () => setDetected(detectWindowViewportDevice());
    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, [explicitViewport]);

  return explicitViewport ?? detected;
}

export interface DeviceResponsiveOverride {
  titleFontSizePx?: number;
  bodyFontSizePx?: number;
  paddingY?: number;
  paddingX?: number;
  textAlignment?: "left" | "center" | "right";
  columns?: 1 | 2 | 3 | 4;
  hidden?: boolean;
}

export interface SectionResponsiveConfig {
  tablet?: DeviceResponsiveOverride;
  mobile?: DeviceResponsiveOverride;
}

export interface ResolvedSectionResponsiveValues {
  titleFontSizePx: number;
  bodyFontSizePx: number;
  paddingY: number;
  paddingX: number;
  textAlignment: "left" | "center" | "right";
  columns: number;
  isHiddenOnViewport: boolean;
  inheritanceSource: {
    titleFontSizePx: StudioViewportDevice;
    bodyFontSizePx: StudioViewportDevice;
    paddingY: StudioViewportDevice;
    paddingX: StudioViewportDevice;
    textAlignment: StudioViewportDevice;
    columns: StudioViewportDevice;
  };
}

function resolveBasePaddingY(
  paddingY?: "sm" | "md" | "lg" | "xl" | number,
  themeSpacingYPx?: number
): number {
  if (typeof paddingY === "number") return paddingY;
  const base = typeof themeSpacingYPx === "number" ? themeSpacingYPx : 32;
  const map: Record<string, number> = {
    sm: Math.max(8, Math.round(base * 0.55)),
    md: base,
    lg: Math.round(base * 1.45),
    xl: Math.round(base * 1.9),
  };
  return map[paddingY || "md"] ?? base;
}

function resolveSource<T>(
  viewport: StudioViewportDevice,
  mobileVal: T | undefined,
  tabletVal: T | undefined
): StudioViewportDevice {
  if (viewport === "mobile") {
    if (mobileVal !== undefined) return "mobile";
    if (tabletVal !== undefined) return "tablet";
    return "desktop";
  }
  if (viewport === "tablet") return tabletVal !== undefined ? "tablet" : "desktop";
  return "desktop";
}

function resolveHeroTokenTitlePx(token: unknown, viewport: StudioViewportDevice): number {
  const t = token === "sm" || token === "md" || token === "lg" || token === "xl" ? token : "lg";
  if (viewport === "mobile") return t === "sm" ? 20 : t === "md" ? 24 : t === "xl" ? 32 : 28;
  if (viewport === "tablet") return t === "sm" ? 24 : t === "md" ? 30 : t === "xl" ? 40 : 34;
  return t === "sm" ? 30 : t === "md" ? 36 : t === "xl" ? 52 : 42;
}

export function resolveResponsiveSectionValues(
  section: CustomPageSection,
  theme?: CustomPageTheme,
  viewport: StudioViewportDevice = "desktop"
): ResolvedSectionResponsiveValues {
  const settings = (section.settings || {}) as Record<string, unknown>;
  const styles: CustomPageSectionStyles = section.styles || {};
  const rawResponsive = (settings.responsive || {}) as SectionResponsiveConfig;
  const tablet: DeviceResponsiveOverride = rawResponsive.tablet || {};
  const mobile: DeviceResponsiveOverride = rawResponsive.mobile || {};
  const isHero = section.type === "hero_banner";
  const heroDesk = (isHero ? settings.heroDesktopConfig : undefined) as Record<string, unknown> | undefined;
  const heroTab = (isHero ? settings.heroTabletConfig : undefined) as Record<string, unknown> | undefined;
  const heroMob = (isHero ? settings.heroMobileConfig : undefined) as Record<string, unknown> | undefined;

  const dTitle = isHero
    ? (typeof heroDesk?.titleFontSizePx === "number" ? heroDesk.titleFontSizePx
      : typeof settings.titleFontSizePx === "number" ? settings.titleFontSizePx
      : resolveHeroTokenTitlePx(heroDesk?.titleSize ?? settings.titleSizeDesktop, "desktop"))
    : (typeof settings.titleFontSizePx === "number" ? settings.titleFontSizePx
      : typeof theme?.titleFontSizePx === "number" ? theme.titleFontSizePx : 36);
  const dBody = isHero
    ? (typeof heroDesk?.subtitleFontSizePx === "number" ? heroDesk.subtitleFontSizePx
      : typeof settings.subtitleFontSizePx === "number" ? settings.subtitleFontSizePx
      : typeof settings.bodyFontSizePx === "number" ? settings.bodyFontSizePx
      : typeof theme?.bodyFontSizePx === "number" ? theme.bodyFontSizePx : 16)
    : (typeof settings.bodyFontSizePx === "number" ? settings.bodyFontSizePx
      : typeof theme?.bodyFontSizePx === "number" ? theme.bodyFontSizePx : 15);
  const dPadY = resolveBasePaddingY(styles.paddingY, theme?.spacingYPx);
  const dPadX = typeof styles.paddingX === "number" ? styles.paddingX : 20;
  const rawDeskAlign = isHero ? (heroDesk?.textAlign ?? settings.textAlignment) : settings.textAlignment;
  const dAlign: "left" | "center" | "right" =
    rawDeskAlign === "center" || rawDeskAlign === "right" ? rawDeskAlign : "left";
  const dCols = typeof settings.columnsDesktop === "number" ? settings.columnsDesktop : 4;
  const tColsSetting = typeof settings.columnsTablet === "number" ? settings.columnsTablet : undefined;
  const mColsSetting = typeof settings.columnsMobile === "number" ? settings.columnsMobile : undefined;

  const tabTitleOv = tablet.titleFontSizePx ?? (typeof heroTab?.titleFontSizePx === "number" ? heroTab.titleFontSizePx : undefined);
  const mobTitleOv = mobile.titleFontSizePx ?? (typeof heroMob?.titleFontSizePx === "number" ? heroMob.titleFontSizePx : undefined);
  const tabBodyOv = tablet.bodyFontSizePx ?? (typeof heroTab?.subtitleFontSizePx === "number" ? heroTab.subtitleFontSizePx : undefined);
  const mobBodyOv = mobile.bodyFontSizePx ?? (typeof heroMob?.subtitleFontSizePx === "number" ? heroMob.subtitleFontSizePx : undefined);
  const tabAlignOv = tablet.textAlignment ?? (heroTab?.textAlign as "left" | "center" | "right" | undefined);
  const mobAlignOv = mobile.textAlignment ?? (heroMob?.textAlign as "left" | "center" | "right" | undefined);

  const hideOnDesktop = Boolean(settings.hideOnDesktop);
  const hideOnTablet = Boolean(tablet.hidden ?? settings.hideOnTablet ?? false);
  const hideOnMobile = Boolean(mobile.hidden ?? settings.hideOnMobile ?? false);

  const titleFontSizePx =
    viewport === "mobile" ? mobTitleOv ?? tabTitleOv ?? dTitle
    : viewport === "tablet" ? tabTitleOv ?? dTitle : dTitle;
  const bodyFontSizePx =
    viewport === "mobile" ? mobBodyOv ?? tabBodyOv ?? dBody
    : viewport === "tablet" ? tabBodyOv ?? dBody : dBody;
  const paddingY =
    viewport === "mobile" ? mobile.paddingY ?? tablet.paddingY ?? dPadY
    : viewport === "tablet" ? tablet.paddingY ?? dPadY : dPadY;
  const paddingX =
    viewport === "mobile" ? mobile.paddingX ?? tablet.paddingX ?? dPadX
    : viewport === "tablet" ? tablet.paddingX ?? dPadX : dPadX;
  const textAlignment =
    viewport === "mobile" ? mobAlignOv ?? tabAlignOv ?? dAlign
    : viewport === "tablet" ? tabAlignOv ?? dAlign : dAlign;
  const columns =
    viewport === "mobile"
      ? mobile.columns ?? mColsSetting ?? tablet.columns ?? tColsSetting ?? Math.min(dCols, 2)
      : viewport === "tablet"
      ? tablet.columns ?? tColsSetting ?? Math.min(dCols, 3)
      : dCols;
  const isHiddenOnViewport =
    viewport === "mobile" ? hideOnMobile : viewport === "tablet" ? hideOnTablet : hideOnDesktop;

  return {
    titleFontSizePx, bodyFontSizePx, paddingY, paddingX, textAlignment, columns, isHiddenOnViewport,
    inheritanceSource: {
      titleFontSizePx: resolveSource(viewport, mobTitleOv, tabTitleOv),
      bodyFontSizePx: resolveSource(viewport, mobBodyOv, tabBodyOv),
      paddingY: resolveSource(viewport, mobile.paddingY, tablet.paddingY),
      paddingX: resolveSource(viewport, mobile.paddingX, tablet.paddingX),
      textAlignment: resolveSource(viewport, mobAlignOv, tabAlignOv),
      columns: resolveSource(viewport, mobile.columns ?? mColsSetting, tablet.columns ?? tColsSetting),
    },
  };
}

export const ALLOWED_CONTROLLED_CSS_CLASSES = new Set<string>([
  "olmart-card-elevated",
  "olmart-border-subtle",
  "olmart-glass-panel",
  "olmart-editorial-frame",
  "shadow-sm",
  "shadow-md",
  "shadow-lg",
  "shadow-none",
  "rounded-sm",
  "rounded-md",
  "rounded-lg",
  "rounded-xl",
  "rounded-2xl",
  "border",
  "border-0",
  "overflow-hidden",
  "text-balance",
  "text-pretty",
]);

export function sanitizeControlledCssClasses(raw: string): string {
  if (!raw || typeof raw !== "string") return "";
  return raw
    .split(/\s+/)
    .map((tok) => tok.trim())
    .filter((tok) => Boolean(tok) && ALLOWED_CONTROLLED_CSS_CLASSES.has(tok))
    .slice(0, 12)
    .join(" ");
}

export function sanitizeAnchorId(raw: string): string {
  if (!raw || typeof raw !== "string") return "";
  return raw
    .trim().replace(/^#+/, "").toLowerCase()
    .replace(/[^a-z0-9-_]/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "")
    .slice(0, 48);
}

export function isSectionConditionallyVisible(
  settings: Record<string, unknown>,
  availableProductsCount: number,
  nowMs: number = Date.now()
): boolean {
  const rule = (settings.visibilityRule as string) || "always";
  if (rule === "in_stock_only") return availableProductsCount > 0;
  if (rule === "scheduled") {
    const fromStr = settings.visibleFrom as string | undefined;
    const untilStr = settings.visibleUntil as string | undefined;
    if (fromStr && !Number.isNaN(Date.parse(fromStr)) && nowMs < Date.parse(fromStr)) return false;
    if (untilStr && !Number.isNaN(Date.parse(untilStr)) && nowMs > Date.parse(untilStr)) return false;
  }
  return true;
}
