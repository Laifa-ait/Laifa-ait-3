import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { CategoryCardData, getCategoryTheme } from "./categoryThemes";

export type { CategoryCardData };

interface CategoryCardProps {
  card: CategoryCardData;
  index: number;
  isGridMode?: boolean;
  isFavorite?: boolean;
  onSelect: (key: string) => void;
}

export const CategoryCard: React.FC<CategoryCardProps> = ({
  card,
  index,
  isGridMode = false,
  isFavorite = false,
  onSelect,
}) => {
  const { t } = useTranslation();
  const theme = getCategoryTheme(card.key, index);
  const [imgError, setImgError] = useState(false);

  const displayTitle = card.title
    ? t(card.title, card.title)
    : t(theme.titleKey, theme.defaultTitle);

  const hasCustomPhoto =
    Boolean(card.image) &&
    (card.image as string).trim().length > 0 &&
    !(card.image as string).includes("placeholder") &&
    !(card.image as string).includes("category.svg");

  const showPhoto = hasCustomPhoto && !imgError;
  const CategoryIcon = theme.icon;

  return (
    <button
      type="button"
      onClick={() => onSelect(card.key)}
      className={`group relative flex flex-col items-center justify-start gap-1.5 sm:gap-2 p-2 sm:p-3 rounded-xl sm:rounded-2xl border text-center cursor-pointer select-none transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D91E49] focus-visible:ring-offset-1 ${
        isFavorite
          ? "bg-[#FFF1F3] border-[#FECDD3] hover:border-[#D91E49]/50"
          : "bg-white border-[#E5E9F0] hover:border-[#FECDD3] hover:bg-[#FFF1F3]/40"
      } shadow-[0_1px_3px_rgba(31,41,55,0.05)] hover:shadow-[0_6px_16px_rgba(31,41,55,0.07)] hover:-translate-y-0.5 ${
        isGridMode
          ? "w-full"
          : "w-[100px] sm:w-[144px] md:w-[156px] shrink-0 snap-start touch-pan-x"
      }`}
    >
      {isFavorite && (
        <span
          aria-hidden="true"
          className="absolute top-1.5 end-1.5 w-1.5 h-1.5 rounded-full bg-[#D91E49]"
        />
      )}

      <div
        className={`relative w-full aspect-square max-w-[64px] sm:max-w-[82px] rounded-xl overflow-hidden flex items-center justify-center transition-colors duration-200 ${
          showPhoto
            ? "bg-[#F0F2F6]"
            : isFavorite
            ? "bg-white border border-[#FECDD3]"
            : "bg-[#FFF1F3] group-hover:bg-[#FEE4E8]"
        }`}
      >
        {showPhoto ? (
          <img
            src={card.image}
            alt=""
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="w-full h-full object-cover object-center transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <CategoryIcon
            aria-hidden="true"
            className="w-6 h-6 sm:w-7 sm:h-7 text-[#D91E49] transition-transform duration-200 group-hover:scale-105"
          />
        )}
      </div>

      <span className="font-sans font-semibold text-[#1F2937] group-hover:text-[#D91E49] text-[11px] sm:text-[13px] leading-tight line-clamp-2 min-h-[2.4em] flex items-center justify-center transition-colors duration-150">
        {displayTitle}
      </span>
    </button>
  );
};
