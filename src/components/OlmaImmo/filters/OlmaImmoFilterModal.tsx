import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { X, SlidersHorizontal, RotateCcw, Check } from 'lucide-react';
import { FilterState } from '../SearchFilters';
import { PropertySortOption } from '../../../types/realEstate';
import { TransactionTypeFilter } from './TransactionTypeFilter';
import { LocationFilterSelects } from './LocationFilterSelects';
import { PriceRangeFilter } from './PriceRangeFilter';
import { LegalPapersFilter } from './LegalPapersFilter';
import { PropertySpecsFilter } from './PropertySpecsFilter';

interface OlmaImmoFilterModalProps {
  isOpen: boolean;
  onClose: () => void;
  filters: FilterState;
  onApplyFilters: (newFilters: FilterState) => void;
  onResetFilters: () => void;
  portalContainer?: HTMLElement | null;
  usePortal?: boolean;
}

export const OlmaImmoFilterModal: React.FC<OlmaImmoFilterModalProps> = ({
  isOpen,
  onClose,
  filters,
  onApplyFilters,
  onResetFilters,
  portalContainer,
  usePortal,
}) => {
  const { t } = useTranslation();
  const [draftFilters, setDraftFilters] = useState<FilterState>(filters);

  useEffect(() => {
    if (isOpen) {
      setDraftFilters(filters);
    }
  }, [isOpen, filters]);

  useEffect(() => {
    if (!isOpen || typeof document === 'undefined') return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || typeof window === 'undefined') return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleApply = () => {
    onApplyFilters(draftFilters);
    onClose();
  };

  const handleResetDraft = () => {
    const clean: FilterState = { sort: 'recent' };
    setDraftFilters(clean);
    onResetFilters();
  };

  const countActiveDraft = [
    draftFilters.listingType,
    draftFilters.propertyType,
    draftFilters.wilaya,
    draftFilters.daira,
    draftFilters.commune,
    draftFilters.minPrice,
    draftFilters.maxPrice,
    draftFilters.minRooms,
    draftFilters.minArea,
    draftFilters.hasActeNotarie,
    draftFilters.hasLivretFoncier,
    draftFilters.legalPaperType,
  ].filter(Boolean).length;

  const modalContent = (
    <div
      className="olma-immo-scope fixed inset-0 z-[99999] flex items-end sm:items-center justify-center sm:p-6 bg-[#081E42]/60 backdrop-blur-xs overscroll-contain"
      onClick={onClose}
      role="presentation"
    >
      <div
        className="relative w-full max-w-2xl bg-[#F7F9FC] rounded-t-[28px] sm:rounded-[28px] shadow-[0_24px_60px_-14px_rgba(13,43,91,0.35)] border border-[#DCE5F2] overflow-hidden flex flex-col max-h-[92dvh] sm:max-h-[86vh]"
        role="dialog"
        aria-modal="true"
        aria-labelledby="filter-modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sm:hidden pt-2.5 pb-1 flex justify-center bg-white">
          <div className="w-10 h-1 rounded-full bg-[#CBD5E1]" />
        </div>

        <div className="px-5 py-3.5 sm:py-4 border-b border-[#E3EAF5] flex items-center justify-between bg-white shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-2xl bg-[#E7F0FD] text-[#1565F6] flex items-center justify-center shrink-0">
              <SlidersHorizontal className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 id="filter-modal-title" className="text-base font-extrabold text-[#0B1A33] tracking-tight truncate">
                  {t('immo_filter_modal_title', 'Filtres de recherche immobilière')}
                </h2>
                {countActiveDraft > 0 && (
                  <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-[#E7F0FD] text-[#1565F6] tabular-nums shrink-0">
                    {countActiveDraft}
                  </span>
                )}
              </div>
              <p className="text-xs text-[#52637A] truncate">
                {t('immo_filter_modal_subtitle', 'Affinez rapidement vos résultats')}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-[#EDF2FA] hover:bg-[#DDE6F4] text-[#475870] hover:text-[#0B1A33] flex items-center justify-center transition-colors cursor-pointer shrink-0"
            aria-label={t('immo_filter_close_aria', 'Fermer la fenêtre des filtres')}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 sm:p-5 overflow-y-auto space-y-4 flex-1">
          <div className="bg-white rounded-[22px] p-4 sm:p-5 border border-[#E3EAF5] shadow-[0_6px_18px_-10px_rgba(13,43,91,0.10)]">
            <TransactionTypeFilter
              value={draftFilters.listingType}
              onChange={(type) => setDraftFilters((prev) => ({ ...prev, listingType: type }))}
            />
          </div>

          <div className="bg-white rounded-[22px] p-4 sm:p-5 border border-[#E3EAF5] shadow-[0_6px_18px_-10px_rgba(13,43,91,0.10)]">
            <LocationFilterSelects
              wilaya={draftFilters.wilaya}
              daira={draftFilters.daira}
              commune={draftFilters.commune}
              onWilayaChange={(w) =>
                setDraftFilters((prev) => ({ ...prev, wilaya: w, daira: undefined, commune: undefined }))
              }
              onDairaChange={(d) =>
                setDraftFilters((prev) => ({ ...prev, daira: d, commune: undefined }))
              }
              onCommuneChange={(c) => setDraftFilters((prev) => ({ ...prev, commune: c }))}
              idPrefix="modal-loc"
            />
          </div>

          <div className="bg-white rounded-[22px] p-4 sm:p-5 border border-[#E3EAF5] shadow-[0_6px_18px_-10px_rgba(13,43,91,0.10)]">
            <PriceRangeFilter
              minPrice={draftFilters.minPrice}
              maxPrice={draftFilters.maxPrice}
              listingType={draftFilters.listingType}
              onChange={(min, max) => setDraftFilters((prev) => ({ ...prev, minPrice: min, maxPrice: max }))}
              idPrefix="modal-price"
            />
          </div>

          <div className="bg-white rounded-[22px] p-4 sm:p-5 border border-[#E3EAF5] shadow-[0_6px_18px_-10px_rgba(13,43,91,0.10)]">
            <PropertySpecsFilter
              propertyType={draftFilters.propertyType}
              minRooms={draftFilters.minRooms}
              minArea={draftFilters.minArea}
              onPropertyTypeChange={(pt) => setDraftFilters((prev) => ({ ...prev, propertyType: pt }))}
              onMinRoomsChange={(mr) => setDraftFilters((prev) => ({ ...prev, minRooms: mr }))}
              onMinAreaChange={(ma) => setDraftFilters((prev) => ({ ...prev, minArea: ma }))}
            />
          </div>

          <div className="bg-white rounded-[22px] p-4 sm:p-5 border border-[#E3EAF5] shadow-[0_6px_18px_-10px_rgba(13,43,91,0.10)]">
            <LegalPapersFilter
              hasActeNotarie={draftFilters.hasActeNotarie}
              hasLivretFoncier={draftFilters.hasLivretFoncier}
              legalPaperType={draftFilters.legalPaperType}
              onToggleActeNotarie={(chk) =>
                setDraftFilters((prev) => ({ ...prev, hasActeNotarie: chk ? true : undefined }))
              }
              onToggleLivretFoncier={(chk) =>
                setDraftFilters((prev) => ({ ...prev, hasLivretFoncier: chk ? true : undefined }))
              }
              onSelectLegalPaper={(paper) => setDraftFilters((prev) => ({ ...prev, legalPaperType: paper }))}
            />
          </div>

          <div className="bg-white rounded-[22px] p-4 sm:p-5 border border-[#E3EAF5] shadow-[0_6px_18px_-10px_rgba(13,43,91,0.10)] space-y-2.5">
            <label htmlFor="modal-sort-select" className="text-xs font-bold text-[#0B1A33] block">
              {t('immo_filter_sort_order', 'Trier les annonces par')}
            </label>
            <select
              id="modal-sort-select"
              value={draftFilters.sort || 'recent'}
              onChange={(e) => setDraftFilters({ ...draftFilters, sort: e.target.value as PropertySortOption })}
              className="w-full bg-[#F7F9FC] border border-[#DDE6F4] text-[#0B1A33] text-xs font-semibold rounded-2xl px-3.5 py-2.5 min-h-[42px] focus:bg-white focus:outline-none focus:border-[#1565F6] cursor-pointer transition-colors"
            >
              <option value="recent">{t('immo_filter_sort_recent', 'Plus récentes')}</option>
              <option value="price_asc">{t('immo_filter_sort_price_asc', 'Prix croissant (DA)')}</option>
              <option value="price_desc">{t('immo_filter_sort_price_desc', 'Prix décroissant (DA)')}</option>
              <option value="popularity">{t('immo_filter_sort_popularity', 'Plus consultées')}</option>
            </select>
          </div>
        </div>

        <div className="px-5 py-3.5 sm:py-4 border-t border-[#E3EAF5] bg-white flex items-center justify-between gap-3 shrink-0">
          <button
            type="button"
            onClick={handleResetDraft}
            className="px-4 py-2.5 text-xs font-bold text-[#475870] hover:text-[#0B1A33] bg-[#EDF2FA] hover:bg-[#DDE6F4] flex items-center gap-1.5 cursor-pointer rounded-full transition-colors min-h-[42px]"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{t('immo_filter_reset', 'Réinitialiser')}</span>
          </button>

          <button
            type="button"
            onClick={handleApply}
            className="bg-[#0D2B5B] hover:bg-[#133875] text-white shadow-[0_10px_22px_-6px_rgba(13,43,91,0.38)] px-6 py-2.5 rounded-full text-xs font-bold active:scale-[0.97] transition-[background-color,transform] flex items-center gap-2 cursor-pointer min-h-[42px]"
          >
            <Check className="w-4 h-4 text-white stroke-[2.5]" />
            <span className="tabular-nums">
              {t('immo_filter_apply', 'Appliquer les filtres')}
              {countActiveDraft > 0 ? ` (${countActiveDraft})` : ''}
            </span>
          </button>
        </div>
      </div>
    </div>
  );

  const isTest = typeof process !== 'undefined' && process.env.NODE_ENV === 'test';
  const shouldPortal = usePortal !== undefined ? usePortal : !isTest && typeof document !== 'undefined';

  if (shouldPortal && typeof document !== 'undefined') {
    return createPortal(modalContent, portalContainer ?? document.body);
  }

  return modalContent;
};
