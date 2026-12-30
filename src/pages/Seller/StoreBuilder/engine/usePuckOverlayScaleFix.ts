import { useEffect } from "react";

const EPSILON_PX = 0.5;
const SCALE_EPSILON = 0.005;
const SCALED_ATTR = "data-olmart-scaled";

function escapeSelectorId(id: string): string {
  if (typeof CSS !== "undefined" && typeof CSS.escape === "function") {
    return CSS.escape(id);
  }
  return id.replace(/["\\]/g, "\\$&");
}

function setPxIfChanged(style: CSSStyleDeclaration, prop: "left" | "top" | "width" | "height", nextPx: number): void {
  const prev = parseFloat(style[prop]);
  if (!Number.isFinite(prev) || Math.abs(prev - nextPx) > EPSILON_PX) {
    style[prop] = `${nextPx.toFixed(2)}px`;
  }
}

function clearScaledOverlayStyles(root: ParentNode): void {
  const marked = root.querySelectorAll<HTMLElement>(`[data-puck-overlay][${SCALED_ATTR}="true"]`);
  for (const overlay of marked) {
    overlay.style.left = "";
    overlay.style.top = "";
    overlay.style.width = "";
    overlay.style.height = "";
    overlay.removeAttribute(SCALED_ATTR);
  }
}

/**
 * Pure geometry helper aligning a Puck overlay portal box inside a CSS-scaled [data-puck-preview].
 * Puck 0.24 measures scaled getBoundingClientRect() values and writes them back inside the scaled
 * container (causing S^2 shrinkage and vertical/horizontal drift whenever zoom !== 1).
 */
export function computeUnscaledOverlayBox(
  targetRect: Pick<DOMRect, "left" | "top" | "width" | "height">,
  previewRect: Pick<DOMRect, "left" | "top">,
  scaleX: number,
  scaleY: number
): { left: number; top: number; width: number; height: number } {
  const sx = Math.abs(scaleX) > SCALE_EPSILON ? scaleX : 1;
  const sy = Math.abs(scaleY) > SCALE_EPSILON ? scaleY : 1;
  return {
    left: (targetRect.left - previewRect.left) / sx,
    top: (targetRect.top - previewRect.top) / sy,
    width: targetRect.width / sx,
    height: targetRect.height / sy,
  };
}

/**
 * Keeps Puck selection/hover overlays and ActionBar glued pixel-for-pixel onto their target
 * section/block across all canvas zoom levels (40%..200%), scrolls, pans, late mounts, and resizes.
 */
export function usePuckOverlayScaleFix(zoom: number, isInteractiveMode: boolean): void {
  useEffect(() => {
    if (isInteractiveMode || typeof document === "undefined") return;

    let rafId: number | null = null;
    let observedPreview: HTMLElement | null = null;
    let previewObserver: MutationObserver | null = null;

    const attachPreviewObserver = (preview: HTMLElement | null) => {
      if (preview === observedPreview) return;
      previewObserver?.disconnect();
      previewObserver = null;
      observedPreview = preview;
      if (preview && typeof MutationObserver !== "undefined") {
        previewObserver = new MutationObserver(schedule);
        previewObserver.observe(preview, {
          subtree: true,
          childList: true,
          attributes: true,
          attributeFilter: ["style", "class"],
        });
      }
    };

    const alignOverlays = () => {
      rafId = null;
      const preview = document.querySelector<HTMLElement>("[data-puck-preview]");
      attachPreviewObserver(preview);
      if (!preview) return;
      const previewRect = preview.getBoundingClientRect();
      const baseW = preview.offsetWidth || previewRect.width;
      const baseH = preview.offsetHeight || previewRect.height;
      if (baseW <= 0 || baseH <= 0) return;

      const scaleX = previewRect.width / baseW;
      const scaleY = previewRect.height / baseH;
      const isScaled = Math.abs(scaleX - 1) > SCALE_EPSILON || Math.abs(scaleY - 1) > SCALE_EPSILON;
      if (!isScaled) {
        clearScaledOverlayStyles(preview);
        return;
      }

      const overlays = preview.querySelectorAll<HTMLElement>("[data-puck-overlay]");
      for (const overlay of overlays) {
        if (overlay.style.position === "fixed") continue;
        const marker = overlay.querySelector<HTMLElement>("[data-olmart-overlay-for]");
        const componentId = marker?.getAttribute("data-olmart-overlay-for");
        if (!componentId) continue;
        const target = preview.querySelector<HTMLElement>(`[data-puck-component="${escapeSelectorId(componentId)}"]`);
        if (!target) continue;
        const box = computeUnscaledOverlayBox(target.getBoundingClientRect(), previewRect, scaleX, scaleY);
        setPxIfChanged(overlay.style, "left", box.left);
        setPxIfChanged(overlay.style, "top", box.top);
        setPxIfChanged(overlay.style, "width", box.width);
        setPxIfChanged(overlay.style, "height", box.height);
        overlay.setAttribute(SCALED_ATTR, "true");
      }
    };

    const schedule = () => {
      if (rafId !== null) return;
      rafId = requestAnimationFrame(alignOverlays);
    };

    alignOverlays();

    // Watch for late [data-puck-preview] mounts (e.g., returning from empty/collection/interactive view)
    const bodyObserver =
      !observedPreview && typeof MutationObserver !== "undefined"
        ? new MutationObserver(() => {
            if (document.querySelector("[data-puck-preview]")) {
              schedule();
            }
          })
        : null;
    bodyObserver?.observe(document.body, { childList: true, subtree: true });

    window.addEventListener("resize", schedule);
    window.addEventListener("studio:canvas-pan-change", schedule);
    document.addEventListener("scroll", schedule, true);

    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      previewObserver?.disconnect();
      bodyObserver?.disconnect();
      window.removeEventListener("resize", schedule);
      window.removeEventListener("studio:canvas-pan-change", schedule);
      document.removeEventListener("scroll", schedule, true);
    };
  }, [zoom, isInteractiveMode]);
}
