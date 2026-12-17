import React from 'react';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import { BedDouble, Bath, Maximize2, Building2, Eye } from 'lucide-react';

export type PropertyMetaLayout = 'bar' | 'grid' | 'inline';
export type PropertyMetaSize = 'sm' | 'md' | 'lg';

export interface PropertyMetaProps {
  rooms?: number;
  bathrooms?: number;
  areaSquareMeters?: number;
  propertyType?: string;
  viewsCount?: number;
  layout?: PropertyMetaLayout;
  size?: PropertyMetaSize;
  className?: string;
  id?: string;
}

const formatPropertyType = (type?: string, t?: TFunction): string => {
  if (!type) return '';
  switch (type.toLowerCase()) {
    case 'apartment': return t ? t('immo_type_apartment', { defaultValue: 'Appartement' }) : 'Appartement';
    case 'villa': return t ? t('immo_type_villa', { defaultValue: 'Villa' }) : 'Villa';
    case 'house': return t ? t('immo_type_house', { defaultValue: 'Maison' }) : 'Maison';
    case 'studio': return t ? t('immo_type_studio', { defaultValue: 'Studio' }) : 'Studio';
    case 'commercial': return t ? t('immo_type_commercial', { defaultValue: 'Local commercial' }) : 'Local commercial';
    case 'land': return t ? t('immo_type_land', { defaultValue: 'Terrain' }) : 'Terrain';
    case 'office': return t ? t('immo_type_office', { defaultValue: 'Bureau' }) : 'Bureau';
    case 'building': return t ? t('immo_type_building', { defaultValue: 'Immeuble' }) : 'Immeuble';
    case 'duplex': return t ? t('property_type_duplex', { defaultValue: 'Duplex' }) : 'Duplex';
    default: return type;
  }
};

export const PropertyMeta: React.FC<PropertyMetaProps> = ({
  rooms,
  bathrooms,
  areaSquareMeters,
  propertyType,
  viewsCount,
  layout = 'bar',
  size = 'sm',
  className = '',
  id,
}) => {
  const { t } = useTranslation();
  const formattedType = React.useMemo(() => formatPropertyType(propertyType, t), [propertyType, t]);
  const bathUnit = t('immo_unit_bath_short', 'sdb');
  const roomUnit = t('immo_unit_room_short', 'ch.');

  if (layout === 'grid') {
    return (
      <div
        id={id}
        className={`olma-soft-card rounded-[20px] p-5 grid grid-cols-2 sm:grid-cols-4 gap-3 text-center ${className}`}
      >
        {typeof rooms === 'number' && rooms > 0 && (
          <div className="space-y-1 p-2">
            <BedDouble className="w-5 h-5 text-[#1565F6] mx-auto" aria-hidden="true" />
            <span className="block text-xs text-[#52637A] font-medium">
              {t('immo_meta_rooms', 'Pièces')}
            </span>
            <span className="font-bold text-[#0B1A33] text-base sm:text-lg tabular-nums">F{rooms}</span>
          </div>
        )}

        {typeof areaSquareMeters === 'number' && areaSquareMeters > 0 && (
          <div className="space-y-1 p-2 sm:border-s border-[#E3EAF5]">
            <Maximize2 className="w-5 h-5 text-[#1565F6] mx-auto" aria-hidden="true" />
            <span className="block text-xs text-[#52637A] font-medium">
              {t('immo_meta_area', 'Superficie')}
            </span>
            <span className="font-bold text-[#0B1A33] text-base sm:text-lg tabular-nums">{areaSquareMeters} m²</span>
          </div>
        )}

        {typeof bathrooms === 'number' && bathrooms > 0 && (
          <div className="space-y-1 p-2 border-t sm:border-t-0 sm:border-s border-[#E3EAF5]">
            <Bath className="w-5 h-5 text-[#1565F6] mx-auto" aria-hidden="true" />
            <span className="block text-xs text-[#52637A] font-medium">
              {t('immo_meta_bathrooms', 'Salles de bain')}
            </span>
            <span className="font-bold text-[#0B1A33] text-base sm:text-lg tabular-nums">{bathrooms}</span>
          </div>
        )}

        {formattedType && (
          <div className="space-y-1 p-2 border-t sm:border-t-0 sm:border-s border-[#E3EAF5]">
            <Building2 className="w-5 h-5 text-[#1565F6] mx-auto" aria-hidden="true" />
            <span className="block text-xs text-[#52637A] font-medium">
              {t('immo_meta_category', 'Catégorie')}
            </span>
            <span className="font-bold text-[#0B1A33] text-sm sm:text-base capitalize line-clamp-1">
              {formattedType}
            </span>
          </div>
        )}
      </div>
    );
  }

  if (layout === 'inline') {
    const items: Array<{ key: string; icon: React.ReactNode; text: string }> = [];
    if (typeof rooms === 'number' && rooms > 0) {
      items.push({ key: 'rooms', icon: <BedDouble className="w-3.5 h-3.5" />, text: `F${rooms}` });
    }
    if (typeof areaSquareMeters === 'number' && areaSquareMeters > 0) {
      items.push({ key: 'area', icon: <Maximize2 className="w-3.5 h-3.5" />, text: `${areaSquareMeters} m²` });
    }
    if (typeof bathrooms === 'number' && bathrooms > 0) {
      items.push({ key: 'baths', icon: <Bath className="w-3.5 h-3.5" />, text: `${bathrooms} ${bathUnit}` });
    }
    if (typeof viewsCount === 'number') {
      items.push({ key: 'views', icon: <Eye className="w-3.5 h-3.5" />, text: `${viewsCount} ${t('immo_meta_views', 'vues')}` });
    }

    return (
      <div id={id} className={`flex items-center gap-2 flex-wrap text-xs text-stone-600 font-medium tabular-nums ${className}`}>
        {items.map((it, idx) => (
          <React.Fragment key={it.key}>
            <span className="inline-flex items-center gap-1">
              <span className="text-stone-400">{it.icon}</span>
              <span>{it.text}</span>
            </span>
            {idx < items.length - 1 && <span className="text-stone-300">•</span>}
          </React.Fragment>
        ))}
      </div>
    );
  }

  const iconSize = size === 'md' ? 'w-4 h-4' : 'w-3.5 h-3.5';
  const textSize = size === 'md' ? 'text-sm' : 'text-xs';

  return (
    <div
      id={id}
      className={`flex items-center justify-between ${textSize} text-[#475870] font-medium py-2 px-3 rounded-xl bg-[#F7F9FC] border border-[#E3EAF5] tabular-nums ${className}`}
    >
      <span className="flex items-center gap-1.5">
        <BedDouble className={`${iconSize} text-[#1565F6] shrink-0`} aria-hidden="true" />
        <span>{rooms || 1} {roomUnit}</span>
      </span>

      <span className="w-px h-3.5 bg-[#DDE6F4]" aria-hidden="true" />

      <span className="flex items-center gap-1.5">
        <Bath className={`${iconSize} text-[#1565F6] shrink-0`} aria-hidden="true" />
        <span>{bathrooms || 1} {bathUnit}</span>
      </span>

      <span className="w-px h-3.5 bg-[#DDE6F4]" aria-hidden="true" />

      <span className="flex items-center gap-1.5 font-semibold text-[#0B1A33]">
        <Maximize2 className={`${iconSize} text-[#1565F6] shrink-0`} aria-hidden="true" />
        <span>{areaSquareMeters || 80} m²</span>
      </span>
    </div>
  );
};
