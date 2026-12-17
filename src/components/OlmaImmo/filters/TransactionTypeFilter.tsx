import React from 'react';
import { Tag, Key, Calendar } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { ListingType } from '../../../types/realEstate';

interface TransactionTypeFilterProps {
  value?: ListingType;
  onChange: (type: ListingType | undefined) => void;
}

const TRANSACTION_TYPES: Array<{
  type: ListingType;
  key: string;
  defaultLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { type: 'sale', key: 'immo_buy', defaultLabel: 'Acheter', icon: Tag },
  { type: 'rent_long', key: 'immo_rent', defaultLabel: 'Louer', icon: Key },
  { type: 'rent_short', key: 'immo_short_stay', defaultLabel: 'Séjour', icon: Calendar },
];

export const TransactionTypeFilter: React.FC<TransactionTypeFilterProps> = ({
  value,
  onChange,
}) => {
  const { t } = useTranslation();

  return (
    <div className="space-y-3">
      <span className="text-xs font-bold text-[#0B1A33] flex items-center gap-1.5">
        <Tag className="w-3.5 h-3.5 text-[#1565F6]" />
        <span>{t('immo_transaction_type', 'Type de transaction')}</span>
      </span>
      <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label={t('immo_transaction_type', 'Type de transaction')}>
        {TRANSACTION_TYPES.map((item) => {
          const Icon = item.icon;
          const isSelected = value === item.type;
          return (
            <button
              key={item.type}
              type="button"
              role="radio"
              aria-checked={isSelected}
              onClick={() => onChange(isSelected ? undefined : item.type)}
              className={`py-2.5 px-3 rounded-2xl text-xs font-bold transition-colors border cursor-pointer flex items-center justify-center gap-1.5 min-h-[42px] ${
                isSelected
                  ? 'olma-soft-active-pill border-[#1565F6] text-[#1565F6]'
                  : 'bg-[#F7F9FC] text-[#33465E] border-[#DDE6F4] hover:bg-white hover:border-[#B8CBE6]'
              }`}
            >
              <Icon className={`w-3.5 h-3.5 shrink-0 ${isSelected ? 'text-[#1565F6]' : 'text-[#52637A]'}`} />
              <span>{t(item.key, item.defaultLabel)}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
