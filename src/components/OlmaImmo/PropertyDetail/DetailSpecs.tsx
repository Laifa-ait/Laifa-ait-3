import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Layers, ChevronDown, ChevronUp } from 'lucide-react';
import { PublicPropertyDTO } from '../../../types/realEstate';
import { PropertyMeta } from '../primitives/PropertyMeta';

interface DetailSpecsProps {
  property: PublicPropertyDTO;
  isOpen?: boolean;
  onToggleOpen?: () => void;
}

export const DetailSpecs: React.FC<DetailSpecsProps> = ({
  property,
  isOpen: controlledIsOpen,
  onToggleOpen,
}) => {
  const { t } = useTranslation();
  const [internalIsOpen, setInternalIsOpen] = useState(true);
  const isOpen = controlledIsOpen !== undefined ? controlledIsOpen : internalIsOpen;

  const handleToggle = () => {
    if (onToggleOpen) {
      onToggleOpen();
    } else {
      setInternalIsOpen(!internalIsOpen);
    }
  };

  return (
    <div className="olma-soft-card rounded-[22px] p-5 sm:p-6 space-y-4">
      <div className="flex items-center justify-between pb-3 border-b border-[#E3EAF5]">
        <div className="flex items-center gap-2.5">
          <div className="p-2 bg-[#E7F0FD] text-[#1565F6] rounded-2xl shrink-0">
            <Layers className="w-5 h-5 text-[#1565F6]" />
          </div>
          <div>
            <h2 className="text-base font-extrabold text-[#0B1A33] tracking-tight">
              {t('immo_specs_title', 'Caractéristiques & Fiche Technique')}
            </h2>
            <p className="text-[11px] text-[#52637A]">
              {t('immo_specs_subtitle', 'Superficie, pièces et configuration du bien')}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleToggle}
          className="px-3 py-1.5 rounded-xl text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer bg-[#F7F9FC] hover:bg-[#EDF2FA] text-[#33465E] border border-[#DDE6F4] active:scale-95"
          aria-label={isOpen ? t('immo_specs_hide_aria', 'Masquer la catégorie Caractéristiques') : t('immo_specs_show_aria', 'Afficher la catégorie Caractéristiques')}
        >
          <span>{isOpen ? t('immo_finance_hide', 'Masquer') : t('immo_finance_show', 'Afficher')}</span>
          {isOpen ? <ChevronUp className="w-3.5 h-3.5 text-[#52637A]" /> : <ChevronDown className="w-3.5 h-3.5 text-[#52637A]" />}
        </button>
      </div>

      {isOpen ? (
        <PropertyMeta
          propertyType={property.propertyType}
          rooms={property.rooms}
          bathrooms={property.bathrooms}
          areaSquareMeters={property.areaSquareMeters}
          layout="grid"
        />
      ) : (
        <div className="p-3 rounded-2xl bg-[#F7F9FC] border border-[#E3EAF5] flex items-center justify-between text-xs text-[#475870]">
          <span className="font-semibold text-[#0B1A33]">
            {property.areaSquareMeters ? `${property.areaSquareMeters} m²` : ''}
            {property.rooms ? ` • F${property.rooms}` : ''}
            {property.bathrooms ? ` • ${property.bathrooms} ${t('immo_specs_sdb', 'SDB')}` : ''}
            {` • ${property.propertyType}`}
          </span>
          <button
            type="button"
            onClick={handleToggle}
            className="text-xs font-bold text-[#1565F6] hover:text-[#0D2B5B] hover:underline cursor-pointer"
          >
            {t('immo_specs_details_cta', 'Afficher les détails')}
          </button>
        </div>
      )}
    </div>
  );
};

