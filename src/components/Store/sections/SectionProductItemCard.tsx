import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Plus, Check } from "lucide-react";
import { ArtisticCardMaterial, ArtisticFrameShape, CustomPageTheme } from "../../../domains/seller/customPage.types";
import { Product } from "../../../domains/product/product.types";
import { useOptionalCart } from "../../../context/CartContext";
import { WishlistHeartButton, ProductStockProgressBar, ProductStarRating } from "./ProductFeedEcommerceWidgets";
import { resolveCatalogProductFrameVisuals, resolveEffectiveFrameShape } from "../ArtisticFrameWrapper";
import { resolveCardMaterialClasses } from "../ArtisticAtmosphereLayer";
import { resolveShadowClass } from "./sectionStyleHelper";
import { isDarkColor, readableTextColor } from "./themeColorUtils";
import { DEFAULT_MODERN_THEME } from "../../../pages/Seller/StoreBuilder/constants/studioThemeDefaults";
import { getFashionStarterFallbackImage } from "../../../pages/Seller/StoreBuilder/constants/fashionStarterAssets";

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

const SWATCH_COLOR_MAP: Record<string, string> = {
  noir: "#141414", black: "#141414", blanc: "#F8F8F6", white: "#F8F8F6",
  ivoire: "#F5F0E6", ivory: "#F5F0E6", creme: "#F3EBDC", cream: "#F3EBDC",
  beige: "#D8C7B2", sable: "#D4C1A5", camel: "#B88B58", marron: "#6B4423",
  brown: "#6B4423", chocolat: "#4A2C1D", gris: "#737373", grey: "#737373",
  gray: "#737373", argent: "#C0C0C0", silver: "#C0C0C0", or: "#C5A059",
  gold: "#C5A059", rouge: "#9F1239", red: "#B91C1C", bordeaux: "#6B1228",
  burgundy: "#6B1228", rose: "#E2A6B8", pink: "#E2A6B8", bleu: "#1D4ED8",
  blue: "#1D4ED8", marine: "#0F2942", navy: "#0F2942", vert: "#1B4332",
  green: "#1B4332", kaki: "#6B7048", khaki: "#6B7048", olive: "#556B2F",
  jaune: "#D4A017", yellow: "#D4A017", orange: "#C2410C", violet: "#5B21B6",
  purple: "#5B21B6", prune: "#4A154B",
};

function resolveProductSwatches(product: Product): Array<{ label: string; cssColor: string }> {
  const raw = new Set<string>();
  if (Array.isArray(product.colors)) {
    for (const c of product.colors) if (typeof c === "string" && c.trim()) raw.add(c.trim());
  }
  if (Array.isArray(product.variants)) {
    for (const v of product.variants) if (v?.isActive !== false && typeof v?.color === "string" && v.color.trim()) raw.add(v.color.trim());
  }
  const out: Array<{ label: string; cssColor: string }> = [];
  for (const label of raw) {
    if (/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(label) || /^(rgb|hsl)a?\(/i.test(label)) {
      out.push({ label, cssColor: label });
    } else {
      const normalized = label.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
      const mapped = SWATCH_COLOR_MAP[normalized];
      if (mapped) out.push({ label, cssColor: mapped });
    }
    if (out.length >= 5) break;
  }
  return out;
}

function resolveCardTokens(
  cardStyle: string,
  isList: boolean,
  isArch: boolean,
  primaryColor: string,
  cardBgColor?: string,
  cardBorderColor?: string
) {
  const outerStyle: React.CSSProperties = {
    ...(cardBgColor ? { backgroundColor: cardBgColor } : {}),
    ...(cardBorderColor ? { borderColor: cardBorderColor } : {}),
  };
  if (cardStyle === "minimal" || (cardStyle === "modern" && !isList)) {
    return {
      isGallery: true,
      outer: "bg-transparent border-transparent shadow-none p-0 transition-transform duration-200 hover:-translate-y-0.5",
      media: isArch ? "rounded-t-[999px] rounded-b-sm" : "rounded-lg",
      body: isList ? "py-1 pe-1 flex-1" : "pt-3 pb-1 px-0.5",
      outerStyle: cardStyle === "modern" ? outerStyle : {},
    };
  }
  if (cardStyle === "bordered") {
    return {
      isGallery: false,
      outer: "bg-[var(--store-surface,#FFFFFF)] border p-2.5 transition-transform duration-200 hover:-translate-y-0.5 rounded-xl",
      media: isArch ? "rounded-t-[999px] rounded-b-lg" : "rounded-lg",
      body: isList ? "py-1 pe-1 flex-1" : "pt-3 pb-1 px-1",
      outerStyle: { borderColor: cardBorderColor || `${primaryColor}35`, ...outerStyle },
    };
  }
  if (cardStyle === "elevated") {
    return {
      isGallery: false,
      outer: "bg-[var(--store-surface,#FFFFFF)] border border-black/[0.05] p-2.5 shadow-[0_14px_34px_-10px_rgba(15,23,42,0.10)] transition-[transform,box-shadow] duration-200 hover:-translate-y-1 hover:shadow-[0_20px_44px_-10px_rgba(15,23,42,0.14)] rounded-2xl",
      media: isArch ? "rounded-t-[999px] rounded-b-lg" : "rounded-xl",
      body: isList ? "py-1 pe-2 flex-1" : "pt-3 pb-1 px-1",
      outerStyle,
    };
  }
  return {
    isGallery: false,
    outer: "bg-[var(--store-surface,#FFFFFF)] border border-[var(--store-border,#E2E8F0)] shadow-2xs hover:shadow-sm transition-[transform,box-shadow] duration-200 hover:-translate-y-0.5 overflow-hidden p-2.5 rounded-xl",
    media: isArch ? "rounded-t-[999px] rounded-b-lg" : "rounded-lg",
    body: isList ? "py-1 pe-2 flex-1" : "p-3 @sm:p-3.5",
    outerStyle,
  };
}

export const SectionProductItemCard: React.FC<SectionProductItemCardProps> = ({
  product, cardIndex, layoutMode = "grid", cardStyle = "modern", aspectRatio = "3/4", imagePosition = "center", imageFit = "cover",
  accentColor, cardBgColor, cardTextColor, cardBorderColor, priceColor, badgeBgColor, badgeTextColor,
  cardMaterial, frameShape, showCategory = true, showStockBadge = true, showQuickWishlist = true,
  showStockProgressBar = false, showCompareAtPrice = true, showStarRating = true, ctaText, theme, isEditable, triggerDesignFocus,
}) => {
  const navigate = useNavigate();
  const cartContext = useOptionalCart();
  const [imgBroken, setImgBroken] = useState(false);
  const [secondaryBroken, setSecondaryBroken] = useState(false);
  const [justAdded, setJustAdded] = useState(false);

  const isHorizontalList = layoutMode === "vertical" || layoutMode === "list";
  const effectiveShape = resolveEffectiveFrameShape(theme, frameShape);
  const frameVisuals = resolveCatalogProductFrameVisuals(effectiveShape, theme.borderRadiusPx);
  const aspectClass =
    aspectRatio === "1/1" ? "aspect-square" : aspectRatio === "16/9" ? "aspect-video" : aspectRatio === "4/3" ? "aspect-[4/3]" : aspectRatio === "3/4" ? "aspect-[3/4]" : "aspect-[4/5]";
  const posClass = imagePosition === "top" ? "object-top" : imagePosition === "bottom" ? "object-bottom" : "object-center";
  const fitClass = imageFit === "contain" ? "object-contain p-3 bg-slate-50" : "object-cover";

  const rawPrice = Number(product.price || 0);
  const rawPromo = Number(product.promoPrice || 0);
  const rawOriginal = Number(product.originalPrice || 0);
  const hasPromoPrice = rawPromo > 0 && rawPromo < rawPrice;
  const displayPrice = hasPromoPrice ? rawPromo : rawPrice;
  const comparePrice = hasPromoPrice ? rawPrice : rawOriginal > displayPrice ? rawOriginal : null;
  const discountPct = comparePrice && comparePrice > displayPrice ? Math.round(((comparePrice - displayPrice) / comparePrice) * 100) : 0;

  const soldCount = Number(product.salesCount || 0);
  const stockCount = typeof product.stock === "number" ? Math.max(0, product.stock) : 1;
  const isOutOfStock = stockCount <= 0;
  const reviewsCount = Number(product.stats?.reviewCount || 0);
  const ratingValue = Number(product.stats?.averageRating || product.rating || 0);
  const primaryColor = accentColor || theme.accentColor || theme.primaryColor || `var(--store-primary, ${DEFAULT_MODERN_THEME.primaryColor})`;
  const titleColor = cardTextColor || theme.secondaryColor || `var(--store-secondary, ${DEFAULT_MODERN_THEME.secondaryColor})`;
  const resolvedPriceColor = priceColor || theme.priceColor || titleColor;
  const resolvedBadgeBg = badgeBgColor || theme.accentBadgeColor || primaryColor;
  const resolvedBadgeText = badgeTextColor || theme.badgeTextColor || readableTextColor(resolvedBadgeBg);
  const buttonBg = theme.buttonColor || primaryColor;
  const buttonText = theme.buttonTextColor || readableTextColor(buttonBg);
  const buttonRadius =
    theme.buttonStyle === "pill"
      ? "999px"
      : theme.buttonStyle === "sharp"
      ? "0px"
      : theme.borderRadiusPx
      ? `${Math.min(12, theme.borderRadiusPx)}px`
      : "var(--store-btn-radius, 8px)";

  const isArchShape = !isHorizontalList && (effectiveShape === "arch-minimal" || effectiveShape === "casbah-arch");
  const isGalleryFrame = !isHorizontalList && effectiveShape === "polaroid-atelier";
  const tokens = resolveCardTokens(cardStyle, isHorizontalList, isArchShape, primaryColor, cardBgColor, cardBorderColor);
  const useOverlayQuickAdd = tokens.isGallery && !isHorizontalList;
  const materialClass = !tokens.isGallery ? resolveCardMaterialClasses(theme.cardMaterial, cardMaterial, isDarkColor(cardBgColor || theme.surfaceColor)) : "";
  const themeShadowClass = !tokens.isGallery && cardStyle === "modern" && theme.cardShadow ? resolveShadowClass(theme.cardShadow) : "";
  const cardOuterStyle: React.CSSProperties =
    !tokens.isGallery && cardStyle === "modern" && !theme.cardShadow
      ? { ...tokens.outerStyle, boxShadow: "var(--store-card-shadow-css, none)" }
      : tokens.outerStyle;

  const singleStatusLabel =
    isOutOfStock
      ? "Rupture"
      : showCompareAtPrice !== false && discountPct > 0
      ? `-${discountPct}%`
      : stockCount <= 3
      ? `Limité (${stockCount})`
      : null;

  const primaryImgUrl = product.image || product.images?.[0] || "";
  const secondaryImgUrl =
    Array.isArray(product.images) && product.images.length > 1
      ? product.images.find((u) => Boolean(u) && u !== primaryImgUrl) || ""
      : "";
  const swatches = resolveProductSwatches(product);
  const polaroidIndex =
    isGalleryFrame && typeof cardIndex === "number" && Number.isFinite(cardIndex)
      ? String(cardIndex + 1).padStart(2, "0")
      : null;

  const handleCardActivate = (e: React.MouseEvent<HTMLElement>) => {
    if (isEditable) { triggerDesignFocus?.(e, "selection"); return; }
    if (e.currentTarget.closest('[data-studio-interactive="true"]')) {
      e.stopPropagation();
      window.dispatchEvent(new CustomEvent("studio:simulate-cart-add", { detail: { product } }));
      return;
    }
    navigate(`/product/${product.id}`);
  };

  const handleQuickAdd = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    if (isOutOfStock) return;
    if (isEditable) { triggerDesignFocus?.(e, "selection"); return; }
    if (e.currentTarget.closest('[data-studio-interactive="true"]')) {
      window.dispatchEvent(new CustomEvent("studio:simulate-cart-add", { detail: { product } }));
      setJustAdded(true);
      setTimeout(() => setJustAdded(false), 1600);
      return;
    }
    if (cartContext?.addToCart) {
      cartContext.addToCart(product);
      setJustAdded(true);
      setTimeout(() => setJustAdded(false), 1600);
      return;
    }
    navigate(`/product/${product.id}`);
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
          ? { borderRadius: buttonRadius, minHeight: "var(--store-btn-height, 36px)" }
          : useOverlayQuickAdd
          ? { backgroundColor: justAdded ? "#047857" : "rgba(255,255,255,0.92)", color: justAdded ? "#FFFFFF" : "#141414", borderRadius: buttonRadius, minHeight: "var(--store-btn-height, 36px)" }
          : theme.buttonStyle === "outline"
          ? { backgroundColor: "transparent", color: buttonBg, border: `1.5px solid ${buttonBg}`, borderRadius: buttonRadius, minHeight: "var(--store-btn-height, 36px)" }
          : { backgroundColor: justAdded ? "#047857" : buttonBg, color: justAdded ? "#FFFFFF" : buttonText, borderRadius: buttonRadius, minHeight: "var(--store-btn-height, 36px)" }
      }
      className={`${
        useOverlayQuickAdd
          ? `w-full min-h-9 py-1.5 px-3 text-[12px] font-medium backdrop-blur-md shadow-xs transition-[opacity,transform] duration-200 ${
              justAdded || isOutOfStock ? "opacity-100 translate-y-0" : "opacity-95 @md:opacity-0 @md:translate-y-1.5 group-hover:opacity-100 group-hover:translate-y-0 focus-visible:opacity-100 focus-visible:translate-y-0"
            }`
          : "w-full min-h-9 py-1.5 px-3 text-[12px] font-medium transition-opacity"
      } flex items-center justify-center gap-1.5 whitespace-nowrap ${
        isOutOfStock
          ? "bg-white/90 text-slate-500 border border-slate-200 cursor-not-allowed"
          : "hover:opacity-95 active:scale-[0.99] cursor-pointer"
      }`}
    >
      {isOutOfStock ? (
        <span>Rupture</span>
      ) : justAdded ? (
        <>
          <Check className="w-3.5 h-3.5 shrink-0" />
          <span>Ajouté</span>
        </>
      ) : (
        <>
          <Plus className="w-3.5 h-3.5 shrink-0" />
          <span>{ctaText || "Ajouter au panier"}</span>
        </>
      )}
    </button>
  );

  return (
    <article
      id={`product-${product.id}`}
      onClick={handleCardActivate}
      style={cardOuterStyle}
      data-testid="section-product-card"
      data-artistic-frame={effectiveShape}
      data-card-style={cardStyle}
      className={`group relative flex ${isHorizontalList ? "flex-row items-center gap-3.5 @sm:gap-5" : "flex-col h-full"} cursor-pointer select-none ${tokens.outer} ${materialClass} ${themeShadowClass} ${
        isGalleryFrame ? "bg-white p-2.5 pb-3 border border-slate-200/80 rounded-sm shadow-2xs" : ""
      }`}
    >
      <div className={`relative overflow-hidden bg-neutral-100/90 shrink-0 ${isHorizontalList ? `w-28 @sm:w-36 @md:w-40 ${aspectClass} ${tokens.media}` : `w-full ${aspectClass} ${tokens.media}`}`}>
        {showQuickWishlist !== false && <WishlistHeartButton />}
        {primaryImgUrl && !imgBroken ? (
          <>
            <img
              src={primaryImgUrl} alt={product.name || "Produit"} loading="lazy" referrerPolicy="no-referrer"
              style={{ filter: "var(--section-image-filter, none)" }} onError={() => setImgBroken(true)}
              className={`w-full h-full transition-transform duration-700 ease-out group-hover:scale-[1.03] ${posClass} ${fitClass}`}
            />
            {secondaryImgUrl && !secondaryBroken && (
              <img
                src={secondaryImgUrl} alt="" aria-hidden="true" loading="lazy" referrerPolicy="no-referrer"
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
        {(cardStyle === "bordered" || frameVisuals.showDoubleGalleryBorder) && !isHorizontalList && (
          <div className="pointer-events-none absolute inset-2 border z-10 rounded-md" style={{ borderColor: cardBorderColor || `${primaryColor}28` }} />
        )}
        {showStockBadge && singleStatusLabel && (
          <div className={`pointer-events-none absolute z-20 ${useOverlayQuickAdd ? "top-2.5 start-2.5" : isArchShape ? "bottom-2.5 inset-x-0 flex justify-center" : "bottom-2.5 start-2.5"}`}>
            <span data-testid="product-card-badge" style={{ backgroundColor: isOutOfStock ? "#be123c" : resolvedBadgeBg, color: isOutOfStock ? "#FFFFFF" : resolvedBadgeText }} className="inline-flex items-center px-2 py-0.5 rounded-sm text-[11px] font-medium shadow-2xs whitespace-nowrap">
              {singleStatusLabel}
            </span>
          </div>
        )}
        {useOverlayQuickAdd && (
          <div className="absolute inset-x-2.5 bottom-2.5 z-20">
            {quickAddButton}
          </div>
        )}
      </div>

      <div className={`flex flex-col justify-between min-w-0 flex-1 ${tokens.body}`}>
        <div>
          {(showCategory || (showStarRating && ratingValue > 0) || polaroidIndex) && (
            <div className="flex items-center justify-between gap-2">
              {showCategory ? (
                <span className="text-[11.5px] font-normal text-neutral-500 truncate">
                  {product.category ? `${product.category}${product.brand ? ` · ${product.brand}` : ""}` : "Collection"}
                </span>
              ) : <span />}
              {polaroidIndex ? (
                <span className="text-[11px] tabular-nums text-neutral-400 shrink-0">{polaroidIndex}</span>
              ) : showStarRating && ratingValue > 0 ? (
                <ProductStarRating rating={ratingValue} reviewsCount={reviewsCount} />
              ) : null}
            </div>
          )}
          <h4 data-testid="product-card-title" className={`${isHorizontalList ? "text-sm @sm:text-base font-medium line-clamp-2" : "text-[14.5px] font-medium line-clamp-2"} leading-snug mt-0.5 break-words transition-opacity group-hover:opacity-75`} style={{ color: titleColor }}>
            {product.name}
          </h4>
          {isHorizontalList && product.description && <p className="text-xs text-neutral-500 line-clamp-1 mt-1 hidden @sm:block break-words">{product.description}</p>}
          {swatches.length > 0 && (
            <div className="flex items-center gap-1.5 mt-2" aria-label="Coloris disponibles">
              {swatches.map((sw) => (
                <span
                  key={sw.label}
                  title={sw.label}
                  style={{ backgroundColor: sw.cssColor }}
                  className="w-3 h-3 rounded-full border border-black/15 shrink-0"
                />
              ))}
            </div>
          )}
          {showStockProgressBar && (
            <div className="mt-2"><ProductStockProgressBar sold={soldCount} stock={stockCount} accentColor={primaryColor} /></div>
          )}
        </div>

        <div className={tokens.isGallery ? "mt-2 space-y-2" : "mt-2.5 pt-2.5 border-t border-black/[0.06] space-y-2.5"} style={{ borderColor: !tokens.isGallery ? cardBorderColor || undefined : undefined }}>
          <div className="flex flex-wrap items-baseline gap-2 min-w-0">
            <span data-testid="product-card-price" className="text-[14.5px] font-semibold tracking-tight tabular-nums whitespace-nowrap" style={{ color: resolvedPriceColor }}>
              {displayPrice.toLocaleString("fr-DZ")} DA
            </span>
            {showCompareAtPrice !== false && comparePrice && comparePrice > displayPrice && (
              <span className="text-xs text-neutral-400 line-through tabular-nums whitespace-nowrap">{comparePrice.toLocaleString("fr-DZ")} DA</span>
            )}
          </div>
          {!useOverlayQuickAdd && quickAddButton}
        </div>
      </div>
    </article>
  );
};
