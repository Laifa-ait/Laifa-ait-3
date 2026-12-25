import React, { useState } from "react";
import {
  Menu,
  User as UserIcon,
  Heart,
  ShoppingBag,
  Globe,
  Check,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { useCart } from "../../context/CartContext";
import { useUI } from "../../context/UIContext";
import { Language } from "../../domains/home/homepage.types";
import { NotificationCenter } from "../NotificationCenter";
import { UserAvatar } from "../ui/UserAvatar";

interface NavbarDesktopActionsProps {
  cartCount: number;
}

export const NavbarDesktopActions: React.FC<NavbarDesktopActionsProps> = ({
  cartCount,
}) => {
  const { currentUser, userProfile } = useAuth();
  const { wishlist } = useCart();
  const {
    setIsCartOpen,
    setIsWishlistOpen,
    setIsMobileMenuOpen,
    setIsAccountMenuOpen,
  } = useUI();
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();

  const [isLangDropdownOpen, setIsLangDropdownOpen] = useState(false);
  const lang = (i18n.language || "fr").split("-")[0] as Language;

  const setLang = (l: string) => {
    i18n.changeLanguage(l);
  };

  return (
    <div className="hidden lg:flex items-center justify-end gap-2 relative lg:w-1/4 shrink-0">
      <div className="hidden lg:block">
        <NotificationCenter />
      </div>

      {/* Desktop Language Selector */}
      <div className="hidden lg:block relative">
        <button
          type="button"
          onClick={() => setIsLangDropdownOpen(!isLangDropdownOpen)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              setIsLangDropdownOpen(!isLangDropdownOpen);
            } else if (e.key === "Escape") {
              setIsLangDropdownOpen(false);
            }
          }}
          aria-expanded={isLangDropdownOpen}
          aria-haspopup="true"
          aria-label={t("nav.change_language", "Changer de langue")}
          className="flex items-center gap-1.5 text-xs font-semibold text-[#1F2937] hover:text-[#D91E49] hover:bg-[#FFF1F3] border border-[#E5E9F0] hover:border-[#FECDD3] transition-colors duration-200 h-9 px-3 bg-white rounded-xl cursor-pointer whitespace-nowrap shrink-0"
        >
          <Globe className="w-4 h-4 text-[#D91E49]" />
          <span className="uppercase">{lang || "fr"}</span>
        </button>
        {isLangDropdownOpen && (
          <>
            <div
              className="fixed inset-0 z-50 cursor-default"
              onClick={() => setIsLangDropdownOpen(false)}
            />
            <div className="absolute top-full end-0 mt-2 bg-white border border-[#E5E9F0] shadow-[0_8px_20px_rgba(31,41,55,0.08)] z-[60] py-1.5 rounded-xl min-w-[144px] overflow-hidden animate-in fade-in slide-in-from-top-1 duration-200">
              {[
                { code: "fr", name: "Français" },
                { code: "ar", name: "العربية" },
                { code: "en", name: "English" },
              ].map((l) => (
                <button
                  key={l.code}
                  type="button"
                  onClick={() => {
                    setLang(l.code);
                    setIsLangDropdownOpen(false);
                  }}
                  className={`w-full text-start px-3.5 py-2 text-xs sm:text-sm font-medium transition-colors bg-transparent border-none cursor-pointer flex items-center justify-between gap-2 hover:bg-[#F0F2F6] ${
                    lang === l.code
                      ? "text-[#D91E49] font-semibold bg-[#FFF1F3]/60"
                      : "text-[#1F2937]"
                  }`}
                >
                  <span>{l.name}</span>
                  {lang === l.code && <Check className="w-3.5 h-3.5 text-[#D91E49]" />}
                </button>
              ))}
            </div>
          </>
        )}
      </div>

      {/* Wishlist */}
      <button
        type="button"
        onClick={() => setIsWishlistOpen(true)}
        aria-label={t("nav.my_wishlist", "Mes Favoris")}
        className="hidden lg:flex items-center justify-center text-[#1F2937] hover:text-[#D91E49] hover:bg-[#FFF1F3] border border-[#E5E9F0] hover:border-[#FECDD3] transition-colors duration-200 cursor-pointer relative bg-white w-9 h-9 rounded-xl"
      >
        <Heart className="w-4.5 h-4.5 stroke-[1.8]" />
        {wishlist.length > 0 && (
          <span className="absolute -top-1 -end-1 min-w-[17px] h-[17px] px-1 rounded-full bg-[#D91E49] text-white flex items-center justify-center text-[10px] font-bold border border-white tabular-nums">
            {wishlist.length}
          </span>
        )}
      </button>

      {/* Shopping Bag */}
      <button
        type="button"
        onClick={() => setIsCartOpen(true)}
        aria-label={t("nav.my_cart", "Mon Panier")}
        className="flex items-center justify-center text-[#1F2937] hover:text-[#D91E49] hover:bg-[#FFF1F3] border border-[#E5E9F0] hover:border-[#FECDD3] transition-colors duration-200 cursor-pointer relative bg-white w-9 h-9 rounded-xl active:scale-95"
      >
        <ShoppingBag className="w-4.5 h-4.5 stroke-[1.8]" />
        {cartCount > 0 && (
          <span className="absolute -top-1 -end-1 min-w-[17px] h-[17px] px-1 rounded-full bg-[#D91E49] text-white flex items-center justify-center text-[10px] font-bold border border-white tabular-nums">
            {cartCount}
          </span>
        )}
      </button>

      {/* Profile / Account Toggle */}
      <div className="relative">
        <button
          type="button"
          onClick={() => {
            if (!currentUser) {
              navigate("/auth", { replace: true });
            } else {
              setIsAccountMenuOpen(true);
            }
          }}
          aria-haspopup="true"
          aria-label={t("nav.user_account", "Compte utilisateur")}
          className={`flex items-center justify-center transition-colors duration-200 cursor-pointer w-9 h-9 border ${
            currentUser
              ? "p-0.5 rounded-full border-[#D1D8E3] hover:ring-2 hover:ring-[#D91E49]/20 hover:border-[#D91E49] bg-white"
              : "rounded-xl text-[#1F2937] hover:text-[#D91E49] hover:bg-[#FFF1F3] border-[#E5E9F0] hover:border-[#FECDD3] bg-white"
          }`}
        >
          {currentUser ? (
            <UserAvatar
              photoURL={userProfile?.photoURL || currentUser.photoURL}
              displayName={userProfile?.displayName || currentUser.displayName}
              email={currentUser.email}
              providerData={currentUser.providerData}
              size="sm"
              alt={userProfile?.displayName || t("nav.profile_alt", "Profil")}
            />
          ) : (
            <UserIcon className="w-4.5 h-4.5 stroke-[1.8]" />
          )}
        </button>
      </div>

      {/* Desktop Categories & Menu Drawer Button */}
      <button
        type="button"
        onClick={() => setIsMobileMenuOpen(true)}
        className="hidden lg:flex items-center justify-center text-[#1F2937] hover:text-[#D91E49] hover:bg-[#FFF1F3] border border-[#E5E9F0] hover:border-[#FECDD3] transition-colors duration-200 cursor-pointer bg-white w-9 h-9 rounded-xl shrink-0"
        title={t("nav.menu", "Menu")}
        aria-label={t("nav.menu", "Menu")}
      >
        <Menu className="w-4.5 h-4.5 stroke-[1.8]" />
      </button>
    </div>
  );
};
