import React, { useState, useMemo } from "react";
import { Link } from "react-router-dom";
import {
  Heart,
  Flag,
  ShieldCheck,
  Phone,
  MessageSquare,
  MapPin,
  Eye,
  Scale,
  Share2,
  Check,
  Gauge,
} from "lucide-react";
import { VehiclePublicDetailDto } from "../../domains/auto/auto.types";
import { formatPriceDZD, formatPriceMillions, PRICE_TYPE_LABELS } from "../../domains/auto/auto.utils";
import { calculateArgusEstimate } from "../../domains/auto/auto.argus";
import { useVehicleFavorites } from "../../hooks/useVehicleFavorites";
import { useVehicleComparison } from "../../hooks/useVehicleComparison";
import { BrandImageLogo } from "../../domains/auto/data/brandLogosMap";

export interface VehiclePurchaseSidebarProps {
  vehicle: VehiclePublicDetailDto;
  onOpenContact: () => void;
  onOpenReport: () => void;
}

export const VehiclePurchaseSidebar: React.FC<VehiclePurchaseSidebarProps> = ({
  vehicle,
  onOpenContact,
  onOpenReport,
}) => {
  const [copiedLink, setCopiedLink] = useState(false);
  const { isFavorite, toggleFavorite } = useVehicleFavorites();
  const { isCompared, toggleCompare } = useVehicleComparison();

  const argus = useMemo(
    () =>
      calculateArgusEstimate({
        brand: vehicle.brand,
        model: vehicle.model,
        year: vehicle.year,
        mileage: vehicle.mileage,
        fuel: vehicle.fuel,
        transmission: vehicle.transmission,
        paperStatus: vehicle.paperStatus,
        bodyCondition: vehicle.bodyCondition,
      }),
    [vehicle]
  );

  const handleShare = () => {
    if (typeof window !== "undefined" && navigator.clipboard) {
      void navigator.clipboard.writeText(window.location.href);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2000);
    }
  };

  const favorite = isFavorite(vehicle.id);
  const compared = isCompared(vehicle.id);
  const priceTypeLabel = PRICE_TYPE_LABELS[vehicle.priceType] || vehicle.priceType;
  const pricePosition =
    vehicle.price <= argus.minPrice
      ? "Sous la cote moyenne"
      : vehicle.price <= argus.maxPrice
      ? "Prix cohérent avec la Cote Argus"
      : "Au-dessus de la cote moyenne";

  return (
    <div className="bg-white rounded-2xl border border-[#E2E5EB] p-6 sticky top-20 space-y-5">
      <div className="space-y-1.5">
        <div className="flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-[0.12em] text-[#5B6270]">
          <BrandImageLogo brandName={vehicle.brand} className="w-4 h-4 object-contain" />
          <span>{vehicle.brand} · {vehicle.year}</span>
        </div>
        <h1 className="text-xl sm:text-2xl font-black text-[#111317] tracking-tight leading-snug">
          {vehicle.title || `${vehicle.brand} ${vehicle.model}`}
        </h1>
      </div>

      {/* Price Block */}
      <div className="p-4 rounded-xl bg-[#F6F7F9] border border-[#E2E5EB] tabular-nums">
        <div className="text-2xl sm:text-3xl font-black text-[#111317] tracking-tight">
          {formatPriceMillions(vehicle.price)}
        </div>
        <div className="text-xs font-bold text-[#5B6270] mt-1">
          {formatPriceDZD(vehicle.price)} · {priceTypeLabel}
        </div>
      </div>

      {/* Live Argus Positioning */}
      <div className="p-4 rounded-xl bg-[#111317] text-white space-y-2">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#F87171]">
            <Gauge className="w-3.5 h-3.5" />
            <span>Repère Cote Argus</span>
          </span>
          <Link to="/auto/estimation" className="text-[11px] font-bold text-neutral-300 hover:text-white underline">
            Simuler
          </Link>
        </div>
        <div className="text-xs font-bold text-white">{pricePosition}</div>
        <div className="text-[11px] text-neutral-400 tabular-nums">
          Fourchette estimée : {formatPriceMillions(argus.minPrice)} – {formatPriceMillions(argus.maxPrice)}
        </div>
      </div>

      {/* Favorite / Compare / Share */}
      <div className="grid grid-cols-3 gap-2">
        <button
          type="button"
          onClick={() => toggleFavorite(vehicle.id)}
          className={`h-10 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
            favorite
              ? "bg-[#FDF2F3] border-[#C81E2B] text-[#C81E2B]"
              : "bg-white border-[#E2E5EB] text-[#111317] hover:border-[#111317]"
          }`}
        >
          <Heart className={`w-3.5 h-3.5 ${favorite ? "fill-current" : ""}`} />
          <span>Favori</span>
        </button>
        <button
          type="button"
          onClick={() => toggleCompare(vehicle)}
          className={`h-10 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
            compared
              ? "bg-[#111317] border-[#111317] text-white"
              : "bg-white border-[#E2E5EB] text-[#111317] hover:border-[#111317]"
          }`}
        >
          <Scale className="w-3.5 h-3.5" />
          <span>Comparer</span>
        </button>
        <button
          type="button"
          onClick={handleShare}
          className="h-10 rounded-xl border border-[#E2E5EB] bg-white hover:border-[#111317] text-[#111317] text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
        >
          {copiedLink ? <Check className="w-3.5 h-3.5 text-[#C81E2B]" /> : <Share2 className="w-3.5 h-3.5" />}
          <span>{copiedLink ? "Copié" : "Partager"}</span>
        </button>
      </div>

      {/* Location & Views */}
      <div className="flex items-center justify-between text-xs text-[#5B6270] py-3 border-y border-[#E2E5EB] tabular-nums">
        <span className="inline-flex items-center gap-1.5 font-semibold text-[#111317]">
          <MapPin className="w-4 h-4 text-[#C81E2B]" />
          <span>{vehicle.wilayaName} ({vehicle.commune})</span>
        </span>
        <span className="inline-flex items-center gap-1">
          <Eye className="w-3.5 h-3.5" />
          <span>{vehicle.viewCount} vues</span>
        </span>
      </div>

      {/* Seller Info */}
      <div className="space-y-1">
        <div className="text-[11px] font-bold uppercase tracking-wider text-[#5B6270]">Annonceur</div>
        <div className="text-sm font-black text-[#111317]">{vehicle.sellerDisplayName}</div>
        <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5B6270]">
          <ShieldCheck className="w-4 h-4 text-[#C81E2B]" />
          <span>Contact direct · Zéro commission</span>
        </div>
      </div>

      {/* Contact CTAs */}
      <div className="space-y-2.5">
        <button
          type="button"
          onClick={onOpenContact}
          className="w-full h-11 px-4 bg-[#C81E2B] hover:bg-[#A61722] text-white font-extrabold text-sm rounded-xl transition-colors flex items-center justify-center gap-2 cursor-pointer border-none"
        >
          <Phone className="w-4 h-4" />
          <span>Afficher le numéro &amp; Appeler</span>
        </button>
        <button
          type="button"
          onClick={onOpenContact}
          className="w-full h-11 px-4 bg-[#111317] hover:bg-[#1D2129] text-white font-extrabold text-sm rounded-xl transition-colors flex items-center justify-center gap-2 cursor-pointer border-none"
        >
          <MessageSquare className="w-4 h-4" />
          <span>Discuter sur WhatsApp</span>
        </button>
      </div>

      <div className="pt-2 border-t border-[#E2E5EB] text-center">
        <button
          type="button"
          onClick={onOpenReport}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5B6270] hover:text-[#C81E2B] transition-colors cursor-pointer bg-transparent border-none"
        >
          <Flag className="w-3.5 h-3.5" />
          <span>Signaler cette annonce</span>
        </button>
      </div>
    </div>
  );
};
