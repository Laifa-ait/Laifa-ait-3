import React from "react";
import { ThumbsUp, Star } from "lucide-react";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import { useTranslation } from "react-i18next";

export interface ProductComment {
  id?: string;
  stars?: number;
  rating?: number;
  comment?: string;
  text?: string;
  userName?: string;
  name?: string;
  createdAt?:
    | string
    | number
    | Date
    | { seconds: number; nanoseconds?: number; toDate?: () => Date };
  [key: string]: unknown;
}

interface ProductReviewItemProps {
  comment: ProductComment;
  renderStars?: (rating: number) => React.ReactNode;
}

export const ProductReviewItem: React.FC<ProductReviewItemProps> = ({
  comment,
  renderStars,
}) => {
  const { t } = useTranslation();

  const getMaskedName = (name?: string) => {
    if (!name) return "Client Olmart";
    const parts = name.trim().split(" ");
    if (parts.length === 1) return parts[0];
    return `${parts[0]} ${parts[parts.length - 1].charAt(0)}.`;
  };

  const formatDate = (dateVal?: unknown) => {
    if (!dateVal) return "Récemment";
    try {
      if (
        typeof dateVal === "object" &&
        dateVal !== null &&
        "toDate" in dateVal &&
        typeof (dateVal as { toDate: () => Date }).toDate === "function"
      ) {
        return format((dateVal as { toDate: () => Date }).toDate(), "d MMMM yyyy", {
          locale: fr,
        });
      }
      return format(new Date(dateVal as string | number | Date), "d MMMM yyyy", {
        locale: fr,
      });
    } catch {
      return "Récemment";
    }
  };

  const ratingScore = Number(comment.stars ?? comment.rating ?? 5);

  const defaultRenderStars = (score: number) => (
    <div className="flex gap-0.5">
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          className={`w-3.5 h-3.5 ${
            star <= Math.round(score)
              ? "fill-[#C89B3C] text-[#C89B3C]"
              : "fill-[#E7E3DC] text-[#E7E3DC]"
          }`}
        />
      ))}
    </div>
  );

  return (
    <div className="border-b border-[#F0EDE7] pb-4 last:border-0 last:pb-0">
      <div className="flex justify-between items-start mb-2">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-[#FAF8F5] border border-[#E7E3DC] flex items-center justify-center text-[#141414] font-bold text-xs">
            {comment.name
              ? comment.name.charAt(0).toUpperCase()
              : comment.userName
              ? comment.userName.charAt(0).toUpperCase()
              : "C"}
          </div>
          <div>
            <div className="font-bold text-[#141414] text-sm">
              {getMaskedName(comment.name || comment.userName)}
            </div>
            <div className="text-xs text-[#63605B] flex items-center gap-2 mt-0.5">
              <span>
                {t("product.verified_buyer", { defaultValue: "Acheteur vérifié" })}
              </span>
              <span className="w-1 h-1 rounded-full bg-[#C8C3BA]" />
              <span>{formatDate(comment.createdAt)}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="mb-2">
        {renderStars ? renderStars(ratingScore) : defaultRenderStars(ratingScore)}
      </div>

      <p className="text-[#4A4742] text-sm leading-relaxed mb-2.5">
        {comment.text || comment.comment || ""}
      </p>

      <div className="flex items-center gap-4 text-xs text-[#63605B] font-medium">
        <button
          type="button"
          className="flex items-center gap-1.5 hover:text-[#141414] transition-colors cursor-pointer border-none bg-transparent p-0"
        >
          <ThumbsUp className="w-3.5 h-3.5" />
          <span>{t("product.helpful", { defaultValue: "Utile" })}</span>
        </button>
      </div>
    </div>
  );
};
