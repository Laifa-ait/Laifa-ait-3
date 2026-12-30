// @vitest-environment jsdom
import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { CustomPageSection } from "../../domains/seller/customPage.types";
import { sanitizeControlledCssClasses } from "../../components/Store/sections/responsiveInheritanceHelper";
import { SectionInspectorPanel } from "../../pages/Seller/StoreBuilder/components/inspector/SectionInspectorPanel";
import { SectionAdvancedTab } from "../../pages/Seller/StoreBuilder/components/inspector/SectionAdvancedTab";
import { SectionResponsiveTab } from "../../pages/Seller/StoreBuilder/components/inspector/SectionResponsiveTab";
import { SectionLayoutTab } from "../../pages/Seller/StoreBuilder/components/inspector/SectionLayoutTab";
import { useStudioStore } from "../../pages/Seller/StoreBuilder/store/useStudioStore";

const HERO_SECTION: CustomPageSection = {
  id: "hero-1",
  type: "hero_banner",
  title: "Bannière principale",
  isVisible: true,
  order: 0,
  settings: { title: "Bienvenue", textAlignment: "left", contentPosition: "center-left" },
  styles: { paddingY: 32, paddingX: 20 },
} as CustomPageSection;

function renderInDom(node: React.ReactElement) {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);
  act(() => { root.render(node); });
  return { container, unmount: () => { act(() => root.unmount()); container.remove(); } };
}

describe("Partie 8 — Inspecteur Droit (Généralités & Onglets de section)", () => {
  beforeEach(() => {
    useStudioStore.setState({ activeInspectorTab: "content", selectedSubElement: null, viewport: "desktop" });
  });

  it("repose sur une liste blanche stricte et définit les 4 classes olmart-* en CSS", () => {
    expect(
      sanitizeControlledCssClasses("olmart-card-elevated fixed inset-0 hidden z-50 opacity-0 shadow-sm javascript:alert(1)")
    ).toBe("olmart-card-elevated shadow-sm");

    const css = readFileSync(resolve(process.cwd(), "src/index.css"), "utf8");
    for (const cls of [".olmart-card-elevated", ".olmart-border-subtle", ".olmart-glass-panel", ".olmart-editorial-frame"]) {
      expect(css).toContain(cls);
    }
  });

  it("corrige le piège selectedSubElement -> onglet Style, supprime <aside> imbriqué et ajoute ARIA", () => {
    useStudioStore.setState({ selectedSubElement: "title", activeInspectorTab: "content" });
    const view = renderInDom(
      <SectionInspectorPanel
        section={HERO_SECTION}
        sections={[HERO_SECTION]}
        products={[]}
        onUpdateSection={vi.fn()}
      />
    );
    expect(view.container.querySelector("aside")).toBeNull();
    expect(view.container.querySelector('[role="tablist"]')).not.toBeNull();
    expect(view.container.querySelector('input[aria-label="Nom de la section"]')).not.toBeNull();
    expect(view.container.querySelector('button[aria-label="Revenir à la section"]')).not.toBeNull();

    const styleTab = view.container.querySelector('[data-testid="inspector-tab-style"]') as HTMLButtonElement;
    act(() => { styleTab.click(); });
    expect(styleTab.getAttribute("aria-selected")).toBe("true");
    expect(useStudioStore.getState().activeInspectorTab).toBe("style");
    expect(view.container.querySelector('[data-testid="inspector-group-responsive"]')?.getAttribute("aria-expanded")).toBe("false");
    expect(view.container.querySelector('[data-testid="inspector-group-advanced"]')?.getAttribute("aria-expanded")).toBe("false");
    view.unmount();
  });

  it("autorise la frappe d'espaces dans customCssClasses et ne duplique plus settings.animation", () => {
    const onSettingsChange = vi.fn();
    const onStylesChange = vi.fn();
    const view = renderInDom(
      <SectionAdvancedTab
        sectionId="hero-1"
        settings={{ customCssClasses: "olmart-card-elevated" }}
        styles={{ animation: "none" }}
        onSettingsChange={onSettingsChange}
        onStylesChange={onStylesChange}
      />
    );
    const input = view.container.querySelector('[data-testid="advanced-css-classes-input"]') as HTMLInputElement;
    const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value")?.set;
    act(() => {
      setter?.call(input, "olmart-card-elevated shadow-sm ");
      input.dispatchEvent(new Event("input", { bubbles: true }));
    });
    expect(input.value).toBe("olmart-card-elevated shadow-sm ");
    act(() => { input.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true })); });
    expect(onSettingsChange).toHaveBeenCalledWith("customCssClasses", "olmart-card-elevated shadow-sm");

    onSettingsChange.mockClear();
    const fadeBtn = Array.from(view.container.querySelectorAll("button")).find((b) => b.textContent?.trim() === "Fondu") as HTMLButtonElement;
    act(() => { fadeBtn.click(); });
    expect(onStylesChange).toHaveBeenCalledWith("animation", "fade");
    expect(onSettingsChange).not.toHaveBeenCalledWith("animation", "fade");
    view.unmount();
  });

  it("synchronise contentPosition/textPosition9 sur hero_banner et aligne colonnes 1-4", () => {
    const onSettingsChange = vi.fn();
    const resp = renderInDom(
      <SectionResponsiveTab
        section={HERO_SECTION}
        settings={HERO_SECTION.settings as Record<string, unknown>}
        styles={HERO_SECTION.styles}
        onSettingsChange={onSettingsChange}
        onStylesChange={vi.fn()}
      />
    );
    expect(resp.container.querySelector('[data-testid="responsive-padding-x-slider"]')).not.toBeNull();
    const centerBtn = Array.from(resp.container.querySelectorAll("button")).find((b) => b.textContent?.trim() === "Centre") as HTMLButtonElement;
    act(() => { centerBtn.click(); });
    expect(onSettingsChange).toHaveBeenCalledWith(expect.objectContaining({
      textAlignment: "center",
      contentPosition: "center",
      textPosition9: "center",
    }));
    resp.unmount();

    const layout = renderInDom(
      <SectionLayoutTab
        sectionType="featured_products"
        styles={{}}
        settings={{ columnsDesktop: 4 }}
        onStylesChange={vi.fn()}
        onSettingsChange={vi.fn()}
      />
    );
    expect(layout.container.querySelector('[data-testid="layout-columns-control"]')?.textContent).toContain("1 col.");
    layout.unmount();
  });
});
