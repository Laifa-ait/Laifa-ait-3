import React from "react";
import { useNavigate } from "react-router-dom";
import { CheckCircle2, ArrowRight } from "lucide-react";
import { useTranslation } from "react-i18next";
import { ArtisanProfile } from "../../types/artisan";
import { ARTISAN_UI } from "./design/artisanTheme";
import { localizeTradeName } from "../../utils/artisanI18n";

interface ArtisanApplySuccessProps {
  artisan: ArtisanProfile;
}

export const ArtisanApplySuccess: React.FC<ArtisanApplySuccessProps> = ({ artisan }) => {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const displayName = artisan.professionalName || artisan.fullName || "Artisan";
  const tradeLabel = localizeTradeName(artisan.tradeId, artisan.tradeName || "Artisan", i18n.language);

  return (
    <div className="bg-[var(--oa-surface)] rounded-2xl p-7 sm:p-10 border border-[var(--oa-border)] shadow-[var(--oa-shadow-card)] text-center space-y-6 max-w-xl mx-auto">
      <div className="w-14 h-14 rounded-xl bg-[var(--oa-accent-tint)] text-[var(--oa-accent)] flex items-center justify-center mx-auto">
        <CheckCircle2 className="w-7 h-7" />
      </div>

      <div className="space-y-2">
        <h2 className="font-display text-2xl sm:text-[28px] font-semibold text-[var(--oa-ink)] tracking-[-0.02em] leading-[1.15]">
          {t("oa.apply.success_heading", "Profil artisan créé avec succès")}
        </h2>
        <p className="text-sm text-[var(--oa-ink-secondary)] leading-relaxed">
          {t("oa.apply.success_thanks", "Merci")}{" "}
          <strong className="text-[var(--oa-ink)]">{displayName}</strong>.{" "}
          {t("oa.apply.success_file_for", "Votre dossier pour le métier")}{" "}
          <strong className="text-[var(--oa-ink)]">{tradeLabel}</strong>{" "}
          {t("oa.apply.success_in", "à")}{" "}
          <strong className="text-[var(--oa-ink)]">{artisan.wilaya || "Algérie"}</strong>{" "}
          {t("oa.apply.success_recorded", "est bien enregistré")}
          {artisan.id ? (
            <>
              {" "}
              {t("oa.apply.success_ref", "sous la référence")}{" "}
              <span className="font-mono font-semibold text-[var(--oa-accent)]">{artisan.id}</span>
            </>
          ) : null}.
        </p>
      </div>

      <div className="p-4 rounded-xl bg-[var(--oa-canvas)] border border-[var(--oa-border)] text-start text-xs text-[var(--oa-ink-secondary)] space-y-2">
        <p className="font-semibold text-[var(--oa-ink)]">
          {t("oa.apply.next_steps", "Prochaines étapes :")}
        </p>
        <ul className="list-disc list-inside space-y-1">
          <li>{t("oa.apply.step1", "Vérification de votre dossier par l'équipe Olmart sous 24 à 48 heures.")}</li>
          <li>{t("oa.apply.step2", "Vous pouvez déjà préparer votre portfolio et consulter les annonces clients.")}</li>
          <li>{t("oa.apply.step3", "Dès validation, publiez vos offres de prestations dans votre wilaya.")}</li>
        </ul>
      </div>

      <div className="flex flex-col sm:flex-row gap-3 justify-center pt-1">
        <button
          type="button"
          onClick={() => navigate("/artisans/dashboard")}
          className={`${ARTISAN_UI.primaryBtn} h-11 px-6 text-sm`}
        >
          <span>{t("oa.apply.go_space", "Accéder à mon espace artisan")}</span>
          <ArrowRight className="w-4 h-4 rtl:rotate-180" />
        </button>
        <button
          type="button"
          onClick={() => navigate("/artisans")}
          className={`${ARTISAN_UI.secondaryBtn} h-11 px-6 text-sm`}
        >
          <span>{t("oa.quotes.explore_offers", "Explorer les offres")}</span>
        </button>
      </div>
    </div>
  );
};
