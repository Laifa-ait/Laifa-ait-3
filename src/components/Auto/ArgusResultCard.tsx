import React from "react";
import { Link } from "react-router-dom";
import { ArgusEstimationResult } from "../../domains/auto/auto.argus";
import { formatPriceDZD, formatPriceMillions } from "../../domains/auto/auto.utils";
import { Gauge, Clock, FileCheck2, Paintbrush, PlusCircle, Search } from "lucide-react";

export interface ArgusResultCardProps {
  brand: string;
  model: string;
  year: number;
  result: ArgusEstimationResult;
}

export const ArgusResultCard: React.FC<ArgusResultCardProps> = ({
  brand,
  model,
  year,
  result,
}) => {
  return (
    <div className="bg-white rounded-2xl border border-[#E2E5EB] overflow-hidden">
      {/* Dark Obsidian Valuation Header */}
      <div className="bg-[#111317] text-white p-6 sm:p-7 space-y-5">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-[0.14em] text-[#F87171]">
            <Gauge className="w-4 h-4" />
            <span>Estimation Cote Argus Algérie</span>
          </span>
          <span className="text-xs font-bold text-neutral-400 tabular-nums">
            {brand} {model} · {year}
          </span>
        </div>

        <div className="space-y-1 tabular-nums">
          <div className="text-xs font-semibold text-neutral-400">
            Valeur médiane estimée sur le marché
          </div>
          <div className="text-3xl sm:text-4xl font-black tracking-tight text-white">
            {formatPriceMillions(result.estimatedPrice)}
          </div>
          <div className="text-sm font-semibold text-neutral-300">
            {formatPriceDZD(result.estimatedPrice)}
          </div>
        </div>

        {/* Min / Median / Max Range Gauge */}
        <div className="space-y-2 pt-2">
          <div className="h-2 w-full rounded-full bg-[#1D2129] overflow-hidden relative">
            <div className="absolute inset-y-0 left-[12%] right-[12%] bg-gradient-to-r from-neutral-500 via-[#C81E2B] to-neutral-300 rounded-full" />
          </div>
          <div className="flex items-center justify-between text-xs tabular-nums">
            <div>
              <span className="block text-[10px] uppercase tracking-wider text-neutral-400">Fourchette basse</span>
              <span className="font-extrabold text-neutral-200">{formatPriceMillions(result.minPrice)}</span>
            </div>
            <div className="text-right">
              <span className="block text-[10px] uppercase tracking-wider text-neutral-400">Fourchette haute</span>
              <span className="font-extrabold text-neutral-200">{formatPriceMillions(result.maxPrice)}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Market Factors Breakdown */}
      <div className="p-6 space-y-5">
        <div className="space-y-3 divide-y divide-[#E2E5EB]">
          <div className="flex items-start gap-3 pb-3">
            <Clock className="w-4.5 h-4.5 text-[#C81E2B] shrink-0 mt-0.5" />
            <div>
              <div className="text-xs font-extrabold text-[#111317]">
                Liquidité : {result.liquidityLabel}
              </div>
              <div className="text-xs text-[#5B6270] tabular-nums mt-0.5">
                Délai moyen de vente constaté : ~{result.averageSellingDays} jours
              </div>
            </div>
          </div>

          <div className="flex items-start gap-3 pt-3 pb-3">
            <FileCheck2 className="w-4.5 h-4.5 text-[#111317] shrink-0 mt-0.5" />
            <div>
              <div className="text-xs font-extrabold text-[#111317]">Impact administratif</div>
              <div className="text-xs text-[#5B6270] mt-0.5">{result.paperImpactLabel}</div>
            </div>
          </div>

          <div className="flex items-start gap-3 pt-3">
            <Paintbrush className="w-4.5 h-4.5 text-[#111317] shrink-0 mt-0.5" />
            <div>
              <div className="text-xs font-extrabold text-[#111317]">Impact carrosserie</div>
              <div className="text-xs text-[#5B6270] mt-0.5">{result.bodyImpactLabel}</div>
            </div>
          </div>
        </div>

        {/* Authentic Automotive Actions (Zero dev jargon) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2">
          <Link
            to="/auto/deposer"
            className="h-11 px-4 rounded-xl bg-[#C81E2B] hover:bg-[#A61722] text-white text-xs font-extrabold flex items-center justify-center gap-2 transition-colors"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Publier à ce prix</span>
          </Link>
          <Link
            to={`/auto?brand=${encodeURIComponent(brand)}`}
            className="h-11 px-4 rounded-xl bg-[#111317] hover:bg-[#1D2129] text-white text-xs font-extrabold flex items-center justify-center gap-2 transition-colors"
          >
            <Search className="w-4 h-4" />
            <span>Voir les {brand}</span>
          </Link>
        </div>
      </div>
    </div>
  );
};
