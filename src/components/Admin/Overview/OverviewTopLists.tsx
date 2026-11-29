import React from "react";
import { ShoppingBag, Users, MapPin, Package } from "lucide-react";
import { useTranslation } from "react-i18next";
import { formatPrice } from "../../../utils/format";
import { TopProduct, TopSeller, WilayaStat } from "../../../types/adminOverview";

interface OverviewTopListsProps {
  topProducts: TopProduct[];
  topSellers: TopSeller[];
  wilayaStats: WilayaStat[];
}

export const OverviewTopLists: React.FC<OverviewTopListsProps> = ({
  topProducts,
  topSellers,
  wilayaStats,
}) => {
  const { t } = useTranslation();

  const sortedWilayas = [...wilayaStats].sort((a, b) => (b.count || 0) - (a.count || 0));
  const maxWilayaCount = Math.max(1, ...sortedWilayas.map((x) => x.count || 0));

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
      {/* Top 5 Products */}
      <div className="bg-white p-5 rounded-xl border border-[#E3E9E5]">
        <h4 className="text-sm font-bold text-[#0F1B1D] mb-4 flex items-center gap-2">
          <ShoppingBag className="w-4 h-4 text-[#0D5C4B]" />
          <span>{t("Top 5 Produits")}</span>
        </h4>
        <div className="space-y-3">
          {topProducts.length === 0 ? (
            <p className="text-xs text-[#5F7073] py-4">{t("Aucun produit classé pour le moment.")}</p>
          ) : (
            topProducts.map((p, i) => (
              <div key={p.id || i} className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-[#F7F8F6] border border-[#E3E9E5] overflow-hidden flex items-center justify-center shrink-0">
                  {p.images?.[0] ? (
                    <img
                      src={p.images[0]}
                      alt={p.name || t("Produit")}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <Package className="w-4 h-4 text-[#839497]" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-semibold text-[#0F1B1D] truncate">
                    {p.name || t("Produit inconnu")}
                  </p>
                  <p className="text-xs text-[#5F7073] tabular-nums">
                    {p.salesCount || 0} {t("ventes")}
                  </p>
                </div>
                <div className="text-xs font-semibold text-[#0D5C4B] tabular-nums shrink-0 whitespace-nowrap">
                  {formatPrice(p.price || 0)}
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Top 5 Sellers */}
      <div className="bg-white p-5 rounded-xl border border-[#E3E9E5]">
        <h4 className="text-sm font-bold text-[#0F1B1D] mb-4 flex items-center gap-2">
          <Users className="w-4 h-4 text-[#0D5C4B]" />
          <span>{t("Top 5 Vendeurs")}</span>
        </h4>
        <div className="space-y-3">
          {topSellers.length === 0 ? (
            <p className="text-xs text-[#5F7073] py-4">{t("Aucun vendeur classé pour le moment.")}</p>
          ) : (
            topSellers.map((s, i) => (
              <div key={s.id || i} className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-[#E9F4F1] text-[#0D5C4B] flex items-center justify-center font-bold text-sm shrink-0">
                  {(s.displayName || s.email || "V").charAt(0).toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-semibold text-[#0F1B1D] truncate">
                    {s.displayName || s.email}
                  </p>
                  <p className="text-xs text-[#5F7073] truncate">{s.wilaya || t("National")}</p>
                </div>
                <div className="text-xs font-semibold text-[#0F1B1D] tabular-nums shrink-0 whitespace-nowrap">
                  {formatPrice(s.totalRevenue || 0)}
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Orders by Wilaya */}
      <div className="bg-white p-5 rounded-xl border border-[#E3E9E5]">
        <h4 className="text-sm font-bold text-[#0F1B1D] mb-4 flex items-center gap-2">
          <MapPin className="w-4 h-4 text-[#0D5C4B]" />
          <span>{t("Commandes par Wilaya")}</span>
        </h4>
        <div className="space-y-3 max-h-[280px] overflow-y-auto pe-1">
          {sortedWilayas.length === 0 ? (
            <p className="text-xs text-[#5F7073] py-4">{t("Aucune donnée géographique disponible.")}</p>
          ) : (
            sortedWilayas.map((w, i) => (
              <div key={w.wilaya || i} className="space-y-1">
                <div className="flex items-center justify-between text-xs font-medium text-[#2E4144] tabular-nums">
                  <span className="truncate pe-2">{w.wilaya}</span>
                  <span className="font-mono text-[#0F1B1D] shrink-0">
                    {w.count || 0} {t("cmd")}
                  </span>
                </div>
                <div className="h-1.5 w-full bg-[#EFF3F1] rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#0D5C4B] rounded-full"
                    style={{ width: `${Math.min(100, ((w.count || 0) / maxWilayaCount) * 100)}%` }}
                  />
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
