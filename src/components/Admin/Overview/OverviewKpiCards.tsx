import React from "react";
import { Link } from "react-router-dom";
import {
  ShoppingCart,
  CreditCard,
  Store,
  ShieldAlert,
  ArrowUpRight,
  TrendingUp,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";
import { formatPrice } from "../../../utils/format";
import { OverviewStats } from "../../../types/adminOverview";

interface OverviewKpiCardsProps {
  stats: OverviewStats;
  disputeCount: number;
  loading?: boolean;
}

export const OverviewKpiCards: React.FC<OverviewKpiCardsProps> = ({
  stats,
  disputeCount,
  loading = false,
}) => {
  const activeVendorsCount = stats.activeVendors || 0;
  const pendingVendorsCount = stats.pendingVendors || 0;
  const pendingSubsCount = stats.pendingSubRequests || 0;
  const totalVolumeDZD = stats.totalSales || 0;
  const netRevenueDZD = stats.netRevenue || 0;
  const pendingProductsCount = stats.pendingProducts || 0;
  const unresolvedErrors = stats.unresolvedSiteErrors ?? 0;

  if (loading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, idx) => (
          <div
            key={idx}
            className="bg-white p-5 rounded-xl border border-[#E3E9E5] space-y-3 animate-pulse"
          >
            <div className="h-3.5 w-32 bg-[#EFF3F1] rounded" />
            <div className="h-7 w-40 bg-[#EFF3F1] rounded" />
            <div className="h-3 w-48 bg-[#F7F8F6] rounded" />
          </div>
        ))}
      </div>
    );
  }

  const cards = [
    {
      label: "Volume Brut (GMV)",
      value: formatPrice(totalVolumeDZD),
      meta: `Revenu Net / MRR : ${formatPrice(netRevenueDZD)}`,
      icon: CreditCard,
      to: "/dashboard/admin/reports",
      accent: "bg-[#E9F4F1] text-[#0D5C4B]",
      statusTone: "positive" as const,
    },
    {
      label: "Boutiques Certifiées",
      value: `${activeVendorsCount.toLocaleString("fr-FR")}`,
      unit: "actives",
      meta: `${pendingVendorsCount} KYC en attente • ${pendingSubsCount} RIB`,
      icon: Store,
      to: "/dashboard/admin/sellers",
      accent: "bg-[#EFF3F1] text-[#0F1B1D]",
      statusTone: pendingVendorsCount > 0 ? ("warning" as const) : ("positive" as const),
    },
    {
      label: "Commandes & Catalogue",
      value: `${(stats.totalOrders || 0).toLocaleString("fr-FR")}`,
      unit: "cmd",
      meta: `${(stats.totalProducts ?? 0).toLocaleString("fr-FR")} produits (${pendingProductsCount} à modérer)`,
      icon: ShoppingCart,
      to: "/dashboard/admin/orders",
      accent: "bg-[#FDF6EC] text-[#9A5D12]",
      statusTone: pendingProductsCount > 0 ? ("warning" as const) : ("positive" as const),
    },
    {
      label: "Litiges & Incidents",
      value: `${disputeCount.toLocaleString("fr-FR")}`,
      unit: disputeCount > 1 ? "litiges" : "litige",
      meta: `${unresolvedErrors} exception(s) système ouverte(s)`,
      icon: ShieldAlert,
      to: "/dashboard/admin/disputes",
      accent: disputeCount > 0 ? "bg-[#FDF0F2] text-[#C83E4D]" : "bg-[#E9F4F1] text-[#0D5C4B]",
      statusTone: disputeCount > 0 || unresolvedErrors > 0 ? ("danger" as const) : ("positive" as const),
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
      {cards.map((card) => {
        const Icon = card.icon;
        const StatusIcon =
          card.statusTone === "positive"
            ? card.label.includes("GMV")
              ? TrendingUp
              : CheckCircle2
            : AlertCircle;

        const statusColor =
          card.statusTone === "danger"
            ? "text-[#C83E4D]"
            : card.statusTone === "warning"
            ? "text-[#9A5D12]"
            : "text-[#0D5C4B]";

        return (
          <Link
            key={card.label}
            to={card.to}
            className="group bg-white p-5 rounded-xl border border-[#E3E9E5] hover:border-[#0D5C4B]/45 transition-colors flex flex-col justify-between gap-3"
          >
            <div className="flex items-start justify-between gap-3">
              <div className={`w-9 h-9 rounded-lg ${card.accent} flex items-center justify-center shrink-0`}>
                <Icon className="w-4 h-4" />
              </div>
              <ArrowUpRight className="w-4 h-4 text-[#839497] group-hover:text-[#0D5C4B] transition-colors shrink-0" />
            </div>

            <div>
              <p className="text-xs font-medium text-[#5F7073] mb-1">{card.label}</p>
              <div className="flex items-baseline gap-1.5">
                <h2 className="text-2xl font-sans font-bold text-[#0F1B1D] tracking-tight tabular-nums">
                  {card.value}
                </h2>
                {card.unit && (
                  <span className="text-xs font-semibold text-[#5F7073]">{card.unit}</span>
                )}
              </div>
            </div>

            <div className={`flex items-center gap-1.5 text-xs font-medium tabular-nums ${statusColor}`}>
              <StatusIcon className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{card.meta}</span>
            </div>
          </Link>
        );
      })}
    </div>
  );
};
