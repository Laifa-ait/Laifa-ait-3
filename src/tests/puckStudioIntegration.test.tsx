// @vitest-environment jsdom
import React, { act } from "react";
import { createRoot, Root } from "react-dom/client";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { CustomPageSection, CustomPageTheme, SellerStoreConfig } from "../domains/seller/customPage.types";
import type { Product } from "../domains/product/product.types";
import { DEFAULT_MODERN_THEME } from "../pages/Seller/StoreBuilder/constants/studioThemeDefaults";
import { PuckPublicRenderer } from "../pages/Seller/StoreBuilder/engine/PuckPublicRenderer";
import { StudioWorkspace } from "../pages/Seller/StoreBuilder/StudioWorkspace";
import { useStudioStore } from "../pages/Seller/StoreBuilder/store/useStudioStore";

const TEST_THEME: CustomPageTheme = {
  ...DEFAULT_MODERN_THEME,
  primaryColor: "#0F172A",
  accentColor: "#005BD3",
};

const TEST_STORE: SellerStoreConfig = {
  sellerId: "seller_puck_1",
  shopName: "Maison Oran Studio",
  shopSlug: "maison-oran",
  wilaya: "Oran",
  theme: TEST_THEME,
  updatedAt: "2026-12-10T10:00:00.000Z",
};

const TEST_PRODUCTS: Product[] = [
  {
    id: "prod_live_1",
    name: "Veste Brodé Artisanale",
    price: 14500,
    category: "Mode",
    stock: 10,
    image: "https://example.com/veste.jpg",
    sellerId: "seller_puck_1",
    status: "active",
  } as Product,
];

const TEST_SECTIONS: CustomPageSection[] = [
  {
    id: "sec_hero_home",
    type: "hero_banner",
    title: "Bannière Oran",
    settings: {
      title: "Collection Hiver Oran",
      subtitle: "Livraison 69 wilayas en 48h",
      ctaText: "Voir le catalogue",
      ctaLink: "#catalogue",
      heroLayout: "editorial-split",
    },
    isVisible: true,
    order: 0,
  },
];

let mountedRoot: Root | null = null;
let mountedContainer: HTMLDivElement | null = null;

function mount(element: React.ReactElement): HTMLDivElement {
  mountedContainer = document.createElement("div");
  document.body.appendChild(mountedContainer);
  mountedRoot = createRoot(mountedContainer);
  act(() => {
    mountedRoot?.render(<MemoryRouter>{element}</MemoryRouter>);
  });
  return mountedContainer;
}

afterEach(() => {
  if (mountedRoot) {
    act(() => {
      mountedRoot?.unmount();
    });
    mountedRoot = null;
  }
  if (mountedContainer) {
    mountedContainer.remove();
    mountedContainer = null;
  }
  useStudioStore.getState().selectSection(null, null);
});

describe("Olmart Studio 3.0 — Puck Visual Editor & Public Renderer Integration", () => {
  it("renders PuckPublicRenderer with nested Slot structural blocks and live product references", () => {
    const puckData = {
      root: { props: { title: "Maison Oran Studio", schemaVersion: 3 } },
      content: [
        {
          type: "SectionContainer",
          props: {
            id: "cont_1",
            label: "Section Vedette",
            maxWidth: "contained",
            paddingY: "md",
            paddingX: "md",
            borderRadius: "md",
            children: [
              {
                type: "RichEditorialText",
                props: {
                  id: "edit_1",
                  heading: "Savoir-faire d'Oran",
                  body: "Pièces limitées cousues main.",
                  ctaLabel: "Découvrir",
                  ctaUrl: "#catalogue",
                  featuredProductIds: ["prod_live_1"],
                },
              },
            ],
          },
        },
        {
          type: "ColumnsGrid",
          props: {
            id: "cols_1",
            columns: "2",
            gap: "md",
            verticalAlign: "stretch",
            stackOnMobile: true,
            columnOne: [
              {
                type: "SpacerBlock",
                props: { id: "sp_1", heightPx: 24, showDivider: true },
              },
            ],
            columnTwo: [],
            columnThree: [],
          },
        },
      ],
    };

    const container = mount(
      <PuckPublicRenderer
        puckData={puckData}
        fallbackSections={TEST_SECTIONS}
        theme={TEST_THEME}
        products={TEST_PRODUCTS}
        storeConfig={TEST_STORE}
      />
    );

    expect(container.querySelector('[data-testid="puck-public-renderer"]')).toBeTruthy();
    expect(container.querySelector('[data-puck-structural="SectionContainer"]')).toBeTruthy();
    expect(container.querySelector('[data-puck-structural="ColumnsGrid"]')).toBeTruthy();
    expect(container.textContent).toContain("Savoir-faire d'Oran");
    expect(container.textContent).toContain("Veste Brodé Artisanale");
    expect(container.textContent).toContain("DA");
  });

  it("renders PuckPublicRenderer cleanly on legacy stores with null puckData", () => {
    const container = mount(
      <PuckPublicRenderer
        puckData={null}
        fallbackSections={TEST_SECTIONS}
        theme={TEST_THEME}
        products={TEST_PRODUCTS}
        storeConfig={TEST_STORE}
      />
    );

    expect(container.querySelector('[data-puck-domain-component="HeroBannerBlock"]')).toBeTruthy();
    expect(container.textContent).toContain("Collection Hiver Oran");
  });

  it("mounts StudioWorkspace with PuckEditorAdapter, exposes Blocs Puck drawer, and emits onPuckDataChange on insert", async () => {
    const onPuckDataChange = vi.fn();
    const container = mount(
      <StudioWorkspace
        saveStatus="saved"
        storeConfig={TEST_STORE}
        sections={TEST_SECTIONS}
        products={TEST_PRODUCTS}
        selectedSectionId="sec_hero_home"
        setSelectedSectionId={vi.fn()}
        addSection={vi.fn()}
        updateSection={vi.fn()}
        reorderSections={vi.fn()}
        deleteSection={vi.fn()}
        toggleVisibility={vi.fn()}
        saveStoreConfig={vi.fn().mockResolvedValue(undefined)}
        publishStudio={vi.fn().mockResolvedValue(true)}
        onPuckDataChange={onPuckDataChange}
      />
    );

    expect(container.querySelector('[data-testid="puck-visual-canvas-host"]')).toBeTruthy();
    const puckRootEl = container.querySelector(".olmart-puck-studio-root > .Puck") as HTMLElement | null;
    expect(puckRootEl?.style.height).toBe("100%");
    const scrollEl = container.querySelector('[data-testid="studio-canvas-scroll-container"]');
    expect(scrollEl?.className).toContain("overflow-y-auto");
    expect(scrollEl?.className).toContain("touch-pan-y");

    const puckBlocksTabBtn = container.querySelector(
      '[data-testid="tree-tab-puck-blocks-btn"]'
    ) as HTMLButtonElement | null;
    expect(puckBlocksTabBtn).toBeTruthy();

    await act(async () => {
      puckBlocksTabBtn?.click();
      await new Promise((r) => setTimeout(r, 0));
    });

    let drawerEl: Element | null = null;
    for (let i = 0; i < 40 && !drawerEl; i += 1) {
      await act(async () => { await new Promise((r) => setTimeout(r, 15)); });
      drawerEl = container.querySelector('[data-testid="studio-puck-blocks-drawer"]');
    }
    expect(drawerEl).toBeTruthy();

    const insertContainerBtn = container.querySelector(
      '[data-testid="puck-quick-insert-SectionContainer"]'
    ) as HTMLButtonElement | null;
    expect(insertContainerBtn).toBeTruthy();

    await act(async () => {
      insertContainerBtn?.click();
      await new Promise((r) => setTimeout(r, 0));
    });

    expect(onPuckDataChange).toHaveBeenCalled();
    const lastCallData = onPuckDataChange.mock.calls.at(-1)?.[0] as {
      content: Array<{ type: string }>;
    };
    expect(lastCallData.content.some((item) => item.type === "SectionContainer")).toBe(true);
    expect(container.querySelector('[data-testid="puck-structural-inspector"]')).toBeTruthy();
  });

  it("uses a single unified 2-tab inspector (zero Champs Puck toggle) and keeps floating dock clickable inside Puck", () => {
    const updateSection = vi.fn();
    const container = mount(
      <StudioWorkspace
        saveStatus="idle" storeConfig={TEST_STORE} sections={TEST_SECTIONS} products={TEST_PRODUCTS}
        selectedSectionId="sec_hero_home" setSelectedSectionId={vi.fn()} addSection={vi.fn()}
        updateSection={updateSection} reorderSections={vi.fn()} deleteSection={vi.fn()}
        toggleVisibility={vi.fn()} saveStoreConfig={vi.fn().mockResolvedValue(undefined)}
        publishStudio={vi.fn().mockResolvedValue(true)}
      />
    );

    const lockBtn = container.querySelector('[data-testid="dock-toggle-lock"]') as HTMLButtonElement | null;
    expect(lockBtn).toBeTruthy();
    act(() => { lockBtn?.click(); });
    expect(updateSection).toHaveBeenCalledWith("sec_hero_home", expect.objectContaining({ settings: expect.objectContaining({ isLocked: true }) }));

    expect(container.querySelector('[data-testid="inspector-mode-olmart-btn"]')).toBeNull();
    expect(container.querySelector('[data-testid="inspector-mode-puck-btn"]')).toBeNull();
    expect(container.querySelector('[data-testid="puck-fields-inspector"]')).toBeNull();
    expect(container.querySelector('[data-testid="inspector-unified-2-tabs"]')).toBeTruthy();

    const contentDockBtn = container.querySelector('[data-testid="dock-open-content"]') as HTMLButtonElement | null;
    expect(contentDockBtn).toBeTruthy();
    act(() => { contentDockBtn?.click(); });
    expect(container.querySelector('[data-testid="section-inspector-panel"]')).toBeTruthy();
  });
});
