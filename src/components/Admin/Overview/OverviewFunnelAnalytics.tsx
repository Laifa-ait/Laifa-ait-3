import React from "react";
import { Eye, ShoppingCart, TrendingUp, DollarSign, Search, BarChart2, RotateCcw } from "lucide-react";
import { useTranslation } from "react-i18next";
import { formatPrice } from "../../../utils/format";
import { analyticsEngine, AnalyticsEvent } from "../../../utils/analyticsEngine";
import {
  AnalyticsInsights,
  ProductViewInsight,
  SearchQueryInsight,
  CategoryHitInsight,
} from "../../../types/adminOverview";
import { FunnelEventStreamTable } from "./FunnelEventStreamTable";

interface OverviewFunnelAnalyticsProps {
  insights: AnalyticsInsights;
  analyticsEvents: AnalyticsEvent[];
  onRefresh: () => void;
}

export const OverviewFunnelAnalytics: React.FC<OverviewFunnelAnalyticsProps> = ({
  insights,
  analyticsEvents,
  onRefresh,
}) => {
  const { t } = useTranslation();

  const maxCategoryValue = Math.max(
    1,
    ...insights.categoryHits.map((c: CategoryHitInsight) => c.value)
  );

  const funnelMetrics = [
    {
      label: t("Consultations produits"),
      value: insights.totalViews.toLocaleString("fr-FR"),
      detail: t("pages produits vues"),
      icon: Eye,
      dark: false,
    },
    {
      label: t("Ajouts au panier"),
      value: insights.totalCarts.toLocaleString("fr-FR"),
      detail: `${insights.addToCartRate}% ${t("taux d'ajout")}`,
      icon: ShoppingCart,
      dark: false,
    },
    {
      label: t("Conversion client"),
      value: `${insights.conversionRate}%`,
      detail: t("vues vers commandes"),
      icon: TrendingUp,
      dark: false,
    },
    {
      label: t("Ventes analytiques"),
      value: formatPrice(insights.totalRevenue),
      detail: `${insights.totalPurchases} ${t("commandes")}`,
      icon: DollarSign,
      dark: true,
    },
  ];

  return (
    <section className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-[#0F1B1D] flex items-center gap-2">
            <BarChart2 className="w-4 h-4 text-[#0D5C4B]" />
            <span>{t("Comportement & Entonnoir de Conversion")}</span>
          </h3>
          <p className="text-xs text-[#5F7073]">
            {t("Signaux d'achat, intentions de recherche et parcours client enregistrés.")}
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            analyticsEngine.clear();
            onRefresh();
          }}
          className="h-9 px-3 rounded-lg bg-white hover:bg-[#FDF0F2] border border-[#E3E9E5] hover:border-[#C83E4D]/35 text-xs font-semibold text-[#C83E4D] inline-flex items-center gap-1.5 transition-colors cursor-pointer self-start sm:self-center whitespace-nowrap"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>{t("Réinitialiser le journal")}</span>
        </button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {funnelMetrics.map((metric) => {
          const Icon = metric.icon;
          return (
            <div
              key={metric.label}
              className={`p-4 rounded-xl border ${
                metric.dark
                  ? "bg-[#0F1B1D] text-white border-[#0F1B1D]"
                  : "bg-white text-[#0F1B1D] border-[#E3E9E5]"
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className={`text-xs font-medium ${metric.dark ? "text-[#C3D3CB]" : "text-[#5F7073]"}`}>
                  {metric.label}
                </span>
                <Icon className={`w-4 h-4 shrink-0 ${metric.dark ? "text-[#E59A42]" : "text-[#0D5C4B]"}`} />
              </div>
              <p className="text-xl font-bold tracking-tight tabular-nums">{metric.value}</p>
              <p className={`text-xs mt-1 tabular-nums ${metric.dark ? "text-[#839497]" : "text-[#5F7073]"}`}>
                {metric.detail}
              </p>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-xl border border-[#E3E9E5]">
          <h4 className="text-xs font-bold text-[#0F1B1D] mb-4 flex items-center gap-2">
            <Eye className="w-4 h-4 text-[#0D5C4B]" />
            <span>{t("Articles les plus consultés")}</span>
          </h4>
          {insights.productViews.length === 0 ? (
            <p className="text-xs text-[#5F7073] py-3">{t("Aucune consultation enregistrée.")}</p>
          ) : (
            <div className="space-y-2.5">
              {insights.productViews.map((item: ProductViewInsight, idx: number) => (
                <div key={idx} className="flex items-center justify-between gap-3 text-xs">
                  <span className="truncate font-medium text-[#2E4144]">{item.name}</span>
                  <span className="font-mono font-semibold text-[#0F1B1D] shrink-0 tabular-nums">
                    {item.count} {t("vues")}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white p-5 rounded-xl border border-[#E3E9E5]">
          <h4 className="text-xs font-bold text-[#0F1B1D] mb-4 flex items-center gap-2">
            <Search className="w-4 h-4 text-[#0D5C4B]" />
            <span>{t("Recherches populaires")}</span>
          </h4>
          {insights.searchQueries.length === 0 ? (
            <p className="text-xs text-[#5F7073] py-3">{t("Aucun terme recherché.")}</p>
          ) : (
            <div className="space-y-2.5">
              {insights.searchQueries.map((item: SearchQueryInsight, idx: number) => (
                <div key={idx} className="flex items-center justify-between gap-3 text-xs">
                  <span className="truncate font-medium text-[#2E4144]">« {item.query} »</span>
                  <span className="font-mono font-semibold text-[#9A5D12] shrink-0 tabular-nums">
                    {item.count}×
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white p-5 rounded-xl border border-[#E3E9E5]">
          <h4 className="text-xs font-bold text-[#0F1B1D] mb-4 flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-[#0D5C4B]" />
            <span>{t("Intérêt par catégorie")}</span>
          </h4>
          {insights.categoryHits.length === 0 ? (
            <p className="text-xs text-[#5F7073] py-3">{t("En attente de signaux de navigation.")}</p>
          ) : (
            <div className="space-y-3">
              {insights.categoryHits.map((item: CategoryHitInsight, idx: number) => (
                <div key={idx} className="space-y-1">
                  <div className="flex items-center justify-between text-xs font-medium text-[#2E4144] tabular-nums">
                    <span className="truncate pr-2">{item.name}</span>
                    <span className="font-mono text-[#0F1B1D] shrink-0">{item.value} pts</span>
                  </div>
                  <div className="h-1.5 w-full bg-[#EFF3F1] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#0D5C4B] rounded-full"
                      style={{ width: `${Math.min(100, (item.value / maxCategoryValue) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <FunnelEventStreamTable analyticsEvents={analyticsEvents} />
    </section>
  );
};
