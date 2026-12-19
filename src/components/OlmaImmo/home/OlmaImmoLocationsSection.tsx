import React, { useMemo } from 'react';
import { ArrowRight, MapPin } from 'lucide-react';
import { PublicPropertyDTO } from '../../../types/realEstate';

interface OlmaImmoLocationsSectionProps {
  properties: PublicPropertyDTO[];
  activeWilaya?: string;
  showRealCounts: boolean;
  onSelectWilaya: (wilaya: string) => void;
}

const FEATURED_WILAYAS = [
  { name: 'Alger', region: 'Capitale & littoral algérois' },
  { name: 'Oran', region: 'Façade ouest méditerranéenne' },
  { name: 'Constantine', region: 'Pôle urbain de l’Est' },
  { name: 'Béjaïa', region: 'Côte kabyle et vallée de la Soummam' },
  { name: 'Annaba', region: 'Littoral est et résidences côtières' },
  { name: 'Tizi Ouzou', region: 'Centres urbains et littoral' },
];

export const OlmaImmoLocationsSection: React.FC<OlmaImmoLocationsSectionProps> = ({
  properties,
  activeWilaya,
  showRealCounts,
  onSelectWilaya,
}) => {
  const wilayaCounts = useMemo(() => {
    const map: Record<string, number> = {};
    properties.forEach((p) => {
      const w = p.location?.wilaya || p.wilaya;
      if (w) {
        map[w] = (map[w] || 0) + 1;
      }
    });
    return map;
  }, [properties]);

  const items = useMemo(() => {
    const base = [...FEATURED_WILAYAS];
    Object.keys(wilayaCounts).forEach((w) => {
      if (!base.some((item) => item.name.toLowerCase() === w.toLowerCase())) {
        base.push({ name: w, region: 'Annonces actives disponibles' });
      }
    });
    return base.slice(0, 8);
  }, [wilayaCounts]);

  return (
    <section
      aria-labelledby="olma-immo-locations-heading"
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16"
    >
      <div className="max-w-2xl mb-8">
        <h2
          id="olma-immo-locations-heading"
          className="font-['Playfair_Display',Georgia,serif] text-[26px] sm:text-[32px] font-semibold text-[#202A30] tracking-[-0.015em] leading-tight"
        >
          Explorer par wilaya
        </h2>
        <p className="mt-2 text-[15px] text-[#68747B]">
          Filtrez immédiatement les annonces par localisation en Algérie.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {items.map((loc) => {
          const isSelected = activeWilaya?.toLowerCase() === loc.name.toLowerCase();
          const count = showRealCounts ? wilayaCounts[loc.name] || 0 : 0;

          return (
            <button
              key={loc.name}
              type="button"
              onClick={() => onSelectWilaya(loc.name)}
              aria-pressed={isSelected}
              className={`group text-start p-5 rounded-2xl border flex items-center justify-between gap-4 transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#173F4F] ${
                isSelected
                  ? 'bg-[#173F4F] border-[#173F4F] text-white'
                  : 'bg-white border-[#E6E2DB] hover:border-[#557786] hover:bg-[#FAF9F6] text-[#202A30]'
              }`}
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <MapPin
                    className={`w-4 h-4 shrink-0 ${
                      isSelected ? 'text-[#C9795D]' : 'text-[#557786]'
                    }`}
                    aria-hidden="true"
                  />
                  <span className="text-[16px] font-semibold truncate">{loc.name}</span>
                </div>
                <p
                  className={`mt-1 text-[13px] truncate ${
                    isSelected ? 'text-[#FAF9F6]/80' : 'text-[#68747B]'
                  }`}
                >
                  {count > 0
                    ? `${count} ${count > 1 ? 'biens disponibles' : 'bien disponible'}`
                    : loc.region}
                </p>
              </div>

              <ArrowRight
                className={`w-4 h-4 shrink-0 transition-transform duration-150 group-hover:translate-x-0.5 ${
                  isSelected ? 'text-white' : 'text-[#557786]'
                }`}
                aria-hidden="true"
              />
            </button>
          );
        })}
      </div>
    </section>
  );
};
