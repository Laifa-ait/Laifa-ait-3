import React, { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { HomepageSection } from "../../domains/home/homepage.types";
import { useSectionProducts } from "../../hooks/useSectionProducts";
import { SectionHeader } from "./SectionHeader";
import { CarouselLayout, StandardGridLayout, BentoHeroLayout } from "./SectionLayouts";

interface DynamicSectionProps {
  section: HomepageSection;
  isFramed?: boolean;
  onProductsLoaded?: (sectionId: string, productIds: string[]) => void;
}

function isColorDark(hexColor?: string): boolean {
  if (!hexColor || !hexColor.startsWith("#") || hexColor.length < 7) return false;
  const r = parseInt(hexColor.slice(1, 3), 16);
  const g = parseInt(hexColor.slice(3, 5), 16);
  const b = parseInt(hexColor.slice(5, 7), 16);
  const brightness = (r * 299 + g * 587 + b * 114) / 1000;
  return brightness < 128;
}

export const DynamicSection: React.FC<DynamicSectionProps> = ({
  section,
  isFramed = false,
  onProductsLoaded,
}) => {
  const { t } = useTranslation();
  const { products, isLoading, hasMore, loadMore } = useSectionProducts(section);

  useEffect(() => {
    if (onProductsLoaded && !isLoading) {
      onProductsLoaded(
        section.id || section.title || "section",
        products.map((p) => p.id)
      );
    }
  }, [onProductsLoaded, isLoading, products, section.id, section.title]);

  if (section.isActive === false || section.is_active === false) return null;

  const styleVariant = section.style || "clean";

  const getCardStyle = () => {
    switch (styleVariant) {
      case "premium":
        return "border-[#FECDD3]";
      case "immersive":
        return "border-[#D1D8E3]";
      case "glass":
        return "border-[#E5E9F0]";
      case "elevated":
        return "border-[#E5E9F0] shadow-[0_2px_8px_rgba(31,41,55,0.06)]";
      case "dark":
      case "clean":
      default:
        return "border-[#E5E9F0]";
    }
  };

  const hasCustomBg = Boolean(section.backgroundColor && section.backgroundColor.trim().length > 0);
  const isDarkBg = hasCustomBg ? isColorDark(section.backgroundColor) : false;
  const effectiveStyleVariant = styleVariant === "dark" && !isDarkBg ? "clean" : styleVariant;
  const customBgStyle = hasCustomBg ? { backgroundColor: section.backgroundColor } : undefined;

  const renderContentByLayout = () => {
    const layout = section.layout || "compact";

    switch (layout) {
      case "standard":
        return (
          <StandardGridLayout
            products={products}
            isLoading={isLoading}
            hasMore={hasMore}
            loadMore={loadMore}
            cardStyle={getCardStyle()}
            styleVariant={effectiveStyleVariant}
            limit={section.limit || 8}
          />
        );
      case "large":
        return (
          <BentoHeroLayout
            products={products}
            isLoading={isLoading}
            hasMore={hasMore}
            loadMore={loadMore}
            cardStyle={getCardStyle()}
            styleVariant={effectiveStyleVariant}
            limit={section.limit || 6}
          />
        );
      case "minimal":
        return (
          <StandardGridLayout
            products={products}
            isLoading={isLoading}
            hasMore={hasMore}
            loadMore={loadMore}
            cardStyle={getCardStyle()}
            styleVariant={effectiveStyleVariant}
            limit={6}
          />
        );
      case "compact":
      default:
        return (
          <CarouselLayout
            products={products}
            isLoading={isLoading}
            hasMore={hasMore}
            loadMore={loadMore}
            cardStyle={getCardStyle()}
            styleVariant={effectiveStyleVariant}
            limit={section.limit || 8}
          />
        );
    }
  };

  if (isFramed) {
    return (
      <div className="w-full relative z-10 animate-fade-in" style={customBgStyle}>
        <SectionHeader section={section} isDarkBg={isDarkBg} />
        {products.length === 0 && !isLoading ? (
          <p className="text-[#475569] font-medium text-center py-6 text-xs">
            {t("home.sections.empty")}
          </p>
        ) : (
          renderContentByLayout()
        )}
      </div>
    );
  }

  const baseBgClass = hasCustomBg
    ? isDarkBg
      ? "rounded-2xl p-3 sm:p-5 border border-white/15"
      : "rounded-2xl p-3 sm:p-5 border border-[#E5E9F0]"
    : "bg-transparent sm:bg-white rounded-none sm:rounded-2xl p-0 sm:p-4 md:p-5 border-0 sm:border sm:border-[#E5E9F0] sm:shadow-[0_1px_3px_rgba(31,41,55,0.05)]";

  return (
    <section className="py-1 sm:py-2 relative mb-4 sm:mb-6">
      <div className="w-full max-w-[90rem] mx-auto px-3 sm:px-6 md:px-8 relative z-10">
        <div
          className={`relative animate-fade-in transition-colors duration-200 ${baseBgClass}`}
          style={customBgStyle}
        >
          <SectionHeader section={section} isDarkBg={isDarkBg} />

          {products.length === 0 && !isLoading ? (
            <p
              className={`font-medium text-center py-6 text-xs ${
                isDarkBg ? "text-white/75" : "text-[#475569]"
              }`}
            >
              {t("home.sections.empty")}
            </p>
          ) : (
            renderContentByLayout()
          )}
        </div>
      </div>
    </section>
  );
};
