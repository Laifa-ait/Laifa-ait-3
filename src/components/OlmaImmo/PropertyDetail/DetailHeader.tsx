import React from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, Share2, Eye } from 'lucide-react';
import { PublicPropertyDTO, LegalPaperType } from '../../../types/realEstate';
import {
  PropertyBadge,
  PropertyLocation,
  PropertyPrice,
  PropertyFavoriteButton,
  OlmaPill,
} from '../primitives';

interface DetailHeaderProps {
  property: PublicPropertyDTO;
  isFav: boolean;
  onFavoriteClick: () => void;
  onShare: () => void;
}

export const DetailHeader: React.FC<DetailHeaderProps> = ({
  property,
  isFav,
  onFavoriteClick,
  onShare,
}) => {
  const { t } = useTranslation();
  const legalPapersList: LegalPaperType[] =
    Array.isArray(property.legalPapers) && property.legalPapers.length > 0
      ? property.legalPapers
      : property.legalPaperType
      ? [property.legalPaperType]
      : [];

  const propertyTypeLabel = React.useMemo(() => {
    switch (property.propertyType) {
      case 'apartment': return t('immo_cat_apartment', 'Appartement');
      case 'villa': return t('immo_cat_villa', 'Villa');
      case 'studio': return t('immo_cat_studio', 'Studio');
      case 'commercial': return t('immo_cat_commercial', 'Local Commercial');
      case 'house': return t('immo_cat_house', 'Maison');
      case 'land': return t('immo_cat_land', 'Terrain');
      default: return property.propertyType;
    }
  }, [property.propertyType, t]);

  return (
    <div className="space-y-4">
      {/* Top action bar */}
      <div className="flex items-center justify-between gap-4">
        <Link
          to="/immo"
          className="olma-soft-raised inline-flex items-center gap-2 text-xs font-semibold text-[#0B1A33] hover:text-[#1565F6] px-4 py-2.5 rounded-full transition-colors duration-150"
        >
          <ArrowLeft className="w-4 h-4 text-[#1565F6] rtl:rotate-180" />
          <span>{t('immo_action_explore_listings', 'Explorer les annonces')}</span>
        </Link>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onShare}
            className="olma-soft-raised p-2.5 text-[#0B1A33] hover:text-[#1565F6] rounded-full transition-[transform,color] duration-150 cursor-pointer flex items-center justify-center hover:scale-105 active:scale-95"
            title={t('immo_action_share', "Partager l'annonce")}
            aria-label={t('immo_action_share', "Partager l'annonce")}
          >
            <Share2 className="w-4 h-4" />
          </button>

          <PropertyFavoriteButton
            isFav={isFav}
            onClick={onFavoriteClick}
            variant="solid"
            size="md"
          />
        </div>
      </div>

      {/* Main title & Price card */}
      <div className="olma-soft-card rounded-[24px] p-5 sm:p-7 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="space-y-2.5 flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            <PropertyBadge type="listingType" value={property.listingType} size="md" />

            <OlmaPill variant="highlight" size="md">
              {propertyTypeLabel}
            </OlmaPill>

            {legalPapersList.slice(0, 2).map((paperType) => (
              <PropertyBadge key={paperType} type="legalPaper" value={paperType} size="md" />
            ))}

            {legalPapersList.length > 2 && (
              <span className="px-2.5 py-1 bg-[#E7F0FD] text-[#1565F6] rounded-full text-xs font-semibold">
                +{legalPapersList.length - 2} {t('immo_other_titles', 'autres titres')}
              </span>
            )}

            {property.isLegalVerified && (
              <PropertyBadge type="verified" size="md" />
            )}

            <span className="px-3 py-1 bg-[#EDF2FA] text-[#52637A] text-xs rounded-full flex items-center gap-1.5 font-medium tabular-nums">
              <Eye className="w-3.5 h-3.5 text-[#1565F6]" />
              <span>{property.viewsCount || 1} {t('immo_views', 'vues')}</span>
            </span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0B1A33] tracking-tight leading-tight">
            {property.title}
          </h1>

          <PropertyLocation
            commune={property.location.commune}
            wilaya={property.location.wilaya}
            address={property.location.address}
            showAddress
            size="md"
            variant="default"
          />
        </div>

        <div className="olma-soft-navy-cta text-white px-6 py-4 rounded-[20px] shrink-0 text-left lg:text-right rtl:lg:text-left border border-white/15">
          <span className="block text-[10px] text-[#93C5FD] uppercase font-bold tracking-widest mb-1">
            {t('immo_price_requested', 'Prix demandé')}
          </span>
          <PropertyPrice
            price={property.price}
            period={property.pricePeriod}
            listingType={property.listingType}
            variant="light"
            size="xl"
          />
          {property.pricePeriod && (
            <span className="block text-[11px] text-[#CBD5E1] font-medium mt-1">
              {t('immo_immediate_availability', 'Disponibilité immédiate')}
            </span>
          )}
        </div>
      </div>
    </div>
  );
};
