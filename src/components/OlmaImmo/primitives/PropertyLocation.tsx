import React from 'react';
import { MapPin } from 'lucide-react';
import { findDairaForCommuneIfLoaded } from '../../../data/algerianCommunesLazy';

export type PropertyLocationSize = 'xs' | 'sm' | 'md' | 'lg';
export type PropertyLocationVariant = 'default' | 'muted' | 'light' | 'pill';

export interface PropertyLocationProps {
  daira?: string;
  commune?: string;
  wilaya?: string;
  address?: string;
  showAddress?: boolean;
  showDaira?: boolean;
  size?: PropertyLocationSize;
  variant?: PropertyLocationVariant;
  className?: string;
  id?: string;
}

const sizeConfig: Record<PropertyLocationSize, { text: string; icon: string; gap: string }> = {
  xs: { text: 'text-[11px] font-medium', icon: 'w-3 h-3', gap: 'gap-1' },
  sm: { text: 'text-xs font-medium', icon: 'w-3.5 h-3.5', gap: 'gap-1.5' },
  md: { text: 'text-sm font-medium', icon: 'w-4 h-4', gap: 'gap-1.5' },
  lg: { text: 'text-base font-semibold', icon: 'w-4.5 h-4.5', gap: 'gap-2' },
};

export const PropertyLocation: React.FC<PropertyLocationProps> = ({
  daira,
  commune,
  wilaya,
  address,
  showAddress = false,
  showDaira = true,
  size = 'sm',
  variant = 'default',
  className = '',
  id,
}) => {
  const sz = sizeConfig[size] || sizeConfig.sm;

  const resolvedDaira = React.useMemo(() => {
    if (daira) return daira;
    if (wilaya && commune) return findDairaForCommuneIfLoaded(wilaya, commune) || undefined;
    return undefined;
  }, [daira, wilaya, commune]);

  const locationText = React.useMemo(() => {
    if (commune && wilaya) {
      if (showDaira && resolvedDaira && resolvedDaira.toLowerCase() !== commune.toLowerCase()) {
        return `${commune} (Daïra de ${resolvedDaira}), Wilaya de ${wilaya}`;
      }
      return `${commune}, Wilaya de ${wilaya}`;
    }
    if (commune) return commune;
    if (wilaya) return `Wilaya de ${wilaya}`;
    return 'Algérie';
  }, [commune, wilaya, showDaira, resolvedDaira]);

  let containerStyles = `inline-flex items-center ${sz.gap} ${sz.text} ${className}`;
  let iconStyles = `${sz.icon} shrink-0`;

  switch (variant) {
    case 'muted':
      containerStyles += ' text-[#52637A]';
      iconStyles += ' text-[#64748B]';
      break;
    case 'light':
      containerStyles += ' text-slate-200';
      iconStyles += ' text-[#93C5FD]';
      break;
    case 'pill':
      containerStyles += ' px-2.5 py-1 rounded-full bg-[#EDF2FA] text-[#0B1A33] border border-[#DDE6F4]';
      iconStyles += ' text-[#1565F6]';
      break;
    case 'default':
    default:
      containerStyles += ' text-[#475870]';
      iconStyles += ' text-[#1565F6]';
      break;
  }

  return (
    <div id={id} className={containerStyles} title={`${locationText}${address && showAddress ? ` (${address})` : ''}`}>
      <MapPin className={iconStyles} aria-hidden="true" />
      <span className="line-clamp-1 truncate">{locationText}</span>
      {showAddress && address && (
        <span className="text-stone-400 font-normal truncate hidden sm:inline">
          ({address})
        </span>
      )}
    </div>
  );
};
