import React, { Suspense, useState, useEffect, useMemo, useRef } from "react";
import { CategoryItem, CollectionPageDesignConfig, CustomPageSection, CustomPageTheme, SellerStoreConfig, StoreCustomPageItem } from "../../../../domains/seller/customPage.types";
import { Product } from "../../../../domains/product/product.types";
import { StoreSectionRenderer } from "../../../../components/Store/sections/StoreSectionRenderer";
import { StoreCollectionPageView } from "../../../../components/Store/StoreCollectionPageView";
import { StoreCustomHeaderBar } from "../../../../components/Store/StoreCustomHeaderBar";
import { ArtisticAtmosphereLayer } from "../../../../components/Store/ArtisticAtmosphereLayer";
import { useStoreFontLoader, buildStoreThemeCssVariables, resolveThemeDataAttributes } from "../../../../components/Store/useStoreFontLoader";
import { PreviewControlToolbar, PreviewDevice, PreviewOrientation } from "./preview/PreviewControlToolbar";
import { CanvasGridOverlay } from "./preview/CanvasGridOverlay";
import { CanvasPageSwitcherBar } from "./preview/CanvasPageSwitcherBar";
import { CanvasSectionInsertBar } from "./preview/CanvasSectionInsertBar";
import { CanvasCustomPageBanner, CanvasEmptyState } from "./preview/CanvasStatusBanners";
import { StudioCanvasStage } from "./preview/StudioCanvasStage";
import { SideBySideMobileMirror } from "./preview/SideBySideMobileMirror";
import { getPreviewContainerWidthClass } from "./preview/previewContainerClass";
import { resolveHeaderPreviewFlags } from "./preview/previewHeaderFlags";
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
  sections: CustomPageSection[]; puckData?: Record<string, unknown> | null; theme: CustomPageTheme; products: Product[];
  catalogStatus?: CatalogLoadStatus; storeConfig?: SellerStoreConfig | null;
  viewport?: "mobile" | "tablet" | "desktop"; onViewportChange?: (vp: "mobile" | "tablet" | "desktop") => void;
  isFullWidthCanvas?: boolean; selectedSectionId: string | null; shopSlug?: string; shopName?: string;
  isMobileSplitCompact?: boolean; onSelectSection: (id: string) => void;
  showLeftSidebar?: boolean; onToggleLeftSidebar?: () => void; showRightSidebar?: boolean; onToggleRightSidebar?: () => void;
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
  const canvasWidthPx = useStudioStore((s) => s.canvasWidthPx);
  const setCanvasWidthPx = useStudioStore((s) => s.setCanvasWidthPx);
  const canvasPanEnabled = useStudioStore((s) => s.canvasPanEnabled);
  const setCanvasPanEnabled = useStudioStore((s) => s.setCanvasPanEnabled);
  const isSideBySideMobile = useStudioStore((s) => s.isSideBySideMobile);
  const toggleSideBySideMobile = useStudioStore((s) => s.toggleSideBySideMobile);
  const storeSelectedSectionId = useStudioStore((s) => s.selectedSectionId);
  const selectSectionInStore = useStudioStore((s) => s.selectSection);
  const setActiveCustomPageId = useStudioStore((s) => s.setActiveCustomPageId);
  const isInteractiveMode = useStudioStore((s) => s.isInteractiveMode);
  const setIsInteractiveMode = useStudioStore((s) => s.setIsInteractiveMode);
  const previewDir = useStudioStore((s) => s.previewDir);
  const togglePreviewDir = useStudioStore((s) => s.togglePreviewDir);
  const isDarkMode = useStudioStore((s) => s.previewIsDarkMode);
  const setIsDarkMode = useStudioStore((s) => s.setPreviewIsDarkMode);
  const requestOpenInspector = useStudioStore((s) => s.requestOpenInspector);

  const frameRef = useRef<HTMLDivElement | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const device: PreviewDevice = propViewport ?? storeViewport;
  const effectiveViewport: PreviewDevice = canvasWidthPx !== null ? (canvasWidthPx < 768 ? "mobile" : canvasWidthPx < 1024 ? "tablet" : "desktop") : device;
  const selectedSectionId = storeSelectedSectionId ?? propSelectedSectionId;

  const [orientation, setOrientation] = useState<PreviewOrientation>("portrait");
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

  useStoreFontLoader(theme, "studio-canvas", previewDir);
  useEffect(() => { setActiveCustomPageId(canvasViewMode === "custom-page" && activeCustomPage ? activeCustomPage.id : null); }, [canvasViewMode, activeCustomPage, setActiveCustomPageId]);
  useEffect(() => {
    if (!isFullscreen) return;
    const onKeyDown = (e: KeyboardEvent) => { if (e.key === "Escape") setIsFullscreen(false); };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isFullscreen]);
  useEffect(() => {
    if (!selectedSectionId || typeof document === "undefined") return;
    const target = document.getElementById(`studio-section-${selectedSectionId}`);
    const container = scrollContainerRef.current;
    if (!target) return;
    if (container) { const t = target.getBoundingClientRect(); const c = container.getBoundingClientRect(); if (t.top >= c.top && t.bottom <= c.bottom) return; }
    target.scrollIntoView?.({ behavior: "auto", block: "nearest" });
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

  const canvasStyle = useMemo<React.CSSProperties>(
    () => ({
      isolation: "isolate",
      ...buildStoreThemeCssVariables(theme, isDarkMode, previewDir),
      ...(canvasWidthPx !== null ? { width: `${canvasWidthPx}px`, maxWidth: "none" } : {}),
    }),
    [theme, isDarkMode, previewDir, canvasWidthPx]
  );
  const mirrorStyle = useMemo<React.CSSProperties>(
    () => ({ isolation: "isolate", ...buildStoreThemeCssVariables(theme, isDarkMode, previewDir) }),
    [theme, isDarkMode, previewDir]
  );
  const themeDataAttrs = useMemo(() => resolveThemeDataAttributes(theme, isDarkMode), [theme, isDarkMode]);
  const handleSelectSectionOnCanvas = React.useCallback((id: string) => { selectSectionInStore(id); onSelectSection(id); }, [selectSectionInStore, onSelectSection]);
  const sectionGapPx = typeof theme.spacingYPx === "number" ? theme.spacingYPx : DEFAULT_MODERN_THEME.spacingYPx;
  const isCollectionView = canvasViewMode === "category" || canvasViewMode === "collection";
  const displayedSections = canvasViewMode === "custom-page" && activeCustomPage?.sectionIds?.length ? sections.filter((s) => activeCustomPage.sectionIds?.includes(s.id)) : sections;
  const headerFlags = useMemo(() => resolveHeaderPreviewFlags(displayedSections, canvasViewMode), [displayedSections, canvasViewMode]);
  const hasPuckBlocks = Boolean(puckData && Array.isArray((puckData as { content?: unknown[] }).content) && (puckData as { content: unknown[] }).content.length > 0);
  const showHomePuckCanvas = canvasViewMode === "home" && (displayedSections.length > 0 || hasPuckBlocks);
  const scopedPuckData = showHomePuckCanvas ? puckData : null;

  return (
    <div className={`flex flex-col min-h-0 min-w-0 flex-1 overflow-hidden ${isFullscreen ? "fixed inset-0 z-50 bg-[var(--studio-background)]" : "relative h-full"}`}>
      <div className={isMobileSplitCompact ? "hidden md:block shrink-0" : "shrink-0"}>
        <PreviewControlToolbar
          device={effectiveViewport} setDevice={(next) => { storeSetViewport(next); onViewportChange?.(next); }}
          orientation={orientation} toggleOrientation={() => setOrientation((p) => (p === "portrait" ? "landscape" : "portrait"))}
          zoom={zoom} setZoom={(val) => setZoom(typeof val === "function" ? val(zoom) : val)}
          isInteractiveMode={isInteractiveMode} setIsInteractiveMode={setIsInteractiveMode}
          isDarkMode={isDarkMode} setIsDarkMode={setIsDarkMode} previewDir={previewDir} onTogglePreviewDir={togglePreviewDir}
          showGrid={showGrid} setShowGrid={setShowGrid} isFullscreen={isFullscreen} toggleFullscreen={() => setIsFullscreen(!isFullscreen)}
          onOpenQrModal={() => setIsQrModalOpen(true)} onOpenAuditModal={() => setIsAuditModalOpen(true)}
          showLeftSidebar={showLeftSidebar} onToggleLeftSidebar={onToggleLeftSidebar}
          showRightSidebar={showRightSidebar} onToggleRightSidebar={onToggleRightSidebar}
          canvasPanEnabled={canvasPanEnabled} onToggleCanvasPan={() => setCanvasPanEnabled(!canvasPanEnabled)}
          isSideBySideMobile={isSideBySideMobile} onToggleSideBySideMobile={toggleSideBySideMobile}
          canvasWidthPx={canvasWidthPx} scrollContainerRef={scrollContainerRef}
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
        ref={scrollContainerRef}
        data-testid="studio-canvas-scroll-container"
        className={`min-h-0 min-w-0 flex-1 overflow-x-auto overflow-y-auto overscroll-y-contain touch-pan-y studio-canvas-backdrop relative block ${isMobileSplitCompact ? "py-1.5 px-2 sm:px-6" : "pt-5 pb-12 px-4 sm:px-10"}`}
      >
        <CanvasGridOverlay showGrid={showGrid} />
        <div className="flex items-start gap-6 w-max min-w-full mx-auto">
          <StudioCanvasStage
            zoom={zoom} setZoom={setZoom} canvasPanEnabled={canvasPanEnabled} isInteractiveMode={isInteractiveMode}
            showResizeHandles={!isMobileSplitCompact && !isFullWidthCanvas} frameRef={frameRef}
            layoutKey={`${effectiveViewport}-${orientation}-${canvasWidthPx ?? "auto"}-${isFullWidthCanvas}`}
            onWidthChange={setCanvasWidthPx} onResetWidth={() => setCanvasWidthPx(null)}
          >
            <div
              ref={frameRef} dir={previewDir}
              className={`olmart-store-canvas-scope @container/store @container transition-[border-radius] duration-200 relative overflow-hidden bg-white ${canvasWidthPx !== null ? "studio-storefront-frame rounded-[var(--studio-radius)] shrink-0" : getPreviewContainerWidthClass(device, orientation, isFullWidthCanvas)}`}
              {...themeDataAttrs} data-studio-preview-dir={previewDir}
              data-canvas-width-mode={canvasWidthPx !== null ? "custom" : isFullWidthCanvas && device === "desktop" ? "full" : device}
              data-studio-preview-viewport={effectiveViewport} data-studio-interactive={isInteractiveMode ? "true" : undefined} style={canvasStyle}
            >
              <ArtisticAtmosphereLayer theme={theme} isDarkMode={isDarkMode} />
              <div className="relative z-10">
                <StoreCustomHeaderBar
                  storeConfig={storeConfig} theme={theme} shopName={shopName} isEditable={!isInteractiveMode}
                  transparentOverHero={headerFlags.transparentOverHero} hasMarqueeBelow={headerFlags.hasMarqueeBelow}
                  onSelectHeader={() => requestOpenInspector({ navMode: "header" })}
                  onNavigateView={(mode) => { setCanvasViewMode(mode); setActiveCategorySlug(null); setActiveCustomPage(null); }}
                />
                {isCollectionView ? (
                  <StoreCollectionPageView
                    activeCategory={activeCategory} allCategories={allCategories} products={products} theme={theme}
                    config={liveCollectionConfig || storeConfig?.collectionPageConfig} pageBannerUrl={storeConfig?.bannerUrl}
                    isStudioPreview={!isInteractiveMode} previewViewport={effectiveViewport}
                    onSelectCategory={(cat) => { if (cat) { setCanvasViewMode("category"); setActiveCategorySlug(cat.slug); } else { setCanvasViewMode("collection"); setActiveCategorySlug(null); } }}
                    onBackToHome={() => { setCanvasViewMode("home"); setActiveCategorySlug(null); }}
                  />
                ) : !showHomePuckCanvas && displayedSections.length === 0 ? (
                  <CanvasEmptyState isInteractiveMode={isInteractiveMode} />
                ) : (
                  <div className="flex flex-col" style={showHomePuckCanvas ? { paddingBottom: `${Math.round(sectionGapPx * 0.75)}px` } : { gap: `${sectionGapPx}px`, paddingBottom: `${Math.round(sectionGapPx * 0.75)}px` }}>
                    {canvasViewMode === "custom-page" && activeCustomPage && (
                      <CanvasCustomPageBanner shopSlug={shopSlug} pageSlug={activeCustomPage.slug} title={activeCustomPage.title} onReturnHome={() => { setCanvasViewMode("home"); setActiveCustomPage(null); }} />
                    )}
                    <StudioPuckCanvasArea
                      isInteractiveMode={isInteractiveMode} sections={displayedSections} puckData={scopedPuckData}
                      theme={theme} products={products} storeConfig={storeConfig} previewViewport={effectiveViewport}
                      previewDir={previewDir} isDarkMode={isDarkMode} sectionGapPx={sectionGapPx}
                      fallbackCanvas={displayedSections.map((section, idx) => (
                        <React.Fragment key={section.id}>
                          <StoreSectionRenderer section={section} theme={theme} products={products} isEditable={!isInteractiveMode} isSelected={!isInteractiveMode && section.id === selectedSectionId} sectionIndex={idx} totalSections={displayedSections.length} previewViewport={effectiveViewport} onSelectSection={isInteractiveMode ? undefined : handleSelectSectionOnCanvas} />
                          {!isInteractiveMode && (<div className="px-3"><CanvasSectionInsertBar afterIndex={idx} insertAtIndex={idx + 1} sectionTitle={section.title} /></div>)}
                        </React.Fragment>
                      ))}
                    />
                  </div>
                )}
              </div>
            </div>
          </StudioCanvasStage>

          {isSideBySideMobile && effectiveViewport === "desktop" && !isMobileSplitCompact && (
            <SideBySideMobileMirror
              sections={displayedSections} puckData={scopedPuckData} theme={theme} products={products} storeConfig={storeConfig} shopName={shopName}
              previewDir={previewDir} isDarkMode={isDarkMode} transparentOverHero={headerFlags.transparentOverHero} hasMarqueeBelow={headerFlags.hasMarqueeBelow}
              canvasStyle={mirrorStyle} themeDataAttrs={themeDataAttrs} sectionGapPx={sectionGapPx}
            />
          )}
        </div>
      </div>
      {isInteractiveMode && <Suspense fallback={null}><InteractiveCartSimulator isInteractiveMode={isInteractiveMode} cartItems={simulatedCart} onClearCart={() => setSimulatedCart([])} /></Suspense>}
      {isQrModalOpen && <Suspense fallback={null}><PreviewQrModal isOpen={isQrModalOpen} onClose={() => setIsQrModalOpen(false)} shopSlug={shopSlug} shopName={shopName} /></Suspense>}
      {isAuditModalOpen && <Suspense fallback={null}><PreviewAuditModal isOpen={isAuditModalOpen} onClose={() => setIsAuditModalOpen(false)} sections={sections} puckData={puckData} theme={theme} products={products} catalogStatus={catalogStatus} storeConfig={storeConfig} shopName={shopName} shopSlug={shopSlug} /></Suspense>}
    </div>
  );
};
