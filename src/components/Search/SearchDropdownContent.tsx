import React from "react";
import { Search, Clock, TrendingUp, ArrowRight, Tag, Trash2, Store } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Product } from "../../domains/product/product.types";
import { SearchStoreResult } from "../../types/search";
import { SearchProductCard } from "./SearchProductCard";
import { SearchStoreCard } from "./SearchStoreCard";

export interface SearchDropdownContentProps {
  query?: string;
  localQuery?: string;
  loading?: boolean;
  isSearching?: boolean;
  matchedCategories?: Array<{ name: string; sub?: string }>;
  filteredStores?: SearchStoreResult[];
  suggestions?: string[];
  results?: Product[];
  filteredResults?: Product[];
  recentSearches?: string[];
  trendingSearches?: string[];
  trendingProducts?: Product[];
  fallbackProducts?: Product[];
  onCategoryClick?: (catName: string, subName?: string) => void;
  onSuggestionClick?: (term: string) => void;
  onSelectTerm?: (term: string) => void;
  onSelectStore?: (storeId: string) => void;
  onProductClick?: (productId: string, name: string) => void;
  onSelectProduct?: (productId: string, name: string) => void;
  onSearchSubmit?: (term?: string) => void;
  onSubmitSearch?: (term?: string) => void;
  onClearHistory?: (e: React.MouseEvent) => void;
  onClearRecent?: () => void;
}

export const SearchDropdownContent: React.FC<SearchDropdownContentProps> = (props) => {
  const { t } = useTranslation();
  const effectiveQuery = String(props.query ?? props.localQuery ?? "");
  const isBusy = Boolean(props.loading ?? props.isSearching);
  const productResults = Array.isArray(props.results) ? props.results : Array.isArray(props.filteredResults) ? props.filteredResults : [];
  const zeroStateProducts = Array.isArray(props.trendingProducts) ? props.trendingProducts : Array.isArray(props.fallbackProducts) ? props.fallbackProducts : [];
  const safeCategories = Array.isArray(props.matchedCategories) ? props.matchedCategories : [];
  const safeStores = Array.isArray(props.filteredStores) ? props.filteredStores : [];
  const safeSuggestions = Array.isArray(props.suggestions) ? props.suggestions : [];
  const safeRecent = Array.isArray(props.recentSearches) ? props.recentSearches : [];
  const safeTrending = Array.isArray(props.trendingSearches) ? props.trendingSearches : [];

  const handleTermClick = (term: string) => (props.onSuggestionClick ? props.onSuggestionClick(term) : props.onSelectTerm?.(term));
  const handleProdClick = (id: string, name: string) => (props.onProductClick ? props.onProductClick(id, name) : props.onSelectProduct?.(id, name));
  const handleSubmit = () => (props.onSearchSubmit ? props.onSearchSubmit(effectiveQuery) : props.onSubmitSearch?.(effectiveQuery));
  const handleClear = (e: React.MouseEvent) => (props.onClearHistory ? props.onClearHistory(e) : props.onClearRecent?.());
  const { onCategoryClick, onSelectStore } = props;

  if (effectiveQuery.trim().length > 0) {
    return (
      <div className="space-y-4 pt-1">
        {safeCategories.length > 0 && onCategoryClick && (
          <div>
            <p className="px-2 pb-1.5 text-[11px] font-bold text-[#78716C] uppercase tracking-wider flex items-center gap-1.5">
              <Tag className="w-3 h-3 text-[#9F1239]" />
              <span>{t("search.matching_departments", "Rayons correspondants")}</span>
            </p>
            <div className="flex flex-wrap gap-1.5 px-1">
              {safeCategories.map((cat, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => onCategoryClick(cat.name, cat.sub)}
                  className="px-3 py-1.5 bg-[#F7F6F4] hover:bg-[#FFF1F2] border border-[#E5E2DC] hover:border-[#FECDD3] rounded-xl text-xs font-bold text-[#141414] hover:text-[#9F1239] flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <span>{t(cat.name, cat.name)}</span>
                  {cat.sub && <span className="text-[#9F1239] font-bold">/ {t(cat.sub, cat.sub)}</span>}
                  <ArrowRight className="w-3 h-3 text-[#9F1239]" />
                </button>
              ))}
            </div>
          </div>
        )}

        {safeStores.length > 0 && onSelectStore && (
          <div>
            <p className="px-2 pb-1.5 text-[11px] font-bold text-[#78716C] uppercase tracking-wider flex items-center gap-1.5">
              <Store className="w-3 h-3 text-[#9F1239]" />
              <span>{t("search.verified_shops", "Boutiques vérifiées")}</span>
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {safeStores.map((st, idx) => (
                <SearchStoreCard key={st.id || st.uid || idx} store={st} onSelect={onSelectStore} />
              ))}
            </div>
          </div>
        )}

        {safeSuggestions.length > 0 && (
          <div>
            <p className="px-2 pb-1.5 text-[11px] font-bold text-[#78716C] uppercase tracking-wider">
              {t("search.suggestions", "Suggestions")}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1">
              {safeSuggestions.map((sug, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => handleTermClick(sug)}
                  className="w-full text-start px-3 py-2 hover:bg-[#F7F6F4] rounded-xl flex items-center justify-between group transition-colors cursor-pointer border-none bg-transparent"
                >
                  <div className="flex items-center gap-2.5 truncate">
                    <Search className="w-3.5 h-3.5 text-[#78716C] group-hover:text-[#9F1239] shrink-0" />
                    <span className="text-xs sm:text-sm font-semibold text-[#141414] group-hover:text-[#9F1239] truncate">{sug}</span>
                  </div>
                  <ArrowRight className="w-3.5 h-3.5 text-[#CFCAC0] group-hover:text-[#9F1239] opacity-0 group-hover:opacity-100 transition-all shrink-0" />
                </button>
              ))}
            </div>
          </div>
        )}

        <div>
          <div className="px-2 pb-2 pt-1 flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold text-[#57534E] uppercase tracking-wider">
              {t("search.products_found", "Produits trouvés")} ({productResults.length})
            </span>
            {isBusy && <span className="text-[11px] text-[#9F1239] font-semibold">{t("search.searching", "Recherche...")}</span>}
          </div>

          {productResults.length > 0 ? (
            <div className="space-y-2">
              <div className="grid grid-cols-1 gap-2">
                {productResults.map((prod) => (
                  <SearchProductCard key={prod.id} product={prod} query={effectiveQuery} onSelect={handleProdClick} />
                ))}
              </div>
              <button
                type="button"
                onClick={handleSubmit}
                className="w-full py-3 mt-2 bg-[#141414] hover:bg-[#9F1239] text-white text-xs sm:text-sm font-bold rounded-xl flex items-center justify-center gap-2 transition-colors shadow-xs cursor-pointer border-none"
              >
                <span>{t("search.see_all_results_for", "Voir tous les résultats pour")} &ldquo;{effectiveQuery}&rdquo;</span>
                <ArrowRight className="w-4 h-4 rtl:rotate-180" />
              </button>
            </div>
          ) : !isBusy ? (
            <div className="rounded-2xl border border-[#E5E2DC] bg-[#F7F6F4] p-5 text-center space-y-1.5">
              <p className="text-xs sm:text-sm font-bold text-[#141414]">
                {t("search.no_exact_results", "Aucun résultat exact pour")} &ldquo;{effectiveQuery}&rdquo;
              </p>
              <p className="text-xs text-[#57534E]">
                {t("search.try_another_keyword", "Essayez un autre mot-clé ou parcourez nos articles populaires ci-dessous.")}
              </p>
            </div>
          ) : (
            <div className="space-y-2 py-2">
              {[1, 2, 3].map((n) => (
                <div key={n} className="h-20 rounded-2xl bg-[#F1EFEA] animate-pulse" />
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4 pt-1">
      {safeRecent.length > 0 && (
        <div>
          <div className="flex items-center justify-between px-1 pb-2">
            <span className="text-[11px] font-bold text-[#57534E] uppercase tracking-wider flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-[#78716C]" />
              <span>{t("search.recent_searches", "Recherches récentes")}</span>
            </span>
            <button
              type="button"
              onClick={handleClear}
              className="text-[11px] text-[#78716C] hover:text-[#9F1239] font-semibold flex items-center gap-1 transition-colors cursor-pointer bg-transparent border-none"
            >
              <Trash2 className="w-3 h-3" />
              <span>{t("search.clear", "Effacer")}</span>
            </button>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {safeRecent.map((s, i) => (
              <button
                key={i}
                type="button"
                onClick={() => handleTermClick(s)}
                className="px-3 py-1.5 bg-[#F7F6F4] hover:bg-[#FFF1F2] text-[#141414] hover:text-[#9F1239] rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer border border-[#E5E2DC] hover:border-[#FECDD3]"
              >
                <Clock className="w-3 h-3 text-[#78716C]" />
                <span>{s}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {safeTrending.length > 0 && (
        <div>
          <span className="px-1 pb-2 text-[11px] font-bold text-[#57534E] uppercase tracking-wider flex items-center gap-1.5">
            <TrendingUp className="w-3.5 h-3.5 text-[#9F1239]" />
            <span>{t("search.popular_searches", "Recherches populaires")}</span>
          </span>
          <div className="flex flex-wrap gap-1.5">
            {safeTrending.map((tItem, i) => (
              <button
                key={i}
                type="button"
                onClick={() => handleTermClick(tItem)}
                className="px-3 py-1.5 bg-[#FFF1F2] hover:bg-[#FFE4E6] border border-[#FECDD3] text-[#9F1239] rounded-xl text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                <TrendingUp className="w-3 h-3 text-[#9F1239]" />
                <span>{tItem}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {zeroStateProducts.length > 0 && (
        <div className="pt-1">
          <div className="flex items-center justify-between gap-2 px-1 pb-2.5">
            <span className="text-[11px] font-bold text-[#141414] uppercase tracking-wider truncate">
              {t("search.popular_catalog_items", "Articles populaires du catalogue")}
            </span>
            <span className="text-[11px] font-semibold text-[#9F1239] shrink-0">
              {t("search.trending_algeria", "Tendance en Algérie")}
            </span>
          </div>
          <div className="grid grid-cols-1 gap-2">
            {zeroStateProducts.map((prod) => (
              <SearchProductCard key={prod.id} product={prod} query="" onSelect={handleProdClick} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
