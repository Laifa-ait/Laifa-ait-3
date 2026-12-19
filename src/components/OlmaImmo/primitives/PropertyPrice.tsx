import React from 'react';

export type PropertyPriceSize = 'sm' | 'md' | 'lg' | 'xl' | '2xl';
export type PropertyPriceVariant = 'default' | 'mineral' | 'light' | 'accent' | 'muted';

export interface PropertyPriceProps {
  price: number;
  period?: 'night' | 'month' | 'day' | 'year' | 'total' | string;
  listingType?: 'sale' | 'rent_long' | 'rent_short' | string;
  isNegotiable?: boolean;
  size?: PropertyPriceSize;
  variant?: PropertyPriceVariant;
  showPeriodLabel?: boolean;
  showNegotiableBadge?: boolean;
  className?: string;
  id?: string;
}

const sizeClasses: Record<PropertyPriceSize, { amount: string; currency: string; period: string }> = {
  sm: {
    amount: 'text-sm font-bold',
    currency: 'text-xs font-semibold ms-1',
    period: 'text-[11px] font-normal ms-0.5',
  },
  md: {
    amount: 'text-base font-extrabold',
    currency: 'text-xs font-bold ms-1',
    period: 'text-xs font-medium ms-1',
  },
  lg: {
    amount: 'text-xl font-black sm:text-2xl',
    currency: 'text-xs font-bold ms-1 sm:text-sm',
    period: 'text-xs font-medium ms-1 text-stone-500',
  },
  xl: {
    amount: 'text-2xl font-black sm:text-3xl',
    currency: 'text-sm font-bold ms-1.5',
    period: 'text-xs font-medium ms-1.5',
  },
  '2xl': {
    amount: 'text-3xl font-black sm:text-4xl',
    currency: 'text-base font-bold ms-1.5',
    period: 'text-xs sm:text-sm font-medium ms-1.5',
  },
};

const variantClasses: Record<PropertyPriceVariant, { amount: string; currency: string; period: string }> = {
  default: {
    amount: 'text-[#1565F6]',
    currency: 'text-[#1565F6]',
    period: 'text-[#52637A]',
  },
  mineral: {
    amount: 'text-[#0B1A33]',
    currency: 'text-[#1565F6]',
    period: 'text-[#52637A]',
  },
  light: {
    amount: 'text-white',
    currency: 'text-[#93C5FD]',
    period: 'text-slate-200',
  },
  accent: {
    amount: 'text-[#1565F6]',
    currency: 'text-[#1565F6]',
    period: 'text-[#475870]',
  },
  muted: {
    amount: 'text-[#33465E]',
    currency: 'text-[#52637A]',
    period: 'text-[#64748B]',
  },
};

export const PropertyPrice: React.FC<PropertyPriceProps> = ({
  price,
  period,
  listingType,
  isNegotiable,
  size = 'md',
  variant = 'default',
  showPeriodLabel = true,
  showNegotiableBadge = false,
  className = '',
  id,
}) => {
  const formattedAmount = React.useMemo(() => {
    if (typeof price !== 'number' || isNaN(price)) return '0';
    return new Intl.NumberFormat('fr-DZ', { maximumFractionDigits: 0 }).format(price);
  }, [price]);

  const resolvedPeriodLabel = React.useMemo(() => {
    if (!showPeriodLabel) return '';
    if (period === 'night' || listingType === 'rent_short') return '/ nuit';
    if (period === 'month' || listingType === 'rent_long') return '/ mois';
    if (period === 'day') return '/ jour';
    if (period === 'year') return '/ an';
    return '';
  }, [period, listingType, showPeriodLabel]);

  const sz = sizeClasses[size] || sizeClasses.md;
  const vr = variantClasses[variant] || variantClasses.default;

  return (
    <div
      id={id}
      className={`inline-flex items-baseline flex-wrap tabular-nums ${className}`}
      aria-label={`${formattedAmount} Dinars Algériens${resolvedPeriodLabel ? ` ${resolvedPeriodLabel}` : ''}`}
    >
      <span className={`${sz.amount} ${vr.amount} tracking-tight`}>
        {formattedAmount}
      </span>
      <span className={`${sz.currency} ${vr.currency} uppercase`}>
        DA
      </span>
      {resolvedPeriodLabel && (
        <span className={`${sz.period} ${vr.period}`}>
          {resolvedPeriodLabel}
        </span>
      )}
      {showNegotiableBadge && isNegotiable && (
        <span className="ms-2 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-[#E7F0FD] text-[#1565F6] border border-[#CFE0FB]">
          Négociable
        </span>
      )}
    </div>
  );
};
