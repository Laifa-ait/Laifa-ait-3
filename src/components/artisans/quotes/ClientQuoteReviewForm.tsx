import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import toast from "react-hot-toast";
import { Star } from "lucide-react";
import { addArtisanReview } from "../../../services/artisan.api";
import { useAuth } from "../../../context/AuthContext";
import { ARTISAN_UI } from "../design/artisanTheme";
import { localizeArtisanError } from "../../../utils/artisanI18n";

interface ClientQuoteReviewFormProps {
  artisanId: string;
  serviceTitle?: string;
  wilaya?: string;
  onSubmitted: () => void;
  onCancel: () => void;
}

export const ClientQuoteReviewForm: React.FC<ClientQuoteReviewFormProps> = ({
  artisanId,
  serviceTitle,
  wilaya,
  onSubmitted,
  onCancel,
}) => {
  const { t, i18n } = useTranslation();
  const { currentUser, user } = useAuth();
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!comment.trim()) {
      toast.error(t("oa.quotes.review_err_empty"));
      return;
    }
    setSubmitting(true);
    try {
      const res = await addArtisanReview(artisanId, {
        rating,
        comment: comment.trim(),
        userName: user?.displayName || currentUser?.displayName || t("oa.quotes.verified_client"),
        serviceTitle,
        wilaya,
      });
      if (!res.success) {
        toast.error(localizeArtisanError(res.error, i18n.language) || t("oa.quotes.review_err_publish"));
        return;
      }
      toast.success(t("oa.quotes.review_success"));
      onSubmitted();
    } catch (err) {
      toast.error(
        err instanceof Error
          ? localizeArtisanError(err.message, i18n.language)
          : t("oa.quotes.review_err_publish")
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="p-4 rounded-lg bg-[var(--oa-canvas)] border border-[var(--oa-border)] space-y-3"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-[var(--oa-ink)]">{t("oa.quotes.review_heading")}</span>
        <div className="flex items-center gap-0.5">
          {[1, 2, 3, 4, 5].map((star) => (
            <button
              key={star}
              type="button"
              onClick={() => setRating(star)}
              aria-label={t("oa.quotes.review_star_aria", { count: star })}
              className="p-0.5 cursor-pointer"
            >
              <Star
                className={`w-4 h-4 ${
                  star <= rating ? "fill-[var(--oa-gold)] text-[var(--oa-gold)]" : "text-[var(--oa-border-strong)]"
                }`}
              />
            </button>
          ))}
        </div>
      </div>

      <textarea
        rows={2}
        required
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        placeholder={t("oa.quotes.review_placeholder")}
        className="w-full p-2.5 rounded-lg bg-[var(--oa-surface)] border border-[var(--oa-border-strong)] text-xs text-[var(--oa-ink)] focus:outline-none focus:border-[var(--oa-accent)]"
      />

      <div className="flex justify-end gap-2">
        <button
          type="button"
          onClick={onCancel}
          className={`${ARTISAN_UI.secondaryBtn} h-8 px-3 text-xs`}
        >
          {t("oa.quotes.cancel_request")}
        </button>
        <button
          type="submit"
          disabled={submitting}
          className={`${ARTISAN_UI.primaryBtn} h-8 px-4 text-xs`}
        >
          {submitting ? t("oa.quotes.sending") : t("oa.quotes.review_publish")}
        </button>
      </div>
    </form>
  );
};
