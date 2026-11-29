import React from "react";
import { useTranslation } from "react-i18next";
import {
  ShoppingBag,
  Wrench,
  Building2,
  Store,
  Scale,
  Truck,
  Headphones,
  Car,
} from "lucide-react";

interface MobileMenuServicesProps {
  onNavigate: (path: string) => void;
}

export const MobileMenuServices: React.FC<MobileMenuServicesProps> = ({
  onNavigate,
}) => {
  const { t } = useTranslation();

  const services = [
    {
      id: "marketplace",
      title: t("nav.marketplace", "Marketplace"),
      subtitle: t("mobile_menu.service_market_sub", "Catalogue & Offres"),
      icon: ShoppingBag,
      path: "/shop",
    },
    {
      id: "artisans",
      title: t("nav.artisans_brand", "Olma Artisans"),
      subtitle: t("mobile_menu.service_brico_sub", "Artisans & Travaux"),
      icon: Wrench,
      path: "/artisans",
    },
    {
      id: "auto",
      title: t("mobile_menu.service_auto_title", "Olma Auto"),
      subtitle: t("mobile_menu.service_auto_sub", "Motors & Véhicules"),
      icon: Car,
      path: "/auto",
    },
    {
      id: "immo",
      title: t("mobile_menu.service_immo_title", "Olma Immo"),
      subtitle: t("mobile_menu.service_immo_sub", "Location & Vente"),
      icon: Building2,
      path: "/immo",
    },
    {
      id: "shops",
      title: t("mobile_menu.service_shops_title", "Boutiques"),
      subtitle: t("mobile_menu.service_shops_sub", "Marques & Stores"),
      icon: Store,
      path: "/shops",
    },
    {
      id: "comparator",
      title: t("mobile_menu.service_comp_title", "Comparateur"),
      subtitle: t("mobile_menu.service_comp_sub", "Prix & Produits"),
      icon: Scale,
      path: "/compare",
    },
  ];

  return (
    <div className="bg-white p-3.5 rounded-2xl border border-[#E5E2DC] shadow-2xs space-y-2.5">
      <div className="flex items-center justify-between px-0.5">
        <span className="text-[11px] font-bold uppercase tracking-wider text-[#57534E]">
          {t("mobile_menu.services_heading", "Univers & Services Olmart")}
        </span>
        <span className="text-[10px] font-semibold text-[#78716C]">
          {t("mobile_menu.wilayas_count", "69 Wilayas")}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-2">
        {services.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.path)}
              className="flex items-start gap-2.5 p-2.5 rounded-xl bg-[#F7F6F4] hover:bg-[#FFF1F2]/60 border border-[#E5E2DC] hover:border-[#FECDD3] transition-colors text-start cursor-pointer group active:scale-[0.98]"
            >
              <div className="w-7.5 h-7.5 rounded-lg bg-white group-hover:bg-[#9F1239] text-[#141414] group-hover:text-white border border-[#E5E2DC] group-hover:border-[#9F1239] flex items-center justify-center shrink-0 mt-0.5 transition-colors">
                <Icon className="w-4 h-4 stroke-[1.9]" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-[#141414] leading-tight group-hover:text-[#9F1239] transition-colors truncate">
                  {item.title}
                </p>
                <p className="text-[10px] text-[#78716C] font-normal leading-tight mt-0.5 truncate">
                  {item.subtitle}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[#F1EFEA]">
        <button
          type="button"
          onClick={() => onNavigate("/shipping-calculator")}
          className="flex items-center gap-2 p-2 rounded-lg bg-[#F7F6F4] hover:bg-[#EFECE6] text-[#141414] text-xs font-medium transition-colors border border-[#E5E2DC] cursor-pointer"
        >
          <Truck className="w-3.5 h-3.5 text-[#9F1239] shrink-0" />
          <span className="truncate">{t("mobile_menu.shipping_rates", "Tarifs Livraison")}</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate("/support")}
          className="flex items-center gap-2 p-2 rounded-lg bg-[#F7F6F4] hover:bg-[#EFECE6] text-[#141414] text-xs font-medium transition-colors border border-[#E5E2DC] cursor-pointer"
        >
          <Headphones className="w-3.5 h-3.5 text-[#57534E] shrink-0" />
          <span className="truncate">{t("mobile_menu.support_help", "Support & Aide")}</span>
        </button>
      </div>
    </div>
  );
};
