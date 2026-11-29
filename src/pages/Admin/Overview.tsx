import React, { Suspense, useEffect, useState } from "react";
import { RefreshCw, Activity, Clock } from "lucide-react";
import { lazyWithRetry } from "../../utils/lazyWithRetry";
import { WorkspaceActions } from "../../components/Admin/WorkspaceActions";
import { AdminManualGuide } from "../../components/Admin/AdminManualGuide";
import { AdminPageHeader } from "../../components/ui/Admin/AdminPageHeader";
import { useAdminOverview } from "./hooks/useAdminOverview";
import { useAdminPreferences } from "../../hooks/useAdminPreferences";
import { OverviewKpiCards } from "../../components/Admin/Overview/OverviewKpiCards";
import { OverviewQuickActions } from "../../components/Admin/Overview/OverviewQuickActions";
import { OverviewFunnelAnalytics } from "../../components/Admin/Overview/OverviewFunnelAnalytics";
import { OverviewTopLists } from "../../components/Admin/Overview/OverviewTopLists";
import { OverviewGlobalOrdersTable } from "../../components/Admin/Overview/OverviewGlobalOrdersTable";

const OverviewChart = lazyWithRetry(() => import("../../components/Admin/OverviewChart"), undefined, {
  fallbackToNull: true,
});
const TrafficChart = lazyWithRetry(() => import("../../components/Admin/TrafficChart"), undefined, {
  fallbackToNull: true,
});

const DATE_RANGES: ReadonlyArray<{ key: "today" | "week" | "month"; label: string }> = [
  { key: "today", label: "Aujourd'hui" },
  { key: "week", label: "7 jours" },
  { key: "month", label: "30 jours" },
];

export const Overview: React.FC = () => {
  const {
    t,
    stats,
    data,
    recentEvents,
    globalOrders,
    loadingOrders,
    insights,
    analyticsEvents,
    loadingRefresh,
    refreshAnalytics,
    debouncedRefresh,
    disputeCount,
    dateFilter,
    setDateFilter,
    topProducts,
    topSellers,
    wilayaStats,
    realTimeTraffic,
  } = useAdminOverview();

  const { preferences } = useAdminPreferences();
  const [lastUpdated, setLastUpdated] = useState<string>(() =>
    new Date().toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })
  );

  useEffect(() => {
    if (!loadingRefresh) {
      setLastUpdated(
        new Date().toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })
      );
    }
  }, [loadingRefresh]);

  useEffect(() => {
    const seconds = preferences.autoRefreshSeconds;
    if (!seconds || seconds <= 0) return;
    const timer = setInterval(() => {
      if (typeof document !== "undefined" && document.visibilityState === "visible") {
        void refreshAnalytics();
      }
    }, seconds * 1000);
    return () => clearInterval(timer);
  }, [preferences.autoRefreshSeconds, refreshAnalytics]);

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow={t("Pilotage Exécutif • 69 Wilayas")}
        title={t("Vue d'Ensemble Marketplace")}
        subtitle={t(
          "Métriques financières, files de modération, trafic temps réel et suivi global des expéditions."
        )}
        actions={
          <>
            <div className="inline-flex items-center p-0.5 rounded-lg bg-[#EFF3F1] border border-[#E3E9E5]">
              {DATE_RANGES.map((range) => (
                <button
                  key={range.key}
                  type="button"
                  onClick={() => setDateFilter(range.key)}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors border-none cursor-pointer whitespace-nowrap ${
                    dateFilter === range.key
                      ? "bg-white text-[#0F1B1D] shadow-xs"
                      : "bg-transparent text-[#5F7073] hover:text-[#0F1B1D]"
                  }`}
                >
                  {t(range.label)}
                </button>
              ))}
            </div>

            <span className="hidden sm:inline-flex items-center gap-1.5 text-xs font-mono text-[#5F7073] px-2.5 py-1.5 rounded-lg bg-white border border-[#E3E9E5] tabular-nums whitespace-nowrap">
              <Clock className="w-3.5 h-3.5 text-[#0D5C4B]" />
              <span>{lastUpdated}</span>
              {preferences.autoRefreshSeconds > 0 && (
                <span className="text-[#0D5C4B]">• {preferences.autoRefreshSeconds}s</span>
              )}
            </span>

            <button
              type="button"
              onClick={() => {
                void refreshAnalytics();
                debouncedRefresh();
              }}
              disabled={loadingRefresh}
              className="h-9 px-4 bg-[#0D5C4B] hover:bg-[#084236] text-white rounded-lg text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer disabled:opacity-50 border-none whitespace-nowrap"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingRefresh ? "animate-spin" : ""}`} />
              <span>{t("Actualiser")}</span>
            </button>
          </>
        }
      />

      {/* 1. Executive KPI Strip */}
      <OverviewKpiCards stats={stats} disputeCount={disputeCount} loading={loadingOrders && stats.totalOrders === 0} />

      {/* 2. Operational Queues Rail */}
      <OverviewQuickActions stats={stats} disputeCount={disputeCount} />

      {/* 3. Primary Revenue & Traffic Split */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <div className="xl:col-span-7 bg-white rounded-xl p-5 border border-[#E3E9E5] flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#E3E9E5]">
            <div>
              <h3 className="text-sm sm:text-base font-bold text-[#0F1B1D]">
                {t("Évolution des revenus & commissions")}
              </h3>
              <p className="text-xs text-[#5F7073]">
                {t("Comparatif des ventes brutes et commissions nettes encaissées")}
              </p>
            </div>
          </div>
          <div className="h-[260px] sm:h-[300px] w-full">
            <Suspense
              fallback={
                <div className="w-full h-full rounded-lg bg-[#F7F8F6] animate-pulse" />
              }
            >
              <OverviewChart data={data} />
            </Suspense>
          </div>
        </div>

        <div className="xl:col-span-5 bg-white rounded-xl p-5 border border-[#E3E9E5] flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#E3E9E5]">
            <div>
              <h3 className="text-sm sm:text-base font-bold text-[#0F1B1D] flex items-center gap-2">
                <Activity className="w-4 h-4 text-[#0D5C4B]" />
                <span>{t("Trafic & paniers en temps réel")}</span>
              </h3>
              <p className="text-xs text-[#5F7073]">
                {t("Tranches de 15 minutes — consultations vs ajouts")}
              </p>
            </div>
          </div>
          <div className="h-[260px] sm:h-[300px] w-full">
            <Suspense
              fallback={
                <div className="w-full h-full rounded-lg bg-[#F7F8F6] animate-pulse" />
              }
            >
              <TrafficChart data={realTimeTraffic} t={t} />
            </Suspense>
          </div>
        </div>
      </div>

      {/* 4. Top Performers & Recent Activity */}
      <OverviewTopLists
        topProducts={topProducts}
        topSellers={topSellers}
        wilayaStats={wilayaStats}
      />

      {/* 5. Searchable & Filterable Live Global Orders */}
      <OverviewGlobalOrdersTable globalOrders={globalOrders} loadingOrders={loadingOrders} />

      {/* 6. Activity Stream + Conversion Funnel */}
      <div className="bg-white rounded-xl border border-[#E3E9E5] overflow-hidden">
        <div className="px-4 py-3 border-b border-[#E3E9E5] bg-[#F7F8F6] flex items-center justify-between">
          <h3 className="text-sm font-bold text-[#0F1B1D] flex items-center gap-2">
            <Activity className="w-4 h-4 text-[#0D5C4B]" />
            <span>{t("Flux d'activité opérationnel")}</span>
          </h3>
          <span className="text-xs font-mono text-[#5F7073] tabular-nums">
            {recentEvents.length} {t("événements")}
          </span>
        </div>
        <div className="divide-y divide-[#E3E9E5] max-h-[260px] overflow-y-auto">
          {recentEvents.length === 0 ? (
            <div className="p-6 text-center text-xs text-[#5F7073]">
              {t("Aucune activité récente enregistrée.")}
            </div>
          ) : (
            recentEvents.map((e, i) => (
              <div key={i} className="px-4 py-3 hover:bg-[#F7F8F6]/70 transition-colors flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-2 h-2 rounded-full bg-[#0D5C4B] shrink-0" />
                  <p className="text-xs font-medium text-[#0F1B1D] truncate">{e.label}</p>
                </div>
                <span className="text-xs font-mono text-[#5F7073] shrink-0 tabular-nums">{e.time}</span>
              </div>
            ))
          )}
        </div>
      </div>

      <OverviewFunnelAnalytics
        analyticsEvents={analyticsEvents}
        insights={insights}
        onRefresh={refreshAnalytics}
      />

      {/* 7. Workspace Exports & Collapsible Internal Manual */}
      <WorkspaceActions />
      <AdminManualGuide />
    </div>
  );
};
