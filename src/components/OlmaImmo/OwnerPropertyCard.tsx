import React from 'react';
import { Link } from 'react-router-dom';
import { Calendar, Edit, Eye, Trash2, PauseCircle, PlayCircle } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { StoredProperty, PropertyStatus } from '../../types/realEstate';
import {
  OlmaCard,
  OlmaButton,
  PropertyPrice,
  PropertyLocation,
  PropertyBadge,
  PropertyMeta,
} from './primitives';

interface OwnerPropertyCardProps {
  property: StoredProperty;
  onDelete?: (id: string, title: string) => void;
  onUpdateStatus?: (id: string, status: PropertyStatus) => void;
  formatPrice?: (price: number, period?: string, listingType?: string) => string;
}

export const OwnerPropertyCard: React.FC<OwnerPropertyCardProps> = ({
  property,
  onDelete,
  onUpdateStatus,
}) => {
  const { t, i18n } = useTranslation();
  const locale = (i18n.resolvedLanguage || i18n.language || 'fr').startsWith('ar')
    ? 'ar-DZ'
    : (i18n.resolvedLanguage || i18n.language || 'fr').startsWith('en')
      ? 'en-GB'
      : 'fr-FR';

  const imageSrc =
    property.images && property.images.length > 0
      ? property.images[0]
      : '/images/immo-property-placeholder.svg';

  const formattedDate = property.updatedAt
    ? new Date(property.updatedAt).toLocaleDateString(locale)
    : new Date().toLocaleDateString(locale);

  return (
    <OlmaCard
      variant="default"
      radius="2xl"
      elevation="subtle"
      bordered
      borderVariant="default"
      className="olma-soft-card rounded-[20px] transition-[transform,box-shadow] duration-200 hover:-translate-y-0.5 flex flex-col sm:flex-row overflow-hidden group"
    >
      {/* Thumbnail compacte & Badges */}
      <div className="sm:w-44 h-36 sm:h-auto relative shrink-0 bg-[#E8EFF8] overflow-hidden">
        <img
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          src={imageSrc}
          alt={property.title}
          onError={(e) => {
            const img = e.currentTarget;
            if (!img.dataset.fallbackApplied) {
              img.dataset.fallbackApplied = '1';
              img.src = '/images/immo-property-placeholder.svg';
            }
          }}
          className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500"
        />
        <div className="absolute top-2 start-2 flex flex-col gap-1 items-start">
          <PropertyBadge type="status" value={property.status} size="sm" dot />
          <PropertyBadge type="listingType" value={property.listingType} size="sm" />
        </div>
      </div>

      {/* Details compacts */}
      <div className="p-3.5 sm:p-4 flex-1 flex flex-col justify-between gap-2.5">
        <div>
          <div className="flex items-start justify-between gap-3 mb-0.5">
            <h3 className="text-[15px] font-bold text-[#0B1A33] line-clamp-1">
              {property.title}
            </h3>
            <PropertyPrice
              price={property.price}
              period={property.pricePeriod}
              listingType={property.listingType}
              size="sm"
              variant="mineral"
            />
          </div>

          <PropertyLocation
            commune={property.location.commune}
            wilaya={property.location.wilaya}
            size="xs"
            variant="muted"
            className="mb-2"
          />

          <PropertyMeta
            rooms={property.rooms}
            areaSquareMeters={property.areaSquareMeters || property.area}
            bathrooms={property.bathrooms}
            viewsCount={property.viewsCount}
            layout="inline"
            size="sm"
          />
        </div>

        {/* Action buttons */}
        <div className="flex items-center justify-between pt-2.5 border-t border-[#E8EFF8] gap-2">
          <div className="text-[11px] text-[#52637A] flex items-center gap-1 tabular-nums">
            <Calendar className="w-3.5 h-3.5 text-[#1565F6]" />
            <span>{t('immo_owner_updated_on', 'Mis à jour le')} {formattedDate}</span>
          </div>

          <div className="flex items-center gap-1">
            <OlmaButton
              as={Link}
              to={`/immo/property/${property.id}`}
              variant="ghost"
              size="icon"
              radius="lg"
              aria-label={t('immo_booking_view_listing', "Voir l'annonce")}
              title={t('immo_booking_view_listing', "Voir l'annonce")}
            >
              <Eye className="w-4 h-4 text-[#475870]" />
            </OlmaButton>

            <OlmaButton
              as={Link}
              to={`/immo/edit/${property.id}`}
              variant="ghost"
              size="icon"
              radius="lg"
              aria-label={t('edit', 'Modifier')}
              title={t('edit', 'Modifier')}
            >
              <Edit className="w-4 h-4 text-[#1565F6]" />
            </OlmaButton>

            {onUpdateStatus && (
              property.status === 'active' ? (
                <OlmaButton
                  variant="ghost"
                  size="icon"
                  radius="lg"
                  onClick={() => onUpdateStatus(property.id, 'paused')}
                  aria-label={t('immo_owner_pause_action', 'Mettre en pause')}
                  title={t('immo_owner_pause_action', 'Mettre en pause')}
                  className="text-[#475870] hover:bg-[#EDF2FA]"
                >
                  <PauseCircle className="w-4 h-4" />
                </OlmaButton>
              ) : (
                <OlmaButton
                  variant="ghost"
                  size="icon"
                  radius="lg"
                  onClick={() => onUpdateStatus(property.id, 'active')}
                  aria-label={t('immo_owner_activate_action', 'Réactiver')}
                  title={t('immo_owner_activate_action', 'Réactiver')}
                  className="text-[#0F7A4D] hover:bg-[#EAF8F1]"
                >
                  <PlayCircle className="w-4 h-4" />
                </OlmaButton>
              )
            )}

            {onDelete && (
              <OlmaButton
                variant="ghost"
                size="icon"
                radius="lg"
                onClick={() => onDelete(property.id, property.title)}
                className="text-rose-600 hover:text-rose-800 hover:bg-rose-50"
                aria-label={t('immo_owner_delete_action', "Supprimer l'annonce")}
                title={t('immo_owner_delete_action', "Supprimer l'annonce")}
              >
                <Trash2 className="w-4 h-4" />
              </OlmaButton>
            )}
          </div>
        </div>
      </div>
    </OlmaCard>
  );
};

