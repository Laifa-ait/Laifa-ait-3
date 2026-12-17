import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { PublicPropertyDTO, PropertyMapResult } from '../../../types/realEstate';
import { X, ExternalLink, BedDouble, Maximize2, Tag, TrendingDown, TrendingUp } from 'lucide-react';
import { formatPriceAlgeria } from '../mapStyles';

interface NeighborPropertyModalProps {
  property: PublicPropertyDTO | PropertyMapResult;
  referencePrice: number;
  onClose: () => void;
}

export const NeighborPropertyModal: React.FC<NeighborPropertyModalProps> = ({
  property,
  referencePrice,
  onClose,
}) => {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const price = property.price;
  const priceDiff = price - referencePrice;
  const pctDiff = referencePrice > 0 ? Math.round((priceDiff / referencePrice) * 100) : 0;

  const image =
    ('images' in property && property.images?.[0]) ||
    ('mainImage' in property && property.mainImage) ||
    '/images/immo-property-placeholder.svg';

  const rooms = property.rooms || 0;
  const area = property.areaSquareMeters || 0;

  return (
    <div className="bg-white/98 backdrop-blur-md rounded-2xl p-3 sm:p-4 border border-slate-200 shadow-2xl space-y-3 w-full max-w-sm pointer-events-auto animate-in fade-in zoom-in-95 duration-200">
      {/* Header with Title & Close */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#E7F0FD] text-[#1565F6] border border-[#CFE0FB] text-[10px] font-extrabold uppercase tracking-wider">
            <Tag className="w-3 h-3 text-[#1565F6]" />
            <span>{t('immo_neighbor_badge', 'Bien Voisin')}</span>
          </span>
          <span className="text-[11px] font-semibold text-stone-500">
            {property.commune || ('location' in property && property.location?.commune) || 'Alger'}, {property.wilaya || ('location' in property && property.location?.wilaya) || 'Alger'}
          </span>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="p-1 rounded-lg text-stone-400 hover:text-stone-700 hover:bg-stone-100 transition cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Main card body */}
      <div className="flex gap-3 items-center">
        <img
          src={image}
          alt={property.title}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={(e) => {
            const img = e.currentTarget;
            if (!img.dataset.fallbackApplied) {
              img.dataset.fallbackApplied = '1';
              img.src = '/images/immo-property-placeholder.svg';
            }
          }}
          className="w-20 h-20 rounded-xl object-cover object-center shrink-0 border border-stone-100 bg-[#E8EFF8] shadow-2xs"
        />

        <div className="flex-1 min-w-0">
          <h4 className="text-xs font-bold text-[#0B1A33] line-clamp-1">{property.title}</h4>

          <div className="flex items-center gap-2 text-[11px] text-[#52637A] mt-1">
            {rooms > 0 && (
              <span className="flex items-center gap-0.5">
                <BedDouble className="w-3 h-3 text-[#1565F6]" />
                <span>{rooms} {t('immo_neighbor_pieces', 'pces')}</span>
              </span>
            )}
            {area > 0 && (
              <span className="flex items-center gap-0.5">
                <Maximize2 className="w-3 h-3 text-[#1565F6]" />
                <span>{area} m²</span>
              </span>
            )}
          </div>

          <div className="mt-1.5 flex items-baseline gap-1.5">
            <span className="text-sm font-extrabold text-[#1565F6] tabular-nums">
              {formatPriceAlgeria(price, property.pricePeriod)}
            </span>
          </div>
        </div>
      </div>

      {/* Comparison badge */}
      <div className="p-2 rounded-xl bg-[#F7F9FC] border border-[#E3EAF5] flex items-center justify-between text-[11px]">
        <span className="text-[#475870] font-medium">{t('immo_neighbor_diff_label', 'Écart vs ce logement :')}</span>
        {pctDiff === 0 ? (
          <span className="font-bold text-[#0B1A33]">{t('immo_neighbor_same_level', 'Même niveau de prix')}</span>
        ) : pctDiff < 0 ? (
          <span className="inline-flex items-center gap-1 font-extrabold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md">
            <TrendingDown className="w-3 h-3 text-emerald-600" />
            <span>{Math.abs(pctDiff)}% {t('immo_neighbor_more_affordable', 'plus abordable')}</span>
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 font-extrabold text-amber-800 bg-amber-50 px-2 py-0.5 rounded-md">
            <TrendingUp className="w-3 h-3 text-amber-700" />
            <span>+{pctDiff}% {t('immo_neighbor_higher', 'supérieur')}</span>
          </span>
        )}
      </div>

      {/* Action button */}
      <button
        type="button"
        onClick={() => navigate(`/immo/property/${property.id}`)}
        className="olma-soft-navy-cta w-full py-2 px-3 rounded-xl text-xs font-bold transition-colors flex items-center justify-center gap-1.5 active:scale-95 cursor-pointer"
      >
        <span>{t('immo_neighbor_view_listing', 'Consulter cette annonce')}</span>
        <ExternalLink className="w-3.5 h-3.5 rtl:rotate-180" />
      </button>
    </div>
  );
};
