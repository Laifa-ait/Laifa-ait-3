// @vitest-environment jsdom
import React, { act } from "react";
import { createRoot, Root } from "react-dom/client";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { CustomPageSection, SellerStoreConfig } from "../domains/seller/customPage.types";
import { UNIFIED_THEME_PRESETS } from "../pages/Seller/StoreBuilder/constants/unifiedThemePresets";
import { DEFAULT_MODERN_THEME } from "../pages/Seller/StoreBuilder/constants/studioThemeDefaults";
import {
  GOOGLE_FONT_SPEC_MAP,
  buildStoreThemeCssVariables,
} from "../components/Store/useStoreFontLoader";
import { getContrastRatio } from "../components/Store/sections/themeColorUtils";
import { mergeOlmartSectionsIntoPuckData } from "../pages/Seller/StoreBuilder/engine/puck.merge";
import { ThemeColorField } from "../pages/Seller/StoreBuilder/engine/fields/ThemeColorField";
import { PuckStoreRuntimeProvider } from "../pages/Seller/StoreBuilder/engine/puck.runtimeContext";
import { LiveCanvasPreview } from "../pages/Seller/StoreBuilder/components/LiveCanvasPreview";
import { applyAutoSectionRhythm } from "../pages/Seller/StoreBuilder/utils/sectionRhythmHelper";
import { buildStoreQualityReport } from "../pages/Seller/StoreBuilder/utils/storeQualityAuditor";
import { StudioWorkspace } from "../pages/Seller/StoreBuilder/StudioWorkspace";
import type { OlmartPuckData } from "../pages/Seller/StoreBuilder/engine/puck.types";
import { OLMART_PUCK_SCHEMA_VERSION, OLMART_STUDIO_VERSION } from "../pages/Seller/StoreBuilder/engine/puck.types";

const mountedRoots: Array<{ root: Root; container: HTMLDivElement }> = [];

function mount(ui: React.ReactElement): HTMLDivElement {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);
  mountedRoots.push({ root, container });
  act(() => {
    root.render(<MemoryRouter>{ui}</MemoryRouter>);
  });
  return container;
}

afterEach(() => {
  while (mountedRoots.length > 0) {
    const entry = mountedRoots.pop()!;
    act(() => {
      entry.root.unmount();
    });
    entry.container.remove();
  }
});

describe("Studio Vendeur Olmart — Phase 3 : Design System Unifié, RTL Arabe & Audit Local", () => {
  it("1. Calques masque la liste plate SectionCard dès qu'un bloc structurel Puck est présent", async () => {
    const storeConfig: SellerStoreConfig = {
      sellerId: "seller_p3",
      shopName: "Maison Phase 3",
      shopSlug: "maison-phase-3",
      wilaya: "Alger",
      theme: UNIFIED_THEME_PRESETS[0].theme,
      updatedAt: "2026-12-25T00:00:00.000Z",
    };
    const sections: CustomPageSection[] = [
      { id: "hero_p3", type: "hero_banner", title: "Hero", settings: { title: "Bienvenue" }, isVisible: true, order: 0 },
    ];
    const dom = mount(
      <StudioWorkspace
        saveStatus="saved"
        storeConfig={storeConfig}
        sections={sections}
        products={[]}
        selectedSectionId="hero_p3"
        setSelectedSectionId={vi.fn()}
        addSection={vi.fn()}
        updateSection={vi.fn()}
        reorderSections={vi.fn()}
        deleteSection={vi.fn()}
        toggleVisibility={vi.fn()}
        saveStoreConfig={vi.fn().mockResolvedValue(undefined)}
        publishStudio={vi.fn().mockResolvedValue(true)}
      />
    );

    const calquesBtn = dom.querySelector('[data-testid="tree-tab-sections-btn"]') as HTMLButtonElement;
    const ajouterBtn = dom.querySelector('[data-testid="tree-tab-puck-blocks-btn"]') as HTMLButtonElement;
    expect(dom.querySelector('[data-testid="tree-flat-sections-list"]')).not.toBeNull();
    await act(async () => { ajouterBtn.click(); await new Promise((r) => setTimeout(r, 0)); });
    let spacerBtn: HTMLButtonElement | null = null;
    for (let i = 0; i < 40 && !spacerBtn; i += 1) {
      await act(async () => { await new Promise((r) => setTimeout(r, 15)); });
      spacerBtn = dom.querySelector('[data-testid="puck-quick-insert-SpacerBlock"]') as HTMLButtonElement | null;
    }
    expect(spacerBtn).not.toBeNull();
    await act(async () => { spacerBtn!.click(); await new Promise((r) => setTimeout(r, 0)); });
    await act(async () => { calquesBtn.click(); await new Promise((r) => setTimeout(r, 0)); });
    expect(dom.querySelector('[data-testid="unified-puck-layers-section"]')).not.toBeNull();
    expect(dom.querySelector('[data-testid="tree-flat-sections-list"]')).toBeNull();
  });

  it("2. ThemeColorField émet var(--store-*, #HEX) au clic sur une pastille et ne fige le hex qu'au clic sur Fixer", () => {
    const onChange = vi.fn();
    const dom = mount(
      <PuckStoreRuntimeProvider theme={UNIFIED_THEME_PRESETS[0].theme} products={[]} isEditable={true} selectedSectionId={null}>
        <ThemeColorField label="Couleur" value="" onChange={onChange} />
      </PuckStoreRuntimeProvider>
    );

    const primarySwatch = dom.querySelector('[data-testid="theme-swatch-primary"]') as HTMLButtonElement;
    expect(primarySwatch).not.toBeNull();
    act(() => { primarySwatch.click(); });
    expect(onChange).toHaveBeenCalledTimes(1);
    const emittedToken = onChange.mock.calls[0][0] as string;
    expect(emittedToken).toMatch(/^var\(--store-primary,\s*#[0-9a-fA-F]{6}\)$/);

    onChange.mockClear();
    const domWithToken = mount(
      <PuckStoreRuntimeProvider theme={UNIFIED_THEME_PRESETS[0].theme} products={[]} isEditable={true} selectedSectionId={null}>
        <ThemeColorField label="Couleur" value={emittedToken} onChange={onChange} />
      </PuckStoreRuntimeProvider>
    );
    expect(domWithToken.querySelector('[data-testid="theme-color-token-label"]')).not.toBeNull();
    const fixBtn = Array.from(domWithToken.querySelectorAll("button")).find((b) => b.textContent?.trim() === "Fixer");
    expect(fixBtn).toBeDefined();
    act(() => { fixBtn!.click(); });
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange.mock.calls[0][0] as string).toMatch(/^#[0-9a-fA-F]{6}$/);
  });

  it("3. puck.merge.ts pré-collecte les IDs existants pour éviter toute collision avec SpacerBlock_1", () => {
    const sections: CustomPageSection[] = [
      { id: "hero_m", type: "hero_banner", title: "Hero", settings: { title: "Test" }, isVisible: true, order: 0 },
    ];
    const currentPuckData = {
      root: { props: { title: "Test", schemaVersion: OLMART_PUCK_SCHEMA_VERSION, studioVersion: OLMART_STUDIO_VERSION } },
      content: [
        { type: "SpacerBlock", props: { id: "", size: "md" } },
        { type: "SpacerBlock", props: { id: "SpacerBlock_1", size: "lg" } },
        { type: "HeroBannerBlock", props: { id: "hero_m" } },
      ],
      zones: {},
    } as unknown as OlmartPuckData;

    const merged = mergeOlmartSectionsIntoPuckData(currentPuckData, sections, "Test");
    const ids = merged.content.map((item) => String(item.props?.id || ""));
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids[0]).toBe("SpacerBlock_2");
    expect(ids[1]).toBe("SpacerBlock_1");
  });

  it("4. LiveCanvasPreview bascule en AR · RTL avec police arabe officielle et letter-spacing normal", () => {
    const theme = UNIFIED_THEME_PRESETS[0].theme;
    const dom = mount(
      <LiveCanvasPreview
        sections={[{ id: "s1", type: "hero_banner", title: "Hero", settings: { title: "Atelier" }, isVisible: true, order: 0 }]}
        theme={theme}
        products={[]}
        selectedSectionId={null}
        onSelectSection={vi.fn()}
      />
    );

    const dirBtn = dom.querySelector('[data-testid="canvas-dir-toggle"]') as HTMLButtonElement | null;
    expect(dirBtn).not.toBeNull();
    act(() => { dirBtn!.click(); });

    const rtlRoot = dom.querySelector('[dir="rtl"]') as HTMLElement | null;
    expect(rtlRoot).not.toBeNull();
    expect(rtlRoot?.style.fontFamily || "").toMatch(/IBM Plex Sans Arabic|Cairo|Tajawal/i);
    expect(rtlRoot?.style.letterSpacing).toBe("normal");

    const rtlVars = buildStoreThemeCssVariables(theme, false, "rtl");
    expect(rtlVars["--store-font-heading"]).toMatch(/IBM Plex Sans Arabic|Cairo|Tajawal/i);
    expect(rtlVars.letterSpacing).toBe("normal");
  });

  it("5. Les 8 thèmes officiels respectent WCAG AA sur les 3 schémas (light/sand/dark) et leurs polices existent dans GOOGLE_FONT_SPEC_MAP", () => {
    expect(UNIFIED_THEME_PRESETS).toHaveLength(8);
    for (const preset of UNIFIED_THEME_PRESETS) {
      for (const schemeName of ["light", "sand", "dark"] as const) {
        const s = preset.schemes[schemeName];
        expect(getContrastRatio(s.ink, s.bg), `${preset.id}.${schemeName} ink/bg`).toBeGreaterThanOrEqual(4.5);
        expect(getContrastRatio(s.muted, s.bg), `${preset.id}.${schemeName} muted/bg`).toBeGreaterThanOrEqual(4.5);
        expect(getContrastRatio(s.accentText, s.accent), `${preset.id}.${schemeName} accentText/accent`).toBeGreaterThanOrEqual(4.5);
      }
      expect(GOOGLE_FONT_SPEC_MAP[preset.headingFontLabel], `${preset.id} heading font`).toBeTruthy();
      expect(GOOGLE_FONT_SPEC_MAP[preset.bodyFontLabel], `${preset.id} body font`).toBeTruthy();
      expect(GOOGLE_FONT_SPEC_MAP[preset.arabicFontLabel], `${preset.id} arabic font`).toBeTruthy();
    }
  });

  it("6. applyAutoSectionRhythm alterne Clair / Sable / Sombre sans toucher aux textes, images ni productIds", () => {
    const sections: CustomPageSection[] = [
      { id: "h", type: "hero_banner", isVisible: true, order: 0, settings: { title: "Mon Hero", imageUrl: "https://example.com/a.jpg" }, styles: {} },
      { id: "p1", type: "featured_products", isVisible: true, order: 1, settings: { title: "Sélection 1", productIds: ["a", "b"] }, styles: {} },
      { id: "p2", type: "product_grid", isVisible: true, order: 2, settings: { title: "Sélection 2", productIds: ["c"] }, styles: {} },
      { id: "p3", type: "brand_story", isVisible: true, order: 3, settings: { title: "Histoire", bodyText: "Artisanat" }, styles: {} },
      { id: "f", type: "contact_footer", isVisible: true, order: 4, settings: { title: "Contact" }, styles: {} },
    ];
    const next = applyAutoSectionRhythm(sections, UNIFIED_THEME_PRESETS[0].theme);
    expect(next[0].styles?.backgroundColor).toBeUndefined();
    expect(next[1].styles?.backgroundColor).toContain("--store-scheme-light-bg");
    expect(next[2].styles?.backgroundColor).toContain("--store-scheme-sand-bg");
    expect(next[3].styles?.backgroundColor).toContain("--store-scheme-light-bg");
    expect(next[4].styles?.backgroundColor).toBeUndefined();
    expect((next[1].settings as { productIds?: string[] }).productIds).toEqual(["a", "b"]);
    expect((next[2].settings as { productIds?: string[] }).productIds).toEqual(["c"]);
    expect((next[3].settings as { bodyText?: string }).bodyText).toBe("Artisanat");
  });

  it("7. storeQualityAuditor détecte le mauvais contraste sur les surcharges locales et les blocs Puck (avec tokens CSS)", () => {
    const badSectionReport = buildStoreQualityReport({
      sections: [
        {
          id: "sec_bad",
          type: "featured_products",
          title: "Grille Illisible",
          isVisible: true,
          order: 0,
          settings: { title: "Produits" },
          styles: { backgroundColor: "var(--store-canvas, #FFFFFF)", textColor: "#F1F5F9" },
        },
      ],
      theme: DEFAULT_MODERN_THEME,
      products: [],
    });
    const secContrast = badSectionReport.checks.find((c) => c.id === "contrast");
    expect(secContrast?.status).toBe("fail");
    expect(secContrast?.targetSectionId).toBe("sec_bad");
    expect(secContrast?.autoFixActions?.some((a) => a.fixType === "harmonize-theme")).toBe(true);

    const badPuckReport = buildStoreQualityReport({
      sections: [
        { id: "sec_ok", type: "hero_banner", isVisible: true, order: 0, settings: { title: "Hero", imageUrl: "https://example.com/h.jpg", ctaLink: "/c" }, styles: {} },
      ],
      theme: DEFAULT_MODERN_THEME,
      products: [],
      puckData: {
        content: [
          {
            type: "SectionContainer",
            props: {
              id: "box_1",
              backgroundColor: "#FFFFFF",
              textColor: "#FFFFFF",
              children: [{ type: "RichEditorialText", props: { id: "txt_1", textColor: "#F8FAFC" } }],
            },
          },
        ],
      },
    });
    const puckContrast = badPuckReport.checks.find((c) => c.id === "contrast");
    expect(puckContrast?.status).toBe("fail");
    expect(puckContrast?.autoFixActions?.some((a) => a.fixType === "harmonize-theme")).toBe(true);
  });
});
