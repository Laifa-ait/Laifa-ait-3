// @vitest-environment jsdom
import React, { act } from "react";
import { MemoryRouter } from "react-router-dom";
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { createRoot, type Root } from "react-dom/client";
import { StudioPluginRail } from "../pages/Seller/StoreBuilder/components/studio/StudioPluginRail";
import { StudioColumnsLayout } from "../pages/Seller/StoreBuilder/components/studio/StudioColumnsLayout";
import { StudioTopBar } from "../pages/Seller/StoreBuilder/components/studio/StudioTopBar";
import { StudioTopBarRightActions } from "../pages/Seller/StoreBuilder/components/studio/StudioTopBarRightActions";
import { StudioRecoveryAndConflictBar } from "../pages/Seller/StoreBuilder/components/studio/StudioRecoveryAndConflictBar";
import { SectionTreePanel } from "../pages/Seller/StoreBuilder/components/studio/SectionTreePanel";
import { SectionInspectorPanel } from "../pages/Seller/StoreBuilder/components/inspector/SectionInspectorPanel";
import { LiveCanvasPreview } from "../pages/Seller/StoreBuilder/components/LiveCanvasPreview";
import {
  olmartPuckConfig,
  OLMART_PUCK_VIEWPORTS,
  resolveOlmartPuckDictionary,
} from "../pages/Seller/StoreBuilder/engine/puck.config";
import { DEFAULT_STUDIO_THEME } from "../pages/Seller/StoreBuilder/constants/sectorCoherenceDefaults";
import { useStudioStore } from "../pages/Seller/StoreBuilder/store/useStudioStore";
import { parseEditorialHeadingTokens } from "../components/Store/EditorialHeading";
import type { CustomPageSection } from "../domains/seller/customPage.types";

const SAMPLE_SECTIONS: CustomPageSection[] = [
  {
    id: "sec_hero_lot2",
    type: "hero_banner",
    title: "Bannière Mode",
    isVisible: true,
    order: 0,
    settings: { title: "Collection Automne", imageUrl: "" },
    styles: {},
  },
];

describe("Studio Olmart — Lot 2 : Éditeur Canvas-First & Puck v0.24 unifié", () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
    useStudioStore.getState().selectSection("sec_hero_lot2");
    useStudioStore.getState().setActiveInspectorTab("content");
  });

  afterEach(async () => {
    await act(async () => {
      root.unmount();
    });
    container.remove();
  });

  it("1. Rail d'icônes compact (4 entrées) sans liens admin ni check-list dans SectionTreePanel", async () => {
    const onSelect = vi.fn();
    await act(async () => {
      root.render(
        <div className="flex">
          <StudioPluginRail activePanel="structure" isLeftOpen onSelectPanel={onSelect} />
          <SectionTreePanel
            sections={SAMPLE_SECTIONS}
            selectedSectionId="sec_hero_lot2"
            navMode="sections"
            onSelectNavMode={onSelect}
            onSelectSection={() => undefined}
            onReorder={() => undefined}
            onToggleVisibility={() => undefined}
            onDeleteSection={() => undefined}
            onAddSection={() => undefined}
          />
        </div>
      );
    });

    const rail = container.querySelector('[data-testid="studio-plugin-rail"]');
    expect(rail).not.toBeNull();
    expect(rail?.textContent).toContain("Structure");
    expect(rail?.textContent).toContain("Blocs");
    expect(rail?.textContent).toContain("Thème");
    expect(rail?.textContent).toContain("Médias");

    expect(container.textContent).not.toContain("Livraison & SEO");
    expect(container.textContent).not.toContain("Commandes");
    expect(container.querySelector('[data-testid="studio-guided-sidebar"]')).toBeNull();
  });

  it("2. Colonnes redimensionnables, largeurs Canvas-First (>=55% à 1280px) et viewports 360/768/1280/Plein", async () => {
    const onSetFullWidth = vi.fn();
    await act(async () => {
      root.render(
        <MemoryRouter>
          <StudioTopBar
            shopName="Atelier Alger"
            saveStatus="saved"
            isPublished={false}
            viewport="desktop"
            isFullWidthCanvas={false}
            onSetFullWidthCanvas={onSetFullWidth}
            canUndo={false}
            canRedo={false}
            onUndo={() => undefined}
            onRedo={() => undefined}
            onSaveDraft={() => undefined}
            onPublish={async () => true}
            onExitStudio={() => undefined}
          />
          <StudioColumnsLayout
            navMode="sections"
            showLeftSidebar
            showRightSidebar
            viewport="desktop"
            setViewport={() => undefined}
            setShowLeftSidebar={() => undefined}
            setShowRightSidebar={() => undefined}
            setNavMode={() => undefined}
            setSelectedSectionId={() => undefined}
            mobileColumn="canvas"
            storeConfig={null}
            sections={SAMPLE_SECTIONS}
            products={[]}
            selectedSectionId="sec_hero_lot2"
            selectedSection={SAMPLE_SECTIONS[0]}
            currentTheme={DEFAULT_STUDIO_THEME}
            mediaGallery={[]}
            handleSelectMediaUrl={() => undefined}
            onSelectNavMode={() => undefined}
            reorderSections={() => undefined}
            toggleVisibility={() => undefined}
            deleteSection={() => undefined}
            addSection={() => undefined}
            updateSection={() => undefined}
            handleSaveTheme={async () => undefined}
            setLiveThemeOverride={() => undefined}
            saveStoreConfig={async () => undefined}
            handleApplyFullArchetype={async () => undefined}
            setMobileColumn={() => undefined}
          />
        </MemoryRouter>
      );
    });

    expect(container.querySelector('[data-testid="topbar-exit-dashboard-btn"]')?.textContent).toContain("Tableau de bord");
    expect(container.querySelector('[data-testid="studio-resize-left"]')).not.toBeNull();
    expect(container.querySelector('[data-testid="studio-resize-right"]')).not.toBeNull();
    expect(container.querySelector('[data-testid="topbar-vp-full"]')).not.toBeNull();

    const canvasCol = container.querySelector('[data-testid="studio-canvas-column"]');
    expect(canvasCol?.getAttribute("data-left-width")).toBe("228");
    expect(canvasCol?.getAttribute("data-right-width")).toBe("296");

    const widths = OLMART_PUCK_VIEWPORTS.map((v) => v.width);
    expect(widths).toEqual([360, 768, 1280]);

    await act(async () => {
      (container.querySelector('[data-testid="topbar-vp-full"]') as HTMLButtonElement).click();
    });
    expect(onSetFullWidth).toHaveBeenCalledWith(true);

    await act(async () => {
      root.render(
        <LiveCanvasPreview
          sections={SAMPLE_SECTIONS}
          theme={DEFAULT_STUDIO_THEME}
          products={[]}
          viewport="desktop"
          isFullWidthCanvas
          selectedSectionId={null}
          onSelectSection={() => undefined}
        />
      );
    });
    expect(container.querySelector('[data-canvas-width-mode="full"]')).not.toBeNull();
  });

  it("3. Inspecteur droit unifié en 2 onglets propres (Contenu | Style) sans onglet 3. Appareils", async () => {
    await act(async () => {
      root.render(
        <SectionInspectorPanel
          section={SAMPLE_SECTIONS[0]}
          products={[]}
          onUpdateSection={() => undefined}
        />
      );
    });

    expect(container.querySelector('[data-testid="inspector-unified-2-tabs"]')).not.toBeNull();
    expect(container.querySelector('[data-testid="inspector-tab-content"]')).not.toBeNull();
    expect(container.querySelector('[data-testid="inspector-tab-style"]')).not.toBeNull();
    expect(container.querySelector('[data-testid="inspector-tab-responsive"]')).toBeNull();

    await act(async () => {
      (container.querySelector('[data-testid="inspector-tab-style"]') as HTMLButtonElement).click();
    });
    expect(container.querySelector('[data-testid="inspector-group-responsive"]')).not.toBeNull();
    expect(container.querySelector('[data-testid="inspector-group-advanced"]')).not.toBeNull();
  });

  it("4. Blocs Puck inline/contentEditable et dictionnaires natifs FR/AR", () => {
    const components = olmartPuckConfig.components;
    expect(components.SectionContainer.inline).toBe(true);
    expect(components.ColumnsGrid.inline).toBe(true);
    expect(components.RichEditorialText.inline).toBe(true);
    expect(components.RichEditorialText.fields?.heading.type).toBe("text");
    expect((components.RichEditorialText.fields?.heading as { contentEditable?: boolean }).contentEditable).toBe(true);
    expect((components.RichEditorialText.fields?.ctaLabel as { contentEditable?: boolean }).contentEditable).toBe(true);
    expect((components.SectionContainer.fields?.label as { contentEditable?: boolean }).contentEditable).toBeUndefined();
    expect((components.HeroBannerBlock.fields?.title as { contentEditable?: boolean }).contentEditable).toBeUndefined();
    expect(parseEditorialHeadingTokens({} as unknown as string)).toEqual([]);

    const frDict = resolveOlmartPuckDictionary("fr");
    const arDict = resolveOlmartPuckDictionary("ar");
    expect(frDict["header-publish"]).toBeTruthy();
    expect(arDict["header-publish"]).toBeTruthy();
    expect(frDict["header-publish"]).not.toBe(arDict["header-publish"]);
  });

  it("5. Bandeau bleu de récupération supprimé et statuts discrets d'autosave silencieux", async () => {
    await act(async () => {
      root.render(
        <MemoryRouter>
          <StudioRecoveryAndConflictBar
            recoverableBackup={{ sections: SAMPLE_SECTIONS, localRevision: 1, updatedAt: Date.now() }}
            saveStatus="saved"
            lastSaveError={null}
            onRestoreBackup={() => undefined}
            onDismissBackup={() => undefined}
            onReloadServerVersion={() => undefined}
            onForceOverwriteDraft={() => undefined}
            onRetrySave={() => undefined}
          />
          <StudioTopBarRightActions
            saveStatus="saved"
            isPublished={false}
            onSaveDraft={() => undefined}
            onOpenPublishModal={() => undefined}
          />
        </MemoryRouter>
      );
    });

    expect(container.querySelector('[data-testid="studio-recovery-banner"]')).toBeNull();
    expect(container.querySelector('[data-testid="topbar-save-status-saved"]')?.textContent).toContain("Brouillon enregistré");

    await act(async () => {
      root.render(
        <MemoryRouter>
          <StudioTopBarRightActions
            saveStatus="saving"
            isPublished={false}
            onSaveDraft={() => undefined}
            onOpenPublishModal={() => undefined}
          />
        </MemoryRouter>
      );
    });
    expect(container.textContent).toContain("Enregistrement...");
  });
});
