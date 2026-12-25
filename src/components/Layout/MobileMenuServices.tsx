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
    <div className="bg-white p-3 rounded-2xl border border-[#E5E9F0] shadow-[0_1px_3px_rgba(31,41,55,0.04)] space-y-2.5">
      <div className="flex items-center justify-between px-0.5">
        <span className="text-[11px] font-bold text-[#475569]">
          {t("mobile_menu.services_heading", "Univers & Services Olmart")}
        </span>
        <span className="text-[10px] font-medium text-[#64748B]">
          {t("mobile_menu.wilayas_count", "69 Wilayas")}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-1.5">
        {services.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.path)}
              className="flex items-start gap-2 p-2 rounded-xl bg-[#F6F8FB] hover:bg-[#FFF1F3]/60 border border-[#E5E9F0] hover:border-[#FECDD3] transition-colors text-start cursor-pointer group active:scale-[0.98]"
            >
              <div className="w-7 h-7 rounded-lg bg-white group-hover:bg-[#D91E49] text-[#1F2937] group-hover:text-white border border-[#E5E9F0] group-hover:border-[#D91E49] flex items-center justify-center shrink-0 mt-0.5 transition-colors">
                <Icon className="w-3.5 h-3.5 stroke-[1.9]" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-bold text-[#1F2937] leading-tight group-hover:text-[#D91E49] transition-colors">
                  {item.title}
                </p>
                <p className="text-[10px] text-[#475569] font-normal leading-tight mt-0.5">
                  {item.subtitle}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-2 gap-1.5 pt-2 border-t border-[#F0F2F6]">
        <button
          type="button"
          onClick={() => onNavigate("/shipping-calculator")}
          className="flex items-center gap-1.5 px-2 py-2 rounded-lg bg-[#F6F8FB] hover:bg-[#E8ECF2] text-[#1F2937] text-[11px] font-medium transition-colors border border-[#E5E9F0] cursor-pointer text-start"
        >
          <Truck className="w-3.5 h-3.5 text-[#D91E49] shrink-0" />
          <span className="leading-tight">{t("mobile_menu.shipping_rates", "Tarifs Livraison")}</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate("/support")}
          className="flex items-center gap-1.5 px-2 py-2 rounded-lg bg-[#F6F8FB] hover:bg-[#E8ECF2] text-[#1F2937] text-[11px] font-medium transition-colors border border-[#E5E9F0] cursor-pointer text-start"
        >
          <Headphones className="w-3.5 h-3.5 text-[#475569] shrink-0" />
          <span className="leading-tight">{t("mobile_menu.support_help", "Support & Aide")}</span>
        </button>
      </div>
    </div>
  );
};
