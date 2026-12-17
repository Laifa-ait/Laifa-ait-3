import React, { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Grid, ChevronLeft, ChevronRight } from 'lucide-react';

const LOCAL_FALLBACK_IMAGE = '/images/immo-property-placeholder.svg';

interface DetailGalleryProps {
  images: string[];
  title: string;
  selectedImageIndex: number;
  onSelectImage: (index: number) => void;
  onOpenLightbox: () => void;
}

export const DetailGallery: React.FC<DetailGalleryProps> = ({
  images,
  title,
  selectedImageIndex,
  onSelectImage,
  onOpenLightbox,
}) => {
  const { t } = useTranslation();
  const touchStartXRef = useRef<number | null>(null);
  const [failedIndices, setFailedIndices] = useState<Record<number, boolean>>({});

  const safeImages = images.length > 0 ? images : [LOCAL_FALLBACK_IMAGE];
  const activeIdx = Math.min(Math.max(selectedImageIndex, 0), safeImages.length - 1);

  const getSrc = (idx: number): string =>
    failedIndices[idx] ? LOCAL_FALLBACK_IMAGE : safeImages[idx] || LOCAL_FALLBACK_IMAGE;

  const markFailed = (idx: number) => {
    setFailedIndices((prev) => (prev[idx] ? prev : { ...prev, [idx]: true }));
  };

  const openAt = (idx: number) => {
    onSelectImage(idx);
    onOpenLightbox();
  };

  const handleKeyOpen = (e: React.KeyboardEvent, idx: number) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      openAt(idx);
    }
  };

  const handlePrev = (e: React.MouseEvent) => {
    e.stopPropagation();
    onSelectImage((activeIdx - 1 + safeImages.length) % safeImages.length);
  };

  const handleNext = (e: React.MouseEvent) => {
    e.stopPropagation();
    onSelectImage((activeIdx + 1) % safeImages.length);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartXRef.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartXRef.current === null || safeImages.length <= 1) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartXRef.current;
    const delta = endX - touchStartXRef.current;
    touchStartXRef.current = null;
    if (Math.abs(delta) > 40) {
      if (delta > 0) onSelectImage((activeIdx - 1 + safeImages.length) % safeImages.length);
      else onSelectImage((activeIdx + 1) % safeImages.length);
    }
  };

  const renderDesktopTile = (idx: number, extraClassName = '', showMoreOverlay = false) => (
    <div
      key={idx}
      role="button"
      tabIndex={0}
      aria-label={
        idx === 0
          ? t('immo_gallery_enlarge_main', 'Agrandir la photo principale : {{title}}', { title })
          : t('immo_gallery_enlarge_photo', 'Agrandir la photo {{num}}', { num: idx + 1 })
      }
      onClick={() => openAt(idx)}
      onKeyDown={(e) => handleKeyOpen(e, idx)}
      className={`relative w-full h-full min-h-0 bg-[#E8EFF8] group cursor-pointer overflow-hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1565F6] ${extraClassName}`}
    >
      <img
        loading={idx === 0 ? 'eager' : 'lazy'}
        decoding="async"
        referrerPolicy="no-referrer"
        src={getSrc(idx)}
        alt={idx === 0 ? title : `${title} photo ${idx + 1}`}
        onError={() => markFailed(idx)}
        className="w-full h-full object-cover object-center group-hover:scale-[1.03] transition-transform duration-300"
      />
      <div className="absolute inset-0 bg-black/5 group-hover:bg-black/0 transition-colors pointer-events-none" />

      {showMoreOverlay && safeImages.length > 5 && (
        <div className="absolute inset-0 bg-[#081E42]/60 backdrop-blur-[2px] flex flex-col items-center justify-center text-white p-2 text-center">
          <Grid className="w-6 h-6 mb-1 text-[#93C5FD]" />
          <span className="font-bold text-sm sm:text-base tabular-nums">
            {t('immo_gallery_more_photos', '+{{count}} photos', { count: safeImages.length - 4 })}
          </span>
          <span className="text-xs text-slate-200">
            {t('immo_gallery_view_all', 'Voir tout')}
          </span>
        </div>
      )}
    </div>
  );

  return (
    <div className="space-y-3">
      {/* Desktop Adaptive Photo Grid (no duplicated cover photos) */}
      <div className="hidden md:block relative h-[400px] lg:h-[420px] rounded-[24px] overflow-hidden shadow-xs border border-[#E3EAF5] bg-[#E8EFF8]">
        {safeImages.length === 1 && renderDesktopTile(0)}
        {safeImages.length === 2 && (
          <div className="grid grid-cols-2 gap-2.5 h-full">{renderDesktopTile(0)}{renderDesktopTile(1)}</div>
        )}
        {safeImages.length === 3 && (
          <div className="grid grid-cols-3 gap-2.5 h-full">
            {renderDesktopTile(0, 'col-span-2')}
            <div className="grid grid-rows-2 gap-2.5 h-full min-h-0">{renderDesktopTile(1)}{renderDesktopTile(2)}</div>
          </div>
        )}
        {safeImages.length === 4 && (
          <div className="grid grid-cols-4 gap-2.5 h-full">
            {renderDesktopTile(0, 'col-span-2')}
            <div className="col-span-2 grid grid-cols-2 grid-rows-2 gap-2.5 h-full min-h-0">
              {renderDesktopTile(1)}{renderDesktopTile(2)}{renderDesktopTile(3, 'col-span-2')}
            </div>
          </div>
        )}
        {safeImages.length >= 5 && (
          <div className="grid grid-cols-4 gap-2.5 h-full">
            {renderDesktopTile(0, 'col-span-2')}
            <div className="col-span-2 grid grid-cols-2 grid-rows-2 gap-2.5 h-full min-h-0">
              {renderDesktopTile(1)}{renderDesktopTile(2)}{renderDesktopTile(3)}{renderDesktopTile(4, '', true)}
            </div>
          </div>
        )}

        {safeImages.length > 1 && (
          <button
            type="button"
            onClick={() => openAt(activeIdx)}
            className="absolute bottom-3.5 right-3.5 bg-white/95 hover:bg-white backdrop-blur-xs text-[#0B1A33] px-3.5 py-2 rounded-xl text-xs font-bold shadow-md flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <Grid className="w-3.5 h-3.5 text-[#1565F6]" />
            <span>{t('immo_gallery_view_all_count', 'Voir les {{count}} photos', { count: safeImages.length })}</span>
          </button>
        )}
      </div>

      {/* Mobile Image Carousel with Swipe & Controls */}
      <div
        className="md:hidden relative aspect-[16/10] w-full bg-[#E8EFF8] rounded-[22px] overflow-hidden shadow-xs border border-[#DCE5F2]"
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        <img
          loading="eager"
          decoding="async"
          referrerPolicy="no-referrer"
          src={getSrc(activeIdx)}
          alt={title}
          onClick={() => openAt(activeIdx)}
          onError={() => markFailed(activeIdx)}
          className="w-full h-full object-cover object-center cursor-pointer"
        />

        {safeImages.length > 1 && (
          <>
            <button
              type="button"
              aria-label={t('immo_gallery_prev', 'Photo précédente')}
              onClick={handlePrev}
              className="absolute left-2.5 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-[#081E42]/60 hover:bg-[#081E42]/80 text-white backdrop-blur-xs flex items-center justify-center cursor-pointer active:scale-95 transition-transform"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              aria-label={t('immo_gallery_next', 'Photo suivante')}
              onClick={handleNext}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-[#081E42]/60 hover:bg-[#081E42]/80 text-white backdrop-blur-xs flex items-center justify-center cursor-pointer active:scale-95 transition-transform"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </>
        )}

        <div className="absolute top-3 right-3 bg-[#081E42]/75 backdrop-blur-xs text-white text-xs font-bold px-2.5 py-1 rounded-full tabular-nums">
          {activeIdx + 1} / {safeImages.length}
        </div>

        <button
          type="button"
          onClick={() => openAt(activeIdx)}
          className="absolute bottom-3 right-3 bg-white/95 backdrop-blur-xs text-[#0B1A33] px-3 py-1.5 rounded-xl text-xs font-bold shadow-md flex items-center gap-1.5 cursor-pointer"
        >
          <Grid className="w-3.5 h-3.5 text-[#1565F6]" />
          <span>{t('immo_gallery_view_all_count', 'Voir les {{count}} photos', { count: safeImages.length })}</span>
        </button>
      </div>

      {/* Mobile Thumbnail Strip */}
      {safeImages.length > 1 && (
        <div className="md:hidden flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
          {safeImages.map((_, idx) => (
            <button
              key={idx}
              type="button"
              aria-label={t('immo_gallery_thumbnail_alt', 'Miniature {{num}}', { num: idx + 1 })}
              onClick={() => onSelectImage(idx)}
              className={`w-16 h-12 rounded-xl overflow-hidden shrink-0 border-2 bg-[#E8EFF8] transition-[border-color,opacity] duration-150 cursor-pointer ${
                activeIdx === idx
                  ? 'border-[#1565F6] ring-2 ring-[#1565F6]/20 opacity-100'
                  : 'border-transparent opacity-65 hover:opacity-100'
              }`}
            >
              <img
                loading="lazy"
                decoding="async"
                referrerPolicy="no-referrer"
                src={getSrc(idx)}
                alt={t('immo_gallery_thumbnail_alt', 'Miniature {{num}}', { num: idx + 1 })}
                onError={() => markFailed(idx)}
                className="w-full h-full object-cover object-center"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
