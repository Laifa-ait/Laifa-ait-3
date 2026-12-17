import React from 'react';
import { useTranslation } from 'react-i18next';
import { Eye, Phone, ShieldCheck, CheckCircle2 } from 'lucide-react';
import { PropertyType, ListingType, GeoPointLocation, LegalPaperType } from '../../../types/realEstate';
import {
  PropertyMedia,
  PropertyBadge,
  PropertyPrice,
  PropertyLocation,
  PropertyMeta,
  OlmaPill,
} from '../primitives';

const PROPERTY_TYPE_LABELS: Record<PropertyType, string> = {
  apartment: 'Appartement',
  villa: 'Villa',
  house: 'Maison',
  studio: 'Studio',
  commercial: 'Local Commercial',
  land: 'Terrain',
  office: 'Bureau',
  room: 'Chambre',
  building: 'Immeuble',
};

interface EditorStepPreviewProps {
  title: string;
  description: string;
  listingType: ListingType;
  propertyType: PropertyType;
  legalPaperType?: LegalPaperType;
  legalPapers?: LegalPaperType[];
  location: GeoPointLocation;
  price: number;
  pricePeriod: 'night' | 'month' | 'total';
  rooms: number;
  areaSquareMeters: number;
  bathrooms: number;
  images: string[];
  features: string[];
  contactPhone: string;
}

export const EditorStepPreview: React.FC<EditorStepPreviewProps> = ({
  title,
  description,
  listingType,
  propertyType,
  legalPaperType,
  legalPapers,
  location,
  price,
  pricePeriod,
  rooms,
  areaSquareMeters,
  bathrooms,
  images,
  features,
  contactPhone,
}) => {
  const { t } = useTranslation();
  const isLand = propertyType === 'land';
  const displayedPapers: LegalPaperType[] =
    legalPapers && legalPapers.length > 0
      ? legalPapers
      : legalPaperType
      ? [legalPaperType]
      : [];

  return (
    <div className="olma-soft-card rounded-[24px] p-5 sm:p-7 space-y-6">
      <div>
        <h3 className="text-lg sm:text-xl font-bold text-[#0B1A33] tracking-tight flex items-center gap-2">
          <Eye className="w-5 h-5 text-[#1565F6]" aria-hidden="true" />
          <span>{t('immo_ed_preview_title', 'Aperçu avant publication')}</span>
        </h3>
        <p className="text-xs text-[#52637A] mt-0.5">
          {t('immo_ed_preview_desc', "Vérifiez l'ensemble des informations de votre annonce avant mise en ligne.")}
        </p>
      </div>

      {/* Publication Status Banner */}
      <div className="p-4 bg-[#E7F0FD]/80 border border-[#C7DCF9] rounded-[18px] flex items-start gap-3">
        <ShieldCheck className="w-5 h-5 text-[#1565F6] shrink-0 mt-0.5" aria-hidden="true" />
        <div className="text-xs text-[#0B1A33] space-y-0.5">
          <p className="font-bold">{t('immo_ed_preview_banner_title', 'Publication immédiate avec statut actif')}</p>
          <p className="text-[#475870] leading-relaxed">
            Votre annonce sera mise en ligne instantanément. Notre équipe modèrera vos pièces justificatives pour vous attribuer le badge de confiance <strong>Dossier Vérifié</strong>.
          </p>
        </div>
      </div>

      <div className="bg-[#F7F9FC] rounded-[22px] border border-[#DDE6F4] overflow-hidden">
        {/* Photo Header */}
        <PropertyMedia
          src={images[0]}
          alt={title || 'Aperçu annonce'}
          aspectRatio="21/9"
          topBadges={
            <>
              <PropertyBadge type="listingType" value={listingType} size="sm" />
              <OlmaPill variant="highlight" size="sm">
                {t(`immo_type_${propertyType}`, PROPERTY_TYPE_LABELS[propertyType] || propertyType)}
              </OlmaPill>
              {displayedPapers.slice(0, 2).map((paper) => (
                <PropertyBadge key={paper} type="legalPaper" value={paper} size="sm" />
              ))}
            </>
          }
          bottomOverlay={
            <div className="inline-flex items-center px-3.5 py-1.5 rounded-2xl bg-white/95 backdrop-blur-md text-[#1565F6] shadow-md border border-white/60">
              <PropertyPrice
                price={price}
                period={pricePeriod}
                listingType={listingType}
                size="md"
                variant="default"
              />
            </div>
          }
        />

        {/* Info Body */}
        <div className="p-5 sm:p-6 space-y-4">
          <div>
            <h4 className="text-lg sm:text-xl font-bold text-[#0B1A33] tracking-tight">
              {title || 'Titre de votre annonce'}
            </h4>
            <PropertyLocation
              commune={location.commune}
              wilaya={location.wilaya}
              size="sm"
              variant="muted"
              className="mt-1"
            />
          </div>

          {/* Specs */}
          <PropertyMeta
            rooms={isLand ? undefined : rooms}
            areaSquareMeters={areaSquareMeters}
            bathrooms={isLand ? undefined : bathrooms}
            layout="bar"
            size="md"
          />

          <p className="text-xs text-[#475870] whitespace-pre-line leading-relaxed">
            {description || 'Aucune description rédigée.'}
          </p>

          {contactPhone && (
            <div className="flex items-center gap-1.5 text-xs text-[#1565F6] font-semibold pt-1">
              <Phone className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="tabular-nums">{`${t('immo_ed_contact_prefix', 'Contact :')} ${contactPhone}`}</span>
            </div>
          )}

          {features.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-2">
              {features.map((f, i) => (
                <span
                  key={i}
                  className="px-2.5 py-1 bg-white border border-[#DDE6F4] text-[#0B1A33] rounded-full text-[11px] font-semibold flex items-center gap-1"
                >
                  <CheckCircle2 className="w-3 h-3 text-[#1565F6]" />
                  <span>{f}</span>
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
