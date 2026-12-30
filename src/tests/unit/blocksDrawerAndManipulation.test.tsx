// @vitest-environment jsdom
import React, { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  matchesBlockSearch,
  normalizeBlockSearchText,
  PuckBlockFilterProvider,
} from "../../pages/Seller/StoreBuilder/engine/puckBlockFilterContext";
import { resolveAtelierBoxStyle } from "../../pages/Seller/StoreBuilder/engine/adapters/atelierBoxStyleHelper";

const mockDispatch = vi.fn();
const mockGetSelectorForId = vi.fn();
const mockRequestOpenInspector = vi.fn();

interface MockPuckState {
  selectedItem: { type: string; props: Record<string, unknown> } | null;
  appState: {
    data: {
      content: Array<{ type: string; props: { id: string } }>;
      zones: Record<string, Array<{ type: string; props: { id: string } }>>;
    };
    ui: { itemSelector: { zone: string; index: number } | null };
  };
  dispatch: typeof mockDispatch;
  getSelectorForId: typeof mockGetSelectorForId;
}

let mockPuckState: MockPuckState;

vi.mock("@puckeditor/core", () => ({
  Puck: { Components: () => <div data-testid="mock-puck-components">Bloc flexible</div> },
  useGetPuck: () => () => mockPuckState,
}));
vi.mock("react-hot-toast", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock("../../pages/Seller/StoreBuilder/engine/atomicBlockMiniatures", () => ({
  ATOMIC_PUCK_MINIATURES: {},
}));
vi.mock("../../pages/Seller/StoreBuilder/engine/catalog/puckPresets31", () => ({
  OLMART_PUCK_PRESETS_31: [
    {
      id: "mode-lookbook",
      label: "Mode & Lookbook",
      sector: "Prêt-à-porter",
      description: "Éditorial collection et grille produits",
      buildBlock: (seed: string) => ({ type: "ColumnsGrid", props: { id: `preset-${seed}` } }),
    },
    {
      id: "parapharmacie-soins",
      label: "Parapharmacie & Soins",
      sector: "Beauté / Santé",
      description: "Deux colonnes texte expert et sélection",
      buildBlock: (seed: string) => ({ type: "ColumnsGrid", props: { id: `preset-${seed}` } }),
    },
  ],
}));
vi.mock("../../pages/Seller/StoreBuilder/engine/PuckEditorAdapter", () => ({
  useIsInsidePuckEditor: () => true,
}));
vi.mock("../../pages/Seller/StoreBuilder/engine/puck.config", () => ({
  useOlmartPuck: <T,>(selector: (s: MockPuckState) => T): T => selector(mockPuckState),
}));
vi.mock("../../pages/Seller/StoreBuilder/store/useStudioStore", () => ({
  useStudioStore: { getState: () => ({ requestOpenInspector: mockRequestOpenInspector }) },
}));

import { StudioPuckBlocksDrawer } from "../../pages/Seller/StoreBuilder/engine/StudioPuckBlocksDrawer";
import { OlmartDrawerItem } from "../../pages/Seller/StoreBuilder/engine/OlmartDrawerItem";
import { PuckBlockActionToolbar } from "../../pages/Seller/StoreBuilder/engine/PuckBlockActionToolbar";

const mountedRoots: Array<{ root: Root; container: HTMLDivElement }> = [];
const mount = (ui: React.ReactElement): HTMLDivElement => {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);
  mountedRoots.push({ root, container });
  act(() => { root.render(ui); });
  return container;
};
const click = (el: Element | null) => { expect(el).not.toBeNull(); act(() => { (el as HTMLElement).click(); }); };
const setInputValue = (el: HTMLInputElement, value: string) => {
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set;
  act(() => {
    setter?.call(el, value);
    el.dispatchEvent(new Event("input", { bubbles: true }));
    el.dispatchEvent(new Event("change", { bubbles: true }));
  });
};

afterEach(() => {
  while (mountedRoots.length > 0) {
    const entry = mountedRoots.pop()!;
    act(() => { entry.root.unmount(); });
    entry.container.remove();
  }
});

describe("matchesBlockSearch & resolveAtelierBoxStyle", () => {
  it("normalizes accents and case and matches substrings", () => {
    expect(normalizeBlockSearchText("Éditorial & Catégories")).toBe("editorial & categories");
    expect(matchesBlockSearch(["Modèle Prêt-à-Porter", "Éditorial"], "editorial")).toBe(true);
    expect(matchesBlockSearch(["Grille responsive"], "RESPONSIVE")).toBe(true);
    expect(matchesBlockSearch(["Grille responsive"], "   ")).toBe(true);
    expect(matchesBlockSearch(["Grille responsive"], "introuvable")).toBe(false);
  });

  it("resolves borders, shadows, margins, padding, radius and nested theme tokens", () => {
    const style = resolveAtelierBoxStyle({
      borderWidthPx: 2,
      borderColor: "var(--store-scheme-dark-accent, var(--store-primary, #112233))",
      shadow: "md",
      marginTopPx: 16,
      marginBottomPx: 24,
      paddingPx: 12,
      borderRadiusPx: 18,
      backgroundColor: "var(--store-surface, #FFFFFF)",
    });
    expect(style.border).toBe("2px solid var(--store-scheme-dark-accent, var(--store-primary, #112233))");
    expect(style.boxShadow).toBeTruthy();
    expect(style.marginBlockStart).toBe("16px");
    expect(style.marginBlockEnd).toBe("24px");
    expect(style.padding).toBe("12px");
    expect(style.borderRadius).toBe("18px");
    expect(style.backgroundColor).toBe("var(--store-surface, #FFFFFF)");
  });

  it("rejects unsafe color strings and falls back safely for border color", () => {
    const style = resolveAtelierBoxStyle({
      borderWidthPx: 1,
      borderColor: "url(javascript:alert(1))",
      backgroundColor: "expression(alert(1))",
      shadow: "none",
    });
    expect(style.border).toBe("1px solid rgba(15, 23, 42, 0.14)");
    expect(style.backgroundColor).toBeUndefined();
    expect(style.boxShadow).toBeUndefined();
  });
});

describe("StudioPuckBlocksDrawer & OlmartDrawerItem", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockPuckState = {
      selectedItem: { type: "Frame", props: { id: "frame-1" } },
      appState: {
        data: { content: [{ type: "Frame", props: { id: "frame-1" } }, { type: "Grid", props: { id: "grid-1" } }], zones: {} },
        ui: { itemSelector: { zone: "root:default-zone", index: 0 } },
      },
      dispatch: mockDispatch,
      getSelectorForId: mockGetSelectorForId,
    };
  });

  it("filters Tout/Blocs/Modèles tabs, accent-insensitive search, and empty state reset", () => {
    const root = mount(<StudioPuckBlocksDrawer />);
    const q = (id: string) => root.querySelector(`[data-testid="${id}"]`);
    expect(q("puck-presets-31-section")).not.toBeNull();
    expect(q("mock-puck-components")).not.toBeNull();

    click(q("puck-blocks-filter-blocks"));
    expect(q("puck-presets-31-section")).toBeNull();
    expect(q("mock-puck-components")).not.toBeNull();

    click(q("puck-blocks-filter-presets"));
    expect(q("puck-presets-31-section")).not.toBeNull();
    expect(q("mock-puck-components")).toBeNull();

    click(q("puck-blocks-filter-all"));
    const search = q("puck-blocks-search-input") as HTMLInputElement;
    setInputValue(search, "sante");
    expect(q("puck-preset-insert-parapharmacie-soins")).not.toBeNull();
    expect(q("puck-preset-insert-mode-lookbook")).toBeNull();

    setInputValue(search, "zzzz-aucun-resultat");
    expect(q("puck-blocks-empty-state")).not.toBeNull();

    const resetBtn = Array.from(root.querySelectorAll("button")).find((b) =>
      b.textContent?.includes("Réinitialiser le filtre")
    );
    click(resetBtn || null);
    expect(q("puck-blocks-empty-state")).toBeNull();
    expect(q("puck-presets-31-section")).not.toBeNull();
  });

  it("inserts right after the selected root item on + click and opens the inspector", () => {
    const root = mount(
      <PuckBlockFilterProvider query="">
        <OlmartDrawerItem name="Frame"><div>fallback</div></OlmartDrawerItem>
      </PuckBlockFilterProvider>
    );
    click(root.querySelector('[data-testid="puck-quick-insert-Frame"]'));
    expect(mockDispatch).toHaveBeenCalledWith({
      type: "insert",
      componentType: "Frame",
      destinationZone: "root:default-zone",
      destinationIndex: 1,
    });
    expect(mockDispatch).toHaveBeenCalledWith({
      type: "setUi",
      ui: { itemSelector: { zone: "root:default-zone", index: 1 } },
    });
    expect(mockRequestOpenInspector).toHaveBeenCalledWith({ navMode: "sections", tab: "content" });
  });

  it("renders an empty fragment when search query does not match", () => {
    const root = mount(
      <PuckBlockFilterProvider query="video-inexistante">
        <OlmartDrawerItem name="Frame"><div>fallback</div></OlmartDrawerItem>
      </PuckBlockFilterProvider>
    );
    expect(root.innerHTML).toBe("");
  });
});

describe("PuckBlockActionToolbar", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetSelectorForId.mockReturnValue({ zone: "root:default-zone", index: 0 });
    mockPuckState = {
      selectedItem: { type: "OverlayItem", props: { id: "child-1", isLocked: false, visibility: {} } },
      appState: {
        data: {
          content: [{ type: "ArtboardOverlay", props: { id: "parent-1" } }],
          zones: {
            "parent-1:children": [
              { type: "OverlayItem", props: { id: "child-0" } },
              { type: "OverlayItem", props: { id: "child-1" } },
              { type: "OverlayItem", props: { id: "child-2" } },
            ],
          },
        },
        ui: { itemSelector: { zone: "parent-1:children", index: 1 } },
      },
      dispatch: mockDispatch,
      getSelectorForId: mockGetSelectorForId,
    };
  });

  it("dispatches select-parent, move, duplicate, visibility, lock, and remove actions", () => {
    const root = mount(<PuckBlockActionToolbar />);
    const q = (id: string) => root.querySelector(`[data-testid="${id}"]`);
    click(q("puck-action-select-parent"));
    expect(mockGetSelectorForId).toHaveBeenCalledWith("parent-1");
    click(q("puck-action-move-up"));
    expect(mockDispatch).toHaveBeenCalledWith({ type: "move", sourceIndex: 1, sourceZone: "parent-1:children", destinationIndex: 0, destinationZone: "parent-1:children" });
    click(q("puck-action-move-down"));
    expect(mockDispatch).toHaveBeenCalledWith({ type: "move", sourceIndex: 1, sourceZone: "parent-1:children", destinationIndex: 2, destinationZone: "parent-1:children" });
    click(q("puck-action-duplicate"));
    expect(mockDispatch).toHaveBeenCalledWith({ type: "duplicate", sourceIndex: 1, sourceZone: "parent-1:children" });
    click(q("puck-action-toggle-visibility"));
    expect(mockDispatch).toHaveBeenCalledWith({ type: "replace", destinationIndex: 1, destinationZone: "parent-1:children", data: expect.objectContaining({ props: expect.objectContaining({ visibility: { hideOnDesktop: true, hideOnTablet: true, hideOnMobile: true } }) }) });
    click(q("puck-action-toggle-lock"));
    expect(mockDispatch).toHaveBeenCalledWith({ type: "replace", destinationIndex: 1, destinationZone: "parent-1:children", data: expect.objectContaining({ props: expect.objectContaining({ isLocked: true }) }) });
    click(q("puck-action-delete"));
    expect(mockDispatch).toHaveBeenCalledWith({ type: "remove", index: 1, zone: "parent-1:children" });
  });

  it("disables move and delete controls when the block is locked", () => {
    mockPuckState.selectedItem = { type: "OverlayItem", props: { id: "child-1", isLocked: true, visibility: {} } };
    const root = mount(<PuckBlockActionToolbar />);
    const btn = (id: string) => root.querySelector(`[data-testid="${id}"]`) as HTMLButtonElement;
    expect(btn("puck-action-move-up").disabled).toBe(true);
    expect(btn("puck-action-move-down").disabled).toBe(true);
    expect(btn("puck-action-delete").disabled).toBe(true);
    expect(btn("puck-action-toggle-lock").disabled).toBe(false);
  });
});
