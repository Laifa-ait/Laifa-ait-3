import React, { useEffect, useState, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { RefreshCw, ArrowLeft, Briefcase } from "lucide-react";
import { useTranslation } from "react-i18next";
import { fetchArtisanById, fetchArtisanReviews } from "../../services/artisan.api";
import { fetchPublicArtisanOffers } from "../../services/artisanOffers.api";
import { ArtisanProfile, ArtisanReview } from "../../types/artisan";
import { ArtisanOffer } from "../../types/artisanOffers";
import { OlmaArtisanShell } from "../../components/artisans/shell/OlmaArtisanShell";
import { QuoteRequestModal } from "../../components/artisans/QuoteRequestModal";
import { ArtisanDetailHero } from "../../components/artisans/detail/ArtisanDetailHero";
import { ArtisanServicesList } from "../../components/artisans/detail/ArtisanServicesList";
import { ArtisanPortfolioGallery } from "../../components/artisans/detail/ArtisanPortfolioGallery";
import { ArtisanReviewsSection } from "../../components/artisans/detail/ArtisanReviewsSection";
import { ArtisanOfferCard } from "../../components/artisans/offers/ArtisanOfferCard";
import { ARTISAN_UI } from "../../components/artisans/design/artisanTheme";
import { useArtisanSeo } from "../../hooks/useArtisanSeo";
import { localizeTradeName } from "../../utils/artisanI18n";

export const ArtisanDetailPage: React.FC = () => {
  const { t, i18n } = useTranslation();
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [artisan, setArtisan] = useState<ArtisanProfile | null>(null);
  const [reviews, setReviews] = useState<ArtisanReview[]>([]);
  const [offers, setOffers] = useState<ArtisanOffer[]>([]);
  const [loading, setLoading] = useState(true);
  const [showQuoteModal, setShowQuoteModal] = useState(false);

  const loadData = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [artisanData, reviewsData, allOffers] = await Promise.all([
        fetchArtisanById(id),
        fetchArtisanReviews(id),
        fetchPublicArtisanOffers({ limit: 40 }).catch(() => []),
      ]);
      setArtisan(artisanData);
      setReviews(reviewsData);
      setOffers(allOffers.filter((o) => o.artisanId === id));
    } catch {
      setArtisan(null);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const localizedTrade = artisan ? localizeTradeName(artisan.tradeId, artisan.tradeName, i18n.language) : "";

  useArtisanSeo({
    title: artisan
      ? `${artisan.professionalName || artisan.fullName} — ${localizedTrade} (${artisan.wilaya}) | Olma Artisans`
      : "Olma Artisans",
    description: artisan
      ? `${localizedTrade} — ${artisan.commune}, ${artisan.wilaya}. ${artisan.bio.slice(0, 140)}`
      : t("oa.home.seo_desc", "Profil d'artisan vérifié sur Olma Artisans Algérie."),
    canonicalPath: id ? `/artisans/profile/${id}` : "/artisans",
    image: artisan?.avatarUrl || artisan?.portfolio?.[0]?.imageUrl,
    jsonLd: artisan
      ? {
          "@context": "https://schema.org",
          "@type": "HomeAndConstructionBusiness",
          name: artisan.professionalName || artisan.fullName,
          description: artisan.bio,
          areaServed: `${artisan.commune}, ${artisan.wilaya}`,
          ...(artisan.reviewCount > 0
            ? {
                aggregateRating: {
                  "@type": "AggregateRating",
                  ratingValue: artisan.rating,
                  reviewCount: artisan.reviewCount,
                },
              }
            : {}),
        }
      : undefined,
  });

  return (
    <OlmaArtisanShell activeTab="explorer">
      <div id="artisan-detail-page" className="py-6 sm:py-8 space-y-6 max-w-5xl mx-auto">
        {loading && !artisan ? (
          <div className="py-20 flex flex-col items-center justify-center gap-2 text-xs text-[var(--oa-ink-muted)]">
            <RefreshCw className="w-6 h-6 animate-spin text-[var(--oa-accent)]" />
            <span>{t("oa.detail.loading", "Chargement du profil artisan...")}</span>
          </div>
        ) : !artisan ? (
          <div className="py-16 text-center bg-[var(--oa-surface)] rounded-xl border border-[var(--oa-border)] p-8 space-y-4">
            <p className="font-display text-lg font-semibold text-[var(--oa-ink)]">
              {t("oa.detail.not_found_desc", "Profil artisan introuvable ou temporairement indisponible.")}
            </p>
            <button
              type="button"
              onClick={() => navigate("/artisans")}
              className={`${ARTISAN_UI.primaryBtn} h-10 px-5 text-xs`}
            >
              {t("oa.offer.back_catalog", "Retour aux offres")}
            </button>
          </div>
        ) : (
          <>
            <button
              type="button"
              onClick={() => navigate("/artisans")}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--oa-ink-muted)] hover:text-[var(--oa-ink)] transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5 rtl:rotate-180" />
              <span>{t("oa.offer.back_catalog", "Retour aux offres")}</span>
            </button>

            <ArtisanDetailHero
              artisan={artisan}
              onRequestQuote={() => setShowQuoteModal(true)}
            />

            {offers.length > 0 && (
              <section className="space-y-3">
                <div className="flex items-center gap-2">
                  <Briefcase className="w-4 h-4 text-[var(--oa-accent)]" />
                  <h2 className="font-display text-xl font-semibold text-[var(--oa-ink)]">
                    {t("oa.detail.published_offers", "Offres publiées")}{" "}
                    <span className="tabular-nums">({offers.length})</span>
                  </h2>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {offers.map((offer) => (
                    <ArtisanOfferCard key={offer.id} offer={offer} />
                  ))}
                </div>
              </section>
            )}

            <ArtisanServicesList
              services={artisan.services}
              specialties={artisan.specialties}
              onRequestQuote={() => setShowQuoteModal(true)}
            />

            <ArtisanPortfolioGallery portfolio={artisan.portfolio} />

            <ArtisanReviewsSection
              artisanId={artisan.id}
              reviews={reviews}
              rating={artisan.rating}
              reviewCount={artisan.reviewCount}
              onReviewAdded={loadData}
            />

            <QuoteRequestModal
              artisan={artisan}
              isOpen={showQuoteModal}
              onClose={() => setShowQuoteModal(false)}
            />
          </>
        )}
      </div>
    </OlmaArtisanShell>
  );
};
