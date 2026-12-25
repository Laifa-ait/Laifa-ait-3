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
      <div ref={stickyRef} className="space-y-2 sm:space-y-2.5 pt-0.5">
        <button
          type="button"
          disabled={isCurrentSelectionOutOfStock}
          onClick={() => (onBuyNow ? onBuyNow(quantity) : onAddToCart(quantity))}
          className={`w-full h-10 sm:h-11 rounded-xl flex items-center justify-center gap-2 transition-colors duration-150 border-none active:scale-[0.99] ${
            isCurrentSelectionOutOfStock
              ? "bg-[#E8ECF2] text-[#64748B] cursor-not-allowed"
              : "bg-[#D91E49] hover:bg-[#B8163B] text-white font-semibold shadow-[0_2px_10px_rgba(217,30,73,0.18)] cursor-pointer"
          }`}
        >
          <span className="font-sans font-semibold text-xs sm:text-sm">
            {isCurrentSelectionOutOfStock ? outOfStockLabel : buyNowLabel}
          </span>
          {!isCurrentSelectionOutOfStock && <ArrowRight className="w-4 h-4 rtl:rotate-180" />}
        </button>

        <div className="flex items-center gap-2">
          <div className="h-9 sm:h-10 px-1 bg-[#F0F2F6] rounded-lg flex items-center justify-between gap-1 border border-[#E5E9F0] shrink-0">
            <button
              type="button"
              onClick={handleDecrease}
              disabled={quantity <= 1 || isCurrentSelectionOutOfStock}
              aria-label="Diminuer la quantité"
              className="w-7 h-7 rounded-md bg-white hover:bg-[#FFF1F3] flex items-center justify-center text-[#1F2937] hover:text-[#D91E49] transition-colors disabled:opacity-40 cursor-pointer border border-[#E5E9F0]"
            >
              <Minus className="w-3 h-3" />
            </button>
            <span className="w-6 text-center font-mono font-bold text-xs sm:text-sm text-[#1F2937] tabular-nums">
              {quantity}
            </span>
            <button
              type="button"
              onClick={handleIncrease}
              disabled={quantity >= maxStock || isCurrentSelectionOutOfStock}
              aria-label="Augmenter la quantité"
              className="w-7 h-7 rounded-md bg-white hover:bg-[#FFF1F3] flex items-center justify-center text-[#1F2937] hover:text-[#D91E49] transition-colors disabled:opacity-40 cursor-pointer border border-[#E5E9F0]"
            >
              <Plus className="w-3 h-3" />
            </button>
          </div>

          <button
            type="button"
            disabled={isCurrentSelectionOutOfStock}
            onClick={() => onAddToCart(quantity)}
            className={`flex-1 h-9 sm:h-10 rounded-lg flex items-center justify-center gap-1.5 transition-colors duration-150 border active:scale-[0.99] ${
              isCurrentSelectionOutOfStock
                ? "bg-[#F0F2F6] text-[#64748B] border-[#E5E9F0] cursor-not-allowed"
                : "bg-[#FFF1F3] hover:bg-[#FEE4E8] text-[#D91E49] border-[#FECDD3] font-semibold cursor-pointer"
            }`}
          >
            <ShoppingBag className="w-3.5 h-3.5 stroke-[2]" />
            <span className="text-xs sm:text-[13px] font-semibold whitespace-nowrap">
              {addToCartLabel}
            </span>
          </button>

          <div className="hidden sm:flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onToggleWishlist}
              className={`w-10 h-10 rounded-lg border transition-colors flex items-center justify-center active:scale-95 cursor-pointer ${
                isWishlisted
                  ? "border-[#FECDD3] bg-[#FFF1F3] text-[#D91E49]"
                  : "border-[#E5E9F0] bg-white text-[#475569] hover:border-[#FECDD3] hover:text-[#D91E49]"
              }`}
              aria-label="Ajouter aux favoris"
            >
              <Heart className={`w-4 h-4 ${isWishlisted ? "fill-[#D91E49]" : ""}`} />
            </button>
            <button
              type="button"
              onClick={onShare}
              className="w-10 h-10 rounded-lg bg-white border border-[#E5E9F0] text-[#475569] flex items-center justify-center hover:text-[#D91E49] hover:border-[#FECDD3] active:scale-95 transition-colors cursor-pointer"
              aria-label="Partager"
            >
              <Share2 className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-1.5 pt-2.5 pb-0.5 border-t border-[#E5E9F0]">
          <div className="flex flex-col items-center text-center gap-1 px-0.5">
            <Banknote className="w-3.5 h-3.5 text-[#D91E49]" strokeWidth={1.8} />
            <span className="text-[10px] sm:text-[11px] font-medium text-[#475569] leading-tight">
              {t("product.details.cod_title", { defaultValue: "Paiement à la livraison" })}
            </span>
          </div>
          <div className="flex flex-col items-center text-center gap-1 px-0.5 border-x border-[#E5E9F0]">
            <Truck className="w-3.5 h-3.5 text-[#475569]" strokeWidth={1.8} />
            <span className="text-[10px] sm:text-[11px] font-medium text-[#475569] leading-tight">
              {t("product.details.delivery_69_title", { defaultValue: "Livraison 69 Wilayas" })}
            </span>
          </div>
          <div className="flex flex-col items-center text-center gap-1 px-0.5">
            <RotateCcw className="w-3.5 h-3.5 text-[#475569]" strokeWidth={1.8} />
            <span className="text-[10px] sm:text-[11px] font-medium text-[#475569] leading-tight">
              {t("product.details.return_48h_title", { defaultValue: "Retour sous 48h" })}
            </span>
          </div>
        </div>
      </div>

      {isSticky && (
        <div
          className="fixed bottom-0 start-0 end-0 z-[180] bg-white/95 backdrop-blur-md border-t border-[#E5E9F0] shadow-[0_-4px_16px_rgba(31,41,55,0.06)] px-3 py-2 sm:px-6 animate-in slide-in-from-bottom-6 duration-200"
          style={{ paddingBottom: "calc(env(safe-area-inset-bottom) + 8px)" }}
        >
          <div className="max-w-7xl mx-auto flex items-center justify-between gap-2.5">
            <div className="min-w-0">
              <p className="text-[10px] font-medium text-[#64748B] truncate max-w-[130px] sm:max-w-[260px]">
                {product.name}
              </p>
              <p className="text-sm sm:text-base font-mono font-bold text-[#1F2937] tabular-nums leading-tight">
                {formatPrice(currentPrice * quantity)}
              </p>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                disabled={isCurrentSelectionOutOfStock}
                onClick={() => onAddToCart(quantity)}
                aria-label={addToCartLabel}
                className="h-9 w-9 sm:w-auto sm:px-3.5 rounded-lg bg-[#FFF1F3] hover:bg-[#FEE4E8] border border-[#FECDD3] text-[#D91E49] flex items-center justify-center gap-1.5 transition-colors disabled:opacity-40 cursor-pointer"
              >
                <ShoppingBag className="w-4 h-4" />
                <span className="hidden sm:inline text-xs font-semibold">{addToCartLabel}</span>
              </button>

              <button
                type="button"
                disabled={isCurrentSelectionOutOfStock}
                onClick={() => (onBuyNow ? onBuyNow(quantity) : onAddToCart(quantity))}
                className={`h-9 px-4 sm:px-5 rounded-lg flex items-center justify-center gap-1.5 text-xs sm:text-sm font-semibold transition-colors active:scale-95 border-none ${
                  isCurrentSelectionOutOfStock
                    ? "bg-[#E8ECF2] text-[#64748B] cursor-not-allowed"
                    : "bg-[#D91E49] hover:bg-[#B8163B] text-white cursor-pointer"
                }`}
              >
                <span>
                  {isCurrentSelectionOutOfStock
                    ? outOfStockLabel
                    : t("product.details.order_short", { defaultValue: "Commander" })}
                </span>
                {!isCurrentSelectionOutOfStock && (
                  <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" />
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
