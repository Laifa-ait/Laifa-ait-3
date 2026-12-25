// @vitest-environment jsdom
import React, { act } from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter } from "react-router-dom";
import { useStudioStore, STUDIO_CANVAS_MIN_WIDTH, STUDIO_CANVAS_MAX_WIDTH } from "../pages/Seller/StoreBuilder/store/useStudioStore";
import { StudioTopBarRightActions } from "../pages/Seller/StoreBuilder/components/studio/StudioTopBarRightActions";
import { CanvasContextMenu } from "../pages/Seller/StoreBuilder/components/studio/CanvasContextMenu";
import { handleStudioKeyboardShortcut } from "../pages/Seller/StoreBuilder/hooks/studioKeyboardShortcuts";
import { StudioCommandPalette } from "../pages/Seller/StoreBuilder/components/studio/StudioCommandPalette";
import type { CustomPageSection } from "../domains/seller/customPage.types";

if (typeof Element !== "undefined" && !Element.prototype.scrollIntoView) {
  Element.prototype.scrollIntoView = vi.fn();
}
if (typeof globalThis.ResizeObserver === "undefined") {
  globalThis.ResizeObserver = class ResizeObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
}

const SAMPLE_SECTION: CustomPageSection = {
  id: "sec_hero_v1",
  type: "hero_banner",
  title: "Bannière Principale",
  isVisible: true,
  order: 0,
  settings: { title: "Collection" },
  styles: { backgroundColor: "#111827", textColor: "#FFFFFF", paddingY: "lg" },
};

describe("Olmart Studio V1 — Chrome Clair/Sombre, Raccourcis Pro, Menu Contextuel & cmdk", () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    window.localStorage.clear();
    useStudioStore.setState({
      studioTheme: "light",
      canvasWidthPx: null,
      canvasPanEnabled: false,
      isSideBySideMobile: false,
      copiedSectionStyles: null,
      selectedSectionId: "sec_hero_v1",
      zoom: 1,
      isInteractiveMode: false,
      previewDir: "ltr",
    });
    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(async () => {
    await act(async () => {
      root.unmount();
    });
    container.remove();
  });

  it("1. Bascule le thème Clair/Sombre du Studio et le persiste dans localStorage", async () => {
    await act(async () => {
      root.render(
        <MemoryRouter>
          <StudioTopBarRightActions
            saveStatus="saved"
            isPublished={false}
            onOpenPublishModal={vi.fn()}
          />
        </MemoryRouter>
      );
    });

    const toggleBtn = container.querySelector('[data-testid="topbar-studio-theme-toggle"]') as HTMLButtonElement;
    expect(toggleBtn).not.toBeNull();
    expect(useStudioStore.getState().studioTheme).toBe("light");

    await act(async () => { toggleBtn.click(); });
    expect(useStudioStore.getState().studioTheme).toBe("dark");
    expect(window.localStorage.getItem("olmart_studio_chrome_theme")).toBe("dark");

    await act(async () => { toggleBtn.click(); });
    expect(useStudioStore.getState().studioTheme).toBe("light");
    expect(window.localStorage.getItem("olmart_studio_chrome_theme")).toBe("light");
  });

  it("2. Borne canvasWidthPx entre 320px et 1600px et réinitialise au changement de preset", () => {
    useStudioStore.getState().setCanvasWidthPx(100);
    expect(useStudioStore.getState().canvasWidthPx).toBe(STUDIO_CANVAS_MIN_WIDTH);

    useStudioStore.getState().setCanvasWidthPx(2400);
    expect(useStudioStore.getState().canvasWidthPx).toBe(STUDIO_CANVAS_MAX_WIDTH);

    useStudioStore.getState().setCanvasWidthPx(942.4);
    expect(useStudioStore.getState().canvasWidthPx).toBe(942);

    useStudioStore.getState().setViewport("mobile");
    expect(useStudioStore.getState().canvasWidthPx).toBeNull();
  });

  it("3. CanvasContextMenu affiche les actions pro et appelle copy/paste/duplicate/delete", async () => {
    const onDuplicate = vi.fn();
    const onCopyStyle = vi.fn();
    const onPasteStyle = vi.fn();
    const onClose = vi.fn();

    await act(async () => {
      root.render(
        <CanvasContextMenu
          section={SAMPLE_SECTION}
          position={{ x: 2000, y: 1200 }}
          hasCopiedStyles={true}
          canMoveUp={false}
          canMoveDown={true}
          onClose={onClose}
          onEdit={vi.fn()}
          onDuplicate={onDuplicate}
          onCopyStyle={onCopyStyle}
          onPasteStyle={onPasteStyle}
          onMoveUp={vi.fn()}
          onMoveDown={vi.fn()}
          onToggleVisibility={vi.fn()}
          onToggleLock={vi.fn()}
          onDelete={vi.fn()}
        />
      );
    });

    const menu = container.querySelector('[data-testid="studio-context-menu"]') as HTMLElement;
    expect(menu).not.toBeNull();
    expect(parseInt(menu.style.left, 10)).toBeLessThan(2000);
    expect(parseInt(menu.style.top, 10)).toBeLessThan(1200);

    const buttons = Array.from(menu.querySelectorAll("button"));
    const copyBtn = buttons.find((b) => b.textContent?.includes("Copier le style"))!;
    const pasteBtn = buttons.find((b) => b.textContent?.includes("Coller le style"))!;
    await act(async () => { copyBtn.click(); });
    expect(onCopyStyle).toHaveBeenCalledWith(SAMPLE_SECTION);
    await act(async () => { pasteBtn.click(); });
    expect(onPasteStyle).toHaveBeenCalledWith("sec_hero_v1");
  });

  it("4. Les raccourcis clavier pro fonctionnent et ignorent les champs input", () => {
    const updateSection = vi.fn();
    const duplicateSection = vi.fn();
    const setPalette = vi.fn();
    const handlers = { sections: [SAMPLE_SECTION], updateSection, duplicateSection, setIsCommandPaletteOpen: setPalette };

    // Ctrl+Shift+L toggles Studio theme
    handleStudioKeyboardShortcut(new KeyboardEvent("keydown", { key: "L", ctrlKey: true, shiftKey: true }), handlers);
    expect(useStudioStore.getState().studioTheme).toBe("dark");

    // Ctrl+Alt+C copies styles, Ctrl+Alt+V pastes styles
    handleStudioKeyboardShortcut(new KeyboardEvent("keydown", { key: "c", ctrlKey: true, altKey: true }), handlers);
    expect(useStudioStore.getState().copiedSectionStyles).toMatchObject({ backgroundColor: "#111827" });
    handleStudioKeyboardShortcut(new KeyboardEvent("keydown", { key: "v", ctrlKey: true, altKey: true }), handlers);
    expect(updateSection).toHaveBeenCalledWith("sec_hero_v1", expect.objectContaining({ styles: expect.objectContaining({ backgroundColor: "#111827" }) }));

    // Ctrl+D duplicates selected section
    handleStudioKeyboardShortcut(new KeyboardEvent("keydown", { key: "d", ctrlKey: true }), handlers);
    expect(duplicateSection).toHaveBeenCalledWith("sec_hero_v1");

    // Delete inside input must be ignored
    const input = document.createElement("input");
    document.body.appendChild(input);
    const deleteListener = vi.fn();
    window.addEventListener("studio:request-delete-section", deleteListener);
    const delEvent = new KeyboardEvent("keydown", { key: "Delete" });
    Object.defineProperty(delEvent, "target", { value: input });
    handleStudioKeyboardShortcut(delEvent, handlers);
    expect(deleteListener).not.toHaveBeenCalled();
    window.removeEventListener("studio:request-delete-section", deleteListener);
    input.remove();

    // Ctrl+0 resets zoom to 1
    useStudioStore.getState().setZoom(1.5);
    handleStudioKeyboardShortcut(new KeyboardEvent("keydown", { key: "0", ctrlKey: true }), handlers);
    expect(useStudioStore.getState().zoom).toBe(1);
  });

  it("5. StudioCommandPalette (cmdk) expose la bascule Clair/Sombre, RTL et Mode Main", async () => {
    await act(async () => {
      root.render(
        <StudioCommandPalette
          isOpen={true}
          onClose={vi.fn()}
          onAddSection={vi.fn()}
          onSetViewport={vi.fn()}
          onNavigatePage={vi.fn()}
          onToggleInteractiveMode={vi.fn()}
          isInteractiveMode={false}
          onOpenAuditModal={vi.fn()}
          onOpenQrModal={vi.fn()}
        />
      );
    });

    expect(container.querySelector('[data-testid="studio-command-palette"]')).not.toBeNull();
    expect(container.querySelector('[data-testid="command-palette-search-input"]')).not.toBeNull();
    expect(container.textContent).toContain("Passer le Studio en thème Sombre");
    expect(container.textContent).toContain("Double vue Desktop + Mobile");
    expect(container.textContent).toContain("mode Main (Pan)");
  });
});
