import React, { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Plus, Check } from "lucide-react";
import { ArtisticCardMaterial, ArtisticFrameShape, CustomPageTheme } from "../../../domains/seller/customPage.types";
import { Product } from "../../../domains/product/product.types";
import { useOptionalCart } from "../../../context/CartContext";
import { ProductStockProgressBar, ProductStarRating } from "./ProductFeedEcommerceWidgets";
import { resolveCatalogProductFrameVisuals, resolveEffectiveFrameShape } from "../ArtisticFrameWrapper";
import { resolveCardMaterialClasses } from "../ArtisticAtmosphereLayer";
import { ProductCardMedia } from "./ProductCardMedia";
import { resolveCardPalette, resolveCardTokens, resolveProductSwatches } from "./productCardStyleTokens";

interface SectionProductItemCardProps {
  product: Product;
  cardIndex?: number;
  layoutMode?: string;
  cardStyle: string;
  aspectRatio: string;
  imagePosition: string;
  imageFit: string;
  accentColor: string;
  cardBgColor?: string;
  cardTextColor?: string;
  cardBorderColor?: string;
  priceColor?: string;
  badgeBgColor?: string;
  badgeTextColor?: string;
  cardMaterial?: ArtisticCardMaterial;
  frameShape?: ArtisticFrameShape;
  showCategory?: boolean;
  showStockBadge?: boolean;
  showQuickWishlist?: boolean;
  showStockProgressBar?: boolean;
  showCompareAtPrice?: boolean;
  showStarRating?: boolean;
  ctaText?: string;
  theme: CustomPageTheme;
  isEditable?: boolean;
  triggerDesignFocus?: (e: React.MouseEvent, focusTarget: string) => void;
}

export const SectionProductItemCard: React.FC<SectionProductItemCardProps> = ({
  product, cardIndex, layoutMode = "grid", cardStyle = "modern", aspectRatio = "4/5", imagePosition = "center", imageFit = "cover",
  accentColor, cardBgColor, cardTextColor, cardBorderColor, priceColor, badgeBgColor, badgeTextColor,
  cardMaterial, frameShape, showCategory = true, showStockBadge = true, showQuickWishlist = true,
  showStockProgressBar = false, showCompareAtPrice = true, showStarRating = true, ctaText, theme, isEditable, triggerDesignFocus,
}) => {
  const navigate = useNavigate();
  const cartContext = useOptionalCart();
  const [justAdded, setJustAdded] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (timerRef.current) clearTimeout(timerRef.current);
  }, []);

  const flashJustAdded = () => {
    setJustAdded(true);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setJustAdded(false), 1600);
  };

  const isHorizontalList = layoutMode === "vertical" || layoutMode === "list";
  const effectiveShape = resolveEffectiveFrameShape(theme, frameShape);
  const frameVisuals = resolveCatalogProductFrameVisuals(effectiveShape, theme.borderRadiusPx);
  const aspectClass =
    aspectRatio === "1/1" ? "aspect-square" : aspectRatio === "16/9" ? "aspect-video" : aspectRatio === "4/3" ? "aspect-[4/3]" : aspectRatio === "3/4" ? "aspect-[3/4]" : "aspect-[4/5]";
  const posClass = imagePosition === "top" ? "object-top" : imagePosition === "bottom" ? "object-bottom" : "object-center";
  const fitClass = imageFit === "contain" ? "object-contain p-3 bg-[var(--store-canvas,#F8FAFC)]" : "object-cover";

  const rawPrice = Number(product.price || 0);
  const rawPromo = Number(product.promoPrice || 0);
  const rawOriginal = Number(product.originalPrice || 0);
  const hasPromoPrice = rawPromo > 0 && rawPromo < rawPrice;
  const displayPrice = hasPromoPrice ? rawPromo : rawPrice;
  const comparePrice = hasPromoPrice ? rawPrice : rawOriginal > displayPrice ? rawOriginal : null;
  const discountPct = comparePrice && comparePrice > displayPrice ? Math.round(((comparePrice - displayPrice) / comparePrice) * 100) : 0;

  const soldCount = Number(product.salesCount || 0);
  const hasNumericStock = typeof product.stock === "number" && Number.isFinite(product.stock);
  const stockCount = hasNumericStock ? Math.max(0, product.stock as number) : null;
  const isOutOfStock = stockCount !== null && stockCount <= 0;
  const reviewsCount = Number(product.stats?.reviewCount || 0);
  const ratingValue = Number(product.stats?.averageRating || product.rating || 0);

  const palette = resolveCardPalette({ theme, accentColor, cardBgColor, cardTextColor, priceColor, badgeBgColor, badgeTextColor });
  const isArchShape = !isHorizontalList && (effectiveShape === "arch-minimal" || effectiveShape === "casbah-arch");
  const isGalleryFrame = !isHorizontalList && effectiveShape === "polaroid-atelier";
  const tokens = resolveCardTokens(cardStyle, isHorizontalList, isArchShape, palette.primaryColor, cardBgColor, cardBorderColor);
  const useOverlayQuickAdd = tokens.isGallery && !isHorizontalList;
  const materialClass = !tokens.isGallery ? resolveCardMaterialClasses(theme.cardMaterial, cardMaterial, palette.isDarkSurface) : "";
  const cardOuterStyle: React.CSSProperties =
    !tokens.isGallery && cardStyle === "modern"
      ? { ...tokens.outerStyle, boxShadow: "var(--store-card-shadow-css, none)" }
      : tokens.outerStyle;

  const singleStatusLabel = isOutOfStock
    ? "Rupture"
    : showCompareAtPrice !== false && discountPct > 0
      ? `-${discountPct}%`
      : stockCount !== null && stockCount <= 3
        ? `Limité (${stockCount})`
        : null;
  const swatches = resolveProductSwatches(product);
  const polaroidIndex = isGalleryFrame && typeof cardIndex === "number" && Number.isFinite(cardIndex) ? String(cardIndex + 1).padStart(2, "0") : null;
  const productHref = `/product/${encodeURIComponent(product.id)}`;

  const handleCardActivate = (e: React.MouseEvent<HTMLElement>) => {
    if (isEditable) { triggerDesignFocus?.(e, "selection"); return; }
    if (e.currentTarget.closest('[data-studio-interactive="true"]')) {
      e.stopPropagation();
      window.dispatchEvent(new CustomEvent("studio:simulate-cart-add", { detail: { product } }));
      return;
    }
    navigate(productHref);
  };

  const handleCardKeyDown = (e: React.KeyboardEvent<HTMLElement>) => {
    if (e.target !== e.currentTarget) return;
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      if (isEditable) return;
      if (e.currentTarget.closest('[data-studio-interactive="true"]')) {
        window.dispatchEvent(new CustomEvent("studio:simulate-cart-add", { detail: { product } }));
        return;
      }
      navigate(productHref);
    }
  };

  const handleQuickAdd = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    if (isOutOfStock) return;
    if (isEditable) { triggerDesignFocus?.(e, "selection"); return; }
    if (e.currentTarget.closest('[data-studio-interactive="true"]')) {
      window.dispatchEvent(new CustomEvent("studio:simulate-cart-add", { detail: { product } }));
      flashJustAdded();
      return;
    }
    if (cartContext?.addToCart) {
      cartContext.addToCart(product);
      flashJustAdded();
      return;
    }
    navigate(productHref);
  };

  const quickAddButton = (
    <button
      type="button"
      disabled={isOutOfStock}
      data-testid="product-card-quick-add-btn"
      aria-label={isOutOfStock ? `${product.name} en rupture de stock` : `Ajouter ${product.name} au panier`}
      onClick={handleQuickAdd}
      style={
        isOutOfStock
          ? { borderRadius: palette.buttonRadius, minHeight: "44px" }
          : useOverlayQuickAdd
            ? { backgroundColor: justAdded ? "#047857" : "rgba(255,255,255,0.94)", color: justAdded ? "#FFFFFF" : "#141414", borderRadius: palette.buttonRadius, minHeight: "44px" }
            : theme.buttonStyle === "outline"
              ? { backgroundColor: "transparent", color: palette.buttonBg, border: `1.5px solid ${palette.buttonBg}`, borderRadius: palette.buttonRadius, minHeight: "44px" }
              : { backgroundColor: justAdded ? "#047857" : palette.buttonBg, color: justAdded ? "#FFFFFF" : palette.buttonText, borderRadius: palette.buttonRadius, minHeight: "44px" }
      }
      className={`${
        useOverlayQuickAdd
          ? `w-full px-3 text-[13px] font-medium backdrop-blur-md shadow-xs transition-[opacity,transform] duration-200 ${
              justAdded || isOutOfStock ? "opacity-100 translate-y-0" : "opacity-95 [@media(hover:hover)]:@5xl/store:opacity-0 [@media(hover:hover)]:@5xl/store:translate-y-1.5 group-hover:opacity-100 group-hover:translate-y-0 focus-visible:opacity-100 focus-visible:translate-y-0"
            }`
          : "w-full px-3 text-[13px] font-medium transition-[opacity,transform] duration-200"
      } flex items-center justify-center gap-1.5 whitespace-nowrap ${
        isOutOfStock ? "bg-[var(--store-surface,#FFFFFF)]/90 text-[var(--store-muted-text,#64748B)] border border-[var(--store-border,#E2E8F0)] cursor-not-allowed" : "hover:opacity-95 active:scale-[0.99] cursor-pointer"
      }`}
    >
      {isOutOfStock ? <span>Rupture</span> : justAdded ? (<><Check className="w-4 h-4 shrink-0" /><span>Ajouté</span></>) : (<><Plus className="w-4 h-4 shrink-0" /><span>{ctaText || "Ajouter au panier"}</span></>)}
    </button>
  );

  return (
    <article
      id={`product-${product.id}`}
      role="link"
      tabIndex={0}
      onClick={handleCardActivate}
      onKeyDown={handleCardKeyDown}
      style={cardOuterStyle}
      data-testid="section-product-card"
      data-artistic-frame={effectiveShape}
      data-card-style={cardStyle}
      className={`group relative flex text-start ${isHorizontalList ? "flex-row items-center gap-3.5 @3xl/store:gap-5" : "flex-col h-full"} cursor-pointer select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--store-primary,#0F172A)] ${tokens.outer} ${materialClass} ${
        isGalleryFrame ? "bg-[var(--store-surface,#FFFFFF)] p-2.5 pb-3 border border-[var(--store-border,#E2E8F0)] rounded-sm shadow-2xs" : ""
      }`}
    >
      <ProductCardMedia
        product={product} cardIndex={cardIndex} isHorizontalList={isHorizontalList} aspectClass={aspectClass}
        mediaRadiusClass={tokens.media} posClass={posClass} fitClass={fitClass} isArchShape={isArchShape}
        cardStyle={cardStyle} showDoubleGalleryBorder={frameVisuals.showDoubleGalleryBorder}
        cardBorderColor={cardBorderColor} primaryColor={palette.primaryColor}
        showQuickWishlist={showQuickWishlist !== false} showStockBadge={showStockBadge}
        singleStatusLabel={singleStatusLabel} isOutOfStock={isOutOfStock}
        resolvedBadgeBg={palette.resolvedBadgeBg} resolvedBadgeText={palette.resolvedBadgeText}
        useOverlayQuickAdd={useOverlayQuickAdd} quickAddSlot={quickAddButton}
      />

      <div className={`flex flex-col justify-between min-w-0 flex-1 ${tokens.body}`}>
        <div>
          {(showCategory || (showStarRating && ratingValue > 0) || polaroidIndex) && (
            <div className="flex items-center justify-between gap-2">
              {showCategory ? (
                <span className="text-[12px] font-normal truncate" style={{ color: palette.mutedColor }}>
                  {product.category ? `${product.category}${product.brand ? ` · ${product.brand}` : ""}` : "Collection"}
                </span>
              ) : <span />}
              {polaroidIndex ? (
                <span className="text-[11px] tabular-nums shrink-0" style={{ color: palette.mutedColor }}>{polaroidIndex}</span>
              ) : showStarRating && ratingValue > 0 ? (
                <ProductStarRating rating={ratingValue} reviewsCount={reviewsCount} />
              ) : null}
            </div>
          )}
          <h4 data-testid="product-card-title" className={`${isHorizontalList ? "text-[14px] @3xl/store:text-[15px]" : "text-[14.5px]"} font-medium line-clamp-2 leading-snug mt-0.5 break-words transition-opacity group-hover:opacity-75`} style={{ color: palette.titleColor }}>
            {product.name}
          </h4>
          {isHorizontalList && product.description && (
            <p className="text-[13px] line-clamp-1 mt-1 hidden @3xl/store:block break-words" style={{ color: palette.mutedColor }}>{product.description}</p>
          )}
          {swatches.length > 0 && (
            <div className="flex items-center gap-1.5 mt-2" aria-label="Coloris disponibles">
              {swatches.map((sw) => (
                <span key={sw.label} title={sw.label} style={{ backgroundColor: sw.cssColor }} className="w-3 h-3 rounded-full border border-black/15 shrink-0" />
              ))}
            </div>
          )}
          {showStockProgressBar && (
            <div className="mt-2"><ProductStockProgressBar sold={soldCount} stock={stockCount ?? undefined} accentColor={palette.primaryColor} /></div>
          )}
        </div>

        <div className={tokens.isGallery ? "mt-2 space-y-2" : "mt-2.5 pt-2.5 border-t space-y-2.5"} style={{ borderColor: !tokens.isGallery ? cardBorderColor || palette.dividerColor : undefined }}>
          <div className="flex flex-wrap items-baseline gap-2 min-w-0">
            <span data-testid="product-card-price" dir="ltr" className="text-[15px] font-semibold tracking-tight tabular-nums whitespace-nowrap" style={{ color: palette.resolvedPriceColor }}>
              {displayPrice.toLocaleString("fr-DZ")} DA
            </span>
            {showCompareAtPrice !== false && comparePrice && comparePrice > displayPrice && (
              <span dir="ltr" className="text-[13px] line-through tabular-nums whitespace-nowrap" style={{ color: palette.mutedColor }}>
                {comparePrice.toLocaleString("fr-DZ")} DA
              </span>
            )}
          </div>
          {!useOverlayQuickAdd && quickAddButton}
        </div>
      </div>
    </article>
  );
};
