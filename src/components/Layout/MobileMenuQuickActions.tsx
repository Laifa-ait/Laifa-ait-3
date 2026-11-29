import React from "react";
import { useTranslation } from "react-i18next";
import { ShoppingBag, Heart, Package, ShoppingCart } from "lucide-react";
import { useCart } from "../../context/CartContext";
import { useAuth } from "../../context/AuthContext";

interface MobileMenuQuickActionsProps {
  onNavigate: (path: string) => void;
  onClose: () => void;
  onOpenCart?: () => void;
  onOpenWishlist?: () => void;
}

export const MobileMenuQuickActions: React.FC<MobileMenuQuickActionsProps> = ({
  onNavigate,
  onClose,
  onOpenCart,
  onOpenWishlist,
}) => {
  const { t } = useTranslation();
  const { currentUser } = useAuth();
  const { cart = [], wishlist = [] } = useCart();
  const cartCount = cart.reduce(
    (acc: number, it: { quantity?: number }) => acc + (it.quantity || 1),
    0
  );
  const wishlistCount = Array.isArray(wishlist) ? wishlist.length : 0;

  const actions = [
    {
      id: "catalog",
      label: t("mobile_menu.action_catalog", "Catalogue"),
      icon: ShoppingBag,
      accent: false,
      onClick: () => onNavigate("/shop"),
    },
    {
      id: "wishlist",
      label: t("mobile_menu.action_wishlist", "Favoris"),
      icon: Heart,
      accent: true,
      badge: wishlistCount > 0 ? String(wishlistCount) : undefined,
      onClick: () => {
        onClose();
        if (onOpenWishlist) {
          onOpenWishlist();
        } else {
          onNavigate("/shop");
        }
      },
    },
    {
      id: "orders",
      label: t("mobile_menu.action_orders", "Commandes"),
      icon: Package,
      accent: false,
      onClick: () => {
        if (currentUser) {
          onNavigate("/dashboard/buyer?tab=orders");
        } else {
          onNavigate("/auth");
        }
      },
    },
    {
      id: "cart",
      label: t("mobile_menu.action_cart", "Panier"),
      icon: ShoppingCart,
      accent: true,
      badge: cartCount > 0 ? String(cartCount) : undefined,
      onClick: () => {
        onClose();
        if (onOpenCart) onOpenCart();
      },
    },
  ];

  return (
    <div className="grid grid-cols-4 gap-2">
      {actions.map((act) => {
        const Icon = act.icon;
        return (
          <button
            key={act.id}
            type="button"
            onClick={act.onClick}
            className="flex flex-col items-center justify-center p-2.5 rounded-2xl bg-white hover:bg-[#FAF9F7] active:scale-95 transition-all border border-[#E5E2DC] hover:border-[#CFCAC0] shadow-2xs group cursor-pointer text-center relative"
          >
            <div
              className={`w-9 h-9 rounded-xl flex items-center justify-center transition-transform group-hover:scale-105 border ${
                act.accent
                  ? "bg-[#FFF1F2] text-[#9F1239] border-[#FECDD3]"
                  : "bg-[#F7F6F4] text-[#141414] border-[#E5E2DC]"
              }`}
            >
              <Icon className="w-4.5 h-4.5 stroke-[1.9]" />
            </div>
            <span className="text-[11px] font-semibold text-[#141414] mt-1.5 truncate max-w-full">
              {act.label}
            </span>
            {act.badge && (
              <span className="absolute -top-1 -end-1 min-w-[18px] h-[18px] px-1 rounded-full text-[9px] font-bold bg-[#9F1239] text-white flex items-center justify-center shadow-xs border border-white tabular-nums">
                {act.badge}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
};
