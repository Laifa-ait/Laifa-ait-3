import React from "react";
import { Camera } from "lucide-react";
import { useTranslation } from "react-i18next";
import { ArtisanPortfolioItem } from "../../../types/artisan";

interface ArtisanPortfolioGalleryProps {
  portfolio?: ArtisanPortfolioItem[];
}

export const ArtisanPortfolioGallery: React.FC<ArtisanPortfolioGalleryProps> = ({
  portfolio = [],
}) => {
  const { t } = useTranslation();
  if (portfolio.length === 0) return null;

  return (
    <div className="bg-[var(--oa-surface)] rounded-xl p-6 sm:p-7 border border-[var(--oa-border)] shadow-[var(--oa-shadow-card)] space-y-5">
      <div className="flex items-center gap-2 border-b border-[var(--oa-border)] pb-3">
        <Camera className="w-4 h-4 text-[var(--oa-accent)]" />
        <h2 className="font-display text-xl font-semibold text-[var(--oa-ink)]">
          {t("oa.detail.portfolio_heading", "Portfolio & Réalisations")}
        </h2>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
        {portfolio.map((item) => (
          <div
            key={item.id}
            className="group rounded-xl bg-[var(--oa-canvas)] border border-[var(--oa-border)] overflow-hidden"
          >
            <div className="h-44 overflow-hidden bg-[var(--oa-surface-subtle)]">
              <img
                loading="lazy"
                decoding="async"
                src={item.imageUrl}
                alt={item.title}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
              />
            </div>
            <div className="p-3.5 space-y-1">
              <h3 className="font-semibold text-xs text-[var(--oa-ink)] line-clamp-1">{item.title}</h3>
              {item.description && (
                <p className="text-[11px] text-[var(--oa-ink-muted)] line-clamp-2">{item.description}</p>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
