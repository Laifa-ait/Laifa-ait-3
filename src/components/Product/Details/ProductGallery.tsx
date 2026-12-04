import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Heart, Share2, ChevronLeft, ChevronRight, Package, Maximize2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { getOptimizedImageUrl } from "../../../utils/imageUtils";
import { ImageMagnifier } from "../ImageMagnifier";
import { ProductGalleryThumbnails } from "./ProductGalleryThumbnails";

interface GalleryProps {
  images: string[];
  selectedIndex: number;
  productName: string;
  onSelectImage: (index: number) => void;
  showVideo: boolean;
  setShowVideo: (show: boolean) => void;
  productVideoUrl?: string;
  onOpenLightbox: () => void;
  isWishlisted?: boolean;
  onToggleWishlist?: () => void;
  onShare?: () => void;
  discountPercent?: number | null;
}

export const ProductGallery: React.FC<GalleryProps> = ({
  images,
  selectedIndex,
  productName,
  onSelectImage,
  showVideo,
  setShowVideo,
  productVideoUrl,
  onOpenLightbox,
  isWishlisted,
  onToggleWishlist,
  onShare,
  discountPercent,
}) => {
  const { t } = useTranslation();
  const [failedUrls, setFailedUrls] = useState<Record<string, boolean>>({});

  const safeImages = images && images.length > 0 ? images : [];
  const activeUrl = safeImages[selectedIndex] || "";
  const isCurrentBroken = !activeUrl || Boolean(failedUrls[activeUrl]);
  const noImageLabel = t("product.details.no_image", { defaultValue: "Visuel produit" });

  useEffect(() => {
    setFailedUrls({});
  }, [images]);

  const markBroken = (url: string) => {
    if (!url) return;
    setFailedUrls((prev) => (prev[url] ? prev : { ...prev, [url]: true }));
  };

  const goPrev = () => {
    if (selectedIndex > 0) {
      onSelectImage(selectedIndex - 1);
      setShowVideo(false);
    }
  };

  const goNext = () => {
    if (selectedIndex < safeImages.length - 1) {
      onSelectImage(selectedIndex + 1);
      setShowVideo(false);
    }
  };

  const handleDragEnd = (_event: unknown, info: { offset: { x: number; y: number } }) => {
    if (info.offset.x < -45) goNext();
    else if (info.offset.x > 45) goPrev();
  };

  return (
    <div className="w-full space-y-3">
      <div
        onContextMenu={(e) => e.preventDefault()}
        className="relative w-full aspect-square sm:aspect-[4/5] bg-white rounded-2xl sm:rounded-3xl overflow-hidden border border-[#E7E3DC] shadow-[0_8px_30px_rgba(20,20,20,0.04)] select-none group"
      >
        {discountPercent && discountPercent > 0 && !showVideo ? (
          <div className="absolute top-3.5 start-3.5 z-20 px-2.5 py-1 rounded-lg bg-[#9F1239] text-white text-[11px] font-extrabold tracking-wide tabular-nums shadow-xs">
            -{discountPercent}%
          </div>
        ) : null}

        {(onToggleWishlist || onShare) && (
          <div className="absolute top-3.5 end-3.5 flex items-center gap-2 z-20">
            {onToggleWishlist && (
              <button
                type="button"
                onClick={onToggleWishlist}
                className={`w-10 h-10 rounded-full backdrop-blur-md border flex items-center justify-center transition-all active:scale-95 cursor-pointer shadow-xs ${
                  isWishlisted
                    ? "bg-[#FFF1F2] border-[#FECDD3] text-[#9F1239]"
                    : "bg-white/95 hover:bg-white border-[#E7E3DC] text-[#141414] hover:text-[#9F1239]"
                }`}
                aria-label="Ajouter aux favoris"
              >
                <Heart className={`w-4 h-4 ${isWishlisted ? "fill-[#9F1239]" : ""}`} />
              </button>
            )}
            {onShare && (
              <button
                type="button"
                onClick={onShare}
                className="w-10 h-10 rounded-full bg-white/95 hover:bg-white backdrop-blur-md border border-[#E7E3DC] text-[#141414] hover:text-[#9F1239] flex items-center justify-center transition-all active:scale-95 cursor-pointer shadow-xs"
                aria-label="Partager"
              >
                <Share2 className="w-4 h-4" />
              </button>
            )}
          </div>
        )}

        {showVideo && productVideoUrl ? (
          <div className="absolute inset-0 z-30 bg-[#141414] flex items-center justify-center">
            <video
              key={productVideoUrl}
              src={`/api/v1/proxy-video?url=${encodeURIComponent(productVideoUrl)}`}
              controls
              playsInline
              autoPlay
              muted
              loop
              preload="metadata"
              className="w-full h-full object-contain bg-[#141414]"
            />
            <button
              type="button"
              onClick={() => setShowVideo(false)}
              aria-label="Fermer la vidéo"
              className="absolute top-3.5 end-3.5 w-9 h-9 bg-black/70 hover:bg-black text-white rounded-full flex items-center justify-center transition-colors z-40 cursor-pointer"
            >
              ✕
            </button>
          </div>
        ) : null}

        {isCurrentBroken ? (
          <div className="w-full h-full flex flex-col items-center justify-center bg-[#F4F1EC] px-6 text-center">
            <div className="w-16 h-16 rounded-2xl bg-white border border-[#E7E3DC] flex items-center justify-center mb-3 shadow-xs">
              <Package className="w-7 h-7 text-[#63605B]" strokeWidth={1.5} />
            </div>
            <p className="text-xs font-semibold uppercase tracking-widest text-[#63605B]">
              {noImageLabel}
            </p>
          </div>
        ) : (
          <>
            <div className="hidden lg:flex w-full h-full bg-white items-center justify-center p-2">
              <ImageMagnifier
                src={getOptimizedImageUrl(activeUrl, 1200)}
                alt={productName}
                fallbackLabel={noImageLabel}
                className="w-full h-full rounded-2xl"
                imageClassName="w-full h-full object-contain object-center select-none pointer-events-none"
                onClick={onOpenLightbox}
              />
            </div>

            <div className="lg:hidden w-full h-full relative overflow-hidden flex items-center justify-center bg-white p-2">
              <AnimatePresence mode="wait">
                <motion.img
                  key={activeUrl}
                  initial={{ opacity: 0.25 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0.25 }}
                  transition={{ duration: 0.18 }}
                  src={getOptimizedImageUrl(activeUrl, 900)}
                  draggable="true"
                  drag={safeImages.length > 1 ? "x" : false}
                  dragConstraints={{ left: 0, right: 0 }}
                  dragElastic={0.5}
                  onDragEnd={handleDragEnd}
                  onError={() => markBroken(activeUrl)}
                  className="w-full h-full object-contain object-center select-none pointer-events-auto"
                  alt={productName}
                  onClick={onOpenLightbox}
                />
              </AnimatePresence>
            </div>
          </>
        )}

        {safeImages.length > 1 && !showVideo && (
          <>
            {selectedIndex > 0 && (
              <button
                type="button"
                onClick={goPrev}
                aria-label="Image précédente"
                className="hidden sm:flex absolute start-3 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-white/95 hover:bg-white border border-[#E7E3DC] text-[#141414] items-center justify-center shadow-sm opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
            )}
            {selectedIndex < safeImages.length - 1 && (
              <button
                type="button"
                onClick={goNext}
                aria-label="Image suivante"
                className="hidden sm:flex absolute end-3 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-white/95 hover:bg-white border border-[#E7E3DC] text-[#141414] items-center justify-center shadow-sm opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            )}
          </>
        )}

        {!showVideo && (safeImages.length > 1 || !isCurrentBroken) && (
          <div className="absolute bottom-3 inset-x-3 flex items-center justify-between z-20 pointer-events-none">
            {safeImages.length > 1 ? (
              <span className="px-2.5 py-1 rounded-lg bg-[#141414]/75 backdrop-blur-sm text-white text-[11px] font-semibold tabular-nums">
                {selectedIndex + 1} / {safeImages.length}
              </span>
            ) : (
              <span />
            )}

            {!isCurrentBroken && (
              <button
                type="button"
                onClick={onOpenLightbox}
                aria-label="Agrandir l'image"
                className="pointer-events-auto w-8 h-8 rounded-lg bg-white/90 hover:bg-white border border-[#E7E3DC] text-[#141414] flex items-center justify-center shadow-xs transition-colors cursor-pointer"
              >
                <Maximize2 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        )}
      </div>

      <ProductGalleryThumbnails
        images={safeImages}
        selectedIndex={selectedIndex}
        productName={productName}
        showVideo={showVideo}
        productVideoUrl={productVideoUrl}
        failedUrls={failedUrls}
        onSelectImage={(i) => {
          onSelectImage(i);
          setShowVideo(false);
        }}
        onSelectVideo={() => setShowVideo(true)}
        onMarkBroken={markBroken}
      />
    </div>
  );
};
