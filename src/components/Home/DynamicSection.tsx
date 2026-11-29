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
        return "border-[#9F1239]/50";
      case "immersive":
        return "border-[#141414]";
      case "glass":
        return "border-white/70";
      case "elevated":
        return "border-[#E5E2DC] shadow-md";
      case "dark":
        return "border-[#262626] bg-[#141414]";
      case "clean":
      default:
        return "border-[#E5E2DC]";
    }
  };

  const hasCustomBg = Boolean(section.backgroundColor && section.backgroundColor.trim().length > 0);
  const isDarkBg = hasCustomBg ? isColorDark(section.backgroundColor) : styleVariant === "dark";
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
          <p className="text-[#78716C] font-medium text-center py-6 text-xs">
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
      ? "border-white/15"
      : "border-[#E5E2DC]"
    : isDarkBg
    ? "bg-[#141414] border-[#262626]"
    : "bg-white border-[#E5E2DC]";

  const containerClasses = `rounded-2xl sm:rounded-3xl p-3.5 sm:p-5 md:p-6 shadow-[0_2px_12px_rgba(20,20,20,0.04)] border relative animate-fade-in transition-all duration-300 ${baseBgClass}`;

  return (
    <section className="py-2 sm:py-3.5 relative mb-3 sm:mb-5">
      <div className="w-full max-w-[90rem] mx-auto px-3.5 sm:px-6 md:px-8 relative z-10">
        <div className={containerClasses} style={customBgStyle}>
          <SectionHeader section={section} isDarkBg={isDarkBg} />

          {products.length === 0 && !isLoading ? (
            <p
              className={`font-medium text-center py-6 text-xs ${
                isDarkBg ? "text-[#D6D3D1]" : "text-[#78716C]"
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
