import React, { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Home, LayoutGrid, Heart, ShoppingBag, User as UserIcon } from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { useUI } from "../context/UIContext";
import { CurvedBottomNav, CurvedNavItem } from "./ui/CurvedBottomNav";

interface MobileBottomNavProps {
  hideOnRoutes?: string[];
}

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({ hideOnRoutes = [] }) => {
  const { t } = useTranslation();
  const { currentUser } = useAuth();
  const { cart, wishlist } = useCart();
  const {
    isCartOpen,
    setIsCartOpen,
    isWishlistOpen,
    setIsWishlistOpen,
    isMobileMenuOpen,
    isAccountMenuOpen,
    setIsAccountMenuOpen,
    isStickyBuyBarVisible,
  } = useUI();
  const location = useLocation();
  const navigate = useNavigate();

  const cartCount = useMemo(
    () => cart.reduce((acc, item) => acc + (item.quantity || 1), 0),
    [cart]
  );

  const isProductDetailPage = location.pathname.startsWith("/product/");

  const isHidden =
    isCartOpen ||
    isWishlistOpen ||
    isMobileMenuOpen ||
    isAccountMenuOpen ||
    isStickyBuyBarVisible ||
    isProductDetailPage ||
    hideOnRoutes.some(
      (route) =>
        location.pathname === route ||
        location.pathname.startsWith(route + "/") ||
        (route.length > 1 && location.pathname.startsWith(route))
    );

  const activeId = useMemo(() => {
    if (isCartOpen || location.pathname === "/cart") return "cart";
    if (isWishlistOpen || location.pathname === "/wishlist") return "wishlist";
    if (
      isAccountMenuOpen ||
      location.pathname.startsWith("/auth") ||
      location.pathname.startsWith("/login") ||
      location.pathname.startsWith("/register") ||
      location.pathname.startsWith("/onboarding") ||
      location.pathname.startsWith("/verify-email") ||
      location.pathname.startsWith("/forgot-password") ||
      location.pathname.startsWith("/dashboard") ||
      location.pathname.startsWith("/profile") ||
      location.pathname.startsWith("/account")
    ) {
      return "account";
    }
    if (
      location.pathname === "/categories" ||
      location.pathname.startsWith("/category") ||
      location.pathname.startsWith("/univers") ||
      location.pathname === "/shop" ||
      location.pathname.startsWith("/catalogue")
    ) {
      return "categories";
    }
    return "home";
  }, [isCartOpen, isWishlistOpen, isAccountMenuOpen, location.pathname]);

  if (isHidden) {
    return null;
  }

  const navItems: CurvedNavItem[] = [
    {
      id: "home",
      label: t("bottomnav.home", "Accueil"),
      icon: Home,
      ariaLabel: t("bottomnav.home", "Accueil"),
      onClick: () => {
        setIsCartOpen(false);
        setIsWishlistOpen(false);
        setIsAccountMenuOpen(false);
        navigate("/");
      },
    },
    {
      id: "categories",
      label: t("bottomnav.rayons", "Rayons"),
      icon: LayoutGrid,
      ariaLabel: t("bottomnav.categories", "Catégories"),
      onClick: () => {
        setIsCartOpen(false);
        setIsWishlistOpen(false);
        setIsAccountMenuOpen(false);
        navigate("/categories");
      },
    },
    {
      id: "wishlist",
      label: t("bottomnav.favorites", "Favoris"),
      icon: Heart,
      ariaLabel:
        wishlist.length > 0
          ? `${t("bottomnav.favorites", "Favoris")} (${wishlist.length})`
          : t("bottomnav.favorites", "Favoris"),
      badge: wishlist.length > 0 ? wishlist.length : undefined,
      onClick: () => {
        setIsCartOpen(false);
        setIsAccountMenuOpen(false);
        setIsWishlistOpen(!isWishlistOpen);
      },
    },
    {
      id: "cart",
      label: t("bottomnav.cart", "Panier"),
      icon: ShoppingBag,
      ariaLabel:
        cartCount > 0
          ? `${t("bottomnav.cart", "Panier")} (${cartCount})`
          : t("bottomnav.cart", "Panier"),
      badge: cartCount > 0 ? (cartCount > 99 ? "99+" : cartCount) : undefined,
      onClick: () => {
        setIsWishlistOpen(false);
        setIsAccountMenuOpen(false);
        setIsCartOpen(!isCartOpen);
      },
    },
    {
      id: "account",
      label: t("bottomnav.account_short", "Compte"),
      icon: UserIcon,
      ariaLabel: t("bottomnav.account", "Mon compte"),
      onClick: () => {
        setIsCartOpen(false);
        setIsWishlistOpen(false);
        if (!currentUser) {
          navigate("/auth");
          return;
        }
        setIsAccountMenuOpen(!isAccountMenuOpen);
      },
    },
  ];

  return (
    <div className="md:hidden fixed bottom-0 inset-x-0 z-[200] pointer-events-none">
      <div className="pointer-events-auto">
        <CurvedBottomNav
          items={navItems}
          activeId={activeId}
          onChange={() => {}}
        />
      </div>
    </div>
  );
};
