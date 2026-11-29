import React, { useState } from "react";
import { ShieldCheck, Scale, FileText, Eye, Edit3 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { GlobalSettingsData } from "../../../types/adminSettings";

interface SettingsLegalTabProps {
  settings: GlobalSettingsData;
  onChange: <K extends keyof GlobalSettingsData>(key: K, value: GlobalSettingsData[K]) => void;
}

type LegalFieldKey = "privacyPolicy" | "refundPolicy" | "registrationRules";

export const SettingsLegalTab: React.FC<SettingsLegalTabProps> = ({ settings, onChange }) => {
  const { t } = useTranslation();
  const [previewMode, setPreviewMode] = useState<Record<LegalFieldKey, boolean>>({
    privacyPolicy: false,
    refundPolicy: false,
    registrationRules: false,
  });

  const togglePreview = (field: LegalFieldKey) =>
    setPreviewMode((prev) => ({ ...prev, [field]: !prev[field] }));

  const sections: {
    key: LegalFieldKey;
    title: string;
    subtitle: string;
    placeholder: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    {
      key: "privacyPolicy",
      title: t("Politique de confidentialité"),
      subtitle: t("Protection des données personnelles, consentement et conservation."),
      placeholder: t("Rédigez la politique de confidentialité Olmart..."),
      icon: ShieldCheck,
    },
    {
      key: "refundPolicy",
      title: t("Politique de retour, litiges & remboursement"),
      subtitle: t("Conditions de médiation séquestre, délais de rétractation et preuves."),
      placeholder: t("Rédigez les conditions de retour et de remboursement..."),
      icon: Scale,
    },
    {
      key: "registrationRules",
      title: t("Conditions Générales d'Utilisation (CGU)"),
      subtitle: t("Règles d'inscription acceptées par les acheteurs et marchands indépendants."),
      placeholder: t("Rédigez les conditions générales d'utilisation..."),
      icon: FileText,
    },
  ];

  return (
    <div className="space-y-5">
      {sections.map((section) => {
        const Icon = section.icon;
        const value = settings[section.key];
        const isPreview = previewMode[section.key];

        return (
          <div key={section.key} className="bg-white border border-[#E3E9E5] rounded-xl p-5 space-y-3.5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-lg bg-[#E9F4F1] text-[#0D5C4B] flex items-center justify-center shrink-0">
                  <Icon className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-[#0F1B1D]">{section.title}</h2>
                  <p className="text-xs text-[#5F7073]">{section.subtitle}</p>
                </div>
              </div>

              <div className="flex items-center gap-3 self-start sm:self-center">
                <span className="text-xs font-mono text-[#5F7073] tabular-nums">
                  {value.length} / 15000
                </span>
                <button
                  type="button"
                  onClick={() => togglePreview(section.key)}
                  className="h-8 px-2.5 rounded-lg bg-[#F7F8F6] hover:bg-[#EFF3F1] border border-[#D4DFD9] text-xs font-semibold text-[#0F1B1D] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  {isPreview ? (
                    <>
                      <Edit3 className="w-3.5 h-3.5 text-[#0D5C4B]" />
                      <span>{t("Éditer")}</span>
                    </>
                  ) : (
                    <>
                      <Eye className="w-3.5 h-3.5 text-[#0D5C4B]" />
                      <span>{t("Aperçu")}</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {isPreview ? (
              <div className="p-4 rounded-lg bg-[#F7F8F6] border border-[#E3E9E5] min-h-[160px] text-sm text-[#2E4144] leading-relaxed whitespace-pre-line">
                {value.trim() ? value : t("Aucun contenu rédigé pour cette charte.")}
              </div>
            ) : (
              <textarea
                value={value}
                onChange={(e) => onChange(section.key, e.target.value)}
                maxLength={15000}
                placeholder={section.placeholder}
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#D4DFD9] focus:border-[#0D5C4B] text-sm text-[#0F1B1D] bg-[#F7F8F6] focus:bg-white focus:outline-none min-h-[160px]"
              />
            )}
          </div>
        );
      })}

      <div className="bg-[#0F1B1D] text-white rounded-xl p-5 flex items-start gap-3.5">
        <div className="w-9 h-9 rounded-lg bg-white/10 flex items-center justify-center text-[#E59A42] shrink-0">
          <ShieldCheck className="w-4 h-4" />
        </div>
        <div>
          <h3 className="text-sm font-bold text-white mb-1">
            {t("Modèle de responsabilité Marketplace Direct Vendeur")}
          </h3>
          <p className="text-xs text-[#C3D3CB] leading-relaxed">
            {t(
              "Olmart agit exclusivement comme tiers technologique de mise en relation sur les 69 Wilayas. Chaque marchand indépendant assume la gestion de ses stocks, ses tarifs et ses expéditions."
            )}
          </p>
        </div>
      </div>
    </div>
  );
};
