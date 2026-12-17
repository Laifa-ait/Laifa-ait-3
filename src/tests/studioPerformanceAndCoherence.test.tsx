// @vitest-environment jsdom
import React, { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { MemoryRouter } from "react-router-dom";
import { useStudioUndoRedo } from "../pages/Seller/StoreBuilder/hooks/useStudioUndoRedo";
import { ArtisticAtmosphereLayer } from "../components/Store/ArtisticAtmosphereLayer";
import { CanvasSectionFloatingDock } from "../components/Store/sections/CanvasSectionFloatingDock";
import { PreviewControlToolbar } from "../pages/Seller/StoreBuilder/components/preview/PreviewControlToolbar";
import { StoreSectionRenderer } from "../components/Store/sections/StoreSectionRenderer";
import { buildStoreThemeCssVariables } from "../components/Store/useStoreFontLoader";
import { DEFAULT_MODERN_THEME } from "../pages/Seller/StoreBuilder/constants/studioThemeDefaults";
import type { CustomPageSection } from "../domains/seller/customPage.types";

function renderInDom(ui: React.ReactElement): { container: HTMLDivElement; unmount: () => void } {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root: Root = createRoot(container);
  act(() => {
    root.render(<MemoryRouter>{ui}</MemoryRouter>);
  });
  return {
    container,
    unmount: () => {
      act(() => root.unmount());
      container.remove();
    },
  };
}

describe("Studio Performance, RAM Optimization & Coherence Suite", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.sessionStorage.clear();
  });

  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("1. useStudioUndoRedo parses sessionStorage ONCE on mount and structurally shares unchanged sections", () => {
    const storageKey = "studio_perf_single_parse_test";
    const secA: CustomPageSection<"hero_banner"> = {
      id: "sec_a",
      type: "hero_banner",
      title: "Hero",
      settings: { title: "Hero A", imageUrl: "/images/studio/fashion.jpg" },
      styles: {},
      isVisible: true,
      order: 0,
    };
    const secB: CustomPageSection<"brand_story"> = {
      id: "sec_b",
      type: "brand_story",
      title: "Histoire",
      settings: { heading: "Notre histoire", bodyText: "Savoir-faire artisanal" },
      styles: {},
      isVisible: true,
      order: 1,
    };

    window.sessionStorage.setItem(
      storageKey,
      JSON.stringify({
        past: [],
        present: { sections: [secA, secB], actionLabel: "Saved", timestamp: Date.now() },
        future: [],
      })
    );

    const getItemSpy = vi.spyOn(Storage.prototype, "getItem");
    const hookState = { current: undefined as unknown as ReturnType<typeof useStudioUndoRedo> };
    const onSectionsChange = vi.fn();

    function Harness() {
      hookState.current = useStudioUndoRedo([secA, secB], onSectionsChange, { storageKey });
      return null;
    }

    const { unmount } = renderInDom(<Harness />);
    expect(getItemSpy).toHaveBeenCalledTimes(1);

    const initialSecBRef = hookState.current.sections[1];
    const modifiedSecA = { ...hookState.current.sections[0], title: "Hero Modifié" };
    act(() => {
      hookState.current.pushState([modifiedSecA, initialSecBRef], undefined, "Édition Hero");
    });

    // Unchanged sibling section reuses identical immutable reference (zero redundant deep-clone RAM)
    expect(hookState.current.sections[1]).toBe(initialSecBRef);
    expect(hookState.current.sections[0].title).toBe("Hero Modifié");

    // Mutating caller object does NOT corrupt snapshot history
    modifiedSecA.title = "Mutated Externally";
    expect(hookState.current.sections[0].title).toBe("Hero Modifié");

    getItemSpy.mockRestore();
    unmount();
  });

  it("2. CanvasSectionFloatingDock floats absolutely (0px hover layout shift)", () => {
    const { container, unmount } = renderInDom(
      <CanvasSectionFloatingDock
        sectionId="sec_1"
        sectionLabel="Bannière Principale"
        isVisible={true}
        onAction={vi.fn()}
        onSelectInspectorTab={vi.fn()}
      />
    );

    const dock = container.querySelector('[data-testid="canvas-section-floating-dock"]');
    expect(dock).not.toBeNull();
    expect(dock?.className).toContain("absolute");
    expect(dock?.className).toContain("z-30");
    unmount();
  });

  it("3. PreviewControlToolbar exposes working Dark Mode simulation toggle", () => {
    const setIsDarkMode = vi.fn();
    const { container, unmount } = renderInDom(
      <PreviewControlToolbar
        device="desktop"
        setDevice={vi.fn()}
        orientation="portrait"
        toggleOrientation={vi.fn()}
        zoom={1}
        setZoom={vi.fn()}
        isInteractiveMode={false}
        setIsInteractiveMode={vi.fn()}
        isDarkMode={false}
        setIsDarkMode={setIsDarkMode}
        showGrid={false}
        setShowGrid={vi.fn()}
        isFullscreen={false}
        toggleFullscreen={vi.fn()}
        onOpenQrModal={vi.fn()}
        onOpenAuditModal={vi.fn()}
      />
    );

    const darkBtn = container.querySelector<HTMLButtonElement>('[data-testid="canvas-dark-mode-toggle"]');
    expect(darkBtn).not.toBeNull();
    act(() => {
      darkBtn?.click();
    });
    expect(setIsDarkMode).toHaveBeenCalledWith(true);
    unmount();
  });

  it("4. ArtisticAtmosphereLayer renders lightweight film-grain without GPU-heavy SVG feTurbulence", () => {
    const { container, unmount } = renderInDom(
      <ArtisticAtmosphereLayer
        theme={{ ...DEFAULT_MODERN_THEME, surfaceTexture: "film-grain", ambientLighting: "natural" }}
      />
    );

    expect(container.querySelector("feTurbulence")).toBeNull();
    expect(container.querySelector("filter")).toBeNull();
    expect(container.firstElementChild).not.toBeNull();
    unmount();
  });

  it("5. StoreSectionRenderer & theme CSS variables maintain WYSIWYG parity with DEFAULT_MODERN_THEME", () => {
    const cssVars = buildStoreThemeCssVariables({ ...DEFAULT_MODERN_THEME, spacingYPx: undefined });
    expect(cssVars["--store-spacing-y"]).toBe(`${DEFAULT_MODERN_THEME.spacingYPx}px`);
    expect(cssVars["--store-primary"]).toBe(DEFAULT_MODERN_THEME.primaryColor);

    const sec: CustomPageSection<"kinetic_marquee"> = {
      id: "sec_marquee_perf",
      type: "kinetic_marquee",
      title: "Bandeau",
      settings: { textFr: "Livraison 69 Wilayas" },
      styles: { animation: "slide-up" },
      isVisible: true,
      order: 0,
    };
    const { container, unmount } = renderInDom(
      <StoreSectionRenderer section={sec} theme={DEFAULT_MODERN_THEME} isEditable={true} />
    );
    const wrapper = container.querySelector('[data-studio-section-id="sec_marquee_perf"]');
    expect(wrapper).not.toBeNull();
    // In edit mode, wrapper should NOT apply transition-all paint thrashing
    expect(wrapper?.className).not.toContain("transition-all");
    unmount();
  });

  it("6. CanvasSectionFloatingDock remains clickable inside Puck (overlay-portal escape hatch + native drag guard)", () => {
    const onAction = vi.fn();
    const onSelectInspectorTab = vi.fn();
    const parentPointerDown = vi.fn();

    const { container, unmount } = renderInDom(
      <div data-puck-component="sec_1">
        <CanvasSectionFloatingDock
          sectionId="sec_1"
          sectionLabel="Bannière Principale"
          isVisible={true}
          onAction={onAction}
          onSelectInspectorTab={onSelectInspectorTab}
        />
      </div>
    );

    const puckHost = container.querySelector('[data-puck-component="sec_1"]') as HTMLDivElement;
    puckHost.addEventListener("pointerdown", parentPointerDown);

    const dock = container.querySelector('[data-testid="canvas-section-floating-dock"]') as HTMLDivElement;
    expect(dock.getAttribute("data-puck-overlay-portal")).toBe("true");

    const contentBtn = container.querySelector('[data-testid="dock-open-content"]') as HTMLButtonElement;
    const designBtn = container.querySelector('[data-testid="dock-open-design"]') as HTMLButtonElement;
    const lockBtn = container.querySelector('[data-testid="dock-toggle-lock"]') as HTMLButtonElement;

    act(() => {
      contentBtn.dispatchEvent(new MouseEvent("pointerdown", { bubbles: true }));
      contentBtn.click();
      designBtn.click();
      lockBtn.click();
    });

    expect(parentPointerDown).not.toHaveBeenCalled();
    expect(onSelectInspectorTab).toHaveBeenNthCalledWith(1, "content", expect.anything());
    expect(onSelectInspectorTab).toHaveBeenNthCalledWith(2, "style", expect.anything());
    expect(onAction).toHaveBeenCalledWith("toggle-lock", expect.anything());
    unmount();
  });
});
