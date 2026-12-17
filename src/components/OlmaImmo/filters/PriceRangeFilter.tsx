import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Banknote, AlertCircle } from 'lucide-react';
import { ListingType } from '../../../types/realEstate';
import { OlmaInput } from '../primitives/OlmaInput';

interface PriceRangeFilterProps {
  minPrice?: number;
  maxPrice?: number;
  listingType?: ListingType;
  onChange: (min: number | undefined, max: number | undefined) => void;
  idPrefix?: string;
}

export const PriceRangeFilter: React.FC<PriceRangeFilterProps> = ({
  minPrice,
  maxPrice,
  listingType = 'sale',
  onChange,
  idPrefix = 'price',
}) => {
  const { t, i18n } = useTranslation();
  const isAr = i18n.language?.startsWith('ar');
  const currency = t('immo_currency_da', 'DA');

  const [localMin, setLocalMin] = useState<string>(minPrice ? String(minPrice) : '');
  const [localMax, setLocalMax] = useState<string>(maxPrice ? String(maxPrice) : '');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLocalMin(minPrice ? String(minPrice) : '');
    setLocalMax(maxPrice ? String(maxPrice) : '');
    if (minPrice !== undefined && maxPrice !== undefined && minPrice > maxPrice) {
      setError(
        t('immo_filter_err_min_gt_max', 'Le prix minimum ne peut pas dépasser le prix maximum')
      );
    } else {
      setError(null);
    }
  }, [minPrice, maxPrice, t]);

  const validateAndPropagate = (minStr: string, maxStr: string) => {
    const minVal = minStr.trim() === '' ? undefined : Number(minStr);
    const maxVal = maxStr.trim() === '' ? undefined : Number(maxStr);

    if (minVal !== undefined && (isNaN(minVal) || minVal < 0)) {
      setError(t('immo_filter_err_min_invalid', 'Le prix minimum doit être un montant valide'));
      return;
    }
    if (maxVal !== undefined && (isNaN(maxVal) || maxVal < 0)) {
      setError(t('immo_filter_err_max_invalid', 'Le prix maximum doit être un montant valide'));
      return;
    }
    if (minVal !== undefined && maxVal !== undefined && minVal > maxVal) {
      setError(
        t('immo_filter_err_min_gt_max', 'Le prix minimum ne peut pas dépasser le prix maximum')
      );
      return;
    }

    setError(null);
    onChange(minVal, maxVal);
  };

  const handleMinChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value.replace(/\D/g, '');
    setLocalMin(val);
    validateAndPropagate(val, localMax);
  };

  const handleMaxChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value.replace(/\D/g, '');
    setLocalMax(val);
    validateAndPropagate(localMin, val);
  };

  const periodLabel =
    listingType === 'rent_short'
      ? t('immo_filter_period_night', 'par nuit')
      : listingType === 'rent_long'
      ? t('immo_filter_period_month', 'par mois')
      : t('immo_filter_period_sale', 'vente');

  const getCentimesHelper = (daStr: string) => {
    const val = Number(daStr);
    if (!val || isNaN(val) || val <= 0) return null;
    const millionsCentimes = val / 10000;
    if (millionsCentimes >= 1000) {
      const milliards = (millionsCentimes / 1000).toFixed(millionsCentimes % 1000 === 0 ? 0 : 2);
      return isAr
        ? `≈ ${milliards} مليار سنتيم`
        : `≈ ${milliards} Milliard${Number(milliards) > 1 ? 's' : ''} cts`;
    }
    return isAr
      ? `≈ ${Math.round(millionsCentimes).toLocaleString('fr-FR')} مليون سنتيم`
      : `≈ ${Math.round(millionsCentimes).toLocaleString('fr-FR')} Millions cts`;
  };

  const presets =
    listingType === 'rent_long'
      ? [
          { label: isAr ? `أقل من 50K ${currency}` : '< 50K', min: undefined, max: 50000 },
          { label: '50K – 100K', min: 50000, max: 100000 },
          { label: '100K – 200K', min: 100000, max: 200000 },
          { label: isAr ? `أكثر من 200K ${currency}` : '> 200K', min: 200000, max: undefined },
        ]
      : listingType === 'rent_short'
      ? [
          { label: isAr ? `أقل من 8K ${t('immo_period_night', '/ nuit')}` : '< 8K / nuit', min: undefined, max: 8000 },
          { label: '8K – 15K', min: 8000, max: 15000 },
          { label: '15K – 30K', min: 15000, max: 30000 },
          { label: isAr ? `أكثر من 30K ${t('immo_period_night', '/ nuit')}` : '> 30K / nuit', min: 30000, max: undefined },
        ]
      : [
          { label: isAr ? `أقل من 15M ${currency}` : '< 15M DA', min: undefined, max: 15000000 },
          { label: '15M – 35M', min: 15000000, max: 35000000 },
          { label: '35M – 60M', min: 35000000, max: 60000000 },
          { label: isAr ? `أكثر من 60M ${currency}` : '> 60M DA', min: 60000000, max: undefined },
        ];

  const handleApplyPreset = (min?: number, max?: number) => {
    const minStr = min !== undefined ? String(min) : '';
    const maxStr = max !== undefined ? String(max) : '';
    setLocalMin(minStr);
    setLocalMax(maxStr);
    validateAndPropagate(minStr, maxStr);
  };

  return (
    <div className="space-y-3 w-full">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <span className="text-xs font-bold text-[#0B1A33] flex items-center gap-1.5">
          <Banknote className="w-4 h-4 text-[#1565F6]" />
          <span>
            {t('immo_filter_budget_title', 'Budget en DA')} ({periodLabel})
          </span>
        </span>
        {error && (
          <span className="text-[11px] font-semibold text-rose-600 flex items-center gap-1">
            <AlertCircle className="w-3.5 h-3.5" />
            {error}
          </span>
        )}
      </div>

      <div className="flex flex-wrap gap-1.5">
        {presets.map((preset) => {
          const isSelected =
            (preset.min === undefined ? !localMin : localMin === String(preset.min)) &&
            (preset.max === undefined ? !localMax : localMax === String(preset.max));
          return (
            <button
              key={preset.label}
              type="button"
              onClick={() =>
                isSelected ? handleApplyPreset(undefined, undefined) : handleApplyPreset(preset.min, preset.max)
              }
              className={`px-3 py-1.5 rounded-full text-[11px] font-bold transition-colors border cursor-pointer tabular-nums ${
                isSelected
                  ? 'olma-soft-active-pill border-[#1565F6] text-[#1565F6]'
                  : 'bg-[#F7F9FC] text-[#475870] border-[#DDE6F4] hover:bg-white hover:border-[#B8CBE6]'
              }`}
            >
              {preset.label}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <OlmaInput
            id={`${idPrefix}-min`}
            label={t('immo_filter_min', 'Minimum')}
            placeholder="0"
            value={localMin}
            onChange={handleMinChange}
            size="md"
            radius="2xl"
            fullWidth
            rightIcon={<span className="text-[11px] font-bold text-[#52637A]">{currency}</span>}
            error={error && localMin && localMax && Number(localMin) > Number(localMax) ? error : undefined}
          />
          {localMin && getCentimesHelper(localMin) && (
            <p className="text-[10px] font-medium text-[#1565F6] mt-1 px-1 tabular-nums">
              {getCentimesHelper(localMin)}
            </p>
          )}
        </div>
        <div>
          <OlmaInput
            id={`${idPrefix}-max`}
            label={t('immo_filter_max', 'Maximum')}
            placeholder={t('immo_filter_unlimited', 'Illimité')}
            value={localMax}
            onChange={handleMaxChange}
            size="md"
            radius="2xl"
            fullWidth
            rightIcon={<span className="text-[11px] font-bold text-[#52637A]">{currency}</span>}
          />
          {localMax && getCentimesHelper(localMax) && (
            <p className="text-[10px] font-medium text-[#1565F6] mt-1 px-1 tabular-nums">
              {getCentimesHelper(localMax)}
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
