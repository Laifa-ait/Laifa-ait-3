import React from 'react';
import { useTranslation } from 'react-i18next';
import { PublicPropertyDTO } from '../../../types/realEstate';
import { PropertyCard } from '../PropertyCard';

interface DetailSimilarProps {
  similarProperties: PublicPropertyDTO[];
}

export const DetailSimilar: React.FC<DetailSimilarProps> = ({ similarProperties }) => {
  const { t } = useTranslation();

  if (similarProperties.length === 0) return null;

  return (
    <div className="space-y-4 pt-5 border-t border-[#DCE5F2]">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-[19px] sm:text-[21px] font-bold text-[#0B1A33] tracking-tight whitespace-nowrap">
          {t('immo_similar_title', 'Biens similaires recommandés')}
        </h2>
        <span aria-hidden="true" className="h-px flex-1 bg-[#DCE5F2] hidden sm:block" />
        <span className="text-xs text-[#52637A] font-semibold tabular-nums shrink-0">
          {t('immo_similar_count', '{{count}} annonces', { count: similarProperties.length })}
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {similarProperties.map((prop) => (
          <PropertyCard key={prop.id} property={prop} />
        ))}
      </div>
    </div>
  );
};
