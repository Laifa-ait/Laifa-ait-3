import React from "react";
import { Info, Mail, Phone, Clock, Megaphone } from "lucide-react";
import { useTranslation } from "react-i18next";
import { GlobalSettingsData, SettingsValidationErrors } from "../../../types/adminSettings";

interface SettingsGeneralTabProps {
  settings: GlobalSettingsData;
  errors: SettingsValidationErrors;
  onChange: <K extends keyof GlobalSettingsData>(key: K, value: GlobalSettingsData[K]) => void;
}

export const SettingsGeneralTab: React.FC<SettingsGeneralTabProps> = ({
  settings,
  errors,
  onChange,
}) => {
  const { t } = useTranslation();

  return (
    <div className="space-y-5">
      {/* Brand Identity & About */}
      <div className="bg-white border border-[#E3E9E5] rounded-xl p-5 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-lg bg-[#E9F4F1] text-[#0D5C4B] flex items-center justify-center shrink-0">
              <Info className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-[#0F1B1D]">{t("À propos d'Olmart")}</h2>
              <p className="text-xs text-[#5F7073]">
                {t("Présentation officielle affichée sur le pied de page, les fiches légales et le menu mobile.")}
              </p>
            </div>
          </div>
          <span className="text-xs font-mono text-[#5F7073] tabular-nums shrink-0">
            {settings.aboutText.length} / 6000
          </span>
        </div>

        <div>
          <textarea
            value={settings.aboutText}
            onChange={(e) => onChange("aboutText", e.target.value)}
            maxLength={6000}
            placeholder={t("Décrivez la mission d'Olmart sur les 69 Wilayas...")}
            className={`w-full px-3.5 py-2.5 rounded-lg border text-sm text-[#0F1B1D] bg-[#F7F8F6] focus:bg-white focus:outline-none transition-colors min-h-[140px] ${
              errors.aboutText ? "border-[#C83E4D]" : "border-[#D4DFD9] focus:border-[#0D5C4B]"
            }`}
          />
          {errors.aboutText && (
            <p className="text-xs font-medium text-[#C83E4D] mt-1.5">{errors.aboutText}</p>
          )}
        </div>
      </div>

      {/* Contact & Support Coordinates */}
      <div className="bg-white border border-[#E3E9E5] rounded-xl p-5 space-y-4">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-lg bg-[#E9F4F1] text-[#0D5C4B] flex items-center justify-center shrink-0">
            <Mail className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-[#0F1B1D]">{t("Coordonnées Support & Relation Client")}</h2>
            <p className="text-xs text-[#5F7073]">
              {t("Informations officielles visibles dans les emails transactionnels et le centre d'aide.")}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#2E4144] mb-1.5">
              {t("Adresse email officielle")}
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-[#839497] absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="email"
                value={settings.supportEmail}
                onChange={(e) => onChange("supportEmail", e.target.value)}
                placeholder="support@olmart.dz"
                className={`w-full h-10 ps-9 pe-3 rounded-lg border text-sm text-[#0F1B1D] bg-[#F7F8F6] focus:bg-white focus:outline-none ${
                  errors.supportEmail ? "border-[#C83E4D]" : "border-[#D4DFD9] focus:border-[#0D5C4B]"
                }`}
              />
            </div>
            {errors.supportEmail && (
              <p className="text-xs font-medium text-[#C83E4D] mt-1">{errors.supportEmail}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#2E4144] mb-1.5">
              {t("Téléphone / Standard SAV")}
            </label>
            <div className="relative">
              <Phone className="w-4 h-4 text-[#839497] absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="tel"
                value={settings.supportPhone}
                onChange={(e) => onChange("supportPhone", e.target.value)}
                placeholder="+213 21 00 00 00"
                className={`w-full h-10 ps-9 pe-3 rounded-lg border text-sm text-[#0F1B1D] bg-[#F7F8F6] focus:bg-white focus:outline-none ${
                  errors.supportPhone ? "border-[#C83E4D]" : "border-[#D4DFD9] focus:border-[#0D5C4B]"
                }`}
              />
            </div>
            {errors.supportPhone && (
              <p className="text-xs font-medium text-[#C83E4D] mt-1">{errors.supportPhone}</p>
            )}
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-[#2E4144] mb-1.5">
              {t("Horaires d'assistance")}
            </label>
            <div className="relative">
              <Clock className="w-4 h-4 text-[#839497] absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={settings.supportHours}
                onChange={(e) => onChange("supportHours", e.target.value)}
                placeholder="Dimanche – Jeudi, 09:00 – 18:00"
                className="w-full h-10 ps-9 pe-3 rounded-lg border border-[#D4DFD9] focus:border-[#0D5C4B] text-sm text-[#0F1B1D] bg-[#F7F8F6] focus:bg-white focus:outline-none"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Global Announcement Banner */}
      <div className="bg-white border border-[#E3E9E5] rounded-xl p-5 space-y-4">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-lg bg-[#FDF6EC] text-[#9A5D12] flex items-center justify-center shrink-0">
              <Megaphone className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-[#0F1B1D]">{t("Bandeau d'annonce global")}</h2>
              <p className="text-xs text-[#5F7073]">
                {t("Diffusez un message prioritaire en haut de la vitrine (livraison spéciale, jours fériés).")}
              </p>
            </div>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={settings.announcementEnabled}
            onClick={() => onChange("announcementEnabled", !settings.announcementEnabled)}
            className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer border-none ${
              settings.announcementEnabled ? "bg-[#0D5C4B]" : "bg-[#D4DFD9]"
            }`}
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                settings.announcementEnabled ? "translate-x-6" : "translate-x-1"
              }`}
            />
          </button>
        </div>

        <div>
          <input
            type="text"
            value={settings.announcementBannerText}
            onChange={(e) => onChange("announcementBannerText", e.target.value)}
            maxLength={220}
            placeholder={t("Ex : Livraison express active sur les 69 Wilayas — Paiement à la livraison disponible.")}
            className={`w-full h-10 px-3.5 rounded-lg border text-sm text-[#0F1B1D] bg-[#F7F8F6] focus:bg-white focus:outline-none ${
              errors.announcementBannerText
                ? "border-[#C83E4D]"
                : "border-[#D4DFD9] focus:border-[#0D5C4B]"
            }`}
          />
          {errors.announcementBannerText && (
            <p className="text-xs font-medium text-[#C83E4D] mt-1">{errors.announcementBannerText}</p>
          )}
        </div>

        {settings.announcementEnabled && settings.announcementBannerText.trim() && (
          <div className="rounded-lg bg-[#0F1B1D] text-white px-4 py-2.5 text-xs font-medium flex items-center justify-between gap-2">
            <span className="text-[#E59A42] font-semibold shrink-0">{t("Aperçu")}</span>
            <span className="truncate">{settings.announcementBannerText}</span>
          </div>
        )}
      </div>
    </div>
  );
};
