import React, { useState, useEffect, useRef } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Banner } from "../../domains/home/homepage.types";
import { BentoHeroSlide } from "./BentoHeroSlide";
import defaultHeroImg from "../../assets/images/olmart_hero_flagship_1795059554378.jpg";

export const BentoHero: React.FC<{ banners: Banner[] }> = ({ banners }) => {
  const { i18n, t } = useTranslation();
  const navigate = useNavigate();
  const lang = (i18n.language || "fr").split("-")[0];
  const isRTL = lang === "ar" || i18n.dir() === "rtl";

  const [currentIndex, setCurrentIndex] = useState(0);
  const [touchStartX, setTouchStartX] = useState<number | null>(null);
  const [dragOffset, setDragOffset] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const DEFAULT_BANNERS: Banner[] = [
    {
      id: "default-hero-1",
      title: t("home.hero.default_title"),
      subtitle: t("home.hero.default_subtitle"),
      buttonText: t("home.hero.default_cta"),
      ctaLink: "/shop",
      imageUrl: defaultHeroImg,
      isActive: true,
    },
  ];

  const rawActiveBanners = (banners || []).filter(
    (b) => b.is_active !== false && b.isActive !== false
  );
  const activeBanners = rawActiveBanners.length > 0 ? rawActiveBanners : DEFAULT_BANNERS;

  useEffect(() => {
    if (activeBanners.length <= 1 || isPaused) return;
    const interval = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % activeBanners.length);
    }, 6500);
    return () => clearInterval(interval);
  }, [activeBanners.length, isPaused]);

  const handleNext = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    setCurrentIndex((prev) => (prev + 1) % activeBanners.length);
  };

  const handlePrev = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    setCurrentIndex((prev) => (prev - 1 + activeBanners.length) % activeBanners.length);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    setIsPaused(true);
    setTouchStartX(e.touches[0].clientX);
    setDragOffset(0);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (touchStartX === null) return;
    setDragOffset(e.touches[0].clientX - touchStartX);
  };

  const handleTouchEnd = () => {
    if (touchStartX === null) return;
    const width = containerRef.current?.offsetWidth || window.innerWidth;
    const threshold = width * 0.15;

    if (dragOffset > threshold) {
      if (isRTL) handleNext();
      else handlePrev();
    } else if (dragOffset < -threshold) {
      if (isRTL) handlePrev();
      else handleNext();
    }
    setTouchStartX(null);
    setDragOffset(0);
    setIsPaused(false);
  };

  const handleBannerClick = (b: Banner) => {
    const rType = b.redirect_type;
    if (rType === "category" && b.target_category) {
      navigate(`/shop?category=${encodeURIComponent(b.target_category)}`);
      return;
    }
    if (rType === "campaign" && b.id) {
      navigate(`/campaign/${b.id}`);
      return;
    }
    if (rType === "custom_url" && (b.cta_link || b.ctaLink)) {
      const target = b.cta_link || b.ctaLink || "/shop";
      if (target.startsWith("http")) window.location.href = target;
      else navigate(target);
      return;
    }
    if (b.cta_link || b.ctaLink) {
      navigate(b.cta_link || b.ctaLink || "/shop");
    } else if (b.tag_id) {
      navigate(`/tags/${b.tag_id}`);
    } else if (b.target_category) {
      navigate(`/shop?category=${encodeURIComponent(b.target_category)}`);
    } else {
      navigate("/shop");
    }
  };

  const width = containerRef.current?.offsetWidth || window.innerWidth;
  const dragPercent = width > 0 ? (dragOffset / width) * 100 : 0;
  const basePercent = isRTL ? currentIndex * 100 : -currentIndex * 100;
  const totalPercent = (basePercent + dragPercent) / activeBanners.length;

  return (
    <div
      ref={containerRef}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocus={() => setIsPaused(true)}
      onBlur={() => setIsPaused(false)}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      className="w-full min-h-[190px] h-[190px] sm:h-[290px] lg:h-[380px] xl:h-[420px] relative rounded-xl sm:rounded-2xl overflow-hidden group shadow-[0_1px_3px_rgba(31,41,55,0.06)] border border-[#E5E9F0] select-none touch-pan-y bg-gradient-to-br from-[#F0F2F6] via-[#E8ECF2] to-[#FFF1F3]"
    >
      <div
        className={`absolute inset-0 h-full flex flex-row will-change-transform ${
          touchStartX !== null ? "transition-none" : "transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
        }`}
        style={{
          width: `${activeBanners.length * 100}%`,
          transform: `translate3d(${totalPercent}%, 0, 0)`,
        }}
      >
        {activeBanners.map((banner, index) => (
          <BentoHeroSlide
            key={banner.id || index}
            banner={banner}
            index={index}
            totalBanners={activeBanners.length}
            onBannerClick={handleBannerClick}
            lang={lang}
          />
        ))}
      </div>

      {activeBanners.length > 1 && (
        <>
          <button
            type="button"
            onClick={handlePrev}
            aria-label={t("home.hero.prev_slide")}
            className="hidden md:flex absolute top-1/2 -translate-y-1/2 start-4 z-20 w-9 h-9 items-center justify-center rounded-xl bg-white/90 hover:bg-[#D91E49] text-[#1F2937] hover:text-white backdrop-blur-md border border-[#E5E9F0] hover:border-[#D91E49] shadow-[0_4px_12px_rgba(31,41,55,0.12)] transition-all opacity-0 group-hover:opacity-100 focus-visible:opacity-100 duration-200 cursor-pointer"
          >
            {isRTL ? <ChevronRight className="w-4.5 h-4.5" /> : <ChevronLeft className="w-4.5 h-4.5" />}
          </button>

          <button
            type="button"
            onClick={handleNext}
            aria-label={t("home.hero.next_slide")}
            className="hidden md:flex absolute top-1/2 -translate-y-1/2 end-4 z-20 w-9 h-9 items-center justify-center rounded-xl bg-white/90 hover:bg-[#D91E49] text-[#1F2937] hover:text-white backdrop-blur-md border border-[#E5E9F0] hover:border-[#D91E49] shadow-[0_4px_12px_rgba(31,41,55,0.12)] transition-all opacity-0 group-hover:opacity-100 focus-visible:opacity-100 duration-200 cursor-pointer"
          >
            {isRTL ? <ChevronLeft className="w-4.5 h-4.5" /> : <ChevronRight className="w-4.5 h-4.5" />}
          </button>
        </>
      )}

      {activeBanners.length > 1 && (
        <div
          className="absolute bottom-2.5 sm:bottom-4 end-3 sm:end-5 z-30 flex items-center gap-1 px-2 py-1 rounded-full bg-white/85 backdrop-blur-md border border-[#E5E9F0] shadow-[0_2px_8px_rgba(31,41,55,0.08)]"
          role="tablist"
          aria-label={t("home.hero.pagination", "Diapositives")}
        >
          {activeBanners.map((_, idx) => {
            const isActive = currentIndex === idx;
            return (
              <button
                key={idx}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={(e) => {
                  e.stopPropagation();
                  setCurrentIndex(idx);
                }}
                className="p-1 flex items-center justify-center bg-transparent border-none cursor-pointer"
                aria-label={t("home.hero.go_to_slide", { number: idx + 1 })}
              >
                <span
                  className={`block transition-all duration-300 rounded-full ${
                    isActive
                      ? "w-5 h-1.5 bg-[#D91E49]"
                      : "w-1.5 h-1.5 bg-[#94A3B8] hover:bg-[#475569]"
                  }`}
                />
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
