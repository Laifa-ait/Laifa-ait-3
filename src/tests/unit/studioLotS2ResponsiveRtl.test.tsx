// @vitest-environment jsdom
import React, { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter } from "react-router-dom";
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import {
  resolveColumnsGridClass,
  resolvePaddingXClass,
  resolvePaddingYClass,
  resolveVisibilityClasses,
} from "../../pages/Seller/StoreBuilder/engine/adapters/theme.adapter";
import { PuckPublicRenderer } from "../../pages/Seller/StoreBuilder/engine/PuckPublicRenderer";
import { SideBySideMobileMirror } from "../../pages/Seller/StoreBuilder/components/preview/SideBySideMobileMirror";
import {
  buildCinematicOverlayCss,
  resolveCinematicDeviceState,
} from "../../components/Store/sections/CinematicBanner/cinematicBanner.helpers";
import { DEFAULT_CINEMATIC_BANNER_CONFIG } from "../../components/Store/sections/CinematicBanner/cinematicBanner.defaults";
import {
  resolveCategoryActiveCols,
  resolveCategoryDeviceProfile,
} from "../../components/Store/sections/category/categoryResponsiveHelper";
import { resolveHeroTextFrame } from "../../components/Store/sections/hero/heroTextFrameHelper";
import { resolveHeroDeviceProfile } from "../../components/Store/sections/hero/heroResponsiveHelper";
import { resolvePromoTypographySizes } from "../../components/Store/sections/promoCarouselStyleUtils";
import { ViewportResizeHandles } from "../../pages/Seller/StoreBuilder/components/preview/ViewportResizeHandles";
import { DEFAULT_MODERN_THEME } from "../../pages/Seller/StoreBuilder/constants/studioThemeDefaults";
import type { CustomPageSection } from "../../domains/seller/customPage.types";

const BASE_SECTIONS: CustomPageSection[] = Array.from({ length: 8 }, (_, idx) => ({
  id: `sec_${idx}`,
  type: "faq_accordion",
  isVisible: true,
  order: idx,
  title: `Section ${idx + 1}`,
  settings: { title: `FAQ ${idx + 1}`, items: [{ question: `Q${idx + 1}`, answer: `R${idx + 1}` }] },
  styles: {},
}));

describe("Lot S2 — Responsive 3 appareils & RTL fidèles", () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => { root.unmount(); });
    container.remove();
    vi.restoreAllMocks();
  });

  it("uses @3xl/store (768px) breakpoints and display-safe visibility classes", () => {
    expect(resolvePaddingYClass("md")).toContain("@3xl/store:");
    expect(resolvePaddingXClass("md")).toContain("@3xl/store:");
    expect(resolveColumnsGridClass("3", true)).toBe("grid grid-cols-1 @3xl/store:grid-cols-3");

    const vis = resolveVisibilityClasses({ hideOnMobile: true, hideOnTablet: true }, false);
    expect(vis.hiddenInPublic).toBe(false);
    expect(vis.className).toBe("olmart-hide-mobile olmart-hide-tablet");
    expect(vis.className).not.toMatch(/\b(hidden|block)\b/);

    const desktopHidden = resolveVisibilityClasses({ hideOnDesktop: true }, false);
    expect(desktopHidden.className).toBe("olmart-hide-desktop");
    expect(resolveVisibilityClasses({ hideOnMobile: true, hideOnTablet: true, hideOnDesktop: true }, false).hiddenInPublic).toBe(true);
  });

  it("forwards previewDir='rtl' and isDarkMode=true into PuckRootContainer", () => {
    act(() => {
      root.render(
        <MemoryRouter>
          <PuckPublicRenderer
            puckData={{
              root: { props: { title: "Boutique RTL", schemaVersion: 3 } },
              content: [{ type: "SpacerBlock", props: { id: "sp_1", heightPx: 24, showDivider: false } }],
            }}
            fallbackSections={[]}
            theme={DEFAULT_MODERN_THEME}
            products={[]}
            previewViewport="mobile"
            previewDir="rtl"
            isDarkMode={true}
          />
        </MemoryRouter>
      );
    });
    const rootEl = container.querySelector('[data-testid="puck-root-sections-container"]') as HTMLElement | null;
    expect(rootEl).not.toBeNull();
    expect(rootEl?.getAttribute("dir")).toBe("rtl");
    expect(rootEl?.style.getPropertyValue("--store-canvas").toLowerCase()).toBe("#0f172a");
  });

  it("anchors SideBySideMobileMirror in LTR without clipping, keeps >6 sections, and renders Puck blocks", () => {
    act(() => {
      root.render(
        <MemoryRouter>
          <SideBySideMobileMirror
            sections={BASE_SECTIONS}
            puckData={null}
            theme={DEFAULT_MODERN_THEME}
            products={[]}
            shopName="Atelier RTL"
            previewDir="rtl"
            isDarkMode={false}
            canvasStyle={{}}
            themeDataAttrs={{}}
            sectionGapPx={0}
          />
        </MemoryRouter>
      );
    });
    const frame = container.querySelector('[data-testid="mobile-mirror-viewport-frame"]') as HTMLElement | null;
    const inner = container.querySelector('[data-studio-preview-viewport="mobile"]') as HTMLElement | null;
    expect(frame?.getAttribute("dir")).toBe("ltr");
    expect(inner?.getAttribute("dir")).toBe("rtl");
    expect(inner?.style.transformOrigin).toBe("top left");
    expect(container.querySelectorAll('[data-studio-section-id^="sec_"]')).toHaveLength(8);

    act(() => {
      root.render(
        <MemoryRouter>
          <SideBySideMobileMirror
            sections={BASE_SECTIONS}
            puckData={{
              root: { props: { title: "Puck Mirror", schemaVersion: 3 } },
              content: [{ type: "SpacerBlock", props: { id: "mirror_sp_1", heightPx: 32, showDivider: false } }],
            }}
            theme={DEFAULT_MODERN_THEME}
            products={[]}
            shopName="Atelier Puck"
            previewDir="rtl"
            isDarkMode={true}
            canvasStyle={{}}
            themeDataAttrs={{}}
            sectionGapPx={0}
          />
        </MemoryRouter>
      );
    });
    expect(container.querySelector('[data-testid="puck-public-renderer"]')).not.toBeNull();
    expect(container.querySelector('[data-puck-structural="SpacerBlock"]')).not.toBeNull();
  });

  it("cascades CinematicBanner mobile overrides from tablet and mirrors overlay gradients in RTL", () => {
    const cfg = {
      ...DEFAULT_CINEMATIC_BANNER_CONFIG,
      responsive: {
        desktop: {},
        tablet: { heightPx: 380, innerPaddingPx: 26, textAlign: "center" as const },
        mobile: {},
      },
    };
    const mob = resolveCinematicDeviceState(cfg, "mobile");
    const tab = resolveCinematicDeviceState(cfg, "tablet");
    expect(mob.heightPx).toBe(380);
    expect(mob.innerPaddingPx).toBe(17);
    expect(mob.textAlign).toBe("center");
    expect(tab.titleSizePx).toBeLessThan(DEFAULT_CINEMATIC_BANNER_CONFIG.typography.titleSizePx);

    const radialRtl = buildCinematicOverlayCss({ preset: "medium", intensity: 50, direction: "radial", zone: "banner-soft" }, "bottom-left", "#000000", "rtl");
    expect(radialRtl.bannerOverlayBackground).toContain("at 78% 78%");
    const linearRtl = buildCinematicOverlayCss({ preset: "medium", intensity: 50, direction: "left-right", zone: "banner-soft" }, "bottom-left", "#000000", "rtl");
    expect(linearRtl.bannerOverlayBackground).toContain("linear-gradient(to left,");
  });

  it("cascades category mobile settings through tablet, supports mesh-3d columnsTablet, and orders hero text max widths", () => {
    const catMob = resolveCategoryDeviceProfile(
      { cardSize: "large", cardSizeTablet: "compact", aspectRatio: "16/9", aspectRatioTablet: "1/1", columnsDesktop: 4, columnsTablet: 1 },
      "mobile"
    );
    expect(catMob.cardSize).toBe("compact");
    expect(catMob.aspectRatio).toBe("1/1");
    expect(catMob.columns).toBe(1);
    expect(resolveCategoryActiveCols(2, 1, "tablet", 2, "mesh-3d")).toBe(2);
    expect(resolveCategoryActiveCols(2, 1, "tablet", 1, "mesh-3d")).toBe(1);

    const mobProfile = resolveHeroDeviceProfile({ title: "T", heroLayout: "cinema-full" }, "mobile");
    const tabProfile = resolveHeroDeviceProfile({ title: "T", heroLayout: "cinema-full" }, "tablet");
    const deskProfile = resolveHeroDeviceProfile({ title: "T", heroLayout: "cinema-full" }, "desktop");
    const mobFrame = resolveHeroTextFrame({}, DEFAULT_MODERN_THEME, mobProfile, false);
    const tabFrame = resolveHeroTextFrame({}, DEFAULT_MODERN_THEME, tabProfile, false);
    const deskFrame = resolveHeroTextFrame({}, DEFAULT_MODERN_THEME, deskProfile, false);
    expect(mobFrame.values.maxWidthPx).toBe(340);
    expect(tabFrame.values.maxWidthPx).toBe(440);
    expect(deskFrame.values.maxWidthPx).toBe(540);
  });

  it("prevents double font scaling in resolvePromoTypographySizes when alreadyScaled=true", () => {
    const preScaledTheme = { ...DEFAULT_MODERN_THEME, titleFontSizePx: 28, bodyFontSizePx: 14 };
    expect(resolvePromoTypographySizes(preScaledTheme, "mobile", true).titlePx).toBe(28);
    expect(resolvePromoTypographySizes(preScaledTheme, "mobile", false).titlePx).toBe(24);
  });

  it("unifies the mobile resize handle threshold at 768px", () => {
    const onWidthChange = vi.fn();
    const frameEl = document.createElement("div");
    Object.defineProperty(frameEl, "getBoundingClientRect", { value: () => ({ width: 760 }) });
    const frameRef = { current: frameEl };
    act(() => {
      root.render(<ViewportResizeHandles enabled zoom={1} frameRef={frameRef} onWidthChange={onWidthChange} onResetWidth={vi.fn()} />);
    });
    const handle = container.querySelector('[data-testid="canvas-resize-handle-right"]') as HTMLElement | null;
    expect(handle).not.toBeNull();
    act(() => {
      handle?.dispatchEvent(new MouseEvent("pointerdown", { bubbles: true, clientX: 500 }));
    });
    act(() => {
      window.dispatchEvent(new MouseEvent("pointermove", { bubbles: true, clientX: 470 }));
    });
    expect(container.textContent).toContain("700 px · Mobile");
    act(() => {
      window.dispatchEvent(new MouseEvent("pointermove", { bubbles: true, clientX: 520 }));
    });
    expect(container.textContent).toContain("800 px · Tablette");
    act(() => {
      window.dispatchEvent(new MouseEvent("pointerup", { bubbles: true }));
    });
  });
});
