// @vitest-environment jsdom
import React, { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, describe, expect, it, vi } from "vitest";
import fs from "node:fs";
import path from "node:path";
import type { CustomPageSection } from "../../domains/seller/customPage.types";

import { resolveHeaderPreviewFlags } from "../../pages/Seller/StoreBuilder/components/preview/previewHeaderFlags";
import { PreviewControlToolbar } from "../../pages/Seller/StoreBuilder/components/preview/PreviewControlToolbar";
import { StudioCanvasStage } from "../../pages/Seller/StoreBuilder/components/preview/StudioCanvasStage";
import { CanvasPageSwitcherBar } from "../../pages/Seller/StoreBuilder/components/preview/CanvasPageSwitcherBar";
import { CanvasSectionInsertBar } from "../../pages/Seller/StoreBuilder/components/preview/CanvasSectionInsertBar";
import { CanvasCustomPageBanner, CanvasEmptyState } from "../../pages/Seller/StoreBuilder/components/preview/CanvasStatusBanners";
import { CanvasGridOverlay } from "../../pages/Seller/StoreBuilder/components/preview/CanvasGridOverlay";
import { computeUnscaledOverlayBox } from "../../pages/Seller/StoreBuilder/engine/usePuckOverlayScaleFix";

const roots: Array<{ root: Root; container: HTMLDivElement }> = [];
const mount = (ui: React.ReactElement): HTMLDivElement => {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);
  roots.push({ root, container });
  act(() => { root.render(ui); });
  return container;
};

describe("Partie 5 — Canevas, Zoom, Miroir & Contrôles directs", () => {
  afterEach(() => {
    while (roots.length > 0) {
      const entry = roots.pop()!;
      act(() => { entry.root.unmount(); });
      entry.container.remove();
    }
  });

  it("computes shared header preview flags identically for full-bleed heroes and marquee", () => {
    const sections = [
      { id: "h1", type: "hero_banner", isVisible: true, order: 0, settings: { heroLayout: "cinema-full" } },
      { id: "m1", type: "kinetic_marquee", isVisible: true, order: 1, settings: {} },
    ] as unknown as CustomPageSection[];

    expect(resolveHeaderPreviewFlags(sections, "home")).toEqual({
      transparentOverHero: true,
      hasMarqueeBelow: true,
    });
    expect(resolveHeaderPreviewFlags(sections, "custom-page")).toEqual({
      transparentOverHero: false,
      hasMarqueeBelow: true,
    });
  });

  it("computes unscaled overlay geometry accurately for scaled previews", () => {
    const box = computeUnscaledOverlayBox(
      { left: 150, top: 200, width: 400, height: 150 },
      { left: 50, top: 100 },
      0.5,
      0.5
    );
    expect(box).toEqual({ left: 200, top: 200, width: 800, height: 300 });
  });

  it("resets zoom via Ctrl+0 and avoids stale zoom closures on rapid wheel events", () => {
    const setZoom = vi.fn();
    const frameRef = React.createRef<HTMLDivElement>();
    const c = mount(
      <StudioCanvasStage
        zoom={1.5}
        setZoom={setZoom}
        canvasPanEnabled={false}
        isInteractiveMode={false}
        showResizeHandles={false}
        frameRef={frameRef}
        onWidthChange={vi.fn()}
        onResetWidth={vi.fn()}
      >
        <div ref={frameRef}>Storefront</div>
      </StudioCanvasStage>
    );
    const stage = c.querySelector('[data-testid="studio-canvas-stage"]') as HTMLDivElement;

    act(() => {
      stage.dispatchEvent(new WheelEvent("wheel", { ctrlKey: true, deltaY: -100, bubbles: true, cancelable: true }));
      stage.dispatchEvent(new WheelEvent("wheel", { ctrlKey: true, deltaY: -100, bubbles: true, cancelable: true }));
    });
    expect(setZoom).toHaveBeenNthCalledWith(1, 1.58);
    expect(setZoom).toHaveBeenNthCalledWith(2, 1.66);

    act(() => {
      window.dispatchEvent(new KeyboardEvent("keydown", { key: "0", ctrlKey: true, bubbles: true }));
    });
    expect(setZoom).toHaveBeenLastCalledWith(1);
  });

  it("computes Fit zoom from scrollContainerRef width and provides accessible dark-mode toolbar controls", () => {
    const setZoom = vi.fn();
    const fakeScroll = { current: { clientWidth: 704 } as HTMLDivElement };
    const c = mount(
      <PreviewControlToolbar
        device="desktop"
        setDevice={vi.fn()}
        orientation="portrait"
        toggleOrientation={vi.fn()}
        zoom={1}
        setZoom={setZoom}
        isInteractiveMode={false}
        setIsInteractiveMode={vi.fn()}
        isDarkMode={true}
        setIsDarkMode={vi.fn()}
        showGrid={false}
        setShowGrid={vi.fn()}
        isFullscreen={false}
        toggleFullscreen={vi.fn()}
        onOpenQrModal={vi.fn()}
        onOpenAuditModal={vi.fn()}
        scrollContainerRef={fakeScroll}
      />
    );
    const darkToggle = c.querySelector('[data-testid="canvas-dark-mode-toggle"]') as HTMLButtonElement;
    expect(darkToggle.className).toContain("text-[var(--studio-white)]");
    expect(darkToggle.className).not.toContain("text-amber-400");
    expect(c.querySelector('button[aria-label="Zoom avant"]')).not.toBeNull();
    expect(c.querySelector('button[aria-label="Zoom arrière"]')).not.toBeNull();
    expect(c.querySelector('button[aria-label="Grille d\'alignement"]')).not.toBeNull();

    const select = c.querySelector('[data-testid="canvas-zoom-select"]') as HTMLSelectElement;
    act(() => {
      select.value = "fit";
      select.dispatchEvent(new Event("change", { bubbles: true }));
    });
    expect(setZoom).toHaveBeenCalledWith(0.5);
  });

  it("uses --studio-* dark tokens and zero transition-all across canvas chrome components", () => {
    mount(
      <>
        <CanvasPageSwitcherBar
          canvasViewMode="home"
          activeCategorySlug={null}
          allCategories={[{ id: "c1", name: "Mode", slug: "mode", imageUrl: "" }]}
          onSelectHome={vi.fn()}
          onSelectCollection={vi.fn()}
          onSelectCategorySlug={vi.fn()}
        />
        <CanvasSectionInsertBar afterIndex={0} insertAtIndex={1} sectionTitle="Hero" />
        <CanvasEmptyState isInteractiveMode={false} />
        <CanvasCustomPageBanner pageSlug="promo" title="Promo" onReturnHome={vi.fn()} />
        <CanvasGridOverlay showGrid={true} />
      </>
    );

    const files = [
      "CanvasPageSwitcherBar.tsx",
      "CanvasSectionInsertBar.tsx",
      "CanvasStatusBanners.tsx",
      "CanvasGridOverlay.tsx",
      "previewContainerClass.ts",
    ];
    for (const file of files) {
      const src = fs.readFileSync(
        path.resolve("src/pages/Seller/StoreBuilder/components/preview", file),
        "utf8"
      );
      expect(src).toContain("var(--studio-");
      expect(src).not.toContain("transition-all");
      expect(src).not.toContain("#F1F2F4");
      expect(src).not.toContain("#D8DCE2");
    }
  });
});
