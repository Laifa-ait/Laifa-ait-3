import React from "react";
import { Link } from "react-router-dom";
import { ArrowRight, BadgeCheck, Briefcase, Loader2, MapPin, Search, Star, Wrench } from "lucide-react";
import { useTranslation } from "react-i18next";
import { ArtisanProfile, ArtisanTrade } from "../../../types/artisan";
import { ArtisanInstantSearchResult, ArtisanOffer, formatOfferPriceLabel } from "../../../types/artisanOffers";
import { renderHighlightedSearchText } from "../../../utils/highlightSearchText";
import { localizeTradeName } from "../../../utils/artisanI18n";

export type InstantSearchFlatItem =
  | { kind: "trade"; item: ArtisanTrade }
  | { kind: "offer"; item: ArtisanOffer }
  | { kind: "artisan"; item: ArtisanProfile };

export function flattenInstantSearchItems(
  result: ArtisanInstantSearchResult | null
): InstantSearchFlatItem[] {
  if (!result) return [];
  return [
    ...result.trades.map((item): InstantSearchFlatItem => ({ kind: "trade", item })),
    ...result.offers.map((item): InstantSearchFlatItem => ({ kind: "offer", item })),
    ...result.artisans.map((item): InstantSearchFlatItem => ({ kind: "artisan", item })),
  ];
}

interface ArtisanInstantSearchPopupProps {
  query: string;
  result: ArtisanInstantSearchResult | null;
  isLoading: boolean;
  activeIndex: number;
  wilaya?: string;
  onHoverIndex: (index: number) => void;
  onSelectTrade: (trade: ArtisanTrade) => void;
  onSelectOffer: (offer: ArtisanOffer) => void;
  onSelectArtisan: (artisan: ArtisanProfile) => void;
  onViewAll: () => void;
}

const rowClass = (isActive: boolean) =>
  `w-full px-4 py-2 text-start flex items-center justify-between gap-3 transition-colors cursor-pointer ${
    isActive ? "bg-[#FEF7E6]" : "hover:bg-[#F5F6F7]"
  }`;

export const ArtisanInstantSearchPopup: React.FC<ArtisanInstantSearchPopupProps> = ({
  query, result, isLoading, activeIndex, wilaya,
  onHoverIndex, onSelectTrade, onSelectOffer, onSelectArtisan, onViewAll,
}) => {
  const { t, i18n } = useTranslation();
  const trimmed = query.trim();
  if (!trimmed) return null;

  const trades = result?.trades || [];
  const offers = result?.offers || [];
  const artisans = result?.artisans || [];
  const totalCount = trades.length + offers.length + artisans.length;
  const offerOffset = trades.length;
  const artisanOffset = trades.length + offers.length;

  return (
    <div
      id="artisan-instant-search-listbox"
      role="listbox"
      aria-label={t("oa.search.live_aria", "Résultats de recherche en temps réel")}
      className="absolute inset-x-0 top-[calc(100%+8px)] z-50 bg-white text-[#1E242B] rounded-xl border border-[#DCE0E5] shadow-[0_18px_40px_rgba(30,36,43,0.18)] overflow-hidden"
    >
      <div className="px-4 py-2.5 bg-[#F5F6F7] border-b border-[#E5E7EB] flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold text-[#5C6670] truncate">
          {t("oa.search.live_for", "Résultats en direct pour")} « <span className="text-[#1E242B]">{trimmed}</span> »
          {wilaya ? ` · ${wilaya}` : ""}
        </span>
        {isLoading && (
          <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#E85D04] shrink-0">
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
            <span>{t("oa.search.searching_short", "Recherche...")}</span>
          </span>
        )}
      </div>

      <div className="max-h-[380px] overflow-y-auto divide-y divide-[#ECEEF1]">
        {isLoading && !result ? (
          <div className="px-4 py-6 flex items-center justify-center gap-2 text-xs text-[#5C6670]">
            <Loader2 className="w-4 h-4 animate-spin text-[#F2A900]" />
            <span>{t("oa.search.searching_detail", "Recherche des métiers, prestations et artisans...")}</span>
          </div>
        ) : totalCount === 0 ? (
          <div className="px-4 py-6 text-center space-y-2.5">
            <div className="w-9 h-9 rounded-lg bg-[#F5F6F7] text-[#5C6670] flex items-center justify-center mx-auto">
              <Search className="w-4 h-4" />
            </div>
            <p className="text-xs font-semibold text-[#1E242B]">
              {t("oa.search.no_exact", "Aucun résultat exact pour")} « {trimmed} »{wilaya ? ` · ${wilaya}` : ""}
            </p>
            <p className="text-[11.5px] text-[#5C6670] max-w-sm mx-auto">
              {t("oa.search.no_match_hint", "Essayez un métier (électricité, plomberie, peinture), une wilaya ou publiez votre besoin travaux.")}
            </p>
            <Link
              to="/artisans/annonces"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#E85D04] hover:bg-[#CC5003] text-white text-xs font-semibold transition-colors"
            >
              <span>{t("oa.search.post_need_btn", "Publier un besoin travaux")}</span>
              <ArrowRight className="w-3 h-3 rtl:rotate-180" />
            </Link>
          </div>
        ) : (
          <>
            {trades.length > 0 && (
              <div className="py-1.5">
                <p className="px-4 py-1 text-[10.5px] font-bold uppercase tracking-wider text-[#5C6670]">
                  {t("oa.search.trades_group", "Métiers")}
                </p>
                {trades.map((trade, idx) => (
                  <button
                    key={trade.id}
                    type="button"
                    role="option"
                    aria-selected={activeIndex === idx}
                    onMouseEnter={() => onHoverIndex(idx)}
                    onMouseDown={(e) => { e.preventDefault(); onSelectTrade(trade); }}
                    className={rowClass(activeIndex === idx)}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <span className="w-7 h-7 rounded-md bg-[#1E242B] text-[#F2A900] flex items-center justify-center shrink-0">
                        <Wrench className="w-3.5 h-3.5" />
                      </span>
                      <span className="text-xs sm:text-[13px] font-semibold text-[#1E242B] truncate">
                        {renderHighlightedSearchText(localizeTradeName(trade.id, trade.name, i18n.language), trimmed)}
                      </span>
                    </span>
                    <span className="text-[11px] font-medium text-[#5C6670] shrink-0">
                      {t("oa.search.filter_action", "Filtrer")}
                    </span>
                  </button>
                ))}
              </div>
            )}

            {offers.length > 0 && (
              <div className="py-1.5">
                <p className="px-4 py-1 text-[10.5px] font-bold uppercase tracking-wider text-[#5C6670]">
                  {t("oa.search.offers_group", "Prestations")} ({result?.totalOffers || offers.length})
                </p>
                {offers.map((offer, idx) => {
                  const flatIdx = offerOffset + idx;
                  const localizedTrade = localizeTradeName(offer.tradeId, offer.tradeName, i18n.language);
                  return (
                    <button
                      key={offer.id}
                      type="button"
                      role="option"
                      aria-selected={activeIndex === flatIdx}
                      onMouseEnter={() => onHoverIndex(flatIdx)}
                      onMouseDown={(e) => { e.preventDefault(); onSelectOffer(offer); }}
                      className={rowClass(activeIndex === flatIdx)}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="w-8 h-8 rounded-md bg-[#F5F6F7] border border-[#E5E7EB] text-[#E85D04] flex items-center justify-center shrink-0">
                          <Briefcase className="w-4 h-4" />
                        </span>
                        <div className="min-w-0">
                          <p className="text-xs sm:text-[13px] font-semibold text-[#1E242B] truncate">
                            {renderHighlightedSearchText(offer.title, trimmed)}
                          </p>
                          <p className="text-[11px] text-[#5C6670] truncate flex items-center gap-1.5">
                            <span>{renderHighlightedSearchText(localizedTrade, trimmed)}</span>
                            <span>·</span>
                            <span className="inline-flex items-center gap-0.5">
                              <MapPin className="w-3 h-3 shrink-0" />
                              {renderHighlightedSearchText(offer.wilaya, trimmed)}
                            </span>
                          </p>
                        </div>
                      </div>
                      <span className="text-[11.5px] font-bold text-[#1E242B] shrink-0 tabular-nums">
                        {formatOfferPriceLabel(offer, i18n.language)}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {artisans.length > 0 && (
              <div className="py-1.5">
                <p className="px-4 py-1 text-[10.5px] font-bold uppercase tracking-wider text-[#5C6670]">
                  {t("oa.search.artisans_group", "Artisans vérifiés")} ({result?.totalArtisans || artisans.length})
                </p>
                {artisans.map((artisan, idx) => {
                  const flatIdx = artisanOffset + idx;
                  const displayName = artisan.professionalName || artisan.fullName;
                  const localizedTrade = localizeTradeName(artisan.tradeId, artisan.tradeName, i18n.language);
                  return (
                    <button
                      key={artisan.id}
                      type="button"
                      role="option"
                      aria-selected={activeIndex === flatIdx}
                      onMouseEnter={() => onHoverIndex(flatIdx)}
                      onMouseDown={(e) => { e.preventDefault(); onSelectArtisan(artisan); }}
                      className={rowClass(activeIndex === flatIdx)}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="w-8 h-8 rounded-full bg-[#1E242B] text-[#F2A900] text-xs font-bold flex items-center justify-center shrink-0">
                          {displayName.slice(0, 2).toUpperCase()}
                        </span>
                        <div className="min-w-0">
                          <p className="text-xs sm:text-[13px] font-semibold text-[#1E242B] truncate flex items-center gap-1">
                            <span>{renderHighlightedSearchText(displayName, trimmed)}</span>
                            <BadgeCheck className="w-3.5 h-3.5 text-[#F2A900] shrink-0" />
                          </p>
                          <p className="text-[11px] text-[#5C6670] truncate">
                            {renderHighlightedSearchText(localizedTrade, trimmed)} ·{" "}
                            {renderHighlightedSearchText(artisan.wilaya, trimmed)}
                          </p>
                        </div>
                      </div>
                      <span className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-[#1E242B] shrink-0 tabular-nums">
                        <Star className="w-3.5 h-3.5 text-[#F2A900] fill-[#F2A900]" />
                        {(artisan.rating || 5).toFixed(1)}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </>
        )}
      </div>

      {totalCount > 0 && (
        <button
          type="button"
          onMouseDown={(e) => { e.preventDefault(); onViewAll(); }}
          className="w-full px-4 py-2.5 bg-[#F5F6F7] hover:bg-[#ECEEF1] border-t border-[#E5E7EB] flex items-center justify-between text-xs font-semibold text-[#E85D04] transition-colors cursor-pointer"
        >
          <span className="truncate">{t("oa.search.view_all_for", "Voir tous les résultats pour")} « {trimmed} »</span>
          <ArrowRight className="w-3.5 h-3.5 shrink-0 rtl:rotate-180" />
        </button>
      )}
    </div>
  );
};
