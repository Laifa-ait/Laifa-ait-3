// @vitest-environment jsdom
import React, { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { CustomPageSection } from "../../domains/seller/customPage.types";

vi.mock("react-hot-toast", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));
vi.mock("../../pages/Seller/StoreBuilder/engine/PuckEditorAdapter", () => ({
  useIsInsidePuckEditor: () => true,
}));
vi.mock("../../pages/Seller/StoreBuilder/engine/StudioPuckLayersSection", () => ({
  PuckStructuralStateBridge: () => null,
  StudioPuckLayersSection: () => null,
}));

import { createStableSectionMutationHandlers } from "../../pages/Seller/StoreBuilder/hooks/studioSectionMutations";
import { AddSectionModal } from "../../pages/Seller/StoreBuilder/components/AddSectionModal";
import { DeleteSectionModal } from "../../pages/Seller/StoreBuilder/components/studio/DeleteSectionModal";
import { SectionCard, resolveDropReorderTarget } from "../../pages/Seller/StoreBuilder/components/studio/SectionCard";
import { SectionSubBlocksTree } from "../../pages/Seller/StoreBuilder/components/studio/SectionSubBlocksTree";
import { SectionStaticSubBlocks } from "../../pages/Seller/StoreBuilder/components/studio/SectionStaticSubBlocks";
import { SectionTreePanel } from "../../pages/Seller/StoreBuilder/components/studio/SectionTreePanel";
import { useStudioStore } from "../../pages/Seller/StoreBuilder/store/useStudioStore";

const makeSec = (id: string, type: CustomPageSection["type"], order: number, overrides: Partial<CustomPageSection> = {}): CustomPageSection => ({
  id,
  type,
  title: `Titre ${id}`,
  settings: {} as CustomPageSection["settings"],
  styles: { containerWidth: "contained", paddingY: "md", borderRadius: "none" },
  isVisible: true,
  order,
  ...overrides,
});

const roots: Array<{ root: Root; container: HTMLDivElement }> = [];
const mount = (ui: React.ReactElement): HTMLDivElement => {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);
  roots.push({ root, container });
  act(() => { root.render(ui); });
  return container;
};

describe("Partie 3 — Panneau Gauche (Structure & Calques)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useStudioStore.setState({ studioTheme: "dark", selectedSectionId: null, selectedSubElement: null, activeCustomPageId: null });
  });

  afterEach(() => {
    while (roots.length > 0) {
      const entry = roots.pop()!;
      act(() => { entry.root.unmount(); });
      entry.container.remove();
    }
  });

  it("inserts blueprint sections atomically via addSectionsBatch and preserves sequential addSection", () => {
    const pushState = vi.fn();
    const setSelectedSectionId = vi.fn();
    const ctxRef = {
      current: { sections: [] as CustomPageSection[], selectedSectionId: null, setSelectedSectionId, pushState, products: [] },
    };
    const handlers = createStableSectionMutationHandlers(ctxRef);
    const batch = (["hero_banner", "featured_categories", "featured_products", "delivery_info", "verified_reviews"] as const).map(
      (type, i) => ({ type, defaultSettings: {}, defaultTitle: `Pack ${i + 1}` })
    );
    const inserted = handlers.addSectionsBatch(batch);
    expect(pushState).toHaveBeenCalledTimes(1);
    expect(inserted).toHaveLength(5);
    expect(inserted?.map((s) => s.order)).toEqual([0, 1, 2, 3, 4]);

    handlers.addSection("brand_story", {}, "Histoire");
    handlers.addSection("faq_accordion", {}, "FAQ");
    expect(ctxRef.current.sections).toHaveLength(7);
    expect(ctxRef.current.sections.map((s) => s.order)).toEqual([0, 1, 2, 3, 4, 5, 6]);
  });

  it("blocks reorderSections when source or target is locked and resolves drop positions", () => {
    const pushState = vi.fn();
    const sections = [
      makeSec("s0", "hero_banner", 0),
      makeSec("s1", "featured_products", 1, { settings: { isLocked: true } as CustomPageSection["settings"] }),
      makeSec("s2", "delivery_info", 2),
    ];
    const handlers = createStableSectionMutationHandlers({
      current: { sections, selectedSectionId: null, setSelectedSectionId: vi.fn(), pushState, products: [] },
    });
    handlers.reorderSections(0, 1);
    handlers.reorderSections(1, 2);
    expect(pushState).not.toHaveBeenCalled();

    handlers.reorderSections(0, 2);
    expect(pushState).toHaveBeenCalledTimes(1);

    expect(resolveDropReorderTarget(0, 2, "before")).toBe(1);
    expect(resolveDropReorderTarget(0, 2, "after")).toBe(2);
    expect(resolveDropReorderTarget(2, 0, "before")).toBe(0);
    expect(resolveDropReorderTarget(2, 0, "after")).toBe(1);
  });

  it("supports dark portal, dialog Escape, accent-insensitive search, empty state and batch blueprint in AddSectionModal", () => {
    const onClose = vi.fn();
    const onAddSection = vi.fn();
    const onAddSectionsBatch = vi.fn();
    mount(
      <AddSectionModal
        isOpen activeSector="mode" insertAtIndex={1}
        onClose={onClose} onAddSection={onAddSection} onAddSectionsBatch={onAddSectionsBatch}
      />
    );
    const modal = document.body.querySelector('[data-testid="add-section-modal"]');
    expect(modal?.getAttribute("role")).toBe("dialog");
    expect(modal?.parentElement?.getAttribute("data-studio-theme")).toBe("dark");

    const search = document.body.querySelector('[data-testid="add-section-search-input"]') as HTMLInputElement;
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set;
    act(() => {
      setter?.call(search, "banniere");
      search.dispatchEvent(new Event("input", { bubbles: true }));
    });
    expect(document.body.querySelector('[data-testid="add-section-option-hero_banner"]')).not.toBeNull();

    act(() => {
      setter?.call(search, "zzzz-inexistant");
      search.dispatchEvent(new Event("input", { bubbles: true }));
    });
    const empty = document.body.querySelector('[data-testid="add-section-empty-state"]');
    expect(empty).not.toBeNull();
    act(() => { empty?.querySelector("button")?.click(); });
    expect(document.body.querySelector('[data-testid="apply-blueprint-blueprint-mode-flagship"]')).not.toBeNull();

    act(() => {
      (document.body.querySelector('[data-testid="apply-blueprint-blueprint-mode-flagship"]') as HTMLButtonElement).click();
    });
    expect(onAddSectionsBatch).toHaveBeenCalledTimes(1);
    expect(onAddSectionsBatch.mock.calls[0][0]).toHaveLength(5);
    expect(onAddSectionsBatch.mock.calls[0][1]).toBe(1);
    expect(onClose).toHaveBeenCalledTimes(1);

    act(() => { window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" })); });
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it("renders DeleteSectionModal portal in dark theme with dialog semantics and Escape close", () => {
    const onClose = vi.fn();
    const onConfirm = vi.fn();
    const sec = makeSec("del-1", "brand_story", 0, { title: "Notre Histoire" });
    mount(<DeleteSectionModal section={sec} onClose={onClose} onConfirm={onConfirm} />);

    const backdrop = document.body.querySelector('[data-testid="delete-section-modal"]');
    expect(backdrop?.getAttribute("data-studio-theme")).toBe("dark");
    expect(backdrop?.querySelector('[role="dialog"]')?.getAttribute("aria-modal")).toBe("true");
    act(() => { window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" })); });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("renders a single visibility button on selected SectionCard and honors move bounds", () => {
    const sec = makeSec("c1", "hero_banner", 0);
    const c = mount(
      <SectionCard
        sec={sec} idx={1} totalSections={4} disableMoveUp disableMoveDown isSelected
        onSelectSection={vi.fn()} onReorder={vi.fn()} onToggleVisibility={vi.fn()} onRequestDelete={vi.fn()}
      />
    );
    expect(c.querySelectorAll('[data-testid="toggle-visibility-c1"]')).toHaveLength(1);
    expect(c.querySelectorAll('button[aria-label*="Masquer"], button[aria-label*="Afficher"]')).toHaveLength(1);
    expect((c.querySelector('button[aria-label="Monter la section"]') as HTMLButtonElement).disabled).toBe(true);
    expect((c.querySelector('button[aria-label="Descendre la section"]') as HTMLButtonElement).disabled).toBe(true);
  });

  it("blocks sub-block mutations when section is locked and renders dynamic static sub-blocks", () => {
    const lockedCarousel = makeSec("car-1", "promo_carousel", 0, {
      settings: { isLocked: true, slides: [{ id: "sl1", title: "Promo 1", imageUrl: "" }] } as unknown as CustomPageSection["settings"],
    });
    const cLocked = mount(
      <SectionSubBlocksTree sec={lockedCarousel} onSelectSection={vi.fn()} onUpdateSection={vi.fn()} />
    );
    expect(cLocked.querySelector('button[aria-label="Supprimer la slide"]')).toBeNull();
    expect(cLocked.textContent).not.toContain("Ajouter une slide");

    const lookbook = makeSec("lb-1", "lookbook_hotspots", 1, {
      settings: { hotspots: [{ id: "h1" }, { id: "h2" }] } as unknown as CustomPageSection["settings"],
    });
    const cStatic = mount(
      <SectionStaticSubBlocks sec={lookbook} selectedSectionId={null} selectedSubElement={null} onHoverSubBlock={vi.fn()} onFocusSubBlock={vi.fn()} />
    );
    expect(cStatic.textContent).toContain("Repère produit #1");
    expect(cStatic.textContent).toContain("Repère produit #2");
  });

  it("exposes tablist/tab, accent-insensitive type search and body/footer bounds in SectionTreePanel", () => {
    const sections = [
      makeSec("b1", "hero_banner", 0, { title: "Accueil" }),
      makeSec("b2", "featured_categories", 1, { title: "Rayons" }),
      makeSec("b3", "featured_products", 2, { title: "Selection" }),
      makeSec("b4", "brand_story", 3, { title: "A propos" }),
      makeSec("b5", "delivery_info", 4, { title: "Infos rapides" }),
      makeSec("b6", "faq_accordion", 5, { title: "Aide" }),
      makeSec("f1", "contact_footer", 6, { title: "Pied de page" }),
    ];
    const c = mount(
      <SectionTreePanel
        sections={sections} selectedSectionId={null} onSelectSection={vi.fn()}
        onReorder={vi.fn()} onToggleVisibility={vi.fn()} onDeleteSection={vi.fn()} onAddSection={vi.fn()}
      />
    );
    expect(c.querySelector('[role="tablist"]')).not.toBeNull();
    expect(c.querySelectorAll('[role="tab"]')).toHaveLength(2);

    const lastBody = c.querySelector('[data-studio-section-id="b6"]');
    expect((lastBody?.querySelector('button[aria-label="Descendre la section"]') as HTMLButtonElement).disabled).toBe(true);
    const footer = c.querySelector('[data-studio-section-id="f1"]');
    expect((footer?.querySelector('button[aria-label="Monter la section"]') as HTMLButtonElement).disabled).toBe(true);
    expect((footer?.querySelector('button[aria-label="Descendre la section"]') as HTMLButtonElement).disabled).toBe(true);

    const filterInput = c.querySelector('input[placeholder="Filtrer..."]') as HTMLInputElement;
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set;
    act(() => {
      setter?.call(filterInput, "livraison");
      filterInput.dispatchEvent(new Event("input", { bubbles: true }));
    });
    expect(c.querySelector('[data-studio-section-id="b5"]')).not.toBeNull();
    expect(c.querySelector('[data-studio-section-id="b1"]')).toBeNull();
  });
});
