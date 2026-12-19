import React, { useState, useEffect, useCallback, useMemo } from "react";
import { Save, RotateCcw, Info, Settings2, Scale, SlidersHorizontal, CheckCircle2, AlertCircle } from "lucide-react";
import toast from "react-hot-toast";
import { useTranslation } from "react-i18next";
import { AdminPageHeader } from "../../components/ui/Admin/AdminPageHeader";
import { apiGet, apiPost } from "../../lib/api";
import { DEFAULT_GLOBAL_SETTINGS, GlobalSettingsData, SettingsTabId } from "../../types/adminSettings";
import { normalizeGlobalSettings, validateGlobalSettings, hasValidationErrors } from "../../utils/adminSettingsValidation";
import { SettingsGeneralTab } from "./components/SettingsGeneralTab";
import { SettingsOperationsTab } from "./components/SettingsOperationsTab";
import { SettingsLegalTab } from "./components/SettingsLegalTab";
import { SettingsWorkspaceTab } from "./components/SettingsWorkspaceTab";
import { safeLogger } from "../../utils/logger";

export const SettingsAdmin: React.FC = () => {
  const { t } = useTranslation();
  const [activeTab, setActiveTab] = useState<SettingsTabId>("general");
  const [settings, setSettings] = useState<GlobalSettingsData>(DEFAULT_GLOBAL_SETTINGS);
  const [savedSnapshot, setSavedSnapshot] = useState<GlobalSettingsData>(DEFAULT_GLOBAL_SETTINGS);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  const fetchSettings = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await apiGet<{ success?: boolean; data?: Record<string, unknown> }>("/api/v1/settings/global");
      const normalized = normalizeGlobalSettings(res?.data || (res as Record<string, unknown>));
      setSettings(normalized);
      setSavedSnapshot(normalized);
    } catch (error) {
      safeLogger.error("Error fetching settings:", { err: error });
      toast.error(t("Impossible de charger les paramètres globaux."));
    } finally {
      setIsLoading(false);
    }
  }, [t]);

  useEffect(() => {
    void fetchSettings();
  }, [fetchSettings]);

  const handleFieldChange = useCallback(
    <K extends keyof GlobalSettingsData>(key: K, value: GlobalSettingsData[K]) => {
      setSettings((prev) => ({ ...prev, [key]: value }));
    },
    []
  );

  const validationErrors = useMemo(() => validateGlobalSettings(settings), [settings]);

  const isDirty = useMemo(() => {
    const stripMeta = (s: GlobalSettingsData) => {
      const { updatedAt: _u, updatedBy: _b, ...rest } = s;
      return JSON.stringify(rest);
    };
    return stripMeta(settings) !== stripMeta(savedSnapshot);
  }, [settings, savedSnapshot]);

  const handleDiscard = () => {
    setSettings(savedSnapshot);
    toast.success(t("Modifications annulées."));
  };

  const handleSave = async () => {
    if (hasValidationErrors(validationErrors)) {
      toast.error(Object.values(validationErrors)[0] || t("Veuillez corriger les champs invalides."));
      const isGeneralErr = Boolean(
        validationErrors.aboutText || validationErrors.supportEmail || validationErrors.supportPhone || validationErrors.announcementBannerText
      );
      setActiveTab(isGeneralErr ? "general" : "operations");
      return;
    }

    setIsSaving(true);
    try {
      const res = await apiPost<{ success: boolean; data?: Record<string, unknown> }>("/api/v1/settings/global", settings);
      const nextSaved = res?.data ? normalizeGlobalSettings(res.data) : { ...settings, updatedAt: new Date().toISOString() };
      setSettings(nextSaved);
      setSavedSnapshot(nextSaved);
      toast.success(t("Paramètres enregistrés sur Firestore."));
    } catch (error) {
      safeLogger.error("Error saving settings:", { err: error });
      toast.error(t("Erreur lors de l'enregistrement des paramètres."));
    } finally {
      setIsSaving(false);
    }
  };

  const tabHasError: Record<SettingsTabId, boolean> = {
    general: Boolean(validationErrors.aboutText || validationErrors.supportEmail || validationErrors.supportPhone || validationErrors.announcementBannerText),
    operations: Boolean(validationErrors.minOrderAmountDzd || validationErrors.defaultCommissionRatePercent || validationErrors.autoConfirmDeliveryDays || validationErrors.maintenanceMessage),
    legal: false,
    workspace: false,
  };

  const tabs: { id: SettingsTabId; label: string; desc: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: "general", label: t("Identité & Contact"), desc: t("À propos, SAV, bannière"), icon: Info },
    { id: "operations", label: t("Opérations & Seuils"), desc: t("Commissions, COD, maintenance"), icon: Settings2 },
    { id: "legal", label: t("Gouvernance Légale"), desc: t("Confidentialité, retours, CGU"), icon: Scale },
    { id: "workspace", label: t("Interface Admin 2.0"), desc: t("Densité, rail, auto-refresh"), icon: SlidersHorizontal },
  ];

  const lastSavedFormatted = savedSnapshot.updatedAt
    ? new Date(savedSnapshot.updatedAt).toLocaleString("fr-FR", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" })
    : null;

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-20">
      <AdminPageHeader
        eyebrow={t("Gouvernance & Configuration Plateforme")}
        title={t("Centre de Paramètres 2.0")}
        subtitle={t("Pilotez l'identité publique, les seuils commerciaux, les chartes légales et l'ergonomie de la console administrateur.")}
        actions={
          <div className="flex items-center gap-2.5">
            {lastSavedFormatted && (
              <span className="hidden md:inline-flex items-center gap-1.5 text-xs text-[#5F7073] font-mono tabular-nums px-2.5 py-1.5 rounded-lg bg-white border border-[#E3E9E5]">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#0D5C4B]" />
                <span>{lastSavedFormatted}</span>
              </span>
            )}
            <button
              type="button"
              onClick={() => void handleSave()}
              disabled={isSaving || isLoading || (!isDirty && activeTab !== "workspace")}
              className="h-9 px-4 rounded-lg bg-[#0D5C4B] hover:bg-[#084236] text-white text-xs font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer border-none disabled:opacity-45 whitespace-nowrap"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{isSaving ? t("Enregistrement...") : t("Enregistrer")}</span>
            </button>
          </div>
        }
      />

      {isLoading ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 animate-pulse">
          <div className="lg:col-span-3 space-y-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-14 rounded-xl bg-white border border-[#E3E9E5]" />
            ))}
          </div>
          <div className="lg:col-span-9 space-y-4">
            <div className="h-44 rounded-xl bg-white border border-[#E3E9E5]" />
            <div className="h-44 rounded-xl bg-white border border-[#E3E9E5]" />
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <nav aria-label={t("Sections de paramètres")} className="lg:col-span-3 flex lg:flex-col gap-2 overflow-x-auto pb-1 lg:pb-0 lg:sticky lg:top-20">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center justify-between gap-3 px-3.5 py-3 rounded-xl border text-start transition-colors cursor-pointer shrink-0 lg:w-full ${
                    isActive ? "bg-[#0F1B1D] border-[#0F1B1D] text-white" : "bg-white border-[#E3E9E5] text-[#2E4144] hover:border-[#C3D3CB]"
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Icon className={`w-4 h-4 shrink-0 ${isActive ? "text-[#E59A42]" : "text-[#0D5C4B]"}`} />
                    <div className="min-w-0">
                      <p className="text-xs font-bold truncate">{tab.label}</p>
                      <p className={`text-[11px] truncate hidden lg:block ${isActive ? "text-[#C3D3CB]" : "text-[#5F7073]"}`}>{tab.desc}</p>
                    </div>
                  </div>
                  {tabHasError[tab.id] && <AlertCircle className="w-4 h-4 text-[#C83E4D] shrink-0" />}
                </button>
              );
            })}
          </nav>

          <div className="lg:col-span-9">
            {activeTab === "general" && <SettingsGeneralTab settings={settings} errors={validationErrors} onChange={handleFieldChange} />}
            {activeTab === "operations" && <SettingsOperationsTab settings={settings} errors={validationErrors} onChange={handleFieldChange} />}
            {activeTab === "legal" && <SettingsLegalTab settings={settings} onChange={handleFieldChange} />}
            {activeTab === "workspace" && <SettingsWorkspaceTab />}
          </div>
        </div>
      )}

      {isDirty && !isLoading && (
        <div className="fixed bottom-16 lg:bottom-6 inset-x-4 lg:inset-x-auto lg:end-8 lg:w-[520px] z-40 bg-[#0F1B1D] text-white rounded-xl border border-white/15 shadow-2xl px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-2 h-2 rounded-full bg-[#E59A42] shrink-0" />
            <p className="text-xs font-semibold truncate">{t("Modifications non enregistrées dans les réglages globaux")}</p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleDiscard}
              disabled={isSaving}
              className="h-8 px-3 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold text-white inline-flex items-center gap-1.5 border-none cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{t("Annuler")}</span>
            </button>
            <button
              type="button"
              onClick={() => void handleSave()}
              disabled={isSaving}
              className="h-8 px-3.5 rounded-lg bg-[#0D5C4B] hover:bg-[#084236] text-xs font-semibold text-white inline-flex items-center gap-1.5 border-none cursor-pointer whitespace-nowrap"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{isSaving ? t("Sauvegarde...") : t("Publier")}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
