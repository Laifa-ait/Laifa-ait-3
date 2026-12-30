import React from "react";
import { motion, useReducedMotion } from "motion/react";
import { CustomPageSection, CustomPageTheme } from "../../../domains/seller/customPage.types";
import { Product } from "../../../domains/product/product.types";
import { SectionHeroBanner } from "./SectionHeroBanner";
import { SectionPromoCarousel } from "./SectionPromoCarousel";
import { KineticMarqueeSection } from "./KineticMarqueeSection";
import { SectionFeaturedCategories } from "./SectionFeaturedCategories";
import { SectionProductFeeds } from "./SectionProductFeeds";
import { SectionContentAndTrust } from "./SectionContentAndTrust";
import { SectionLookbookHotspots } from "./SectionLookbookHotspots";
import { SectionEditorialMosaic } from "./SectionEditorialMosaic";
import { CanvasSectionFloatingDock } from "./CanvasSectionFloatingDock";
import { ArtisticAtmosphereLayer } from "../ArtisticAtmosphereLayer";
import {
  KNOWN_STUDIO_SECTION_TYPES,
  resolveResponsiveSectionValues,
  sanitizeControlledCssClasses,
  sanitizeAnchorId,
  isSectionConditionallyVisible,
  useStorefrontViewport,
} from "./responsiveInheritanceHelper";
import {
  useStudioStore,
  StudioInspectorTab,
  StudioSectionActionType,
} from "../../../pages/Seller/StoreBuilder/store/useStudioStore";

const SECTION_BADGE_LABELS: Record<string, string> = {
  hero_banner: "Bannière Principale",
  promo_carousel: "Carrousel Promotionnel",
  kinetic_marquee: "Bandeau Cinétique Infini",
  featured_categories: "Rayons & Catégories",
  curated_collections: "Collections Ciblées",
  new_arrivals: "Nouveautés",
  featured_products: "Produits Vedettes",
  best_sellers: "Meilleures Ventes",
  product_grid: "Catalogue Complet",
  brand_story: "Notre Histoire",
  showcase_video: "Vidéo Vitrine",
  lookbook_hotspots: "Lookbook Interactif",
  editorial_mosaic: "Mosaïque Éditoriale",
  verified_reviews: "Avis Vérifiés",
  delivery_info: "Livraison 69 Wilayas",
  return_policy: "Retours & Échanges",
  faq_accordion: "Questions Fréquentes",
  contact_footer: "Contact & Horaires",
};

interface StoreSectionRendererProps {
  section: CustomPageSection;
  theme: CustomPageTheme;
  products?: Product[];
  isEditable?: boolean;
  isSelected?: boolean;
  sectionIndex?: number;
  totalSections?: number;
  onSelectSection?: (sectionId: string) => void;
  previewViewport?: "mobile" | "tablet" | "desktop";
  suppressFloatingDock?: boolean;
}

export const StoreSectionRenderer: React.FC<StoreSectionRendererProps> = React.memo(({
  section, theme, products = [], isEditable, isSelected: propIsSelected,
  sectionIndex = 0, totalSections = 1, onSelectSection, previewViewport, suppressFloatingDock = false,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const activeViewport = useStorefrontViewport(previewViewport);
  const isHovered = useStudioStore((s) => Boolean(isEditable && s.hoveredSectionId === section.id));
  const isStoreSelected = useStudioStore((s) => Boolean(isEditable && s.selectedSectionId === section.id));
  const activeSubElement = useStudioStore((s) => (isEditable && s.selectedSectionId === section.id ? s.selectedSubElement : null));

  const isKnownType = KNOWN_STUDIO_SECTION_TYPES.has(section.type);
  const isExplicitlyHidden = section.isVisible === false || (section as { visible?: boolean }).visible === false;
  const settingsRecord = (section.settings || {}) as Record<string, unknown>;
  const isLocked = Boolean(settingsRecord.isLocked);
  const anchorId = sanitizeAnchorId((settingsRecord.anchorId as string) || "") || undefined;
  const safeCustomClasses = sanitizeControlledCssClasses((settingsRecord.customCssClasses as string) || "");
  const ariaLabel = typeof settingsRecord.ariaLabel === "string" && settingsRecord.ariaLabel.trim() ? settingsRecord.ariaLabel.trim() : undefined;
  const ALLOWED_ROLES = new Set(["region", "banner", "complementary", "contentinfo", "main", "navigation", "group", "article"]);
  const rawAriaRole = typeof settingsRecord.ariaRole === "string" ? settingsRecord.ariaRole.trim().toLowerCase() : "";
  const ariaRole = ALLOWED_ROLES.has(rawAriaRole) ? rawAriaRole : undefined;
  const sectionOpacity = typeof settingsRecord.sectionOpacity === "number" ? Math.min(100, Math.max(0, settingsRecord.sectionOpacity)) / 100 : 1;

  const responsiveVals = React.useMemo(
    () => resolveResponsiveSectionValues(section, theme, activeViewport),
    [section, theme, activeViewport]
  );
  const isConditionallyVisible = isSectionConditionallyVisible(settingsRecord, products.length);
  const isViewportHidden = responsiveVals.isHiddenOnViewport || !isConditionallyVisible;

  const effectiveTheme = React.useMemo<CustomPageTheme>(() => ({
    ...theme,
    titleFontSizePx: responsiveVals.titleFontSizePx,
    bodyFontSizePx: responsiveVals.bodyFontSizePx,
    spacingYPx: responsiveVals.paddingY,
  }), [theme, responsiveVals.titleFontSizePx, responsiveVals.bodyFontSizePx, responsiveVals.paddingY]);

  const effectiveSection = React.useMemo<CustomPageSection>(() => ({
    ...section,
    settings: {
      ...section.settings,
      textAlignment: responsiveVals.textAlignment,
      columnsDesktop: responsiveVals.columns,
    } as CustomPageSection["settings"],
    styles: {
      ...section.styles,
      paddingY: responsiveVals.paddingY,
      paddingX: responsiveVals.paddingX,
    },
  }), [section, responsiveVals.textAlignment, responsiveVals.columns, responsiveVals.paddingY, responsiveVals.paddingX]);

  const handleSelect = React.useCallback(() => {
    if (!isEditable) return;
    useStudioStore.getState().selectSection(section.id);
    onSelectSection?.(section.id);
  }, [isEditable, section.id, onSelectSection]);

  const handleSectionAction = React.useCallback((action: StudioSectionActionType, e: React.MouseEvent) => {
    e.stopPropagation();
    useStudioStore.getState().triggerSectionAction(section.id, action);
  }, [section.id]);

  const handleSelectInspectorTab = React.useCallback((inspectorTab: StudioInspectorTab, e: React.MouseEvent) => {
    e.stopPropagation();
    const store = useStudioStore.getState();
    store.selectSection(section.id, null);
    store.setActiveInspectorTab(inspectorTab);
    onSelectSection?.(section.id);
    window.dispatchEvent(new CustomEvent("studio:open-inspector-tab", { detail: { sectionId: section.id, tab: inspectorTab } }));
  }, [section.id, onSelectSection]);

  const handleSubElementClick = React.useCallback((subElement: string, e: React.MouseEvent) => {
    if (!isEditable) return;
    e.stopPropagation();
    onSelectSection?.(section.id);
    const store = useStudioStore.getState();
    store.setActiveInspectorTab("content");
    store.selectSection(section.id, subElement);
  }, [isEditable, section.id, onSelectSection]);

  if ((!isKnownType || isExplicitlyHidden || isViewportHidden) && !isEditable) {
    return null;
  }

  const isSelected = Boolean(propIsSelected || isStoreSelected);
  const sectionBadgeLabel = section.title || SECTION_BADGE_LABELS[section.type] || String(section.type).replace(/_/g, " ");
  const hiddenOpacityClass = (isExplicitlyHidden || isViewportHidden) && isEditable ? "opacity-50 grayscale" : "";
  const shopifyOutlineClass = isEditable
    ? isSelected
      ? "ring-2 ring-[#005BD3] ring-inset shadow-sm"
      : isHovered
      ? "ring-1 ring-[#005BD3]/70 ring-inset"
      : ""
    : "";

  const animType = section.styles?.animation || "fade";
  const shouldAnimate = !isEditable && !prefersReducedMotion && animType !== "none" && typeof IntersectionObserver !== "undefined";
  const initialAnim = shouldAnimate
    ? animType === "slide-up" ? { opacity: 0, y: 18 } : animType === "zoom" ? { opacity: 0, scale: 0.97 } : { opacity: 0 }
    : false;

  const wrapperClassName = `relative group/sec transition-[box-shadow,opacity] duration-150 ${hiddenOpacityClass} ${shopifyOutlineClass} ${safeCustomClasses}`.trim();
  const wrapperStyle: React.CSSProperties | undefined = sectionOpacity < 1 ? { opacity: sectionOpacity } : undefined;

  const innerContent = (
    <>
      {anchorId && <span id={anchorId} className="absolute -top-16 pointer-events-none" aria-hidden="true" />}

      {(section.styles?.surfaceTexture || section.styles?.ambientLighting) && (
        <ArtisticAtmosphereLayer theme={effectiveTheme} sectionStyles={effectiveSection.styles} className="z-0" />
      )}

      {isEditable && !suppressFloatingDock && (isHovered || isSelected) && (
        <CanvasSectionFloatingDock
          sectionId={section.id}
          sectionLabel={sectionBadgeLabel}
          isVisible={!isExplicitlyHidden}
          isLocked={isLocked}
          isFirstSection={sectionIndex <= 0}
          isLastSection={sectionIndex >= totalSections - 1}
          colorScheme={section.styles?.colorScheme}
          onAction={handleSectionAction}
          onSelectInspectorTab={handleSelectInspectorTab}
        />
      )}

      {(isExplicitlyHidden || isViewportHidden) && isEditable && (
        <span data-testid="section-hidden-badge" className="absolute bottom-2 end-2 z-20 bg-gray-800 text-white text-[10px] font-bold px-2 py-0.5 rounded shadow">
          {isExplicitlyHidden
            ? "Masquée"
            : !isConditionallyVisible
            ? "Masquée (Condition)"
            : activeViewport === "mobile"
            ? "Masquée sur Mobile"
            : activeViewport === "tablet"
            ? "Masquée sur Tablette"
            : "Masquée sur PC"}
        </span>
      )}

      {!isKnownType && isEditable ? (
        <div
          data-testid="unknown-section-fallback"
          onClick={handleSelect}
          className="p-6 rounded-2xl border border-dashed border-amber-300 bg-amber-50/80 text-amber-900 text-xs font-medium text-center"
        >
          Type de section non reconnu (« {String(section.type)} »). Les données sont préservées sans altération.
        </div>
      ) : section.type === "hero_banner" ? (
        <SectionHeroBanner section={effectiveSection as CustomPageSection<"hero_banner">} theme={effectiveTheme} products={products} isEditable={isEditable} isSelected={isSelected} onSelect={handleSelect} previewViewport={activeViewport} />
      ) : section.type === "promo_carousel" ? (
        <SectionPromoCarousel section={effectiveSection as CustomPageSection<"promo_carousel">} theme={effectiveTheme} isEditable={isEditable} isSelected={isSelected} onSelect={handleSelect} previewViewport={activeViewport} />
      ) : section.type === "kinetic_marquee" ? (
        <KineticMarqueeSection section={effectiveSection as CustomPageSection<"kinetic_marquee">} theme={effectiveTheme} isEditable={isEditable} isSelected={isSelected} onSelect={handleSelect} />
      ) : section.type === "featured_categories" ? (
        <SectionFeaturedCategories section={effectiveSection as CustomPageSection<"featured_categories">} theme={effectiveTheme} products={products} isEditable={isEditable} isSelected={isSelected} onSelect={handleSelect} previewViewport={activeViewport} />
      ) : section.type === "featured_products" || section.type === "new_arrivals" || section.type === "best_sellers" || section.type === "product_grid" ? (
        <SectionProductFeeds section={effectiveSection as CustomPageSection<"featured_products" | "new_arrivals" | "best_sellers" | "product_grid">} theme={effectiveTheme} products={products} isEditable={isEditable} isSelected={isSelected} onSelect={handleSelect} previewViewport={activeViewport} />
      ) : section.type === "lookbook_hotspots" ? (
        <SectionLookbookHotspots section={effectiveSection as CustomPageSection<"lookbook_hotspots">} theme={effectiveTheme} products={products} isEditable={isEditable} isSelected={isSelected} onSelect={handleSelect} onSubElementClick={handleSubElementClick} activeSubElement={activeSubElement} />
      ) : section.type === "editorial_mosaic" ? (
        <SectionEditorialMosaic section={effectiveSection as CustomPageSection<"editorial_mosaic">} theme={effectiveTheme} products={products} isEditable={isEditable} isSelected={isSelected} onSelect={handleSelect} onSubElementClick={handleSubElementClick} activeSubElement={activeSubElement} />
      ) : (
        <SectionContentAndTrust section={effectiveSection} theme={effectiveTheme} products={products} isEditable={isEditable} isSelected={isSelected} onSelect={handleSelect} previewViewport={activeViewport} />
      )}
    </>
  );

  // In Studio edit mode, render a lightweight native <div> (zero Framer IntersectionObserver/animation RAM overhead)
  if (isEditable || !shouldAnimate) {
    return (
      <div
        id={`studio-section-${section.id}`}
        data-studio-section-id={section.id}
        data-section-type={section.type}
        data-resolved-viewport={activeViewport}
        data-anchor-id={anchorId}
        aria-label={ariaLabel}
        role={ariaRole}
        style={wrapperStyle}
        onMouseEnter={isEditable ? () => useStudioStore.getState().hoverElement(section.id) : undefined}
        onMouseLeave={isEditable ? () => useStudioStore.getState().clearHover() : undefined}
        className={wrapperClassName}
      >
        {innerContent}
      </div>
    );
  }

  return (
    <motion.div
      id={`studio-section-${section.id}`}
      data-studio-section-id={section.id}
      data-section-type={section.type}
      data-resolved-viewport={activeViewport}
      data-anchor-id={anchorId}
      aria-label={ariaLabel}
      role={ariaRole}
      style={wrapperStyle}
      initial={initialAnim}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{ duration: prefersReducedMotion ? 0 : 0.42, ease: "easeOut" }}
      className={wrapperClassName}
    >
      {innerContent}
    </motion.div>
  );
});
