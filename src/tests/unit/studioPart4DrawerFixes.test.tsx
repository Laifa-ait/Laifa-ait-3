// @vitest-environment jsdom
import React, { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import fs from "node:fs";
import path from "node:path";

const mockDispatch = vi.fn();
const mockToastError = vi.fn();
const mockToastSuccess = vi.fn();
const mockRequestOpenInspector = vi.fn();

interface MockPuckState {
  selectedItem: { type: string; props: Record<string, unknown> } | null;
  appState: {
    data: { content: Array<{ type: string; props: Record<string, unknown> }>; zones: Record<string, Array<{ type: string; props: Record<string, unknown> }>> };
    ui: { itemSelector: { zone: string; index: number } | null };
  };
  dispatch: typeof mockDispatch;
}
let mockState: MockPuckState;

vi.mock("@puckeditor/core", () => ({
  Puck: { Components: () => <div data-testid="mock-puck-components" /> },
  useGetPuck: () => () => mockState,
}));
vi.mock("react-hot-toast", () => ({
  toast: { success: (...a: unknown[]) => mockToastSuccess(...a), error: (...a: unknown[]) => mockToastError(...a) },
}));
vi.mock("../../pages/Seller/StoreBuilder/engine/PuckEditorAdapter", () => ({ useIsInsidePuckEditor: () => true }));
vi.mock("../../pages/Seller/StoreBuilder/engine/puck.config", () => ({
  useOlmartPuck: <T,>(selector: (s: MockPuckState) => T): T => selector(mockState),
}));
vi.mock("../../pages/Seller/StoreBuilder/store/useStudioStore", () => ({
  useStudioStore: { getState: () => ({ requestOpenInspector: mockRequestOpenInspector }) },
}));

import { OLMART_PUCK_PRESETS_31 } from "../../pages/Seller/StoreBuilder/engine/catalog/puckPresets31";
import { OLMART_ATOMIC_LABELS } from "../../pages/Seller/StoreBuilder/engine/catalog/atomicComponentTypes";
import { ATOMIC_PUCK_MINIATURES } from "../../pages/Seller/StoreBuilder/engine/atomicBlockMiniatures";
import { hasComponentTypeInData, resolvePresetInsertIndex, resolveSmartQuickInsertTarget } from "../../pages/Seller/StoreBuilder/engine/puckDrawerInsertHelper";
import { StudioPuckBlocksDrawer } from "../../pages/Seller/StoreBuilder/engine/StudioPuckBlocksDrawer";
import { OlmartDrawerItem } from "../../pages/Seller/StoreBuilder/engine/OlmartDrawerItem";
import { PuckBlockFilterProvider } from "../../pages/Seller/StoreBuilder/engine/puckBlockFilterContext";
import { PuckStoreRuntimeProvider } from "../../pages/Seller/StoreBuilder/engine/puck.runtimeContext";
import { DEFAULT_MODERN_THEME } from "../../pages/Seller/StoreBuilder/constants/studioThemeDefaults";

const roots: Array<{ root: Root; container: HTMLDivElement }> = [];
const mount = (ui: React.ReactElement): HTMLDivElement => {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);
  roots.push({ root, container });
  act(() => { root.render(ui); });
  return container;
};
const setVal = (el: HTMLInputElement, value: string) => {
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set;
  act(() => { setter?.call(el, value); el.dispatchEvent(new Event("input", { bubbles: true })); });
};

describe("Partie 4 — Tiroir Blocs > Ajouter & Modèles prêts", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockState = {
      selectedItem: null,
      appState: {
        data: { content: [{ type: "HeroBannerBlock", props: { id: "h1" } }, { type: "FeaturedProductsBlock", props: { id: "p1" } }], zones: {} },
        ui: { itemSelector: { zone: "root:default-zone", index: 0 } },
      },
      dispatch: mockDispatch,
    };
  });

  afterEach(() => {
    while (roots.length > 0) {
      const entry = roots.pop()!;
      act(() => { entry.root.unmount(); });
      entry.container.remove();
    }
  });

  it("auto-expands collapsed Puck categories when search is active via puck-drawer.css", () => {
    const cssPath = path.resolve("src/pages/Seller/StoreBuilder/engine/puck-drawer.css");
    const css = fs.readFileSync(cssPath, "utf8");
    expect(css).toContain('[data-search-active="true"] [class*="ComponentList-content"]');
    expect(css).toContain("display: block;");
  });

  it("removes ghost keys, 3.1 labels, and empty domain settings across all 8 presets", () => {
    expect(OLMART_PUCK_PRESETS_31).toHaveLength(8);
    for (const preset of OLMART_PUCK_PRESETS_31) {
      const built = preset.buildBlock("test1", "tech");
      const json = JSON.stringify(built);
      expect(json).not.toContain('"headline"');
      expect(json).not.toContain('"codAvailable"');
      expect(json).not.toContain("3.1");
      if (preset.id === "categories-coup-de-coeur") {
        const cols = (built.props.children as Array<{ props: { columnOne: Array<{ props: { settings: { categories: unknown[] } } }> } }>)[0];
        expect(cols.props.columnOne[0].props.settings.categories.length).toBeGreaterThan(0);
      }
      if (preset.id === "manifeste-marque-faq") {
        const cols = (built.props.children as Array<{ props: { columnTwo: Array<{ props: { settings: { items: unknown[] } } }> } }>)[0];
        expect(cols.props.columnTwo[0].props.settings.items.length).toBeGreaterThan(0);
      }
      if (preset.id === "lookbook-editorial-50-50") {
        const cols = (built.props.children as Array<{ props: { columnTwo: Array<{ props: { settings: { tiles: unknown[] } } }> } }>)[0];
        expect(cols.props.columnTwo[0].props.settings.tiles.length).toBeGreaterThan(0);
      }
      if (preset.id === "parapharmacie-soins") {
        const cols = (built.props.children as Array<{ props: { columnTwo: Array<{ props: { settings: { defaultTimeframe: string; customTariffs: unknown[] } } }> } }>)[0];
        expect(cols.props.columnTwo[0].props.settings.defaultTimeframe).toBeTruthy();
        expect(cols.props.columnTwo[0].props.settings.customTariffs.length).toBeGreaterThan(0);
      }
    }
  });

  it("removes (Atom) and developer jargon from labels/subtitles and uses --studio-* tokens in miniatures", () => {
    for (const label of Object.values(OLMART_ATOMIC_LABELS)) {
      expect(label).not.toContain("(Atom)");
    }
    for (const meta of Object.values(ATOMIC_PUCK_MINIATURES)) {
      expect(meta.subtitle).not.toMatch(/\{\{|scroll-snap|<details>|nocookie|SVG|CTA/);
    }
    for (const file of ["puckBlockMiniatures.tsx", "atelierBlockMiniatures.tsx", "atomicBlockMiniatures.tsx", "editorialPuckMeta.tsx"]) {
      const content = fs.readFileSync(path.resolve("src/pages/Seller/StoreBuilder/engine", file), "utf8");
      expect(content).toContain("var(--studio-");
      expect(content).not.toMatch(/fill="#FFFFFF"/i);
    }
  });

  it("enforces ContactFooterBlock uniqueness, OverlayItem inside ArtboardOverlay, and atomic container targeting", () => {
    const dataWithFooter = { content: [{ type: "SectionContainer", props: { id: "s1", children: [{ type: "ContactFooterBlock", props: { id: "cf1" } }] } }] };
    expect(hasComponentTypeInData(dataWithFooter, "ContactFooterBlock")).toBe(true);
    expect(resolveSmartQuickInsertTarget({ componentType: "ContactFooterBlock", data: dataWithFooter, selectedItem: null, itemSelector: null }).blockedReason).toBeTruthy();

    expect(resolveSmartQuickInsertTarget({ componentType: "OverlayItem", data: { content: [] }, selectedItem: null, itemSelector: null }).blockedReason).toBeTruthy();
    expect(resolveSmartQuickInsertTarget({
      componentType: "OverlayItem",
      data: { content: [{ type: "ArtboardOverlay", props: { id: "ao1", children: [{ type: "OverlayItem", props: { id: "ov1" } }] } }] },
      selectedItem: { type: "ArtboardOverlay", props: { id: "ao1" } },
      itemSelector: { zone: "root:default-zone", index: 0 },
    })).toEqual({ zone: "ao1:children", index: 1 });

    expect(resolveSmartQuickInsertTarget({
      componentType: "AtomButton",
      data: { content: [{ type: "Frame", props: { id: "f1", children: [] } }] },
      selectedItem: { type: "Frame", props: { id: "f1" } },
      itemSelector: { zone: "root:default-zone", index: 0 },
    })).toEqual({ zone: "f1:children", index: 0 });

    expect(resolvePresetInsertIndex(4, { zone: "root:default-zone", index: 1 })).toBe(2);
    expect(resolvePresetInsertIndex(4, { zone: "f1:children", index: 0 })).toBe(4);
  });

  it("handles drawer search state, tab-specific empty text, arrow keys, and single-history preset insert", () => {
    const c = mount(
      <PuckStoreRuntimeProvider theme={{ ...DEFAULT_MODERN_THEME, sector: "tech" }} products={[]} isEditable selectedSectionId={null}>
        <StudioPuckBlocksDrawer />
      </PuckStoreRuntimeProvider>
    );
    const drawer = c.querySelector('[data-testid="studio-puck-blocks-drawer"]');
    expect(drawer?.getAttribute("data-search-active")).toBe("false");

    const search = c.querySelector('[data-testid="puck-blocks-search-input"]') as HTMLInputElement;
    setVal(search, "banniere");
    expect(drawer?.getAttribute("data-search-active")).toBe("true");

    const presetsTab = c.querySelector('[data-testid="puck-blocks-filter-presets"]') as HTMLButtonElement;
    act(() => { presetsTab.click(); });
    setVal(search, "zzzz-rien");
    expect(c.querySelector('[data-testid="puck-blocks-empty-state"]')?.textContent).toContain("Aucun modèle trouvé");

    act(() => { presetsTab.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowLeft", bubbles: true })); });
    expect(c.querySelector('[data-testid="puck-blocks-filter-blocks"]')?.getAttribute("aria-selected")).toBe("true");
    expect(c.querySelector('[data-testid="puck-blocks-empty-state"]')?.textContent).toContain("Aucun bloc trouvé");

    setVal(search, "");
    act(() => { (c.querySelector('[data-testid="puck-blocks-filter-presets"]') as HTMLButtonElement).click(); });
    act(() => { (c.querySelector('[data-testid="puck-preset-insert-parapharmacie-soins"]') as HTMLButtonElement).click(); });
    expect(mockDispatch).toHaveBeenCalledTimes(2);
    expect(mockDispatch.mock.calls[0][0]).toMatchObject({ type: "insert", destinationIndex: 1, recordHistory: false });
    expect(mockDispatch.mock.calls[1][0]).toMatchObject({ type: "replace", destinationIndex: 1, recordHistory: true, ui: { itemSelector: { zone: "root:default-zone", index: 1 } } });
  });

  it("renders 36px quick-add button and blocks invalid OverlayItem / duplicate ContactFooterBlock clicks", () => {
    const cOverlay = mount(
      <PuckBlockFilterProvider query="">
        <OlmartDrawerItem name="OverlayItem"><div>fallback</div></OlmartDrawerItem>
      </PuckBlockFilterProvider>
    );
    const addBtn = cOverlay.querySelector('[data-testid="puck-quick-insert-OverlayItem"]') as HTMLButtonElement;
    expect(addBtn.className).toContain("w-9 h-9");
    act(() => { addBtn.click(); });
    expect(mockDispatch).not.toHaveBeenCalled();
    expect(mockToastError).toHaveBeenCalledTimes(1);

    mockState.appState.data.content.push({ type: "ContactFooterBlock", props: { id: "cf1" } });
    const cFooter = mount(
      <PuckBlockFilterProvider query="">
        <OlmartDrawerItem name="ContactFooterBlock"><div>fallback</div></OlmartDrawerItem>
      </PuckBlockFilterProvider>
    );
    act(() => { (cFooter.querySelector('[data-testid="puck-quick-insert-ContactFooterBlock"]') as HTMLButtonElement).click(); });
    expect(mockDispatch).not.toHaveBeenCalled();
    expect(mockToastError).toHaveBeenCalledTimes(2);
  });
});
