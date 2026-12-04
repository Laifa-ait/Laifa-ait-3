import React, { useMemo } from "react";
import { Star, MessageSquare } from "lucide-react";
import { useTranslation } from "react-i18next";
import { ProductReviewItem, ProductComment } from "./ProductReviewItem";

interface ReviewsProps {
  comments: ProductComment[];
  stats?: {
    reviewCount: number;
    averageRating: number;
    totalRatingSum: number;
  };
}

export const ProductReviews: React.FC<ReviewsProps> = ({ comments, stats }) => {
  const { t } = useTranslation();
  const [filterStar, setFilterStar] = React.useState<number | null>(null);

  const aggregatedStats = useMemo(() => {
    if (stats && typeof stats.reviewCount === "number" && stats.reviewCount > 0) {
      return {
        average: Number(stats.averageRating) || 0,
        count: Number(stats.reviewCount) || 0,
      };
    }
    if (comments && comments.length > 0) {
      const sum = comments.reduce((acc, c) => acc + (c.stars ?? c.rating ?? 0), 0);
      return {
        average: sum / comments.length,
        count: comments.length,
      };
    }
    return { average: 0, count: 0 };
  }, [stats, comments]);

  const filteredComments = useMemo(() => {
    if (!filterStar) return comments;
    return comments.filter((c) => Math.round(c.stars ?? c.rating ?? 0) === filterStar);
  }, [comments, filterStar]);

  const hasReviews = aggregatedStats.count > 0;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-base sm:text-lg font-extrabold text-[#141414] tracking-tight">
          {t("product.reviews_title", { defaultValue: "Avis clients" })}
          {hasReviews ? (
            <span className="text-[#63605B] font-semibold ms-1.5 tabular-nums">
              ({aggregatedStats.count})
            </span>
          ) : null}
        </h2>
      </div>

      {hasReviews ? (
        <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-[#FAF8F5] border border-[#E7E3DC]">
          <div className="flex items-center gap-2">
            <Star className="w-5 h-5 fill-[#C89B3C] text-[#C89B3C] shrink-0" />
            <span className="text-2xl font-black text-[#141414] tabular-nums">
              {aggregatedStats.average.toFixed(1)}
            </span>
            <span className="text-xs text-[#63605B] font-medium tabular-nums">
              / 5 · {aggregatedStats.count}{" "}
              {t("product.reviews_count", { defaultValue: "avis" })}
            </span>
          </div>

          <div className="flex gap-1.5">
            {[5, 4, 3, 2, 1].map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setFilterStar(filterStar === s ? null : s)}
                className={`h-8 px-2.5 rounded-lg text-xs font-bold transition-all cursor-pointer border tabular-nums ${
                  filterStar === s
                    ? "bg-[#141414] text-white border-[#141414]"
                    : "bg-white text-[#63605B] border-[#E7E3DC] hover:border-[#141414]/40 hover:text-[#141414]"
                }`}
              >
                {s}★
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="py-7 px-4 rounded-2xl bg-[#FAF8F5] border border-[#E7E3DC] text-center space-y-1.5">
          <div className="w-10 h-10 rounded-xl bg-white border border-[#E7E3DC] flex items-center justify-center mx-auto mb-2.5">
            <MessageSquare className="w-4.5 h-4.5 text-[#8C8881]" strokeWidth={1.75} />
          </div>
          <p className="text-sm font-bold text-[#141414]">
            {t("product.no_reviews_title", { defaultValue: "Aucun avis pour le moment" })}
          </p>
          <p className="text-xs text-[#63605B] max-w-sm mx-auto">
            {t("product.no_reviews_desc", {
              defaultValue:
                "Soyez le premier à partager votre expérience après votre commande.",
            })}
          </p>
        </div>
      )}

      {hasReviews && filteredComments.length > 0 && (
        <div className="space-y-4 pt-1">
          {filteredComments.map((comment) => (
            <ProductReviewItem
              key={comment.id}
              comment={comment}
              renderStars={(score) => (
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
              )}
            />
          ))}
        </div>
      )}
    </div>
  );
};
