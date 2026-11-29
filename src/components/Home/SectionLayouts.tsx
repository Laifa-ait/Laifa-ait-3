import React, { useRef, useState, useEffect, useCallback } from "react";
import { ChevronLeft, ChevronRight, Zap } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Product } from "../../domains/product/product.types";
import { ProductCard } from "../Product/ProductCard";
import { MobileSwipeIndicator } from "../ui/MobileSwipeIndicator";

interface SectionLayoutProps {
  products: Product[];
  isLoading: boolean;
  hasMore: boolean;
  loadMore: () => Promise<void>;
  cardStyle?: string;
  styleVariant?: string;
  limit?: number;
}

export const CarouselLayout: React.FC<SectionLayoutProps> = ({
  products,
  isLoading,
  hasMore,
  loadMore,
  cardStyle,
  styleVariant = "clean",
  limit = 8,
}) => {
  const { t, i18n } = useTranslation();
  const isRTL = i18n.dir() === "rtl" || i18n.language?.startsWith("ar");
  const containerRef = useRef<HTMLDivElement>(null);
  const [showLeftArrow, setShowLeftArrow] = useState(false);
  const [showRightArrow, setShowRightArrow] = useState(true);

  const scroll = (direction: "left" | "right") => {
    if (containerRef.current) {
      const { scrollLeft, clientWidth } = containerRef.current;
      const scrollAmount = clientWidth * 0.75;
      const actualDir = isRTL ? (direction === "left" ? "right" : "left") : direction;
      containerRef.current.scrollTo({
        left: actualDir === "left" ? scrollLeft - scrollAmount : scrollLeft + scrollAmount,
        behavior: "smooth",
      });
    }
  };

  const handleScroll = useCallback(() => {
    if (containerRef.current) {
      const { scrollLeft, scrollWidth, clientWidth } = containerRef.current;
      const absScroll = Math.abs(scrollLeft);
      setShowLeftArrow(absScroll > 10);
      setShowRightArrow(absScroll + clientWidth < scrollWidth - 10);
    }
  }, []);

  useEffect(() => {
    const el = containerRef.current;
    if (el) {
      el.addEventListener("scroll", handleScroll, { passive: true });
      handleScroll();
      return () => el.removeEventListener("scroll", handleScroll);
    }
  }, [handleScroll, products]);

  if (isLoading && products.length === 0) {
    return (
      <div className="flex gap-2.5 sm:gap-3.5 overflow-x-auto pb-3 no-scrollbar">
        {[...Array(limit)].map((_, i) => (
          <div
            key={i}
            className="w-[152px] sm:w-[192px] md:w-[208px] lg:w-[216px] shrink-0 aspect-[4/5] bg-[#F1EFEA] rounded-xl sm:rounded-2xl animate-pulse"
          />
        ))}
      </div>
    );
  }

  return (
    <div className="relative group/carousel">
      {showLeftArrow && (
        <button
          type="button"
          onClick={() => scroll("left")}
          className="absolute -start-3 sm:-start-5 top-1/2 -translate-y-1/2 z-30 w-10 h-10 rounded-xl bg-white text-[#141414] border border-[#E5E2DC] flex items-center justify-center hover:bg-[#141414] hover:text-white hover:border-[#141414] active:scale-95 transition-colors duration-200 shadow-md md:flex hidden cursor-pointer"
          aria-label={t("common.previous")}
        >
          <ChevronLeft className={`w-5 h-5 ${isRTL ? "rotate-180" : ""}`} />
        </button>
      )}

      <div
        ref={containerRef}
        className="flex gap-2.5 sm:gap-3.5 overflow-x-auto pb-3 no-scrollbar snap-x snap-mandatory flex-nowrap"
      >
        {products.map((product, i) => (
          <div
            key={`${product.id}-${i}`}
            className="w-[152px] sm:w-[192px] md:w-[208px] lg:w-[216px] shrink-0 snap-start"
          >
            <ProductCard
              product={product}
              index={i}
              sectionStyle={cardStyle}
              styleVariant={styleVariant}
            />
          </div>
        ))}

        {hasMore && (
          <div className="shrink-0 flex items-center justify-center px-3">
            <button
              type="button"
              onClick={loadMore}
              className="px-4 py-2.5 rounded-xl bg-white hover:bg-[#141414] text-[#141414] hover:text-white text-xs font-semibold transition-colors duration-200 cursor-pointer whitespace-nowrap border border-[#E5E2DC] hover:border-[#141414] shadow-2xs"
            >
              {t("home.sections.load_more")}
            </button>
          </div>
        )}
      </div>

      {showRightArrow && (
        <button
          type="button"
          onClick={() => scroll("right")}
          className="absolute -end-3 sm:-end-5 top-1/2 -translate-y-1/2 z-30 w-10 h-10 rounded-xl bg-white text-[#141414] border border-[#E5E2DC] flex items-center justify-center hover:bg-[#141414] hover:text-white hover:border-[#141414] active:scale-95 transition-colors duration-200 shadow-md md:flex hidden cursor-pointer"
          aria-label={t("common.next")}
        >
          <ChevronRight className={`w-5 h-5 ${isRTL ? "rotate-180" : ""}`} />
        </button>
      )}

      <MobileSwipeIndicator className="-mt-1.5 mb-0.5" />
    </div>
  );
};

export const StandardGridLayout: React.FC<SectionLayoutProps> = ({
  products,
  isLoading,
  hasMore,
  loadMore,
  cardStyle,
  styleVariant = "clean",
  limit = 8,
}) => {
  const { t } = useTranslation();

  if (isLoading && products.length === 0) {
    return (
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2.5 sm:gap-3.5">
        {[...Array(limit)].map((_, i) => (
          <div key={i} className="aspect-[4/5] bg-[#F1EFEA] rounded-xl sm:rounded-2xl animate-pulse" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2.5 sm:gap-3.5">
        {products.map((product, i) => (
          <div key={`${product.id}-${i}`}>
            <ProductCard
              product={product}
              index={i}
              sectionStyle={cardStyle}
              styleVariant={styleVariant}
            />
          </div>
        ))}
      </div>

      {hasMore && (
        <div className="text-center pt-2">
          <button
            type="button"
            onClick={loadMore}
            className="px-6 py-2.5 rounded-xl bg-white hover:bg-[#141414] text-[#141414] hover:text-white border border-[#E5E2DC] hover:border-[#141414] shadow-2xs text-xs font-semibold transition-colors duration-200 cursor-pointer"
          >
            {t("home.sections.see_more_products")}
          </button>
        </div>
      )}
    </div>
  );
};

export const BentoHeroLayout: React.FC<SectionLayoutProps> = ({
  products,
  isLoading,
  cardStyle,
  styleVariant = "clean",
  limit = 6,
}) => {
  const { t } = useTranslation();

  if (isLoading && products.length === 0) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
        <div className="md:col-span-1 aspect-[4/5] bg-[#F1EFEA] rounded-xl sm:rounded-2xl animate-pulse" />
        <div className="md:col-span-2 grid grid-cols-2 gap-2.5">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="aspect-[4/5] bg-[#F1EFEA] rounded-xl sm:rounded-2xl animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  if (products.length === 0) return null;
  const [heroProduct, ...secondaryProducts] = products;

  return (
    <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5 sm:gap-4">
      {heroProduct && (
        <div className="md:col-span-5 flex flex-col">
          <div className="relative h-full">
            <span className="absolute top-3 start-3 z-30 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider bg-[#141414]/90 text-[#FDA4AF] shadow-sm">
              <Zap className="w-3 h-3 fill-[#FDA4AF] text-[#FDA4AF]" />{" "}
              {t("home.sections.featured_lead")}
            </span>
            <ProductCard
              product={heroProduct}
              index={0}
              sectionStyle={cardStyle}
              styleVariant={styleVariant}
              variant="premium_immersive"
            />
          </div>
        </div>
      )}

      <div className="md:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-3">
        {secondaryProducts.slice(0, limit - 1).map((p, i) => (
          <div key={p.id}>
            <ProductCard
              product={p}
              index={i + 1}
              sectionStyle={cardStyle}
              styleVariant={styleVariant}
            />
          </div>
        ))}
      </div>
    </div>
  );
};
