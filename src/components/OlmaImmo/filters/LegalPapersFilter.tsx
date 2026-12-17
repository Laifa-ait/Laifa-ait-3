import React from 'react';
import { ShieldCheck, Check } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { LegalPaperType } from '../../../types/realEstate';
import { LEGAL_PAPERS_CONFIG } from '../../../constants/legalPapers';

interface LegalPapersFilterProps {
  hasActeNotarie?: boolean;
  hasLivretFoncier?: boolean;
  legalPaperType?: LegalPaperType;
  onToggleActeNotarie: (checked: boolean) => void;
  onToggleLivretFoncier: (checked: boolean) => void;
  onSelectLegalPaper: (paper: LegalPaperType | undefined) => void;
}

const FILTER_LEGAL_PAPERS: LegalPaperType[] = [
  'acte_notarie_individuel',
  'livret_foncier',
  'acte_dans_indivision',
  'permis_construire',
  'certificat_conformite',
  'decision_attribution',
  'promesse_vente',
  'papier_timbre',
];

export const LegalPapersFilter: React.FC<LegalPapersFilterProps> = ({
  hasActeNotarie,
  hasLivretFoncier,
  legalPaperType,
  onToggleActeNotarie,
  onToggleLivretFoncier,
  onSelectLegalPaper,
}) => {
  const { t } = useTranslation();

  return (
    <div className="space-y-3.5 w-full">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <label className="text-xs font-bold uppercase tracking-wider text-[#52637A] flex items-center gap-1.5">
          <ShieldCheck className="w-4 h-4 text-[#1565F6]" />
          <span>{t('immo_legal_guarantees', 'Garanties Juridiques & Papiers Fonciers DZ')}</span>
        </label>
        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#E7F0FD] text-[#1565F6]">
          {t('immo_compliant_land_law', 'Conforme loi foncière')}
        </span>
      </div>

      {/* Main 2 Quick Guarantees */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <label
          className={`flex items-center gap-2.5 p-3 rounded-[16px] border transition-colors cursor-pointer select-none text-xs font-bold ${
            hasActeNotarie
              ? 'olma-soft-active-pill border-[#1565F6] text-[#1565F6]'
              : 'bg-[#F7F9FC] border-[#DDE6F4] text-[#0B1A33] hover:bg-white hover:border-[#B8CBE6]'
          }`}
        >
          <input
            type="checkbox"
            checked={Boolean(hasActeNotarie)}
            onChange={(e) => onToggleActeNotarie(e.target.checked)}
            className="w-4 h-4 rounded accent-[#1565F6] border-[#CBD5E1] cursor-pointer"
          />
          <div className="flex-1 min-w-0">
            <div>{t('immo_notarized_act_avail', 'Acte notarié disponible')}</div>
            <div className="text-[10px] font-normal text-[#52637A]">{t('immo_registered_authentic', 'Enregistré et authentique')}</div>
          </div>
        </label>

        <label
          className={`flex items-center gap-2.5 p-3 rounded-[16px] border transition-colors cursor-pointer select-none text-xs font-bold ${
            hasLivretFoncier
              ? 'olma-soft-active-pill border-[#1565F6] text-[#1565F6]'
              : 'bg-[#F7F9FC] border-[#DDE6F4] text-[#0B1A33] hover:bg-white hover:border-[#B8CBE6]'
          }`}
        >
          <input
            type="checkbox"
            checked={Boolean(hasLivretFoncier)}
            onChange={(e) => onToggleLivretFoncier(e.target.checked)}
            className="w-4 h-4 rounded accent-[#1565F6] border-[#CBD5E1] cursor-pointer"
          />
          <div className="flex-1 min-w-0">
            <div>{t('immo_land_book_avail', 'Livret foncier disponible')}</div>
            <div className="text-[10px] font-normal text-[#52637A]">{t('immo_cadastral_reg', 'Immatriculation cadastrale')}</div>
          </div>
        </label>
      </div>

      {/* Specific Paper Type Selector (Unified Cobalt Soft-UI, no legacy alias duplicate) */}
      <div className="space-y-2 pt-1">
        <span className="text-[11px] font-semibold text-[#52637A]">
          {t('immo_select_specific_title', 'Ou filtrer par document précis :')}
        </span>
        <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label={t('immo_select_specific_title', 'Filtrer par document précis')}>
          <button
            type="button"
            role="radio"
            aria-checked={!legalPaperType}
            onClick={() => onSelectLegalPaper(undefined)}
            className={`px-3 py-1.5 rounded-full text-xs font-bold transition-colors cursor-pointer min-h-[36px] border ${
              !legalPaperType
                ? 'olma-soft-active-pill border-[#1565F6] text-[#1565F6]'
                : 'bg-[#F7F9FC] text-[#475870] border-[#DDE6F4] hover:bg-white hover:border-[#B8CBE6]'
            }`}
          >
            {t('immo_all_titles', 'Tous les titres')}
          </button>
          {FILTER_LEGAL_PAPERS.map((type) => {
            const p = LEGAL_PAPERS_CONFIG[type];
            const isSelected = legalPaperType === p.type;
            return (
              <button
                key={p.type}
                type="button"
                role="radio"
                aria-checked={isSelected}
                onClick={() => onSelectLegalPaper(isSelected ? undefined : p.type)}
                className={`px-3 py-1.5 rounded-full text-xs font-bold transition-colors cursor-pointer min-h-[36px] inline-flex items-center gap-1.5 border ${
                  isSelected
                    ? 'olma-soft-active-pill border-[#1565F6] text-[#1565F6]'
                    : 'bg-[#F7F9FC] text-[#475870] border-[#DDE6F4] hover:bg-white hover:border-[#B8CBE6]'
                }`}
                title={p.description}
              >
                <span>{t(`immo_paper_${p.type}`, p.shortLabel)}</span>
                {isSelected && <Check className="w-3 h-3 stroke-[3] text-[#1565F6]" />}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
