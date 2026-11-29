import React, { useState } from "react";
import { ChevronLeft, ChevronRight, Car, Images } from "lucide-react";

export interface VehiclePhotoGalleryProps {
  images: string[];
  title: string;
}

export const VehiclePhotoGallery: React.FC<VehiclePhotoGalleryProps> = ({ images, title }) => {
  const [activeIndex, setActiveIndex] = useState(0);
  const validImages = images && images.length > 0 ? images : [];

  if (validImages.length === 0) {
    return (
      <div className="aspect-16/10 bg-[#111317] rounded-2xl border border-[#E2E5EB] flex flex-col items-center justify-center text-neutral-400">
        <Car className="w-12 h-12 mb-2 text-neutral-500" />
        <span className="text-xs font-bold uppercase tracking-wider">Aucune photo disponible</span>
      </div>
    );
  }

  const handlePrev = () => {
    setActiveIndex((prev) => (prev === 0 ? validImages.length - 1 : prev - 1));
  };

  const handleNext = () => {
    setActiveIndex((prev) => (prev === validImages.length - 1 ? 0 : prev + 1));
  };

  return (
    <div className="space-y-3">
      {/* Main Studio Frame */}
      <div className="relative aspect-16/10 bg-[#111317] rounded-2xl overflow-hidden border border-[#E2E5EB] group">
        <img
          src={validImages[activeIndex]}
          alt={`${title} - Vue ${activeIndex + 1}`}
          className="w-full h-full object-cover"
        />

        {validImages.length > 1 && (
          <>
            <button
              type="button"
              onClick={handlePrev}
              aria-label="Photo précédente"
              className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-xl bg-[#111317]/75 hover:bg-[#111317] text-white flex items-center justify-center transition-colors cursor-pointer border border-white/15"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={handleNext}
              aria-label="Photo suivante"
              className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-xl bg-[#111317]/75 hover:bg-[#111317] text-white flex items-center justify-center transition-colors cursor-pointer border border-white/15"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </>
        )}

        <div className="absolute bottom-3 right-3 px-3 py-1.5 rounded-lg bg-[#111317]/80 backdrop-blur-xs text-white text-xs font-bold flex items-center gap-1.5 tabular-nums border border-white/10">
          <Images className="w-3.5 h-3.5 text-[#F87171]" />
          <span>
            {activeIndex + 1} / {validImages.length}
          </span>
        </div>
      </div>

      {/* Thumbnails Row */}
      {validImages.length > 1 && (
        <div className="flex gap-2.5 overflow-x-auto pb-1 scrollbar-hide">
          {validImages.map((imgUrl, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => setActiveIndex(idx)}
              className={`relative shrink-0 w-24 h-16 rounded-xl overflow-hidden border-2 transition-all cursor-pointer bg-[#111317] p-0 ${
                idx === activeIndex
                  ? "border-[#C81E2B] opacity-100"
                  : "border-transparent opacity-65 hover:opacity-100"
              }`}
            >
              <img
                src={imgUrl}
                alt={`Miniature ${idx + 1}`}
                className="w-full h-full object-cover"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
