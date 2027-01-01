import React, { Suspense, useMemo, useState } from "react";
import "./studio-tokens.css";
import { StudioTopBar } from "./components/studio/StudioTopBar";
import { StudioColumnsLayout } from "./components/studio/StudioColumnsLayout";
import { MobileStudioColumn } from "./components/studio/MobileStudioNavigation";
import { MobileStudioBar } from "./components/studio/MobileStudioBar";
import { StudioRecoveryAndConflictBar } from "./components/studio/StudioRecoveryAndConflictBar";
import { StudioV4PageSwitcher } from "./components/studio/StudioV4PageSwitcher";
import { lazyWithRetry } from "../../../utils/lazyWithRetry";
import { StudioNavMode } from "./components/studio/studio.types";
import type { StudioWorkspaceProps } from "./components/studio/studioWorkspace.types";
import { useStudioWorkspaceEvents } from "./hooks/useStudioWorkspaceEvents";
import { useStudioLiveConfigSync } from "./hooks/useStudioCustomPageAutoSave";
import { useStudioV4WorkspaceController } from "./hooks/useStudioV4WorkspaceController";
import { applyMediaToSection } from "./utils/studioMediaHandler";
import { replaceMediaUrlInSections } from "./utils/studioMediaValidation";
import { StudioMediaProvider } from "./context/StudioMediaContext";
import { useStudioStore } from "./store/useStudioStore";
import { CanvasContextMenu } from "./components/studio/CanvasContextMenu";
import { useCanvasContextMenu } from "./hooks/useCanvasContextMenu";
import { copySectionStyleToClipboard, pasteStyleOntoSection } from "./hooks/studioKeyboardShortcuts";
import type { CustomPageSection, CustomPageTheme } from "../../../domains/seller/customPage.types";
import { PuckEditorAdapter } from "./engine/PuckEditorAdapter";
import { resolveCustomPagePuckData } from "./engine/puckCustomPageHelper";

const StudioCommandPalette = lazyWithRetry(() => import("./components/studio/StudioCommandPalette"), "StudioCommandPalette");
export type { StudioWorkspaceProps };

export const StudioWorkspace: React.FC<StudioWorkspaceProps> = (props) => {
  const {
    saveStatus, lastSaveError = null, isPublishing = false, hasActiveSubscription = true, onOpenSubscriptionModal, storeConfig, draftLayout, publishedLayout, sections, puckData, onPuckDataChange, products = [],
    catalogStatus, catalogError, onReloadCatalog, historyList = [], mediaGallery = [],
    onUploadMedia, onDeleteMedia, isMediaUploading, mediaUploadProgress, mediaUploadError,
    selectedSectionId, setSelectedSectionId, recoverableBackup, onRestoreBackup, onDismissBackup,
    onReloadServerVersion, onForceOverwriteDraft, addSection, addSectionsBatch, updateSection, reorderSections,
    deleteSection, duplicateSection, toggleVisibility, saveStoreConfig, onSaveDraft, publishStudio,
    onRollback, onReplaceSections, onExitStudio, onOpenSponsorships, undo, redo, canUndo, canRedo,
  } = props;

  const viewport = useStudioStore((s) => s.viewport);
  const setViewport = useStudioStore((s) => s.setViewport);
  const studioTheme = useStudioStore((s) => s.studioTheme);
  const hasCopiedStyles = useStudioStore((s) => Boolean(s.copiedSectionStyles));
  const triggerSectionAction = useStudioStore((s) => s.triggerSectionAction);
  const { menuSection, menuPosition, canMoveUp, canMoveDown, handleContextMenu, closeMenu } = useCanvasContextMenu(sections);
  const isInteractiveMode = useStudioStore((s) => s.isInteractiveMode);
  const setIsInteractiveMode = useStudioStore((s) => s.setIsInteractiveMode);
  const toggleInteractiveMode = useStudioStore((s) => s.toggleInteractiveMode);
  const storeSelectedSectionId = useStudioStore((s) => s.selectedSectionId);
  const selectSectionInStore = useStudioStore((s) => s.selectSection);
  const activeCustomPageId = useStudioStore((s) => s.activeCustomPageId);
  const setActiveCustomPageId = useStudioStore((s) => s.setActiveCustomPageId);

  const [navMode, setNavMode] = useState<StudioNavMode>("sections");
  const [mobileColumn, setMobileColumn] = useState<MobileStudioColumn>("canvas");
  const [showLeftSidebar, setShowLeftSidebar] = useState<boolean>(true);
  const [showRightSidebar, setShowRightSidebar] = useState<boolean>(true);
  const [isFullWidthCanvas, setIsFullWidthCanvas] = useState<boolean>(false);
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);

  const handleSelectSection = React.useCallback((id: string | null) => { selectSectionInStore(id); setSelectedSectionId(id); }, [selectSectionInStore, setSelectedSectionId]);
  const activeSectionId = storeSelectedSectionId ?? selectedSectionId;
  const selectedSection = sections.find((sec) => sec.id === activeSectionId) || null;

  const {
    currentTheme, effectiveStoreConfig, effectiveSaveStatus, effectiveLastSaveError,
    setLiveThemeOverride, handleLiveStorePatch, handleCustomPagePuckChange,
    persistStoreConfig, handleSaveStoreConfig, handleSaveTheme, resetTransientPatch,
    flushPendingStoreConfig, applyThemePatch,
  } = useStudioLiveConfigSync({ saveStatus, lastSaveError, storeConfig, activeCustomPageId, saveStoreConfig });

  const v4 = useStudioV4WorkspaceController({
    sellerId: effectiveStoreConfig?.sellerId,
    onSubscriptionRequired: onOpenSubscriptionModal,
  });

  const activeCustomPage = useMemo(() => {
    if (v4.canonicalEnabled || !activeCustomPageId || !effectiveStoreConfig?.customPages) return null;
    return effectiveStoreConfig.customPages.find((cp) => cp.id === activeCustomPageId) || null;
  }, [activeCustomPageId, effectiveStoreConfig?.customPages, v4.canonicalEnabled]);

  const activeAdapterPuckData = useMemo(
    () => (
      v4.canonicalEnabled
        ? v4.activePuckDoc ?? { root: { props: { title: effectiveStoreConfig?.shopName || "Ma Boutique", schemaVersion: 4 } }, content: [] }
        : activeCustomPage
        ? resolveCustomPagePuckData(activeCustomPage, effectiveStoreConfig?.shopName)
        : puckData ?? draftLayout?.puckData
    ),
    [activeCustomPage, draftLayout?.puckData, effectiveStoreConfig?.shopName, puckData, v4.activePuckDoc, v4.canonicalEnabled]
  );

  useStudioWorkspaceEvents({
    sections, currentTheme, reorderSections, updateSection, duplicateSection, toggleVisibility,
    deleteSection, addSection, onReplaceSections, setShowRightSidebar, setNavMode, setMobileColumn, setIsCommandPaletteOpen, onSelectSection: handleSelectSection,
  });

  const homePuckObj = (puckData ?? draftLayout?.puckData) as Record<string, unknown> | null | undefined;
  const pubPuckContent = (publishedLayout?.puckData as { content?: unknown[] } | undefined)?.content;
  const isPublished = v4.canonicalEnabled
    ? v4.activePageMeta?.status === "published"
    : Boolean(publishedLayout && ((publishedLayout.sections?.length ?? 0) > 0 || (Array.isArray(pubPuckContent) && pubPuckContent.length > 0)));
  const effectiveSave = v4.canonicalEnabled ? v4.pageDoc.saveStatus : effectiveSaveStatus;
  const effectiveErr = v4.canonicalEnabled ? v4.pageDoc.lastSaveError : effectiveLastSaveError;
  const effectivePublishing = v4.canonicalEnabled ? v4.pageDoc.isPublishing : isPublishing;
  const effectiveVersion = v4.canonicalEnabled ? (v4.activePageMeta?.publishedVersion ?? 0) : publishedLayout?.versionNumber;
  const effectiveDraftRev = v4.canonicalEnabled ? (v4.activePageMeta?.draftRevision ?? 0) : draftLayout?.draftRevision;
  const effectiveConflictRev = v4.canonicalEnabled ? v4.pageDoc.conflictServerRev : props.conflictServerRev ?? draftLayout?.draftRevision;
  const effectiveBlockCount = v4.canonicalEnabled
    ? (v4.activePuckDoc?.content?.length ?? 0)
    : Math.max(sections.length, Array.isArray(homePuckObj?.content) ? homePuckObj.content.length : 0);
  const effectiveCanUndo = v4.canonicalEnabled ? v4.history.canUndo : Boolean(canUndo);
  const effectiveCanRedo = v4.canonicalEnabled ? v4.history.canRedo : Boolean(canRedo);

  const handleUndo = React.useCallback(() => { if (v4.canonicalEnabled) v4.history.undo(); else if (canUndo) { resetTransientPatch(); undo?.(); } }, [canUndo, resetTransientPatch, undo, v4.canonicalEnabled, v4.history]);
  const handleRedo = React.useCallback(() => { if (v4.canonicalEnabled) v4.history.redo(); else if (canRedo) { resetTransientPatch(); redo?.(); } }, [canRedo, redo, resetTransientPatch, v4.canonicalEnabled, v4.history]);
  const handleUnifiedSaveDraft = React.useCallback(async () => ((await flushPendingStoreConfig()) ? (v4.canonicalEnabled ? (await v4.pageDoc.flushDraft(false)) !== null : onSaveDraft ? await onSaveDraft() : true) : false), [flushPendingStoreConfig, onSaveDraft, v4.canonicalEnabled, v4.pageDoc]);
  const handleUnifiedPublish = React.useCallback(async (changeSummary?: string) => {
    if (!hasActiveSubscription && onOpenSubscriptionModal) { onOpenSubscriptionModal(); return false; }
    if (!(await flushPendingStoreConfig())) return false;
    return v4.canonicalEnabled ? await v4.pageDoc.publishPage(changeSummary) : await publishStudio(changeSummary);
  }, [flushPendingStoreConfig, hasActiveSubscription, onOpenSubscriptionModal, publishStudio, v4.canonicalEnabled, v4.pageDoc]);
  const handleApplyFullArchetype = async (newSections: CustomPageSection[], newTheme: CustomPageTheme) => {
    applyThemePatch(newTheme);
    if (onReplaceSections) onReplaceSections(newSections, newTheme);
    if (newSections.length > 0) handleSelectSection(newSections[0].id);
    await persistStoreConfig({ theme: newTheme }, { skipUndoPush: Boolean(onReplaceSections) });
  };
  const handleSelectNavMode = React.useCallback((mode: StudioNavMode) => { setNavMode(mode); setShowRightSidebar(true); setMobileColumn(mode === "sections" ? "tree" : "inspector"); }, []);
  const handleSelectMediaUrl = (url: string) => applyMediaToSection(selectedSection, url, updateSection, () => { setNavMode("sections"); setShowRightSidebar(true); setMobileColumn("inspector"); });
  const handleReplaceMediaInSections = async (oldUrl: string, newUrl: string): Promise<number> => {
    const { nextSections, updatedConfigPatch, replacedCount } = replaceMediaUrlInSections(sections, effectiveStoreConfig, oldUrl, newUrl);
    if (replacedCount === 0) return 0;
    if (onReplaceSections) onReplaceSections(nextSections);
    else nextSections.forEach((sec, idx) => { if (sec !== sections[idx]) updateSection(sec.id, { settings: sec.settings, styles: sec.styles }); });
    if (updatedConfigPatch) await handleSaveStoreConfig(updatedConfigPatch);
    return replacedCount;
  };
  const pageSwitcherSlot = (
    <StudioV4PageSwitcher
      canonicalEnabled={v4.canonicalEnabled}
      pages={v4.pages}
      legacyCustomPages={effectiveStoreConfig?.customPages}
      activePageId={v4.canonicalEnabled ? v4.activePageId : (activeCustomPageId || "home")}
      onSelectPage={(pid) => { if (v4.canonicalEnabled) void v4.selectPage(pid); else setActiveCustomPageId(pid === "home" ? null : pid); }}
      onCreatePage={v4.createPage}
      onOpenLegacyPages={() => handleSelectNavMode("pages")}
    />
  );
  const mediaContextValue = useMemo(() => ({ mediaGallery, onUploadMedia, isUploading: isMediaUploading, uploadProgress: mediaUploadProgress, uploadError: mediaUploadError }), [mediaGallery, onUploadMedia, isMediaUploading, mediaUploadProgress, mediaUploadError]);

  return (
    <StudioMediaProvider value={mediaContextValue}>
      <div data-studio-theme={studioTheme} data-testid="studio-workspace-root" onContextMenu={handleContextMenu} className="flex flex-col flex-1 h-full bg-[var(--studio-background)] text-[var(--studio-black)] overflow-hidden select-none min-w-0 min-h-0">
        <div className="hidden md:block shrink-0">
          <StudioTopBar
            viewport={viewport} setViewport={setViewport} isFullWidthCanvas={isFullWidthCanvas} onSetFullWidthCanvas={setIsFullWidthCanvas} saveStatus={effectiveSave} lastSaveError={effectiveErr} shopName={effectiveStoreConfig?.shopName || "Ma Boutique"}
            shopSlug={effectiveStoreConfig?.shopSlug} sellerId={effectiveStoreConfig?.sellerId} isPublished={isPublished} isPublishing={effectivePublishing}
            hasActiveSubscription={hasActiveSubscription} onOpenSubscriptionModal={onOpenSubscriptionModal} pageSwitcherSlot={pageSwitcherSlot}
            versionNumber={effectiveVersion} draftRevision={effectiveDraftRev} sectionCount={effectiveBlockCount} productCount={products.length} sections={sections} puckData={activeAdapterPuckData as Record<string, unknown> | null | undefined}
            products={products} catalogStatus={catalogStatus} storeConfig={effectiveStoreConfig} onSelectNavMode={handleSelectNavMode}
            historyList={historyList} previewMode={isInteractiveMode ? "preview" : "edit"} onPreviewModeChange={(m) => setIsInteractiveMode(m === "preview")}
            onOpenAudit={() => window.dispatchEvent(new CustomEvent("studio:open-audit"))} onOpenCommandPalette={() => setIsCommandPaletteOpen(true)}
            onSaveDraft={handleUnifiedSaveDraft} onPublish={handleUnifiedPublish} onRollback={onRollback} onExitStudio={onExitStudio}
            onOpenSponsorships={onOpenSponsorships} canUndo={effectiveCanUndo} canRedo={effectiveCanRedo} onUndo={handleUndo} onRedo={handleRedo}
          />
        </div>
        <MobileStudioBar
          shopName={effectiveStoreConfig?.shopName || "Ma Boutique"} shopSlug={effectiveStoreConfig?.shopSlug} sellerId={effectiveStoreConfig?.sellerId} isPublished={isPublished} isPublishing={effectivePublishing}
          hasActiveSubscription={hasActiveSubscription} onOpenSubscriptionModal={onOpenSubscriptionModal}
          versionNumber={effectiveVersion} draftRevision={effectiveDraftRev} saveStatus={effectiveSave} lastSaveError={effectiveErr}
          canUndo={effectiveCanUndo} canRedo={effectiveCanRedo} onUndo={handleUndo} onRedo={handleRedo} mobileColumn={mobileColumn}
          setMobileColumn={setMobileColumn} navMode={navMode} onSelectNavMode={handleSelectNavMode} sections={sections} puckData={activeAdapterPuckData as Record<string, unknown> | null | undefined} products={products}
          catalogStatus={catalogStatus} storeConfig={effectiveStoreConfig} historyList={historyList} onSaveDraft={handleUnifiedSaveDraft} onPublish={handleUnifiedPublish}
          onRollback={onRollback} onOpenAudit={() => window.dispatchEvent(new CustomEvent("studio:open-audit"))} onOpenSponsorships={onOpenSponsorships} onExitStudio={onExitStudio}
        />
        <StudioRecoveryAndConflictBar
          saveStatus={effectiveSave} lastSaveError={effectiveErr} localSectionCount={effectiveBlockCount} serverRevision={effectiveConflictRev}
          sections={sections} onUploadMedia={onUploadMedia} onReplaceSections={onReplaceSections}
          recoverableBackup={recoverableBackup} onRestoreBackup={onRestoreBackup} onDismissBackup={onDismissBackup}
          onReloadServerVersion={v4.canonicalEnabled ? async () => { await v4.pageDoc.loadPage(v4.activePageId); } : onReloadServerVersion}
          onForceOverwriteDraft={v4.canonicalEnabled ? () => v4.pageDoc.flushDraft(true) : onForceOverwriteDraft}
          onRetrySave={() => { void handleUnifiedSaveDraft(); }}
        />
        <PuckEditorAdapter
          key={v4.canonicalEnabled ? `v4-page-${v4.activePageId}` : activeCustomPage ? `custom-page-${activeCustomPage.id}` : "home-page"}
          sections={v4.canonicalEnabled || activeCustomPage ? [] : sections} puckData={activeAdapterPuckData as unknown as Record<string, unknown> | null | undefined} theme={currentTheme} products={products}
          storeConfig={effectiveStoreConfig} viewport={viewport} isInteractiveMode={isInteractiveMode}
          selectedSectionId={activeSectionId} onSelectSection={handleSelectSection}
          sectionGapPx={typeof currentTheme.spacingYPx === "number" ? currentTheme.spacingYPx : undefined}
          onPuckDataChange={v4.canonicalEnabled ? v4.handleCanvasPuckChange : activeCustomPage ? handleCustomPagePuckChange : onPuckDataChange}
        >
          <StudioColumnsLayout
            mobileColumn={mobileColumn} showLeftSidebar={showLeftSidebar} showRightSidebar={showRightSidebar} sections={sections}
            puckData={activeAdapterPuckData as Record<string, unknown> | null | undefined}
            selectedSectionId={activeSectionId} navMode={navMode} onSelectNavMode={handleSelectNavMode} setSelectedSectionId={handleSelectSection}
            setNavMode={setNavMode} setShowRightSidebar={setShowRightSidebar} setMobileColumn={setMobileColumn} reorderSections={reorderSections}
            toggleVisibility={toggleVisibility} deleteSection={deleteSection} duplicateSection={duplicateSection} addSection={addSection} addSectionsBatch={addSectionsBatch}
            currentTheme={currentTheme} products={products} catalogStatus={catalogStatus} catalogError={catalogError}
            catalogTruncated={props.catalogTruncated} onReloadCatalog={onReloadCatalog}
            storeConfig={effectiveStoreConfig} viewport={viewport} setViewport={setViewport} isFullWidthCanvas={isFullWidthCanvas} onSetFullWidthCanvas={setIsFullWidthCanvas} setShowLeftSidebar={setShowLeftSidebar}
            selectedSection={selectedSection} mediaGallery={mediaGallery} handleSelectMediaUrl={handleSelectMediaUrl}
            onReplaceMediaUrl={handleReplaceMediaInSections} onUploadMedia={onUploadMedia} onDeleteMedia={onDeleteMedia}
            isMediaUploading={isMediaUploading} mediaUploadProgress={mediaUploadProgress} mediaUploadError={mediaUploadError}
            updateSection={updateSection} handleSaveTheme={handleSaveTheme} setLiveThemeOverride={setLiveThemeOverride}
            onLiveStorePatch={handleLiveStorePatch} saveStoreConfig={handleSaveStoreConfig} handleApplyFullArchetype={handleApplyFullArchetype}
            onReplaceSections={onReplaceSections} onSaveDraft={handleUnifiedSaveDraft} lastSaveError={effectiveErr}
          />
        </PuckEditorAdapter>
        {isCommandPaletteOpen && (
          <Suspense fallback={null}><StudioCommandPalette
            isOpen={isCommandPaletteOpen} onClose={() => setIsCommandPaletteOpen(false)} onAddSection={addSection} onSetViewport={setViewport}
            onNavigatePage={(viewMode, slug) => window.dispatchEvent(new CustomEvent("studio:navigate-page", { detail: { viewMode, categorySlug: slug } }))}
            onToggleInteractiveMode={toggleInteractiveMode} isInteractiveMode={isInteractiveMode}
            onOpenAuditModal={() => window.dispatchEvent(new CustomEvent("studio:open-audit"))} onOpenQrModal={() => window.dispatchEvent(new CustomEvent("studio:open-qr"))}
            onPublish={() => { void handleUnifiedPublish(); }} onUndo={handleUndo} onRedo={handleRedo} canUndo={effectiveCanUndo} canRedo={effectiveCanRedo} onSelectNavMode={handleSelectNavMode}
            onDuplicateSelected={selectedSection && duplicateSection ? () => duplicateSection(selectedSection.id) : undefined}
            onCopySelectedStyle={selectedSection ? () => copySectionStyleToClipboard(selectedSection) : undefined}
            onPasteSelectedStyle={selectedSection ? () => pasteStyleOntoSection(selectedSection.id, sections, updateSection) : undefined}
          /></Suspense>
        )}
        <CanvasContextMenu
          section={menuSection} position={menuPosition} hasCopiedStyles={hasCopiedStyles}
          canMoveUp={canMoveUp} canMoveDown={canMoveDown} onClose={closeMenu}
          onEdit={(id) => { handleSelectSection(id); setNavMode("sections"); setShowRightSidebar(true); setMobileColumn("inspector"); }}
          onDuplicate={duplicateSection}
          onCopyStyle={copySectionStyleToClipboard}
          onPasteStyle={(id) => pasteStyleOntoSection(id, sections, updateSection)}
          onMoveUp={(id) => triggerSectionAction(id, "move-up")}
          onMoveDown={(id) => triggerSectionAction(id, "move-down")}
          onToggleVisibility={toggleVisibility}
          onToggleLock={(id) => triggerSectionAction(id, "toggle-lock")}
          onDelete={(id) => window.dispatchEvent(new CustomEvent("studio:request-delete-section", { detail: { sectionId: id } }))}
        />
      </div>
    </StudioMediaProvider>
  );
};

export default StudioWorkspace;
