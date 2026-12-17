import React from "react";
import { useTranslation } from "react-i18next";
import { ShoppingBag, Building2, Wrench, Store, Car, ChevronRight, Check } from "lucide-react";
import { SuperAppVertical } from "../../types/superApp";

const VERTICAL_ICONS = {
  ShoppingBag,
  Building2,
  Wrench,
  Store,
  Car,
};

interface SuperAppBentoGridProps {
  verticals: SuperAppVertical[];
  activeId: string;
  onSelect: (route: string) => void;
}

export const SuperAppBentoGrid: React.FC<SuperAppBentoGridProps> = ({
  verticals,
  activeId,
  onSelect,
}) => {
  const { t } = useTranslation();

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-3.5">
      {verticals.map((v) => {
        const Icon = VERTICAL_ICONS[v.iconName];
        const active = v.id === activeId;

        return (
          <button
            key={v.id}
            type="button"
            onClick={() => onSelect(v.route)}
            className={`group relative p-4 sm:p-5 rounded-2xl text-start transition-colors duration-200 cursor-pointer border flex flex-col justify-between ${
              active
                ? "bg-[#FFF1F2]/50 border-[#9F1239] ring-1 ring-[#9F1239]/20"
                : "bg-white hover:bg-[#FAF9F7] border-[#E5E2DC] hover:border-[#CFCAC0]"
            }`}
          >
            <div>
              <div className="flex items-center justify-between gap-2 mb-3.5">
                <div
                  className={`w-11 h-11 rounded-xl flex items-center justify-center transition-colors duration-200 ${
                    active
                      ? "bg-[#9F1239] text-white"
                      : "bg-[#141414] text-white group-hover:bg-[#9F1239]"
                  }`}
                >
                  <Icon className="w-5 h-5" />
                </div>

                <div className="flex items-center gap-2 text-[11px] font-semibold">
                  {active && <span className="text-[#9F1239] font-bold">{t("superapp.active", "Actif")}</span>}
                  {active && <span aria-hidden="true" className="text-[#CFCAC0]">·</span>}
                  <span className="text-[#57534E]">{t(`superapp.v.${v.id}.badge`, v.badge)}</span>
                </div>
              </div>

              <h4 className="text-base font-bold text-[#141414] group-hover:text-[#9F1239] transition-colors tracking-tight">
                {t(`superapp.v.${v.id}.name`, v.name)}
              </h4>
              <p className="text-xs text-[#57534E] font-normal mt-1 leading-relaxed line-clamp-2">
                {t(`superapp.v.${v.id}.desc`, v.description)}
              </p>
            </div>

            <div className="mt-4 pt-3 border-t border-[#F1EFEA] flex items-center justify-between text-xs">
              <span className="font-semibold text-[#57534E]">{t(`superapp.v.${v.id}.metrics`, v.metrics)}</span>
              <span
                className={`inline-flex items-center gap-1 px-3 py-1 rounded-lg font-bold text-xs transition-colors duration-200 ${
                  active
                    ? "bg-[#9F1239] text-white"
                    : "bg-[#F7F6F4] text-[#141414] group-hover:bg-[#141414] group-hover:text-white"
                }`}
              >
                {active ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    <span>{t("superapp.current", "En cours")}</span>
                  </>
                ) : (
                  <>
                    <span>{t("superapp.open", "Ouvrir")}</span>
                    <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5 rtl:rotate-180 transition-transform" />
                  </>
                )}
              </span>
            </div>
          </button>
        );
      })}
    </div>
  );
};
