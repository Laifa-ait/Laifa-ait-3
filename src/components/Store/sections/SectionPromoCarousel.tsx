import React, { useState, useEffect } from "react";
import {
  CustomPageSection, PromoCarouselSettings, CustomPageTheme, PromoCarouselStyleVariant,
} from "../../../domains/seller/customPage.types";
import {
  buildSectionContainerStyle, resolveBorderRadiusClass, resolveShadowClass,
  resolveAnimationClass, resolveContainerWidthClass, SectionDividerRenderer,
} from "./sectionStyleHelper";
import { ChevronLeft, ChevronRight, Pause, Play, Sparkles } from "lucide-react";
import { useReducedMotion } from "motion/react";
import { useStudioStore } from "../../../pages/Seller/StoreBuilder/store/useStudioStore";
import { PromoCarouselSlideRenderer } from "./PromoCarouselSlideRenderer";
import type { StudioViewportDevice } from "./responsiveInheritanceHelper";
import { resolvePromoCarouselColors, resolvePromoEffectivePosition } from "./promoCarouselStyleUtils";
import { usePuckOverlayPortal } from "./usePuckOverlayPortal";

interface SectionPromoCarouselProps {
  section: CustomPageSection<"promo_carousel">;
  theme: CustomPageTheme;
  isEditable?: boolean;
  isSelected?: boolean;
  onSelect?: () => void;
  previewViewport?: StudioViewportDevice;
}

const HEIGHT_CLASS_MAP: Record<string, string> = {
  sm: "h-56 @3xl/store:h-64 @5xl/store:h-72",
  md: "h-64 @3xl/store:h-80 @5xl/store:h-96",
  lg: "h-72 @3xl/store:h-96 @5xl/store:h-[440px]",
  xl: "h-80 @3xl/store:h-[420px] @5xl/store:h-[520px]",
};

export const SectionPromoCarousel: React.FC<SectionPromoCarouselProps> = ({
  section, theme, isEditable, isSelected, onSelect, previewViewport = "desktop",
}) => {
  const settings: PromoCarouselSettings = section.settings;
  const styles = section.styles || {};
  const slides = Array.isArray(settings.slides) ? settings.slides : [];
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const prefersReducedMotion = useReducedMotion();

  const activeSubElement = useStudioStore((s) =>
    isEditable && s.selectedSectionId === section.id ? s.selectedSubElement : null
  );
  const selectSection = useStudioStore((s) => s.selectSection);
  const isStudioSlideFocused = Boolean(isEditable && activeSubElement?.startsWith("slide-"));
  const slideSwitcherRef = usePuckOverlayPortal<HTMLDivElement>(Boolean(isEditable && isSelected), true);
  const controlsOverlayRef = usePuckOverlayPortal<HTMLDivElement>(Boolean(isEditable), true);

  useEffect(() => {
    if (settings.autoplay === false || slides.length <= 1 || isStudioSlideFocused || isPaused || prefersReducedMotion) return;
    const safeSec = Math.max(1, Number(settings.intervalSec) || 5);
    const interval = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % slides.length);
    }, safeSec * 1000);
    return () => clearInterval(interval);
  }, [slides.length, settings.autoplay, settings.intervalSec, isStudioSlideFocused, isPaused, prefersReducedMotion]);

  useEffect(() => {
    if (!activeSubElement?.startsWith("slide-")) return;
    const idx = parseInt(activeSubElement.replace("slide-", ""), 10);
    if (!Number.isNaN(idx) && idx >= 0 && idx < slides.length) setCurrentIndex(idx);
  }, [activeSubElement, slides.length]);

  const safeIdx = currentIndex < slides.length ? currentIndex : 0;
  const currentSlide = slides[safeIdx];
  const nextSlide = slides.length > 1 ? slides[(safeIdx + 1) % slides.length] : undefined;
  const carouselStyle: PromoCarouselStyleVariant = settings.carouselStyle || "editorial_luxury";
  const heightClass = HEIGHT_CLASS_MAP[settings.bannerHeight || "md"] || HEIGHT_CLASS_MAP.md;
  const overlayOpacity =
    typeof currentSlide?.overlayOpacity === "number"
      ? currentSlide.overlayOpacity
      : typeof settings.overlayOpacity === "number"
      ? settings.overlayOpacity
      : 45;

  const bannerPos = resolvePromoEffectivePosition(currentSlide, settings, previewViewport);
  const resolvedColors = resolvePromoCarouselColors(carouselStyle, styles, theme);

  const handleGoToSlide = (idx: number, e?: React.MouseEvent) => {
    e?.stopPropagation();
    setCurrentIndex(idx);
    if (isEditable) {
      onSelect?.();
      selectSection(section.id, `slide-${idx}`);
    }
  };

  const baseContainerStyle = buildSectionContainerStyle(styles, "transparent", "#FFFFFF", theme);
  const shadowClass = styles.shadowEnabled === false ? "" : resolveShadowClass(styles.shadow);
  const widthClass = resolveContainerWidthClass(styles.containerWidth);
  const showPause = settings.autoplay !== false;
  const showCounter = settings.showSlideCounter !== false;
  const showDots = settings.showDots !== false;
  const showLeftControls = showPause || showCounter || showDots;
  const showArrows = settings.showArrows !== false;

  if (!isEditable && slides.length === 0) return null;

  return (
    <div
      role="region"
      aria-roledescription="carousel"
      aria-label={section.title || "Bannières promotionnelles"}
      onClick={isEditable ? onSelect : undefined}
      style={baseContainerStyle}
      className={`relative overflow-hidden transition-shadow select-none ${resolveBorderRadiusClass(styles.borderRadius)} ${shadowClass} ${resolveAnimationClass(styles.animation)} ${
        isEditable && isSelected
          ? "ring-2 ring-[var(--studio-primary,#0F172A)] shadow-xl z-10"
          : isEditable
          ? "hover:ring-2 hover:ring-[var(--studio-focus,#2563EB)]/50 cursor-pointer"
          : ""
      }`}
    >
      <div data-testid="promo-carousel-width-frame" data-container-width={styles.containerWidth || "contained"} className={`w-full ${widthClass}`}>
        {slides.length === 0 ? (
          <div data-testid="promo-carousel-empty-state" className="p-10 text-center bg-[var(--store-canvas,#F1F5F9)] rounded-2xl text-[var(--store-muted-text,#475569)] text-xs font-semibold flex flex-col items-center gap-2">
            <Sparkles className="w-5 h-5 text-[var(--store-primary,#0F172A)]" />
            <span>Aucune diapositive configurée. Ouvrez l&apos;onglet Réglages pour ajouter vos offres.</span>
          </div>
        ) : (
          <div
            style={baseContainerStyle.borderRadius ? { borderRadius: baseContainerStyle.borderRadius } : undefined}
            className={`relative w-full overflow-hidden ${resolveBorderRadiusClass(styles.borderRadius)}`}
          >
            {isEditable && isSelected && (
              <div ref={slideSwitcherRef} onClick={(e) => e.stopPropagation()} className="absolute top-3 start-3 z-20 flex flex-wrap items-center gap-1 p-1 rounded-xl bg-slate-950/80 backdrop-blur-md border border-white/20 shadow-lg max-w-[calc(100%-5rem)]">
                {slides.map((_, idx) => (
                  <button
                    key={idx} type="button" onClick={(e) => handleGoToSlide(idx, e)}
                    aria-current={idx === safeIdx ? "true" : undefined}
                    className={`px-2 py-0.5 rounded-lg text-[10px] font-extrabold transition-colors cursor-pointer ${
                      idx === safeIdx ? "bg-[var(--studio-focus,#2563EB)] text-white shadow-2xs" : "text-white/75 hover:text-white hover:bg-white/10"
                    }`}
                  >
                    Slide {idx + 1}
                  </button>
                ))}
              </div>
            )}

            <PromoCarouselSlideRenderer
              slide={currentSlide} nextSlide={nextSlide} slideIndex={safeIdx} totalSlides={slides.length}
              carouselStyle={carouselStyle} heightClass={heightClass} overlayOpacity={overlayOpacity}
              globalPosition={bannerPos} styles={styles} theme={theme} viewport={previewViewport}
              isEditable={isEditable}
              onFocusSlide={() => { if (!isEditable) return; onSelect?.(); selectSection(section.id, `slide-${safeIdx}`); }}
              onNextSlide={() => handleGoToSlide((safeIdx + 1) % slides.length)}
            />

            {slides.length > 1 && (showLeftControls || showArrows) && (
              <div ref={controlsOverlayRef} onClick={(e) => e.stopPropagation()} className="absolute bottom-3.5 start-4 end-4 z-20 flex items-center justify-between gap-3 pointer-events-none">
                {showLeftControls ? (
                  <div data-testid="promo-carousel-indicator-pill" className="pointer-events-auto flex items-center gap-2 px-3 py-1 rounded-full bg-slate-950/65 backdrop-blur-md border border-white/15">
                    {showPause && (
                      <button
                        type="button" data-testid="promo-carousel-pause-btn"
                        aria-label={isPaused ? "Reprendre le carrousel" : "Mettre en pause le carrousel"}
                        aria-pressed={isPaused}
                        onClick={() => setIsPaused((p) => !p)}
                        className={`min-w-[24px] min-h-[24px] flex items-center justify-center text-white/90 hover:text-white cursor-pointer ${showCounter || showDots ? "pe-1.5 border-e border-white/20" : ""}`}
                      >
                        {isPaused ? <Play className="w-3 h-3" /> : <Pause className="w-3 h-3" />}
                      </button>
                    )}
                    {showCounter && (
                      <span data-testid="promo-carousel-counter" className={`text-[10px] font-mono tabular-nums font-extrabold text-white/90 ${showDots ? "pe-1.5 border-e border-white/20" : ""}`}>
                        {String(safeIdx + 1).padStart(2, "0")}/{String(slides.length).padStart(2, "0")}
                      </span>
                    )}
                    {showDots && (
                      <div data-testid="promo-carousel-dots" className="flex items-center gap-1">
                        {slides.map((_, idx) => (
                          <button
                            key={idx} type="button" aria-label={`Aller à la diapositive ${idx + 1}`}
                            aria-current={idx === safeIdx ? "true" : undefined}
                            onClick={(e) => handleGoToSlide(idx, e)}
                            style={idx === safeIdx ? { backgroundColor: resolvedColors.accentColor } : undefined}
                            className={`h-2.5 rounded-full transition-[width,background-color] cursor-pointer ${idx === safeIdx ? "w-6" : "w-2.5 bg-white/55 hover:bg-white"}`}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                ) : <div />}

                {showArrows && (
                  <div className="pointer-events-auto flex items-center gap-1.5">
                    <button
                      type="button" aria-label="Diapositive précédente"
                      onClick={(e) => handleGoToSlide((safeIdx - 1 + slides.length) % slides.length, e)}
                      className="w-9 h-9 rounded-full bg-slate-950/75 hover:bg-slate-950 text-white border border-white/20 flex items-center justify-center shadow-md cursor-pointer transition-transform active:scale-95"
                    >
                      <ChevronLeft className="w-4 h-4 @3xl/store:w-5 @3xl/store:h-5 rtl:rotate-180" />
                    </button>
                    <button
                      type="button" aria-label="Diapositive suivante"
                      onClick={(e) => handleGoToSlide((safeIdx + 1) % slides.length, e)}
                      className="w-9 h-9 rounded-full bg-slate-950/75 hover:bg-slate-950 text-white border border-white/20 flex items-center justify-center shadow-md cursor-pointer transition-transform active:scale-95"
                    >
                      <ChevronRight className="w-4 h-4 @3xl/store:w-5 @3xl/store:h-5 rtl:rotate-180" />
                    </button>
                  </div>
                )}
              </div>
            )}

            {carouselStyle === "editorial_luxury" && slides.length > 1 && (
              <div data-testid="promo-carousel-progress-bar" className="absolute bottom-0 inset-x-0 h-[3px] bg-white/20 z-20 pointer-events-none">
                <div
                  className={prefersReducedMotion ? "h-full" : "h-full transition-[width] duration-500"}
                  style={{ width: `${((safeIdx + 1) / slides.length) * 100}%`, backgroundColor: resolvedColors.accentColor }}
                />
              </div>
            )}
          </div>
        )}
      </div>
      <SectionDividerRenderer divider={styles.divider} color={styles.dividerColor} theme={theme} />
    </div>
  );
};
