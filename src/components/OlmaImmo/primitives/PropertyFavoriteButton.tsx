import React from 'react';
import { Heart } from 'lucide-react';

export type PropertyFavoriteButtonSize = 'sm' | 'md' | 'lg';
export type PropertyFavoriteButtonVariant = 'glass' | 'soft-glass' | 'solid' | 'subtle';

export interface PropertyFavoriteButtonProps {
  isFav: boolean;
  onClick: (e: React.MouseEvent<HTMLButtonElement>) => void;
  size?: PropertyFavoriteButtonSize;
  variant?: PropertyFavoriteButtonVariant;
  stopPropagation?: boolean;
  className?: string;
  id?: string;
}

const sizeClasses: Record<PropertyFavoriteButtonSize, { button: string; icon: string }> = {
  sm: { button: 'w-8 h-8 rounded-full', icon: 'w-4 h-4' },
  md: { button: 'w-10 h-10 rounded-full', icon: 'w-[19px] h-[19px]' },
  lg: { button: 'w-11 h-11 rounded-2xl', icon: 'w-5 h-5' },
};

export const PropertyFavoriteButton: React.FC<PropertyFavoriteButtonProps> = ({
  isFav,
  onClick,
  size = 'md',
  variant = 'glass',
  stopPropagation = true,
  className = '',
  id,
}) => {
  const sz = sizeClasses[size] || sizeClasses.md;

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (stopPropagation) {
      e.stopPropagation();
      e.preventDefault();
    }
    onClick(e);
  };

  let styleClasses = '';
  switch (variant) {
    case 'soft-glass':
      styleClasses = isFav
        ? 'bg-rose-500/90 hover:bg-rose-600 text-white border border-white/55 shadow-[0_6px_16px_rgba(225,29,72,0.32)]'
        : 'bg-white/30 hover:bg-white/45 text-white backdrop-blur-md border border-white/65 shadow-[0_6px_18px_rgba(13,43,91,0.22)]';
      break;
    case 'glass':
      styleClasses = isFav
        ? 'bg-rose-500/90 text-white shadow-md hover:bg-rose-600 border border-rose-400/50'
        : 'bg-black/35 hover:bg-black/55 text-white backdrop-blur-md border border-white/20 shadow-xs';
      break;
    case 'solid':
      styleClasses = isFav
        ? 'bg-rose-50 text-rose-600 border border-rose-200 shadow-xs hover:bg-rose-100'
        : 'bg-white text-stone-700 hover:bg-[#FAF8F5] border border-[#E8E2D4] shadow-xs';
      break;
    case 'subtle':
      styleClasses = isFav
        ? 'text-rose-600 hover:bg-rose-50'
        : 'text-stone-500 hover:text-stone-800 hover:bg-stone-100';
      break;
  }

  return (
    <button
      id={id}
      type="button"
      onClick={handleClick}
      aria-label={isFav ? 'Retirer des favoris' : 'Ajouter aux favoris'}
      aria-pressed={isFav}
      className={`inline-flex items-center justify-center transition-[transform,background-color,box-shadow,border-color] duration-200 cursor-pointer active:scale-90 hover:scale-105 ${sz.button} ${styleClasses} ${className}`}
    >
      <Heart
        className={`${sz.icon} stroke-[1.9] transition-transform duration-150 ${isFav ? 'fill-current scale-110' : ''}`}
        aria-hidden="true"
      />
    </button>
  );
};
