/**
 * @vitest-environment jsdom
 */
import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { describe, expect, it, vi } from "vitest";
import type {
  CustomPageSection,
  CustomPageTheme,
  PromoCarouselStyleVariant,
} from "../../domains/seller/customPage.types";
import { SectionPromoCarousel } from "../../components/Store/sections/SectionPromoCarousel";
import { StoreSectionRenderer } from "../../components/Store/sections/StoreSectionRenderer";
import { buildSectionColorGroups } from "../../pages/Seller/StoreBuilder/components/inspector/controls/sectionColorSlotsConfig";
import { CarouselDesignAndPresetTab } from "../../pages/Seller/StoreBuilder/components/inspector/carousel/CarouselDesignAndPresetTab";
import { PromoActiveSlideForm } from "../../pages/Seller/StoreBuilder/components/inspector/carousel/PromoActiveSlideForm";
import { CAROUSEL_CAMPAIGN_PRESETS } from "../../pages/Seller/StoreBuilder/constants/carouselPresets";

const THEME: CustomPageTheme = {
  sector: "mode", primaryColor: "#0F172A", secondaryColor: "#1E293B", accentColor: "#E11D48",
  canvasColor: "#FFFFFF", surfaceColor: "#F8FAFC", fontFamily: "'Plus Jakarta Sans', sans-serif",
  titleFontSizePx: 40, bodyFontSizePx: 16,
};

function makeCarouselSection(
  overrides: Partial<CustomPageSection<"promo_carousel">["settings"]> = {},
  styles: CustomPageSection<"promo_carousel">["styles"] = {}
): CustomPageSection<"promo_carousel"> {
  return {
    id: "promo_1", type: "promo_carousel", order: 0, isVisible: true, styles,
    settings: {
      carouselStyle: "editorial_luxury", bannerHeight: "md", overlayOpacity: 40,
      contentPosition: "bottom-left", autoplay: true, intervalSec: 5,
      showArrows: true, showDots: true, showSlideCounter: true,
      slides: [
        {
          id: "s1", imageUrl: "https://images.unsplash.com/photo-1556905055-8f358a7a47b2?w=800",
          badge: "OFFRE FLASH", title: "Collection Capsule", subtitle: "Livraison 69 Wilayas.",
          highlightPrice: "3 900 DA", ctaText: "Découvrir", link: "#catalog",
        },
        {
          id: "s2", imageUrl: "https://images.unsplash.com/photo-1523381210434-271e8be1f52b?w=800",
          badge: "NOUVEAUTÉ", title: "Édition Automne", subtitle: "Stock limité.",
          highlightPrice: "5 200 DA", ctaText: "Voir", link: "#catalog",
        },
      ],
      ...overrides,
    },
  };
}

function mount(ui: React.ReactElement): { container: HTMLDivElement; unmount: () => void } {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);
  act(() => root.render(ui));
  return { container, unmount: () => { act(() => root.unmount()); container.remove(); } };
}

describe("Promo Carousel (Diaporama promo) full audit", () => {
  it("renders all 5 carousel styles cleanly and respects overlayColor & 0% overlay", () => {
    const stylesList: PromoCarouselStyleVariant[] = [
      "editorial_luxury", "floating_glass", "split_magazine", "offer_spotlight", "lookbook_peek",
    ];
    for (const variant of stylesList) {
      const sec = makeCarouselSection(
        { carouselStyle: variant, overlayOpacity: 0 },
        { overlayColor: "#1E3A8A", containerWidth: "narrow", iconColor: "#10B981" }
      );
      const { container, unmount } = mount(<SectionPromoCarousel section={sec} theme={THEME} />);
      const widthFrame = container.querySelector('[data-testid="promo-carousel-width-frame"]');
      expect(widthFrame?.getAttribute("data-container-width")).toBe("narrow");
      expect(widthFrame?.className).toContain("max-w-3xl");
      const scrim = container.querySelector('[data-testid="promo-slide-scrim"]') as HTMLElement | null;
      if (scrim) expect(scrim.style.background).toBe("");
      if (variant === "editorial_luxury") {
        expect(container.querySelector('[data-testid="promo-carousel-progress-bar"]')).not.toBeNull();
      }
      if (variant === "lookbook_peek") {
        const nextLabel = container.querySelector('[data-testid="promo-lookbook-next-label"]') as HTMLElement | null;
        expect(nextLabel?.style.color).toBe("rgb(16, 185, 129)");
      }
      unmount();
    }
  });

  it("applies custom overlayColor tint when overlayOpacity > 0", () => {
    const sec = makeCarouselSection(
      { carouselStyle: "editorial_luxury", overlayOpacity: 50 },
      { overlayColor: "#1E3A8A" }
    );
    const { container, unmount } = mount(<SectionPromoCarousel section={sec} theme={THEME} />);
    const scrim = container.querySelector('[data-testid="promo-slide-scrim"]') as HTMLElement;
    expect(scrim.style.background).toContain("rgba(30, 58, 138");
    unmount();
  });

  it("supports light Color Schemes, cardMaterial, and alignment on split_magazine and floating_glass", () => {
    const splitSec = makeCarouselSection(
      { carouselStyle: "split_magazine", contentPosition: "center" },
      { colorScheme: "scheme_1", backgroundColor: "#FFFFFF", cardBgColor: "#FFFFFF", cardBorderColor: "#CBD5E1" }
    );
    const splitMount = mount(<SectionPromoCarousel section={splitSec} theme={THEME} />);
    const panel = splitMount.container.querySelector('[data-testid="promo-split-text-panel"]') as HTMLElement;
    expect(panel.style.backgroundColor).toBe("rgb(255, 255, 255)");
    expect(panel.className).toContain("text-center");
    expect(panel.className).toContain("justify-center");
    expect((splitMount.container.querySelector("h2") as HTMLElement).style.color).toBe("rgb(15, 23, 42)");
    splitMount.unmount();

    const glassSec = makeCarouselSection(
      { carouselStyle: "floating_glass" },
      { cardBgColor: "#FFFFFF", cardMaterial: "solid-matte", cardBorderColor: "#94A3B8" }
    );
    const glassMount = mount(<SectionPromoCarousel section={glassSec} theme={THEME} />);
    const glassCard = glassMount.container.querySelector('[data-testid="promo-floating-glass-card"]') as HTMLElement;
    expect(glassCard.style.backdropFilter).toBe("none");
    expect(glassCard.style.backgroundColor).toContain("rgba(255, 255, 255, 0.96)");
    glassMount.unmount();
  });

  it("prevents duplicate badge in offer_spotlight when highlightPrice is empty", () => {
    const sec = makeCarouselSection({
      carouselStyle: "offer_spotlight",
      slides: [{
        id: "s1", imageUrl: "https://images.unsplash.com/photo-1556905055-8f358a7a47b2?w=800",
        badge: "EXCLUSIVITÉ", title: "Veste Studio", ctaText: "Voir", link: "#catalog",
      }],
    });
    const { container, unmount } = mount(<SectionPromoCarousel section={sec} theme={THEME} />);
    expect(((container.textContent || "").match(/EXCLUSIVITÉ/g) || []).length).toBe(1);
    unmount();
  });

  it("hides empty indicator pill when autoplay, counter, and dots are all disabled", () => {
    const sec = makeCarouselSection({ autoplay: false, showSlideCounter: false, showDots: false, showArrows: true });
    const { container, unmount } = mount(<SectionPromoCarousel section={sec} theme={THEME} />);
    expect(container.querySelector('[data-testid="promo-carousel-indicator-pill"]')).toBeNull();
    expect(container.querySelector('[aria-label="Diapositive suivante"]')).not.toBeNull();
    unmount();
  });

  it("applies 3. Appareils responsive alignment & typography without squaring sectionOpacity", () => {
    const sec = makeCarouselSection({
      carouselStyle: "editorial_luxury", contentPosition: "bottom-left", sectionOpacity: 50,
      responsive: { mobile: { textAlignment: "right", titleFontSizePx: 26, bodyFontSizePx: 13 } },
    } as Partial<CustomPageSection<"promo_carousel">["settings"]>);
    const { container, unmount } = mount(
      <StoreSectionRenderer section={sec} theme={THEME} products={[]} previewViewport="mobile" />
    );
    expect((container.querySelector('[data-testid="promo-slide-scrim"]') as HTMLElement).className).toContain("items-end");
    expect((container.querySelector("h2") as HTMLElement).style.fontSize).toBe("22px");
    const opacityNodes = Array.from(container.querySelectorAll<HTMLElement>("*")).filter((el) => el.style.opacity === "0.5");
    expect(opacityNodes.length).toBe(1);
    unmount();
  });

  it("exposes card & price slots for promo_carousel and keeps campaign presets free of slide position locks", () => {
    const slotKeys = buildSectionColorGroups("promo_carousel", THEME).flatMap((g) => g.items.map((i) => i.key));
    expect(slotKeys).toEqual(expect.arrayContaining(["cardBgColor", "cardBorderColor", "priceColor", "overlayColor"]));
    for (const preset of CAROUSEL_CAMPAIGN_PRESETS) {
      for (const slide of preset.slides) expect(slide.contentPosition).toBeUndefined();
    }
  });

  it("wires showDots/showSlideCounter toggles, override resets, and max-12 slide guard in inspector controls", () => {
    const onSettingsChange = vi.fn();
    const designMount = mount(
      <CarouselDesignAndPresetTab
        mode="design" products={[]} onSettingsChange={onSettingsChange} onSwitchToSlides={vi.fn()}
        settings={{
          carouselStyle: "editorial_luxury", contentPosition: "bottom-left", showDots: true,
          showSlideCounter: true, slides: [{ id: "s1", title: "A", contentPosition: "top-right" }],
        }}
      />
    );
    const dotsToggle = designMount.container.querySelector('[data-testid="promo-toggle-dots"]') as HTMLInputElement;
    const counterToggle = designMount.container.querySelector('[data-testid="promo-toggle-counter"]') as HTMLInputElement;
    act(() => dotsToggle.click());
    expect(onSettingsChange).toHaveBeenCalledWith("showDots", false);
    act(() => counterToggle.click());
    expect(onSettingsChange).toHaveBeenCalledWith("showSlideCounter", false);
    designMount.unmount();

    const onUpdateField = vi.fn();
    const slideMount = mount(
      <PromoActiveSlideForm
        slide={{ id: "s1", title: "Slide 1", overlayOpacity: 60, contentPosition: "top-right" }}
        slideIndex={0} totalSlides={12} globalContentPosition="bottom-left" globalOverlayOpacity={40}
        sections={[]} products={[]} inputClass="" onUpdateField={onUpdateField}
        onMove={vi.fn()} onDuplicate={vi.fn()} onDelete={vi.fn()}
      />
    );
    expect((slideMount.container.querySelector('[data-testid="promo-slide-duplicate-btn"]') as HTMLButtonElement).disabled).toBe(true);
    act(() => (slideMount.container.querySelector('[data-testid="promo-slide-overlay-reset-btn"]') as HTMLButtonElement).click());
    expect(onUpdateField).toHaveBeenCalledWith({ overlayOpacity: undefined });
    act(() => (slideMount.container.querySelector('[data-testid="promo-slide-position-reset-btn"]') as HTMLButtonElement).click());
    expect(onUpdateField).toHaveBeenCalledWith({ contentPosition: undefined });
    slideMount.unmount();
  });
});
