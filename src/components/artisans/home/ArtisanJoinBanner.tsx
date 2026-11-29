import React from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useAuth } from "../../../context/AuthContext";
import { ARTISAN_UI } from "../design/artisanTheme";
import { buildArtisanAuthUrl } from "../../../utils/authRedirect";

export const ArtisanJoinBanner: React.FC = React.memo(() => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { currentUser } = useAuth();

  const handleOpenArtisanSpace = () => {
    if (!currentUser) {
      navigate(buildArtisanAuthUrl("/artisans/devenir-artisan", "signup"));
    } else {
      navigate("/artisans/dashboard");
    }
  };

  return (
    <section
      aria-label={t("oa.nav.artisan_space", "Espace Artisan")}
      className="rounded-2xl bg-[#1E242B] text-[#F5F6F7] border border-white/10 shadow-[var(--oa-shadow-card)] p-6 sm:p-8 lg:p-10"
    >
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-2.5 max-w-2xl">
          <p className="inline-flex items-center gap-2 text-xs font-semibold text-[#F2A900]">
            <span aria-hidden="true" className="w-5 h-[2.5px] bg-[#F2A900] shrink-0" />
            <span>{t("oa.home.join_eyebrow", "Espace Professionnel")}</span>
          </p>
          <h2 className="font-display text-2xl sm:text-[28px] font-bold tracking-[-0.025em] leading-[1.15] text-[#F5F6F7] text-balance">
            {t("oa.home.join_title", "Développez votre clientèle sur tout le territoire.")}
          </h2>
          <p className="text-xs sm:text-sm text-[#F5F6F7]/75 leading-relaxed">
            {t(
              "oa.home.join_desc",
              "Publiez vos prestations, répondez aux demandes de devis qualifiées dans votre wilaya et gérez vos chantiers depuis un tableau de bord dédié."
            )}
          </p>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-1 text-xs font-medium text-[#F5F6F7]/65">
            <span>{t("oa.home.join_perk1", "Inscription gratuite")}</span>
            <span aria-hidden="true" className="text-[#F2A900]/60">·</span>
            <span>{t("oa.home.join_perk2", "Sans commission cachée")}</span>
            <span aria-hidden="true" className="text-[#F2A900]/60">·</span>
            <span>{t("oa.home.join_perk3", "69 wilayas couvertes")}</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={handleOpenArtisanSpace}
            className={`${ARTISAN_UI.primaryBtn} h-11 px-5 text-xs sm:text-[13px]`}
          >
            <span>{t("oa.home.join_cta_new", "Ouvrir mon espace artisan")}</span>
            <ArrowRight className="w-3.5 h-3.5 shrink-0 rtl:rotate-180" />
          </button>

          <button
            type="button"
            onClick={() => navigate("/artisans/annonces")}
            className="inline-flex items-center justify-center h-11 px-4 rounded-lg border border-white/25 hover:border-[#F2A900] hover:bg-white/8 text-xs sm:text-[13px] font-semibold text-[#F5F6F7] transition-colors cursor-pointer whitespace-nowrap"
          >
            {t("oa.home.browse_broadcasts", "Voir les annonces clients")}
          </button>
        </div>
      </div>
    </section>
  );
});

ArtisanJoinBanner.displayName = "ArtisanJoinBanner";
