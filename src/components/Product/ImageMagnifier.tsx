import React, { useState, useEffect } from "react";
import { Package } from "lucide-react";

interface ImageMagnifierProps {
  src: string;
  alt: string;
  className?: string;
  imageClassName?: string;
  zoomLevel?: number;
  magnifierHeight?: number;
  magnifierWidth?: number;
  fallbackLabel?: string;
  onClick?: () => void;
}

export const ImageMagnifier: React.FC<ImageMagnifierProps> = ({
  src,
  alt,
  className = "",
  imageClassName = "w-full h-full object-contain select-none pointer-events-none",
  zoomLevel = 2.4,
  magnifierHeight = 170,
  magnifierWidth = 170,
  fallbackLabel = "Visuel produit",
  onClick,
}) => {
  const [[x, y], setXY] = useState([0, 0]);
  const [[imgWidth, imgHeight], setSize] = useState([0, 0]);
  const [showMagnifier, setShowMagnifier] = useState(false);
  const [hasError, setHasError] = useState(!src);

  useEffect(() => {
    setHasError(!src);
    setShowMagnifier(false);
  }, [src]);

  const handleMouseEnter = (e: React.MouseEvent<HTMLDivElement>) => {
    if (hasError) return;
    const elem = e.currentTarget;
    const { width, height } = elem.getBoundingClientRect();
    setSize([width, height]);
    setShowMagnifier(true);
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (hasError) return;
    const elem = e.currentTarget;
    const { top, left } = elem.getBoundingClientRect();
    setXY([e.clientX - left, e.clientY - top]);
  };

  if (hasError) {
    return (
      <div
        className={`relative flex flex-col items-center justify-center bg-[#F4F1EC] text-[#8C8881] select-none ${className}`}
      >
        <div className="w-16 h-16 rounded-2xl bg-white/90 border border-[#E7E3DC] flex items-center justify-center mb-3 shadow-xs">
          <Package className="w-7 h-7 text-[#63605B]" strokeWidth={1.5} />
        </div>
        <span className="text-xs font-semibold tracking-wider uppercase text-[#63605B]">
          {fallbackLabel}
        </span>
      </div>
    );
  }

  return (
    <div
      className={`relative overflow-hidden cursor-zoom-in group ${className}`}
      onContextMenu={(e) => e.preventDefault()}
      onMouseEnter={handleMouseEnter}
      onMouseMove={handleMouseMove}
      onMouseLeave={() => setShowMagnifier(false)}
      onClick={onClick}
    >
      <img
        loading="eager"
        src={src}
        draggable={false}
        className={imageClassName}
        alt={alt}
        onError={() => {
          setHasError(true);
          setShowMagnifier(false);
        }}
      />

      {showMagnifier && !hasError && (
        <div
          style={{
            position: "absolute",
            pointerEvents: "none",
            height: `${magnifierHeight}px`,
            width: `${magnifierWidth}px`,
            top: `${y - magnifierHeight / 2}px`,
            left: `${x - magnifierWidth / 2}px`,
            borderRadius: "50%",
            boxShadow: "0 14px 40px rgba(20, 20, 20, 0.25)",
            backgroundColor: "#ffffff",
            backgroundImage: `url('${src}')`,
            backgroundRepeat: "no-repeat",
            backgroundSize: `${imgWidth * zoomLevel}px ${imgHeight * zoomLevel}px`,
            backgroundPosition: `${-x * zoomLevel + magnifierWidth / 2}px ${-y * zoomLevel + magnifierHeight / 2}px`,
          }}
          className="z-30 border-2 border-[#E7E3DC] bg-white"
        />
      )}
    </div>
  );
};
