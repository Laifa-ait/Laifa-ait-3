// @vitest-environment jsdom
import React, { act } from "react";
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { createRoot, type Root } from "react-dom/client";
import type { CustomPageSection, CustomPageTheme } from "../domains/seller/customPage.types";
import {
  UNIFIED_THEME_PRESETS,
  buildSchemeCssTokenPatch,
} from "../pages/Seller/StoreBuilder/constants/unifiedThemePresets";
import {
  buildStoreThemeCssVariables,
  resolveThemeDataAttributes,
} from "../components/Store/storeThemeVars";
import {
  hasFlatConsecutiveBackgrounds,
  resolveAuditableColor,
} from "../pages/Seller/StoreBuilder/utils/storeContrastAuditor";
import { buildStoreQualityReport } from "../pages/Seller/StoreBuilder/utils/storeQualityAuditor";
import { PreviewAuditModal } from "../pages/Seller/StoreBuilder/components/preview/PreviewAuditModal";
import { applyStudioAuditAutoFix } from "../pages/Seller/StoreBuilder/hooks/studioAuditAutoFix";
import { ThemeAdvancedAccordion } from "../pages/Seller/StoreBuilder/components/context/ThemeAdvancedAccordion";
import { OLMART_PUCK_PRESETS_31 } from "../pages/Seller/StoreBuilder/engine/catalog/puckPresets31";
import { isSafePuckCssColor, PUCK_COLOR_PROP_KEYS } from "../security/puckCssColor";
import {
  evaluateImageRatioMismatch,
  resolveObjectPositionCss,
} from "../pages/Seller/StoreBuilder/utils/imageRatioCheck";
import { SectionContentAndTrust } from "../components/Store/sections/SectionContentAndTrust";
import { RichEditorialTextConfig } from "../pages/Seller/StoreBuilder/engine/catalog/editorialComponents";
import { StudioImagePicker } from "../pages/Seller/StoreBuilder/components/inspector/content/StudioImagePicker";
import { useStudioStore } from "../pages/Seller/StoreBuilder/store/useStudioStore";

const collectColorValues = (node: unknown, out: Array<{ key: string; value: string }>) => {
  if (!node || typeof node !== "object") return;
  if (Array.isArray(node)) { node.forEach((item) => collectColorValues(item, out)); return; }
  for (const [k, v] of Object.entries(node as Record<string, unknown>)) {
    if (typeof v === "string" && PUCK_COLOR_PROP_KEYS.has(k) && v.trim()) {
      out.push({ key: k, value: v });
    } else if (v && typeof v === "object") {
      collectColorValues(v, out);
    }
  }
};

describe("Studio Olmart — Phase 4 : Clôture réserves Phase 3, Parité WYSIWYG & Qualité UI", () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
    useStudioStore.getState().setPreviewDir("ltr");
  });

  afterEach(async () => {
    await act(async () => { root.unmount(); });
    container.remove();
  });

  it("1. harmonize-theme nettoie les couleurs hex codées en dur tout en préservant var(--store-scheme-*)", () => {
    const sections: CustomPageSection[] = [
      {
        id: "sec_1", type: "featured_products", title: "Vedettes", isVisible: true, order: 0,
        settings: { titleColor: "#111111", ctaBgColor: "#ff0000" },
        styles: {
          colorScheme: "scheme_2",
          backgroundColor: "var(--store-scheme-sand-bg, #F5F2ED)",
          textColor: "var(--store-scheme-sand-ink, #1A1A1A)",
          buttonBgColor: "#991122",
        },
      },
    ];
    let replaced: CustomPageSection[] = [];
    applyStudioAuditAutoFix("harmonize-theme", {
      sections,
      addSection: vi.fn(),
      onReplaceSections: (next) => { replaced = next; },
      setShowRightSidebar: vi.fn(),
      setNavMode: vi.fn(),
      setMobileColumn: vi.fn(),
    });
    expect(replaced).toHaveLength(1);
    expect(replaced[0].styles?.backgroundColor).toBe("var(--store-scheme-sand-bg, #F5F2ED)");
    expect(replaced[0].styles?.textColor).toBe("var(--store-scheme-sand-ink, #1A1A1A)");
    expect(replaced[0].styles?.buttonBgColor).toBeUndefined();
    expect((replaced[0].settings as Record<string, unknown>).titleColor).toBeUndefined();
    expect((replaced[0].settings as Record<string, unknown>).ctaBgColor).toBeUndefined();
  });

  it("2. PreviewAuditModal transmet puckData et storeQualityAuditor remonte targetSectionId pour un bloc Puck", async () => {
    const theme = UNIFIED_THEME_PRESETS[0].theme;
    const puckData = {
      content: [
        {
          type: "SectionContainer",
          props: { id: "puck_bad_contrast", backgroundColor: "#FFFFFF", textColor: "#EEEEEE", children: [] },
        },
      ],
      root: { props: {} },
    };
    const report = buildStoreQualityReport({ sections: [], puckData, theme, products: [] });
    const contrastCheck = report.checks.find((c) => c.id === "contrast");
    expect(contrastCheck?.targetSectionId).toBe("puck_bad_contrast");
    expect(contrastCheck?.targetLabel).toBe("Inspecter le bloc");

    await act(async () => {
      root.render(
        <PreviewAuditModal isOpen onClose={vi.fn()} sections={[]} puckData={puckData} theme={theme} products={[]} />
      );
    });
    expect(container.textContent).toContain("Inspecter le bloc");
  });

  it("3. Les tokens dynamiques muted/accent/accent-text suivent le changement de thème global", () => {
    const couture = UNIFIED_THEME_PRESETS.find((p) => p.id === "atelier_couture")!;
    const onyx = UNIFIED_THEME_PRESETS.find((p) => p.id === "onyx_luxury")!;
    const patch = buildSchemeCssTokenPatch(couture.theme, "sand");
    expect(patch.subtitleColor).toContain("var(--store-scheme-sand-muted,");
    expect(patch.buttonBgColor).toContain("var(--store-scheme-sand-accent,");
    expect(patch.buttonTextColor).toContain("var(--store-scheme-sand-accent-text,");

    const onyxVars = buildStoreThemeCssVariables(onyx.theme, false, "ltr") as Record<string, string>;
    expect(onyxVars["--store-scheme-sand-muted"]).toBe(onyx.schemes.sand.muted);
    expect(onyxVars["--store-scheme-sand-accent"]).toBe(onyx.schemes.sand.accent);
    expect(onyxVars["--store-scheme-sand-accent-text"]).toBe(onyx.schemes.sand.accentText);
    expect(resolveAuditableColor("var(--store-scheme-sand-accent, #000000)", onyx.theme)).toBe(onyx.schemes.sand.accent);
  });

  it("4. resolveThemeDataAttributes retourne le vrai presetId pour les 8 thèmes officiels", () => {
    expect(UNIFIED_THEME_PRESETS).toHaveLength(8);
    for (const preset of UNIFIED_THEME_PRESETS) {
      const attrs = resolveThemeDataAttributes(preset.theme, false);
      expect(attrs["data-theme"]).toBe(preset.id);
    }
  });

  it("5. Changer une police latine dans ThemeAdvancedAccordion préserve la police arabe active", async () => {
    const onUpdateTheme = vi.fn();
    const theme: CustomPageTheme = {
      ...UNIFIED_THEME_PRESETS[0].theme,
      headingFontFamily: "'Instrument Serif', 'Tajawal', serif",
      bodyFontFamily: "'Manrope', 'Tajawal', sans-serif",
    };
    await act(async () => {
      root.render(<ThemeAdvancedAccordion theme={theme} onUpdateTheme={onUpdateTheme} onErrorChange={vi.fn()} />);
    });
    const headingSelect = container.querySelector('[data-testid="advanced-heading-font-select"]') as HTMLSelectElement;
    expect(headingSelect.value).toBe("'Instrument Serif', serif");
    await act(async () => {
      headingSelect.value = "'Playfair Display', serif";
      headingSelect.dispatchEvent(new Event("change", { bubbles: true }));
    });
    expect(onUpdateTheme).toHaveBeenCalledWith({ headingFontFamily: "'Playfair Display', 'Tajawal', serif" });
  });

  it("6. hasFlatConsecutiveBackgrounds tolère 3 sections consécutives identiques et alerte à partir de 4", () => {
    const theme = UNIFIED_THEME_PRESETS[0].theme;
    const makeSection = (id: string): CustomPageSection => ({
      id, type: "featured_products", title: id, isVisible: true, order: 0, settings: {}, styles: {},
    });
    expect(hasFlatConsecutiveBackgrounds([makeSection("a"), makeSection("b"), makeSection("c")], theme)).toBe(false);
    expect(hasFlatConsecutiveBackgrounds([makeSection("a"), makeSection("b"), makeSection("c"), makeSection("d")], theme)).toBe(true);
  });

  it("7. Les 8 presets multi-colonnes respectent isSafePuckCssColor et n'utilisent aucun hex brut non enveloppé", () => {
    expect(OLMART_PUCK_PRESETS_31).toHaveLength(8);
    for (const preset of OLMART_PUCK_PRESETS_31) {
      const colors: Array<{ key: string; value: string }> = [];
      collectColorValues(preset.buildBlock("test"), colors);
      for (const entry of colors) {
        expect(isSafePuckCssColor(entry.value), `${preset.id}.${entry.key}=${entry.value}`).toBe(true);
        expect(entry.value.trim().startsWith("var(--store-"), `${preset.id}.${entry.key} must use var(--store-*)`).toBe(true);
      }
    }
  });

  it("8. Point focal object-position appliqué sur brand_story et détection du mismatch portrait/paysage", async () => {
    expect(resolveObjectPositionCss("top")).toBe("center top");
    expect(resolveObjectPositionCss("bottom-right")).toBe("right bottom");
    const mismatch = evaluateImageRatioMismatch(800, 1400, 16 / 9);
    expect(mismatch.hasMismatch).toBe(true);
    expect(mismatch.message).toContain("portrait");
    expect(evaluateImageRatioMismatch(1600, 900, 16 / 9).hasMismatch).toBe(false);

    const story: CustomPageSection = {
      id: "sec_story", type: "brand_story", title: "Histoire", isVisible: true, order: 0,
      settings: { heading: "Atelier", imageUrl: "https://example.com/atelier.jpg", mediaFocalPosition: "top-left" },
      styles: {},
    };
    await act(async () => {
      root.render(<SectionContentAndTrust section={story} theme={UNIFIED_THEME_PRESETS[0].theme} />);
    });
    const img = container.querySelector('[data-testid="brand-story-image"]') as HTMLImageElement;
    expect(img.style.objectPosition).toBe("left top");
  });

  it("9. RichEditorialText tolère un kicker ReactNode émis par Puck contentEditable sans TypeError", async () => {
    const view = RichEditorialTextConfig.render({
      id: "ed_reactnode",
      kicker: <span>Sur-titre éditable</span> as unknown as string,
      heading: "Collection",
      body: "<p>Contenu</p>",
      ctaLabel: "Voir",
      ctaUrl: "#catalogue",
      puck: { isEditing: true, dragRef: null, renderDropZone: () => null, metadata: {} },
    } as never);
    await act(async () => { root.render(view as React.ReactElement); });
    expect(container.textContent).toContain("Sur-titre éditable");
  });

  it("10. StudioImagePicker réinitialise ratioWarning lors du retrait ou remplacement d'image", async () => {
    const onChange = vi.fn();
    const renderPicker = (value: string) => (
      <StudioImagePicker label="Hero" value={value} onChange={onChange} expectedAspectRatio={16 / 9} />
    );
    await act(async () => { root.render(renderPicker("https://example.com/portrait.jpg")); });
    const img = container.querySelector("img")!;
    Object.defineProperty(img, "naturalWidth", { value: 600, configurable: true });
    Object.defineProperty(img, "naturalHeight", { value: 1200, configurable: true });
    await act(async () => { img.dispatchEvent(new Event("load")); });
    expect(container.querySelector('[data-testid="image-picker-ratio-warning"]')).not.toBeNull();
    const removeBtn = Array.from(container.querySelectorAll("button")).find((b) => b.textContent?.includes("Retirer"))!;
    await act(async () => { removeBtn.click(); });
    expect(onChange).toHaveBeenCalledWith("");
    expect(container.querySelector('[data-testid="image-picker-ratio-warning"]')).toBeNull();
  });
});
