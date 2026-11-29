import React, { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { Star, MessageSquare, Plus } from "lucide-react";
import { useTranslation } from "react-i18next";
import { ArtisanReview } from "../../../types/artisan";
import { addArtisanReview } from "../../../services/artisan.api";
import { useAuth } from "../../../context/AuthContext";
import { ARTISAN_UI } from "../design/artisanTheme";
import { buildArtisanAuthUrl } from "../../../utils/authRedirect";
import { formatArtisanDate } from "../../../utils/artisanI18n";

interface ArtisanReviewsSectionProps {
  artisanId: string;
  reviews: ArtisanReview[];
  rating?: number;
  reviewCount: number;
  onReviewAdded: () => Promise<void>;
}

export const ArtisanReviewsSection: React.FC<ArtisanReviewsSectionProps> = ({
  artisanId,
  reviews,
  reviewCount,
  onReviewAdded,
}) => {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const { currentUser, user } = useAuth();
  const [showAddForm, setShowAddForm] = useState(false);
  const [newRating, setNewRating] = useState(5);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleToggleForm = () => {
    if (!currentUser) {
      navigate(buildArtisanAuthUrl(`${location.pathname}${location.search}`, "login"));
      return;
    }
    setShowAddForm((prev) => !prev);
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) {
      navigate(buildArtisanAuthUrl(`${location.pathname}${location.search}`, "login"));
      return;
    }

    setSubmitting(true);
    try {
      const res = await addArtisanReview(artisanId, {
        rating: newRating,
        comment: comment.trim(),
        userName: user?.displayName || currentUser.displayName || t("oa.nav.client_olmart", "Client vérifié"),
      });
      if (!res.success) {
        toast.error(res.error || t("oa.detail.review_err", "Impossible de publier votre avis."));
        return;
      }
      toast.success(t("oa.detail.review_submitted", "Merci ! Votre avis a été publié."));
      setShowAddForm(false);
      setComment("");
      await onReviewAdded();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t("oa.detail.review_err", "Impossible de publier votre avis."));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-[var(--oa-surface)] rounded-xl p-6 sm:p-7 border border-[var(--oa-border)] shadow-[var(--oa-shadow-card)] space-y-5">
      <div className="flex items-center justify-between border-b border-[var(--oa-border)] pb-3">
        <div className="flex items-center gap-2">
          <MessageSquare className="w-4 h-4 text-[var(--oa-accent)]" />
          <h2 className="font-display text-xl font-semibold text-[var(--oa-ink)]">
            {t("oa.detail.reviews_heading", "Avis & Évaluations")} ({reviewCount || reviews.length})
          </h2>
        </div>
        <button
          type="button"
          onClick={handleToggleForm}
          className="text-xs font-semibold text-[var(--oa-accent)] hover:text-[var(--oa-accent-hover)] inline-flex items-center gap-1 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>{t("oa.detail.leave_review", "Laisser un avis")}</span>
        </button>
      </div>

      {showAddForm && (
        <form
          onSubmit={handleSubmitReview}
          className="p-4 rounded-xl bg-[var(--oa-canvas)] border border-[var(--oa-border)] space-y-3"
        >
          <div className="space-y-1">
            <label className="text-xs font-semibold text-[var(--oa-ink)]">
              {t("oa.detail.your_rating", "Votre note *")}
            </label>
            <div className="flex items-center gap-1">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  type="button"
                  key={star}
                  onClick={() => setNewRating(star)}
                  className="p-1 cursor-pointer"
                  aria-label={`${star} ${t("oa.detail.star_label", "étoile")}`}
                >
                  <Star
                    className={`w-5 h-5 ${
                      star <= newRating ? "fill-[var(--oa-gold)] text-[var(--oa-gold)]" : "text-[var(--oa-border-strong)]"
                    }`}
                  />
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-[var(--oa-ink)]">
              {t("oa.detail.your_comment", "Votre commentaire *")}
            </label>
            <textarea
              rows={2}
              required
              placeholder={t("oa.detail.comment_placeholder", "Qualité du travail, ponctualité, propreté du chantier...")}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              className="w-full p-2.5 rounded-lg bg-[var(--oa-surface)] border border-[var(--oa-border-strong)] text-xs font-medium text-[var(--oa-ink)] focus:outline-none focus:border-[var(--oa-accent)]"
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className={`${ARTISAN_UI.secondaryBtn} h-8 px-3.5 text-xs`}
            >
              {t("oa.detail.cancel", "Annuler")}
            </button>
            <button
              type="submit"
              disabled={submitting}
              className={`${ARTISAN_UI.primaryBtn} h-8 px-4 text-xs`}
            >
              {submitting
                ? t("oa.detail.publishing", "Publication...")
                : t("oa.detail.publish_my_review", "Publier mon avis")}
            </button>
          </div>
        </form>
      )}

      <div className="space-y-3">
        {reviews.length > 0 ? (
          reviews.map((rev) => (
            <div
              key={rev.id}
              className="p-4 rounded-xl bg-[var(--oa-canvas)] border border-[var(--oa-border)] space-y-1.5"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-xs text-[var(--oa-ink)]">{rev.clientName}</span>
                  <div className="flex text-[var(--oa-gold)]">
                    {Array.from({ length: rev.rating }).map((_, i) => (
                      <Star key={i} className="w-3 h-3 fill-[var(--oa-gold)]" />
                    ))}
                  </div>
                </div>
                <span className="text-[11px] text-[var(--oa-ink-muted)] tabular-nums">
                  {formatArtisanDate(rev.createdAt, i18n.language)}
                </span>
              </div>
              <p className="text-xs text-[var(--oa-ink-secondary)] leading-relaxed">{rev.comment}</p>
            </div>
          ))
        ) : (
          <p className="text-xs text-[var(--oa-ink-muted)] text-center py-4">
            {t("oa.detail.no_reviews_posted", "Aucun avis déposé pour le moment.")}
          </p>
        )}
      </div>
    </div>
  );
};
