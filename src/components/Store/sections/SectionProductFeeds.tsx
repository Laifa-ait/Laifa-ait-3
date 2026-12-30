import React, { useMemo, useRef } from "react";
import { CustomPageSection, CustomPageTheme, ProductFeedSettings, FeaturedProductsSettings } from "../../../domains/seller/customPage.types";
import { Product } from "../../../domains/product/product.types";
import { resolveProductFeedItems } from "../../../domains/seller/studioCatalogResolver";
import {
  buildSectionContainerStyle, resolveBorderRadiusClass, resolveContainerWidthClass,
  resolveShadowClass, resolveAnimationClass, SectionDividerRenderer,
} from "./sectionStyleHelper";
import { ChevronLeft, ChevronRight, Sparkles, Grid, Sliders } from "lucide-react";
import { LiveCountdownBanner } from "./ProductFeedEcommerceWidgets";
import { SectionProductItemCard } from "./SectionProductItemCard";
import { useStudioStore } from "../../../pages/Seller/StoreBuilder/store/useStudioStore";
import { EditorialHeading } from "../EditorialHeading";
import { CanvasInlineText } from "./CanvasInlineText";

interface SectionProductFeedsProps {
  section: CustomPageSection<"featured_products" | "new_arrivals" | "best_sellers" | "product_grid">;
  theme: CustomPageTheme;
  products: Product[];
  isEditable?: boolean;
  isSelected?: boolean;
  onSelect?: () => void;
  previewViewport?: "mobile" | "tablet" | "desktop";
}

export const SectionProductFeeds: React.FC<SectionProductFeedsProps> = ({
  section, theme, products, isEditable, isSelected, onSelect, previewViewport = "desktop",
}) => {
  const carouselRef = useRef<HTMLDivElement | null>(null);
  const settings = useMemo(() => (section.settings || {}) as ProductFeedSettings & FeaturedProductsSettings, [section.settings]);
  const styles = section.styles || {};

  const selectSection = useStudioStore((s) => s.selectSection);
  const setActiveInspectorTab = useStudioStore((s) => s.setActiveInspectorTab);

  const feedResult = useMemo(() => resolveProductFeedItems(section.type, settings, products), [section.type, settings, products]);
  const displayProducts = feedResult.items;
  const invalidIdsCount = feedResult.missingProductIds.length + feedResult.inactiveProductIds.length;
  const manualIdsCount = Array.isArray(settings.productIds) ? settings.productIds.length : 0;
  const isBestSellersUnverified = section.type === "best_sellers" && !feedResult.hasRealSalesData;
  const hidePublicUnrankedBestSellers = !isEditable && isBestSellersUnverified && feedResult.effectiveMode === "auto";

  const layoutMode = settings.layout || "grid";
  const isListLayout = layoutMode === "vertical" || layoutMode === "list";
  const cardStyle = settings.cardStyle || "modern";
  const aspectRatio = settings.cardAspectRatio || "4/5";
  const imagePosition = settings.cardImagePosition || "center";
  const imageFit = settings.cardImageFit || "cover";
  const columnsDesktop = settings.columnsDesktop || 4;
  const columnsTablet = settings.columnsTablet || Math.min(columnsDesktop, 3);
  const columnsMobile = settings.columnsMobile || Math.min(columnsDesktop, 2);
  const effectiveCols =
    previewViewport === "mobile" ? columnsMobile
    : previewViewport === "tablet" ? columnsTablet
    : columnsDesktop;

  const accentColor = styles.iconColor || settings.cardAccentColor || theme.accentColor || theme.primaryColor || "#0F172A";
  const kickerColor = styles.kickerColor || accentColor;
  const headingColor = styles.headingColor || settings.titleColor || styles.textColor || theme.secondaryColor || "#0F172A";
  const subtitleColor = styles.subtitleColor || settings.subtitleColor || styles.textColor || theme.mutedTextColor;

  const overtitleLabel =
    section.type === "featured_products" ? "Sélection studio"
    : section.type === "new_arrivals" ? "Nouveautés"
    : section.type === "best_sellers" ? (feedResult.hasRealSalesData ? "Meilleures ventes" : "Sélection de la boutique")
    : "Catalogue";

  const triggerDesignFocus = (e: React.MouseEvent, focusTarget: string) => {
    if (!isEditable) return;
    e.stopPropagation();
    onSelect?.();
    setActiveInspectorTab("content");
    selectSection(section.id, focusTarget);
  };

  const scrollCarousel = (dir: "left" | "right", e: React.MouseEvent) => {
    e.stopPropagation();
    const el = carouselRef.current;
    if (!el) return;
    const isRtl = typeof getComputedStyle === "function" && getComputedStyle(el).direction === "rtl";
    const prefersReduced = typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const step = dir === "left" ? -280 : 280;
    el.scrollBy({ left: isRtl ? -step : step, behavior: prefersReduced ? "auto" : "smooth" });
  };

  const gridColsClass = isListLayout
    ? effectiveCols >= 2 && previewViewport !== "mobile" ? "grid-cols-1 @3xl/store:grid-cols-2 gap-3.5 @3xl/store:gap-5" : "grid-cols-1 gap-3.5 @3xl/store:gap-4"
    : effectiveCols === 1 ? "grid-cols-1 gap-4"
    : effectiveCols === 2 ? "grid-cols-2 gap-3.5 @3xl/store:gap-6"
    : effectiveCols === 3 ? "grid-cols-2 @3xl/store:grid-cols-3 gap-4 @3xl/store:gap-6"
    : "grid-cols-2 @3xl/store:grid-cols-3 @5xl/store:grid-cols-4 gap-4 @3xl/store:gap-6";

  const renderCard = (prod: Product, idx: number) => (
    <SectionProductItemCard
      key={prod.id} cardIndex={idx} product={prod} layoutMode={layoutMode} cardStyle={cardStyle} aspectRatio={aspectRatio}
      imagePosition={imagePosition} imageFit={imageFit} accentColor={accentColor}
      cardBgColor={styles.cardBgColor} cardTextColor={styles.cardTextColor} cardBorderColor={styles.cardBorderColor}
      priceColor={styles.priceColor} badgeBgColor={styles.badgeBgColor} badgeTextColor={styles.badgeTextColor}
      cardMaterial={styles.cardMaterial} frameShape={styles.frameShape}
      showCategory={settings.showCategory !== false} showStockBadge={settings.showStockBadge !== false}
      showQuickWishlist={settings.showWishlistButton !== false} showStockProgressBar={Boolean(settings.showStockProgress)}
      showCompareAtPrice={settings.showCompareAtPrice !== false} showStarRating={settings.showRatingStars !== false}
      theme={theme} isEditable={isEditable} triggerDesignFocus={triggerDesignFocus}
    />
  );

  const hasHeaderContent = Boolean(settings.title || section.title || settings.subtitle);
  const showCarouselArrows = layoutMode === "carousel" && !hidePublicUnrankedBestSellers && displayProducts.length > 0;

  return (
    <div
      onClick={isEditable ? onSelect : undefined}
      style={buildSectionContainerStyle(styles, "transparent", "var(--store-secondary, #0F172A)", theme)}
      className={`relative py-4 @3xl/store:py-6 transition-shadow select-none ${resolveBorderRadiusClass(styles.borderRadius)} ${styles.shadowEnabled === false ? "" : resolveShadowClass(styles.shadow)} ${resolveAnimationClass(styles.animation)}`}
    >
      {isEditable && isSelected && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 bg-[var(--studio-surface-muted,#F8FAFC)] text-[var(--studio-text,#0F172A)] px-3 py-2 rounded-xl border border-[var(--studio-border,#E2E8F0)] select-none" onClick={(e) => e.stopPropagation()}>
          <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--studio-text,#0F172A)]">
            <Sparkles className="w-3.5 h-3.5 text-[var(--studio-focus,#2563EB)]" />
            <span>{isListLayout ? "Liste Bandeaux" : layoutMode === "carousel" ? "Carrousel Produits" : "Grille Produits"} ({displayProducts.length})</span>
            <span className="px-1.5 py-0.5 rounded bg-[var(--studio-surface,#FFFFFF)] border border-[var(--studio-border,#E2E8F0)] text-[10px] font-semibold text-[var(--studio-text-secondary,#475569)]">
              {feedResult.effectiveMode === "manual" ? "Manuel" : "Règle dynamique"}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <button type="button" onClick={(e) => triggerDesignFocus(e, "selection")} className="h-8 px-2.5 rounded-lg bg-[var(--studio-primary,#0F172A)] hover:opacity-90 text-[var(--studio-on-primary,#FFFFFF)] text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-opacity">
              <Grid className="w-3 h-3" /><span>Sélecteur Produits</span>
            </button>
            <button type="button" onClick={(e) => triggerDesignFocus(e, "countdown")} className="h-8 px-2.5 rounded-lg bg-[var(--studio-surface,#FFFFFF)] border border-[var(--studio-border,#E2E8F0)] hover:bg-[var(--studio-hover,#F1F5F9)] text-[var(--studio-text,#334155)] text-[11px] font-semibold flex items-center gap-1 cursor-pointer transition-colors">
              <Sliders className="w-3 h-3 text-[var(--studio-focus,#2563EB)]" /><span>Chrono Offre</span>
            </button>
          </div>
        </div>
      )}

      <div className={resolveContainerWidthClass(styles.containerWidth)}>
        {settings.showCountdown && (
          <div onClick={isEditable ? (e) => triggerDesignFocus(e, "countdown") : undefined}>
            <LiveCountdownBanner
              label={settings.countdownLabel} subtitle={settings.countdownSubtitle} endDate={settings.countdownEndDate}
              countdownStyle={settings.countdownStyle} bannerBgColor={settings.countdownBgColor || styles.badgeBgColor}
              bannerTextColor={settings.countdownTextColor || styles.badgeTextColor}
              accentColor={settings.countdownAccentColor || accentColor} themePrimaryColor={theme.primaryColor}
              isEditable={Boolean(isEditable)}
            />
          </div>
        )}

        {(hasHeaderContent || showCarouselArrows) && (
          <div className={`mb-7 flex items-end justify-between gap-4 ${hasHeaderContent ? "border-b border-[var(--store-border,rgba(0,0,0,0.06))] pb-4" : ""}`} style={{ borderColor: styles.sectionBorderColor || undefined }}>
            {hasHeaderContent ? (
              <div onClick={(e) => isEditable && triggerDesignFocus(e, "title")} className={`min-w-0 flex-1 ${isEditable ? "cursor-pointer rounded px-1 hover:ring-1 hover:ring-[var(--studio-focus,#2563EB)]" : ""}`}>
                <span data-testid="product-feed-kicker" className="block text-xs font-medium tracking-normal opacity-70 mb-1" style={{ color: kickerColor }}>
                  {overtitleLabel}
                </span>
                {(settings.title || section.title) && (
                  <EditorialHeading
                    as="h3" text={String(settings.title || section.title)} theme={theme} sectionStyles={styles}
                    accentColorOverride={kickerColor} isEditable={isEditable}
                    editConfig={{ sectionId: section.id, settingKey: "title", alsoUpdateSectionTitle: true }}
                    className="text-xl @3xl/store:text-2xl @5xl/store:text-3xl font-extrabold tracking-tight leading-snug break-words"
                    style={{ color: headingColor }}
                  />
                )}
                {settings.subtitle && (
                  <CanvasInlineText
                    as="p" value={settings.subtitle} isEditable={isEditable}
                    editConfig={{ sectionId: section.id, settingKey: "subtitle" }}
                    style={{ color: subtitleColor }} className="text-xs @3xl/store:text-sm opacity-80 max-w-xl mt-1.5 leading-relaxed break-words"
                  />
                )}
              </div>
            ) : <div className="flex-1" />}

            {showCarouselArrows && (
              <div className="flex items-center gap-1.5 shrink-0 pb-1">
                <button type="button" aria-label="Produits précédents" onClick={(e) => scrollCarousel("left", e)} className="w-9 h-9 rounded-full border border-[var(--store-border,rgba(0,0,0,0.1))] bg-[var(--store-surface,#FFFFFF)]/90 flex items-center justify-center text-[var(--store-text,#0F172A)] shadow-2xs hover:bg-[var(--store-surface,#FFFFFF)] cursor-pointer" title="Précédent"><ChevronLeft className="w-4 h-4 rtl:rotate-180" /></button>
                <button type="button" aria-label="Produits suivants" onClick={(e) => scrollCarousel("right", e)} className="w-9 h-9 rounded-full border border-[var(--store-border,rgba(0,0,0,0.1))] bg-[var(--store-surface,#FFFFFF)]/90 flex items-center justify-center text-[var(--store-text,#0F172A)] shadow-2xs hover:bg-[var(--store-surface,#FFFFFF)] cursor-pointer" title="Suivant"><ChevronRight className="w-4 h-4 rtl:rotate-180" /></button>
              </div>
            )}
          </div>
        )}

        {isEditable && feedResult.effectiveMode === "manual" && invalidIdsCount > 0 && (
          <div data-testid="product-feed-missing-ids-notice" className="mb-4 px-3 py-2 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 text-xs font-medium flex items-center justify-between gap-2">
            <span>
              {feedResult.missingProductIds.length > 0 && `${feedResult.missingProductIds.length} produit(s) supprimé(s)`}
              {feedResult.missingProductIds.length > 0 && feedResult.inactiveProductIds.length > 0 ? " et " : ""}
              {feedResult.inactiveProductIds.length > 0 && `${feedResult.inactiveProductIds.length} produit(s) inactif(s)`} dans cette sélection.
            </span>
            <button type="button" onClick={(e) => triggerDesignFocus(e, "selection")} className="px-2.5 py-1 rounded bg-amber-900 text-white text-[11px] font-bold shrink-0 cursor-pointer">Nettoyer</button>
          </div>
        )}

        {isEditable && section.type === "new_arrivals" && feedResult.undatedProductIds.length > 0 && (
          <div data-testid="new-arrivals-undated-warning" className="mb-4 px-3 py-2 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 text-xs font-medium flex items-center justify-between gap-2">
            <span>{feedResult.undatedProductIds.length} produit(s) actif(s) sans date de création fiable ({feedResult.effectiveMode === "auto" ? "exclus du classement automatique" : "épinglés manuellement"}).</span>
            <button type="button" onClick={(e) => triggerDesignFocus(e, "selection")} className="px-2.5 py-1 rounded bg-amber-900 text-white text-[11px] font-bold shrink-0 cursor-pointer">Vérifier</button>
          </div>
        )}

        {isEditable && isBestSellersUnverified && feedResult.effectiveMode === "auto" && displayProducts.length > 0 && (
          <div data-testid="best-sellers-no-sales-notice" className="mb-4 px-3 py-2 rounded-lg bg-slate-100 border border-slate-200 text-slate-700 text-xs font-medium flex items-center justify-between gap-2">
            <span>Aucune vente livrée enregistrée — la vitrine publique masque ce bloc jusqu&apos;aux premières commandes, ou passez en sélection manuelle.</span>
            <button type="button" data-testid="best-sellers-switch-manual-btn" onClick={(e) => triggerDesignFocus(e, "selection")} className="px-2.5 py-1 rounded bg-slate-900 text-white text-[11px] font-bold shrink-0 cursor-pointer">Sélection manuelle</button>
          </div>
        )}

        {hidePublicUnrankedBestSellers ? (
          <div data-testid="best-sellers-public-no-sales-state" className="p-8 text-center rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 space-y-1.5">
            <p className="text-xs @3xl/store:text-sm font-semibold text-slate-800">Classement meilleures ventes bientôt disponible</p>
            <p className="text-xs text-slate-500">Les articles les plus commandés apparaîtront automatiquement dès les premières livraisons confirmées.</p>
          </div>
        ) : displayProducts.length === 0 ? (
          <div data-testid="product-feed-empty-state" className="p-8 text-center rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 space-y-2">
            <p className="text-xs @3xl/store:text-sm font-semibold text-slate-700">
              {feedResult.effectiveMode === "manual" && manualIdsCount > 0
                ? "Les produits sélectionnés ne sont plus disponibles ou actifs."
                : section.type === "new_arrivals" && feedResult.undatedProductIds.length > 0
                ? `Aucun produit daté disponible pour les nouveautés (${feedResult.undatedProductIds.length} produit(s) sans date exclu(s)).`
                : feedResult.obsoleteCategoryFilter
                ? `Aucun produit actif dans la catégorie « ${settings.filterCategoryId} » (filtre obsolète ou rayon vide).`
                : settings.filterCategoryId
                ? `Aucun produit actif dans la catégorie « ${settings.filterCategoryId} ».`
                : "Aucun produit actif à afficher dans cette section."}
            </p>
            {isEditable && (
              <button type="button" onClick={(e) => triggerDesignFocus(e, "selection")} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--studio-primary,#0F172A)] text-white text-xs font-bold cursor-pointer">
                <Grid className="w-3.5 h-3.5" /><span>Configurer les produits</span>
              </button>
            )}
          </div>
        ) : layoutMode === "carousel" ? (
          <div ref={carouselRef} className="flex overflow-x-auto snap-x snap-mandatory gap-4 @3xl/store:gap-5 pb-2 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden scroll-smooth">
            {displayProducts.map((prod, idx) => (
              <div key={prod.id} className="w-[46%] min-w-[160px] @3xl/store:w-56 @5xl/store:w-64 shrink-0 snap-start">{renderCard(prod, idx)}</div>
            ))}
          </div>
        ) : (
          <div data-testid="product-feed-grid" data-feed-columns={effectiveCols} data-preview-viewport={previewViewport} className={`grid ${gridColsClass}`}>
            {displayProducts.map((prod, idx) => renderCard(prod, idx))}
          </div>
        )}
      </div>

      <SectionDividerRenderer divider={styles.divider} color={styles.dividerColor || styles.backgroundColor} theme={theme} />
    </div>
  );
};
