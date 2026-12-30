// @vitest-environment jsdom
import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { describe, expect, it, vi } from "vitest";
import { buildSafeInstagramHref } from "../../components/Store/sections/contactLinkUtils";
import { validateCinematicDestination } from "../../components/Store/sections/CinematicBanner/cinematicBanner.utils";
import { hexToRgba } from "../../components/Store/sections/promoCarouselStyleUtils";
import { LiveCountdownBanner } from "../../components/Store/sections/LiveCountdownBanner";
import { isValidDirectVideoUrl } from "../../pages/Seller/StoreBuilder/utils/studioMediaValidation";
import { validateThemeHexColors } from "../../pages/Seller/StoreBuilder/utils/studioConfigSanitizers";
import { LOCKED_THEME_PRESET_MAP, resolveActiveLockedThemePreset } from "../../pages/Seller/StoreBuilder/constants/lockedThemePresets";
import { resolveUnifiedThemePreset } from "../../pages/Seller/StoreBuilder/constants/unifiedThemePresets";
import { createModernArchetype } from "../../pages/Seller/StoreBuilder/components/context/archetypeFactory";
import { resolveArabicFontFamily } from "../../components/Store/storeThemeVars";
import { SmartLinkPicker } from "../../pages/Seller/StoreBuilder/components/inspector/controls/SmartLinkPicker";
import { resolveCategoryActiveCols } from "../../components/Store/sections/category/categoryResponsiveHelper";
import type { CustomPageTheme } from "../../domains/seller/customPage.types";

const baseTheme: CustomPageTheme = {
  sector: "mode",
  primaryColor: "#0F172A",
  fontFamily: "'Inter', sans-serif",
};

function renderInDom(node: React.ReactElement) {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);
  act(() => {
    root.render(node);
  });
  return {
    container,
    unmount: () => {
      act(() => root.unmount());
      container.remove();
    },
  };
}

function setNativeInputValue(input: HTMLInputElement, value: string) {
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set;
  setter?.call(input, value);
  input.dispatchEvent(new Event("input", { bubbles: true }));
}

describe("Lots 10A + 10B + 11A + 11B fixes", () => {
  it("restricts buildSafeInstagramHref strictly to instagram.com hosts", () => {
    expect(buildSafeInstagramHref("https://evil.com/fake")).toBeUndefined();
    expect(buildSafeInstagramHref("https://instagram.com/olmart.dz")).toEqual({
      href: "https://instagram.com/olmart.dz",
      label: "@olmart.dz",
    });
    expect(buildSafeInstagramHref("@boutique_dz")).toEqual({
      href: "https://instagram.com/boutique_dz",
      label: "@boutique_dz",
    });
  });

  it("emits valid #rayon:, #product:, and https:// hrefs in CinematicBanner", () => {
    expect(
      validateCinematicDestination({ targetType: "category", targetCategory: "Mode Homme" }).resolvedHref
    ).toBe("#rayon:Mode%20Homme");
    expect(
      validateCinematicDestination({ targetType: "product", targetProductId: "abc/123" }).resolvedHref
    ).toBe("#product:abc%2F123");
    expect(
      validateCinematicDestination({ targetType: "catalog", href: "https://olmart.dz/promo" }).resolvedHref
    ).toBe("https://olmart.dz/promo");
  });

  it("returns transparent instead of near-black for hexToRgba('transparent')", () => {
    expect(hexToRgba("transparent", 0.8)).toBe("transparent");
    expect(hexToRgba("#FFFFFF", 0.5)).toBe("rgba(255, 255, 255, 0.5)");
  });

  it("hides expired LiveCountdownBanner on public storefront (isEditable=false)", () => {
    const pastIso = new Date(Date.now() - 60_000).toISOString();
    const view = renderInDom(
      <LiveCountdownBanner endDate={pastIso} isEditable={false} dir="ltr" />
    );
    expect(view.container.firstChild).toBeNull();
    view.unmount();
  });

  it("requires HTTPS or safe root-relative path in isValidDirectVideoUrl", () => {
    expect(isValidDirectVideoUrl("http://insecure.example/video.mp4")).toBe(false);
    expect(isValidDirectVideoUrl("//evil.example/video.mp4")).toBe(false);
    expect(isValidDirectVideoUrl("https://cdn.example.com/reel.mp4")).toBe(true);
    expect(isValidDirectVideoUrl("/videos/intro.webm")).toBe(true);
  });

  it("refuses to persist javascript: URLs from SmartLinkPicker custom input", () => {
    const onChange = vi.fn();
    const view = renderInDom(
      <SmartLinkPicker value="https://olmart.dz" onChange={onChange} />
    );
    const input = view.container.querySelector('input[aria-label="URL ou ancre personnalisée"]') as HTMLInputElement | null;
    expect(input).not.toBeNull();
    act(() => {
      setNativeInputValue(input!, "javascript:alert(1)");
    });
    expect(onChange).not.toHaveBeenCalled();
    expect(view.container.querySelector('[role="alert"]')).not.toBeNull();
    view.unmount();
  });

  it("allows 1 column on desktop in resolveCategoryActiveCols", () => {
    expect(resolveCategoryActiveCols(1, 1, "desktop", 1, "grid", 4)).toBe(1);
  });

  it("validates all 13 theme hex color keys", () => {
    expect(
      validateThemeHexColors({
        ...baseTheme,
        secondaryColor: "#1E293B",
        accentColor: "#047857",
        buttonColor: "not-a-hex",
      })
    ).toContain("Fond du bouton");
    expect(
      validateThemeHexColors({
        ...baseTheme,
        buttonTextColor: "#FFFFFF",
        priceColor: "#111827",
      })
    ).toBeNull();
  });

  it("uses WCAG AA #047857 for conversion_pro and keeps legacy #059669 detection", () => {
    expect(LOCKED_THEME_PRESET_MAP.conversion_pro.theme.accentColor).toBe("#047857");
    expect(resolveActiveLockedThemePreset({ ...baseTheme, accentColor: "#047857" }).id).toBe("conversion_pro");
    expect(resolveActiveLockedThemePreset({ ...baseTheme, accentColor: "#059669" }).id).toBe("conversion_pro");
    expect(resolveUnifiedThemePreset({ ...baseTheme, accentColor: "#047857" }).id).toBe("conversion_pro");
  });

  it("emits complete readable buttonTextColor for light/gold archetypes and recognizes extended Arabic fonts", () => {
    const arch = createModernArchetype({
      id: "gold-test",
      name: "Gold",
      tagline: "Luxury",
      sector: "mode",
      badge: "Luxe",
      layoutPreviewType: "editorial",
      primary: "#D4AF37",
      secondary: "#111827",
      accent: "#0F172A",
      canvas: "#FFFFFF",
      font: "'Noto Sans Arabic', sans-serif",
      heroTitle: "Gold",
      heroSubtitle: "Sub",
      heroBadge: "New",
      heroVariant: "editorial-split",
      deliveryTitle: "Livraison",
      features: [],
    });
    expect(arch.theme.buttonTextColor).not.toBe("#FFFFFF");
    expect(arch.theme.headingFontFamily).toBe("'Noto Sans Arabic', sans-serif");
    expect(resolveArabicFontFamily(arch.theme)).toBe("Noto Sans Arabic");
    expect(resolveArabicFontFamily({ ...baseTheme, fontFamily: "'Amiri', serif" })).toBe("Amiri");
  });
});
