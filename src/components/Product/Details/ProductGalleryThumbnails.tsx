import React from "react";
import { Play, Package } from "lucide-react";
import { getOptimizedImageUrl } from "../../../utils/imageUtils";

interface ProductGalleryThumbnailsProps {
  images: string[];
  selectedIndex: number;
  productName: string;
  showVideo: boolean;
  productVideoUrl?: string;
  failedUrls: Record<string, boolean>;
  onSelectImage: (index: number) => void;
  onSelectVideo: () => void;
  onMarkBroken: (url: string) => void;
}

export const ProductGalleryThumbnails: React.FC<ProductGalleryThumbnailsProps> = ({
  images,
  selectedIndex,
  productName,
  showVideo,
  productVideoUrl,
  failedUrls,
  onSelectImage,
  onSelectVideo,
  onMarkBroken,
}) => {
  if (images.length <= 1 && !productVideoUrl) return null;

  return (
    <div className="flex items-center gap-2.5 overflow-x-auto pb-1 scrollbar-none">
      {images.slice(0, 6).map((img, i) => {
        const isSelected = selectedIndex === i && !showVideo;
        const thumbBroken = Boolean(failedUrls[img]);

        return (
          <button
            key={`${img}-${i}`}
            type="button"
            onClick={() => onSelectImage(i)}
            className={`w-16 h-16 sm:w-18 sm:h-18 rounded-xl overflow-hidden bg-white shrink-0 transition-all cursor-pointer border-2 flex items-center justify-center ${
              isSelected
                ? "border-[#9F1239] shadow-xs"
                : "border-[#E7E3DC] opacity-75 hover:opacity-100 hover:border-[#141414]/40"
            }`}
          >
            {thumbBroken ? (
              <Package className="w-5 h-5 text-[#8C8881]" strokeWidth={1.5} />
            ) : (
              <img
                src={getOptimizedImageUrl(img, 180)}
                alt={`${productName} ${i + 1}`}
                onError={() => onMarkBroken(img)}
                className="w-full h-full object-cover"
                loading="lazy"
              />
            )}
          </button>
        );
      })}

      {productVideoUrl && (
        <button
          type="button"
          onClick={onSelectVideo}
          className={`w-16 h-16 sm:w-18 sm:h-18 rounded-xl bg-[#141414] text-white shrink-0 flex flex-col items-center justify-center gap-1 cursor-pointer border-2 transition-all ${
            showVideo
              ? "border-[#9F1239]"
              : "border-[#141414] opacity-85 hover:opacity-100"
          }`}
          aria-label="Voir la vidéo"
        >
          <Play className="w-4 h-4 fill-white" />
          <span className="text-[9px] font-bold uppercase tracking-wider">Vidéo</span>
        </button>
      )}
    </div>
  );
};
