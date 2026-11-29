import React, { useMemo } from "react";
import { ShoppingBag, Package, Trash2, Plus, Minus } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { useCart } from "../../context/CartContext";
import { SideDrawer } from "../SideDrawer";
import { formatPrice } from "../../utils/format";
import { getTranslatedField } from "../../utils/translations";
import { Language } from "../../domains/home/homepage.types";
import { getOptimizedImageUrl } from "../../utils/imageUtils";
import { useConfirm } from "../../hooks/useConfirm";
import { CartItem } from "../../domains/product/product.types";
import { CartDrawerFooter } from "./CartDrawerFooter";

export const CartDrawer: React.FC<{ isOpen: boolean; onClose: () => void }> = ({ isOpen, onClose }) => {
  const { cart, removeFromCart, updateQuantity, totalPrice, getCartItemPrice } = useCart();
  const { confirm: showConfirmModal, ConfirmationDialog } = useConfirm();
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const lang = i18n.language as Language;

  const groupedCart = useMemo(() => {
    const groups: Record<string, { sellerName: string; items: (CartItem & { originalIndex: number })[]; total: number }> = {};
    cart.forEach((item, index) => {
      const sellerId = item.sellerId || "unknown";
      const sellerName = item.sellerName || item.shopName || "Boutique Partenaire";
      if (!groups[sellerId]) {
        groups[sellerId] = { sellerName, items: [], total: 0 };
      }
      groups[sellerId].items.push({ ...item, originalIndex: index });
      groups[sellerId].total += getCartItemPrice(item) * item.quantity;
    });
    return groups;
  }, [cart, getCartItemPrice]);

  return (
    <SideDrawer
      isOpen={isOpen}
      onClose={onClose}
      title={t("cart_drawer_title", "Mon Panier")}
      icon={<ShoppingBag className="w-4 h-4" />}
    >
      <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5 bg-[#F7F6F4]">
        {cart.length === 0 ? (
          <div className="min-h-[68vh] flex flex-col items-center justify-center text-center space-y-5 px-4 py-10">
            <div className="w-16 h-16 bg-[#FFF1F2] rounded-2xl flex items-center justify-center text-[#9F1239] border border-[#FECDD3]">
              <Package className="w-8 h-8" />
            </div>
            <div className="space-y-1.5 max-w-xs">
              <h3 className="text-base sm:text-lg font-extrabold text-[#141414]">
                {t("cart_empty_title", "Votre panier est vide")}
              </h3>
              <p className="text-[#57534E] text-xs sm:text-sm leading-relaxed font-medium">
                {t("cart_empty_desc", "Découvrez nos sélections et ajoutez vos articles préférés.")}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                onClose();
                navigate("/shop");
              }}
              className="w-full max-w-xs py-3.5 px-6 rounded-xl bg-[#9F1239] hover:bg-[#881337] text-white font-bold text-sm shadow-sm active:scale-95 transition-all cursor-pointer flex items-center justify-center gap-2 border-none"
            >
              {t("cart_explore_shop", "Explorer le catalogue")}
            </button>
          </div>
        ) : (
          <>
            {Object.keys(groupedCart).length > 1 && (
              <div className="rounded-xl bg-[#FFF1F2] border border-[#FECDD3] p-3 text-[11px] font-semibold text-[#881337] leading-snug">
                {Object.keys(groupedCart).length} vendeurs = {Object.keys(groupedCart).length} colis séparés. Chaque vendeur reçoit uniquement sa demande et expédie son propre colis.
              </div>
            )}
            {Object.values(groupedCart).map((group, groupIdx) => {
              const totalParcels = Object.keys(groupedCart).length;
              const groupUnits = group.items.reduce((acc, it) => acc + (it.quantity || 1), 0);
              const threshold = 5000;
              const remaining = Math.max(0, threshold - group.total);
              const progress = Math.min(100, (group.total / threshold) * 100);

              return (
                <div
                  key={groupIdx}
                  className="bg-white rounded-2xl p-4 sm:p-5 shadow-xs border border-[#E5E2DC] flex flex-col gap-4"
                >
                  <div className="flex flex-col gap-2 border-b border-[#F1EFEA] pb-3">
                    <div className="flex justify-between items-center">
                      <div className="flex items-center gap-2">
                        <span className="bg-[#141414] text-white text-[10px] rtl:text-xs font-sans font-bold uppercase tracking-wider px-2 py-0.5 rounded-md">
                          {t("Colis", "Colis")} {groupIdx + 1}{totalParcels > 1 ? `/${totalParcels}` : ""}
                        </span>
                        <h3 className="font-sans font-bold text-sm text-[#141414] leading-none">
                          {group.sellerName}
                        </h3>
                      </div>
                      <span className="text-xs font-semibold text-[#57534E]">
                        {groupUnits} {t("article(s)", "article(s)")}
                      </span>
                    </div>

                    {remaining > 0 ? (
                      <div className="space-y-1.5 pt-1">
                        <p className="text-[11px] sm:text-xs font-semibold text-[#57534E]">
                          {t("Ajoutez encore", "Ajoutez encore")}{" "}
                          <span className="text-[#9F1239] font-bold tabular-nums">{formatPrice(remaining)}</span>{" "}
                          {t("pour amortir la livraison !", "pour amortir la livraison !")}
                        </p>
                        <div className="h-1.5 w-full bg-[#F1EFEA] rounded-full overflow-hidden">
                          <div
                            className="h-full bg-[#9F1239] transition-all duration-500 rounded-full"
                            style={{ width: `${progress}%` }}
                          />
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-1.5 pt-1">
                        <p className="text-[11px] sm:text-xs font-bold text-[#141414]">
                          {t("Frais de livraison optimisés pour ce vendeur", "Frais de livraison optimisés pour ce vendeur")}
                        </p>
                        <div className="h-1.5 w-full bg-[#FFF1F2] rounded-full overflow-hidden">
                          <div className="h-full bg-[#9F1239] w-full rounded-full" />
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="space-y-3.5 divide-y divide-[#F1EFEA]">
                    {group.items.map((item: CartItem & { originalIndex: number }, i: number) => (
                      <div key={i} className={`flex gap-3.5 group/item ${i > 0 ? "pt-3.5" : ""}`}>
                        <div className="w-20 h-24 rounded-xl overflow-hidden bg-[#F7F6F4] shrink-0 border border-[#E5E2DC] relative">
                          <img
                            loading="lazy"
                            src={getOptimizedImageUrl(item.image, 200)}
                            className="w-full h-full object-cover"
                            alt={getTranslatedField(item, "name", lang)}
                          />
                        </div>
                        <div className="flex-1 flex flex-col justify-between min-w-0">
                          <div>
                            <div className="flex justify-between items-start gap-2">
                              <h4 className="font-bold text-xs sm:text-sm text-[#141414] line-clamp-2 leading-snug">
                                {getTranslatedField(item, "name", lang)}
                              </h4>
                              <button
                                type="button"
                                aria-label="Supprimer l'article"
                                onClick={async () => {
                                  const ok = await showConfirmModal(
                                    t("cart_confirm_remove", "Êtes-vous sûr de vouloir retirer cet article de votre panier ?"),
                                    t("cart_remove_title", "Retirer un article")
                                  );
                                  if (ok) removeFromCart(item.originalIndex);
                                }}
                                className="w-8 h-8 rounded-lg flex items-center justify-center text-[#78716C] hover:text-[#9F1239] hover:bg-[#FFF1F2] transition-colors shrink-0 cursor-pointer border-none bg-transparent active:scale-95"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                            {item.selectedVariant && (
                              <p className="text-[11px] font-semibold text-[#57534E] mt-0.5 truncate">
                                {item.selectedVariant}
                              </p>
                            )}
                            <p className="text-xs font-bold text-[#9F1239] mt-1 tabular-nums">
                              {formatPrice(getCartItemPrice(item))}
                            </p>
                          </div>

                          <div className="flex items-center justify-between mt-2 pt-1">
                            <div className="flex items-center gap-1.5 bg-[#F7F6F4] rounded-xl p-0.5 border border-[#E5E2DC]">
                              <button
                                type="button"
                                aria-label="Diminuer la quantité"
                                disabled={item.quantity <= 1}
                                onClick={() => updateQuantity(item.originalIndex, item.quantity - 1)}
                                className="w-8 h-8 rounded-lg flex items-center justify-center text-[#141414] disabled:text-[#CFCAC0] hover:bg-white active:scale-90 transition-all cursor-pointer border-none bg-transparent"
                              >
                                <Minus className="w-3.5 h-3.5" />
                              </button>
                              <span className="text-xs sm:text-sm font-sans font-extrabold min-w-[24px] text-center text-[#141414] tabular-nums">
                                {item.quantity}
                              </span>
                              <button
                                type="button"
                                aria-label="Augmenter la quantité"
                                onClick={() => updateQuantity(item.originalIndex, item.quantity + 1)}
                                className="w-8 h-8 rounded-lg flex items-center justify-center text-[#141414] hover:bg-white active:scale-90 transition-all cursor-pointer border-none bg-transparent"
                              >
                                <Plus className="w-3.5 h-3.5" />
                              </button>
                            </div>
                            <p className="text-sm sm:text-base font-sans font-extrabold text-[#141414] tabular-nums">
                              {formatPrice(getCartItemPrice(item) * item.quantity)}
                            </p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </>
        )}
      </div>

      {cart.length > 0 && <CartDrawerFooter totalPrice={totalPrice} onClose={onClose} />}
      <ConfirmationDialog />
    </SideDrawer>
  );
};
