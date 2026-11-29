import React from "react";
import { Tag } from "lucide-react";
import { useTranslation } from "react-i18next";
import { ArtisanService } from "../../../types/artisan";
import { formatArtisanAmount, localizeTradeSpecialty } from "../../../utils/artisanI18n";

interface ArtisanServicesListProps {
  services?: ArtisanService[];
  specialties?: string[];
  onRequestQuote: () => void;
}

export const ArtisanServicesList: React.FC<ArtisanServicesListProps> = ({
  services = [],
  specialties = [],
  onRequestQuote,
}) => {
  const { t, i18n } = useTranslation();
  if (services.length === 0 && specialties.length === 0) return null;

  return (
    <div className="bg-[var(--oa-surface)] rounded-xl p-6 sm:p-7 border border-[var(--oa-border)] shadow-[var(--oa-shadow-card)] space-y-5">
      <div className="flex items-center gap-2 border-b border-[var(--oa-border)] pb-3">
        <Tag className="w-4 h-4 text-[var(--oa-accent)]" />
        <h2 className="font-display text-xl font-semibold text-[var(--oa-ink)]">
          {t("oa.detail.services_specialties", "Prestations & Spécialités")}
        </h2>
      </div>

      {specialties.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-medium text-[var(--oa-ink-muted)]">
            {t("oa.detail.expertise_areas", "Domaines d'expertise")}
          </p>
          <div className="flex flex-wrap gap-2">
            {specialties.map((spec, i) => (
              <span
                key={i}
                className="px-3 py-1.5 rounded-lg bg-[var(--oa-canvas)] text-[var(--oa-ink)] border border-[var(--oa-border)] text-xs font-medium"
              >
                {localizeTradeSpecialty(spec, i18n.language)}
              </span>
            ))}
          </div>
        </div>
      )}

      {services.length > 0 && (
        <div className="space-y-3 pt-1">
          <p className="text-xs font-medium text-[var(--oa-ink-muted)]">
            {t("oa.detail.indicative_rates", "Tarifs indicatifs")}
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {services.map((srv) => (
              <div
                key={srv.id}
                className="p-4 rounded-xl bg-[var(--oa-canvas)] border border-[var(--oa-border)] flex flex-col justify-between space-y-2.5"
              >
                <div>
                  <h3 className="font-semibold text-xs sm:text-sm text-[var(--oa-ink)]">{srv.title}</h3>
                  {srv.description && (
                    <p className="text-xs text-[var(--oa-ink-muted)] mt-1 leading-relaxed">{srv.description}</p>
                  )}
                </div>
                <div className="flex items-center justify-between pt-2.5 border-t border-[var(--oa-border)] text-xs">
                  <span className="font-semibold text-[var(--oa-accent)] tabular-nums">
                    {srv.priceStartingFrom
                      ? `${t("oa.detail.from_short", "Dès")} ${formatArtisanAmount(srv.priceStartingFrom, i18n.language)}`
                      : t("oa.offer.on_quote", "Sur devis")}
                  </span>
                  <button
                    type="button"
                    onClick={onRequestQuote}
                    className="text-xs font-semibold text-[var(--oa-ink)] hover:text-[var(--oa-accent)] underline underline-offset-4 cursor-pointer transition-colors"
                  >
                    {t("oa.detail.request_service", "Demander ce service")}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
