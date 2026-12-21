import React from "react";
import { Link } from "react-router-dom";
import { Wrench, Percent, Banknote, ShieldCheck, Truck, ArrowUpRight, AlertTriangle } from "lucide-react";
import { useTranslation } from "react-i18next";
import { GlobalSettingsData, SettingsValidationErrors } from "../../../types/adminSettings";
import { AdminToggleSwitch } from "../../../components/ui/Admin/AdminToggleSwitch";

interface SettingsOperationsTabProps {
  settings: GlobalSettingsData;
  errors: SettingsValidationErrors;
  onChange: <K extends keyof GlobalSettingsData>(key: K, value: GlobalSettingsData[K]) => void;
}

export const SettingsOperationsTab: React.FC<SettingsOperationsTabProps> = ({
  settings,
  errors,
  onChange,
}) => {
  const { t } = useTranslation();

  return (
    <div className="space-y-5">
      <div className="bg-white border border-[#E3E9E5] rounded-xl p-5 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[#E3E9E5]">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-lg bg-[#E9F4F1] text-[#0D5C4B] flex items-center justify-center shrink-0">
              <Percent className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-[#0F1B1D]">{t("Paramètres commerciaux & commissions")}</h2>
              <p className="text-xs text-[#5F7073]">
                {t("Seuils globaux appliqués aux commandes et taux de commission par défaut.")}
              </p>
            </div>
          </div>
          <Link
            to="/dashboard/admin/categories"
            className="text-xs font-semibold text-[#0D5C4B] hover:text-[#084236] inline-flex items-center gap-1 whitespace-nowrap"
          >
            <span>{t("Commissions par catégorie")}</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#2E4144] mb-1.5">
              {t("Commande minimum (DZD)")}
            </label>
            <div className="relative">
              <Banknote className="w-4 h-4 text-[#839497] absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="number"
                min={0}
                max={10000000}
                step={50}
                value={settings.minOrderAmountDzd}
                onChange={(e) => onChange("minOrderAmountDzd", Number(e.target.value) || 0)}
                className={`w-full h-10 ps-9 pe-3 rounded-lg border text-sm font-mono tabular-nums text-[#0F1B1D] bg-[#F7F8F6] focus:bg-white focus:outline-none ${
                  errors.minOrderAmountDzd ? "border-[#C83E4D]" : "border-[#D4DFD9] focus:border-[#0D5C4B]"
                }`}
              />
            </div>
            {errors.minOrderAmountDzd && (
              <p className="text-xs font-medium text-[#C83E4D] mt-1">{errors.minOrderAmountDzd}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#2E4144] mb-1.5">
              {t("Commission globale par défaut (%)")}
            </label>
            <div className="relative">
              <Percent className="w-4 h-4 text-[#839497] absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="number"
                min={0}
                max={50}
                step={0.5}
                value={settings.defaultCommissionRatePercent}
                onChange={(e) => onChange("defaultCommissionRatePercent", Number(e.target.value) || 0)}
                className={`w-full h-10 ps-9 pe-3 rounded-lg border text-sm font-mono tabular-nums text-[#0F1B1D] bg-[#F7F8F6] focus:bg-white focus:outline-none ${
                  errors.defaultCommissionRatePercent ? "border-[#C83E4D]" : "border-[#D4DFD9] focus:border-[#0D5C4B]"
                }`}
              />
            </div>
            {errors.defaultCommissionRatePercent && (
              <p className="text-xs font-medium text-[#C83E4D] mt-1">{errors.defaultCommissionRatePercent}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#2E4144] mb-1.5">
              {t("Auto-confirmation livraison (jours)")}
            </label>
            <div className="relative">
              <Truck className="w-4 h-4 text-[#839497] absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="number"
                min={1}
                max={60}
                step={1}
                value={settings.autoConfirmDeliveryDays}
                onChange={(e) => onChange("autoConfirmDeliveryDays", Number(e.target.value) || 1)}
                className={`w-full h-10 ps-9 pe-3 rounded-lg border text-sm font-mono tabular-nums text-[#0F1B1D] bg-[#F7F8F6] focus:bg-white focus:outline-none ${
                  errors.autoConfirmDeliveryDays ? "border-[#C83E4D]" : "border-[#D4DFD9] focus:border-[#0D5C4B]"
                }`}
              />
            </div>
            {errors.autoConfirmDeliveryDays && (
              <p className="text-xs font-medium text-[#C83E4D] mt-1">{errors.autoConfirmDeliveryDays}</p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
          <div className="p-4 rounded-lg bg-[#F7F8F6] border border-[#E3E9E5] flex items-center justify-between gap-4">
            <div className="min-w-0">
              <p className="text-sm font-semibold text-[#0F1B1D]">{t("Paiement à la livraison (COD)")}</p>
              <p className="text-xs text-[#5F7073]">
                {t("Autoriser le règlement en espèces à réception sur les 69 Wilayas.")}
              </p>
            </div>
            <AdminToggleSwitch
              checked={settings.codEnabled}
              onChange={(val) => onChange("codEnabled", val)}
              ariaLabel={t("Activer le paiement à la livraison")}
            />
          </div>

          <div className="p-4 rounded-lg bg-[#F7F8F6] border border-[#E3E9E5] flex items-center justify-between gap-4">
            <div className="min-w-0">
              <p className="text-sm font-semibold text-[#0F1B1D]">{t("Mode de médiation avec retenue (option héritée)")}</p>
              <p className="text-xs text-[#5F7073]">
                {t("Désactivé par défaut : Olmart opère en mise en relation directe sans séquestre de fonds.")}
              </p>
            </div>
            <AdminToggleSwitch
              checked={settings.escrowProtectionEnabled}
              onChange={(val) => onChange("escrowProtectionEnabled", val)}
              ariaLabel={t("Activer le mode de médiation avec retenue")}
            />
          </div>
        </div>
      </div>

      <div
        className={`rounded-xl p-5 border space-y-4 ${
          settings.maintenanceMode ? "bg-[#FDF0F2] border-[#C83E4D]/40" : "bg-white border-[#E3E9E5]"
        }`}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div
              className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                settings.maintenanceMode ? "bg-[#C83E4D] text-white" : "bg-[#EFF3F1] text-[#2E4144]"
              }`}
            >
              {settings.maintenanceMode ? <AlertTriangle className="w-4 h-4" /> : <Wrench className="w-4 h-4" />}
            </div>
            <div>
              <h2 className="text-sm font-bold text-[#0F1B1D]">{t("Mode Maintenance Plateforme")}</h2>
              <p className="text-xs text-[#5F7073]">
                {t("Affiche une page de maintenance aux visiteurs tout en conservant l'accès Console Admin.")}
              </p>
            </div>
          </div>
          <AdminToggleSwitch
            checked={settings.maintenanceMode}
            onChange={(val) => onChange("maintenanceMode", val)}
            ariaLabel={t("Activer le mode maintenance")}
            danger
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#2E4144] mb-1.5">
            {t("Message affiché aux utilisateurs")}
          </label>
          <textarea
            value={settings.maintenanceMessage}
            onChange={(e) => onChange("maintenanceMessage", e.target.value)}
            maxLength={400}
            rows={2}
            className={`w-full px-3.5 py-2.5 rounded-lg border text-sm text-[#0F1B1D] bg-white focus:outline-none ${
              errors.maintenanceMessage ? "border-[#C83E4D]" : "border-[#D4DFD9] focus:border-[#0D5C4B]"
            }`}
          />
          {errors.maintenanceMessage && (
            <p className="text-xs font-medium text-[#C83E4D] mt-1">{errors.maintenanceMessage}</p>
          )}
        </div>

        <div className="pt-2 border-t border-[#E3E9E5] flex items-center justify-between text-xs">
          <span className="inline-flex items-center gap-1.5 text-[#5F7073]">
            <ShieldCheck className="w-4 h-4 text-[#0D5C4B]" />
            {t("Toutes les modifications de réglages sont journalisées.")}
          </span>
          <Link
            to="/dashboard/admin/audit-logs"
            className="font-semibold text-[#0D5C4B] hover:text-[#084236] inline-flex items-center gap-1 whitespace-nowrap"
          >
            <span>{t("Journal d'audit")}</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
};
