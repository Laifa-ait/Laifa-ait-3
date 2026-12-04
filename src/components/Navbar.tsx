import React, { Suspense, useState, useEffect } from "react";
import { Menu, ShoppingBag, ArrowLeft } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useNavigate, useLocation } from "react-router-dom";
import { useCart } from "../context/CartContext";
import { useShop } from "../context/ShopContext";
import { useUI } from "../context/UIContext";
import { AdvancedSearchbar as Searchbar } from "./Search/AdvancedSearchbar";
import { NavbarTopUtilityBar } from "./Layout/NavbarTopUtilityBar";
import { NavbarDesktopActions } from "./Layout/NavbarDesktopActions";
import { lazyWithRetry } from "../utils/lazyWithRetry";

const SuperAppSwitcherModal = lazyWithRetry(
  () => import("./common/SuperAppSwitcherModal"),
  "SuperAppSwitcherModal",
  { fallbackToNull: true }
);

export interface OlmaLogoProps {
  className?: string;
}

export const OlmaLogo: React.FC<OlmaLogoProps> = ({ className = "w-8 h-8" }) => (
  <svg
    viewBox="92 70 154 175"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    role="img"
    aria-label="Olmart Emblem"
  >
    <g fill="none" stroke="currentColor" strokeLinecap="square" strokeLinejoin="miter">
      <path d="M241 113 L170 74 L98 116 L98 198 L170 239 L241 199" strokeWidth="5.2" />
      <path d="M237 116 L170 80 L104 119 L104 195 L170 233 L237 196" strokeWidth="2.2" />
      <path d="M126 136 L135 123 L198 123 L207 136" strokeWidth="2.8" />
      <path
        d="M126 136 L207 136 L207 140 C207 147 201 152 195 152 C189 152 184 147 184 141 C184 148 179 153 172 153 C165 153 160 148 160 141 C160 148 155 153 148 153 C141 153 136 148 136 141 C136 148 132 152 126 152 C120 152 125 143 126 136 Z"
        strokeWidth="2.8"
      />
      <path d="M132 153 L132 196 L202 196 L202 153" strokeWidth="2.8" />
      <path d="M143 196 L143 162 L161 162 L161 196" strokeWidth="2.8" />
      <circle cx="155" cy="180" r="1.9" fill="#F43F5E" stroke="none" />
      <rect x="171" y="162" width="21" height="21" strokeWidth="2.8" />
    </g>
  </svg>
);

export const Navbar: React.FC = () => {
  const { cart } = useCart();
  const { setSearchQuery, setActiveCategory, setIsSaleFilterActive, setActiveTag } = useShop();
  const { setIsCartOpen, setIsMobileMenuOpen } = useUI();
  const { t, i18n } = useTranslation();
  const isArabic = i18n.language === "ar" || i18n.language?.startsWith("ar");
  const navigate = useNavigate();
  const location = useLocation();
  const isCategoriesPage = location.pathname === "/categories";
  const isProductPage = location.pathname.startsWith("/product/");

  const [isSwitcherOpen, setIsSwitcherOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const cartCount = React.useMemo(
    () => cart.reduce((acc, i) => acc + (i.quantity || 1), 0),
    [cart]
  );

  useEffect(() => {
    let ticking = false;

    const handleScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          setIsScrolled(window.scrollY > 20);
          ticking = false;
        });
        ticking = true;
      }
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const handleLogoClick = () => {
    navigate("/");
    setSearchQuery("");
    setActiveCategory("Tous");
    setIsSaleFilterActive(false);
    setActiveTag(null);
  };

  return (
    <>
      <NavbarTopUtilityBar onOpenSwitcher={() => setIsSwitcherOpen(true)} />

      <nav
        className={`${
          isProductPage
            ? "sticky top-0 left-0 right-0 z-40 bg-white/95 text-[#141414] backdrop-blur-xl border-b border-[#E5E2DC] shadow-xs"
            : `sticky top-0 z-[100] bg-white/95 text-[#141414] backdrop-blur-xl border-b border-[#E5E2DC] transition-shadow duration-200 ${
                isScrolled
                  ? "shadow-[0_8px_28px_rgba(20,20,20,0.08)]"
                  : "shadow-2xs"
              }`
        } py-2 sm:py-2.5`}
      >
        {isProductPage && (
          <div className="flex lg:hidden items-center justify-between w-full gap-2.5 h-11 px-3 pointer-events-auto">
            <button
              type="button"
              onClick={() => {
                if (window.history.length > 2) {
                  navigate(-1);
                } else {
                  navigate("/shop");
                }
              }}
              className="w-9 h-9 rounded-full bg-[#F7F6F4] hover:bg-[#EFECE6] text-[#141414] flex items-center justify-center shrink-0 cursor-pointer border border-[#E5E2DC] shadow-2xs transition-colors active:scale-95"
              aria-label={t("nav.back", "Retour")}
            >
              <ArrowLeft className="w-4 h-4 rtl:rotate-180" />
            </button>

            <div className="flex-1 min-w-0">
              <Searchbar variant="transparent" />
            </div>
          </div>
        )}

        <div
          className={`${
            isProductPage ? "hidden lg:flex" : "flex"
          } flex-col lg:flex-row lg:items-center px-4 sm:px-6 md:px-8 mx-auto w-full max-w-[90rem] justify-between relative gap-2 sm:gap-3 lg:gap-0`}
        >
          <div className="flex items-center justify-between w-full lg:w-auto h-11 sm:h-12">
            {/* Unified Brand Wordmark & Emblem */}
            <div className="flex shrink-0 items-center justify-start lg:w-1/4">
              <button
                type="button"
                onClick={handleLogoClick}
                className="flex items-center gap-2.5 shrink-0 select-none cursor-pointer group bg-transparent border-none p-0 whitespace-nowrap"
                aria-label={t("nav.home_aria", "Accueil Olmart")}
              >
                <div className="w-9 h-9 rounded-xl bg-[#141414] flex items-center justify-center shrink-0 border border-[#262626] shadow-xs group-hover:bg-[#9F1239] group-hover:border-[#9F1239] transition-colors duration-200">
                  <OlmaLogo className="w-5.5 h-5.5 text-white" />
                </div>
                <span className="text-2xl sm:text-3xl font-display font-bold tracking-wider text-[#141414] flex items-center">
                  {isArabic ? (
                    t("nav.brand_name", "أولمارت")
                  ) : (
                    <>
                      OLMA<span className="text-[#9F1239]">RT</span>
                    </>
                  )}
                </span>
              </button>
            </div>

            {/* Actions for Mobile */}
            <div className="flex items-center justify-end gap-1.5 sm:gap-2 lg:hidden relative shrink-0">
              <button
                type="button"
                onClick={() => setIsCartOpen(true)}
                aria-label={t("nav.my_cart", "Mon Panier")}
                className="flex items-center justify-center text-[#141414] hover:text-[#9F1239] hover:bg-[#F7F6F4] transition-colors duration-200 cursor-pointer relative bg-transparent border-none w-10 h-10 rounded-full active:scale-95"
              >
                <ShoppingBag className="w-5 h-5 stroke-[1.8]" />
                {cartCount > 0 && (
                  <span className="absolute -top-0.5 -end-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#9F1239] text-white flex items-center justify-center text-[10px] font-bold shadow-xs border border-white tabular-nums">
                    {cartCount}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => setIsMobileMenuOpen(true)}
                aria-label={t("nav.menu", "Menu")}
                className="flex items-center justify-center text-[#141414] hover:text-[#9F1239] hover:bg-[#F7F6F4] transition-colors duration-200 cursor-pointer bg-transparent border-none w-10 h-10 rounded-full active:scale-95"
              >
                <Menu className="w-5 h-5 stroke-[1.8]" />
              </button>
            </div>
          </div>

          {!isCategoriesPage && (
            <div
              className={`flex-1 flex items-center justify-center w-full px-0 ${
                isProductPage ? "lg:px-12 max-w-2xl" : "lg:px-8 max-w-3xl"
              } order-last lg:order-none gap-2`}
            >
              <div className="w-full">
                <Searchbar variant={isProductPage ? "discreet" : "default"} />
              </div>
            </div>
          )}

          <NavbarDesktopActions cartCount={cartCount} />
        </div>
      </nav>

      {isSwitcherOpen && (
        <Suspense fallback={null}>
          <SuperAppSwitcherModal
            isOpen={isSwitcherOpen}
            onClose={() => setIsSwitcherOpen(false)}
          />
        </Suspense>
      )}
    </>
  );
};
