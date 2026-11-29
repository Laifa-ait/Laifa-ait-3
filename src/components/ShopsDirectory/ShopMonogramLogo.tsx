import React, { useState, useEffect } from "react";
import { getOptimizedImageUrl } from "../../utils/imageUtils";

interface ShopMonogramLogoProps {
  logoUrl?: string;
  shopName: string;
  size?: "sm" | "md";
  shape?: "circle" | "rounded";
}

const MONOGRAM_GRADIENTS = [
  "bg-gradient-to-br from-[#7B4BFF] to-[#5B2CF5] text-white",
  "bg-gradient-to-br from-[#6366F1] to-[#4F46E5] text-white",
  "bg-gradient-to-br from-[#8B5CF6] to-[#6D28D9] text-white",
  "bg-gradient-to-br from-[#3B82F6] to-[#2563EB] text-white",
  "bg-gradient-to-br from-[#EC4899] to-[#DB2777] text-white",
] as const;

function getShopInitials(name: string): string {
  const cleaned = (name || "OL").trim();
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return cleaned.slice(0, 2).toUpperCase();
}

function getToneIndex(name: string): number {
  let hash = 0;
  for (let i = 0; i < name.length; i += 1) {
    hash = (hash * 31 + name.charCodeAt(i)) % MONOGRAM_GRADIENTS.length;
  }
  return Math.abs(hash) % MONOGRAM_GRADIENTS.length;
}

export const ShopMonogramLogo: React.FC<ShopMonogramLogoProps> = ({
  logoUrl,
  shopName,
  size = "md",
  shape = "circle",
}) => {
  const [imageFailed, setImageFailed] = useState<boolean>(false);

  useEffect(() => {
    setImageFailed(false);
  }, [logoUrl]);

  const trimmedUrl = typeof logoUrl === "string" ? logoUrl.trim() : "";
  const shouldRenderImage = Boolean(trimmedUrl) && !imageFailed;
  const resolvedUrl = shouldRenderImage ? getOptimizedImageUrl(trimmedUrl, 128) : "";

  const sizeClass = size === "sm" ? "w-11 h-11 text-[13px]" : "w-14 h-14 text-[15px]";
  const shapeClass = shape === "circle" ? "rounded-full" : "rounded-2xl";
  const toneClass = MONOGRAM_GRADIENTS[getToneIndex(shopName || "Olmart")];

  return (
    <div
      className={`${sizeClass} ${shapeClass} overflow-hidden shrink-0 ring-[3px] ring-white shadow-[0_4px_14px_rgba(24,21,44,0.12)] flex items-center justify-center select-none ${
        shouldRenderImage ? "bg-white" : toneClass
      }`}
    >
      {shouldRenderImage ? (
        <img
          src={resolvedUrl}
          alt={shopName}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setImageFailed(true)}
          className="w-full h-full object-cover"
        />
      ) : (
        <span className="font-bold tracking-tight">
          {getShopInitials(shopName)}
        </span>
      )}
    </div>
  );
};
