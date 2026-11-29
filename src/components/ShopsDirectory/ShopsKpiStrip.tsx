import React from "react";
import { Store, ShoppingCart, Star, Users } from "lucide-react";

interface ShopsKpiStripProps {
  totalShops: number;
  totalSales: number;
  averageRating: number | null;
  totalSearchesAndViews: number;
  isArabic: boolean;
}

function formatCompact(value: number): string {
  if (value >= 1000) {
    return `${(value / 1000).toFixed(1).replace(/\.0$/, "")}K`;
  }
  return String(value);
}

export const ShopsKpiStrip: React.FC<ShopsKpiStripProps> = ({
  totalShops,
  totalSales,
  averageRating,
  totalSearchesAndViews,
  isArabic,
}) => {
  const items = [
    {
      label: isArabic ? "متاجر نشطة" : "Boutiques actives",
      value: formatCompact(totalShops),
      bg: "bg-[#F6F4FF]",
      iconBg: "bg-[#ECE6FF]",
      iconColor: "text-[#6C3BF5]",
      Icon: Store,
    },
    {
      label: isArabic ? "إجمالي المبيعات" : "Ventes totales",
      value: formatCompact(totalSales),
      bg: "bg-[#F2FBF6]",
      iconBg: "bg-[#DCF7E6]",
      iconColor: "text-[#16A34A]",
      Icon: ShoppingCart,
    },
    {
      label: isArabic ? "متوسط التقييم" : "Note moyenne",
      value: averageRating !== null ? averageRating.toFixed(1) : "—",
      bg: "bg-[#FFFBF0]",
      iconBg: "bg-[#FEF0C7]",
      iconColor: "text-[#F59E0B]",
      Icon: Star,
    },
    {
      label: isArabic ? "عمليات البحث والزيارات" : "Recherches & visites",
      value: formatCompact(totalSearchesAndViews),
      bg: "bg-[#F2F7FF]",
      iconBg: "bg-[#DBEAFE]",
      iconColor: "text-[#2563EB]",
      Icon: Users,
    },
  ];

  return (
    <section
      aria-label={isArabic ? "إحصائيات المتاجر" : "Indicateurs des boutiques"}
      className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4"
    >
      {items.map(({ label, value, bg, iconBg, iconColor, Icon }) => (
        <div
          key={label}
          className={`${bg} rounded-2xl border border-white shadow-[0_4px_20px_rgba(24,21,44,0.04)] px-4 py-3.5 sm:px-5 sm:py-4 flex items-center gap-3.5`}
        >
          <div
            className={`w-11 h-11 rounded-2xl ${iconBg} ${iconColor} flex items-center justify-center shrink-0`}
          >
            <Icon className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="text-[20px] sm:text-[22px] font-extrabold tracking-tight text-[#18152C] tabular-nums leading-tight">
              {value}
            </div>
            <div className="text-[12px] font-medium text-[#6B6685] truncate mt-0.5">
              {label}
            </div>
          </div>
        </div>
      ))}
    </section>
  );
};
