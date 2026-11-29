import React, { useState, useMemo } from "react";
import { Link } from "react-router-dom";
import { Truck, Search, ArrowUpRight } from "lucide-react";
import { useTranslation } from "react-i18next";
import { AdminDataTable, Column } from "../../ui/Admin/AdminDataTable";
import { StatusBadge } from "../../ui/Admin/StatusBadge";
import { GlobalOrder } from "../../../types/adminOverview";

interface OverviewGlobalOrdersTableProps {
  globalOrders: GlobalOrder[];
  loadingOrders: boolean;
}

type OrderFilterKey = "all" | "pending" | "shipped" | "delivered" | "disputed";

export const OverviewGlobalOrdersTable: React.FC<OverviewGlobalOrdersTableProps> = ({
  globalOrders,
  loadingOrders,
}) => {
  const { t } = useTranslation();
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<OrderFilterKey>("all");

  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return globalOrders.filter((order) => {
      const normalizedStatus = (order.status || "pending").toLowerCase();
      if (statusFilter !== "all") {
        if (statusFilter === "pending" && !["pending", "processing"].includes(normalizedStatus)) {
          return false;
        }
        if (statusFilter === "shipped" && normalizedStatus !== "shipped") {
          return false;
        }
        if (statusFilter === "delivered" && !["delivered", "completed"].includes(normalizedStatus)) {
          return false;
        }
        if (statusFilter === "disputed" && !["disputed", "cancelled"].includes(normalizedStatus)) {
          return false;
        }
      }

      if (!q) return true;
      return (
        order.id.toLowerCase().includes(q) ||
        (order.customerName || "").toLowerCase().includes(q) ||
        (order.city || "").toLowerCase().includes(q)
      );
    });
  }, [globalOrders, searchQuery, statusFilter]);

  const filterTabs: { key: OrderFilterKey; label: string }[] = [
    { key: "all", label: t("Toutes") },
    { key: "pending", label: t("En attente") },
    { key: "shipped", label: t("Expédiées") },
    { key: "delivered", label: t("Livrées") },
    { key: "disputed", label: t("Litiges") },
  ];

  const globalOrdersColumns: Column<GlobalOrder>[] = [
    {
      header: t("N° Commande"),
      accessor: (order: GlobalOrder) => (
        <span className="font-mono text-xs font-semibold text-[#0F1B1D]">
          #{order.id.substring(0, 8).toUpperCase()}
        </span>
      ),
    },
    {
      header: t("Client & Wilaya"),
      accessor: (order: GlobalOrder) => (
        <div>
          <p className="text-sm font-semibold text-[#0F1B1D] leading-tight">
            {order.customerName || "—"}
          </p>
          <p className="text-xs text-[#5F7073]">{order.city || "—"}</p>
        </div>
      ),
    },
    {
      header: t("Montant"),
      className: "text-right",
      accessor: (order: GlobalOrder) => (
        <span className="text-sm font-semibold text-[#0F1B1D] tabular-nums whitespace-nowrap">
          {(order.totalAmount ?? 0).toLocaleString("fr-FR")} DZD
        </span>
      ),
    },
    {
      header: t("Statut"),
      accessor: (order: GlobalOrder) => <StatusBadge status={order.status || "pending"} />,
    },
    {
      header: t("Date"),
      className: "text-right",
      accessor: (order: GlobalOrder) => (
        <span className="text-xs text-[#5F7073] font-mono tabular-nums whitespace-nowrap">
          {order.date || "—"}
        </span>
      ),
    },
  ];

  return (
    <section className="space-y-3">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-[#E9F4F1] text-[#0D5C4B] flex items-center justify-center shrink-0">
            <Truck className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-base font-bold text-[#0F1B1D]">
              {t("Surveillance globale des expéditions")}
            </h3>
            <p className="text-xs text-[#5F7073] tabular-nums">
              {filteredOrders.length} {t("commande(s) affichée(s) sur")} {globalOrders.length}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 sm:flex-initial min-w-[200px]">
            <Search className="w-3.5 h-3.5 text-[#839497] absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t("ID, client ou wilaya...")}
              aria-label={t("Filtrer les commandes récentes")}
              className="w-full h-9 ps-9 pe-3 rounded-lg bg-white border border-[#E3E9E5] text-xs font-medium text-[#0F1B1D] placeholder:text-[#839497] focus:outline-none focus:border-[#0D5C4B]"
            />
          </div>

          <div className="inline-flex items-center p-0.5 rounded-lg bg-[#EFF3F1] border border-[#E3E9E5]">
            {filterTabs.map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setStatusFilter(tab.key)}
                className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors border-none cursor-pointer whitespace-nowrap ${
                  statusFilter === tab.key
                    ? "bg-white text-[#0F1B1D] shadow-xs"
                    : "bg-transparent text-[#5F7073] hover:text-[#0F1B1D]"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <Link
            to="/dashboard/admin/orders"
            className="h-9 px-3 rounded-lg bg-white border border-[#E3E9E5] hover:border-[#0D5C4B] text-xs font-semibold text-[#0D5C4B] inline-flex items-center gap-1 transition-colors whitespace-nowrap shrink-0"
          >
            <span>{t("Tout voir")}</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      <AdminDataTable
        data={filteredOrders}
        columns={globalOrdersColumns}
        keyExtractor={(item) => item.id}
        isLoading={loadingOrders}
        emptyState={
          <div className="text-center text-sm font-medium text-[#5F7073]">
            {searchQuery || statusFilter !== "all"
              ? t("Aucune commande ne correspond à vos filtres.")
              : t("Aucune commande enregistrée.")}
          </div>
        }
      />
    </section>
  );
};
