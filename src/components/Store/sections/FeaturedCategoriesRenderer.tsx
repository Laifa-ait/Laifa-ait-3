import React, { useRef } from "react";
import { Sparkles } from "lucide-react";
import {
  CategoryItem,
  CategoryImagePosition,
  CategoryImageFit,
} from "../../../pages/Seller/StoreBuilder/constants/categoryPresets";
import { CategoryMesh3DRow } from "./category/CategoryMesh3DRow";
import { CategoryShopifyBento } from "./category/CategoryShopifyBento";
import { CategoryShopifyStories } from "./category/CategoryShopifyStories";
import { CategoryShopifyPills } from "./category/CategoryShopifyPills";
import { CategoryShopifyCards } from "./category/CategoryShopifyCards";
import { CategoryEditorialModels } from "./category/CategoryEditorialModels";
import {
  resolveCategoryGridCols,
  resolveCategoryGapClass,
  resolveOuterAndMediaRadius,
  useCategoryContainerDevice,
  resolveCategoryDeviceProfile,
} from "./category/categoryResponsiveHelper";
import { resolveCategoryDesign } from "./category/categoryStyleUtils";
import type { CustomPageTheme } from "../../../domains/seller/customPage.types";

interface FeaturedCategoriesRendererProps {
  settings: Record<string, unknown>;
  theme: {
    borderRadiusPx?: number;
    surfaceColor?: string;
    primaryColor?: string;
  };
  maxWidth: string;
  headingClass: string;
  headingStyle: React.CSSProperties;
  wrapperClass: string;
  sectionStyle: React.CSSProperties;
  isEditable?: boolean;
  onSelect?: () => void;
}

export const FeaturedCategoriesRenderer: React.FC<FeaturedCategoriesRendererProps> = ({
  settings,
  theme,
  maxWidth,
  headingClass,
  headingStyle,
  wrapperClass,
  sectionStyle,
  isEditable,
  onSelect,
}) => {
  const containerRef = useRef<HTMLElement | null>(null);
  const carouselRef = useRef<HTMLDivElement | null>(null);
  const rawCategories = Array.isArray(settings.categories)
    ? (settings.categories as CategoryItem[])
    : [];
  const categories = rawCategories.filter((c) => !c.hidden);

  const activeDevice = useCategoryContainerDevice(containerRef, undefined, Boolean(isEditable));
  const deviceProfile = resolveCategoryDeviceProfile(settings, activeDevice);

  const layout = deviceProfile.layout;
  const cardSize = deviceProfile.cardSize;
  const aspectRatio = deviceProfile.aspectRatio;
  const borderRadius = String(settings.borderRadius || "md");
  const hoverEffect = String(settings.hoverEffect || "lift");
  const textPosition = String(
    settings.textPosition || (layout === "overlay" || layout === "bento" || layout === "glass-dock" ? "overlay-bottom" : "below")
  );
  const overlayOpacity =
    typeof settings.overlayOpacity === "number" ? settings.overlayOpacity / 100 : 0.4;
  const showTitle = settings.showTitle !== false && textPosition !== "none";
  const showBadge = Boolean(settings.showBadge);
  const showItemCount = Boolean(settings.showItemCount);
  const glassmorphism = Boolean(settings.glassmorphism);
  const cardSkin = String(settings.cardSkin || "editorial");
  const bubbleSize = String(settings.bubbleSize || "md");
  const bubbleRing = String(settings.bubbleRing || "gradient");
  const pillShowImage = settings.pillShowImage !== false;
  const columnsDesktop = Number(settings.columnsDesktop ?? 4);
  const columnsTablet = typeof settings.columnsTablet === "number" ? settings.columnsTablet : undefined;
  const columnsMobile = Number(settings.columnsMobile ?? (layout === "pills" || layout === "mesh-3d" ? 1 : 2));
  const gapSize = String(settings.gapSize || "normal");
  const imagePosition = (settings.imagePosition as CategoryImagePosition) || "center";
  const imageFit = (settings.imageFit as CategoryImageFit) || "cover";
  const design = resolveCategoryDesign({}, theme as CustomPageTheme, cardSkin, activeDevice);

  const getCountLabel = (cat: CategoryItem) => {
    if (Array.isArray(cat.productIds) && cat.productIds.length > 0) {
      return `${cat.productIds.length} article${cat.productIds.length > 1 ? "s" : ""}`;
    }
    if (cat.itemCount !== undefined && cat.itemCount !== "") {
      return `${cat.itemCount} articles`;
    }
    return cat.subtitle || "";
  };

  const aspectClassMap: Record<string, string> = {
    "1/1": "aspect-square",
    "4/5": "aspect-[4/5]",
    "16/9": "aspect-video",
    "4/3": "aspect-[4/3]",
    circle: "aspect-[4/5]",
  };

  const hoverImgClass = hoverEffect === "zoom" ? "group-hover:scale-[1.03]" : "";

  const hoverCardClass =
    hoverEffect === "lift"
      ? "hover:-translate-y-0.5 hover:shadow-[0_8px_20px_-6px_rgba(15,23,42,0.14)]"
      : hoverEffect === "glow"
      ? design.isDarkSurface
        ? "hover:border-white/75 hover:ring-1 hover:ring-white/30"
        : "hover:border-slate-900 hover:ring-1 hover:ring-slate-900/15"
      : "";

  const effectiveOverlay =
    layout === "overlay" || textPosition === "overlay-bottom" || textPosition === "overlay-center";
  const { outerRadiusClass } = resolveOuterAndMediaRadius(borderRadius);
  const aspectRatioClass = aspectClassMap[aspectRatio] || "aspect-[4/5]";
  const containerGridColsClass = resolveCategoryGridCols(
    columnsDesktop,
    columnsMobile,
    cardSize,
    activeDevice,
    columnsTablet,
    layout,
    categories.length
  );
  const gapClass = resolveCategoryGapClass(gapSize, cardSize);

  const sharedProps = {
    categories,
    cardRadius: borderRadius,
    cardRadiusClass: outerRadiusClass,
    aspectRatioClass,
    hoverImgClass,
    hoverCardClass,
    textPosition,
    overlayOpacity,
    glassmorphism,
    showTitle,
    showBadge,
    showItemCount,
    gapClass,
    cardSize,
    cardSkin,
    columnsDesktop,
    columnsTablet,
    columnsMobile,
    previewViewport: activeDevice,
    imagePosition,
    imageFit,
    design,
    primaryColor: design.badgeBgColor,
    textColor: design.cardTextColor,
    sectionId: "standalone",
    getCountLabel,
    onCardClick: () => {},
    onEditItem: () => {},
    onOpenPage: () => {},
  };

  return (
    <section
      ref={containerRef}
      onClick={isEditable ? onSelect : undefined}
      className={`@container ${wrapperClass}`}
      style={sectionStyle}
    >
      <div className={maxWidth}>
        <div className="mb-5 @[560px]:mb-6 text-center space-y-1">
          <h2 className={headingClass} style={headingStyle}>
            {String(settings.title || "Nos Rayons & Collections")}
          </h2>
          {Boolean(settings.subtitle) && (
            <p className="text-xs @[560px]:text-sm text-slate-500 max-w-xl mx-auto leading-relaxed">
              {String(settings.subtitle)}
            </p>
          )}
        </div>

        {categories.length === 0 ? (
          <div className="p-8 text-center rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50/50">
            <Sparkles className="w-6 h-6 text-[#26658C] mx-auto mb-2" />
            <p className="text-sm font-semibold text-slate-700">Aucun rayon actif</p>
          </div>
        ) : layout === "mesh-3d" ? (
          <CategoryMesh3DRow {...sharedProps} carouselRef={carouselRef} />
        ) : layout === "bubbles" ? (
          <CategoryShopifyStories
            {...sharedProps}
            bubbleSize={cardSize === "compact" ? "sm" : cardSize === "large" ? "lg" : bubbleSize}
            bubbleRing={bubbleRing}
          />
        ) : layout === "pills" ? (
          <CategoryShopifyPills {...sharedProps} pillShowImage={pillShowImage} />
        ) : layout === "bento" ? (
          <CategoryShopifyBento {...sharedProps} />
        ) : layout === "accordion" ||
          layout === "arch" ||
          layout === "polaroid" ||
          layout === "magazine" ? (
          <CategoryEditorialModels
            {...sharedProps}
            layout={layout}
            containerGridColsClass={containerGridColsClass}
          />
        ) : (
          <CategoryShopifyCards
            {...sharedProps}
            layout={layout}
            carouselRef={carouselRef}
            containerGridColsClass={containerGridColsClass}
            effectiveOverlay={effectiveOverlay}
          />
        )}
      </div>
    </section>
  );
};
