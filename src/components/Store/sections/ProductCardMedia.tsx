import React, { useState } from "react";
import type { Product } from "../../../domains/product/product.types";
import { WishlistHeartButton } from "./ProductFeedEcommerceWidgets";
import { getFashionStarterFallbackImage } from "../../../pages/Seller/StoreBuilder/constants/fashionStarterAssets";

interface ProductCardMediaProps {
  product: Product;
  cardIndex?: number;
  isHorizontalList: boolean;
  aspectClass: string;
  mediaRadiusClass: string;
  posClass: string;
  fitClass: string;
  isArchShape: boolean;
  cardStyle: string;
  showDoubleGalleryBorder: boolean;
  cardBorderColor?: string;
  primaryColor: string;
  showQuickWishlist: boolean;
  showStockBadge: boolean;
  singleStatusLabel: string | null;
  isOutOfStock: boolean;
  resolvedBadgeBg: string;
  resolvedBadgeText: string;
  useOverlayQuickAdd: boolean;
  quickAddSlot: React.ReactNode;
}

export const ProductCardMedia: React.FC<ProductCardMediaProps> = ({
  product,
  cardIndex,
  isHorizontalList,
  aspectClass,
  mediaRadiusClass,
  posClass,
  fitClass,
  isArchShape,
  cardStyle,
  showDoubleGalleryBorder,
  cardBorderColor,
  primaryColor,
  showQuickWishlist,
  showStockBadge,
  singleStatusLabel,
  isOutOfStock,
  resolvedBadgeBg,
  resolvedBadgeText,
  useOverlayQuickAdd,
  quickAddSlot,
}) => {
  const [imgBroken, setImgBroken] = useState(false);
  const [secondaryBroken, setSecondaryBroken] = useState(false);

  const primaryImgUrl = product.image || product.images?.[0] || "";
  const secondaryImgUrl =
    Array.isArray(product.images) && product.images.length > 1
      ? product.images.find((u) => Boolean(u) && u !== primaryImgUrl) || ""
      : "";

  return (
    <div
      className={`relative overflow-hidden bg-neutral-100/80 shrink-0 ${
        isHorizontalList
          ? `w-28 @3xl/store:w-36 @5xl/store:w-40 ${aspectClass} ${mediaRadiusClass}`
          : `w-full ${aspectClass} ${mediaRadiusClass}`
      }`}
    >
      {showQuickWishlist && <WishlistHeartButton />}
      {primaryImgUrl && !imgBroken ? (
        <>
          <img
            src={primaryImgUrl}
            alt={product.name || "Produit"}
            loading="lazy"
            referrerPolicy="no-referrer"
            style={{ filter: "var(--section-image-filter, none)" }}
            onError={() => setImgBroken(true)}
            className={`w-full h-full transition-transform duration-700 ease-out group-hover:scale-[1.03] ${posClass} ${fitClass}`}
          />
          {secondaryImgUrl && !secondaryBroken && (
            <img
              src={secondaryImgUrl}
              alt=""
              aria-hidden="true"
              loading="lazy"
              referrerPolicy="no-referrer"
              onError={() => setSecondaryBroken(true)}
              className={`pointer-events-none absolute inset-0 w-full h-full opacity-0 group-hover:opacity-100 transition-opacity duration-500 ease-out ${posClass} ${fitClass}`}
            />
          )}
        </>
      ) : (
        <img
          src={getFashionStarterFallbackImage(cardIndex ?? product.id)}
          alt={product.name || "Article de la collection"}
          loading="lazy"
          data-testid="product-card-editorial-fallback"
          style={{ filter: "var(--section-image-filter, none)" }}
          className={`w-full h-full transition-transform duration-700 ease-out group-hover:scale-[1.03] ${posClass} object-cover`}
        />
      )}
      {(cardStyle === "bordered" || showDoubleGalleryBorder) && !isHorizontalList && (
        <div
          className="pointer-events-none absolute inset-2 border z-10 rounded-md"
          style={{ borderColor: cardBorderColor || `${primaryColor}28` }}
        />
      )}
      {showStockBadge && singleStatusLabel && (
        <div
          className={`pointer-events-none absolute z-20 ${
            useOverlayQuickAdd
              ? "top-2.5 start-2.5"
              : isArchShape
                ? "bottom-2.5 inset-x-0 flex justify-center"
                : "bottom-2.5 start-2.5"
          }`}
        >
          <span
            data-testid="product-card-badge"
            style={{
              backgroundColor: isOutOfStock ? "#be123c" : resolvedBadgeBg,
              color: isOutOfStock ? "#FFFFFF" : resolvedBadgeText,
            }}
            className="inline-flex items-center px-2 py-0.5 rounded-sm text-[11px] font-medium shadow-2xs whitespace-nowrap"
          >
            {singleStatusLabel}
          </span>
        </div>
      )}
      {useOverlayQuickAdd && <div className="absolute inset-x-2.5 bottom-2.5 z-20">{quickAddSlot}</div>}
    </div>
  );
};
