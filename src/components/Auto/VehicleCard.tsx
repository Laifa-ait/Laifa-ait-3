import React from "react";
import { Link } from "react-router-dom";
import { Heart, MapPin, ShieldCheck, Scale, Car } from "lucide-react";
import { VehicleCatalogItemDto } from "../../domains/auto/auto.types";
import {
  formatPriceDZD,
  formatPriceMillions,
  formatMileage,
  FUEL_LABELS,
  TRANSMISSION_LABELS,
  PRICE_TYPE_LABELS,
  BODY_CONDITION_LABELS,
} from "../../domains/auto/auto.utils";
import { buildVehicleStudioSvgDataUri } from "../../domains/auto/ephemeralAutoPresets";
import { useVehicleFavorites } from "../../hooks/useVehicleFavorites";
import { useVehicleComparison } from "../../hooks/useVehicleComparison";
import { BrandImageLogo } from "../../domains/auto/data/brandLogosMap";

export interface VehicleCardProps {
  vehicle: VehicleCatalogItemDto;
  isFavorite?: boolean;
  onToggleFavorite?: (id: string) => void;
}

export const VehicleCard: React.FC<VehicleCardProps> = ({
  vehicle,
  isFavorite: isFavoriteProp,
  onToggleFavorite: onToggleFavoriteProp,
}) => {
  const { isFavorite, toggleFavorite } = useVehicleFavorites();
  const { isCompared, toggleCompare } = useVehicleComparison();

  const liked = typeof isFavoriteProp === "boolean" ? isFavoriteProp : isFavorite(vehicle.id);
  const compared = isCompared(vehicle.id);

  const fallbackImg = buildVehicleStudioSvgDataUri(
    vehicle.brand,
    vehicle.model,
    vehicle.year,
    "#C81E2B"
  );

  const handleToggleFavorite = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (onToggleFavoriteProp) {
      onToggleFavoriteProp(vehicle.id);
    } else {
      toggleFavorite(vehicle.id);
    }
  };

  const handleToggleCompare = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    toggleCompare(vehicle);
  };

  const transmissionShort = vehicle.transmission === "automatique" ? "Auto" : TRANSMISSION_LABELS[vehicle.transmission];
  const bodyLabel = BODY_CONDITION_LABELS[vehicle.bodyCondition]?.badge;

  return (
    <Link
      to={`/auto/vehicules/${vehicle.id}`}
      className="group bg-white rounded-2xl border border-[#E2E5EB] hover:border-[#111317]/35 overflow-hidden flex flex-col transition-all duration-200 hover:-translate-y-0.5 hover:shadow-xl hover:shadow-black/5"
    >
      {/* 4:3 Studio Photograph Frame */}
      <div className="relative aspect-4/3 bg-[#111317] overflow-hidden">
        {vehicle.primaryImageUrl ? (
          <img
            src={vehicle.primaryImageUrl}
            alt={vehicle.title}
            loading="lazy"
            onError={(e) => {
              const target = e.currentTarget;
              if (target.src !== fallbackImg) target.src = fallbackImg;
            }}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-neutral-500">
            <Car className="w-10 h-10" />
          </div>
        )}

        {/* Measured bottom scrim for legibility */}
        <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#111317]/75 via-[#111317]/20 to-transparent pointer-events-none" />

        {/* Single discreet status tag top-left only if inspected/pro */}
        {vehicle.isVehicleInspected && (
          <div className="absolute top-3 left-3 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#111317]/80 backdrop-blur-xs text-white text-[11px] font-bold">
            <ShieldCheck className="w-3.5 h-3.5 text-[#F87171]" />
            <span>Contrôlé</span>
          </div>
        )}

        {/* Action controls top-right */}
        <div className="absolute top-3 right-3 flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleToggleCompare}
            aria-label={compared ? "Retirer du comparateur" : "Ajouter au comparateur"}
            title={compared ? "Dans le comparateur" : "Comparer"}
            className={`w-9 h-9 rounded-xl flex items-center justify-center transition-colors cursor-pointer border backdrop-blur-xs ${
              compared
                ? "bg-[#C81E2B] text-white border-[#C81E2B]"
                : "bg-white/90 text-[#111317] border-white/60 hover:bg-white"
            }`}
          >
            <Scale className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={handleToggleFavorite}
            aria-label={liked ? "Retirer des favoris" : "Ajouter aux favoris"}
            title={liked ? "Retirer des favoris" : "Sauvegarder"}
            className={`w-9 h-9 rounded-xl flex items-center justify-center transition-colors cursor-pointer border backdrop-blur-xs ${
              liked
                ? "bg-[#111317] text-[#F87171] border-[#111317]"
                : "bg-white/90 text-[#111317] border-white/60 hover:bg-white"
            }`}
          >
            <Heart className={`w-4 h-4 ${liked ? "fill-current" : ""}`} />
          </button>
        </div>

        {/* Location anchored cleanly at bottom-left of image */}
        <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-white text-xs font-semibold">
          <span className="inline-flex items-center gap-1 truncate">
            <MapPin className="w-3.5 h-3.5 text-neutral-300 shrink-0" />
            <span className="truncate">{vehicle.wilayaName}</span>
          </span>
          {vehicle.sellerType && vehicle.sellerType !== "particulier" && (
            <span className="text-[10px] font-extrabold uppercase tracking-[0.12em] text-neutral-200 shrink-0">
              {vehicle.sellerType === "concessionnaire" ? "Concessionnaire" : "Pro"}
            </span>
          )}
        </div>
      </div>

      {/* Card Body — Unboxed Typographic Hierarchy */}
      <div className="p-4 flex-1 flex flex-col justify-between gap-3.5">
        <div className="space-y-1.5">
          {/* Brand row */}
          <div className="flex items-center gap-2">
            <span className="w-5 h-5 rounded flex items-center justify-center bg-[#F6F7F9] shrink-0">
              <BrandImageLogo brandName={vehicle.brand} className="w-3.5 h-3.5 object-contain" />
            </span>
            <span className="text-[11px] font-extrabold uppercase tracking-[0.1em] text-[#5B6270] truncate">
              {vehicle.brand} · {vehicle.model}
            </span>
          </div>

          {/* Title */}
          <h3 className="text-[15px] font-black text-[#111317] group-hover:text-[#C81E2B] transition-colors line-clamp-1 leading-snug">
            {vehicle.title}
          </h3>

          {/* Clean unboxed inline technical specs */}
          <p className="text-xs font-semibold text-[#5B6270] tabular-nums truncate">
            {vehicle.year} · {formatMileage(vehicle.mileage)} · {FUEL_LABELS[vehicle.fuel]} · {transmissionShort}
          </p>
        </div>

        {/* Price & Administrative Verification Row */}
        <div className="pt-3 border-t border-[#E2E5EB] flex items-end justify-between gap-2">
          <div className="tabular-nums min-w-0">
            <div className="text-lg font-black tracking-tight text-[#111317] leading-none">
              {formatPriceMillions(vehicle.price)}
            </div>
            <div className="text-[11px] font-semibold text-[#5B6270] mt-1 truncate">
              {formatPriceDZD(vehicle.price)} · {PRICE_TYPE_LABELS[vehicle.priceType]}
            </div>
          </div>

          <div className="text-right shrink-0 space-y-0.5">
            {vehicle.paperStatus === "safia" && (
              <div className="text-[11px] font-extrabold text-[#111317]">
                Carte grise Safia
              </div>
            )}
            {bodyLabel && (
              <div className="text-[11px] font-semibold text-[#5B6270]">
                {bodyLabel}
              </div>
            )}
          </div>
        </div>
      </div>
    </Link>
  );
};
