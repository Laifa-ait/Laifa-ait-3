import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { MapPin, Maximize2, BedDouble, Bath } from 'lucide-react';
import { PublicPropertyDTO, PropertyMapResult } from '../../types/realEstate';
import { isFavoritePropertyId, toggleFavoritePropertyId } from '../../utils/realEstateFavorites';
import { PropertyMedia } from './primitives/PropertyMedia';
import { PropertyFavoriteButton } from './primitives/PropertyFavoriteButton';

const LOCAL_FALLBACK_IMAGE = '/images/immo-property-placeholder.svg';

const PROPERTY_TYPE_LABELS: Record<string, string> = {
  apartment: 'Appartement',
  villa: 'Villa',
  house: 'Maison',
  studio: 'Studio',
  land: 'Terrain',
  commercial: 'Local commercial',
  office: 'Bureau',
  building: 'Immeuble',
  room: 'Chambre',
};

const LISTING_TYPE_LABELS: Record<string, string> = {
  sale: 'Vente',
  rent_long: 'Location',
  rent_short: 'Séjour',
};

interface PropertyCardProps {
  property: PublicPropertyDTO | PropertyMapResult;
  onFavoriteToggle?: (id: string, isFav: boolean) => void;
  className?: string;
  isCompact?: boolean;
}

export const PropertyCard: React.FC<PropertyCardProps> = ({
  property,
  onFavoriteToggle,
  className = '',
  isCompact = false,
}) => {
  const { t } = useTranslation();
  const [isFav, setIsFav] = useState(false);
  const [activeImageIdx, setActiveImageIdx] = useState(0);

  useEffect(() => {
    setIsFav(isFavoritePropertyId(property.id));
  }, [property.id]);

  const handleFavoriteClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const updatedFav = toggleFavoritePropertyId(property.id);
    setIsFav(updatedFav);
    if (onFavoriteToggle) {
      onFavoriteToggle(property.id, updatedFav);
    }
  };

  const imagesList =
    'images' in property && Array.isArray(property.images) && property.images.length > 0
      ? property.images
      : 'mainImage' in property && property.mainImage
      ? [property.mainImage]
      : [LOCAL_FALLBACK_IMAGE];

  const commune = 'location' in property ? property.location.commune : property.commune;
  const wilaya = 'location' in property ? property.location.wilaya : property.wilaya;
  const locationString = [commune, wilaya].filter(Boolean).join(', ') || t('immo_algeria', 'Algérie');

  const typeLabel = t(
    `immo_type_${property.propertyType}`,
    PROPERTY_TYPE_LABELS[property.propertyType] || property.propertyType
  );
  const transactionLabel = property.listingType
    ? t(`immo_listing_${property.listingType}`, LISTING_TYPE_LABELS[property.listingType] || '')
    : '';
  const typeTransactionLabel = [typeLabel, transactionLabel].filter(Boolean).join(' · ');

  const bathrooms = 'bathrooms' in property && property.bathrooms ? property.bathrooms : undefined;
  const hasSpecs = Boolean(property.areaSquareMeters || property.rooms || bathrooms);

  const formattedNumber = new Intl.NumberFormat('fr-FR').format(property.price);
  const periodSuffix =
    property.pricePeriod === 'month'
      ? ` ${t('immo_period_month', '/ mois')}`
      : property.pricePeriod === 'night'
      ? ` ${t('immo_period_night', '/ nuit')}`
      : '';

  return (
    <article
      className={`group flex flex-col relative olma-soft-card rounded-[20px] overflow-hidden transition-[transform,box-shadow] duration-200 hover:-translate-y-0.5 ${
        isCompact ? 'max-w-[260px]' : 'w-full'
      } ${className}`}
    >
      <Link
        to={`/immo/property/${property.id}`}
        className="flex flex-col flex-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1565F6] rounded-[20px]"
      >
        <div className="relative overflow-hidden rounded-[17px] bg-[#E8EFF8]">
          <PropertyMedia
            alt={property.title}
            aspectRatio="16/10"
            images={imagesList}
            activeImageIndex={activeImageIdx}
            onSelectImageIndex={setActiveImageIdx}
            topActions={
              <PropertyFavoriteButton
                isFav={isFav}
                onClick={handleFavoriteClick}
                size="sm"
                variant="soft-glass"
              />
            }
          />
        </div>

        <div className="px-3.5 pt-2.5 pb-3 flex flex-col gap-0.5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[15px] font-bold text-[#0B1A33] leading-snug line-clamp-1">
              {locationString}
            </p>
            {typeTransactionLabel && (
              <span className="inline-flex items-center gap-1 text-[11.5px] font-medium text-[#475870] shrink-0">
                <MapPin className="w-3 h-3 text-[#0D2B5B] stroke-[1.9] shrink-0" aria-hidden="true" />
                <span>{typeTransactionLabel}</span>
              </span>
            )}
          </div>

          <h3 className="text-[13px] font-normal text-[#334155] leading-snug line-clamp-1 group-hover:text-[#0B1A33] transition-colors duration-150">
            {property.title}
          </h3>

          {hasSpecs && (
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 pt-0.5 text-[12px] text-[#475870] tabular-nums leading-snug">
              {property.areaSquareMeters ? (
                <span className="inline-flex items-center gap-1">
                  <Maximize2 className="w-3 h-3 text-[#475870] stroke-[1.8] shrink-0" aria-hidden="true" />
                  <span>{property.areaSquareMeters} m²</span>
                </span>
              ) : null}
              {property.areaSquareMeters && property.rooms ? (
                <span className="text-[#94A3B8]" aria-hidden="true">·</span>
              ) : null}
              {property.rooms ? (
                <span className="inline-flex items-center gap-1">
                  <BedDouble className="w-3 h-3 text-[#475870] stroke-[1.8] shrink-0" aria-hidden="true" />
                  <span>
                    {property.rooms}{' '}
                    {property.rooms > 1
                      ? t('immo_unit_rooms_short_other', 'pces')
                      : t('immo_unit_rooms_short_one', 'pce')}
                  </span>
                </span>
              ) : null}
              {bathrooms ? (
                <span className="inline-flex items-center gap-1">
                  <Bath className="w-3 h-3 text-[#475870] stroke-[1.8] shrink-0" aria-hidden="true" />
                  <span>
                    {bathrooms} {t('immo_unit_bath_short', 'sdb')}
                  </span>
                </span>
              ) : null}
            </div>
          )}

          <p className="pt-1 text-[16.5px] font-extrabold text-[#1565F6] tabular-nums tracking-tight leading-tight">
            <span>
              {formattedNumber} {t('immo_currency_dzd', 'DZD')}
            </span>
            {periodSuffix && (
              <span className="text-[12px] font-medium text-[#52637A]">{periodSuffix}</span>
            )}
          </p>
        </div>
      </Link>
    </article>
  );
};

export const PropertyCardSkeleton: React.FC = () => (
  <div className="w-full flex flex-col olma-soft-card rounded-[20px] overflow-hidden animate-pulse">
    <div className="w-full aspect-16/10 rounded-[17px] bg-[#E8EFF8]" />
    <div className="px-3.5 pt-2.5 pb-3 space-y-1.5">
      <div className="flex justify-between gap-3">
        <div className="h-3.5 w-2/3 rounded-md bg-[#E8EFF8]" />
        <div className="h-3 w-1/4 rounded-md bg-[#E8EFF8]" />
      </div>
      <div className="h-3 w-3/4 rounded-md bg-[#EDF2FA]" />
      <div className="h-3 w-1/2 rounded-md bg-[#EDF2FA]" />
      <div className="h-4 w-1/3 rounded-md bg-[#DCE8FB] mt-1" />
    </div>
  </div>
);
