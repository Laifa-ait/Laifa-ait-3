import { describe, expect, it } from "vitest";
import { unwrapCssHexColor } from "../../components/Store/sections/themeColorUtils";
import { hexToRgba } from "../../components/Store/sections/hero/heroVisualEffectsHelper";
import { saveDraftLayoutSchema, sectionStylesSchema } from "../../domains/seller/validators/storeLayout.schema";
import { buildSchemeCssTokenPatch } from "../../pages/Seller/StoreBuilder/constants/unifiedThemePresets";
import { DEFAULT_MODERN_THEME } from "../../pages/Seller/StoreBuilder/constants/studioThemeDefaults";
import { syncHeroSettingsFromStylesPatch } from "../../pages/Seller/StoreBuilder/components/inspector/heroStyleSyncHelper";

const HEX_OR_TRANSPARENT_RE = /^(#([0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})|transparent)$/i;

describe("Surface scheme sync & CSS token unwrapping", () => {
  it("unwrapCssHexColor handles hex, transparent, 1-level and nested var() tokens, and rejects unsafe CSS", () => {
    expect(unwrapCssHexColor("#0B0D11")).toBe("#0B0D11");
    expect(unwrapCssHexColor("#fff")).toBe("#fff");
    expect(unwrapCssHexColor("#0B0D11CC")).toBe("#0B0D11CC");
    expect(unwrapCssHexColor("TRANSPARENT")).toBe("transparent");
    expect(unwrapCssHexColor("var(--store-scheme-dark-bg, #0B0D11)")).toBe("#0B0D11");
    expect(unwrapCssHexColor("var(--store-scheme-sand-bg, var(--store-surface, #FAF8F5))")).toBe("#FAF8F5");
    expect(unwrapCssHexColor("url(javascript:alert(1))")).toBeUndefined();
    expect(unwrapCssHexColor("red")).toBeUndefined();
    expect(unwrapCssHexColor("")).toBeUndefined();
  });

  it("hexToRgba parses CSS var(--store-scheme-..., #hex) accurately without falling back to white", () => {
    expect(hexToRgba("var(--store-scheme-dark-bg, #0B0D11)", 0.85, [255, 255, 255])).toBe("rgba(11, 13, 17, 0.85)");
    expect(hexToRgba("var(--store-scheme-sand-bg, var(--store-surface, #FAF8F5))", 0.5, [0, 0, 0])).toBe(
      "rgba(250, 248, 245, 0.50)"
    );
    expect(hexToRgba("#0a0c10", 0.7)).toBe("rgba(10, 12, 16, 0.70)");
  });

  it.each(["light", "sand", "dark"] as const)(
    "syncHeroSettingsFromStylesPatch unwraps %s scheme tokens and passes saveDraftLayoutSchema",
    (scheme) => {
      const stylePatch = buildSchemeCssTokenPatch(DEFAULT_MODERN_THEME, scheme);
      const nextSettings = syncHeroSettingsFromStylesPatch(
        {
          title: "Silhouettes Architecturées",
          subtitle: "Livraison 24h",
          textFrame: { enabled: true, bgColor: "#FFFFFF" },
        },
        stylePatch
      );

      const unwrappedCtaSettings: Record<string, unknown> = {
        ...nextSettings,
        ctaBgColor: unwrapCssHexColor(stylePatch.buttonBgColor),
        ctaTextColor: unwrapCssHexColor(stylePatch.buttonTextColor),
      };

      const colorFields = [
        unwrappedCtaSettings.bannerBgColor,
        unwrappedCtaSettings.titleColor,
        unwrappedCtaSettings.subtitleColor,
        unwrappedCtaSettings.ctaBgColor,
        unwrappedCtaSettings.ctaTextColor,
        (unwrappedCtaSettings.textFrame as { bgColor?: string }).bgColor,
      ];

      for (const value of colorFields) {
        expect(typeof value).toBe("string");
        expect(String(value)).not.toContain("var(");
        expect(String(value)).toMatch(HEX_OR_TRANSPARENT_RE);
      }

      const parsed = saveDraftLayoutSchema.safeParse({
        sections: [
          {
            id: "sec_hero_test",
            type: "hero_banner",
            order: 0,
            isVisible: true,
            styles: stylePatch,
            settings: unwrappedCtaSettings,
          },
        ],
      });

      expect(parsed.success).toBe(true);
    }
  );

  it("syncHeroSettingsFromStylesPatch clears hero overrides when switching back to inherit", () => {
    const stylePatch = buildSchemeCssTokenPatch(DEFAULT_MODERN_THEME, "inherit");
    const nextSettings = syncHeroSettingsFromStylesPatch(
      {
        title: "Silhouettes",
        titleColor: "#FAF8F5",
        subtitleColor: "#CBD5E1",
        bannerBgColor: "#0B0D11",
        textFrame: { enabled: true, bgColor: "#0B0D11" },
      },
      stylePatch
    );

    expect(nextSettings.titleColor).toBeUndefined();
    expect(nextSettings.subtitleColor).toBeUndefined();
    expect(nextSettings.bannerBgColor).toBeUndefined();
    expect((nextSettings.textFrame as { bgColor?: string }).bgColor).toBeUndefined();
  });

  it("sectionStylesSchema accepts allowlisted var(--store-scheme-...) tokens and rejects unsafe values", () => {
    expect(
      sectionStylesSchema.safeParse({
        backgroundColor: "var(--store-scheme-dark-bg, #0B0D11)",
        textColor: "var(--store-scheme-dark-ink, #FAF8F5)",
      }).success
    ).toBe(true);

    expect(
      sectionStylesSchema.safeParse({
        backgroundColor: "var(--store-scheme-sand-bg, var(--store-surface, #FAF8F5))",
        textColor: "var(--store-scheme-sand-ink, var(--store-ink, #0F172A))",
      }).success
    ).toBe(true);

    expect(
      sectionStylesSchema.safeParse({
        backgroundColor: "var(--evil, #000000)",
      }).success
    ).toBe(false);

    expect(
      sectionStylesSchema.safeParse({
        backgroundColor: "var(--store-scheme-dark-bg, #0B0D11))",
      }).success
    ).toBe(false);

    expect(
      sectionStylesSchema.safeParse({
        backgroundColor: "url(javascript:alert(1))",
      }).success
    ).toBe(false);

    expect(
      saveDraftLayoutSchema.safeParse({
        sections: [
          {
            id: "sec_hero_bad",
            type: "hero_banner",
            order: 0,
            isVisible: true,
            settings: { titleColor: "var(--store-scheme-dark-ink, #FAF8F5)" },
          },
        ],
      }).success
    ).toBe(false);
  });
});
