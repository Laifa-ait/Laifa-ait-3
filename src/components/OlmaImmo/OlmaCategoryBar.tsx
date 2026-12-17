import React from 'react';
import {
  Home,
  Palmtree,
  Building2,
  Store,
  Trees,
  ShoppingBag,
  Building,
  Briefcase,
  LucideIcon,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { PropertyType } from '../../types/realEstate';

interface CategoryItem {
  id: PropertyType | 'all';
  translationKey: string;
  defaultLabel: string;
  icon: LucideIcon;
  iconTintClass?: string;
}

const CATEGORY_ITEMS: CategoryItem[] = [
  { id: 'all', translationKey: 'immo_cat_all', defaultLabel: 'Tout', icon: Home },
  { id: 'apartment', translationKey: 'immo_cat_apartment', defaultLabel: 'Apparts', icon: Building2 },
  {
    id: 'villa',
    translationKey: 'immo_cat_villa',
    defaultLabel: 'Villas',
    icon: Palmtree,
    iconTintClass: 'text-[#10B981]',
  },
  { id: 'house', translationKey: 'immo_cat_house', defaultLabel: 'Maisons', icon: Home },
  { id: 'studio', translationKey: 'immo_cat_studio', defaultLabel: 'Studios', icon: Store },
  { id: 'land', translationKey: 'immo_cat_land', defaultLabel: 'Terrains', icon: Trees },
  { id: 'commercial', translationKey: 'immo_cat_commercial', defaultLabel: 'Commerces', icon: ShoppingBag },
  { id: 'office', translationKey: 'immo_cat_office', defaultLabel: 'Bureaux', icon: Briefcase },
  { id: 'building', translationKey: 'immo_cat_building', defaultLabel: 'Immeubles', icon: Building },
];

interface OlmaCategoryBarProps {
  activeCategory: PropertyType | 'all';
  onCategorySelect: (cat: PropertyType | 'all') => void;
}

export const OlmaCategoryBar: React.FC<OlmaCategoryBarProps> = ({
  activeCategory,
  onCategorySelect,
}) => {
  const { t } = useTranslation();

  return (
    <div className="w-full bg-[#F7F9FC] pt-1.5 pb-2.5 sm:pt-2 sm:pb-3">
      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8">
        <div
          role="tablist"
          aria-label={t('immo_filter_property_type', 'Type de bien')}
          className="flex items-center gap-2.5 sm:gap-3 overflow-x-auto no-scrollbar touch-pan-x overscroll-x-contain py-2 -my-2 px-0.5"
        >
          {CATEGORY_ITEMS.map((cat) => {
            const isSelected = activeCategory === cat.id;
            const Icon = cat.icon;
            const iconColorClass = isSelected
              ? 'text-[#1565F6] stroke-[2.2]'
              : `${cat.iconTintClass || 'text-[#0B1A33]'} stroke-[1.8] group-hover:scale-105`;

            return (
              <button
                key={cat.id}
                role="tab"
                aria-selected={isSelected}
                type="button"
                onClick={() => onCategorySelect(cat.id)}
                className={`group relative flex flex-col items-center justify-center gap-1.5 min-w-[66px] sm:min-w-[78px] max-w-[104px] h-[72px] sm:h-[78px] px-2 rounded-[18px] shrink-0 cursor-pointer select-none whitespace-nowrap transition-[transform,box-shadow,background-color,color] duration-150 active:scale-[0.96] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1565F6] ${
                  isSelected
                    ? 'olma-soft-active-tile text-[#1565F6]'
                    : 'olma-soft-raised text-[#0B1A33] hover:-translate-y-0.5'
                }`}
              >
                <Icon
                  className={`w-[23px] h-[23px] shrink-0 transition-transform duration-150 ${iconColorClass}`}
                  aria-hidden="true"
                />
                <span
                  className={`text-[11.5px] sm:text-[12px] leading-none max-w-full truncate ${
                    isSelected ? 'font-bold text-[#1565F6]' : 'font-semibold text-[#0B1A33]'
                  }`}
                >
                  {t(cat.translationKey, cat.defaultLabel)}
                </span>
                {isSelected && (
                  <span
                    aria-hidden="true"
                    className="absolute bottom-[3px] left-1/2 -translate-x-1/2 w-10 h-[3px] rounded-full bg-[#1565F6]"
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
