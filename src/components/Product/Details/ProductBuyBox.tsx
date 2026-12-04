import React, { useState, useEffect } from "react";
import {
  ShoppingBag,
  Minus,
  Plus,
  Heart,
  Share2,
  Banknote,
  Truck,
  RotateCcw,
  ArrowRight,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { Product } from "../../../domains/product/product.types";
import { useUI } from "../../../context/UIContext";
import { formatPrice } from "../../../utils/format";

interface BuyBoxProps {
  product: Product;
  currentPrice: number;
  isCurrentSelectionOutOfStock: boolean;
  onAddToCart: (quantity?: number) => void;
  onBuyNow?: (quantity?: number) => void;
  onToggleWishlist: () => void;
  wishlist: string[];
  onShare: () => void;
  stickyRef?: React.Ref<HTMLDivElement>;
  isSticky?: boolean;
}

export const ProductBuyBox: React.FC<BuyBoxProps> = ({
  product,
  currentPrice,
  isCurrentSelectionOutOfStock,
  onAddToCart,
  onBuyNow,
  onToggleWishlist,
  wishlist,
  onShare,
  stickyRef,
  isSticky,
}) => {
  const { t } = useTranslation();
  const [quantity, setQuantity] = useState(1);
  const { setIsStickyBuyBarVisible } = useUI();

  useEffect(() => {
    setIsStickyBuyBarVisible(Boolean(isSticky));
    return () => {
      setIsStickyBuyBarVisible(false);
    };
  }, [isSticky, setIsStickyBuyBarVisible]);

  const maxStock = product.stock && product.stock > 0 ? product.stock : 99;

  const handleDecrease = () => {
    setQuantity((prev) => Math.max(1, prev - 1));
  };

  const handleIncrease = () => {
    setQuantity((prev) => Math.min(maxStock, prev + 1));
  };

  const isWishlisted = wishlist.includes(product.id);
  const buyNowLabel = t("buy_now", { defaultValue: "Commander maintenant" });
  const addToCartLabel = t("add_to_cart", { defaultValue: "Ajouter au panier" });
  const outOfStockLabel = t("out_of_stock", { defaultValue: "Rupture de stock" });

  return (
    <>
      {/* Inline High-Converting Buy Box */}
      <div ref={stickyRef} className="space-y-3.5 pt-1">
        {/* Primary Action: Instant Order (Bordeaux #9F1239) */}
        <button
          type="button"
          disabled={isCurrentSelectionOutOfStock}
          onClick={() => (onBuyNow ? onBuyNow(quantity) : onAddToCart(quantity))}
          className={`w-full h-13 sm:h-14 rounded-2xl flex items-center justify-center gap-2.5 transition-all duration-200 border-none active:scale-[0.99] ${
            isCurrentSelectionOutOfStock
              ? "bg-[#E7E3DC] text-[#8C8881] cursor-not-allowed"
              : "bg-[#9F1239] hover:bg-[#881337] text-white font-bold shadow-[0_8px_24px_rgba(159,18,57,0.22)] cursor-pointer"
          }`}
        >
          <span className="font-sans font-bold text-sm sm:text-[15px] tracking-wide">
            {isCurrentSelectionOutOfStock ? outOfStockLabel : buyNowLabel}
          </span>
          {!isCurrentSelectionOutOfStock && <ArrowRight className="w-4 h-4 rtl:rotate-180" />}
        </button>

        {/* Secondary Row: Stepper + Add to Cart (Obsidian) + Desktop Quick Icons */}
        <div className="flex items-center gap-2.5">
          {/* Quantity Stepper */}
          <div className="h-12 px-1.5 bg-[#FAF8F5] rounded-xl flex items-center justify-between gap-1.5 border border-[#E7E3DC] shrink-0">
            <button
              type="button"
              onClick={handleDecrease}
              disabled={quantity <= 1 || isCurrentSelectionOutOfStock}
              aria-label="Diminuer la quantité"
              className="w-8 h-8 rounded-lg bg-white hover:bg-[#F0EDE7] flex items-center justify-center text-[#141414] transition-colors disabled:opacity-40 cursor-pointer border border-[#E7E3DC]/60"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <span className="w-7 text-center font-bold text-sm text-[#141414] tabular-nums">
              {quantity}
            </span>
            <button
              type="button"
              onClick={handleIncrease}
              disabled={quantity >= maxStock || isCurrentSelectionOutOfStock}
              aria-label="Augmenter la quantité"
              className="w-8 h-8 rounded-lg bg-white hover:bg-[#F0EDE7] flex items-center justify-center text-[#141414] transition-colors disabled:opacity-40 cursor-pointer border border-[#E7E3DC]/60"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Add to Cart Button (Obsidian #141414) */}
          <button
            type="button"
            disabled={isCurrentSelectionOutOfStock}
            onClick={() => onAddToCart(quantity)}
            className={`flex-1 h-12 rounded-xl flex items-center justify-center gap-2 transition-all duration-200 border active:scale-[0.99] ${
              isCurrentSelectionOutOfStock
                ? "bg-[#FAF8F5] text-[#8C8881] border-[#E7E3DC] cursor-not-allowed"
                : "bg-[#141414] hover:bg-[#262626] text-white border-[#141414] font-semibold cursor-pointer"
            }`}
          >
            <ShoppingBag className="w-4 h-4 stroke-[2.2]" />
            <span className="text-xs sm:text-sm font-bold tracking-wide whitespace-nowrap">
              {addToCartLabel}
            </span>
          </button>

          {/* Desktop Quick Wishlist & Share */}
          <div className="hidden sm:flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onToggleWishlist}
              className={`w-12 h-12 rounded-xl border transition-all flex items-center justify-center active:scale-95 cursor-pointer ${
                isWishlisted
                  ? "border-[#FECDD3] bg-[#FFF1F2] text-[#9F1239]"
                  : "border-[#E7E3DC] bg-white text-[#63605B] hover:border-[#141414]/40 hover:text-[#9F1239]"
              }`}
              aria-label="Ajouter aux favoris"
            >
              <Heart className={`w-4.5 h-4.5 ${isWishlisted ? "fill-[#9F1239]" : ""}`} />
            </button>
            <button
              type="button"
              onClick={onShare}
              className="w-12 h-12 rounded-xl bg-white border border-[#E7E3DC] text-[#63605B] flex items-center justify-center hover:text-[#141414] hover:border-[#141414]/40 active:scale-95 transition-all cursor-pointer"
              aria-label="Partager"
            >
              <Share2 className="w-4.5 h-4.5" />
            </button>
          </div>
        </div>

        {/* 3-Pillar Algerian E-Commerce Trust Strip (Zero nested boxes) */}
        <div className="grid grid-cols-3 gap-2 pt-3 pb-1 border-t border-[#F0EDE7]">
          <div className="flex flex-col items-center text-center gap-1 px-1">
            <Banknote className="w-4 h-4 text-[#9F1239]" strokeWidth={1.75} />
            <span className="text-[11px] font-semibold text-[#141414] leading-tight">
              {t("product.details.cod_title", { defaultValue: "Paiement à la livraison" })}
            </span>
          </div>
          <div className="flex flex-col items-center text-center gap-1 px-1 border-x border-[#F0EDE7]">
            <Truck className="w-4 h-4 text-[#141414]" strokeWidth={1.75} />
            <span className="text-[11px] font-semibold text-[#141414] leading-tight">
              {t("product.details.delivery_69_title", { defaultValue: "Livraison 69 Wilayas" })}
            </span>
          </div>
          <div className="flex flex-col items-center text-center gap-1 px-1">
            <RotateCcw className="w-4 h-4 text-[#141414]" strokeWidth={1.75} />
            <span className="text-[11px] font-semibold text-[#141414] leading-tight">
              {t("product.details.return_48h_title", { defaultValue: "Retour sous 48h" })}
            </span>
          </div>
        </div>
      </div>

      {/* Dedicated Fixed Mobile & Scrolled Conversion Bar */}
      {isSticky && (
        <div
          className="fixed bottom-0 left-0 right-0 z-[180] bg-white/95 backdrop-blur-md border-t border-[#E7E3DC] shadow-[0_-8px_30px_rgba(20,20,20,0.08)] px-3.5 py-2.5 sm:px-6 animate-in slide-in-from-bottom-6 duration-200"
          style={{ paddingBottom: "calc(env(safe-area-inset-bottom) + 10px)" }}
        >
          <div className="max-w-7xl mx-auto flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-[#63605B] truncate max-w-[130px] sm:max-w-[260px]">
                {product.name}
              </p>
              <p className="text-base sm:text-lg font-black text-[#141414] tabular-nums leading-tight">
                {formatPrice(currentPrice * quantity)}
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                disabled={isCurrentSelectionOutOfStock}
                onClick={() => onAddToCart(quantity)}
                aria-label={addToCartLabel}
                className="h-11 w-11 sm:w-auto sm:px-4 rounded-xl bg-[#FAF8F5] hover:bg-[#F0EDE7] border border-[#E7E3DC] text-[#141414] flex items-center justify-center gap-2 transition-colors disabled:opacity-40 cursor-pointer"
              >
                <ShoppingBag className="w-4 h-4" />
                <span className="hidden sm:inline text-xs font-bold">{addToCartLabel}</span>
              </button>

              <button
                type="button"
                disabled={isCurrentSelectionOutOfStock}
                onClick={() => (onBuyNow ? onBuyNow(quantity) : onAddToCart(quantity))}
                className={`h-11 px-5 sm:px-6 rounded-xl flex items-center justify-center gap-2 text-xs sm:text-sm font-bold transition-all active:scale-95 border-none ${
                  isCurrentSelectionOutOfStock
                    ? "bg-[#E7E3DC] text-[#8C8881] cursor-not-allowed"
                    : "bg-[#9F1239] hover:bg-[#881337] text-white shadow-sm cursor-pointer"
                }`}
              >
                <span>
                  {isCurrentSelectionOutOfStock
                    ? outOfStockLabel
                    : t("product.details.order_short", { defaultValue: "Commander" })}
                </span>
                {!isCurrentSelectionOutOfStock && (
                  <ArrowRight className="w-4 h-4 rtl:rotate-180" />
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
