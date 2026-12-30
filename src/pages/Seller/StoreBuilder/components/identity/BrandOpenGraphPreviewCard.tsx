import React, { useEffect, useState } from "react";
import { Globe, Image as ImageIcon, Store } from "lucide-react";
import { readableTextColor } from "../../../../../components/Store/sections/themeColorUtils";

interface BrandOpenGraphPreviewCardProps {
  shopName: string;
  shopSlug: string;
  shopDescription: string;
  wilaya: string;
  commune: string;
  logoUrl: string;
  bannerUrl: string;
  ogImage: string;
  metaTitle?: string;
  metaDescription?: string;
  primaryColor: string;
  secondaryColor: string;
  surfaceColor: string;
}

export const BrandOpenGraphPreviewCard: React.FC<BrandOpenGraphPreviewCardProps> = ({
  shopName,
  shopSlug,
  shopDescription,
  wilaya,
  commune,
  logoUrl,
  bannerUrl,
  ogImage,
  metaTitle,
  metaDescription,
  primaryColor,
  secondaryColor,
  surfaceColor,
}) => {
  const [logoFailed, setLogoFailed] = useState(false);
  const [ogFailed, setOgFailed] = useState(false);

  const displayShopName = shopName.trim() || "Ma Boutique";
  const displaySlug = shopSlug.trim() || "ma-boutique";
  const resolvedOgImage = ogImage.trim() || bannerUrl.trim() || logoUrl.trim();
  const resolvedTitle = metaTitle?.trim() || `${displayShopName} | Olmart Algérie`;
  const resolvedDesc =
    metaDescription?.trim().slice(0, 160) ||
    shopDescription.trim().slice(0, 140) ||
    `Découvrez les produits de ${displayShopName} sur Olmart Algérie — Livraison 69 Wilayas.`;

  useEffect(() => {
    setLogoFailed(false);
  }, [logoUrl]);

  useEffect(() => {
    setOgFailed(false);
  }, [resolvedOgImage]);

  const initials = displayShopName
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase() || "")
    .join("");

  return (
    <div className="space-y-2.5" data-testid="brand-live-og-preview">
      <div className="flex items-center justify-between">
        <span className="font-semibold text-[11px] uppercase tracking-wider text-[var(--studio-muted)]">
          Aperçu temps réel
        </span>
        <span className="text-[10px] font-medium text-[var(--studio-green-ink)]">En-tête &amp; OpenGraph</span>
      </div>

      <div
        data-testid="brand-header-live-preview"
        style={{ backgroundColor: surfaceColor, color: secondaryColor }}
        className="rounded-xl border border-[var(--studio-border)] px-3 py-2.5 flex items-center justify-between gap-2 shadow-2xs"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          {logoUrl && !logoFailed ? (
            <img
              src={logoUrl}
              alt={displayShopName}
              onError={() => setLogoFailed(true)}
              data-testid="brand-header-preview-logo"
              className="w-8 h-8 rounded-lg object-cover border border-[var(--studio-border)] shrink-0 bg-[var(--studio-surface-subtle)]"
            />
          ) : (
            <div
              data-testid="brand-header-preview-initials"
              style={{ backgroundColor: primaryColor, color: readableTextColor(primaryColor) }}
              className="w-8 h-8 rounded-lg flex items-center justify-center font-bold text-[11px] shrink-0"
            >
              {initials || <Store className="w-3.5 h-3.5" />}
            </div>
          )}
          <div className="min-w-0">
            <span className="block text-[12px] font-bold truncate leading-tight">{displayShopName}</span>
            {wilaya && (
              <span className="block text-[9.5px] opacity-65 truncate">
                Expédié depuis {commune ? `${commune}, ` : ""}{wilaya}
              </span>
            )}
          </div>
        </div>
        <span
          style={{ backgroundColor: primaryColor, color: readableTextColor(primaryColor) }}
          className="px-2 py-1 rounded-md text-[9.5px] font-semibold shrink-0"
        >
          Panier
        </span>
      </div>

      <div
        data-testid="brand-og-card-preview"
        className="rounded-xl border border-[var(--studio-border)] overflow-hidden bg-[var(--studio-white)] shadow-2xs"
      >
        <div className="relative aspect-[1.91/1] bg-[var(--studio-surface-subtle)] overflow-hidden flex items-center justify-center">
          {resolvedOgImage && !ogFailed ? (
            <img
              src={resolvedOgImage}
              alt={`Aperçu OpenGraph ${displayShopName}`}
              onError={() => setOgFailed(true)}
              data-testid="brand-og-preview-img"
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="flex flex-col items-center justify-center gap-1 text-[var(--studio-muted)] px-3 text-center">
              <ImageIcon className="w-5 h-5" />
              <span className="text-[10px] font-medium">Ajoutez une bannière 1200×630 pour l&apos;aperçu social</span>
            </div>
          )}
          <span className="absolute top-2 start-2 px-1.5 py-0.5 rounded bg-black/75 text-white text-[9px] font-mono">
            og:image
          </span>
        </div>
        <div className="p-2.5 bg-[var(--studio-surface-subtle)] border-t border-[var(--studio-border)] space-y-0.5">
          <div className="flex items-center gap-1 text-[9.5px] font-mono text-[var(--studio-muted)] truncate">
            <Globe className="w-3 h-3 shrink-0" />
            <span className="truncate" dir="ltr">olmart.dz/store/{displaySlug}</span>
          </div>
          <p className="text-[11.5px] font-semibold text-[var(--studio-text)] truncate" data-testid="brand-og-preview-title">
            {resolvedTitle}
          </p>
          <p className="text-[10px] text-[var(--studio-muted)] line-clamp-2 leading-snug">{resolvedDesc}</p>
        </div>
      </div>
    </div>
  );
};
