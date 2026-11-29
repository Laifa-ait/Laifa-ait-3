import React, { useMemo, useState } from "react";
import { ArrowRight } from "lucide-react";
import { useTranslation } from "react-i18next";
import { ArtisanTrade } from "../../../types/artisan";
import { DEFAULT_ARTISAN_TRADES } from "../../../data/artisanTrades";
import { ArtisanTradeIcon } from "./ArtisanTradeIcons";
import {
  ARTISAN_UI,
  getArtisanTradeShortLabel,
  isExcludedArtisanTrade,
} from "../design/artisanTheme";
import { getArtisanLang, localizeTradeName } from "../../../utils/artisanI18n";

interface ArtisanQuickTradeGridProps {
  trades?: ArtisanTrade[];
  activeTradeId?: string;
  onSelectTradeFilter: (tradeKey: string) => void;
}

export const ArtisanQuickTradeGrid: React.FC<ArtisanQuickTradeGridProps> = ({
  trades,
  activeTradeId,
  onSelectTradeFilter,
}) => {
  const { t, i18n } = useTranslation();
  const [showAll, setShowAll] = useState(false);
  const lang = getArtisanLang(i18n.language);

  const availableTrades = useMemo(() => {
    const source = trades && trades.length > 0 ? trades : DEFAULT_ARTISAN_TRADES;
    return source.filter((tr) => tr.active !== false && !isExcludedArtisanTrade(tr));
  }, [trades]);

  const featuredTrades = useMemo(() => {
    const popular = availableTrades.filter((tr) => tr.popular);
    const others = availableTrades.filter((tr) => !tr.popular);
    return [...popular, ...others].slice(0, 8);
  }, [availableTrades]);

  const hasExtraTrades = availableTrades.length > featuredTrades.length;
  const visibleTrades = showAll ? availableTrades : featuredTrades;

  return (
    <section aria-label={t("oa.home.quick_trades_title", "Corps de métiers")} className="space-y-4">
      <div className="flex items-end justify-between gap-4">
        <div className="space-y-1">
          <h2 className={ARTISAN_UI.sectionHeading}>
            {t("oa.home.quick_trades_title", "Corps de métiers")}
          </h2>
          <p className={ARTISAN_UI.sectionSubtitle}>
            {t("oa.home.quick_trades_sub", "Sélectionnez une spécialité pour filtrer les artisans disponibles.")}
          </p>
        </div>

        {hasExtraTrades && (
          <button
            type="button"
            onClick={() => setShowAll((prev) => !prev)}
            className={ARTISAN_UI.sectionLink}
          >
            <span>
              {showAll
                ? t("oa.home.reduce", "Réduire")
                : t("oa.home.all_trades", "Tous les métiers")}
            </span>
            <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" />
          </button>
        )}
      </div>

      <div
        className={
          showAll
            ? "grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2.5 sm:gap-3"
            : "flex overflow-x-auto no-scrollbar -mx-4 px-4 pb-1 gap-2.5 sm:mx-0 sm:px-0 md:grid md:grid-cols-4 lg:grid-cols-8 md:gap-3"
        }
      >
        {visibleTrades.map((trade) => {
          const shortName =
            lang === "fr"
              ? getArtisanTradeShortLabel(trade)
              : localizeTradeName(trade.id, trade.name, i18n.language);
          const isSelected = Boolean(
            activeTradeId &&
              (activeTradeId === trade.id || activeTradeId === trade.slug)
          );

          return (
            <button
              key={trade.id}
              type="button"
              onClick={() => onSelectTradeFilter(isSelected ? "" : trade.id)}
              className={`group flex flex-col items-start justify-between gap-3 p-3.5 rounded-xl border text-start transition-all duration-150 cursor-pointer select-none ${
                showAll ? "w-full" : "min-w-[120px] md:min-w-0"
              } ${
                isSelected
                  ? "bg-[#1E242B] border-[#F2A900] ring-1 ring-[#F2A900] text-[#F5F6F7] shadow-[var(--oa-shadow-card)]"
                  : "bg-[var(--oa-surface)] border-[var(--oa-border)] text-[var(--oa-ink)] shadow-[var(--oa-shadow-card)] hover:border-[#F2A900] hover:shadow-[var(--oa-shadow-card-hover)] hover:-translate-y-0.5"
              }`}
            >
              <span
                className={`w-9 h-9 rounded-lg flex items-center justify-center transition-colors ${
                  isSelected
                    ? "bg-[#F2A900]/15 text-[#F2A900]"
                    : "bg-[var(--oa-surface-subtle)] text-[var(--oa-ink)] group-hover:bg-[var(--oa-surface-tint)] group-hover:text-[var(--oa-ink)]"
                }`}
              >
                <ArtisanTradeIcon
                  tradeId={trade.id}
                  active={isSelected}
                  className="w-4.5 h-4.5"
                />
              </span>

              <span
                className={`text-xs leading-tight whitespace-nowrap truncate max-w-full ${
                  isSelected ? "font-semibold text-[#F5F6F7]" : "font-semibold text-[var(--oa-ink)]"
                }`}
              >
                {shortName}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
};
