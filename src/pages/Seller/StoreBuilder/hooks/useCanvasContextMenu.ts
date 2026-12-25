import { useCallback, useState } from "react";
import type { MouseEvent } from "react";
import type { CustomPageSection } from "../../../../domains/seller/customPage.types";

interface ContextMenuState {
  sectionId: string;
  x: number;
  y: number;
}

/**
 * Resolves the clicked section ID from either the layer tree or the canvas DOM
 * and manages open/close state for the right-click CanvasContextMenu.
 */
export function useCanvasContextMenu(sections: CustomPageSection[]) {
  const [menuState, setMenuState] = useState<ContextMenuState | null>(null);

  const handleContextMenu = useCallback(
    (e: MouseEvent<HTMLElement>) => {
      const target = e.target;
      if (!(target instanceof HTMLElement)) return;
      const tagged = target.closest<HTMLElement>("[data-studio-section-id], [id^='studio-section-']");
      if (!tagged) return;
      const rawId =
        tagged.dataset.studioSectionId ||
        (tagged.id.startsWith("studio-section-") ? tagged.id.slice("studio-section-".length) : "");
      if (!rawId || !sections.some((s) => s.id === rawId)) return;
      e.preventDefault();
      e.stopPropagation();
      setMenuState({ sectionId: rawId, x: e.clientX, y: e.clientY });
    },
    [sections]
  );

  const closeMenu = useCallback(() => setMenuState(null), []);
  const menuSection = menuState ? sections.find((s) => s.id === menuState.sectionId) || null : null;
  const menuSectionIdx = menuState ? sections.findIndex((s) => s.id === menuState.sectionId) : -1;

  return {
    menuSection,
    menuPosition: menuState ? { x: menuState.x, y: menuState.y } : null,
    canMoveUp: menuSectionIdx > 0,
    canMoveDown: menuSectionIdx >= 0 && menuSectionIdx < sections.length - 1,
    handleContextMenu,
    closeMenu,
  };
}
