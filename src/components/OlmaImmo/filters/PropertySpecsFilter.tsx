import React from 'react';
import { useTranslation } from 'react-i18next';
import { Building2, Castle, Home, BedDouble, Store, Trees, Briefcase } from 'lucide-react';
import { PropertyType } from '../../../types/realEstate';
import { OlmaInput } from '../primitives/OlmaInput';

interface PropertySpecsFilterProps {
  propertyType?: PropertyType;
  minRooms?: number;
  minArea?: number;
  onPropertyTypeChange: (type: PropertyType | undefined) => void;
  onMinRoomsChange: (rooms: number | undefined) => void;
  onMinAreaChange: (area: number | undefined) => void;
}

const PROPERTY_TYPES: Array<{
  type: PropertyType;
  key: string;
  fallback: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { type: 'apartment', key: 'immo_type_apartment', fallback: 'Appartement', icon: Building2 },
  { type: 'villa', key: 'immo_type_villa', fallback: 'Villa', icon: Castle },
  { type: 'house', key: 'immo_type_house', fallback: 'Maison', icon: Home },
  { type: 'studio', key: 'immo_type_studio', fallback: 'Studio', icon: BedDouble },
  { type: 'commercial', key: 'immo_type_commercial', fallback: 'Commerce', icon: Store },
  { type: 'land', key: 'immo_type_land', fallback: 'Terrain', icon: Trees },
  { type: 'office', key: 'immo_type_office', fallback: 'Bureau', icon: Briefcase },
];

export const PropertySpecsFilter: React.FC<PropertySpecsFilterProps> = ({
  propertyType,
  minRooms,
  minArea,
  onPropertyTypeChange,
  onMinRoomsChange,
  onMinAreaChange,
}) => {
  const { t } = useTranslation();

  return (
    <div className="space-y-4 w-full">
      <div className="space-y-2.5">
        <span className="text-xs font-bold text-[#0B1A33] block">
          {t('immo_filter_property_type', 'Type de bien')}
        </span>
        <div className="flex flex-wrap gap-2">
          {PROPERTY_TYPES.map((p) => {
            const Icon = p.icon;
            const isSelected = propertyType === p.type;
            return (
              <button
                key={p.type}
                type="button"
                onClick={() => onPropertyTypeChange(isSelected ? undefined : p.type)}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-full text-xs font-bold transition-colors border cursor-pointer ${
                  isSelected
                    ? 'olma-soft-active-pill border-[#1565F6] text-[#1565F6]'
                    : 'bg-[#F7F9FC] text-[#33465E] border-[#DDE6F4] hover:bg-white hover:border-[#B8CBE6]'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${isSelected ? 'text-[#1565F6]' : 'text-[#52637A]'}`} />
                <span>{t(p.key, p.fallback)}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1 items-end">
        <div className="space-y-2">
          <span className="text-xs font-bold text-[#0B1A33] block">
            {t('immo_filter_min_rooms', 'Pièces minimum')}
          </span>
          <div className="flex gap-1.5">
            {[1, 2, 3, 4, 5].map((num) => (
              <button
                key={num}
                type="button"
                onClick={() => onMinRoomsChange(minRooms === num ? undefined : num)}
                className={`flex-1 py-2.5 rounded-2xl text-xs font-bold transition-colors border cursor-pointer tabular-nums ${
                  minRooms === num
                    ? 'olma-soft-active-pill border-[#1565F6] text-[#1565F6]'
                    : 'bg-[#F7F9FC] text-[#33465E] border-[#DDE6F4] hover:bg-white hover:border-[#B8CBE6]'
                }`}
              >
                F{num}
              </button>
            ))}
          </div>
        </div>

        <OlmaInput
          id="filter-min-area"
          label={t('immo_filter_min_area', 'Surface minimale')}
          type="number"
          min="0"
          placeholder={t('immo_filter_area_placeholder', 'Ex: 100')}
          value={minArea || ''}
          onChange={(e) => onMinAreaChange(e.target.value ? Number(e.target.value) : undefined)}
          size="md"
          radius="2xl"
          fullWidth
          rightIcon={<span className="text-[11px] font-bold text-[#52637A]">m²</span>}
        />
      </div>
    </div>
  );
};
