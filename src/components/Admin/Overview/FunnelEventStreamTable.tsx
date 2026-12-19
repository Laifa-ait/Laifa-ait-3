import React from "react";
import { History } from "lucide-react";
import { useTranslation } from "react-i18next";
import { formatPrice } from "../../../utils/format";
import { AnalyticsEvent } from "../../../utils/analyticsEngine";

interface FunnelEventStreamTableProps {
  analyticsEvents: AnalyticsEvent[];
}

const EVENT_TONE: Record<string, string> = {
  product_view: "text-[#0F1B1D]",
  add_to_cart: "text-[#9A5D12]",
  purchase_complete: "text-[#0D5C4B]",
  wishlist_toggle: "text-[#2E4144]",
  search_query: "text-[#9A5D12]",
  checkout_start: "text-[#0D5C4B]",
  remove_from_cart: "text-[#C83E4D]",
};

export const FunnelEventStreamTable: React.FC<FunnelEventStreamTableProps> = ({
  analyticsEvents,
}) => {
  const { t } = useTranslation();

  return (
    <div className="bg-white rounded-xl border border-[#E3E9E5] overflow-hidden">
      <div className="px-4 py-3 border-b border-[#E3E9E5] bg-[#F7F8F6] flex items-center justify-between">
        <h4 className="text-xs font-bold text-[#0F1B1D] flex items-center gap-2">
          <History className="w-4 h-4 text-[#0D5C4B]" />
          <span>{t("Journal temps réel des événements")}</span>
        </h4>
        <span className="text-xs font-mono text-[#5F7073] tabular-nums">
          {analyticsEvents.length} {t("récents")}
        </span>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-start border-collapse">
          <thead>
            <tr className="border-b border-[#E3E9E5] bg-white">
              <th className="admin-table-th px-4 py-2.5 text-xs font-semibold text-[#5F7073]">{t("Heure")}</th>
              <th className="admin-table-th px-4 py-2.5 text-xs font-semibold text-[#5F7073]">{t("Session")}</th>
              <th className="admin-table-th px-4 py-2.5 text-xs font-semibold text-[#5F7073]">{t("Action")}</th>
              <th className="admin-table-th px-4 py-2.5 text-xs font-semibold text-[#5F7073]">{t("Détails")}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E3E9E5] tabular-nums">
            {analyticsEvents.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-4 py-6 text-center text-xs text-[#5F7073]">
                  {t("Aucun événement enregistré.")}
                </td>
              </tr>
            ) : (
              analyticsEvents.map((evt, idx) => (
                <tr key={`${evt.id}-${idx}`} className="hover:bg-[#F7F8F6]/70 transition-colors">
                  <td className="admin-table-td px-4 py-2.5 text-xs font-mono text-[#5F7073] whitespace-nowrap">
                    {new Date(evt.timestamp).toLocaleTimeString()}
                  </td>
                  <td className="admin-table-td px-4 py-2.5 text-xs font-medium text-[#2E4144] truncate max-w-[160px]">
                    {evt.userEmail || t("Visiteur anonyme")}
                  </td>
                  <td className="admin-table-td px-4 py-2.5 whitespace-nowrap">
                    <span className={`font-mono text-xs font-semibold ${EVENT_TONE[evt.name] || "text-[#2E4144]"}`}>
                      {evt.name}
                    </span>
                  </td>
                  <td className="admin-table-td px-4 py-2.5 text-xs text-[#5F7073] max-w-xs sm:max-w-md truncate">
                    {evt.name === "product_view" && `${t("Consulté")} « ${evt.metadata.name} »`}
                    {evt.name === "add_to_cart" && `${t("Ajout panier :")} « ${evt.metadata.name} »`}
                    {evt.name === "remove_from_cart" && `${t("Retrait panier :")} « ${evt.metadata.name} »`}
                    {evt.name === "wishlist_toggle" &&
                      `${evt.metadata.action === "add" ? t("Ajout") : t("Retrait")} ${t("favoris :")} ID ${evt.metadata.productId}`}
                    {evt.name === "search_query" &&
                      `${t("Recherche :")} « ${evt.metadata.query} » (${evt.metadata.resultsCount} ${t("résultats")})`}
                    {evt.name === "purchase_complete" &&
                      `${t("Commande")} #${evt.metadata.orderId} — ${formatPrice(Number(evt.metadata.totalAmount) || 0)}`}
                    {evt.name === "checkout_start" &&
                      `${t("Entonnoir paiement —")} ${evt.metadata.itemsCount} ${t("articles")}`}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
