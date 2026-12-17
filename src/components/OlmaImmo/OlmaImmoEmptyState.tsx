import React from 'react';
import { useTranslation } from 'react-i18next';
import { SearchX, RefreshCw } from 'lucide-react';
import { FilterState } from './SearchFilters';

interface OlmaImmoEmptyStateProps {
  filters?: FilterState;
  onResetFilters: () => void;
  className?: string;
}

export const OlmaImmoEmptyState: React.FC<OlmaImmoEmptyStateProps> = ({
  filters,
  onResetFilters,
  className = '',
}) => {
  const { t } = useTranslation();
  const currency = t('immo_currency_dzd', 'DZD');

  const activeTags: string[] = [];
  if (filters?.wilaya) activeTags.push(`${t('immo_filter_wilaya', 'Wilaya')} : ${filters.wilaya}`);
  if (filters?.commune) activeTags.push(`${t('immo_filter_commune', 'Commune')} : ${filters.commune}`);
  if (filters?.listingType) {
    const mapListing: Record<string, string> = {
      sale: t('immo_empty_sale', 'Achat / Vente'),
      rent_long: t('immo_listing_rent_long', 'Location'),
      rent_short: t('immo_listing_rent_short', 'Séjour'),
    };
    activeTags.push(mapListing[filters.listingType] || filters.listingType);
  }
  if (filters?.propertyType) {
    activeTags.push(t(`immo_type_${filters.propertyType}`, filters.propertyType));
  }
  if (filters?.minPrice || filters?.maxPrice) {
    const min = filters.minPrice ? `${filters.minPrice.toLocaleString('fr-DZ')} ${currency}` : '0';
    const max = filters.maxPrice
      ? `${filters.maxPrice.toLocaleString('fr-DZ')} ${currency}`
      : t('immo_filter_unlimited', 'Illimité');
    activeTags.push(`${min} - ${max}`);
  }

  return (
    <div
      className={`olma-soft-card rounded-[24px] p-7 sm:p-9 text-center flex flex-col items-center max-w-xl mx-auto my-6 ${className}`}
    >
      <div className="w-12 h-12 rounded-2xl bg-[#E7F0FD] text-[#1565F6] flex items-center justify-center mb-4">
        <SearchX className="w-6 h-6" aria-hidden="true" />
      </div>

      <h3 className="text-[20px] sm:text-[22px] font-bold text-[#0B1A33] tracking-tight">
        {t('immo_empty_title', 'Aucun bien ne correspond à ces critères')}
      </h3>
      <p className="mt-2 text-[14px] text-[#52637A] max-w-md leading-relaxed">
        {t(
          'immo_empty_desc',
          "Aucune annonce active ne correspond exactement à votre sélection actuelle. Essayez d'élargir la localisation ou le budget."
        )}
      </p>

      {activeTags.length > 0 && (
        <p className="mt-3 text-[12.5px] font-semibold text-[#1565F6] bg-[#E7F0FD] px-3 py-1 rounded-full">
          {t('immo_empty_active_criteria', 'Critères actifs :')} {activeTags.join(' · ')}
        </p>
      )}

      <div className="w-full mt-5 pt-4 border-t border-[#E8EFF8] text-start">
        <p className="text-[12.5px] font-bold text-[#0B1A33] mb-1.5">
          {t('immo_empty_tips_title', 'Pistes pour élargir votre recherche')}
        </p>
        <ul className="space-y-1 text-[13px] text-[#52637A] list-disc list-inside">
          <li>{t('immo_empty_tip_1', "Élargissez la zone aux communes voisines ou à l'ensemble de la wilaya.")}</li>
          <li>{t('immo_empty_tip_2', 'Ajustez la fourchette de budget ou retirez un critère secondaire.')}</li>
          <li>{t('immo_empty_tip_3', "Explorez l'ensemble des transactions disponibles (achat, location ou séjour).")}</li>
        </ul>
      </div>

      <button
        type="button"
        onClick={onResetFilters}
        className="olma-soft-navy-cta mt-5 inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-white text-[13.5px] font-semibold transition-[transform,box-shadow,background-color] duration-150 active:scale-[0.97] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1565F6] focus-visible:ring-offset-2"
      >
        <RefreshCw className="w-4 h-4" />
        <span>{t('immo_empty_reset_all', 'Réinitialiser tous les filtres')}</span>
      </button>
    </div>
  );
};
