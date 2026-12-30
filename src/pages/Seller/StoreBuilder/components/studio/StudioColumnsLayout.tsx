import React, { useState } from "react";
import { SectionTreePanel } from "./SectionTreePanel";
import { StudioPreview } from "./StudioPreview";
import { PropertiesInspector } from "./PropertiesInspector";
import { StudioPluginRail, StudioRailPanel } from "./StudioPluginRail";
import { StudioResizeHandle } from "./StudioResizeHandle";
import { StudioNavMode } from "./studio.types";
import { MobileStudioColumn } from "./MobileStudioNavigation";
import { CatalogLoadStatus } from "../../hooks/studioCatalogLoader";
import {
  CustomPageSection, CustomPageSectionType, CustomPageTheme,
  SellerStoreConfig, MediaFolderCategory, MediaGalleryItem,
} from "../../../../../domains/seller/customPage.types";
import { Product } from "../../../../../domains/product/product.types";

const LEFT_DEFAULT_PX = 228;
const RIGHT_DEFAULT_PX = 296;
const LEFT_WIDTH_KEY = "olmart:studio:left-width";
const RIGHT_WIDTH_KEY = "olmart:studio:right-width";

function readStoredWidth(key: string, fallback: number, min: number, max: number): number {
  try {
    const raw = window.localStorage.getItem(key);
    const parsed = raw ? Number(raw) : NaN;
    if (Number.isFinite(parsed)) return Math.min(max, Math.max(min, Math.round(parsed)));
  } catch { /* ignore storage errors */ }
  return fallback;
}

function writeStoredWidth(key: string, value: number): void {
  try { window.localStorage.setItem(key, String(Math.round(value))); } catch { /* ignore */ }
}

interface StudioColumnsLayoutProps {
  mobileColumn: MobileStudioColumn;
  showLeftSidebar: boolean;
  showRightSidebar: boolean;
  sections: CustomPageSection[];
  puckData?: Record<string, unknown> | null;
  selectedSectionId: string | null;
  navMode: StudioNavMode;
  onSelectNavMode: (mode: StudioNavMode) => void;
  setSelectedSectionId: (id: string | null) => void;
  setNavMode: (mode: StudioNavMode) => void;
  setShowRightSidebar: React.Dispatch<React.SetStateAction<boolean>>;
  setMobileColumn: (column: MobileStudioColumn) => void;
  reorderSections: (from: number, to: number) => void;
  toggleVisibility: (id: string) => void;
  deleteSection: (id: string) => void;
  duplicateSection?: (id: string) => void;
  addSection: (type: CustomPageSectionType, settings: Record<string, unknown>, title?: string, insertAtIndex?: number) => void;
  addSectionsBatch?: (items: Array<{ type: CustomPageSectionType; defaultSettings: Record<string, unknown>; defaultTitle?: string }>, insertAtIndex?: number) => void;
  currentTheme: CustomPageTheme;
  products: Product[];
  catalogStatus?: CatalogLoadStatus;
  catalogError?: string | null;
  catalogTruncated?: boolean;
  onReloadCatalog?: () => void | Promise<void>;
  storeConfig?: SellerStoreConfig | null;
  viewport: "mobile" | "tablet" | "desktop";
  setViewport: (vp: "mobile" | "tablet" | "desktop") => void;
  isFullWidthCanvas?: boolean;
  onSetFullWidthCanvas?: (next: boolean) => void;
  setShowLeftSidebar: React.Dispatch<React.SetStateAction<boolean>>;
  selectedSection: CustomPageSection | null;
  mediaGallery: MediaGalleryItem[];
  handleSelectMediaUrl: (url: string) => void;
  onReplaceMediaUrl?: (oldUrl: string, newUrl: string) => Promise<number>;
  onUploadMedia?: (file: File, options?: { folder?: MediaFolderCategory; allowVideo?: boolean }) => Promise<MediaGalleryItem>;
  onDeleteMedia?: (id: string) => Promise<void>;
  isMediaUploading?: boolean;
  mediaUploadProgress?: number;
  mediaUploadError?: string | null;
  updateSection: (id: string, updatedData: Partial<CustomPageSection>) => void;
  handleSaveTheme: (theme: CustomPageTheme) => Promise<void>;
  setLiveThemeOverride: (theme: CustomPageTheme | null) => void;
  onLiveStorePatch?: (patch: Partial<SellerStoreConfig>) => void;
  saveStoreConfig: (config: Partial<SellerStoreConfig>) => Promise<void>;
  handleApplyFullArchetype: (sections: CustomPageSection[], theme: CustomPageTheme) => Promise<void>;
  onReplaceSections?: (sections: CustomPageSection[]) => void;
  onSaveDraft?: () => unknown | Promise<unknown>;
  lastSaveError?: string | null;
}

export const StudioColumnsLayout: React.FC<StudioColumnsLayoutProps> = ({
  mobileColumn, showLeftSidebar, showRightSidebar, sections, puckData, selectedSectionId,
  navMode, onSelectNavMode, setSelectedSectionId, setNavMode, setShowRightSidebar, setMobileColumn,
  reorderSections, toggleVisibility, deleteSection, duplicateSection, addSection, addSectionsBatch, currentTheme,
  products, catalogStatus, catalogError, catalogTruncated, onReloadCatalog, storeConfig,
  viewport, setViewport, isFullWidthCanvas, onSetFullWidthCanvas, setShowLeftSidebar,
  selectedSection, mediaGallery, handleSelectMediaUrl, onReplaceMediaUrl, onUploadMedia,
  onDeleteMedia, isMediaUploading, mediaUploadProgress, mediaUploadError, updateSection,
  handleSaveTheme, setLiveThemeOverride, onLiveStorePatch, saveStoreConfig,
  handleApplyFullArchetype, onReplaceSections, onSaveDraft, lastSaveError,
}) => {
  const [mobileSplitPreviewOpen, setMobileSplitPreviewOpen] = useState(true);
  const [leftTab, setLeftTab] = useState<"structure" | "blocks">("structure");
  const [leftWidth, setLeftWidth] = useState<number>(() => readStoredWidth(LEFT_WIDTH_KEY, LEFT_DEFAULT_PX, 200, 340));
  const [rightWidth, setRightWidth] = useState<number>(() => readStoredWidth(RIGHT_WIDTH_KEY, RIGHT_DEFAULT_PX, 268, 420));

  const handleLeftWidthChange = (next: number) => {
    setLeftWidth(next);
    writeStoredWidth(LEFT_WIDTH_KEY, next);
  };
  const handleRightWidthChange = (next: number) => {
    setRightWidth(next);
    writeStoredWidth(RIGHT_WIDTH_KEY, next);
  };

  const isMobileSplitActive = mobileColumn === "inspector" && mobileSplitPreviewOpen;
  const shouldRenderLeft = showLeftSidebar || mobileColumn === "tree";
  const shouldRenderRight = showRightSidebar || mobileColumn === "inspector";

  const activeRailPanel: StudioRailPanel =
    navMode === "theme" || navMode === "atelier"
      ? "theme"
      : navMode === "media" || navMode === "catalog"
      ? "media"
      : leftTab;

  const handleSelectRailPanel = (panel: StudioRailPanel) => {
    if (panel === "structure" || panel === "blocks") {
      setLeftTab(panel);
      setNavMode("sections");
      setShowLeftSidebar(true);
      setShowRightSidebar(true);
      setMobileColumn("tree");
      return;
    }
    if (panel === "theme") {
      onSelectNavMode("theme");
      setShowRightSidebar(true);
      return;
    }
    onSelectNavMode(navMode === "media" ? "catalog" : "media");
    setShowRightSidebar(true);
  };

  return (
    <div className="flex-1 h-full flex flex-col md:flex-row overflow-hidden min-w-0 min-h-0">
      <StudioPluginRail
        activePanel={activeRailPanel}
        isLeftOpen={showLeftSidebar}
        onSelectPanel={handleSelectRailPanel}
      />

      {shouldRenderLeft && (
        <div
          data-testid="studio-left-sidebar"
          style={{ "--studio-left-w": `${leftWidth}px` } as React.CSSProperties}
          className={`h-full min-w-0 min-h-0 overflow-hidden ${
            mobileColumn === "tree" ? "flex flex-col w-full flex-1 md:flex-none" : "hidden"
          } ${showLeftSidebar ? "md:block md:w-[var(--studio-left-w)] md:shrink-0" : "md:hidden"}`}
        >
          <SectionTreePanel
            sections={sections} selectedSectionId={selectedSectionId} products={products}
            activeSector={currentTheme.sector} storeConfig={storeConfig} navMode={navMode}
            leftTab={leftTab} onLeftTabChange={setLeftTab} onSelectNavMode={onSelectNavMode}
            onSelectSection={(id) => {
              setSelectedSectionId(id); setNavMode("sections"); setShowRightSidebar(true); setMobileColumn("inspector");
            }}
            onUpdateSection={updateSection} onReorder={reorderSections} onToggleVisibility={toggleVisibility}
            onDeleteSection={deleteSection} onDuplicateSection={duplicateSection} onAddSection={addSection} onAddSectionsBatch={addSectionsBatch}
            onSaveDraft={onSaveDraft} lastSaveError={lastSaveError}
          />
        </div>
      )}
      {showLeftSidebar && (
        <StudioResizeHandle side="left" width={leftWidth} minWidth={200} maxWidth={340} onResize={handleLeftWidthChange} testId="studio-resize-left" />
      )}

      <div
        data-testid="studio-canvas-column"
        data-mobile-split-active={isMobileSplitActive ? "true" : "false"}
        data-left-width={showLeftSidebar ? String(leftWidth) : "0"}
        data-right-width={showRightSidebar ? String(rightWidth) : "0"}
        className={`min-w-0 min-h-0 overflow-hidden transition-[height] duration-200 ${
          mobileColumn === "canvas"
            ? "flex flex-col w-full flex-1 h-full"
            : isMobileSplitActive
            ? "flex flex-col w-full h-[38vh] min-h-[210px] max-h-[310px] shrink-0 border-b-2 border-[var(--studio-border)] shadow-xs md:h-full md:max-h-none md:min-h-0 md:flex-1 md:border-b-0 md:shadow-none"
            : "hidden md:flex md:flex-col md:h-full md:flex-1"
        }`}
      >
        <StudioPreview
          sections={sections} puckData={puckData} theme={currentTheme} products={products}
          catalogStatus={catalogStatus} storeConfig={storeConfig} viewport={viewport}
          onViewportChange={(vp) => { onSetFullWidthCanvas?.(false); setViewport(vp); }}
          isFullWidthCanvas={isFullWidthCanvas} selectedSectionId={selectedSectionId}
          shopSlug={storeConfig?.shopSlug} shopName={storeConfig?.shopName} isMobileSplitCompact={isMobileSplitActive}
          onSelectSection={(id) => {
            setSelectedSectionId(id); setNavMode("sections"); setShowRightSidebar(true); setMobileColumn("inspector");
          }}
          showLeftSidebar={showLeftSidebar} onToggleLeftSidebar={() => setShowLeftSidebar((prev) => !prev)}
          showRightSidebar={showRightSidebar} onToggleRightSidebar={() => setShowRightSidebar((prev) => !prev)}
        />
      </div>
      {showRightSidebar && (
        <StudioResizeHandle side="right" width={rightWidth} minWidth={268} maxWidth={420} onResize={handleRightWidthChange} testId="studio-resize-right" />
      )}

      {shouldRenderRight && (
        <div
          data-testid="studio-right-inspector"
          style={{ "--studio-right-w": `${rightWidth}px` } as React.CSSProperties}
          className={`min-w-0 min-h-0 ${
            mobileColumn === "inspector" ? "flex flex-col w-full flex-1 md:h-full md:flex-none" : "hidden"
          } ${showRightSidebar ? "md:block md:h-full md:w-[var(--studio-right-w)] md:shrink-0" : "md:hidden"}`}
        >
          <PropertiesInspector
            navMode={navMode}
            onSelectNavMode={onSelectNavMode}
            onReturnToCanvas={() => setMobileColumn("canvas")}
            mobileSplitPreviewOpen={mobileSplitPreviewOpen}
            onToggleMobileSplitPreview={() => setMobileSplitPreviewOpen((prev) => !prev)}
            onSelectSection={(id) => { setSelectedSectionId(id); setNavMode("sections"); }}
            selectedSection={selectedSection}
            sections={sections}
            products={products}
            catalogStatus={catalogStatus}
            catalogError={catalogError}
            catalogTruncated={catalogTruncated}
            onReloadCatalog={onReloadCatalog}
            storeConfig={storeConfig}
            currentTheme={currentTheme}
            mediaGallery={mediaGallery}
            onSelectMediaUrl={handleSelectMediaUrl}
            onReplaceMediaUrl={onReplaceMediaUrl}
            onUploadMedia={onUploadMedia}
            onDeleteMedia={onDeleteMedia}
            isMediaUploading={isMediaUploading}
            mediaUploadProgress={mediaUploadProgress}
            mediaUploadError={mediaUploadError}
            onUpdateSection={updateSection}
            onAddSection={addSection}
            onSaveTheme={handleSaveTheme}
            onThemeChangeLive={(newTheme) => setLiveThemeOverride(newTheme)}
            onLiveStorePatch={onLiveStorePatch}
            onSaveConfig={saveStoreConfig}
            onApplyFullArchetype={handleApplyFullArchetype}
            onReplaceSections={onReplaceSections}
            onSaveDraft={onSaveDraft}
          />
        </div>
      )}
    </div>
  );
};
