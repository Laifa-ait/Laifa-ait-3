import React, { useEffect, useRef, useState } from "react";
import {
  StoreConfig, StoreCommerceConfig, StoreStatusConfig, StorePixelsConfig,
} from "../../../../../domains/seller/customPage.types";
import { AlertCircle, Check, RefreshCw, Globe, Truck, ShieldAlert } from "lucide-react";
import { StoreSettingsCommerceAndStatusTabs } from "./StoreSettingsCommerceAndStatusTabs";
import {
  buildStoreSettingsFormDefaults, extractSaveErrorMessage,
  resolveLiveShopSlugPatch, resolveSubmitShopSlug, sanitizeShopName,
} from "../../utils/studioConfigSanitizers";

interface StoreSettingsInspectorPanelProps {
  storeConfig: StoreConfig | null;
  onLiveChange?: (patch: Partial<StoreConfig>) => void;
  onSaveConfig: (updated: Partial<StoreConfig>) => Promise<void>;
}

type SettingsTab = "general" | "commerce" | "status_pixels";

function resolveSeoMetaDescription(safeName: string, metaDescription: string, shopDescription: string): string {
  const custom = metaDescription.trim();
  if (custom) return custom.slice(0, 160);
  return shopDescription ? shopDescription.slice(0, 160) : `Découvrez les produits de ${safeName} sur Olmart Algérie`;
}

function buildOutgoingStoreStatus(st: StoreStatusConfig): StoreStatusConfig {
  const trimmedCode = (st.passwordProtectionCode || "").trim();
  return {
    mode: st.mode,
    ...(st.vacationMessage !== undefined ? { vacationMessage: st.vacationMessage } : {}),
    ...(trimmedCode ? { passwordProtectionCode: trimmedCode } : {}),
    ...(st.clearPassword ? { clearPassword: true } : {}),
    ...(st.isPasswordProtected ? { isPasswordProtected: true } : {}),
  };
}

const buildSettingsSig = (cfg: StoreConfig | null): string =>
  cfg ? JSON.stringify({
    id: cfg.sellerId || "", n: cfg.shopName || "", s: cfg.shopSlug || "", d: cfg.shopDescription || "",
    w: cfg.wilaya || "", c: cfg.commune || "", m: cfg.seo?.metaTitle || "", md: cfg.seo?.metaDescription || "",
    cc: cfg.commerceConfig ?? null, st: cfg.storeStatus ?? null, px: cfg.pixelsConfig ?? null,
  }) : "";

export const StoreSettingsInspectorPanel: React.FC<StoreSettingsInspectorPanelProps> = ({
  storeConfig, onLiveChange, onSaveConfig,
}) => {
  const refs = useRef({ onLiveChange, fallbackSlug: storeConfig?.shopSlug, existingOgImage: storeConfig?.seo?.ogImage });
  refs.current = { onLiveChange, fallbackSlug: storeConfig?.shopSlug, existingOgImage: storeConfig?.seo?.ogImage };
  const hasMountedRef = useRef(false);
  const skipNextEmitRef = useRef(false);
  const savedTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastSyncSigRef = useRef(buildSettingsSig(storeConfig));

  const initial = buildStoreSettingsFormDefaults(storeConfig);
  const [activeTab, setActiveTab] = useState<SettingsTab>("general");
  const [shopName, setShopName] = useState(initial.shopName);
  const [shopSlug, setShopSlug] = useState(initial.shopSlug);
  const [shopDescription, setShopDescription] = useState(initial.shopDescription);
  const [wilaya, setWilaya] = useState(initial.wilaya);
  const [commune, setCommune] = useState(initial.commune);
  const [metaTitle, setMetaTitle] = useState(initial.metaTitle);
  const [metaDescription, setMetaDescription] = useState(storeConfig?.seo?.metaDescription || "");
  const [commerce, setCommerce] = useState<StoreCommerceConfig>(initial.commerce);
  const [storeStatus, setStoreStatus] = useState<StoreStatusConfig>(initial.storeStatus);
  const [pixels, setPixels] = useState<StorePixelsConfig>(initial.pixels);
  const [saving, setSaving] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => () => {
    if (savedTimerRef.current) clearTimeout(savedTimerRef.current);
  }, []);

  useEffect(() => {
    const nextSig = buildSettingsSig(storeConfig);
    if (!storeConfig || nextSig === lastSyncSigRef.current) return;
    lastSyncSigRef.current = nextSig;
    skipNextEmitRef.current = true;
    const next = buildStoreSettingsFormDefaults(storeConfig);
    setShopName(next.shopName); setShopSlug(next.shopSlug); setShopDescription(next.shopDescription);
    setWilaya(next.wilaya); setCommune(next.commune); setMetaTitle(next.metaTitle);
    setMetaDescription(storeConfig.seo?.metaDescription || "");
    setCommerce(next.commerce); setStoreStatus(next.storeStatus); setPixels(next.pixels);
  }, [storeConfig]);

  useEffect(() => {
    if (!hasMountedRef.current) { hasMountedRef.current = true; return; }
    if (skipNextEmitRef.current) { skipNextEmitRef.current = false; return; }
    const safeShopName = sanitizeShopName(shopName);
    refs.current.onLiveChange?.({
      shopName: safeShopName,
      ...resolveLiveShopSlugPatch(shopSlug, refs.current.fallbackSlug),
      shopDescription: shopDescription.trim(), wilaya, commune,
      seo: {
        metaTitle: metaTitle.trim() || `${safeShopName} | Olmart Algérie`,
        metaDescription: resolveSeoMetaDescription(safeShopName, metaDescription, shopDescription),
        ...(refs.current.existingOgImage ? { ogImage: refs.current.existingOgImage } : {}),
      },
      commerceConfig: commerce, storeStatus: buildOutgoingStoreStatus(storeStatus), pixelsConfig: pixels,
    });
  }, [shopName, shopSlug, shopDescription, wilaya, commune, metaTitle, metaDescription, commerce, storeStatus, pixels]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true); setSavedSuccess(false); setSaveError(null);
    try {
      const safeSlug = resolveSubmitShopSlug(shopSlug, storeConfig?.shopSlug);
      const safeShopName = sanitizeShopName(shopName);
      setShopName(safeShopName);
      setShopSlug(safeSlug);

      await onSaveConfig({
        shopName: safeShopName, shopSlug: safeSlug, shopDescription: shopDescription.trim(), wilaya, commune,
        seo: {
          metaTitle: metaTitle.trim() || `${safeShopName} | Olmart Algérie`,
          metaDescription: resolveSeoMetaDescription(safeShopName, metaDescription, shopDescription),
          ...(storeConfig?.seo?.ogImage ? { ogImage: storeConfig.seo.ogImage } : {}),
        },
        commerceConfig: commerce, storeStatus: buildOutgoingStoreStatus(storeStatus), pixelsConfig: pixels,
      });
      setSavedSuccess(true);
      if (savedTimerRef.current) clearTimeout(savedTimerRef.current);
      savedTimerRef.current = setTimeout(() => setSavedSuccess(false), 2500);
    } catch (err: unknown) {
      setSaveError(extractSaveErrorMessage(err, "Impossible d'enregistrer la configuration."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-col h-full bg-[var(--studio-white)] text-[var(--studio-black)] select-none">
      <div className="px-4 pt-3.5 border-b border-[var(--studio-border)] shrink-0 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-[13px] font-semibold text-[var(--studio-black)]">Paramètres boutique</h2>
            <p className="text-[11px] text-[var(--studio-muted)]">SEO, livraison 69 Wilayas, statut &amp; pixels</p>
          </div>
          {savedSuccess && (
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--studio-green-ink)]">
              <Check className="w-3.5 h-3.5" /> Enregistré
            </span>
          )}
        </div>
        <div className="flex items-center gap-1 border-t border-[var(--studio-border)]" role="tablist" aria-label="Onglets des paramètres boutique">
          {[
            { id: "general" as const, label: "Général", icon: Globe },
            { id: "commerce" as const, label: "COD & 69W", icon: Truck },
            { id: "status_pixels" as const, label: "Pixels & Statut", icon: ShieldAlert },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id} type="button" role="tab" id={`settings-tab-${tab.id}`} aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={`flex-1 py-2.5 border-b-2 text-[11px] flex items-center justify-center gap-1 cursor-pointer transition-colors whitespace-nowrap ${
                  active
                    ? "border-[var(--studio-primary)] text-[var(--studio-black)] font-semibold"
                    : "border-transparent text-[var(--studio-muted)] hover:text-[var(--studio-black)] font-medium"
                }`}
              >
                <Icon className="w-3 h-3 shrink-0" /><span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <form onSubmit={handleSubmit} noValidate className="flex-1 overflow-y-auto p-4 space-y-3.5 text-[12.5px]">
        {activeTab === "general" ? (
          <div role="tabpanel" aria-labelledby="settings-tab-general" className="space-y-3.5">
            <div className="space-y-1">
              <label htmlFor="settings-shop-name" className="text-[11.5px] font-medium text-[var(--studio-text)] block">Nom de la boutique</label>
              <input id="settings-shop-name" type="text" value={shopName} onChange={(e) => { setSaveError(null); setShopName(e.target.value); }} placeholder="Ma Boutique" className="w-full h-9 px-3 bg-[var(--studio-white)] border border-[var(--studio-border-strong)] rounded-lg text-[12.5px] text-[var(--studio-black)] focus:border-[var(--studio-focus)] focus:outline-none" />
            </div>
            <div className="space-y-1">
              <label htmlFor="settings-shop-slug" className="text-[11.5px] font-medium text-[var(--studio-text)] block">Lien URL (slug)</label>
              <div className="flex items-center min-w-0">
                <span className="h-9 px-2.5 bg-[var(--studio-surface-subtle)] border border-e-0 border-[var(--studio-border-strong)] rounded-s-lg text-[11px] text-[var(--studio-muted)] font-mono flex items-center shrink-0">/store/</span>
                <input
                  id="settings-shop-slug"
                  type="text" value={shopSlug}
                  onChange={(e) => { setSaveError(null); setShopSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-")); }}
                  placeholder="ma-boutique"
                  className="min-w-0 flex-1 h-9 px-2.5 bg-[var(--studio-white)] border border-[var(--studio-border-strong)] rounded-e-lg text-[12.5px] font-mono text-[var(--studio-black)] focus:border-[var(--studio-focus)] focus:outline-none"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label htmlFor="settings-wilaya" className="text-[11.5px] font-medium text-[var(--studio-text)] block mb-1">Wilaya</label>
                <input id="settings-wilaya" type="text" value={wilaya} onChange={(e) => setWilaya(e.target.value)} className="w-full h-9 px-2.5 bg-[var(--studio-white)] border border-[var(--studio-border-strong)] rounded-lg text-[12.5px] text-[var(--studio-black)] focus:border-[var(--studio-focus)] focus:outline-none" />
              </div>
              <div>
                <label htmlFor="settings-commune" className="text-[11.5px] font-medium text-[var(--studio-text)] block mb-1">Commune</label>
                <input id="settings-commune" type="text" value={commune} onChange={(e) => setCommune(e.target.value)} className="w-full h-9 px-2.5 bg-[var(--studio-white)] border border-[var(--studio-border-strong)] rounded-lg text-[12.5px] text-[var(--studio-black)] focus:border-[var(--studio-focus)] focus:outline-none" />
              </div>
            </div>
            <div className="space-y-1">
              <label htmlFor="settings-meta-title" className="text-[11.5px] font-medium text-[var(--studio-text)] block">Titre SEO (Google)</label>
              <input id="settings-meta-title" type="text" value={metaTitle} onChange={(e) => setMetaTitle(e.target.value)} placeholder="Boutique Officielle | Olmart Algérie" className="w-full h-9 px-2.5 bg-[var(--studio-white)] border border-[var(--studio-border-strong)] rounded-lg text-[12.5px] text-[var(--studio-black)] focus:border-[var(--studio-focus)] focus:outline-none" />
            </div>
            <div className="space-y-1">
              <label htmlFor="settings-shop-desc" className="text-[11.5px] font-medium text-[var(--studio-text)] block">Description vitrine</label>
              <textarea id="settings-shop-desc" value={shopDescription} onChange={(e) => setShopDescription(e.target.value)} rows={3} className="w-full p-2.5 bg-[var(--studio-white)] border border-[var(--studio-border-strong)] rounded-lg text-[12px] text-[var(--studio-black)] resize-none focus:border-[var(--studio-focus)] focus:outline-none" />
            </div>
            <div className="space-y-1">
              <label htmlFor="settings-meta-desc" className="text-[11.5px] font-medium text-[var(--studio-text)] block">Méta-description SEO (optionnel)</label>
              <textarea id="settings-meta-desc" value={metaDescription} maxLength={160} onChange={(e) => setMetaDescription(e.target.value)} rows={2} placeholder="Laissez vide pour utiliser la description vitrine" className="w-full p-2.5 bg-[var(--studio-white)] border border-[var(--studio-border-strong)] rounded-lg text-[12px] text-[var(--studio-black)] placeholder:text-[var(--studio-muted)] resize-none focus:border-[var(--studio-focus)] focus:outline-none" />
            </div>
          </div>
        ) : (
          <div role="tabpanel" aria-labelledby={`settings-tab-${activeTab}`} className="space-y-3.5">
            <StoreSettingsCommerceAndStatusTabs
              activeTab={activeTab} commerce={commerce} setCommerce={setCommerce}
              storeStatus={storeStatus} setStoreStatus={setStoreStatus} pixels={pixels} setPixels={setPixels}
            />
          </div>
        )}

        <div className="pt-3 border-t border-[var(--studio-border)] space-y-2">
          {saveError && (
            <div role="alert" data-testid="settings-save-error" className="p-2.5 rounded-lg bg-[var(--studio-red)]/10 border border-[var(--studio-red)]/30 text-[var(--studio-red-ink)] text-[11px] font-medium flex items-start gap-1.5">
              <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" /><span>{saveError}</span>
            </div>
          )}
          <button type="submit" disabled={saving} data-testid="settings-save-btn" className="w-full h-9 bg-[var(--studio-primary)] hover:bg-[var(--studio-primary-hover)] text-[var(--studio-on-primary)] rounded-lg text-[12.5px] font-medium transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50">
            {saving ? (<><RefreshCw className="w-3.5 h-3.5 animate-spin" /><span>Enregistrement…</span></>) : (<span>Enregistrer la configuration</span>)}
          </button>
        </div>
      </form>
    </div>
  );
};
