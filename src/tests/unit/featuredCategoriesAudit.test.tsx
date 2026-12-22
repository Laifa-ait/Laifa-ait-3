/**
 * @vitest-environment jsdom
 */
import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { describe, expect, it, vi } from "vitest";
import type { CustomPageSection, CustomPageTheme } from "../../domains/seller/customPage.types";
import type { CategoryLayoutType } from "../../pages/Seller/StoreBuilder/constants/categoryPresetTypes";
import { SectionFeaturedCategories } from "../../components/Store/sections/SectionFeaturedCategories";
import { StoreSectionRenderer } from "../../components/Store/sections/StoreSectionRenderer";
import { CategoryCanvaStyleControls } from "../../pages/Seller/StoreBuilder/components/inspector/category/CategoryCanvaStyleControls";
import { CategoryOverlayAndFinishControls } from "../../pages/Seller/StoreBuilder/components/inspector/category/CategoryOverlayAndFinishControls";
import { getCategoryLayoutCapabilities } from "../../pages/Seller/StoreBuilder/constants/categoryCanvaOptions";
import { resolveCategoryDeviceProfile } from "../../components/Store/sections/category/categoryResponsiveHelper";

const THEME: CustomPageTheme = {
  sector: "mode", primaryColor: "#0F172A", secondaryColor: "#1E293B", accentColor: "#E11D48",
  canvasColor: "#FFFFFF", surfaceColor: "#F8FAFC", fontFamily: "'Plus Jakarta Sans', sans-serif",
  titleFontSizePx: 32, bodyFontSizePx: 15,
};

const ALL_12_LAYOUTS: CategoryLayoutType[] = [
  "grid", "bento", "bubbles", "overlay", "carousel", "pills",
  "mesh-3d", "accordion", "arch", "polaroid", "magazine", "glass-dock",
];

function makeCatSection(
  settings: Record<string, unknown> = {},
  styles: CustomPageSection<"featured_categories">["styles"] = {}
): CustomPageSection<"featured_categories"> {
  return {
    id: "cat_1", type: "featured_categories", title: "Nos Rayons", order: 0, isVisible: true, styles,
    settings: {
      title: "Parcourir nos Rayons", subtitle: "Sélection artisanale",
      layout: "grid", aspectRatio: "16/9", borderRadius: "lg", overlayOpacity: 45,
      hoverEffect: "none", showTitle: true, showBadge: true, showItemCount: true,
      columnsDesktop: 3, columnsMobile: 2,
      categories: [
        {
          id: "c1", name: "Mode Femme", slug: "mode-femme", subtitle: "Nouveautés",
          badge: "NOUVEAU", itemCount: 14,
          imageUrl: "https://images.unsplash.com/photo-1556905055-8f358a7a47b2?w=600",
        },
        {
          id: "c2", name: "Beauté & Soins", slug: "beaute", subtitle: "Sérums",
          badge: "TOP", itemCount: 9,
          imageUrl: "https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?w=600",
        },
      ],
      ...settings,
    } as CustomPageSection<"featured_categories">["settings"],
  };
}

function mount(ui: React.ReactElement): { container: HTMLDivElement; unmount: () => void } {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);
  act(() => root.render(ui));
  return { container, unmount: () => { act(() => root.unmount()); container.remove(); } };
}

describe("Featured Categories (Navigation par rayon) full 12-model audit", () => {
  it("renders all 12 layouts cleanly with imageFilter, showBadge, and custom dark Color Scheme", () => {
    for (const layout of ALL_12_LAYOUTS) {
      const sec = makeCatSection(
        { layout, showBadge: true, showItemCount: true },
        { colorScheme: "scheme_4", backgroundColor: "#090D16", cardBgColor: "#111827", imageFilterPreset: "bw-art" }
      );
      const { container, unmount } = mount(<SectionFeaturedCategories section={sec} theme={THEME} />);
      expect(container.querySelector(`[data-category-model="${layout}"]`)).not.toBeNull();
      const imgs = Array.from(container.querySelectorAll("img"));
      expect(imgs.length).toBeGreaterThan(0);
      expect(imgs.some((img) => img.style.filter.includes("saturate(0%)"))).toBe(true);
      expect(container.textContent).toContain("NOUVEAU");
      unmount();
    }
  });

  it("applies aspectRatio and cardRadius on grid & glass-dock, and hides badge on overlay when showBadge is false", () => {
    const gridSec = makeCatSection({ layout: "grid", aspectRatio: "16/9", borderRadius: "none" });
    const gMount = mount(<SectionFeaturedCategories section={gridSec} theme={THEME} />);
    const media = gMount.container.querySelector('[data-testid="category-grid-media"]') as HTMLElement;
    expect(media.className).toContain("aspect-video");
    expect(media.className).toContain("rounded-none");
    gMount.unmount();

    const glassSec = makeCatSection({ layout: "glass-dock", aspectRatio: "1/1", columnsDesktop: 2 });
    const gdMount = mount(<SectionFeaturedCategories section={glassSec} theme={THEME} />);
    const gdCard = gdMount.container.querySelector("article") as HTMLElement;
    expect(gdCard.className).toContain("aspect-square");
    gdMount.unmount();

    const ovSec = makeCatSection({ layout: "overlay", showBadge: false, overlayOpacity: 0 });
    const ovMount = mount(<SectionFeaturedCategories section={ovSec} theme={THEME} />);
    expect(ovMount.container.textContent).not.toContain("35MM RAW");
    expect(ovMount.container.textContent).not.toContain("NOUVEAU");
    const scrim = ovMount.container.querySelector('[data-testid="category-card-scrim"]') as HTMLElement;
    expect(scrim.style.background).toBe("");
    ovMount.unmount();
  });

  it("tints overlay scrims with styles.overlayColor and supports 0% transparent overlay", () => {
    const bentoTinted = makeCatSection(
      { layout: "bento", overlayOpacity: 50 },
      { overlayColor: "#1D4ED8" }
    );
    const b1 = mount(<SectionFeaturedCategories section={bentoTinted} theme={THEME} />);
    const scrim = b1.container.querySelector('[data-testid="category-card-scrim"]') as HTMLElement;
    expect(scrim.style.background).toContain("rgba(29, 78, 216");
    b1.unmount();

    const bentoClear = makeCatSection({ layout: "bento", overlayOpacity: 0 }, { overlayColor: "#1D4ED8" });
    const b2 = mount(<SectionFeaturedCategories section={bentoClear} theme={THEME} />);
    expect((b2.container.querySelector('[data-testid="category-card-scrim"]') as HTMLElement).style.background).toBe("");
    b2.unmount();
  });

  it("renders bubbleRing modes truthfully (gradient / solid / none) and keeps static hover when hoverEffect is none", () => {
    const grad = mount(<SectionFeaturedCategories section={makeCatSection({ layout: "bubbles", bubbleRing: "gradient", hoverEffect: "none" })} theme={THEME} />);
    const gradRing = grad.container.querySelector('[data-testid="category-bubble-ring"]') as HTMLElement;
    expect(gradRing.style.backgroundImage).toContain("linear-gradient");
    expect((grad.container.querySelector("img") as HTMLElement).className).not.toContain("group-hover:scale");
    grad.unmount();

    const solid = mount(<SectionFeaturedCategories section={makeCatSection({ layout: "bubbles", bubbleRing: "solid" })} theme={THEME} />);
    const solidRing = solid.container.querySelector('[data-testid="category-bubble-ring"]') as HTMLElement;
    expect(solidRing.style.border).toContain("2px solid");
    solid.unmount();

    const none = mount(<SectionFeaturedCategories section={makeCatSection({ layout: "bubbles", bubbleRing: "none" })} theme={THEME} />);
    const noneRing = none.container.querySelector('[data-testid="category-bubble-ring"]') as HTMLElement;
    expect(noneRing.style.backgroundImage).toBe("");
    expect(noneRing.style.border).toBe("");
    none.unmount();
  });

  it("applies 3. Appareils responsive font sizes, responsive mobile columns, and cardMaterial", () => {
    const sec = makeCatSection(
      {
        layout: "pills",
        responsive: { mobile: { titleFontSizePx: 22, bodyFontSizePx: 12, columns: 1 } },
      },
      { cardMaterial: "frosted-crystal", cardBgColor: "#FFFFFF" }
    );
    const { container, unmount } = mount(
      <StoreSectionRenderer section={sec} theme={THEME} products={[]} previewViewport="mobile" />
    );
    const h2 = container.querySelector("h2") as HTMLElement;
    expect(h2.style.fontSize).toBe("19px");
    const grid = container.querySelector('[data-category-model="pills"]') as HTMLElement;
    expect(grid.className).toContain("grid-cols-1");
    const pillCard = container.querySelector("article") as HTMLElement;
    expect(pillCard.style.backdropFilter).toBe("blur(12px)");
    unmount();
  });

  it("exposes accurate bubbleRing labels and 0% overlay min in inspector controls", () => {
    const onSettingsChange = vi.fn();
    const step3 = mount(
      <CategoryCanvaStyleControls
        step={3}
        settings={{ layout: "bubbles", bubbleRing: "gradient" }}
        onSettingsChange={onSettingsChange}
      />
    );
    expect(step3.container.textContent).toContain("Bague Dégradée");
    expect(step3.container.textContent).toContain("Sans anneau");
    expect(step3.container.textContent).not.toContain("Or Doré");
    step3.unmount();

    const ovCtrl = mount(
      <CategoryOverlayAndFinishControls
        mode="title-only"
        settings={{ showTitle: true, overlayOpacity: 0 }}
        currentLayout="bento"
        currentTextPos="overlay-bottom"
        currentHover="lift"
        overlayOpacity={0}
        isOverlayActive
        onSettingsChange={onSettingsChange}
      />
    );
    const slider = ovCtrl.container.querySelector('input[type="range"]') as HTMLInputElement;
    expect(slider.min).toBe("0");
    ovCtrl.unmount();
  });

  it("enables overlay contrast for carousel & magazine and tablet [2, 3] cols with hasCustomColumns reset", () => {
    expect(getCategoryLayoutCapabilities("carousel", "below", true).supportsOverlayContrast).toBe(true);
    expect(getCategoryLayoutCapabilities("magazine", "below", true).supportsOverlayContrast).toBe(true);
    expect(getCategoryLayoutCapabilities("grid", "below", true).recommendedTabletCols).toEqual([2, 3]);
    expect(resolveCategoryDeviceProfile({ layout: "grid", columnsTablet: 3 }, "tablet").hasCustomColumns).toBe(true);
    expect(resolveCategoryDeviceProfile({ layout: "grid" }, "tablet").hasCustomColumns).toBe(false);
  });

  it("decouples bento glassmorphism from framed cardSkin and separates hover zoom vs lift", () => {
    const bOn = mount(<SectionFeaturedCategories section={makeCatSection({ layout: "bento", cardSkin: "framed", glassmorphism: true })} theme={THEME} />);
    const dockOn = bOn.container.querySelector('[data-testid="bento-title-dock"]') as HTMLElement;
    expect(dockOn.getAttribute("data-glass")).toBe("on");
    expect(dockOn.style.backdropFilter).toContain("blur");
    bOn.unmount();

    const bOff = mount(<SectionFeaturedCategories section={makeCatSection({ layout: "bento", cardSkin: "framed", glassmorphism: false })} theme={THEME} />);
    expect((bOff.container.querySelector('[data-testid="bento-title-dock"]') as HTMLElement).getAttribute("data-glass")).toBe("off");
    bOff.unmount();

    const zoomSec = mount(<SectionFeaturedCategories section={makeCatSection({ layout: "grid", hoverEffect: "zoom" })} theme={THEME} />);
    expect((zoomSec.container.querySelector("article") as HTMLElement).className).not.toContain("hover:-translate-y");
    expect((zoomSec.container.querySelector("img") as HTMLElement).className).toContain("group-hover:scale");
    zoomSec.unmount();
  });

  it("never leaks fake Collection or Capsule placeholders when showTitle is false across layouts", () => {
    for (const layout of ["glass-dock", "arch", "polaroid", "accordion", "mesh-3d", "bubbles"] as CategoryLayoutType[]) {
      const m = mount(<SectionFeaturedCategories section={makeCatSection({ layout, showTitle: false, showBadge: false, showItemCount: false })} theme={THEME} />);
      expect(m.container.textContent).not.toContain("Capsule Glass 3D");
      expect(m.container.textContent).not.toContain("Collection");
      if (layout === "bubbles") expect(m.container.querySelector("h3")).toBeNull();
      m.unmount();
    }
  });

  it("locks carousel signature skin and resets dark-glass cardSkin when switching from bento to arch", () => {
    const onSettingsChange = vi.fn();
    const carStep = mount(<CategoryCanvaStyleControls step={2} settings={{ layout: "carousel" }} onSettingsChange={onSettingsChange} />);
    expect(carStep.container.textContent).toContain("Slide Lookbook Cinéma");
    carStep.unmount();

    const swStep = mount(<CategoryCanvaStyleControls step={2} settings={{ layout: "bento", cardSkin: "dark-glass" }} onSettingsChange={onSettingsChange} />);
    const archBtn = Array.from(swStep.container.querySelectorAll("button")).find((b) => b.textContent?.includes("Arche"));
    expect(archBtn).toBeDefined();
    act(() => archBtn?.click());
    expect(onSettingsChange).toHaveBeenCalledWith(expect.objectContaining({ layout: "arch", cardSkin: "editorial" }));
    swStep.unmount();
  });

  it("applies borderless and distinct cardSkin styles on bubbles even with stale cardBgColor/cardMaterial", () => {
    const stale = { cardBgColor: "#B3B3B3", cardMaterial: "frosted-crystal" as const };
    const b0 = mount(<SectionFeaturedCategories section={makeCatSection({ layout: "bubbles", cardSkin: "borderless", bubbleRing: "gradient" }, stale)} theme={THEME} />);
    expect((b0.container.querySelector("article") as HTMLElement).style.backgroundColor).toBe("");
    expect((b0.container.querySelector('[data-testid="category-bubble-ring"]') as HTMLElement).getAttribute("data-ring-mode")).toBe("none");
    b0.unmount();
    const ed = mount(<SectionFeaturedCategories section={makeCatSection({ layout: "bubbles", cardSkin: "editorial", bubbleRing: "gradient" }, stale)} theme={THEME} />);
    expect((ed.container.querySelector("article") as HTMLElement).className).toContain("border-0");
    expect((ed.container.querySelector('[data-testid="category-bubble-ring"]') as HTMLElement).getAttribute("data-ring-mode")).toBe("gradient");
    ed.unmount();
    const fr = mount(<SectionFeaturedCategories section={makeCatSection({ layout: "bubbles", cardSkin: "framed" }, stale)} theme={THEME} />);
    expect((fr.container.querySelector("article") as HTMLElement).className).toContain("border-2");
    fr.unmount();
  });
});
