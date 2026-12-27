// @vitest-environment jsdom
import React, { act, createRef } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useStudioStore } from "../../pages/Seller/StoreBuilder/store/useStudioStore";
import { StudioCanvasStage } from "../../pages/Seller/StoreBuilder/components/preview/StudioCanvasStage";
import {
  computeUnscaledOverlayBox,
  usePuckOverlayScaleFix,
} from "../../pages/Seller/StoreBuilder/engine/usePuckOverlayScaleFix";

const OverlayFixHarness: React.FC<{ zoom: number }> = ({ zoom }) => {
  usePuckOverlayScaleFix(zoom, false);
  return null;
};

describe("Studio canvas zoom stability & Puck overlay alignment", () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
    useStudioStore.setState({ zoom: 1, isDraggingSection: false });
  });

  afterEach(() => {
    act(() => {
      root.unmount();
    });
    container.remove();
    vi.restoreAllMocks();
  });

  it("never silently hijacks zoom to 0.88 when dragging a section starts or ends", () => {
    useStudioStore.getState().setZoom(1.25);
    useStudioStore.getState().setIsDraggingSection(true);
    expect(useStudioStore.getState().isDraggingSection).toBe(true);
    expect(useStudioStore.getState().zoom).toBe(1.25);

    useStudioStore.getState().setIsDraggingSection(false);
    expect(useStudioStore.getState().isDraggingSection).toBe(false);
    expect(useStudioStore.getState().zoom).toBe(1.25);

    useStudioStore.getState().setZoom(0.88);
    useStudioStore.getState().setIsDraggingSection(true);
    useStudioStore.getState().setIsDraggingSection(false);
    expect(useStudioStore.getState().zoom).toBe(0.88);
  });

  it("leaves transform unset at 100% zoom and scales strictly from top center when zoomed", async () => {
    const frameRef = createRef<HTMLDivElement>();
    const setZoom = vi.fn();

    await act(async () => {
      root.render(
        <StudioCanvasStage
          zoom={1}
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
    });

    const layerAt100 = container.querySelector('[data-testid="studio-canvas-transform-layer"]') as HTMLDivElement;
    expect(layerAt100.style.transform).toBe("");
    expect(layerAt100.style.transformOrigin).toBe("top center");

    await act(async () => {
      root.render(
        <StudioCanvasStage
          zoom={0.75}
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
    });

    const layerAt75 = container.querySelector('[data-testid="studio-canvas-transform-layer"]') as HTMLDivElement;
    expect(layerAt75.style.transform).toBe("translate3d(0px, 0px, 0) scale(0.75)");
    expect(layerAt75.style.transformOrigin).toBe("top center");

    const stage = container.querySelector('[data-testid="studio-canvas-stage"]') as HTMLDivElement;
    const wheelEvent = new WheelEvent("wheel", { deltaY: -100, ctrlKey: true, cancelable: true, bubbles: true });
    await act(async () => {
      stage.dispatchEvent(wheelEvent);
    });
    expect(wheelEvent.defaultPrevented).toBe(true);
    expect(setZoom).toHaveBeenCalledWith(0.83);
  });

  it("computes exact unscaled overlay boxes across shrink (0.75, 0.88) and enlarge (1.5) scales", () => {
    const zoomedOut = computeUnscaledOverlayBox(
      { left: 120, top: 480, width: 292.5, height: 270 },
      { left: 120, top: 0 },
      0.75,
      0.75
    );
    expect(zoomedOut).toEqual({ left: 0, top: 640, width: 390, height: 360 });

    const zoomedIn = computeUnscaledOverlayBox(
      { left: 75, top: 450, width: 585, height: 540 },
      { left: 75, top: 0 },
      1.5,
      1.5
    );
    expect(zoomedIn).toEqual({ left: 0, top: 300, width: 390, height: 360 });
  });

  it("re-aligns a double-scaled Puck overlay element back to exact unscaled coordinates", async () => {
    const preview = document.createElement("div");
    preview.setAttribute("data-puck-preview", "true");
    Object.defineProperty(preview, "offsetWidth", { value: 400, configurable: true });
    Object.defineProperty(preview, "offsetHeight", { value: 1000, configurable: true });
    preview.getBoundingClientRect = () => ({ left: 100, top: 50, right: 400, bottom: 800, width: 300, height: 750, x: 100, y: 50, toJSON: () => ({}) });

    const target = document.createElement("div");
    target.setAttribute("data-puck-component", "cat_1");
    target.getBoundingClientRect = () => ({ left: 100, top: 350, right: 400, bottom: 650, width: 300, height: 300, x: 100, y: 350, toJSON: () => ({}) });

    const overlay = document.createElement("div");
    overlay.setAttribute("data-puck-overlay", "true");
    // Simulate Puck 0.24's buggy scaled placement
    overlay.style.left = "0px";
    overlay.style.top = "300px";
    overlay.style.width = "300px";
    overlay.style.height = "300px";
    const marker = document.createElement("div");
    marker.setAttribute("data-olmart-overlay-for", "cat_1");
    overlay.appendChild(marker);

    preview.appendChild(target);
    preview.appendChild(overlay);
    document.body.appendChild(preview);

    try {
      await act(async () => {
        root.render(<OverlayFixHarness zoom={0.75} />);
        await new Promise((resolve) => requestAnimationFrame(() => resolve(undefined)));
      });

      expect(parseFloat(overlay.style.left)).toBe(0);
      expect(parseFloat(overlay.style.top)).toBe(400);
      expect(parseFloat(overlay.style.width)).toBe(400);
      expect(parseFloat(overlay.style.height)).toBe(400);
    } finally {
      preview.remove();
    }
  });
});
