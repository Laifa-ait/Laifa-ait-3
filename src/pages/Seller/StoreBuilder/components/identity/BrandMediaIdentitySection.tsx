import React from "react";
import { Share2 } from "lucide-react";
import { BrandMediaSlotCard } from "./BrandMediaSlotCard";

interface BrandMediaIdentitySectionProps {
  logoUrl: string;
  bannerUrl: string;
  ogImage: string;
  useCustomOgImage: boolean;
  onChangeLogo: (url: string) => void;
  onChangeBanner: (url: string) => void;
  onChangeOgImage: (url: string) => void;
  onToggleCustomOgImage: (enabled: boolean) => void;
}

export const BrandMediaIdentitySection: React.FC<BrandMediaIdentitySectionProps> = ({
  logoUrl,
  bannerUrl,
  ogImage,
  useCustomOgImage,
  onChangeLogo,
  onChangeBanner,
  onChangeOgImage,
  onToggleCustomOgImage,
}) => {
  return (
    <div className="space-y-2.5" data-testid="brand-media-identity-section">
      <h3 className="font-semibold text-[11px] uppercase tracking-wider text-slate-500">
        Logo, Bannière &amp; OpenGraph
      </h3>

      <BrandMediaSlotCard
        slotKey="logo"
        title="Logo officiel"
        hint="Carré 512×512px · En-tête & fiche boutique"
        folder="logos"
        aspectClass="w-14 h-14 rounded-xl"
        value={logoUrl}
        onChange={onChangeLogo}
      />

      <BrandMediaSlotCard
        slotKey="banner"
        title="Bannière officielle"
        hint="1200×630px · Couverture, Catalogue & OpenGraph"
        folder="banners"
        aspectClass="w-24 h-14 rounded-lg"
        value={bannerUrl}
        onChange={onChangeBanner}
      />

      <div className="p-2.5 rounded-xl border border-slate-200 bg-white space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <Share2 className="w-3.5 h-3.5 text-slate-500 shrink-0" />
            <span className="text-[11px] font-semibold text-slate-800 truncate">Image de partage OpenGraph</span>
          </div>
          <label className="inline-flex items-center gap-1.5 text-[10.5px] font-medium text-slate-600 cursor-pointer shrink-0">
            <input
              type="checkbox"
              data-testid="brand-og-custom-toggle"
              checked={useCustomOgImage}
              onChange={(e) => onToggleCustomOgImage(e.target.checked)}
              className="rounded border-slate-300 text-slate-900 focus:ring-slate-900"
            />
            <span>Personnaliser</span>
          </label>
        </div>

        {!useCustomOgImage ? (
          <p className="text-[10.5px] text-slate-500 leading-snug">
            Synchronisée automatiquement avec votre bannière officielle (ou votre logo à défaut).
          </p>
        ) : (
          <BrandMediaSlotCard
            slotKey="og"
            title="Image OpenGraph dédiée"
            hint="1200×630px · Aperçu WhatsApp, Facebook & X"
            folder="banners"
            aspectClass="w-20 h-12 rounded-lg"
            value={ogImage}
            onChange={onChangeOgImage}
          />
        )}
      </div>
    </div>
  );
};
