import React, { useState, useEffect } from "react";
import { ArrowUpRight, Clock } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Banner } from "../../domains/home/homepage.types";
import { getOptimizedImageUrl } from "../../utils/imageUtils";
import defaultHeroImg from "../../assets/images/olmart_hero_flagship_1795059554378.jpg";

interface BentoHeroSlideProps {
  banner: Banner;
  index: number;
  totalBanners: number;
  onBannerClick: (banner: Banner) => void;
  lang: string;
}

const SHADOW_MAP: Record<string, string> = {
  none: "",
  soft: "shadow-[0_4px_12px_rgba(31,41,55,0.08)]",
  medium: "shadow-[0_8px_20px_rgba(31,41,55,0.12)]",
  strong: "shadow-[0_12px_28px_rgba(31,41,55,0.18)]",
  glow: "shadow-[0_0_28px_rgba(217,30,73,0.22)] ring-1 ring-[#D91E49]/30",
};

export const BentoHeroSlide: React.FC<BentoHeroSlideProps> = ({
  banner,
  index,
  totalBanners,
  onBannerClick,
  lang,
}) => {
  const { t } = useTranslation();

  const getTranslatedValue = (b: Banner, key: "title" | "subtitle" | "button_text"): string => {
    const cleanLang = (lang || "fr").split("-")[0] as "fr" | "ar" | "en";
    const langBlock = b.translations?.[cleanLang];
    if (langBlock?.[key]) return langBlock[key] || "";

    const flatKey = `${key}_${cleanLang}` as keyof Banner;
    const flatVal = b[flatKey];
    if (typeof flatVal === "string" && flatVal) return flatVal;

    const rawVal =
      (key === "title"
        ? b.title || b.name
        : key === "subtitle"
        ? b.subtitle
        : b.button_text || b.ctaText || b.buttonText) || "";
    return rawVal ? t(rawVal, rawVal) : "";
  };

  const title = getTranslatedValue(banner, "title");
  const subtitle = getTranslatedValue(banner, "subtitle");
  const buttonText = getTranslatedValue(banner, "button_text");

  const rawDesktop = banner.desktop_image || banner.desktopImage || banner.imageUrl;
  const desktopImageUrl = rawDesktop ? getOptimizedImageUrl(rawDesktop, 1400, title) : defaultHeroImg;
  const rawMobile = banner.mobile_image || banner.mobileImageUrl || rawDesktop;
  const mobileImageUrl = rawMobile ? getOptimizedImageUrl(rawMobile, 800, title) : defaultHeroImg;

  const [imgError, setImgError] = useState(false);
  useEffect(() => {
    setImgError(false);
  }, [desktopImageUrl, mobileImageUrl]);

  const hasCustomButtonColor = Boolean(banner.btn_bg_color);
  const hasContent = Boolean(title || subtitle || buttonText || banner.badge || banner.discount_label);

  const marginPx = banner.image_margin ?? 0;
  const bgColor = banner.bg_color || "#E8ECF2";
  const imageFit = banner.image_fit || "cover";
  const imagePosition = banner.image_position || "center";
  const overlayOpacity = Math.min(banner.overlay_opacity ?? 52, 68);
  const overlayColor = banner.overlay_color && banner.overlay_color !== "#141414" && banner.overlay_color !== "#000000"
    ? banner.overlay_color
    : "#1F2937";
  const shadowClass = SHADOW_MAP[banner.shadow_intensity || "none"] || "";

  const alignClass =
    banner.text_align === "center"
      ? "items-center text-center mx-auto"
      : banner.text_align === "right"
      ? "items-end text-end ms-auto"
      : "items-start text-start";

  const posClass =
    banner.content_position === "top"
      ? "justify-start"
      : banner.content_position === "center"
      ? "justify-center"
      : "justify-end";

  return (
    <div
      key={banner.id || index}
      onClick={() => onBannerClick(banner)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onBannerClick(banner);
        }
      }}
      className="h-full flex-shrink-0 relative overflow-hidden flex items-center cursor-pointer select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D91E49]"
      style={{
        width: `${100 / totalBanners}%`,
        backgroundColor: bgColor,
        padding: marginPx > 0 ? `${marginPx}px` : undefined,
      }}
    >
      <div
        className={`relative w-full h-full overflow-hidden ${
          marginPx > 0 ? "rounded-xl" : ""
        } ${shadowClass}`}
      >
        <picture className="absolute inset-0 w-full h-full">
          {!imgError && mobileImageUrl && mobileImageUrl !== desktopImageUrl && (
            <source media="(max-width: 640px)" srcSet={mobileImageUrl} />
          )}
          <img
            loading={index === 0 ? "eager" : "lazy"}
            fetchPriority={index === 0 ? "high" : "low"}
            decoding="async"
            src={imgError ? defaultHeroImg : desktopImageUrl || defaultHeroImg}
            alt={title || t("home.hero.banner_alt")}
            style={{ objectFit: imageFit, objectPosition: imagePosition }}
            className="w-full h-full"
            referrerPolicy="no-referrer"
            onError={(e) => {
              if (!imgError) setImgError(true);
              if (e.currentTarget.src !== defaultHeroImg) {
                e.currentTarget.src = defaultHeroImg;
              }
            }}
          />
        </picture>

        {hasContent && overlayOpacity > 0 && (
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background: `linear-gradient(95deg, ${overlayColor}CC 0%, ${overlayColor}7A 45%, transparent 82%), linear-gradient(to top, ${overlayColor}99 0%, transparent 55%)`,
              opacity: overlayOpacity / 100,
            }}
          />
        )}

        {banner.discount_label && (
          <div className="absolute top-2.5 end-2.5 sm:top-4 sm:end-4 z-20 px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-md bg-[#D91E49] text-white text-[10px] sm:text-xs font-semibold font-mono tabular-nums">
            {t(banner.discount_label, banner.discount_label)}
          </div>
        )}

        {banner.show_countdown && (
          <div className="absolute top-2.5 start-2.5 sm:top-4 sm:start-4 z-20 px-2 py-1 sm:px-2.5 rounded-md bg-white/92 backdrop-blur-md border border-[#FECDD3] text-[#D91E49] text-[10px] sm:text-[11px] font-mono tabular-nums font-semibold flex items-center gap-1">
            <Clock className="w-3 h-3" />
            <span>{t("home.flash.badge")}</span>
          </div>
        )}

        {hasContent && (
          <div
            className={`absolute inset-0 p-4 sm:p-7 lg:p-10 flex flex-col ${posClass} ${alignClass} z-10 max-w-[92%] sm:max-w-[72%] md:max-w-[56%]`}
          >
            {banner.badge && (
              <div
                style={{ color: banner.badge_color || "#FFE4E8" }}
                className="inline-flex items-center gap-1.5 text-[10px] sm:text-xs font-semibold mb-1 sm:mb-2"
              >
                <span>{t("home.hero.prestige_tag")}</span>
                <span aria-hidden="true" className="opacity-70">·</span>
                <span>{t(banner.badge, banner.badge)}</span>
              </div>
            )}

            {title && (
              <h2
                className="text-lg sm:text-3xl lg:text-4xl font-sans font-bold tracking-tight mb-1 sm:mb-2 leading-tight text-balance line-clamp-2"
                style={{ color: banner.title_color || "#FFFFFF" }}
              >
                {title}
              </h2>
            )}

            {subtitle && (
              <p
                className="text-xs sm:text-sm font-normal mb-2.5 sm:mb-4 max-w-md leading-snug sm:leading-relaxed text-white/90 line-clamp-2"
                style={{ color: banner.subtitle_color || undefined }}
              >
                {subtitle}
              </p>
            )}

            <div className="pt-0.5 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onBannerClick(banner);
                }}
                style={
                  hasCustomButtonColor
                    ? {
                        backgroundColor: banner.btn_bg_color,
                        color: banner.btn_text_color || "#FFFFFF",
                      }
                    : undefined
                }
                className={`group inline-flex items-center gap-1.5 px-3.5 py-2 sm:px-5 sm:py-2.5 rounded-lg font-semibold text-xs sm:text-sm transition-colors duration-200 cursor-pointer border-none active:scale-[0.98] whitespace-nowrap ${
                  !hasCustomButtonColor
                    ? "bg-[#D91E49] hover:bg-[#B8163B] text-white"
                    : "hover:brightness-105"
                }`}
              >
                <span>{buttonText || t("home.hero.default_cta")}</span>
                <ArrowUpRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </button>

              {banner.secondary_button_text && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onBannerClick({
                      ...banner,
                      cta_link: banner.secondary_cta_link || "/shop",
                      redirect_type: "custom_url",
                    });
                  }}
                  className="hidden sm:inline-flex px-4 py-2.5 rounded-lg font-semibold text-xs sm:text-sm bg-white/90 hover:bg-white text-[#1F2937] border border-white/60 transition-colors duration-200 cursor-pointer whitespace-nowrap"
                >
                  {t(banner.secondary_button_text, banner.secondary_button_text)}
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
