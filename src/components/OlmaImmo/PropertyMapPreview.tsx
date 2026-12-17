import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { MapPin, Maximize, Bed, Bath, Heart, X, ArrowUpRight } from 'lucide-react';
import { PublicPropertyDTO, PropertyMapResult } from '../../types/realEstate';
import { isFavoritePropertyId, toggleFavoritePropertyId } from '../../utils/realEstateFavorites';
import { findDairaForCommuneIfLoaded } from '../../data/algerianCommunesLazy';

interface PropertyMapPreviewProps {
  property: PublicPropertyDTO | PropertyMapResult;
  onClose?: () => void;
  className?: string;
}

export const PropertyMapPreview: React.FC<PropertyMapPreviewProps> = ({
  property,
  onClose,
  className = '',
}) => {
  const [isFavorite, setIsFavorite] = useState(false);

  useEffect(() => {
    setIsFavorite(isFavoritePropertyId(property.id));
  }, [property.id]);

  const handleToggleFavorite = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsFavorite(toggleFavoritePropertyId(property.id));
  };

  const imageUrl =
    'images' in property && property.images && property.images.length > 0
      ? property.images[0]
      : 'mainImage' in property && property.mainImage
      ? property.mainImage
      : '/images/immo-property-placeholder.svg';

  const formatPrice = (price: number, period?: string) => {
    const formatted = new Intl.NumberFormat('fr-DZ').format(price);
    if (period === 'night') return `${formatted} DZD / nuit`;
    if (period === 'month') return `${formatted} DZD / mois`;
    return `${formatted} DZD`;
  };

  const getListingBadge = (type: string) => {
    switch (type) {
      case 'sale':
        return { label: 'Vente', bg: 'bg-[#0D2B5B]/90 text-white' };
      case 'rent_long':
        return { label: 'Location', bg: 'bg-[#1565F6]/90 text-white' };
      case 'rent_short':
        return { label: 'Séjour', bg: 'bg-[#0F7A4D]/90 text-white' };
      default:
        return { label: 'Immo', bg: 'bg-[#0B1A33]/90 text-white' };
    }
  };

  const badge = getListingBadge(property.listingType);
  const commune = 'location' in property ? property.location.commune : property.commune;
  const rawDaira = 'location' in property ? property.location.daira : ('daira' in property ? (property as { daira?: string }).daira : undefined);
  const wilaya = 'location' in property ? property.location.wilaya : property.wilaya;
  const effectiveDaira = rawDaira || (wilaya && commune ? findDairaForCommuneIfLoaded(wilaya, commune) : undefined);
  const bathrooms = 'bathrooms' in property ? property.bathrooms : 1;

  return (
    <div
      onPointerDown={(e) => e.stopPropagation()}
      className={`bg-white/98 rounded-[22px] shadow-[0_14px_34px_-10px_rgba(13,43,91,0.22)] border border-white/90 overflow-hidden flex flex-col sm:flex-row w-full backdrop-blur-md transition-[transform,opacity] duration-200 animate-in fade-in slide-in-from-bottom-2 ${className}`}
    >
      {/* Thumbnail Container */}
      <div className="relative w-full sm:w-32 sm:min-w-[128px] h-28 sm:h-auto shrink-0 bg-[#E8EFF8] overflow-hidden">
        <img
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          src={imageUrl}
          alt={property.title}
          className="w-full h-full object-cover object-center"
          onError={(e) => {
            const img = e.currentTarget;
            if (!img.dataset.fallbackApplied) {
              img.dataset.fallbackApplied = '1';
              img.src = '/images/immo-property-placeholder.svg';
            }
          }}
        />
        {/* Listing Type Badge */}
        <span
          className={`absolute top-2 left-2 px-2 py-0.5 rounded-full text-[10px] font-bold shadow-sm backdrop-blur-xs ${badge.bg}`}
        >
          {badge.label}
        </span>

        {/* Favorite Button */}
        <button
          onClick={handleToggleFavorite}
          aria-label="Ajouter aux favoris"
          className="absolute top-2 right-2 p-1.5 rounded-full bg-white/95 text-[#0B1A33] shadow-md hover:scale-110 transition-transform active:scale-95 cursor-pointer flex items-center justify-center"
        >
          <Heart
            className={`w-3.5 h-3.5 transition-colors ${
              isFavorite ? 'fill-rose-500 text-rose-500' : 'text-[#52637A]'
            }`}
          />
        </button>
      </div>

      {/* Info Body */}
      <div className="p-3 flex-1 flex flex-col justify-between gap-1">
        <div>
          <div className="flex justify-between items-start gap-2">
            <h4 className="font-bold text-[#0B1A33] text-[13.5px] line-clamp-1">
              {property.title}
            </h4>
            {onClose && (
              <button
                onClick={(e) => {
                  e.preventDefault();
                  onClose();
                }}
                aria-label="Fermer"
                className="text-[#52637A] hover:text-[#0B1A33] p-1 rounded-full hover:bg-[#EDF2FA] transition-colors shrink-0 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <p className="text-[#1565F6] font-extrabold text-[14px] mt-0.5 tabular-nums">
            {formatPrice(property.price, property.pricePeriod)}
          </p>

          <p className="text-[#52637A] text-[11px] mt-0.5 flex items-center gap-1 line-clamp-1">
            <MapPin className="w-3 h-3 text-[#0D2B5B] shrink-0" />
            <span title={`${commune}${effectiveDaira ? ` • Daïra de ${effectiveDaira}` : ''} • Wilaya de ${wilaya}`}>
              {commune}
              {effectiveDaira && effectiveDaira.toLowerCase() !== commune.toLowerCase()
                ? ` (D. ${effectiveDaira})`
                : ''}
              {', '}
              {wilaya}
            </span>
          </p>
        </div>

        {/* Features & Action */}
        <div className="flex items-center justify-between mt-1.5 pt-1.5 border-t border-[#E8EFF8] gap-2">
          <div className="flex items-center gap-2.5 text-[#475870] text-[11px] font-medium tabular-nums">
            {property.rooms > 0 && (
              <span className="flex items-center gap-1" title="Chambres">
                <Bed className="w-3.5 h-3.5 text-[#52637A]" /> {property.rooms}
              </span>
            )}
            {bathrooms > 0 && (
              <span className="flex items-center gap-1" title="Salles de bain">
                <Bath className="w-3.5 h-3.5 text-[#52637A]" /> {bathrooms}
              </span>
            )}
            {property.areaSquareMeters > 0 && (
              <span className="flex items-center gap-1" title="Surface">
                <Maximize className="w-3.5 h-3.5 text-[#52637A]" /> {property.areaSquareMeters} m²
              </span>
            )}
          </div>

          <Link
            to={`/immo/property/${property.id}`}
            className="px-3 py-1.5 bg-[#0D2B5B] hover:bg-[#081E42] text-white rounded-full text-[11.5px] font-semibold transition-colors shadow-sm flex items-center gap-1 cursor-pointer shrink-0"
          >
            <span>Voir</span>
            <ArrowUpRight className="w-3 h-3" />
          </Link>
        </div>
      </div>
    </div>
  );
};
