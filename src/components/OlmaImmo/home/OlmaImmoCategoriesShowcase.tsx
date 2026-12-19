import React from 'react';
import { Building2, Home, Trees, Store } from 'lucide-react';
import { PropertyType } from '../../../types/realEstate';
import apartmentImg from '../../../assets/images/immo_cat_apartment_1796551055024.jpg';
import villaImg from '../../../assets/images/immo_cat_villa_1796551057083.jpg';
import landImg from '../../../assets/images/immo_cat_land_1796551057712.jpg';
import commercialImg from '../../../assets/images/immo_cat_commercial_1796551059646.jpg';

interface FeaturedCategory {
  id: PropertyType;
  title: string;
  image: string;
  alt: string;
  icon: React.ComponentType<{ className?: string }>;
}

const FEATURED_CATEGORIES: FeaturedCategory[] = [
  {
    id: 'apartment',
    title: 'Appartements',
    image: apartmentImg,
    alt: 'Appartement méditerranéen lumineux',
    icon: Building2,
  },
  {
    id: 'villa',
    title: 'Maisons & Villas',
    image: villaImg,
    alt: 'Villa méditerranéenne en pierre claire',
    icon: Home,
  },
  {
    id: 'land',
    title: 'Terrains',
    image: landImg,
    alt: 'Terrain méditerranéen face à la mer',
    icon: Trees,
  },
  {
    id: 'commercial',
    title: 'Locaux commerciaux',
    image: commercialImg,
    alt: 'Local commercial contemporain',
    icon: Store,
  },
];

interface OlmaImmoCategoriesShowcaseProps {
  activeCategory: PropertyType | 'all';
  countsByType: Partial<Record<PropertyType, number>>;
  onSelectCategory: (cat: PropertyType) => void;
}

export const OlmaImmoCategoriesShowcase: React.FC<OlmaImmoCategoriesShowcaseProps> = ({
  activeCategory,
  countsByType,
  onSelectCategory,
}) => {
  return (
    <section
      aria-labelledby="olma-immo-categories-heading"
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 sm:pt-10 pb-3"
    >
      <div className="mb-4 sm:mb-5">
        <h2
          id="olma-immo-categories-heading"
          className="font-['Playfair_Display',Georgia,serif] text-[22px] sm:text-[26px] font-semibold text-[#202A30] tracking-[-0.015em] leading-tight"
        >
          Explorer par catégorie
        </h2>
        <p className="mt-1 text-[13.5px] sm:text-[14px] text-[#68747B]">
          Sélectionnez un type de bien pour filtrer les annonces.
        </p>
      </div>

      {/* Petits cadres verticaux compacts : rail fluide sur mobile, 4 colonnes alignées sur tablette/desktop */}
      <div className="flex gap-3 overflow-x-auto snap-x snap-mandatory no-scrollbar pb-1 -mx-4 px-4 sm:mx-0 sm:px-0 sm:overflow-visible sm:grid sm:grid-cols-4 sm:gap-4">
        {FEATURED_CATEGORIES.map((cat) => {
          const Icon = cat.icon;
          const isSelected = activeCategory === cat.id;
          const realCount = countsByType[cat.id];
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => onSelectCategory(cat.id)}
              aria-pressed={isSelected}
              className={`group relative overflow-hidden rounded-2xl text-start w-[124px] h-[160px] shrink-0 snap-start sm:w-auto sm:h-[176px] lg:h-[192px] bg-[#F1EEE8] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#173F4F] focus-visible:ring-offset-2 border transition-[border-color,transform] duration-200 hover:-translate-y-0.5 ${
                isSelected ? 'border-[#173F4F] ring-2 ring-[#173F4F]/25' : 'border-[#E6E2DB]'
              }`}
            >
              <img
                src={cat.image}
                alt={cat.alt}
                loading="lazy"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.04]"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-[#0F2D39]/85 via-[#0F2D39]/25 to-[#0F2D39]/10"
              />

              {/* Symbole discret de catégorie en haut à gauche */}
              <span
                aria-hidden="true"
                className={`absolute top-2.5 start-2.5 w-7 h-7 rounded-lg backdrop-blur-xs flex items-center justify-center transition-colors duration-150 ${
                  isSelected
                    ? 'bg-[#C9795D] text-[#141B1F]'
                    : 'bg-[#0F2D39]/45 text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
              </span>

              {/* Titre compact + compteur réel éventuel en bas */}
              <div className="absolute inset-x-0 bottom-0 p-3 sm:p-3.5">
                <h3 className="text-[13.5px] sm:text-[15px] font-semibold text-white leading-tight">
                  {cat.title}
                </h3>
                {realCount && realCount > 0 ? (
                  <p className="mt-0.5 text-[11.5px] sm:text-[12px] text-[#FAF9F6]/85 tabular-nums">
                    {realCount} {realCount > 1 ? 'annonces' : 'annonce'}
                  </p>
                ) : null}
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
};
