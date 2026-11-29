import React, { useEffect, useState } from "react";
import { Heart, ShoppingBag, Trash2, ArrowRight } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { useCart } from "../../context/CartContext";
import { useShop } from "../../context/ShopContext";
import { SideDrawer } from "../SideDrawer";
import { formatPrice } from "../../utils/format";
import { getTranslatedField } from "../../utils/translations";
import { Language } from "../../domains/home/homepage.types";
import { Product } from "../../domains/product/product.types";
import { ProductImage } from "../Product/ProductImage";

export const WishlistDrawer: React.FC<{ isOpen: boolean; onClose: () => void }> = ({ isOpen, onClose }) => {
  const { wishlist, toggleWishlist } = useCart();
  const { fetchProductsByIds } = useShop();
  const [wishlistProducts, setWishlistProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const lang = i18n.language as Language;

  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    if (wishlist.length > 0) {
      setIsLoading(true);
      fetchProductsByIds(wishlist)
        .then((items) => {
          if (!cancelled) setWishlistProducts(items);
        })
        .catch(() => {
          if (!cancelled) setWishlistProducts([]);
        })
        .finally(() => {
          if (!cancelled) setIsLoading(false);
        });
    } else {
      setWishlistProducts([]);
      setIsLoading(false);
    }
    return () => {
      cancelled = true;
    };
  }, [isOpen, wishlist, fetchProductsByIds]);

  return (
    <SideDrawer
      isOpen={isOpen}
      onClose={onClose}
      title={t("wishlist_drawer_title", "Mes Favoris")}
      icon={<Heart className="w-4 h-4" />}
    >
      <div className="flex-1 overflow-y-auto p-5 sm:p-6 bg-[#F7F6F4]">
        {isLoading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((idx) => (
              <div key={idx} className="h-24 rounded-2xl bg-[#E5E2DC]/60 animate-pulse" />
            ))}
          </div>
        ) : wishlistProducts.length === 0 ? (
          <div className="min-h-[68vh] flex flex-col items-center justify-center text-center py-10 px-4">
            <div className="w-16 h-16 bg-[#FFF1F2] border border-[#FECDD3] rounded-2xl flex items-center justify-center mb-5 shadow-xs">
              <Heart className="w-7 h-7 text-[#9F1239] fill-[#9F1239]" />
            </div>
            <h3 className="text-base sm:text-lg font-extrabold text-[#141414] tracking-tight rtl:tracking-normal mb-2">
              {t("wishlist_empty_heading", "Votre liste de favoris est vide")}
            </h3>
            <p className="text-xs sm:text-sm text-[#57534E] font-medium max-w-[270px] leading-relaxed mb-7">
              {t(
                "wishlist_empty_description",
                "Enregistrez vos articles préférés pour les retrouver facilement et comparer vos coups de cœur."
              )}
            </p>
            <button
              type="button"
              onClick={() => {
                onClose();
                navigate("/shop");
              }}
              className="px-6 py-3.5 bg-[#9F1239] hover:bg-[#881337] active:scale-95 text-white font-bold text-xs sm:text-sm tracking-wide rounded-xl flex items-center justify-center gap-2 shadow-sm hover:shadow-md transition-all cursor-pointer border-none"
            >
              <ShoppingBag className="w-4 h-4 shrink-0" />
              <span>{t("wishlist_explore_cta", "Découvrir le catalogue")}</span>
              <ArrowRight className="w-4 h-4 shrink-0 rtl:rotate-180" />
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {wishlistProducts.map((p) => (
              <div
                key={p.id}
                onClick={() => {
                  onClose();
                  navigate(`/product/${p.id}`);
                }}
                className="flex items-center gap-3.5 p-3 rounded-2xl bg-white border border-[#E5E2DC] hover:border-[#CFCAC0] shadow-xs hover:shadow-sm group cursor-pointer transition-all"
              >
                <div className="w-16 h-20 rounded-xl overflow-hidden bg-[#F1EFEA] border border-[#E5E2DC] shrink-0">
                  <ProductImage
                    src={p.image}
                    className="w-full h-full object-cover"
                    alt={getTranslatedField(p, "name", lang)}
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <h4 className="font-bold text-sm text-[#141414] group-hover:text-[#9F1239] line-clamp-2 transition-colors leading-snug">
                    {getTranslatedField(p, "name", lang)}
                  </h4>
                  <p className="text-xs sm:text-sm font-extrabold text-[#9F1239] mt-1 tabular-nums">
                    {formatPrice(p.price)}
                  </p>
                </div>
                <button
                  type="button"
                  aria-label={t("wishlist_remove_item", "Retirer des favoris")}
                  title={t("wishlist_remove_item", "Retirer des favoris")}
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleWishlist(p.id);
                  }}
                  className="w-9 h-9 rounded-xl flex items-center justify-center text-[#78716C] hover:text-[#9F1239] hover:bg-[#FFF1F2] transition-colors shrink-0 cursor-pointer border-none bg-transparent"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </SideDrawer>
  );
};
