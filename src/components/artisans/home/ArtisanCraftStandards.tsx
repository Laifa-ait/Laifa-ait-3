import React from "react";
import { useTranslation } from "react-i18next";
import { ARTISAN_UI } from "../design/artisanTheme";

export const ArtisanCraftStandards: React.FC = React.memo(() => {
  const { t } = useTranslation();

  const steps = [
    {
      index: "01",
      title: t("oa.home.step1_title", "Demande précise et gratuite"),
      description: t(
        "oa.home.step1_desc",
        "Indiquez la nature des travaux, votre commune et le délai souhaité. Votre demande est transmise directement à l'artisan concerné."
      ),
    },
    {
      index: "02",
      title: t("oa.home.step2_title", "Devis chiffré en messagerie directe"),
      description: t(
        "oa.home.step2_desc",
        "L'artisan formule son montant en dinars et son délai d'intervention. Tous les échanges restent archivés dans votre espace."
      ),
    },
    {
      index: "03",
      title: t("oa.home.step3_title", "Validation, suivi et avis certifié"),
      description: t(
        "oa.home.step3_desc",
        "Acceptez le devis en un clic, suivez chaque étape jusqu'à la fin des travaux puis évaluez la qualité réelle de la prestation."
      ),
    },
  ];

  return (
    <section
      aria-label={t("oa.home.standards_aria", "Comment fonctionne Olma Artisans")}
      className="bg-[var(--oa-surface)] rounded-2xl border border-[var(--oa-border)] shadow-[var(--oa-shadow-card)] p-6 sm:p-8 lg:p-10 space-y-7"
    >
      <div className="space-y-2 max-w-2xl">
        <p className="inline-flex items-center gap-2 text-xs font-semibold text-[#1E242B]">
          <span aria-hidden="true" className="w-5 h-[2.5px] bg-[#F2A900] shrink-0" />
          <span>{t("oa.home.standards_eyebrow", "Méthode & garanties")}</span>
        </p>
        <h2 className={ARTISAN_UI.sectionHeading}>
          {t("oa.home.standards_title", "Un parcours conçu pour des chantiers sans imprévus.")}
        </h2>
        <p className={ARTISAN_UI.sectionSubtitle}>
          {t(
            "oa.home.standards_sub",
            "De la première estimation à la réception des travaux, chaque étape est cadrée et documentée entre le client et l'artisan."
          )}
        </p>
      </div>

      <ol className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-6 border-t border-[var(--oa-border)]">
        {steps.map((step) => (
          <li key={step.index} className="space-y-2">
            <span className="inline-flex items-center gap-2 font-mono text-sm font-bold text-[#F2A900] tabular-nums">
              <span>{step.index}</span>
              <span aria-hidden="true" className="w-4 h-[2px] bg-[#F2A900]/60" />
            </span>
            <h3 className="text-sm font-semibold text-[var(--oa-ink)]">{step.title}</h3>
            <p className="text-xs sm:text-[13px] text-[var(--oa-ink-muted)] leading-relaxed">
              {step.description}
            </p>
          </li>
        ))}
      </ol>
    </section>
  );
});

ArtisanCraftStandards.displayName = "ArtisanCraftStandards";
