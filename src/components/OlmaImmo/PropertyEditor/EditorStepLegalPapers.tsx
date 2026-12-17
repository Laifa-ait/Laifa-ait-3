import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ShieldCheck, Check, Info, X, ChevronDown, ChevronUp } from 'lucide-react';
import { LegalPaperType, ListingType } from '../../../types/realEstate';
import { LEGAL_PAPERS_CONFIG, LegalPaperInfo } from '../../../constants/legalPapers';
import { UniversalFileUploader } from '../../Documents/UniversalFileUploader';

export const PRIMARY_LEGAL_PAPERS: LegalPaperType[] = [
  'acte_notarie_individuel',
  'acte_dans_indivision',
  'decision_attribution',
  'papier_timbre',
];

export const COMPLEMENTARY_LEGAL_PAPERS: LegalPaperType[] = [
  'livret_foncier',
  'permis_construire',
  'certificat_conformite',
  'promesse_vente',
];

interface EditorStepLegalPapersProps {
  listingType: ListingType;
  activePapers: LegalPaperType[];
  onSelectPrimaryPaper: (paperType: LegalPaperType) => void;
  onToggleComplementaryPaper: (paperType: LegalPaperType) => void;
}

export const EditorStepLegalPapers: React.FC<EditorStepLegalPapersProps> = ({
  listingType,
  activePapers,
  onSelectPrimaryPaper,
  onToggleComplementaryPaper,
}) => {
  const { t } = useTranslation();
  const [activeTooltipPaper, setActiveTooltipPaper] = useState<LegalPaperType | null>(null);
  const [isExpandedForRental, setIsExpandedForRental] = useState(false);

  const isSale = listingType === 'sale';
  const showContent = isSale || isExpandedForRental;

  // Preserve legacy acte_notarie only if already present on an edited listing
  const primaryTypes: LegalPaperType[] =
    activePapers.includes('acte_notarie') && !PRIMARY_LEGAL_PAPERS.some((p) => activePapers.includes(p))
      ? ['acte_notarie', ...PRIMARY_LEGAL_PAPERS]
      : PRIMARY_LEGAL_PAPERS;

  const complementaryTypes: LegalPaperType[] = isSale
    ? COMPLEMENTARY_LEGAL_PAPERS
    : COMPLEMENTARY_LEGAL_PAPERS.filter((p) => p !== 'promesse_vente');

  const renderPaperCard = (
    paper: LegalPaperInfo,
    mode: 'single' | 'multi',
    onSelect: () => void
  ) => {
    const isSelected = activePapers.includes(paper.type);
    const isTooltipOpen = activeTooltipPaper === paper.type;
    const PaperIcon = paper.icon;
    const localizedLabel = t(`immo_paper_${paper.type}`, paper.shortLabel);

    return (
      <div
        key={paper.type}
        className={`rounded-[18px] border transition-colors flex flex-col justify-between ${
          isSelected
            ? 'olma-soft-active-pill border-[#1565F6]'
            : 'border-[#DDE6F4] hover:border-[#B8CBE6] bg-[#F7F9FC] hover:bg-white'
        }`}
      >
        <div className="p-3.5 flex items-start gap-3">
          <button
            type="button"
            role={mode === 'single' ? 'radio' : 'checkbox'}
            aria-checked={isSelected}
            onClick={onSelect}
            className="flex items-start gap-3 flex-1 min-w-0 text-start cursor-pointer focus:outline-none"
          >
            <div
              className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 mt-0.5 transition-colors ${
                isSelected ? 'bg-[#1565F6] text-white' : 'bg-white text-[#52637A] border border-[#DDE6F4]'
              }`}
            >
              <PaperIcon className="w-4 h-4" />
            </div>

            <div className="min-w-0 flex-1 space-y-0.5">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className={`text-xs font-bold leading-snug ${isSelected ? 'text-[#1565F6]' : 'text-[#0B1A33]'}`}>
                  {localizedLabel}
                </span>
                {paper.isVerifiedLegal && (
                  <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.2 rounded-full">
                    {t('immo_ed_legal_verifiable', 'Vérifiable')}
                  </span>
                )}
              </div>
              <p className="text-[11px] text-[#52637A] line-clamp-2 leading-snug">{paper.description}</p>
            </div>
          </button>

          <div className="flex items-center gap-1.5 shrink-0 pt-0.5">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setActiveTooltipPaper(isTooltipOpen ? null : paper.type);
              }}
              aria-label={`Détails sur ${localizedLabel}`}
              title="Voir la portée légale"
              className={`p-1 rounded-lg transition-colors cursor-pointer ${
                isTooltipOpen ? 'bg-[#1565F6] text-white' : 'text-[#7889A0] hover:text-[#0B1A33] hover:bg-[#EDF2FA]'
              }`}
            >
              <Info className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={onSelect}
              aria-label={`Sélectionner ${localizedLabel}`}
              className="cursor-pointer focus:outline-none"
            >
              {mode === 'single' ? (
                <span
                  className={`w-5 h-5 rounded-full border-2 flex items-center justify-center transition-colors ${
                    isSelected ? 'border-[#1565F6] bg-[#1565F6]' : 'border-[#C5D3E8] bg-white'
                  }`}
                >
                  {isSelected && <span className="w-2 h-2 rounded-full bg-white" />}
                </span>
              ) : (
                <span
                  className={`w-5 h-5 rounded-md border-2 flex items-center justify-center transition-colors ${
                    isSelected ? 'border-[#1565F6] bg-[#1565F6] text-white' : 'border-[#C5D3E8] bg-white'
                  }`}
                >
                  {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                </span>
              )}
            </button>
          </div>
        </div>

        {isTooltipOpen && (
          <div className="mx-3.5 mb-3.5 p-3 bg-white rounded-2xl border border-[#DDE6F4] text-[#0B1A33] text-[11px] space-y-1.5">
            <div className="flex items-center justify-between pb-1 border-b border-[#E3EAF5]">
              <span className="font-bold flex items-center gap-1">
                <ShieldCheck className="w-3 h-3 text-[#1565F6]" />
                Portée Juridique DZ
              </span>
              <button
                type="button"
                onClick={() => setActiveTooltipPaper(null)}
                aria-label="Fermer les détails"
                className="text-[#7889A0] hover:text-[#0B1A33] p-0.5 rounded cursor-pointer"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
            <p className="text-[#52637A] leading-snug">{paper.legalScope}</p>
            <p className="text-emerald-800 leading-snug font-medium">Conseil : {paper.buyerAdvice}</p>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-5 pt-6 border-t border-[#E3EAF5]">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="text-lg sm:text-xl font-bold text-[#0B1A33] tracking-tight">
              {t('immo_ed_legal_title', 'Situation Juridique & Documents')}
            </h3>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-50 text-emerald-700 border border-emerald-200">
              <ShieldCheck className="w-3 h-3 text-emerald-600" />
              {isSale
                ? t('immo_ed_legal_sale_badge', 'Standard DZ')
                : t('immo_ed_legal_opt_badge', 'Optionnel')}
            </span>
          </div>
          <p className="text-xs text-[#52637A] mt-0.5">
            {isSale
              ? t('immo_ed_legal_sale_desc', 'Choisissez votre titre de propriété principal, puis ajoutez vos documents complémentaires.')
              : t('immo_ed_legal_rent_desc', 'Facultatif en location : ajoutez vos justificatifs si vous souhaitez obtenir le badge Dossier Vérifié.')}
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          {activePapers.length > 0 && (
            <span className="text-xs font-bold text-[#1565F6] bg-[#E7F0FD] px-3 py-1 rounded-full border border-[#C7DCF9] tabular-nums">
              {activePapers.length} sélectionné{activePapers.length > 1 ? 's' : ''}
            </span>
          )}
          {!isSale && (
            <button
              type="button"
              onClick={() => setIsExpandedForRental((prev) => !prev)}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#EDF2FA] hover:bg-[#DDE6F4] text-xs font-bold text-[#0D2B5B] transition-colors cursor-pointer"
            >
              <span>
                {isExpandedForRental
                  ? t('immo_ed_legal_hide', 'Masquer')
                  : t('immo_ed_legal_specify', 'Préciser')}
              </span>
              {isExpandedForRental ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>
          )}
        </div>
      </div>

      {showContent && (
        <div className="space-y-5">
          {/* Group 1: Single Primary Ownership Title */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#0B1A33]">
                {t('immo_ed_legal_primary', '1. Titre principal')}
              </span>
              <span className="text-[11px] font-medium text-[#52637A]">
                {t('immo_ed_legal_single', '1 seul choix')}
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3" role="radiogroup" aria-label={t('immo_ed_legal_primary', '1. Titre principal')}>
              {primaryTypes.map((type) =>
                renderPaperCard(LEGAL_PAPERS_CONFIG[type], 'single', () => onSelectPrimaryPaper(type))
              )}
            </div>
          </div>

          {/* Group 2: Optional Complementary Documents */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#0B1A33]">
                {t('immo_ed_legal_comp', '2. Documents complémentaires')}
              </span>
              <span className="text-[11px] font-medium text-[#52637A]">
                {t('immo_ed_legal_multi', 'Choix multiple (optionnel)')}
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {complementaryTypes.map((type) =>
                renderPaperCard(LEGAL_PAPERS_CONFIG[type], 'multi', () => onToggleComplementaryPaper(type))
              )}
            </div>
          </div>

          {/* Digital Scans Upload */}
          <div className="pt-4 border-t border-[#E3EAF5]">
            <UniversalFileUploader
              category="real_estate_legal"
              title="Numérisation des actes & livrets fonciers (optionnel)"
              description="Téléversez vos copies PDF ou photos pour obtenir le badge Dossier Vérifié"
            />
          </div>
        </div>
      )}
    </div>
  );
};
