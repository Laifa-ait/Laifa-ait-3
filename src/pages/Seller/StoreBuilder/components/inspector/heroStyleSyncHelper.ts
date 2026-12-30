import type { CustomPageSectionStyles } from "../../../../../domains/seller/customPage.types";
import { isLightHexColor } from "../../../../../components/Store/sections/hero/heroDiagnosticsHelper";
import { resolveHeroRenderEngine } from "../../../../../components/Store/sections/hero/heroLayoutModels";
import { unwrapCssHexColor } from "../../../../../components/Store/sections/themeColorUtils";

function radiusTokenToPx(radius?: string): number | undefined {
  if (radius === "none") return 0;
  if (radius === "sm") return 12;
  if (radius === "md") return 24;
  if (radius === "lg" || radius === "full") return 40;
  return undefined;
}

function radiusPxToToken(px: unknown): CustomPageSectionStyles["borderRadius"] | undefined {
  if (typeof px !== "number" || Number.isNaN(px)) return undefined;
  if (px <= 0) return "none";
  if (px <= 14) return "sm";
  if (px <= 28) return "md";
  return "lg";
}

function mapFrameShapeToArchShape(frameShape?: string): string | undefined {
  if (!frameShape) return undefined;
  if (frameShape === "pill") return "capsule";
  if (frameShape === "cut-corners" || frameShape === "diamond" || frameShape === "chamfered-tech") {
    return "asymmetric-leaf";
  }
  if (frameShape === "sharp-couture" || frameShape === "architectural-sharp") {
    return "floating-frame";
  }
  return "roman-arch";
}

export function syncHeroStylesFromSettingsPatch(
  currentStyles: CustomPageSectionStyles = {},
  patch: Record<string, unknown>
): CustomPageSectionStyles {
  const nextStyles: CustomPageSectionStyles = { ...currentStyles };
  if ("containerMode" in patch) {
    if (patch.containerMode === "full") {
      nextStyles.containerWidth = "full";
      nextStyles.floatingCard = false;
      nextStyles.paddingX = 0;
    } else {
      if (nextStyles.containerWidth === "full" || !nextStyles.containerWidth) {
        nextStyles.containerWidth = "contained";
      }
      if (nextStyles.paddingX === 0) nextStyles.paddingX = undefined;
    }
  }
  if ("bannerFloating" in patch) {
    nextStyles.floatingCard = Boolean(patch.bannerFloating);
  }
  if ("archShape" in patch && patch.archShape) nextStyles.frameShape = undefined;
  if ("paletteId" in patch) {
    nextStyles.colorScheme = patch.paletteId ? "custom" : undefined;
    if (!patch.paletteId) nextStyles.textColor = undefined;
  }
  if ("bannerBgColor" in patch) nextStyles.backgroundColor = patch.bannerBgColor as string | undefined;
  if ("bannerBorderColor" in patch) nextStyles.sectionBorderColor = patch.bannerBorderColor as string | undefined;
  if ("bannerBorderWidthPx" in patch) nextStyles.sectionBorderWidthPx = patch.bannerBorderWidthPx as number | undefined;
  if ("titleColor" in patch) {
    nextStyles.headingColor = patch.titleColor as string | undefined;
    if ("paletteId" in patch) nextStyles.textColor = patch.titleColor as string | undefined;
  }
  if ("subtitleColor" in patch) nextStyles.subtitleColor = patch.subtitleColor as string | undefined;
  if ("badgeBgColor" in patch) nextStyles.badgeBgColor = patch.badgeBgColor as string | undefined;
  if ("badgeTextColor" in patch) nextStyles.badgeTextColor = patch.badgeTextColor as string | undefined;
  if ("ctaBgColor" in patch) nextStyles.buttonBgColor = patch.ctaBgColor as string | undefined;
  if ("ctaTextColor" in patch) nextStyles.buttonTextColor = patch.ctaTextColor as string | undefined;
  if ("ctaBorderColor" in patch) nextStyles.buttonBorderColor = patch.ctaBorderColor as string | undefined;
  if ("ctaStyle" in patch) nextStyles.buttonStyle = patch.ctaStyle as CustomPageSectionStyles["buttonStyle"];
  if ("ctaShadow" in patch) nextStyles.buttonShadow = patch.ctaShadow as CustomPageSectionStyles["buttonShadow"];
  if ("ctaBorderRadiusPx" in patch) nextStyles.buttonBorderRadiusPx = patch.ctaBorderRadiusPx as number | undefined;
  if ("ctaBorderWidthPx" in patch) nextStyles.buttonBorderWidthPx = patch.ctaBorderWidthPx as number | undefined;
  if ("ctaShowArrow" in patch) nextStyles.buttonShowArrow = patch.ctaShowArrow as boolean | undefined;
  if ("bannerShadow" in patch) nextStyles.shadow = patch.bannerShadow as CustomPageSectionStyles["shadow"];
  if ("bannerShadowEnabled" in patch) nextStyles.shadowEnabled = patch.bannerShadowEnabled as boolean | undefined;
  if ("bannerShadowColor" in patch) nextStyles.shadowColor = patch.bannerShadowColor as string | undefined;
  if ("overlayColor" in patch) nextStyles.overlayColor = patch.overlayColor as string | undefined;
  if ("borderRadiusPx" in patch) {
    const mapped = radiusPxToToken(patch.borderRadiusPx);
    if (mapped) nextStyles.borderRadius = mapped;
  } else if ("heroDesktopConfig" in patch && patch.heroDesktopConfig && typeof patch.heroDesktopConfig === "object") {
    const deskRadius = (patch.heroDesktopConfig as Record<string, unknown>).borderRadiusPx;
    const mapped = radiusPxToToken(deskRadius);
    if (mapped) nextStyles.borderRadius = mapped;
  }
  if ("useCornerColors" in patch) nextStyles.useCornerColors = Boolean(patch.useCornerColors);
  if ("cornerColorTl" in patch) nextStyles.cornerColorTl = patch.cornerColorTl as string;
  if ("cornerColorTr" in patch) nextStyles.cornerColorTr = patch.cornerColorTr as string;
  if ("cornerColorBr" in patch) nextStyles.cornerColorBr = patch.cornerColorBr as string;
  if ("cornerColorBl" in patch) nextStyles.cornerColorBl = patch.cornerColorBl as string;
  if ("usePerCornerRadius" in patch) nextStyles.usePerCornerRadius = Boolean(patch.usePerCornerRadius);
  if ("borderRadiusTlPx" in patch) nextStyles.borderRadiusTlPx = patch.borderRadiusTlPx as number;
  if ("borderRadiusTrPx" in patch) nextStyles.borderRadiusTrPx = patch.borderRadiusTrPx as number;
  if ("borderRadiusBrPx" in patch) nextStyles.borderRadiusBrPx = patch.borderRadiusBrPx as number;
  if ("borderRadiusBlPx" in patch) nextStyles.borderRadiusBlPx = patch.borderRadiusBlPx as number;
  if ("imageFilterPreset" in patch) nextStyles.imageFilterPreset = patch.imageFilterPreset as CustomPageSectionStyles["imageFilterPreset"];
  if ("imageBrightness" in patch) nextStyles.imageBrightness = patch.imageBrightness as number | undefined;
  if ("imageContrast" in patch) nextStyles.imageContrast = patch.imageContrast as number | undefined;
  if ("imageSaturation" in patch) nextStyles.imageSaturation = patch.imageSaturation as number | undefined;
  if ("imageSepia" in patch) nextStyles.imageSepia = patch.imageSepia as number | undefined;
  if ("imageBlurPx" in patch) nextStyles.imageBlurPx = patch.imageBlurPx as number | undefined;
  return nextStyles;
}

export function syncHeroSettingsFromStylesPatch(
  currentSettings: Record<string, unknown>,
  patch: Partial<CustomPageSectionStyles>
): Record<string, unknown> {
  const isPresetSchemeSwitch = "colorScheme" in patch && patch.colorScheme !== "custom";
  const syncedSettings: Record<string, unknown> = { ...currentSettings };
  if (isPresetSchemeSwitch) {
    const isResettingScheme = !patch.colorScheme && !patch.backgroundColor && !patch.textColor;
    const bgHex = unwrapCssHexColor(patch.backgroundColor);
    const headingHex = unwrapCssHexColor(patch.headingColor ?? patch.textColor);
    const subtitleHex = unwrapCssHexColor(patch.subtitleColor ?? patch.textColor);
    Object.assign(syncedSettings, {
      titleColor: isResettingScheme ? undefined : headingHex,
      subtitleColor: isResettingScheme ? undefined : subtitleHex,
      ctaBgColor: undefined,
      ctaTextColor: undefined,
      badgeBgColor: undefined,
      badgeTextColor: undefined,
      secondaryCtaBgColor: undefined,
      secondaryCtaTextColor: undefined,
      bannerBgGradient: "",
      useCornerColors: false,
      paletteId: isResettingScheme ? undefined : "custom",
    });
    if (currentSettings.textFrame && typeof currentSettings.textFrame === "object") {
      syncedSettings.textFrame = {
        ...(currentSettings.textFrame as Record<string, unknown>),
        bgColor: isResettingScheme ? undefined : bgHex,
        gradientColor2: undefined,
        borderColor: undefined,
      };
    }
    if (resolveHeroRenderEngine(currentSettings.heroLayout as string) === "full-bleed") {
      if (isResettingScheme) {
        syncedSettings.overlayColor = undefined;
      } else if (bgHex) {
        const lightScheme = isLightHexColor(bgHex);
        syncedSettings.overlayEnabled = true;
        syncedSettings.overlayColor = lightScheme ? bgHex : "#0A0C10";
        syncedSettings.overlayOpacity = Math.max(45, Number(currentSettings.overlayOpacity) || 45);
      }
    }
  }
  if ("backgroundColor" in patch) {
    syncedSettings.bannerBgColor = unwrapCssHexColor(patch.backgroundColor);
    if (patch.backgroundColor) syncedSettings.bannerBgGradient = "";
  }
  if ("sectionBorderColor" in patch) syncedSettings.bannerBorderColor = unwrapCssHexColor(patch.sectionBorderColor);
  if ("sectionBorderWidthPx" in patch) syncedSettings.bannerBorderWidthPx = patch.sectionBorderWidthPx;
  if ("headingColor" in patch) syncedSettings.titleColor = unwrapCssHexColor(patch.headingColor);
  else if ("textColor" in patch && !isPresetSchemeSwitch) syncedSettings.titleColor = unwrapCssHexColor(patch.textColor);
  if ("subtitleColor" in patch) syncedSettings.subtitleColor = unwrapCssHexColor(patch.subtitleColor);
  if ("badgeBgColor" in patch) syncedSettings.badgeBgColor = unwrapCssHexColor(patch.badgeBgColor);
  if ("badgeTextColor" in patch) syncedSettings.badgeTextColor = unwrapCssHexColor(patch.badgeTextColor);
  if ("buttonBgColor" in patch) syncedSettings.ctaBgColor = unwrapCssHexColor(patch.buttonBgColor);
  if ("buttonTextColor" in patch) syncedSettings.ctaTextColor = unwrapCssHexColor(patch.buttonTextColor);
  if ("buttonBorderColor" in patch) syncedSettings.ctaBorderColor = unwrapCssHexColor(patch.buttonBorderColor);
  if ("buttonStyle" in patch) {
    syncedSettings.ctaStyle = patch.buttonStyle;
    if (!("buttonBorderRadiusPx" in patch)) {
      syncedSettings.ctaBorderRadiusPx =
        patch.buttonStyle === "pill" ? 999 : patch.buttonStyle === "sharp" ? 0 : 8;
    }
    if (!("buttonBorderWidthPx" in patch)) {
      syncedSettings.ctaBorderWidthPx = patch.buttonStyle === "outline" ? 2 : 0;
    }
  }
  if ("buttonShadow" in patch) syncedSettings.ctaShadow = patch.buttonShadow;
  if ("buttonBorderRadiusPx" in patch) syncedSettings.ctaBorderRadiusPx = patch.buttonBorderRadiusPx;
  if ("buttonBorderWidthPx" in patch) syncedSettings.ctaBorderWidthPx = patch.buttonBorderWidthPx;
  if ("buttonShowArrow" in patch) syncedSettings.ctaShowArrow = patch.buttonShowArrow;
  if ("shadow" in patch) {
    syncedSettings.bannerShadow = patch.shadow ?? "none";
    if (!("shadowEnabled" in patch)) {
      syncedSettings.bannerShadowEnabled = Boolean(patch.shadow && patch.shadow !== "none");
    }
  }
  if ("shadowEnabled" in patch) syncedSettings.bannerShadowEnabled = patch.shadowEnabled;
  if ("shadowColor" in patch) syncedSettings.bannerShadowColor = patch.shadowColor;
  if ("overlayColor" in patch) syncedSettings.overlayColor = patch.overlayColor;
  if ("floatingCard" in patch) {
    syncedSettings.bannerFloating = Boolean(patch.floatingCard);
  }
  if ("containerWidth" in patch) {
    const isFull = patch.containerWidth === "full";
    syncedSettings.containerMode = isFull ? "full" : "contained";
    syncedSettings.fullTopWidth = isFull;
    if (isFull) syncedSettings.bannerFloating = false;
  }
  if ("borderRadius" in patch) {
    const nextPx = radiusTokenToPx(patch.borderRadius);
    syncedSettings.borderRadiusPx = nextPx;
    if (nextPx !== undefined) syncedSettings.usePerCornerRadius = false;
    for (const devKey of ["heroDesktopConfig", "heroTabletConfig", "heroMobileConfig"] as const) {
      const existingDev = syncedSettings[devKey];
      if (existingDev && typeof existingDev === "object") {
        syncedSettings[devKey] = { ...(existingDev as Record<string, unknown>), borderRadiusPx: nextPx };
      }
    }
  }
  if ("frameShape" in patch) {
    const mappedArch = mapFrameShapeToArchShape(patch.frameShape);
    if (mappedArch) syncedSettings.archShape = mappedArch;
  }
  if ("useCornerColors" in patch) syncedSettings.useCornerColors = patch.useCornerColors;
  if ("cornerColorTl" in patch) syncedSettings.cornerColorTl = patch.cornerColorTl;
  if ("cornerColorTr" in patch) syncedSettings.cornerColorTr = patch.cornerColorTr;
  if ("cornerColorBr" in patch) syncedSettings.cornerColorBr = patch.cornerColorBr;
  if ("cornerColorBl" in patch) syncedSettings.cornerColorBl = patch.cornerColorBl;
  if ("usePerCornerRadius" in patch) syncedSettings.usePerCornerRadius = patch.usePerCornerRadius;
  if ("borderRadiusTlPx" in patch) syncedSettings.borderRadiusTlPx = patch.borderRadiusTlPx;
  if ("borderRadiusTrPx" in patch) syncedSettings.borderRadiusTrPx = patch.borderRadiusTrPx;
  if ("borderRadiusBrPx" in patch) syncedSettings.borderRadiusBrPx = patch.borderRadiusBrPx;
  if ("borderRadiusBlPx" in patch) syncedSettings.borderRadiusBlPx = patch.borderRadiusBlPx;
  if ("imageFilterPreset" in patch) syncedSettings.imageFilterPreset = patch.imageFilterPreset;
  if ("imageBrightness" in patch) syncedSettings.imageBrightness = patch.imageBrightness;
  if ("imageContrast" in patch) syncedSettings.imageContrast = patch.imageContrast;
  if ("imageSaturation" in patch) syncedSettings.imageSaturation = patch.imageSaturation;
  if ("imageSepia" in patch) syncedSettings.imageSepia = patch.imageSepia;
  if ("imageBlurPx" in patch) syncedSettings.imageBlurPx = patch.imageBlurPx;
  return syncedSettings;
}

export function mergeHeroSettingsPatch(
  currentSettings: Record<string, unknown>,
  patch: Record<string, unknown>
): Record<string, unknown> {
  const nextSettings: Record<string, unknown> = { ...currentSettings, ...patch };
  if ("borderRadiusPx" in patch && !("heroDesktopConfig" in patch)) {
    const existingDesktop = nextSettings.heroDesktopConfig;
    if (existingDesktop && typeof existingDesktop === "object") {
      nextSettings.heroDesktopConfig = {
        ...(existingDesktop as Record<string, unknown>),
        borderRadiusPx: patch.borderRadiusPx,
      };
    }
  }
  return nextSettings;
}
