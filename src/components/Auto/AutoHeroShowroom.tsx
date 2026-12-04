import React from "react";
import { Link } from "react-router-dom";
import { Gauge, Wrench, ShieldCheck, ArrowRight } from "lucide-react";
import { AUTO_STUDIO_IMAGES } from "../../domains/auto/autoAssets";
import { OlmaAutoSearchBar, OlmaAutoSearchBarProps } from "./OlmaAutoSearchBar";

export interface AutoHeroShowroomProps {
  searchProps?: Omit<OlmaAutoSearchBarProps, "variant">;
  totalCount?: number;
}

const DEFAULT_SEARCH_PROPS: Omit<OlmaAutoSearchBarProps, "variant"> = {
  query: "",
  onQueryChange: () => {},
  onWilayaChange: () => {},
  activeFilterCount: 0,
  onOpenFilters: () => {},
  vehicles: [],
};

export const AutoHeroShowroom: React.FC<AutoHeroShowroomProps> = ({
  searchProps = DEFAULT_SEARCH_PROPS,
  totalCount = 0,
}) => {
  return (
    <section className="relative bg-[#111317] text-white overflow-hidden border-b border-white/10">
      {/* Subtle architectural background backdrop */}
      <div className="absolute inset-0 pointer-events-none">
        <img
          src={AUTO_STUDIO_IMAGES.heroShowroom}
          alt="Showroom automobile Olma Auto"
          className="w-full h-full object-cover object-center opacity-35 lg:opacity-45"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#111317] via-[#111317]/88 to-[#111317]/40" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#111317] via-transparent to-[#111317]/40" />
      </div>

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Editorial Copy + Real-Time Search */}
          <div className="lg:col-span-8 space-y-6">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-neutral-300">
              <span className="w-5 h-[2px] bg-[#C81E2B]" />
              <span>Showroom Automobile Algérie · 69 Wilayas</span>
            </div>

            <div className="space-y-3">
              <h1 className="text-3xl sm:text-4xl lg:text-[44px] font-black tracking-tight leading-[1.08] text-white">
                Trouvez votre véhicule vérifié au juste prix du marché.
              </h1>
              <p className="text-sm sm:text-base text-neutral-300 max-w-2xl leading-relaxed">
                Voitures contrôlées, historique administratif Safia transparent et estimation Cote Argus
                instantanée pour acheter ou vendre en toute sérénité.
              </p>
            </div>

            {/* Integrated Real-Time Search Bar */}
            <div className="max-w-3xl">
              <OlmaAutoSearchBar {...searchProps} variant="dark" />
            </div>

            {/* Concise Action Links */}
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2.5 pt-1 text-xs sm:text-[13px] font-bold">
              <Link
                to="/auto/estimation"
                className="inline-flex items-center gap-2 text-white hover:text-[#F87171] transition-colors"
              >
                <Gauge className="w-4 h-4 text-[#C81E2B]" />
                <span>Estimer la Cote Argus</span>
                <ArrowRight className="w-3.5 h-3.5 text-neutral-400" />
              </Link>

              <Link
                to="/auto/pieces"
                className="inline-flex items-center gap-2 text-neutral-300 hover:text-white transition-colors"
              >
                <Wrench className="w-4 h-4 text-neutral-400" />
                <span>Pièces Détachées &amp; Casse</span>
                <ArrowRight className="w-3.5 h-3.5 text-neutral-500" />
              </Link>

              <span className="inline-flex items-center gap-1.5 text-neutral-400 font-semibold tabular-nums">
                <ShieldCheck className="w-4 h-4 text-[#C81E2B]" />
                <span>{totalCount} véhicules en ligne</span>
              </span>
            </div>
          </div>

          {/* Right Editorial Proof Card on Desktop */}
          <div className="hidden lg:block lg:col-span-4">
            <div className="rounded-2xl overflow-hidden border border-white/15 bg-[#1D2129]/80 backdrop-blur-md shadow-2xl">
              <div className="aspect-16/10 relative overflow-hidden">
                <img
                  src={AUTO_STUDIO_IMAGES.heroShowroom}
                  alt="Sélection Olma Auto"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#111317] via-transparent to-transparent" />
                <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between">
                  <div>
                    <span className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-neutral-300 block">
                      Sélection Certifiée
                    </span>
                    <span className="text-sm font-black text-white">
                      Contrôle Papiers &amp; Carrosserie
                    </span>
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-3 divide-x divide-white/10 text-center py-3.5 px-2">
                <div>
                  <div className="text-sm font-black text-white tabular-nums">69</div>
                  <div className="text-[10px] font-semibold text-neutral-400 uppercase tracking-wider">Wilayas</div>
                </div>
                <div>
                  <div className="text-sm font-black text-white">Safia</div>
                  <div className="text-[10px] font-semibold text-neutral-400 uppercase tracking-wider">Papiers</div>
                </div>
                <div>
                  <div className="text-sm font-black text-[#F87171]">Argus</div>
                  <div className="text-[10px] font-semibold text-neutral-400 uppercase tracking-wider">Gratuit</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
