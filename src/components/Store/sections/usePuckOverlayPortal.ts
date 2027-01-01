import React, { createContext, useContext, useEffect, useRef, type RefObject } from "react";

export type OverlayPortalRegistrar = (
  element: HTMLElement,
  options?: { disableDrag?: boolean; disableDragOnFocus?: boolean }
) => (() => void) | void;

const PuckOverlayPortalContext = createContext<OverlayPortalRegistrar | null>(null);

/**
 * Provided solely by the Studio editor adapter so public storefronts never
 * statically import `@puckeditor/core` through shared section renderers.
 */
export const PuckOverlayPortalProvider: React.FC<{
  registrar: OverlayPortalRegistrar;
  children: React.ReactNode;
}> = ({ registrar, children }) =>
  React.createElement(PuckOverlayPortalContext.Provider, { value: registrar }, children);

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
  const registrar = useContext(PuckOverlayPortalContext);

  useEffect(() => {
    if (!enabled || !registrar) return;
    const el = ref.current;
    if (!el) return;
    try {
      const cleanup = registrar(el, {
        disableDrag,
        disableDragOnFocus: true,
      });
      return () => {
        if (typeof cleanup === "function") cleanup();
      };
    } catch {
      return undefined;
    }
  }, [enabled, disableDrag, registrar]);

  return ref;
}
