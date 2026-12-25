import React, { Suspense, useState, useEffect, useMemo } from "react";
import {
  CategoryItem, CollectionPageDesignConfig, CustomPageSection, CustomPageTheme, SellerStoreConfig, StoreCustomPageItem,
} from "../../../../domains/seller/customPage.types";
import { Product } from "../../../../domains/product/product.types";
import { StoreSectionRenderer } from "../../../../components/Store/sections/StoreSectionRenderer";
import { StoreCollectionPageView } from "../../../../components/Store/StoreCollectionPageView";
import { StoreCustomHeaderBar } from "../../../../components/Store/StoreCustomHeaderBar";
import { ArtisticAtmosphereLayer } from "../../../../components/Store/ArtisticAtmosphereLayer";
import { useStoreFontLoader, buildStoreThemeCssVariables, resolveThemeDataAttributes } from "../../../../components/Store/useStoreFontLoader";
import { Sparkles } from "lucide-react";
import { PreviewControlToolbar, PreviewDevice, PreviewOrientation } from "./preview/PreviewControlToolbar";
import { CanvasGridOverlay } from "./preview/CanvasGridOverlay";
import { CanvasPageSwitcherBar } from "./preview/CanvasPageSwitcherBar";
import { CanvasSectionInsertBar } from "./preview/CanvasSectionInsertBar";
import { useStudioStore } from "../store/useStudioStore";
import { useCanvasPreviewEvents } from "../hooks/useCanvasPreviewEvents";
import { CatalogLoadStatus } from "../hooks/studioCatalogLoader";
import { DEFAULT_MODERN_THEME } from "../constants/studioThemeDefaults";
import { StudioPuckCanvasArea } from "../engine/StudioPuckCanvasArea";
import { lazyWithRetry } from "../../../../utils/lazyWithRetry";

const PreviewQrModal = lazyWithRetry(() => import("./preview/PreviewQrModal"), "PreviewQrModal");
const PreviewAuditModal = lazyWithRetry(() => import("./preview/PreviewAuditModal"), "PreviewAuditModal");
const InteractiveCartSimulator = lazyWithRetry(() => import("./preview/InteractiveCartSimulator"), "InteractiveCartSimulator");

interface LiveCanvasPreviewProps {
  sections: CustomPageSection[];
  puckData?: Record<string, unknown> | null;
  theme: CustomPageTheme;
  products: Product[];
  catalogStatus?: CatalogLoadStatus;
  storeConfig?: SellerStoreConfig | null;
  viewport?: "mobile" | "tablet" | "desktop";
  onViewportChange?: (vp: "mobile" | "tablet" | "desktop") => void;
  isFullWidthCanvas?: boolean;
  selectedSectionId: string | null;
  shopSlug?: string;
  shopName?: string;
  isMobileSplitCompact?: boolean;
  onSelectSection: (id: string) => void;
  showLeftSidebar?: boolean;
  onToggleLeftSidebar?: () => void;
  showRightSidebar?: boolean;
  onToggleRightSidebar?: () => void;
}

function getContainerWidthClass(device: PreviewDevice, orientation: PreviewOrientation, isFullWidth: boolean): string {
  if (isFullWidth && device === "desktop") {
    return "w-full max-w-none rounded-lg border border-[#D8DCE2] studio-storefront-frame";
  }
  if (device === "mobile") {
    return orientation === "portrait"
      ? "w-full sm:w-[360px] max-w-full min-h-[320px] sm:min-h-[700px] rounded-xl sm:rounded-[30px] border border-slate-300 sm:border-[5px] sm:border-slate-900/90 studio-storefront-frame"
      : "w-full sm:w-[720px] max-w-full min-h-[320px] sm:min-h-[360px] rounded-xl sm:rounded-[26px] border border-slate-300 sm:border-[5px] sm:border-slate-900/90 studio-storefront-frame";
  }
  if (device === "tablet") {
    return orientation === "portrait"
      ? "w-full sm:w-[768px] max-w-full min-h-[420px] sm:min-h-[820px] rounded-xl sm:rounded-[22px] border border-slate-300 sm:border-[4px] sm:border-slate-800/85 studio-storefront-frame"
      : "w-full sm:w-[960px] max-w-full min-h-[420px] sm:min-h-[600px] rounded-xl sm:rounded-[22px] border border-slate-300 sm:border-[4px] sm:border-slate-800/85 studio-storefront-frame";
  }
  return "w-full max-w-[1280px] rounded-xl border border-[#D8DCE2] studio-storefront-frame";
}

export const LiveCanvasPreview: React.FC<LiveCanvasPreviewProps> = ({
  sections = [], puckData, theme, products = [], catalogStatus, storeConfig, viewport: propViewport, onViewportChange, isFullWidthCanvas = false,
  selectedSectionId: propSelectedSectionId, shopSlug, shopName, isMobileSplitCompact = false, onSelectSection,
  showLeftSidebar = true, onToggleLeftSidebar, showRightSidebar = true, onToggleRightSidebar,
}) => {
  const storeViewport = useStudioStore((s) => s.viewport);
  const storeSetViewport = useStudioStore((s) => s.setViewport);
  const zoom = useStudioStore((s) => s.zoom);
  const setZoom = useStudioStore((s) => s.setZoom);
  const storeSelectedSectionId = useStudioStore((s) => s.selectedSectionId);
  const selectSectionInStore = useStudioStore((s) => s.selectSection);
  const setActiveCustomPageId = useStudioStore((s) => s.setActiveCustomPageId);
  const isInteractiveMode = useStudioStore((s) => s.isInteractiveMode);
  const setIsInteractiveMode = useStudioStore((s) => s.setIsInteractiveMode);
  const device: PreviewDevice = propViewport ?? storeViewport;
  const selectedSectionId = storeSelectedSectionId ?? propSelectedSectionId;

  const [orientation, setOrientation] = useState<PreviewOrientation>("portrait");
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [showGrid, setShowGrid] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isQrModalOpen, setIsQrModalOpen] = useState(false);
  const [isAuditModalOpen, setIsAuditModalOpen] = useState(false);
  const [simulatedCart, setSimulatedCart] = useState<Product[]>([]);
  const [canvasViewMode, setCanvasViewMode] = useState<"home" | "category" | "collection" | "custom-page">("home");
  const [activeCategorySlug, setActiveCategorySlug] = useState<string | null>(null);
  const [activeCategoryOverride, setActiveCategoryOverride] = useState<CategoryItem | null>(null);
  const [activeCustomPage, setActiveCustomPage] = useState<StoreCustomPageItem | null>(null);
  const [liveCollectionConfig, setLiveCollectionConfig] = useState<CollectionPageDesignConfig | undefined>(storeConfig?.collectionPageConfig);

  useStoreFontLoader(theme, "studio-canvas");

  useEffect(() => { setActiveCustomPageId(canvasViewMode === "custom-page" && activeCustomPage ? activeCustomPage.id : null); }, [canvasViewMode, activeCustomPage, setActiveCustomPageId]);
  useEffect(() => {
    if (!isFullscreen) return;
    const onKeyDown = (e: KeyboardEvent) => { if (e.key === "Escape") setIsFullscreen(false); };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isFullscreen]);
  useEffect(() => {
    if (!selectedSectionId || typeof document === "undefined") return;
    document.getElementById(`studio-section-${selectedSectionId}`)?.scrollIntoView?.({ behavior: "smooth", block: "center" });
  }, [selectedSectionId, isMobileSplitCompact]);
  useEffect(() => { if (storeConfig?.collectionPageConfig) setLiveCollectionConfig(storeConfig.collectionPageConfig); }, [storeConfig?.collectionPageConfig]);
  const allCategories = useMemo<CategoryItem[]>(() => {
    const raw = (sections.find((s) => s.type === "featured_categories")?.settings as { categories?: CategoryItem[] } | undefined)?.categories;
    return Array.isArray(raw) ? raw : [];
  }, [sections]);
  const activeCategory = useMemo<CategoryItem | null>(
    () => activeCategoryOverride || (activeCategorySlug ? allCategories.find((c) => c.slug === activeCategorySlug || c.id === activeCategorySlug) || null : null),
    [allCategories, activeCategorySlug, activeCategoryOverride]
  );
  useEffect(() => { if (propViewport && propViewport !== storeViewport) storeSetViewport(propViewport); }, [propViewport, storeViewport, storeSetViewport]);
  useEffect(() => {
    const handleSimulateCart = (e: Event) => {
      const item = (e as CustomEvent<{ product?: Product }>).detail?.product || products[0];
      if (item) setSimulatedCart((prev) => [...prev, item]);
    };
    window.addEventListener("studio:simulate-cart-add", handleSimulateCart);
    return () => window.removeEventListener("studio:simulate-cart-add", handleSimulateCart);
  }, [products]);
  useCanvasPreviewEvents({
    setCanvasViewMode, setActiveCategorySlug, setActiveCategoryOverride, setActiveCustomPage,
    setLiveCollectionConfig, setIsAuditModalOpen, setIsQrModalOpen, setIsInteractiveMode,
  });

  const canvasStyle = useMemo(() => ({ isolation: "isolate" as const, ...buildStoreThemeCssVariables(theme, isDarkMode) }), [theme, isDarkMode]);
  const themeDataAttrs = useMemo(() => resolveThemeDataAttributes(theme, isDarkMode), [theme, isDarkMode]);
  const handleSelectSectionOnCanvas = React.useCallback((id: string) => { selectSectionInStore(id); onSelectSection(id); }, [selectSectionInStore, onSelectSection]);
  const sectionGapPx = typeof theme.spacingYPx === "number" ? theme.spacingYPx : DEFAULT_MODERN_THEME.spacingYPx;
  const isCollectionView = canvasViewMode === "category" || canvasViewMode === "collection";
  const displayedSections = canvasViewMode === "custom-page" && activeCustomPage?.sectionIds?.length ? sections.filter((s) => activeCustomPage.sectionIds?.includes(s.id)) : sections;
  const hasPuckBlocks = Boolean(puckData && Array.isArray((puckData as { content?: unknown[] }).content) && (puckData as { content: unknown[] }).content.length > 0);
  const showPuckEditorCanvas = (canvasViewMode === "home" && (displayedSections.length > 0 || hasPuckBlocks)) || (canvasViewMode === "custom-page" && Boolean(activeCustomPage));

  return (
    <div className={`flex flex-col min-h-0 min-w-0 flex-1 overflow-hidden ${isFullscreen ? "fixed inset-0 z-50 bg-[var(--studio-background)]" : "relative h-full"}`}>
      <div className={isMobileSplitCompact ? "hidden md:block shrink-0" : "shrink-0"}>
        <PreviewControlToolbar
          device={device} setDevice={(next) => { storeSetViewport(next); onViewportChange?.(next); }}
          orientation={orientation} toggleOrientation={() => setOrientation((p) => (p === "portrait" ? "landscape" : "portrait"))}
          zoom={zoom} setZoom={(val) => setZoom(typeof val === "function" ? val(zoom) : val)}
          isInteractiveMode={isInteractiveMode} setIsInteractiveMode={setIsInteractiveMode}
          isDarkMode={isDarkMode} setIsDarkMode={setIsDarkMode} showGrid={showGrid} setShowGrid={setShowGrid}
          isFullscreen={isFullscreen} toggleFullscreen={() => setIsFullscreen(!isFullscreen)}
          onOpenQrModal={() => setIsQrModalOpen(true)} onOpenAuditModal={() => setIsAuditModalOpen(true)}
          showLeftSidebar={showLeftSidebar} onToggleLeftSidebar={onToggleLeftSidebar}
          showRightSidebar={showRightSidebar} onToggleRightSidebar={onToggleRightSidebar}
          pageSwitcherSlot={
            <CanvasPageSwitcherBar
              canvasViewMode={canvasViewMode} activeCategorySlug={activeCategorySlug} allCategories={allCategories}
              customPages={storeConfig?.customPages} activeCustomPage={activeCustomPage}
              onSelectHome={() => { setCanvasViewMode("home"); setActiveCategorySlug(null); setActiveCustomPage(null); }}
              onSelectCollection={() => { setCanvasViewMode("collection"); setActiveCategorySlug(null); setActiveCustomPage(null); }}
              onSelectCategorySlug={(slug) => { if (!slug) { setCanvasViewMode("home"); setActiveCategorySlug(null); } else { setCanvasViewMode("category"); setActiveCategorySlug(slug); } }}
              onSelectCustomPage={(cp) => { setCanvasViewMode("custom-page"); setActiveCustomPage(cp); setActiveCategorySlug(null); }}
            />
          }
        />
      </div>

      <div
        data-testid="studio-canvas-scroll-container"
        className={`min-h-0 min-w-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-y-contain touch-pan-y studio-canvas-backdrop relative flex flex-col items-center ${isMobileSplitCompact ? "py-1.5 px-2 sm:px-6" : "pt-4 pb-10 px-3 sm:px-6"}`}
      >
        <CanvasGridOverlay showGrid={showGrid} />
        <div
          className={`shrink-0 transition-transform duration-200 origin-top flex justify-center w-full ${zoom !== 1 ? "will-change-transform" : ""}`}
          style={zoom !== 1 ? { transform: `scale(${zoom})` } : undefined}
        >
          <div
            className={`olmart-store-canvas-scope @container/store @container transition-[width,border-radius] duration-200 relative overflow-hidden bg-white ${getContainerWidthClass(device, orientation, isFullWidthCanvas)}`}
            {...themeDataAttrs}
            data-canvas-width-mode={isFullWidthCanvas && device === "desktop" ? "full" : device}
            data-studio-preview-viewport={device} data-studio-interactive={isInteractiveMode ? "true" : undefined} style={canvasStyle}
          >
            <ArtisticAtmosphereLayer theme={theme} isDarkMode={isDarkMode} />
            <div className="relative z-10">
              <StoreCustomHeaderBar
                storeConfig={storeConfig} theme={theme} shopName={shopName} isEditable={!isInteractiveMode}
                onSelectHeader={() => window.dispatchEvent(new CustomEvent("studio:select-nav-mode", { detail: { mode: "header" } }))}
                onNavigateView={(mode) => { setCanvasViewMode(mode); setActiveCategorySlug(null); setActiveCustomPage(null); }}
              />

              {isCollectionView ? (
                <StoreCollectionPageView
                  activeCategory={activeCategory} allCategories={allCategories} products={products} theme={theme}
                  config={liveCollectionConfig || storeConfig?.collectionPageConfig}
                  pageBannerUrl={storeConfig?.bannerUrl}
                  isStudioPreview={!isInteractiveMode} previewViewport={device}
                  onSelectCategory={(cat) => { if (cat) { setCanvasViewMode("category"); setActiveCategorySlug(cat.slug); } else { setCanvasViewMode("collection"); setActiveCategorySlug(null); } }}
                  onBackToHome={() => { setCanvasViewMode("home"); setActiveCategorySlug(null); }}
                />
              ) : !showPuckEditorCanvas && displayedSections.length === 0 ? (
                <div className="p-14 text-center text-[var(--studio-muted)] space-y-3" data-testid="canvas-empty-state">
                  <Sparkles className="w-8 h-8 text-slate-400 mx-auto" />
                  <p className="font-bold text-sm text-[var(--studio-black)]">Votre page ne contient aucune section</p>
                  <p className="text-xs text-slate-500 max-w-sm mx-auto">Ajoutez votre première section pour construire l&apos;aperçu de votre vitrine en direct.</p>
                  {!isInteractiveMode && (
                    <button
                      type="button" data-testid="canvas-empty-add-section-btn"
                      onClick={() => window.dispatchEvent(new CustomEvent("studio:open-add-section-modal"))}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition-colors cursor-pointer"
                    >+ Ajouter une première section</button>
                  )}
                </div>
              ) : (
                <div
                  className="flex flex-col"
                  style={
                    showPuckEditorCanvas
                      ? { paddingBottom: `${Math.round(sectionGapPx * 0.75)}px` }
                      : { gap: `${sectionGapPx}px`, paddingBottom: `${Math.round(sectionGapPx * 0.75)}px` }
                  }
                >
                  {canvasViewMode === "custom-page" && activeCustomPage && (
                    <div className="mx-3 mt-3 px-4 py-3 rounded-xl border border-slate-200 bg-white/95 flex items-center justify-between gap-2" data-testid="canvas-custom-page-banner">
                      <div className="min-w-0">
                        <span className="text-[11px] font-medium text-[#005BD3]">Studio 3.1 · /store/{shopSlug || "boutique"}/p/{activeCustomPage.slug}</span>
                        <h2 className="text-base font-bold text-slate-900 truncate">{activeCustomPage.title}</h2>
                      </div>
                      <button type="button" onClick={() => { setCanvasViewMode("home"); setActiveCustomPage(null); }} className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700 cursor-pointer whitespace-nowrap shrink-0">Retour Accueil</button>
                    </div>
                  )}
                  <StudioPuckCanvasArea
                    isInteractiveMode={isInteractiveMode} sections={displayedSections}
                    puckData={showPuckEditorCanvas ? puckData : null}
                    theme={theme} products={products} storeConfig={storeConfig}
                    previewViewport={device} sectionGapPx={sectionGapPx}
                    fallbackCanvas={displayedSections.map((section, idx) => (
                      <React.Fragment key={section.id}>
                        <StoreSectionRenderer
                          section={section} theme={theme} products={products}
                          isEditable={!isInteractiveMode} isSelected={!isInteractiveMode && section.id === selectedSectionId}
                          sectionIndex={idx} totalSections={displayedSections.length} previewViewport={device}
                          onSelectSection={isInteractiveMode ? undefined : handleSelectSectionOnCanvas}
                        />
                        {!isInteractiveMode && (
                          <div className="px-3">
                            <CanvasSectionInsertBar afterIndex={idx} insertAtIndex={idx + 1} sectionTitle={section.title} />
                          </div>
                        )}
                      </React.Fragment>
                    ))}
                  />
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {isInteractiveMode && <Suspense fallback={null}><InteractiveCartSimulator isInteractiveMode={isInteractiveMode} cartItems={simulatedCart} onClearCart={() => setSimulatedCart([])} /></Suspense>}
      {isQrModalOpen && <Suspense fallback={null}><PreviewQrModal isOpen={isQrModalOpen} onClose={() => setIsQrModalOpen(false)} shopSlug={shopSlug} shopName={shopName} /></Suspense>}
      {isAuditModalOpen && <Suspense fallback={null}><PreviewAuditModal isOpen={isAuditModalOpen} onClose={() => setIsAuditModalOpen(false)} sections={sections} theme={theme} products={products} catalogStatus={catalogStatus} storeConfig={storeConfig} shopName={shopName} shopSlug={shopSlug} /></Suspense>}
    </div>
  );
};
