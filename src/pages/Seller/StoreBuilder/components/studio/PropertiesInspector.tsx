import React, { Suspense } from "react";
import { Eye, EyeOff, Maximize2 } from "lucide-react";
import { StudioPuckInspectorBridge } from "../../engine/StudioPuckInspectorBridge";
import { StudioNavMode } from "./studio.types";
import { CatalogLoadStatus } from "../../hooks/studioCatalogLoader";
import {
  CustomPageSection, CustomPageSectionType, CustomPageTheme,
  MediaFolderCategory, MediaGalleryItem, SellerStoreConfig,
} from "../../../../../domains/seller/customPage.types";
import { Product } from "../../../../../domains/product/product.types";
import { lazyWithRetry } from "../../../../../utils/lazyWithRetry";
import { SectionErrorBoundary } from "../../../../../components/ErrorBoundary";

const StoreIdentityEditor = lazyWithRetry(
  () => import("../identity/StoreIdentityEditor").then((m) => ({ default: m.StoreIdentityEditor })),
  "StoreIdentityEditor"
);
const ThemeInspectorPanel = lazyWithRetry(() => import("../context/ThemeInspectorPanel"), "ThemeInspectorPanel");
const MediaInspectorPanel = lazyWithRetry(() => import("../context/MediaInspectorPanel"), "MediaInspectorPanel");
const StoreSettingsInspectorPanel = lazyWithRetry(() => import("../context/StoreSettingsInspectorPanel"), "StoreSettingsInspectorPanel");
const PagesInspectorPanel = lazyWithRetry(() => import("../context/PagesInspectorPanel"), "PagesInspectorPanel");
const CatalogInspectorPanel = lazyWithRetry(() => import("../context/CatalogInspectorPanel"), "CatalogInspectorPanel");
const OrdersInspectorPanel = lazyWithRetry(() => import("../context/OrdersInspectorPanel"), "OrdersInspectorPanel");
const SetupGuideInspectorPanel = lazyWithRetry(() => import("../context/SetupGuideInspectorPanel"), "SetupGuideInspectorPanel");
const HeaderNavigationInspectorPanel = lazyWithRetry(() => import("../context/HeaderNavigationInspectorPanel"), "HeaderNavigationInspectorPanel");

interface PropertiesInspectorProps {
  navMode: StudioNavMode;
  onSelectNavMode?: (mode: StudioNavMode) => void;
  onReturnToCanvas?: () => void;
  mobileSplitPreviewOpen?: boolean;
  onToggleMobileSplitPreview?: () => void;
  onSelectSection?: (id: string) => void;
  selectedSection: CustomPageSection | null;
  sections?: CustomPageSection[];
  products?: Product[];
  catalogStatus?: CatalogLoadStatus;
  catalogError?: string | null;
  catalogTruncated?: boolean;
  onReloadCatalog?: () => void | Promise<void>;
  storeConfig?: SellerStoreConfig | null;
  currentTheme?: CustomPageTheme;
  mediaGallery?: MediaGalleryItem[];
  onSelectMediaUrl?: (url: string) => void;
  onReplaceMediaUrl?: (oldUrl: string, newUrl: string) => Promise<number>;
  onUploadMedia?: (file: File, options?: { folder?: MediaFolderCategory; allowVideo?: boolean }) => Promise<MediaGalleryItem>;
  onDeleteMedia?: (id: string) => Promise<void>;
  isMediaUploading?: boolean;
  mediaUploadProgress?: number;
  mediaUploadError?: string | null;
  onUpdateSection: (id: string, updatedData: Partial<CustomPageSection>) => void;
  onAddSection?: (type: CustomPageSectionType, defaultSettings: Record<string, unknown>, defaultTitle?: string) => void;
  onSaveTheme: (theme: CustomPageTheme) => Promise<void>;
  onThemeChangeLive: (theme: CustomPageTheme) => void;
  onLiveStorePatch?: (patch: Partial<SellerStoreConfig>) => void;
  onSaveConfig: (updatedConfig: Partial<SellerStoreConfig>) => Promise<void>;
  onApplyFullArchetype?: (sections: CustomPageSection[], theme: CustomPageTheme) => Promise<void> | void;
  onReplaceSections?: (sections: CustomPageSection[]) => void;
  onSaveDraft?: () => unknown | Promise<unknown>;
}

export const PropertiesInspector: React.FC<PropertiesInspectorProps> = ({
  navMode, onSelectNavMode, onReturnToCanvas, mobileSplitPreviewOpen = true, onToggleMobileSplitPreview,
  onSelectSection, selectedSection, sections = [], products = [], catalogStatus, catalogError, catalogTruncated,
  onReloadCatalog, storeConfig, currentTheme, mediaGallery = [], onSelectMediaUrl, onReplaceMediaUrl,
  onUploadMedia, onDeleteMedia, isMediaUploading, mediaUploadProgress, mediaUploadError, onUpdateSection,
  onAddSection, onSaveTheme, onThemeChangeLive, onLiveStorePatch, onSaveConfig, onApplyFullArchetype,
  onReplaceSections, onSaveDraft,
}) => {
  return (
    <aside className="w-full bg-[var(--studio-white)] text-[var(--studio-black)] border-s border-[var(--studio-border)] flex flex-col h-full flex-1 shrink-0 overflow-y-auto min-w-0 min-h-0">
      {onReturnToCanvas && (
        <div className="md:hidden px-3 py-1.5 border-b border-[var(--studio-border)] bg-[var(--studio-surface-subtle)] flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-1.5 min-w-0">
            <span className="text-[11px] font-semibold text-[var(--studio-text)] truncate">
              {mobileSplitPreviewOpen ? "Aperçu direct en haut" : "Édition plein écran"}
            </span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {onToggleMobileSplitPreview && (
              <button
                type="button" data-testid="mobile-toggle-split-preview-btn" onClick={onToggleMobileSplitPreview}
                className={`inline-flex items-center gap-1 min-h-[32px] px-2.5 rounded-md border text-[11px] font-semibold transition-colors cursor-pointer ${
                  mobileSplitPreviewOpen
                    ? "bg-[var(--studio-primary)] border-[var(--studio-primary)] text-[var(--studio-white)]"
                    : "bg-[var(--studio-surface-elevated)] border-[var(--studio-border)] text-[var(--studio-text)] hover:bg-[var(--studio-surface-hover)]"
                }`}
              >
                {mobileSplitPreviewOpen ? (<><EyeOff className="w-3.5 h-3.5" /><span>Masquer</span></>) : (<><Eye className="w-3.5 h-3.5" /><span>Afficher</span></>)}
              </button>
            )}
            <button
              type="button" data-testid="mobile-return-to-canvas-btn" onClick={onReturnToCanvas} aria-label="Retour à l'aperçu"
              className="inline-flex items-center gap-1 min-h-[32px] px-2.5 rounded-md bg-[var(--studio-surface-elevated)] border border-[var(--studio-border)] hover:bg-[var(--studio-surface-hover)] text-[11px] font-semibold text-[var(--studio-black)] cursor-pointer"
            >
              <Maximize2 className="w-3.5 h-3.5 text-[var(--studio-muted)]" />
              <span>Plein aperçu</span>
            </button>
          </div>
        </div>
      )}
      {navMode === "sections" ? (
        <StudioPuckInspectorBridge
          selectedSection={selectedSection} sections={sections} products={products} storeConfig={storeConfig}
          currentTheme={currentTheme} onUpdateSection={onUpdateSection} onSelectSection={onSelectSection} onSaveStep={onSaveDraft}
        />
      ) : navMode === "identity" ? (
        <SectionErrorBoundary>
          <Suspense fallback={<div className="p-6 text-center text-xs text-[var(--studio-muted)]">Chargement de l&apos;identité…</div>}>
            <StoreIdentityEditor storeConfig={storeConfig} onLiveChange={onLiveStorePatch} onThemeChangeLive={onThemeChangeLive} onSave={onSaveConfig} />
          </Suspense>
        </SectionErrorBoundary>
      ) : (
        <SectionErrorBoundary>
          <Suspense fallback={<div className="p-6 text-center text-xs text-[var(--studio-muted)]">Chargement du panneau…</div>}>
            {navMode === "launchpad" ? (
              <SetupGuideInspectorPanel storeConfig={storeConfig} sections={sections} products={products} onSelectNavMode={onSelectNavMode || (() => { /* no-op */ })} />
            ) : navMode === "header" ? (
              <HeaderNavigationInspectorPanel storeConfig={storeConfig} onLiveChange={onLiveStorePatch} onSaveConfig={onSaveConfig} />
            ) : navMode === "pages" ? (
              <PagesInspectorPanel storeConfig={storeConfig} sections={sections} onSaveConfig={onSaveConfig} />
            ) : navMode === "theme" || navMode === "atelier" ? (
              <ThemeInspectorPanel
                storeConfig={storeConfig} currentTheme={currentTheme} initialTab={navMode === "atelier" ? "atelier" : "architectures"}
                sections={sections} mediaGallery={mediaGallery} onUploadMedia={onUploadMedia} onUpdateSection={onUpdateSection}
                onReplaceSections={onReplaceSections} onSaveTheme={onSaveTheme} onThemeChangeLive={onThemeChangeLive} onApplyFullArchetype={onApplyFullArchetype}
              />
            ) : navMode === "media" ? (
              <MediaInspectorPanel
                mediaGallery={mediaGallery} sections={sections} products={products} storeConfig={storeConfig} onSelectMediaUrl={onSelectMediaUrl}
                onReplaceMediaUrl={onReplaceMediaUrl} onUploadMedia={onUploadMedia} onDeleteMedia={onDeleteMedia}
                isUploading={isMediaUploading} uploadProgress={mediaUploadProgress} uploadError={mediaUploadError} onSaveConfig={onSaveConfig}
              />
            ) : navMode === "catalog" ? (
              <CatalogInspectorPanel
                products={products} catalogStatus={catalogStatus} catalogError={catalogError} catalogTruncated={catalogTruncated}
                onReloadCatalog={onReloadCatalog} sections={sections} storeConfig={storeConfig} activeSector={currentTheme?.sector}
                onUpdateSection={onUpdateSection} onAddSection={onAddSection || (() => { /* no-op */ })} onSaveConfig={onSaveConfig}
              />
            ) : navMode === "orders" ? (
              <OrdersInspectorPanel />
            ) : (
              <StoreSettingsInspectorPanel storeConfig={storeConfig ?? null} onLiveChange={onLiveStorePatch} onSaveConfig={onSaveConfig} />
            )}
          </Suspense>
        </SectionErrorBoundary>
      )}
    </aside>
  );
};
