import React, { Suspense, useMemo, useState } from "react";
import "./studio-tokens.css";
import { StudioTopBar } from "./components/studio/StudioTopBar";
import { StudioColumnsLayout } from "./components/studio/StudioColumnsLayout";
import { MobileStudioColumn } from "./components/studio/MobileStudioNavigation";
import { MobileStudioBar } from "./components/studio/MobileStudioBar";
import { StudioRecoveryAndConflictBar } from "./components/studio/StudioRecoveryAndConflictBar";
import { lazyWithRetry } from "../../../utils/lazyWithRetry";
import { StudioNavMode } from "./components/studio/studio.types";
const StudioCommandPalette = lazyWithRetry(() => import("./components/studio/StudioCommandPalette"), "StudioCommandPalette");
import { SaveStatus, CatalogLoadStatus } from "./hooks/useSellerStudio";
import { StudioLocalBackupData } from "./hooks/studioBackupStorage";
import { useStudioWorkspaceEvents } from "./hooks/useStudioWorkspaceEvents";
import { useStudioLiveConfigSync } from "./hooks/useStudioCustomPageAutoSave";
import { applyMediaToSection } from "./utils/studioMediaHandler";
import { replaceMediaUrlInSections } from "./utils/studioMediaValidation";
import { StudioMediaProvider } from "./context/StudioMediaContext";
import { useStudioStore } from "./store/useStudioStore";
import { CanvasContextMenu } from "./components/studio/CanvasContextMenu";
import { useCanvasContextMenu } from "./hooks/useCanvasContextMenu";
import { copySectionStyleToClipboard, pasteStyleOntoSection } from "./hooks/studioKeyboardShortcuts";
import {
  CustomPageSection, CustomPageSectionType, CustomPageTheme,
  SellerStoreConfig, StoreLayoutVersion, StoreHistoryEntry, MediaFolderCategory, MediaGalleryItem,
} from "../../../domains/seller/customPage.types";
import { Product } from "../../../domains/product/product.types";
import { PuckEditorAdapter } from "./engine/PuckEditorAdapter";
import { resolveCustomPagePuckData } from "./engine/puckCustomPageHelper";
import type { OlmartPuckData } from "./engine/puck.types";

interface StudioWorkspaceProps {
  saveStatus: SaveStatus; lastSaveError?: string | null; isPublishing?: boolean; conflictServerRev?: number;
  hasActiveSubscription?: boolean; onOpenSubscriptionModal?: () => void;
  storeConfig?: SellerStoreConfig | null; draftLayout?: StoreLayoutVersion | null; publishedLayout?: StoreLayoutVersion | null;
  sections: CustomPageSection[]; puckData?: OlmartPuckData | Record<string, unknown> | null;
  onPuckDataChange?: (nextData: OlmartPuckData, derivedSections: CustomPageSection[]) => void; products?: Product[];
  catalogStatus?: CatalogLoadStatus; catalogError?: string | null; catalogTruncated?: boolean;
  onReloadCatalog?: () => void | Promise<void>;
  historyList?: StoreHistoryEntry[]; mediaGallery?: MediaGalleryItem[];
  onUploadMedia?: (file: File, options?: { folder?: MediaFolderCategory; allowVideo?: boolean }) => Promise<MediaGalleryItem>;
  onDeleteMedia?: (id: string) => Promise<void>;
  isMediaUploading?: boolean; mediaUploadProgress?: number; mediaUploadError?: string | null;
  selectedSectionId: string | null; setSelectedSectionId: (id: string | null) => void;
  recoverableBackup?: StudioLocalBackupData | null;
  onRestoreBackup?: () => void; onDismissBackup?: () => void;
  onReloadServerVersion?: () => void | Promise<void>;
  onForceOverwriteDraft?: () => unknown | Promise<unknown>;
  addSection: (type: CustomPageSectionType, settings: Record<string, unknown>, title?: string) => void;
  addSectionsBatch?: (items: Array<{ type: CustomPageSectionType; defaultSettings: Record<string, unknown>; defaultTitle?: string }>, insertAtIndex?: number) => void;
  updateSection: (id: string, updatedData: Partial<CustomPageSection>) => void;
  reorderSections: (fromIndex: number, toIndex: number) => void;
  deleteSection: (id: string) => void; duplicateSection?: (id: string) => void;
  toggleVisibility: (id: string) => void;
  saveStoreConfig: (updatedConfig: Partial<SellerStoreConfig>, options?: { skipUndoPush?: boolean; silent?: boolean }) => Promise<void>;
  onSaveDraft?: () => unknown | Promise<unknown>;
  publishStudio: (changeSummary?: string) => boolean | void | Promise<boolean | void>;
  onRollback?: (versionNumber: number) => boolean | void | Promise<boolean | void>;
  onReplaceSections?: (sections: CustomPageSection[], newTheme?: CustomPageTheme) => void;
  onExitStudio?: () => void; onOpenSponsorships?: () => void;
  undo?: () => void; redo?: () => void; canUndo?: boolean; canRedo?: boolean;
}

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

  const activeCustomPage = useMemo(() => {
    if (!activeCustomPageId || !effectiveStoreConfig?.customPages) return null;
    return effectiveStoreConfig.customPages.find((cp) => cp.id === activeCustomPageId) || null;
  }, [activeCustomPageId, effectiveStoreConfig?.customPages]);

  const activeAdapterPuckData = useMemo(
    () => (activeCustomPage ? resolveCustomPagePuckData(activeCustomPage, effectiveStoreConfig?.shopName) : puckData ?? draftLayout?.puckData),
    [activeCustomPage, draftLayout?.puckData, effectiveStoreConfig?.shopName, puckData]
  );

  useStudioWorkspaceEvents({
    sections, currentTheme, reorderSections, updateSection, duplicateSection, toggleVisibility,
    deleteSection, addSection, onReplaceSections, setShowRightSidebar, setNavMode, setMobileColumn, setIsCommandPaletteOpen, onSelectSection: handleSelectSection,
  });

  const homePuckObj = (puckData ?? draftLayout?.puckData) as Record<string, unknown> | null | undefined;
  const pubPuckContent = (publishedLayout?.puckData as { content?: unknown[] } | undefined)?.content;
  const isPublished = Boolean(publishedLayout && ((publishedLayout.sections?.length ?? 0) > 0 || (Array.isArray(pubPuckContent) && pubPuckContent.length > 0)));
  const effectiveHomeBlockCount = Math.max(sections.length, Array.isArray(homePuckObj?.content) ? homePuckObj.content.length : 0);
  const handleUndo = React.useCallback(() => { if (!canUndo) return; resetTransientPatch(); undo?.(); }, [canUndo, resetTransientPatch, undo]);
  const handleRedo = React.useCallback(() => { if (!canRedo) return; resetTransientPatch(); redo?.(); }, [canRedo, resetTransientPatch, redo]);
  const handleUnifiedSaveDraft = React.useCallback(async () => ((await flushPendingStoreConfig()) ? (onSaveDraft ? await onSaveDraft() : true) : false), [flushPendingStoreConfig, onSaveDraft]);
  const handleUnifiedPublish = React.useCallback(async (changeSummary?: string) => {
    if (!hasActiveSubscription && onOpenSubscriptionModal) {
      onOpenSubscriptionModal();
      return false;
    }
    return (await flushPendingStoreConfig()) ? await publishStudio(changeSummary) : false;
  }, [flushPendingStoreConfig, hasActiveSubscription, onOpenSubscriptionModal, publishStudio]);
  const handleApplyFullArchetype = async (newSections: CustomPageSection[], newTheme: CustomPageTheme) => {
    applyThemePatch(newTheme);
    if (onReplaceSections) onReplaceSections(newSections, newTheme);
    if (newSections.length > 0) handleSelectSection(newSections[0].id);
    await persistStoreConfig({ theme: newTheme }, { skipUndoPush: Boolean(onReplaceSections) });
  };
  const handleSelectNavMode = React.useCallback((mode: StudioNavMode) => { setNavMode(mode); setShowRightSidebar(true); setMobileColumn(mode === "sections" ? "tree" : "inspector"); }, []);
  const handleSelectMediaUrl = (url: string) => {
    applyMediaToSection(selectedSection, url, updateSection, () => { setNavMode("sections"); setShowRightSidebar(true); setMobileColumn("inspector"); });
  };
  const handleReplaceMediaInSections = async (oldUrl: string, newUrl: string): Promise<number> => {
    const { nextSections, updatedConfigPatch, replacedCount } = replaceMediaUrlInSections(sections, effectiveStoreConfig, oldUrl, newUrl);
    if (replacedCount === 0) return 0;
    if (onReplaceSections) onReplaceSections(nextSections);
    else nextSections.forEach((sec, idx) => { if (sec !== sections[idx]) updateSection(sec.id, { settings: sec.settings, styles: sec.styles }); });
    if (updatedConfigPatch) await handleSaveStoreConfig(updatedConfigPatch);
    return replacedCount;
  };

  const mediaContextValue = useMemo(() => ({
    mediaGallery, onUploadMedia, isUploading: isMediaUploading, uploadProgress: mediaUploadProgress, uploadError: mediaUploadError,
  }), [mediaGallery, onUploadMedia, isMediaUploading, mediaUploadProgress, mediaUploadError]);

  return (
    <StudioMediaProvider value={mediaContextValue}>
      <div
        data-studio-theme={studioTheme}
        data-testid="studio-workspace-root"
        onContextMenu={handleContextMenu}
        className="flex flex-col flex-1 h-full bg-[var(--studio-background)] text-[var(--studio-black)] overflow-hidden select-none min-w-0 min-h-0"
      >
        <div className="hidden md:block shrink-0">
          <StudioTopBar
            viewport={viewport} setViewport={setViewport} isFullWidthCanvas={isFullWidthCanvas} onSetFullWidthCanvas={setIsFullWidthCanvas} saveStatus={effectiveSaveStatus} lastSaveError={effectiveLastSaveError} shopName={effectiveStoreConfig?.shopName || "Ma Boutique"}
            shopSlug={effectiveStoreConfig?.shopSlug} sellerId={effectiveStoreConfig?.sellerId} isPublished={isPublished} isPublishing={isPublishing}
            hasActiveSubscription={hasActiveSubscription} onOpenSubscriptionModal={onOpenSubscriptionModal}
            versionNumber={publishedLayout?.versionNumber} draftRevision={draftLayout?.draftRevision} sectionCount={effectiveHomeBlockCount} productCount={products.length} sections={sections} puckData={(puckData ?? draftLayout?.puckData) as Record<string, unknown> | null | undefined}
            products={products} catalogStatus={catalogStatus} storeConfig={effectiveStoreConfig} onSelectNavMode={handleSelectNavMode}
            historyList={historyList} previewMode={isInteractiveMode ? "preview" : "edit"} onPreviewModeChange={(m) => setIsInteractiveMode(m === "preview")}
            onOpenAudit={() => window.dispatchEvent(new CustomEvent("studio:open-audit"))} onOpenCommandPalette={() => setIsCommandPaletteOpen(true)}
            onSaveDraft={handleUnifiedSaveDraft} onPublish={handleUnifiedPublish} onRollback={onRollback} onExitStudio={onExitStudio}
            onOpenSponsorships={onOpenSponsorships} canUndo={Boolean(canUndo)} canRedo={Boolean(canRedo)} onUndo={handleUndo} onRedo={handleRedo}
          />
        </div>
        <MobileStudioBar
          shopName={effectiveStoreConfig?.shopName || "Ma Boutique"} shopSlug={effectiveStoreConfig?.shopSlug} sellerId={effectiveStoreConfig?.sellerId} isPublished={isPublished} isPublishing={isPublishing}
          hasActiveSubscription={hasActiveSubscription} onOpenSubscriptionModal={onOpenSubscriptionModal}
          versionNumber={publishedLayout?.versionNumber} draftRevision={draftLayout?.draftRevision} saveStatus={effectiveSaveStatus} lastSaveError={effectiveLastSaveError}
          canUndo={Boolean(canUndo)} canRedo={Boolean(canRedo)} onUndo={handleUndo} onRedo={handleRedo} mobileColumn={mobileColumn}
          setMobileColumn={setMobileColumn} navMode={navMode} onSelectNavMode={handleSelectNavMode} sections={sections} puckData={(puckData ?? draftLayout?.puckData) as Record<string, unknown> | null | undefined} products={products}
          catalogStatus={catalogStatus} storeConfig={effectiveStoreConfig} historyList={historyList} onSaveDraft={handleUnifiedSaveDraft} onPublish={handleUnifiedPublish}
          onRollback={onRollback} onOpenAudit={() => window.dispatchEvent(new CustomEvent("studio:open-audit"))} onOpenSponsorships={onOpenSponsorships} onExitStudio={onExitStudio}
        />
        <StudioRecoveryAndConflictBar
          saveStatus={effectiveSaveStatus} lastSaveError={effectiveLastSaveError} localSectionCount={effectiveHomeBlockCount} serverRevision={props.conflictServerRev ?? draftLayout?.draftRevision}
          sections={sections} onUploadMedia={onUploadMedia} onReplaceSections={onReplaceSections}
          recoverableBackup={recoverableBackup} onRestoreBackup={onRestoreBackup} onDismissBackup={onDismissBackup}
          onReloadServerVersion={onReloadServerVersion} onForceOverwriteDraft={onForceOverwriteDraft}
          onRetrySave={() => { void handleUnifiedSaveDraft(); }}
        />
        <PuckEditorAdapter
          key={activeCustomPage ? `custom-page-${activeCustomPage.id}` : "home-page"}
          sections={activeCustomPage ? [] : sections} puckData={activeAdapterPuckData} theme={currentTheme} products={products}
          storeConfig={effectiveStoreConfig} viewport={viewport} isInteractiveMode={isInteractiveMode}
          selectedSectionId={activeSectionId} onSelectSection={handleSelectSection}
          sectionGapPx={typeof currentTheme.spacingYPx === "number" ? currentTheme.spacingYPx : undefined}
          onPuckDataChange={activeCustomPage ? handleCustomPagePuckChange : onPuckDataChange}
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
            onReplaceSections={onReplaceSections} onSaveDraft={handleUnifiedSaveDraft} lastSaveError={effectiveLastSaveError}
          />
        </PuckEditorAdapter>
        {isCommandPaletteOpen && (
          <Suspense fallback={null}><StudioCommandPalette
            isOpen={isCommandPaletteOpen} onClose={() => setIsCommandPaletteOpen(false)} onAddSection={addSection} onSetViewport={setViewport}
            onNavigatePage={(viewMode, slug) => window.dispatchEvent(new CustomEvent("studio:navigate-page", { detail: { viewMode, categorySlug: slug } }))}
            onToggleInteractiveMode={toggleInteractiveMode} isInteractiveMode={isInteractiveMode}
            onOpenAuditModal={() => window.dispatchEvent(new CustomEvent("studio:open-audit"))} onOpenQrModal={() => window.dispatchEvent(new CustomEvent("studio:open-qr"))}
            onPublish={() => { void handleUnifiedPublish(); }} onUndo={handleUndo} onRedo={handleRedo} canUndo={canUndo} canRedo={canRedo} onSelectNavMode={handleSelectNavMode}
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
