import React, { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import {
  StoreCommerceConfig,
  StoreStatusConfig,
  StorePixelsConfig,
} from "../../../../../domains/seller/customPage.types";

interface StoreSettingsCommerceAndStatusTabsProps {
  activeTab: "commerce" | "status_pixels";
  commerce: StoreCommerceConfig;
  setCommerce: React.Dispatch<React.SetStateAction<StoreCommerceConfig>>;
  storeStatus: StoreStatusConfig;
  setStoreStatus: React.Dispatch<React.SetStateAction<StoreStatusConfig>>;
  pixels: StorePixelsConfig;
  setPixels: React.Dispatch<React.SetStateAction<StorePixelsConfig>>;
}

function parseNonNegativeInt(raw: string, max?: number): number {
  const num = Number(raw);
  if (!Number.isFinite(num) || num <= 0) return 0;
  const floored = Math.floor(num);
  return max !== undefined ? Math.min(max, floored) : floored;
}

export const StoreSettingsCommerceAndStatusTabs: React.FC<
  StoreSettingsCommerceAndStatusTabsProps
> = ({ activeTab, commerce, setCommerce, storeStatus, setStoreStatus, pixels, setPixels }) => {
  const [showVipCode, setShowVipCode] = useState(false);

  if (activeTab === "commerce") {
    return (
      <>
        <label className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-[var(--studio-surface-subtle)] border border-[var(--studio-border)] cursor-pointer">
          <span className="font-semibold text-[12.5px] text-[var(--studio-black)]">
            Activer le Paiement à la livraison (COD)
          </span>
          <input
            type="checkbox"
            checked={commerce.codEnabled}
            onChange={(e) => setCommerce((p) => ({ ...p, codEnabled: e.target.checked }))}
            className="w-4 h-4 accent-[var(--studio-accent-teal)]"
          />
        </label>
        <div className="space-y-1">
          <label htmlFor="settings-free-shipping" className="text-[12px] font-semibold text-[var(--studio-black)] block">
            Seuil de livraison gratuite (DA — 0 pour désactiver)
          </label>
          <input
            id="settings-free-shipping"
            type="number"
            min={0}
            value={commerce.freeShippingThresholdDZD}
            onChange={(e) =>
              setCommerce((p) => ({ ...p, freeShippingThresholdDZD: parseNonNegativeInt(e.target.value) }))
            }
            className="w-full h-9 px-3 bg-[var(--studio-white)] text-[var(--studio-black)] border border-[var(--studio-border-strong)] rounded-lg text-[13px] tabular-nums focus:border-[var(--studio-focus)] focus:outline-none"
          />
        </div>
        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label htmlFor="settings-min-order" className="text-[11.5px] font-semibold text-[var(--studio-black)] block mb-1">
              Minimum commande (DA)
            </label>
            <input
              id="settings-min-order"
              type="number"
              min={0}
              value={commerce.minOrderAmountDZD}
              onChange={(e) =>
                setCommerce((p) => ({ ...p, minOrderAmountDZD: parseNonNegativeInt(e.target.value) }))
              }
              className="w-full h-9 px-2.5 bg-[var(--studio-white)] text-[var(--studio-black)] border border-[var(--studio-border-strong)] rounded-lg text-[13px] tabular-nums focus:border-[var(--studio-focus)] focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="settings-prep-hours" className="text-[11.5px] font-semibold text-[var(--studio-black)] block mb-1">
              Préparation (Heures)
            </label>
            <input
              id="settings-prep-hours"
              type="number"
              min={0}
              max={720}
              value={commerce.preparationTimeHours}
              onChange={(e) =>
                setCommerce((p) => ({ ...p, preparationTimeHours: parseNonNegativeInt(e.target.value, 720) }))
              }
              className="w-full h-9 px-2.5 bg-[var(--studio-white)] text-[var(--studio-black)] border border-[var(--studio-border-strong)] rounded-lg text-[13px] tabular-nums focus:border-[var(--studio-focus)] focus:outline-none"
            />
          </div>
        </div>
        <label className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-[var(--studio-surface-subtle)] border border-[var(--studio-border)] cursor-pointer">
          <span className="font-semibold text-[12.5px] text-[var(--studio-black)]">
            Bouton Commande rapide WhatsApp
          </span>
          <input
            type="checkbox"
            checked={commerce.whatsappOrderEnabled}
            onChange={(e) =>
              setCommerce((p) => ({ ...p, whatsappOrderEnabled: e.target.checked }))
            }
            className="w-4 h-4 accent-[var(--studio-accent-teal)]"
          />
        </label>
        {commerce.whatsappOrderEnabled && (
          <input
            type="tel"
            aria-label="Numéro WhatsApp de commande rapide"
            value={commerce.whatsappNumber || ""}
            onChange={(e) => setCommerce((p) => ({ ...p, whatsappNumber: e.target.value }))}
            placeholder="Ex: +213 550 00 00 00"
            className="w-full h-9 px-3 bg-[var(--studio-white)] text-[var(--studio-black)] placeholder:text-[var(--studio-muted)] border border-[var(--studio-border-strong)] rounded-lg text-[13px] focus:border-[var(--studio-focus)] focus:outline-none"
          />
        )}
      </>
    );
  }

  return (
    <>
      <div className="space-y-1.5">
        <span className="text-[12px] font-bold text-[var(--studio-black)] block">
          Mode d&apos;ouverture de la boutique
        </span>
        <div className="grid grid-cols-3 gap-1.5" role="group" aria-label="Mode d'ouverture de la boutique">
          {(
            [
              { id: "open", label: "Ouverte" },
              { id: "vacation", label: "Vacances" },
              { id: "password", label: "Pré-lancement" },
            ] as const
          ).map((m) => (
            <button
              key={m.id}
              type="button"
              aria-pressed={storeStatus.mode === m.id}
              onClick={() => setStoreStatus((p) => ({ ...p, mode: m.id }))}
              className={`h-8 rounded-lg text-[11px] font-bold border cursor-pointer transition-colors ${
                storeStatus.mode === m.id
                  ? "bg-[var(--studio-primary)] text-[var(--studio-on-primary)] border-[var(--studio-primary)]"
                  : "bg-[var(--studio-white)] text-[var(--studio-text)] border-[var(--studio-border-strong)] hover:bg-[var(--studio-surface-hover)]"
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>
      {storeStatus.mode !== "open" && (
        <div className="space-y-2">
          <textarea
            aria-label="Message affiché aux visiteurs"
            value={storeStatus.vacationMessage || ""}
            onChange={(e) => setStoreStatus((p) => ({ ...p, vacationMessage: e.target.value }))}
            rows={2}
            placeholder="Message affiché aux visiteurs..."
            className="w-full p-2.5 bg-[var(--studio-white)] text-[var(--studio-black)] placeholder:text-[var(--studio-muted)] border border-[var(--studio-border-strong)] rounded-lg text-[12px] focus:border-[var(--studio-focus)] focus:outline-none"
          />
          {storeStatus.mode === "password" && (
            <div className="space-y-1.5">
              <label htmlFor="settings-vip-code" className="text-[11.5px] font-semibold text-[var(--studio-black)] block">
                Code d&apos;accès VIP (Pré-lancement)
              </label>
              <div className="relative flex items-center">
                <input
                  id="settings-vip-code"
                  type={showVipCode ? "text" : "password"}
                  autoComplete="new-password"
                  value={storeStatus.passwordProtectionCode || ""}
                  onChange={(e) =>
                    setStoreStatus((p) => ({
                      ...p,
                      passwordProtectionCode: e.target.value,
                      clearPassword: false,
                    }))
                  }
                  placeholder={storeStatus.isPasswordProtected ? "•••••••• (laisser vide pour conserver)" : "Ex: VIP2026"}
                  className="w-full h-9 ps-2.5 pe-9 bg-[var(--studio-white)] text-[var(--studio-black)] placeholder:text-[var(--studio-muted)] border border-[var(--studio-border-strong)] rounded-lg text-[12px] font-mono focus:border-[var(--studio-focus)] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowVipCode((prev) => !prev)}
                  aria-label={showVipCode ? "Masquer le code d'accès VIP" : "Afficher le code d'accès VIP"}
                  className="absolute end-1.5 w-7 h-7 flex items-center justify-center rounded-md text-[var(--studio-muted)] hover:text-[var(--studio-black)] cursor-pointer"
                >
                  {showVipCode ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                </button>
              </div>
              {storeStatus.isPasswordProtected && !storeStatus.clearPassword && (
                <div className="flex items-center justify-between gap-2 text-[10.5px] text-[var(--studio-muted)]">
                  <span>Code VIP enregistré (chiffré côté serveur).</span>
                  <button
                    type="button"
                    onClick={() => setStoreStatus((p) => ({ ...p, passwordProtectionCode: "", clearPassword: true, isPasswordProtected: false }))}
                    className="text-[var(--studio-red-ink)] hover:underline cursor-pointer shrink-0"
                  >
                    Retirer
                  </button>
                </div>
              )}
              {storeStatus.clearPassword && (
                <p className="text-[10.5px] text-[var(--studio-amber-ink)]">
                  Le code VIP sera supprimé lors de l&apos;enregistrement.
                </p>
              )}
            </div>
          )}
        </div>
      )}
      <div className="pt-2 border-t border-[var(--studio-border)] space-y-2.5">
        <span className="block text-[12px] font-bold text-[var(--studio-black)]">
          Pixels Marketing &amp; Conversion
        </span>
        <input
          type="text"
          aria-label="Meta (Facebook) Pixel ID"
          value={pixels.metaPixelId || ""}
          onChange={(e) => setPixels((p) => ({ ...p, metaPixelId: e.target.value }))}
          placeholder="Meta (Facebook) Pixel ID"
          className="w-full h-9 px-2.5 bg-[var(--studio-white)] text-[var(--studio-black)] placeholder:text-[var(--studio-muted)] border border-[var(--studio-border-strong)] rounded-lg text-[12px] focus:border-[var(--studio-focus)] focus:outline-none"
        />
        <input
          type="text"
          aria-label="TikTok Pixel ID"
          value={pixels.tiktokPixelId || ""}
          onChange={(e) => setPixels((p) => ({ ...p, tiktokPixelId: e.target.value }))}
          placeholder="TikTok Pixel ID"
          className="w-full h-9 px-2.5 bg-[var(--studio-white)] text-[var(--studio-black)] placeholder:text-[var(--studio-muted)] border border-[var(--studio-border-strong)] rounded-lg text-[12px] focus:border-[var(--studio-focus)] focus:outline-none"
        />
        <input
          type="text"
          aria-label="Google Analytics 4 Measurement ID"
          value={pixels.ga4MeasurementId || ""}
          onChange={(e) => setPixels((p) => ({ ...p, ga4MeasurementId: e.target.value }))}
          placeholder="Google Analytics 4 (G-XXXXXXXX)"
          className="w-full h-9 px-2.5 bg-[var(--studio-white)] text-[var(--studio-black)] placeholder:text-[var(--studio-muted)] border border-[var(--studio-border-strong)] rounded-lg text-[12px] focus:border-[var(--studio-focus)] focus:outline-none"
        />
      </div>
    </>
  );
};
