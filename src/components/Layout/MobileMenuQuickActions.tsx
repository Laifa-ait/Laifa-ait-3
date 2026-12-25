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
    <div className="grid grid-cols-4 gap-1.5">
      {actions.map((act) => {
        const Icon = act.icon;
        return (
          <button
            key={act.id}
            type="button"
            onClick={act.onClick}
            className="flex flex-col items-center justify-start px-1 py-2 rounded-xl bg-white hover:bg-[#FFF1F3]/40 active:scale-95 transition-colors border border-[#E5E9F0] hover:border-[#FECDD3] shadow-[0_1px_2px_rgba(31,41,55,0.04)] group cursor-pointer text-center relative min-w-0"
          >
            <div
              className={`w-8 h-8 rounded-lg flex items-center justify-center border transition-colors ${
                act.accent
                  ? "bg-[#FFF1F3] text-[#D91E49] border-[#FECDD3]"
                  : "bg-[#F0F2F6] text-[#1F2937] border-[#E5E9F0]"
              }`}
            >
              <Icon className="w-4 h-4 stroke-[1.9]" />
            </div>
            <span className="text-[10px] font-semibold text-[#1F2937] mt-1.5 leading-tight text-center whitespace-normal break-words max-w-full">
              {act.label}
            </span>
            {act.badge && (
              <span className="absolute -top-1 -end-1 min-w-[17px] h-[17px] px-1 rounded-full text-[9px] font-bold bg-[#D91E49] text-white flex items-center justify-center shadow-xs border border-white tabular-nums">
                {act.badge}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
};
