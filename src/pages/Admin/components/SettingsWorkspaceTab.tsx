import React from "react";
import { SlidersHorizontal, PanelLeft, RefreshCw, Sparkles, RotateCcw, Command } from "lucide-react";
import { useTranslation } from "react-i18next";
import toast from "react-hot-toast";
import { useAdminPreferences } from "../../../hooks/useAdminPreferences";
import { AdminDensity, AutoRefreshInterval } from "../../../types/adminSettings";

export const SettingsWorkspaceTab: React.FC = () => {
  const { t } = useTranslation();
  const { preferences, updatePreferences, resetPreferences } = useAdminPreferences();

  const densityOptions: { value: AdminDensity; label: string; desc: string }[] = [
    {
      value: "comfortable",
      label: t("Standard (Confortable)"),
      desc: t("Espacement équilibré pour la lecture prolongée et la modération."),
    },
    {
      value: "compact",
      label: t("Haute Densité (Compact)"),
      desc: t("Lignes de tableaux resserrées (36px) pour superviser plus de commandes par écran."),
    },
  ];

  const refreshOptions: { value: AutoRefreshInterval; label: string }[] = [
    { value: 0, label: t("Manuel uniquement") },
    { value: 30, label: t("Toutes les 30 sec") },
    { value: 60, label: t("Toutes les 60 sec") },
    { value: 300, label: t("Toutes les 5 min") },
  ];

  return (
    <div className="space-y-5">
      {/* Density Control */}
      <div className="bg-white border border-[#E3E9E5] rounded-xl p-5 space-y-4">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-lg bg-[#E9F4F1] text-[#0D5C4B] flex items-center justify-center shrink-0">
            <SlidersHorizontal className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-[#0F1B1D]">{t("Densité d'affichage Dashboard 2.0")}</h2>
            <p className="text-xs text-[#5F7073]">
              {t("Appliquée instantanément aux tableaux, marges et listes de la console administrateur.")}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {densityOptions.map((opt) => {
            const active = preferences.density === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => updatePreferences({ density: opt.value })}
                className={`p-4 rounded-lg border text-start transition-colors cursor-pointer ${
                  active
                    ? "bg-[#E9F4F1] border-[#0D5C4B] text-[#0F1B1D]"
                    : "bg-[#F7F8F6] border-[#E3E9E5] text-[#2E4144] hover:border-[#C3D3CB]"
                }`}
              >
                <p className="text-sm font-bold">{opt.label}</p>
                <p className="text-xs text-[#5F7073] mt-1">{opt.desc}</p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Sidebar & Motion Switches */}
      <div className="bg-white border border-[#E3E9E5] rounded-xl p-5 space-y-3.5">
        <div className="p-4 rounded-lg bg-[#F7F8F6] border border-[#E3E9E5] flex items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <PanelLeft className="w-4 h-4 text-[#0D5C4B] mt-0.5 shrink-0" />
            <div>
              <p className="text-sm font-semibold text-[#0F1B1D]">
                {t("Barre latérale réduite par défaut (Mode Rail)")}
              </p>
              <p className="text-xs text-[#5F7073]">
                {t("Libère 188 px de largeur horizontale supplémentaire pour les tableaux larges.")}
              </p>
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={preferences.sidebarCollapsed}
            onClick={() => updatePreferences({ sidebarCollapsed: !preferences.sidebarCollapsed })}
            className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer border-none ${
              preferences.sidebarCollapsed ? "bg-[#0D5C4B]" : "bg-[#D4DFD9]"
            }`}
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                preferences.sidebarCollapsed ? "translate-x-6" : "translate-x-1"
              }`}
            />
          </button>
        </div>

        <div className="p-4 rounded-lg bg-[#F7F8F6] border border-[#E3E9E5] flex items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Sparkles className="w-4 h-4 text-[#0D5C4B] mt-0.5 shrink-0" />
            <div>
              <p className="text-sm font-semibold text-[#0F1B1D]">
                {t("Réduire les animations d'interface")}
              </p>
              <p className="text-xs text-[#5F7073]">
                {t("Transitions instantanées recommandées pour les opérations répétitives à haut volume.")}
              </p>
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={preferences.reducedAnimations}
            onClick={() => updatePreferences({ reducedAnimations: !preferences.reducedAnimations })}
            className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer border-none ${
              preferences.reducedAnimations ? "bg-[#0D5C4B]" : "bg-[#D4DFD9]"
            }`}
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                preferences.reducedAnimations ? "translate-x-6" : "translate-x-1"
              }`}
            />
          </button>
        </div>
      </div>

      {/* Live Auto-Refresh Interval */}
      <div className="bg-white border border-[#E3E9E5] rounded-xl p-5 space-y-4">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-lg bg-[#E9F4F1] text-[#0D5C4B] flex items-center justify-center shrink-0">
            <RefreshCw className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-[#0F1B1D]">
              {t("Rafraîchissement automatique des KPIs")}
            </h2>
            <p className="text-xs text-[#5F7073]">
              {t("Actualise automatiquement la Vue d'Ensemble uniquement lorsque l'onglet est actif.")}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {refreshOptions.map((opt) => {
            const active = preferences.autoRefreshSeconds === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => updatePreferences({ autoRefreshSeconds: opt.value })}
                className={`h-10 px-3 rounded-lg border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? "bg-[#0D5C4B] border-[#0D5C4B] text-white"
                    : "bg-[#F7F8F6] border-[#E3E9E5] text-[#2E4144] hover:border-[#C3D3CB]"
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        <div className="pt-3 border-t border-[#E3E9E5] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-[#5F7073]">
            <Command className="w-3.5 h-3.5 text-[#0D5C4B]" />
            <span>
              {t("Astuce : appuyez sur")} <kbd className="font-mono px-1.5 py-0.5 rounded bg-[#F7F8F6] border border-[#D4DFD9] text-[#0F1B1D]">⌘K</kbd> {t("ou")} <kbd className="font-mono px-1.5 py-0.5 rounded bg-[#F7F8F6] border border-[#D4DFD9] text-[#0F1B1D]">Ctrl+K</kbd> {t("pour naviguer partout.")}
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              resetPreferences();
              toast.success(t("Préférences locales réinitialisées."));
            }}
            className="h-9 px-3 rounded-lg bg-white hover:bg-[#F7F8F6] border border-[#D4DFD9] text-xs font-semibold text-[#2E4144] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap self-start sm:self-center"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{t("Réinitialiser l'interface")}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
