import React, { useEffect, useCallback, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { X, ChevronLeft, ChevronRight, Share2, Loader2 } from 'lucide-react';
import { safeLogger } from "../../utils/logger";

const LOCAL_FALLBACK_IMAGE = '/images/immo-property-placeholder.svg';

interface ImageGalleryLightboxProps {
  isOpen: boolean;
  onClose: () => void;
  images: string[];
  currentIndex: number;
  onIndexChange: (index: number) => void;
  title: string;
}

export const ImageGalleryLightbox: React.FC<ImageGalleryLightboxProps> = ({
  isOpen,
  onClose,
  images,
  currentIndex,
  onIndexChange,
  title,
}) => {
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const touchStartXRef = useRef<number | null>(null);
  const [failedIndices, setFailedIndices] = useState<Record<number, boolean>>({});
  const [isImgLoaded, setIsImgLoaded] = useState(false);

  const safeIndex = images.length > 0 ? Math.min(Math.max(currentIndex, 0), images.length - 1) : 0;
  const activeSrc = failedIndices[safeIndex] ? LOCAL_FALLBACK_IMAGE : images[safeIndex] || LOCAL_FALLBACK_IMAGE;

  useEffect(() => {
    setIsImgLoaded(false);
  }, [activeSrc, isOpen]);

  const handlePrev = useCallback(() => {
    if (images.length <= 1) return;
    onIndexChange((safeIndex - 1 + images.length) % images.length);
  }, [safeIndex, images.length, onIndexChange]);

  const handleNext = useCallback(() => {
    if (images.length <= 1) return;
    onIndexChange((safeIndex + 1) % images.length);
  }, [safeIndex, images.length, onIndexChange]);

  useEffect(() => {
    if (!isOpen) return;

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeBtnRef.current?.focus();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handlePrev();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        handleNext();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = originalOverflow;
    };
  }, [isOpen, handleNext, handlePrev, onClose]);

  if (!isOpen || images.length === 0) return null;

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartXRef.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartXRef.current === null || images.length <= 1) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartXRef.current;
    const delta = endX - touchStartXRef.current;
    touchStartXRef.current = null;
    if (Math.abs(delta) > 45) {
      if (delta > 0) handlePrev();
      else handleNext();
    }
  };

  const handleShare = () => {
    if (navigator.share) {
      navigator.share({ title, url: window.location.href }).catch((err: unknown) => {
        if (err instanceof Error && err.name !== 'AbortError') {
          safeLogger.warn('[OlmaImmo Share] Share error:', { detail: err.message });
        }
      });
    }
  };

  const lightboxNode = (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Galerie photos de l'annonce : ${title}`}
      className="fixed inset-0 h-dvh w-screen z-[100] bg-[#060C18]/96 backdrop-blur-md flex flex-col justify-between p-4 sm:p-6 overflow-hidden select-none"
      onClick={onClose}
    >
      {/* Top Header Controls */}
      <div
        className="flex items-center justify-between gap-3 text-white shrink-0 z-20"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="min-w-0">
          <h3 className="text-sm sm:text-base font-bold text-white truncate">{title}</h3>
          <span className="text-xs text-slate-300 font-medium tabular-nums">
            Photo {safeIndex + 1} sur {images.length}
          </span>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            aria-label="Partager cette photo"
            onClick={handleShare}
            className="w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1565F6]"
            title="Partager"
          >
            <Share2 className="w-5 h-5" />
          </button>
          <button
            ref={closeBtnRef}
            type="button"
            aria-label="Fermer la galerie photo (Échap)"
            onClick={onClose}
            className="w-11 h-11 rounded-full bg-white/15 hover:bg-white/25 text-white transition-colors cursor-pointer flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1565F6]"
            title="Fermer (Échap)"
          >
            <X className="w-6 h-6" />
          </button>
        </div>
      </div>

      {/* Main Centered Image Stage */}
      <div
        className="relative flex-1 min-h-0 w-full flex items-center justify-center py-3 sm:py-5 overflow-hidden"
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        {images.length > 1 && (
          <button
            type="button"
            aria-label="Photo précédente"
            onClick={(e) => {
              e.stopPropagation();
              handlePrev();
            }}
            className="absolute start-1 sm:start-4 z-20 w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-black/55 hover:bg-black/80 text-white transition-[background-color,transform] duration-150 cursor-pointer border border-white/20 active:scale-95 flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1565F6]"
            title="Photo précédente"
          >
            <ChevronLeft className="w-6 h-6" />
          </button>
        )}

        <div
          className="relative w-full h-full flex items-center justify-center px-1 sm:px-14"
          onClick={(e) => e.stopPropagation()}
        >
          {!isImgLoaded && (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <Loader2 className="w-7 h-7 text-white/70 animate-spin" />
            </div>
          )}
          <img
            key={`${safeIndex}-${activeSrc}`}
            loading="eager"
            decoding="async"
            referrerPolicy="no-referrer"
            src={activeSrc}
            alt={`${title} - Photo ${safeIndex + 1}`}
            onLoad={() => setIsImgLoaded(true)}
            onError={() => {
              setIsImgLoaded(true);
              if (!failedIndices[safeIndex]) {
                setFailedIndices((prev) => ({ ...prev, [safeIndex]: true }));
              }
            }}
            className={`max-h-full max-w-full w-auto h-auto object-contain rounded-2xl shadow-2xl transition-opacity duration-200 ${
              isImgLoaded ? 'opacity-100' : 'opacity-0'
            }`}
          />
        </div>

        {images.length > 1 && (
          <button
            type="button"
            aria-label="Photo suivante"
            onClick={(e) => {
              e.stopPropagation();
              handleNext();
            }}
            className="absolute end-1 sm:end-4 z-20 w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-black/55 hover:bg-black/80 text-white transition-[background-color,transform] duration-150 cursor-pointer border border-white/20 active:scale-95 flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1565F6]"
            title="Photo suivante"
          >
            <ChevronRight className="w-6 h-6" />
          </button>
        )}
      </div>

      {/* Bottom Thumbnail Navigation Bar */}
      {images.length > 1 && (
        <div
          className="flex items-center justify-center gap-2 overflow-x-auto py-2 no-scrollbar shrink-0 z-20 max-w-4xl mx-auto w-full"
          onClick={(e) => e.stopPropagation()}
        >
          {images.map((img, idx) => (
            <button
              key={`${idx}-${img}`}
              type="button"
              aria-label={`Aller à la photo ${idx + 1}`}
              onClick={() => onIndexChange(idx)}
              className={`relative w-16 h-12 rounded-xl overflow-hidden shrink-0 border-2 transition-[transform,opacity,border-color] duration-150 cursor-pointer min-w-[44px] min-h-[44px] bg-slate-900 ${
                safeIndex === idx
                  ? 'border-[#1565F6] scale-105 ring-2 ring-[#1565F6]/50 opacity-100'
                  : 'border-white/15 opacity-55 hover:opacity-95'
              }`}
            >
              <img
                loading="eager"
                decoding="async"
                referrerPolicy="no-referrer"
                src={failedIndices[idx] ? LOCAL_FALLBACK_IMAGE : img}
                alt={`Miniature ${idx + 1}`}
                onError={() => {
                  if (!failedIndices[idx]) {
                    setFailedIndices((prev) => ({ ...prev, [idx]: true }));
                  }
                }}
                className="w-full h-full object-cover object-center"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(lightboxNode, document.body) : lightboxNode;
};
