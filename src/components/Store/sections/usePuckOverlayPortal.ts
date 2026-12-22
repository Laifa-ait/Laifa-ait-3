import { useEffect, useRef, type RefObject } from "react";
import { registerOverlayPortal } from "@puckeditor/core";

/**
 * Registers an interactive DOM subtree (accordion, carousel controls, tabs)
 * as a Puck overlay portal while editing so clicks remain interactive inside
 * the canvas without triggering unintended section drag or blocking selection.
 */
export function usePuckOverlayPortal<T extends HTMLElement>(
  enabled: boolean,
  disableDrag = false,
): RefObject<T | null> {
  const ref = useRef<T | null>(null);

  useEffect(() => {
    if (!enabled) return;
    const el = ref.current;
    if (!el) return;
    try {
      const cleanup = registerOverlayPortal(el, {
        disableDrag,
        disableDragOnFocus: true,
      });
      return () => {
        if (typeof cleanup === "function") cleanup();
      };
    } catch {
      return undefined;
    }
  }, [enabled, disableDrag]);

  return ref;
}
