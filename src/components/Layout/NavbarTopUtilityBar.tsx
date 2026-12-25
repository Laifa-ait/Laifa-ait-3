import React from "react";
import {
  ShoppingBag,
  Wrench,
  Car,
  Building2,
  Store,
  Scale,
  Truck,
  Headphones,
  LayoutGrid,
} from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useAuth } from "../../context/AuthContext";

interface NavbarTopUtilityBarProps {
  onOpenSwitcher: () => void;
}

export const NavbarTopUtilityBar: React.FC<NavbarTopUtilityBarProps> = ({
  onOpenSwitcher,
}) => {
  const { t } = useTranslation();
  const location = useLocation();
  const navigate = useNavigate();
  const { currentUser, userProfile } = useAuth();

  const isActivePaths = (prefixes: string[], includeRoot = false) => {
    if (includeRoot && location.pathname === "/") return true;
    return prefixes.some((prefix) => location.pathname.startsWith(prefix));
  };

  const getNavLinkClass = (active: boolean) =>
    `px-2.5 py-1 rounded-lg text-xs font-medium transition-colors duration-200 flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
      active
        ? "bg-[#FFF1F3] text-[#D91E49] font-semibold border border-[#FECDD3]"
        : "text-[#4B5563] hover:text-[#1F2937] hover:bg-white border border-transparent"
    }`;

  return (
    <div
      id="olmart-top-utility-bar"
      className="bg-[#F0F2F6] text-[#4B5563] text-xs font-medium px-4 sm:px-6 lg:px-10 py-1.5 gap-4 overflow-x-auto whitespace-nowrap scrollbar-hide justify-between items-center relative hidden lg:flex border-b border-[#E5E9F0]"
    >
      <div className="flex items-center mx-auto w-full max-w-[90rem] justify-between relative z-10">
        {/* Universes Navigation Hub */}
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onOpenSwitcher}
            className="px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors duration-200 flex items-center gap-1.5 bg-white text-[#1F2937] border border-[#D1D8E3] hover:bg-[#FFF1F3] hover:border-[#FECDD3] hover:text-[#D91E49] cursor-pointer group me-1 whitespace-nowrap shrink-0"
            title={t("nav.open_switcher", "Ouvrir le commutateur d'univers Olmart Super-App")}
          >
            <LayoutGrid className="w-3.5 h-3.5 text-[#D91E49]" />
            <span>{t("nav.universes", "Univers")}</span>
          </button>

          <Link to="/" className={getNavLinkClass(isActivePaths(["/shop"], true))}>
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>{t("nav.marketplace", "Marketplace")}</span>
          </Link>

          <Link
            to="/artisans"
            className={getNavLinkClass(isActivePaths(["/artisans", "/bricolage"]))}
          >
            <Wrench className="w-3.5 h-3.5" />
            <span>{t("nav.artisans_brand", "Olma Artisans")}</span>
          </Link>

          <Link to="/auto" className={getNavLinkClass(isActivePaths(["/auto"]))}>
            <Car className="w-3.5 h-3.5" />
            <span>{t("nav.auto", "Olma Auto")}</span>
          </Link>

          <Link to="/immo" className={getNavLinkClass(isActivePaths(["/immo"]))}>
            <Building2 className="w-3.5 h-3.5" />
            <span>{t("nav.immo", "Olma Immo")}</span>
          </Link>

          <Link to="/shops" className={getNavLinkClass(isActivePaths(["/shops"]))}>
            <Store className="w-3.5 h-3.5" />
            <span>{t("nav.shops", "Boutiques")}</span>
          </Link>

          <Link
            to="/compare"
            className={getNavLinkClass(isActivePaths(["/compare", "/comparator"]))}
          >
            <Scale className="w-3.5 h-3.5" />
            <span>{t("nav.comparator", "Comparateur")}</span>
          </Link>
        </div>

        {/* Quick Tools & Seller CTA */}
        <div className="flex items-center gap-3 text-xs font-medium shrink-0">
          <Link
            to="/shipping-calculator"
            className="text-[#4B5563] hover:text-[#D91E49] transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Truck className="w-3.5 h-3.5 text-[#D91E49]" />
            <span>{t("shipping_calc", "Tarifs Livraison 69 Wilayas")}</span>
          </Link>

          <span className="text-[#D1D8E3]" aria-hidden="true">·</span>

          <Link
            to="/support"
            className="text-[#4B5563] hover:text-[#D91E49] transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Headphones className="w-3.5 h-3.5 text-[#64748B]" />
            <span>{t("support", "Aide & Support")}</span>
          </Link>

          <span className="text-[#D1D8E3]" aria-hidden="true">·</span>

          <button
            type="button"
            onClick={() => {
              if (
                currentUser &&
                (userProfile?.role === "seller" ||
                  userProfile?.role === "admin" ||
                  userProfile?.role === "superadmin")
              ) {
                navigate("/dashboard/seller");
              } else if (currentUser) {
                navigate("/seller-onboarding");
              } else {
                navigate("/auth?role=seller");
              }
            }}
            className="px-3 py-1 rounded-lg bg-[#D91E49] hover:bg-[#B8163B] active:bg-[#9B1232] text-white font-semibold transition-colors duration-200 cursor-pointer border-none text-[11px] whitespace-nowrap shrink-0"
          >
            {t("sell_on_olma", "Vendre sur Olmart")}
          </button>
        </div>
      </div>
    </div>
  );
};
