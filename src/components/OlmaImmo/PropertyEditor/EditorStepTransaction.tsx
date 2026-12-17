import React from 'react';
import { useTranslation } from 'react-i18next';
import { ListingType, PropertyType, LegalPaperType } from '../../../types/realEstate';
import { Building2, Home, Layers, Compass, Grid, Check } from 'lucide-react';
import {
  EditorStepLegalPapers,
  PRIMARY_LEGAL_PAPERS,
} from './EditorStepLegalPapers';

interface EditorStepTransactionProps {
  listingType: ListingType;
  setListingType: (type: ListingType) => void;
  propertyType: PropertyType;
  setPropertyType: (type: PropertyType) => void;
  legalPaperType?: LegalPaperType;
  setLegalPaperType?: (paperType: LegalPaperType) => void;
  legalPapers?: LegalPaperType[];
  setLegalPapers?: (papers: LegalPaperType[]) => void;
}

export const PROPERTY_TYPES_CONFIG: {
  type: PropertyType;
  title: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  shortStayCompatible: boolean;
}[] = [
  { type: 'apartment', title: 'Appartement', description: 'F2, F3, F4, Duplex en résidence', icon: Building2, shortStayCompatible: true },
  { type: 'villa', title: 'Villa', description: 'Villa individuelle ou propriété', icon: Home, shortStayCompatible: true },
  { type: 'house', title: 'Maison', description: 'Maison traditionnelle ou niveau', icon: Home, shortStayCompatible: true },
  { type: 'studio', title: 'Studio', description: 'Studio meublé ou vide', icon: Layers, shortStayCompatible: true },
  { type: 'commercial', title: 'Local Commercial', description: 'Boutique, show-room, entrepôt', icon: Grid, shortStayCompatible: false },
  { type: 'land', title: 'Terrain', description: 'Constructible, agricole ou industriel', icon: Compass, shortStayCompatible: false },
  { type: 'office', title: 'Bureau', description: 'Plateau ou espace professionnel', icon: Building2, shortStayCompatible: false },
  { type: 'building', title: 'Immeuble', description: 'Immeuble complet R+2 et plus', icon: Building2, shortStayCompatible: false },
];

const TRANSACTION_OPTIONS: { id: ListingType; titleKey: string; title: string; descKey: string; desc: string }[] = [
  { id: 'sale', titleKey: 'immo_ed_tx_sale', title: 'Vente Immobilière', descKey: 'immo_ed_tx_sale_desc', desc: 'Vendre un bien ou un terrain avec acte & livret' },
  { id: 'rent_long', titleKey: 'immo_ed_tx_rent', title: 'Location Longue Durée', descKey: 'immo_ed_tx_rent_desc', desc: 'Contrat de bail 6 mois, 1 an ou plus' },
  { id: 'rent_short', titleKey: 'immo_ed_tx_stay', title: 'Séjour & Vacances', descKey: 'immo_ed_tx_stay_desc', desc: 'Location meublée par nuitée pour voyageurs' },
];

export const EditorStepTransaction: React.FC<EditorStepTransactionProps> = ({
  listingType,
  setListingType,
  propertyType,
  setPropertyType,
  legalPaperType = 'acte_notarie_individuel',
  setLegalPaperType,
  legalPapers,
  setLegalPapers,
}) => {
  const { t } = useTranslation();
  const activePapers: LegalPaperType[] =
    legalPapers && legalPapers.length > 0
      ? legalPapers
      : listingType === 'sale' && legalPaperType
      ? [legalPaperType]
      : [];

  const handleSelectPrimaryPaper = (paperType: LegalPaperType) => {
    const primarySet = new Set<LegalPaperType>([...PRIMARY_LEGAL_PAPERS, 'acte_notarie']);
    const complementaryOnly = activePapers.filter((p) => !primarySet.has(p));
    const isAlreadySelected = activePapers.includes(paperType);

    // For rentals, allow unselecting the primary title; for sales, keep one primary title
    const updated: LegalPaperType[] =
      isAlreadySelected && listingType !== 'sale'
        ? complementaryOnly
        : [paperType, ...complementaryOnly];

    setLegalPapers?.(updated);
    if (setLegalPaperType && updated.length > 0) {
      setLegalPaperType(updated[0]);
    }
  };

  const handleToggleComplementaryPaper = (paperType: LegalPaperType) => {
    const exists = activePapers.includes(paperType);
    const updated = exists
      ? activePapers.filter((p) => p !== paperType)
      : [...activePapers, paperType];

    setLegalPapers?.(updated);
    if (setLegalPaperType && updated.length > 0) {
      setLegalPaperType(updated[0]);
    }
  };

  const visiblePropertyTypes =
    listingType === 'rent_short'
      ? PROPERTY_TYPES_CONFIG.filter((c) => c.shortStayCompatible)
      : PROPERTY_TYPES_CONFIG;

  return (
    <div className="olma-soft-card rounded-[24px] p-5 sm:p-7 space-y-7">
      {/* 1. Transaction Type */}
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-lg sm:text-xl font-bold text-[#0B1A33] tracking-tight">
              {t('immo_ed_tx_title', 'Type de Transaction')}
            </h3>
            <p className="text-xs text-[#52637A] mt-0.5">
              {t('immo_ed_tx_desc', 'Choisissez la nature commerciale de votre annonce.')}
            </p>
          </div>
          <span className="text-[11px] font-medium text-[#52637A] shrink-0">
            {t('immo_ed_one_choice', '1 choix')}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3" role="radiogroup" aria-label={t('immo_ed_tx_title', 'Type de Transaction')}>
          {TRANSACTION_OPTIONS.map((item) => {
            const isSelected = listingType === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="radio"
                aria-checked={isSelected}
                onClick={() => setListingType(item.id)}
                className={`p-4 rounded-[18px] border text-start transition-colors cursor-pointer flex flex-col justify-between gap-2 ${
                  isSelected
                    ? 'olma-soft-active-pill border-[#1565F6]'
                    : 'border-[#DDE6F4] hover:border-[#B8CBE6] bg-[#F7F9FC] hover:bg-white'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <span className={`text-sm font-bold leading-snug ${isSelected ? 'text-[#1565F6]' : 'text-[#0B1A33]'}`}>
                    {t(item.titleKey, item.title)}
                  </span>
                  <span
                    className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 mt-0.5 transition-colors ${
                      isSelected ? 'border-[#1565F6] bg-[#1565F6]' : 'border-[#C5D3E8] bg-white'
                    }`}
                  >
                    {isSelected && <span className="w-2 h-2 rounded-full bg-white" />}
                  </span>
                </div>
                <span className="text-xs text-[#52637A] leading-relaxed">{t(item.descKey, item.desc)}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. Property Category (placed before legal papers for natural flow!) */}
      <div className="space-y-4 pt-6 border-t border-[#E3EAF5]">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-lg sm:text-xl font-bold text-[#0B1A33] tracking-tight">
              {t('immo_ed_cat_title', 'Catégorie du Bien')}
            </h3>
            <p className="text-xs text-[#52637A] mt-0.5">
              {listingType === 'rent_short'
                ? t('immo_ed_cat_stay_desc', 'Catégories adaptées aux séjours et locations vacances.')
                : t('immo_ed_cat_desc', 'Sélectionnez la typologie exacte pour adapter les étapes suivantes.')}
            </p>
          </div>
          <span className="text-[11px] font-medium text-[#52637A] shrink-0">
            {t('immo_ed_one_choice', '1 choix')}
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3" role="radiogroup" aria-label={t('immo_ed_cat_title', 'Catégorie du Bien')}>
          {visiblePropertyTypes.map((cat) => {
            const Icon = cat.icon;
            const isSelected = propertyType === cat.type;

            return (
              <button
                key={cat.type}
                type="button"
                role="radio"
                aria-checked={isSelected}
                onClick={() => setPropertyType(cat.type)}
                className={`p-3.5 rounded-[18px] border text-start transition-colors cursor-pointer flex flex-col gap-2 ${
                  isSelected
                    ? 'olma-soft-active-pill border-[#1565F6]'
                    : 'border-[#DDE6F4] hover:border-[#B8CBE6] bg-[#F7F9FC] hover:bg-white'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div
                    className={`w-8 h-8 rounded-xl flex items-center justify-center transition-colors ${
                      isSelected ? 'bg-[#1565F6] text-white' : 'bg-white text-[#52637A] border border-[#DDE6F4]'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <span
                    className={`w-4 h-4 rounded-full border-2 flex items-center justify-center transition-colors ${
                      isSelected ? 'border-[#1565F6] bg-[#1565F6] text-white' : 'border-[#C5D3E8] bg-white'
                    }`}
                  >
                    {isSelected && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                  </span>
                </div>
                <div>
                  <span className={`text-xs font-bold block ${isSelected ? 'text-[#1565F6]' : 'text-[#0B1A33]'}`}>
                    {t(`immo_type_${cat.type}`, cat.title)}
                  </span>
                  <span className="text-[10px] text-[#52637A] line-clamp-1 mt-0.5 block">{cat.description}</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 3. Situation Juridique & Documents (coherent with listingType) */}
      <EditorStepLegalPapers
        listingType={listingType}
        activePapers={activePapers}
        onSelectPrimaryPaper={handleSelectPrimaryPaper}
        onToggleComplementaryPaper={handleToggleComplementaryPaper}
      />
    </div>
  );
};
