import React from "react";
import { Link } from "react-router-dom";
import { ShieldAlert, Users, AlertTriangle, ShoppingCart, ChevronRight } from "lucide-react";
import { useTranslation } from "react-i18next";
import { OverviewStats } from "../../../types/adminOverview";

interface OverviewQuickActionsProps {
  stats?: OverviewStats;
  disputeCount?: number;
}

export const OverviewQuickActions: React.FC<OverviewQuickActionsProps> = ({
  stats,
  disputeCount = 0,
}) => {
  const { t } = useTranslation();

  const actions = [
    {
      to: "/dashboard/admin/products-moderation",
      icon: ShieldAlert,
      title: t("Modération Produits"),
      detail: `${stats?.pendingProducts ?? 0} ${t("en file")}`,
      urgent: (stats?.pendingProducts ?? 0) > 0,
    },
    {
      to: "/dashboard/admin/sellers",
      icon: Users,
      title: t("Validation KYC Vendeurs"),
      detail: `${stats?.pendingVendors ?? 0} ${t("dossier(s)")}`,
      urgent: (stats?.pendingVendors ?? 0) > 0,
    },
    {
      to: "/dashboard/admin/disputes",
      icon: AlertTriangle,
      title: t("Arbitrage & Litiges"),
      detail: `${disputeCount} ${t("actif(s)")}`,
      urgent: disputeCount > 0,
    },
    {
      to: "/dashboard/admin/orders",
      icon: ShoppingCart,
      title: t("Suivi Commandes"),
      detail: `${stats?.totalOrders ?? 0} ${t("au total")}`,
      urgent: false,
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
      {actions.map((item) => {
        const Icon = item.icon;
        return (
          <Link
            key={item.to}
            to={item.to}
            className="group bg-white hover:bg-[#F7F8F6] border border-[#E3E9E5] hover:border-[#0D5C4B]/40 rounded-xl px-4 py-3.5 flex items-center justify-between gap-3 transition-colors"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div
                className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                  item.urgent
                    ? "bg-[#FDF6EC] text-[#9A5D12]"
                    : "bg-[#EFF3F1] text-[#0D5C4B]"
                }`}
              >
                <Icon className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[#0F1B1D] truncate">{item.title}</p>
                <p
                  className={`text-xs font-medium tabular-nums ${
                    item.urgent ? "text-[#9A5D12]" : "text-[#5F7073]"
                  }`}
                >
                  {item.detail}
                </p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-[#839497] group-hover:text-[#0D5C4B] group-hover:translate-x-0.5 transition-all shrink-0" />
          </Link>
        );
      })}
    </div>
  );
};
