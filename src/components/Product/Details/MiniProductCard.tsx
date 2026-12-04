import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Heart, ShoppingBag, Package } from "lucide-react";
import toast from "react-hot-toast";
import { useTranslation } from "react-i18next";
import { Product } from "../../../domains/product/product.types";
import { formatPrice } from "../../../utils/format";
import { getOptimizedImageUrl } from "../../../utils/imageUtils";
import { useCart } from "../../../context/CartContext";

interface MiniProductCardProps {
  product: Product;
  currentLang?: string;
}

export const MiniProductCard: React.FC<MiniProductCardProps> = ({
  product,
  currentLang = "fr",
}) => {
  const { t } = useTranslation();
  const { wishlist, toggleWishlist, addToCart } = useCart();
  const isWishlisted = wishlist.includes(product.id);

  const currentPrice = Number(product.promoPrice || product.price) || 0;
  const originalPrice =
    product.promoPrice && product.price && product.price > product.promoPrice
      ? product.price
      : null;
  const discountPercent = originalPrice
    ? Math.round(((originalPrice - currentPrice) / originalPrice) * 100)
    : null;
  const title = product.translations?.[currentLang]?.name || product.name;
  const brandOrCategory = product.brand || product.subcategory || product.category || "";
  const imageUrl = product.images?.[0] || product.image || "";

  const [imgFailed, setImgFailed] = useState(!imageUrl);

  useEffect(() => {
    setImgFailed(!imageUrl);
  }, [imageUrl]);

  const handleQuickAdd = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    await addToCart(product, { quantity: 1 });
    toast.success(t("product.added_to_cart", { defaultValue: "Produit ajouté au panier" }));
  };

  const handleWishlistClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    toggleWishlist(product.id);
  };

  return (
    <Link
      to={`/product/${product.id}`}
      onClick={() => {
        window.scrollTo({ top: 0, behavior: "smooth" });
      }}
      className="group relative flex flex-col bg-white rounded-2xl overflow-hidden border border-[#E7E3DC] shadow-[0_4px_16px_rgba(20,20,20,0.03)] hover:shadow-[0_12px_28px_rgba(20,20,20,0.08)] hover:border-[#141414]/25 transition-all duration-300 w-full select-none"
    >
      {/* Square Product Stage with Graceful Fallback */}
      <div className="relative aspect-square w-full overflow-hidden bg-[#F4F1EC] flex items-center justify-center">
        {imgFailed ? (
          <div className="flex flex-col items-center justify-center text-[#8C8881] gap-1.5 px-3">
            <Package className="w-7 h-7 text-[#63605B]" strokeWidth={1.5} />
          </div>
        ) : (
          <img
            src={getOptimizedImageUrl(imageUrl, 500)}
            alt={title}
            loading="lazy"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500 ease-out"
          />
        )}

        {discountPercent && discountPercent > 0 ? (
          <span className="absolute top-2.5 start-2.5 px-2 py-0.5 rounded-md text-[10px] font-extrabold bg-[#9F1239] text-white tabular-nums shadow-xs">
            -{discountPercent}%
          </span>
        ) : null}

        <button
          type="button"
          onClick={handleWishlistClick}
          className={`absolute top-2.5 end-2.5 w-8 h-8 rounded-full backdrop-blur-md flex items-center justify-center transition-all cursor-pointer border ${
            isWishlisted
              ? "bg-[#FFF1F2] border-[#FECDD3] text-[#9F1239]"
              : "bg-white/90 hover:bg-white border-[#E7E3DC] text-[#63605B] hover:text-[#9F1239] shadow-xs"
          }`}
          aria-label="Ajouter aux favoris"
        >
          <Heart className={`w-3.5 h-3.5 ${isWishlisted ? "fill-[#9F1239]" : ""}`} />
        </button>

        <button
          type="button"
          onClick={handleQuickAdd}
          className="absolute bottom-2.5 end-2.5 w-8 h-8 rounded-full bg-white/95 hover:bg-[#141414] hover:text-white text-[#141414] backdrop-blur-md flex items-center justify-center transition-all shadow-xs cursor-pointer border border-[#E7E3DC] active:scale-95 opacity-95 sm:opacity-0 sm:group-hover:opacity-100"
          aria-label={t("add_to_cart", { defaultValue: "Ajouter au panier" })}
        >
          <ShoppingBag className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Product Meta */}
      <div className="p-3 sm:p-3.5 flex flex-col justify-between flex-1 gap-1">
        {brandOrCategory ? (
          <span className="text-[10px] font-bold text-[#63605B] uppercase tracking-wider truncate">
            {brandOrCategory}
          </span>
        ) : null}

        <h3 className="text-xs sm:text-sm font-semibold text-[#141414] group-hover:text-[#9F1239] transition-colors line-clamp-2 leading-snug">
          {title}
        </h3>

        <div className="flex items-baseline gap-1.5 pt-1">
          <span className="text-xs sm:text-sm font-black text-[#141414] tabular-nums">
            {formatPrice(currentPrice)}
          </span>
          {originalPrice ? (
            <span className="text-[10px] text-[#8C8881] line-through tabular-nums font-medium">
              {formatPrice(originalPrice)}
            </span>
          ) : null}
        </div>
      </div>
    </Link>
  );
};
