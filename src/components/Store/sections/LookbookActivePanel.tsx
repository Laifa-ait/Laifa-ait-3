import React from "react";
import { ArrowUpRight, Check, ShoppingBag } from "lucide-react";
import type { CustomPageTheme, LookbookHotspotItem } from "../../../domains/seller/customPage.types";
import type { Product } from "../../../domains/product/product.types";

export interface ResolvedHotspotDetails {
  item: LookbookHotspotItem;
  product?: Product;
  label: string;
  priceLabel: string;
  href: string;
  thumb: string;
}

interface LookbookActiveCardProps {
  details: ResolvedHotspotDetails;
  activeIndex: number;
  totalCount: number;
  isAdded: boolean;
  compact?: boolean;
  isDarkCanvas: boolean;
  headingColor: string;
  cardBorderColor: string;
  btnInlineStyle: React.CSSProperties;
  theme: CustomPageTheme;
  onAction: (e: React.MouseEvent, details: ResolvedHotspotDetails) => void;
}

export const LookbookActiveCard: React.FC<LookbookActiveCardProps> = ({
  details,
  activeIndex,
  totalCount,
  isAdded,
  compact = false,
  isDarkCanvas,
  headingColor,
  cardBorderColor,
  btnInlineStyle,
  theme,
  onAction,
}) => (
  <div
    data-testid="lookbook-active-card"
    className={`flex items-center gap-3.5 ${compact ? "p-3 backdrop-blur-md shadow-lg border" : "pb-4 border-b"}`}
    style={
      compact
        ? {
            backgroundColor: isDarkCanvas ? "rgba(15,17,22,0.88)" : "rgba(255,255,255,0.94)",
            borderColor: cardBorderColor,
            color: headingColor,
            borderRadius: `${Math.min(14, theme.borderRadiusPx ?? 8)}px`,
          }
        : { borderColor: cardBorderColor }
    }
  >
    {details.thumb && (
      <div className="w-16 h-20 shrink-0 overflow-hidden bg-slate-100 rounded-sm">
        <img src={details.thumb} alt={details.label} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
      </div>
    )}
    <div className="min-w-0 flex-1 space-y-1">
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-[11px] font-medium tabular-nums opacity-65">
          {String(activeIndex + 1).padStart(2, "0")} / {String(totalCount).padStart(2, "0")}
        </span>
        {details.priceLabel && (
          <span className="text-xs font-semibold tabular-nums shrink-0" style={{ color: theme.priceColor || headingColor }}>
            {details.priceLabel}
          </span>
        )}
      </div>
      <h3 className="text-sm font-semibold leading-snug line-clamp-2" style={{ color: headingColor }}>
        {details.label}
      </h3>
      <div className="pt-1 flex items-center gap-2">
        <button
          type="button"
          data-testid="lookbook-active-cta"
          onClick={(e) => onAction(e, details)}
          style={isAdded ? { backgroundColor: "#047857", color: "#FFFFFF" } : btnInlineStyle}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-opacity hover:opacity-90"
        >
          {isAdded ? (
            <Check className="w-3.5 h-3.5" />
          ) : details.product ? (
            <ShoppingBag className="w-3.5 h-3.5" />
          ) : (
            <ArrowUpRight className="w-3.5 h-3.5 rtl:-scale-x-100" />
          )}
          <span>{isAdded ? "Ajouté" : details.product ? "Ajouter" : "Voir la pièce"}</span>
        </button>
      </div>
    </div>
  </div>
);

interface LookbookPieceListProps {
  items: ResolvedHotspotDetails[];
  activeIndex: number;
  headingColor: string;
  subtitleColor?: string;
  cardBorderColor: string;
  priceColor?: string;
  onSelectItem: (idx: number, e: React.MouseEvent) => void;
}

export const LookbookPieceList: React.FC<LookbookPieceListProps> = ({
  items,
  activeIndex,
  headingColor,
  subtitleColor,
  cardBorderColor,
  priceColor,
  onSelectItem,
}) => (
  <div className="flex-1 flex flex-col justify-start">
    <p className="text-xs font-medium opacity-60 mb-2" style={{ color: subtitleColor }}>
      Pièces présentées
    </p>
    <ul className="divide-y" style={{ borderColor: cardBorderColor }}>
      {items.map((details, idx) => {
        const isActive = idx === activeIndex;
        return (
          <li key={details.item.id || idx}>
            <button
              type="button"
              onClick={(e) => onSelectItem(idx, e)}
              className={`w-full py-3 flex items-center justify-between gap-3 text-start cursor-pointer transition-opacity ${
                isActive ? "opacity-100 font-semibold" : "opacity-70 hover:opacity-100"
              }`}
              style={{ color: headingColor }}
            >
              <span className="flex items-center gap-3 min-w-0">
                <span className="text-xs tabular-nums opacity-60 shrink-0">{String(idx + 1).padStart(2, "0")}.</span>
                <span className="text-sm truncate">{details.label}</span>
              </span>
              {details.priceLabel && (
                <span className="text-xs tabular-nums shrink-0" style={{ color: priceColor || headingColor }}>
                  {details.priceLabel}
                </span>
              )}
            </button>
          </li>
        );
      })}
    </ul>
  </div>
);
