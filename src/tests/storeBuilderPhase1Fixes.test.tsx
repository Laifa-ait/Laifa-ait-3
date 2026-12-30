// @vitest-environment jsdom
import React, { act } from "react";
import { createRoot, Root } from "react-dom/client";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { CustomPageSection, CustomPageTheme } from "../domains/seller/customPage.types";
import { DEFAULT_MODERN_THEME } from "../pages/Seller/StoreBuilder/constants/studioThemeDefaults";
import { LOCKED_THEME_PRESETS } from "../pages/Seller/StoreBuilder/constants/lockedThemePresets";
import { PuckPublicRenderer } from "../pages/Seller/StoreBuilder/engine/PuckPublicRenderer";
import { mergeOlmartSectionsIntoPuckData } from "../pages/Seller/StoreBuilder/engine/puck.data";
import { OLMART_PUCK_PRESETS_31 } from "../pages/Seller/StoreBuilder/engine/catalog/puckPresets31";
import type { OlmartPuckData } from "../pages/Seller/StoreBuilder/engine/puck.types";
import { buildStoreThemeCssVariables } from "../components/Store/useStoreFontLoader";
import { resolveSectionButtonInlineStyle } from "../components/Store/sections/sectionStyleHelper";
import { EditorialHeading } from "../components/Store/EditorialHeading";
import { SectionLayoutTab } from "../pages/Seller/StoreBuilder/components/inspector/SectionLayoutTab";
import { SectionStyleTab } from "../pages/Seller/StoreBuilder/components/inspector/SectionStyleTab";
import { resolveUnifiedThemePreset } from "../pages/Seller/StoreBuilder/constants/unifiedThemePresets";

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

describe("Studio Vendeur Olmart — Phase 1 Fixes", () => {
  it("applies spacingYPx gap directly on PuckRootContainer instead of the outer single-child wrapper", () => {
    const theme: CustomPageTheme = { ...DEFAULT_MODERN_THEME, spacingYPx: 42 };
    const sections: CustomPageSection[] = [
      { id: "h1", type: "hero_banner", title: "Hero", settings: { title: "Titre", heroLayout: "minimal" }, isVisible: true, order: 0 },
    ];
    const dom = mount(
      <PuckPublicRenderer puckData={null} fallbackSections={sections} theme={theme} products={[]} />
    );
    const rootContainer = dom.querySelector('[data-testid="puck-root-sections-container"]') as HTMLElement | null;
    expect(rootContainer).not.toBeNull();
    expect(rootContainer?.style.gap).toBe("42px");
    expect(rootContainer?.style.getPropertyValue("--store-root-section-gap")).toBe("42px");
  });

  it("emits computed CSS helper vars and consumes --store-heading-weight / --store-btn-height / --store-btn-radius", () => {
    const vars = buildStoreThemeCssVariables({
      ...DEFAULT_MODERN_THEME,
      headingFontWeight: 800,
      buttonHeightPx: 48,
      buttonStyle: "pill",
      cardShadow: "floating",
    });
    expect(vars["--store-heading-weight"]).toBe("800");
    expect(vars["--store-btn-height"]).toBe("48px");
    expect(vars["--store-btn-style"]).toBe("pill");
    expect(vars["--store-btn-radius"]).toBe("999px");
    expect(vars["--store-card-shadow"]).toBe("floating");
    expect(vars["--store-card-shadow-css"]).not.toBe("none");

    const btnStyle = resolveSectionButtonInlineStyle({}, undefined, {});
    expect(btnStyle.minHeight).toBe("var(--store-btn-height, 44px)");
    expect(btnStyle.borderRadius).toBe("var(--store-btn-radius, 8px)");

    const headingDom = mount(<EditorialHeading text="Collection" as="h2" />);
    const h2 = headingDom.querySelector("h2") as HTMLElement | null;
    expect(h2?.style.fontWeight).toBe("var(--store-heading-weight, 700)");
  });

  it("removes the dead floating width option on hero banners in SectionLayoutTab", () => {
    const dom = mount(
      <SectionLayoutTab
        sectionType="hero_banner"
        styles={{}}
        settings={{ heroLayout: "editorial-split" }}
        onStylesChange={vi.fn()}
        onSettingsChange={vi.fn()}
      />
    );
    expect(dom.querySelector('[data-testid="layout-width-full-btn"]')).not.toBeNull();
    expect(dom.querySelector('[data-testid="layout-width-contained-btn"]')).not.toBeNull();
    expect(dom.querySelector('[data-testid="layout-width-floating-btn"]')).toBeNull();
  });

  it("uses the active storeTheme preset in SectionStyleTab when choosing a surface color scheme", () => {
    const altPreset = LOCKED_THEME_PRESETS[1] ?? LOCKED_THEME_PRESETS[0];
    const unified = resolveUnifiedThemePreset(altPreset.theme);
    const onStylesChange = vi.fn();
    const onSettingsChange = vi.fn();
    const dom = mount(
      <SectionStyleTab
        sectionType="hero_banner"
        styles={{}}
        settings={{ heroLayout: "editorial-split" }}
        theme={altPreset.theme}
        onStylesChange={onStylesChange}
        onSettingsChange={onSettingsChange}
      />
    );
    const sandBtn = dom.querySelector('[data-testid="section-surface-scheme-sand"]') as HTMLButtonElement | null;
    expect(sandBtn).not.toBeNull();
    act(() => {
      sandBtn?.click();
    });
    expect(onStylesChange).toHaveBeenCalledWith(
      expect.objectContaining({
        colorScheme: "scheme_2",
        backgroundColor: `var(--store-scheme-sand-bg, ${unified.schemes.sand.bg})`,
        headingColor: `var(--store-scheme-sand-ink, ${unified.schemes.sand.ink})`,
        buttonBgColor: `var(--store-scheme-sand-accent, ${unified.schemes.sand.accent})`,
      })
    );
    expect(onSettingsChange).toHaveBeenCalledWith(
      expect.objectContaining({
        bannerBgColor: unified.schemes.sand.bg,
        titleColor: unified.schemes.sand.ink,
        ctaBgColor: unified.schemes.sand.accent,
      })
    );
  });

  it("uses semantic CSS theme tokens in OLMART_PUCK_PRESETS_31 and validates them safely", async () => {
    const { isSafePuckCssColor, sanitizePuckCssColor } = await import("../security/puckCssColor");
    for (const preset of OLMART_PUCK_PRESETS_31) {
      const block = preset.buildBlock("test");
      const bg = String((block.props as Record<string, unknown>).backgroundColor || "");
      expect(bg.startsWith("var(--store-")).toBe(true);
      expect(isSafePuckCssColor(bg)).toBe(true);
    }
    expect(isSafePuckCssColor("red; background:url(javascript:alert(1))")).toBe(false);
    expect(sanitizePuckCssColor("var(--other-unsafe, #fff)")).toBe("");
    expect(sanitizePuckCssColor("#0f172a")).toBe("#0f172a");
  });

  it("renders readable token label and accurate hex picker in ThemeColorField for var(--store-*) values", async () => {
    const { ThemeColorField } = await import("../pages/Seller/StoreBuilder/engine/fields/ThemeColorField");
    const dom = mount(
      <ThemeColorField
        label="Fond"
        value="var(--store-scheme-sand-bg, var(--store-surface, #FAF8F5))"
        onChange={vi.fn()}
      />
    );
    const picker = dom.querySelector('input[type="color"]') as HTMLInputElement | null;
    expect(picker?.value.toLowerCase()).toBe("#faf8f5");
    expect(dom.querySelector('[data-testid="theme-color-token-label"]')?.textContent).toContain("Fond sable");
  });

  it("preserves full root.props, pageSlug, unique fallback IDs, and reorders domain nodes on merge", () => {
    const initialPuck: OlmartPuckData = {
      root: { props: { title: "Promo", pageSlug: "ramadan-2026", customMeta: "keep-me" } as OlmartPuckData["root"]["props"] },
      content: [
        { type: "SpacerBlock", props: { id: "SpacerBlock_1", heightPx: 16, showDivider: false } },
        { type: "SpacerBlock", props: { id: "", heightPx: 24, showDivider: false } },
        { type: "HeroBannerBlock", props: { id: "sec_a", sectionType: "hero_banner", title: "A", isVisible: true, order: 0, settings: {} } },
        { type: "FeaturedProductsBlock", props: { id: "sec_b", sectionType: "featured_products", title: "B", isVisible: true, order: 1, settings: {} } },
      ],
    };
    const reorderedSections: CustomPageSection[] = [
      { id: "sec_b", type: "featured_products", title: "B New", isVisible: true, order: 0, settings: {} },
      { id: "sec_a", type: "hero_banner", title: "A New", isVisible: true, order: 1, settings: {} },
    ];
    const merged = mergeOlmartSectionsIntoPuckData(initialPuck, reorderedSections, "Promo");
    expect(merged.root.props?.pageSlug).toBe("ramadan-2026");
    expect((merged.root.props as Record<string, unknown>).customMeta).toBe("keep-me");
    const ids = merged.content.map((n) => n.props.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).toEqual(["SpacerBlock_1", "SpacerBlock_2", "sec_b", "sec_a"]);
  });

  it("configures 390x844 mobile preset in Puck and toggles FR (LTR) / AR (RTL) inside LiveCanvasPreview", async () => {
    const { OLMART_PUCK_VIEWPORTS } = await import("../pages/Seller/StoreBuilder/engine/puck.config");
    const { LiveCanvasPreview } = await import("../pages/Seller/StoreBuilder/components/LiveCanvasPreview");
    expect(OLMART_PUCK_VIEWPORTS[0].width).toBe(390);
    expect(OLMART_PUCK_VIEWPORTS[0].height).toBe(844);

    const dom = mount(
      <LiveCanvasPreview
        sections={[]}
        theme={DEFAULT_MODERN_THEME}
        products={[]}
        selectedSectionId={null}
        onSelectSection={vi.fn()}
      />
    );
    const scope = dom.querySelector(".olmart-store-canvas-scope") as HTMLElement | null;
    expect(scope?.getAttribute("dir")).toBe("ltr");
    const toggle = dom.querySelector('[data-testid="canvas-dir-toggle"]') as HTMLButtonElement | null;
    expect(toggle).not.toBeNull();
    act(() => { toggle?.click(); });
    expect(scope?.getAttribute("dir")).toBe("rtl");
  });
});
