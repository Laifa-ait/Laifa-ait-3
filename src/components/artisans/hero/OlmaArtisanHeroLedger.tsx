import React from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Check } from "lucide-react";
import { useTranslation } from "react-i18next";

export const HeroCraftGuaranteesBar: React.FC = () => {
  const { t } = useTranslation();

  const guarantees = [
    t("oa.hero.guarantee_1", "Devis gratuit sans engagement"),
    t("oa.hero.guarantee_2", "Messagerie directe sécurisée"),
    t("oa.hero.guarantee_3", "Avis clients vérifiés"),
  ];

  return (
    <div className="mt-7 sm:mt-9 pt-4 sm:pt-5 border-t border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[#F5F6F7]/80">
        {guarantees.map((label) => (
          <span key={label} className="inline-flex items-center gap-1.5">
            <Check className="w-3.5 h-3.5 text-[#F2A900] shrink-0 stroke-[2.2]" />
            <span>{label}</span>
          </span>
        ))}
      </div>
      <Link
        to="/artisans/devenir-artisan"
        className="inline-flex items-center gap-1.5 font-semibold text-[#F2A900] hover:text-[#F5F6F7] transition-colors whitespace-nowrap shrink-0"
      >
        <span>{t("oa.hero.artisan_cta_link", "Vous êtes artisan ? Ouvrir mon espace")}</span>
        <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" />
      </Link>
    </div>
  );
};
