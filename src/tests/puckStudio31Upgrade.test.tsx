// @vitest-environment jsdom
import React, { act } from "react";
import { createRoot, Root } from "react-dom/client";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import type {
  CustomPageSection,
  CustomPageTheme,
  SellerStoreConfig,
  StoreCustomPageItem,
} from "../domains/seller/customPage.types";
import type { Product } from "../domains/product/product.types";
import { DEFAULT_MODERN_THEME } from "../pages/Seller/StoreBuilder/constants/studioThemeDefaults";
import {
  normalizeLegacyOrRichHtml,
  sanitizePuckRichTextHtml,
} from "../security/puckRichTextSanitizer";
import {
  validateAndSanitizePuckLayout,
  validateCustomPagesPuckLayouts,
} from "../security/puckLayoutValidator";
import {
  ColumnsGridConfig,
  SectionContainerConfig,
} from "../pages/Seller/StoreBuilder/engine/catalog/layoutContainerComponents";
import {
  RichEditorialTextConfig,
  SpacerBlockConfig,
} from "../pages/Seller/StoreBuilder/engine/catalog/editorialComponents";
import { buildInitialPuckDataForCustomPage } from "../pages/Seller/StoreBuilder/engine/puckCustomPageHelper";
import { PuckPublicRenderer } from "../pages/Seller/StoreBuilder/engine/PuckPublicRenderer";
import { useStudioUndoRedo } from "../pages/Seller/StoreBuilder/hooks/useStudioUndoRedo";
import { StudioWorkspace } from "../pages/Seller/StoreBuilder/StudioWorkspace";
import { useStudioStore } from "../pages/Seller/StoreBuilder/store/useStudioStore";

const THEME: CustomPageTheme = { ...DEFAULT_MODERN_THEME, primaryColor: "#0F172A", accentColor: "#005BD3" };
const STORE: SellerStoreConfig = {
  sellerId: "seller_31",
  shopName: "Atelier Bejaia 3.1",
  shopSlug: "atelier-bejaia",
  wilaya: "Béjaïa",
  theme: THEME,
  updatedAt: "2026-12-11T10:00:00.000Z",
};
const PRODUCTS: Product[] = [
  {
    id: "prod_31_1",
    name: "Crème Apaisante Dermo",
    price: 3800,
    category: "Parapharmacie",
    stock: 15,
    image: "https://example.com/creme.jpg",
    sellerId: "seller_31",
    status: "active",
  } as Product,
];
const SECTIONS: CustomPageSection[] = [
  {
    id: "sec_hero_31",
    type: "hero_banner",
    title: "Bannière 3.1",
    settings: { title: "Bienvenue 3.1", subtitle: "Livraison 69 wilayas", heroLayout: "editorial-split" },
    isVisible: true,
    order: 0,
  },
];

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
  useStudioStore.getState().selectSection(null, null);
  useStudioStore.getState().setActiveCustomPageId(null);
});

describe("Olmart Studio 3.1.0.0 — Full Puck Capabilities & Security Suite", () => {
  it("strips XSS vectors in rich text while preserving safe TipTap HTML and upgrading legacy plain text", () => {
    const dirty = `<p style="text-align: center; color: red;" onclick="alert(1)">Texte <strong>sûr</strong> <script>alert("xss")</script><iframe src="https://evil.test"></iframe><a href="javascript:alert(2)">piège</a><a href="https://olmart.dz/promo">offre</a></p>`;
    const clean = sanitizePuckRichTextHtml(dirty);
    expect(clean).not.toContain("<script");
    expect(clean).not.toContain("<iframe");
    expect(clean).not.toContain("onclick");
    expect(clean).not.toContain("javascript:");
    expect(clean).toContain("<strong>sûr</strong>");
    expect(clean).toContain('style="text-align: center"');
    expect(clean).toContain('href="https://olmart.dz/promo"');
    expect(clean).toContain('rel="noopener noreferrer"');

    const upgraded = normalizeLegacyOrRichHtml("Ligne 1\nLigne 2");
    expect(upgraded).toContain("<p>Ligne 1<br />Ligne 2</p>");
  });

  it("sanitizes rich text and validates custom page Puck trees on server validator", () => {
    const rawLayout = {
      root: { props: { title: "Vitrine", schemaVersion: 3, studioVersion: "3.1.0.0" } },
      content: [
        {
          type: "RichEditorialText",
          props: {
            id: "ed_1",
            heading: "Histoire",
            body: `<p>Qualité <strong>DZ</strong></p><img src=x onerror=alert(1)>`,
            featuredProductIds: ["prod_31_1"],
          },
        },
      ],
    };
    const res = validateAndSanitizePuckLayout(rawLayout);
    expect(res.referencedProductIds).toContain("prod_31_1");
    expect(String(res.puckData.content[0].props.body)).not.toContain("onerror");
    expect(String(res.puckData.content[0].props.body)).toContain("<strong>DZ</strong>");

    const customPages: StoreCustomPageItem[] = [
      {
        id: "cp_ramadan",
        title: "Promo Ramadan",
        slug: "promo-ramadan",
        templateId: "collection",
        isPublished: true,
        puckData: rawLayout,
        updatedAt: "2026-12-11T10:00:00.000Z",
      },
    ];
    const cpValidated = validateCustomPagesPuckLayouts(customPages);
    expect(cpValidated.referencedProductIds).toContain("prod_31_1");
    expect(cpValidated.pages[0].puckSchemaVersion).toBe(3);
  });

  it("enforces dynamic resolveFields and Slot disallow governance on Studio 3.1 blocks", () => {
    const baseColFields = ColumnsGridConfig.fields!;
    const resolved2 = ColumnsGridConfig.resolveFields!(
      { props: { ...ColumnsGridConfig.defaultProps!, id: "c1", columns: "2", columnOne: [], columnTwo: [], columnThree: [] } },
      { fields: baseColFields, lastFields: baseColFields, lastData: null, changed: {}, metadata: {}, appState: {} as never, parent: null }
    ) as Record<string, unknown>;
    expect("columnThree" in resolved2).toBe(false);

    const resolved3 = ColumnsGridConfig.resolveFields!(
      { props: { ...ColumnsGridConfig.defaultProps!, id: "c1", columns: "3", columnOne: [], columnTwo: [], columnThree: [] } },
      { fields: baseColFields, lastFields: baseColFields, lastData: null, changed: {}, metadata: {}, appState: {} as never, parent: null }
    ) as Record<string, unknown>;
    expect("columnThree" in resolved3).toBe(true);

    const spacerHidden = SpacerBlockConfig.resolveFields!(
      { props: { ...SpacerBlockConfig.defaultProps!, id: "s1", showDivider: false } },
      { fields: SpacerBlockConfig.fields!, lastFields: SpacerBlockConfig.fields!, lastData: null, changed: {}, metadata: {}, appState: {} as never, parent: null }
    ) as Record<string, unknown>;
    expect("dividerColor" in spacerHidden).toBe(false);

    const richNoCta = RichEditorialTextConfig.resolveFields!(
      { props: { ...RichEditorialTextConfig.defaultProps!, id: "r1", ctaLabel: "" } },
      { fields: RichEditorialTextConfig.fields!, lastFields: RichEditorialTextConfig.fields!, lastData: null, changed: {}, metadata: {}, appState: {} as never, parent: null }
    ) as Record<string, unknown>;
    expect("ctaUrl" in richNoCta).toBe(false);

    expect((SectionContainerConfig.fields!.children as { disallow?: string[] }).disallow).toContain("ContactFooterBlock");
    const colOneDisallow = (ColumnsGridConfig.fields!.columnOne as { disallow?: string[] }).disallow || [];
    expect(colOneDisallow).toContain("ContactFooterBlock");
    expect(colOneDisallow).not.toContain("ColumnsGrid");
    expect(colOneDisallow).not.toContain("HeroBannerBlock");
  });

  it("supports unified puckData Undo/Redo even when only structural Puck blocks change", () => {
    const onRestore = vi.fn();
    let api!: ReturnType<typeof useStudioUndoRedo>;
    const Harness: React.FC = () => {
      api = useStudioUndoRedo(SECTIONS, vi.fn(), {
        initialPuckData: { root: { props: { title: "v1" } }, content: [] },
        onPuckDataRestore: onRestore,
      });
      return null;
    };
    mount(<Harness />);

    const nextPuck = { root: { props: { title: "v1" } }, content: [{ type: "SpacerBlock", props: { id: "sp_1", heightPx: 40 } }] };
    act(() => { api.pushState(SECTIONS, undefined, "Ajout bloc structurel", nextPuck); });
    expect(api.canUndo).toBe(true);

    act(() => { api.undo(); });
    expect(onRestore).toHaveBeenCalledWith({ root: { props: { title: "v1" } }, content: [] });
    expect(api.canRedo).toBe(true);

    act(() => { api.redo(); });
    expect(onRestore).toHaveBeenLastCalledWith(nextPuck);
  });

  it("inserts 1-click Multi-Column Preset 3.1 and renders custom campaign page safely via PuckPublicRenderer", async () => {
    const onPuckDataChange = vi.fn();
    const dom = mount(
      <StudioWorkspace
        saveStatus="saved" storeConfig={STORE} sections={SECTIONS} products={PRODUCTS}
        selectedSectionId="sec_hero_31" setSelectedSectionId={vi.fn()} addSection={vi.fn()}
        updateSection={vi.fn()} reorderSections={vi.fn()} deleteSection={vi.fn()}
        toggleVisibility={vi.fn()} saveStoreConfig={vi.fn().mockResolvedValue(undefined)}
        publishStudio={vi.fn().mockResolvedValue(true)} onPuckDataChange={onPuckDataChange}
      />
    );

    const blocksTab = dom.querySelector('[data-testid="tree-tab-puck-blocks-btn"]') as HTMLButtonElement | null;
    await act(async () => { blocksTab?.click(); await new Promise((r) => setTimeout(r, 0)); });
    let presetBtn: HTMLButtonElement | null = null;
    for (let i = 0; i < 40 && !presetBtn; i += 1) {
      await act(async () => { await new Promise((r) => setTimeout(r, 15)); });
      presetBtn = dom.querySelector('[data-testid="puck-preset-insert-parapharmacie-soins"]') as HTMLButtonElement | null;
    }
    expect(presetBtn).toBeTruthy();
    await act(async () => { presetBtn?.click(); await new Promise((r) => setTimeout(r, 0)); });

    const emitted = onPuckDataChange.mock.calls.at(-1)?.[0] as { content: Array<{ type: string }> };
    expect(emitted.content.some((b) => b.type === "SectionContainer")).toBe(true);

    const campaignPage: StoreCustomPageItem = {
      id: "cp_aid",
      title: "Campagne Aïd 2026",
      slug: "campagne-aid",
      subtitle: "Livraison offerte dès 8000 DA",
      templateId: "collection",
      isPublished: true,
      productIds: ["prod_31_1"],
      updatedAt: "2026-12-11T10:00:00.000Z",
    };
    const cpPuck = buildInitialPuckDataForCustomPage(campaignPage, STORE.shopName);
    const pubDom = mount(
      <PuckPublicRenderer
        puckData={cpPuck}
        fallbackSections={SECTIONS}
        theme={THEME}
        products={PRODUCTS}
        storeConfig={STORE}
      />
    );
    expect(pubDom.textContent).toContain("Campagne Aïd 2026");
    expect(pubDom.textContent).toContain("Crème Apaisante Dermo");
  });
});
