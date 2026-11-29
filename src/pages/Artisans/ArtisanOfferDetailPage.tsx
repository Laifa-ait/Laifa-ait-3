import React, { useEffect, useState, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { ChevronLeft, MapPin, Clock, CheckCircle2, Wrench, Eye } from "lucide-react";
import { useTranslation } from "react-i18next";
import { fetchPublicArtisanOfferById } from "../../services/artisanOffers.api";
import { fetchArtisanReviews } from "../../services/artisan.api";
import { ArtisanOffer } from "../../types/artisanOffers";
import { ArtisanReview } from "../../types/artisan";
import { OlmaArtisanShell } from "../../components/artisans/shell/OlmaArtisanShell";
import { OfferQuotePanel } from "../../components/artisans/offers/OfferQuotePanel";
import { OfferArtisanReviewsSection } from "../../components/artisans/offers/OfferArtisanReviewsSection";
import { ARTISAN_UI } from "../../components/artisans/design/artisanTheme";
import { useArtisanSeo } from "../../hooks/useArtisanSeo";
import { localizeTradeName } from "../../utils/artisanI18n";

export const ArtisanOfferDetailPage: React.FC = () => {
  const { t, i18n } = useTranslation();
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [offer, setOffer] = useState<ArtisanOffer | null>(null);
  const [reviews, setReviews] = useState<ArtisanReview[]>([]);
  const [activeImage, setActiveImage] = useState<string>("");
  const [loading, setLoading] = useState(true);

  const loadOffer = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    try {
      const data = await fetchPublicArtisanOfferById(id);
      setOffer(data);
      if (data) {
        setActiveImage(data.coverImageUrl || data.images[0] || "");
        const revs = await fetchArtisanReviews(data.artisanId);
        setReviews(revs);
      }
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadOffer();
  }, [loadOffer]);

  const localizedTrade = offer ? localizeTradeName(offer.tradeId, offer.tradeName, i18n.language) : "";

  useArtisanSeo({
    title: offer ? `${offer.title} — ${offer.wilaya} | Olma Artisans` : "Olma Artisans",
    description: offer
      ? `${localizedTrade} — ${offer.artisanName} (${offer.wilaya}). ${offer.description.slice(0, 140)}`
      : t("oa.home.seo_desc", "Consultez les détails de cette prestation et demandez un devis gratuit sur Olma Artisans."),
    canonicalPath: id ? `/artisans/offres/${id}` : "/artisans",
    image: offer?.coverImageUrl || offer?.images[0],
    jsonLd: offer
      ? {
          "@context": "https://schema.org",
          "@type": "Service",
          name: offer.title,
          serviceType: localizedTrade,
          description: offer.description,
          areaServed: offer.wilaya,
          provider: { "@type": "LocalBusiness", name: offer.artisanName },
          ...(offer.priceDzd
            ? { offers: { "@type": "Offer", price: offer.priceDzd, priceCurrency: "DZD" } }
            : {}),
        }
      : undefined,
  });

  if (loading) {
    return (
      <OlmaArtisanShell activeTab="explorer">
        <div className="py-8 grid grid-cols-1 lg:grid-cols-3 gap-6 animate-pulse">
          <div className="lg:col-span-2 space-y-4">
            <div className="aspect-[16/10] bg-[var(--oa-surface-subtle)] rounded-xl" />
            <div className="h-36 bg-[var(--oa-surface)] rounded-xl border border-[var(--oa-border)]" />
          </div>
          <div className="h-96 bg-[var(--oa-surface)] rounded-xl border border-[var(--oa-border)]" />
        </div>
      </OlmaArtisanShell>
    );
  }

  if (!offer) {
    return (
      <OlmaArtisanShell activeTab="explorer">
        <div className="max-w-xl mx-auto py-16 text-center space-y-4">
          <h1 className="font-display text-2xl font-semibold text-[var(--oa-ink)]">
            {t("oa.offer.unavailable_title", "Prestation introuvable ou indisponible")}
          </h1>
          <p className="text-xs sm:text-sm text-[var(--oa-ink-muted)]">
            {t("oa.offer.unavailable_desc", "Cette offre a peut-être été mise en pause ou retirée par l'artisan.")}
          </p>
          <button
            type="button"
            onClick={() => navigate("/artisans")}
            className={`${ARTISAN_UI.primaryBtn} h-10 px-5 text-xs`}
          >
            {t("oa.offer.back_to_catalog", "Retour au catalogue")}
          </button>
        </div>
      </OlmaArtisanShell>
    );
  }

  const gallery =
    offer.images.length > 0 ? offer.images : offer.coverImageUrl ? [offer.coverImageUrl] : [];

  return (
    <OlmaArtisanShell activeTab="explorer">
      <div className="py-6 sm:py-8 pb-20 space-y-6">
        <nav className="flex items-center gap-2 text-xs text-[var(--oa-ink-muted)]">
          <button
            type="button"
            onClick={() => navigate("/artisans")}
            className="inline-flex items-center gap-1 hover:text-[var(--oa-ink)] transition-colors cursor-pointer whitespace-nowrap"
          >
            <ChevronLeft className="w-3.5 h-3.5 rtl:rotate-180" />
            <span>{t("oa.offer.breadcrumb_services", "Prestations")}</span>
          </button>
          <span aria-hidden="true">/</span>
          <span className="text-[var(--oa-ink-secondary)] whitespace-nowrap">{localizedTrade}</span>
          <span aria-hidden="true">/</span>
          <span className="text-[var(--oa-ink)] font-semibold truncate">{offer.title}</span>
        </nav>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8 items-start">
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-[var(--oa-surface)] rounded-xl border border-[var(--oa-border)] overflow-hidden">
              <div className="aspect-[16/10] bg-[var(--oa-surface-subtle)] relative">
                {activeImage ? (
                  <img src={activeImage} alt={offer.title} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center text-[var(--oa-ink-muted)] gap-2">
                    <Wrench className="w-10 h-10 stroke-[1.4]" />
                    <span className="text-xs font-medium">{localizedTrade}</span>
                  </div>
                )}
              </div>

              {gallery.length > 1 && (
                <div className="p-3 border-t border-[var(--oa-border)] flex items-center gap-2 overflow-x-auto">
                  {gallery.map((imgUrl, idx) => (
                    <button
                      key={`${imgUrl}-${idx}`}
                      type="button"
                      onClick={() => setActiveImage(imgUrl)}
                      className={`w-16 h-12 rounded-lg overflow-hidden border-2 shrink-0 cursor-pointer transition-opacity ${
                        activeImage === imgUrl ? "border-[var(--oa-accent)]" : "border-transparent opacity-70 hover:opacity-100"
                      }`}
                    >
                      <img src={imgUrl} alt={`${t("oa.offer.view_n", "Vue")} ${idx + 1}`} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-[var(--oa-surface)] rounded-xl border border-[var(--oa-border)] p-5 sm:p-7 space-y-6">
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--oa-ink-muted)]">
                  <span className="font-semibold text-[var(--oa-accent)]">{localizedTrade}</span>
                  {offer.isAvailable && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-medium text-[var(--oa-ink-secondary)]">
                        {t("oa.home.available", "Disponible")}
                      </span>
                    </>
                  )}
                </div>

                <h1 className="font-display text-2xl sm:text-[28px] font-semibold text-[var(--oa-ink)] tracking-[-0.02em] leading-tight">
                  {offer.title}
                </h1>

                <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[var(--oa-ink-secondary)] pt-1">
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="w-4 h-4 text-[var(--oa-ink-muted)]" />
                    <span>
                      {offer.wilaya}
                      {offer.communes.length > 0 ? ` (${offer.communes.slice(0, 4).join(", ")})` : ""}
                    </span>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="w-4 h-4 text-[var(--oa-ink-muted)]" />
                    <span>{t("oa.offer.delay_label", "Délai :")} {offer.interventionDelay}</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5 tabular-nums text-[var(--oa-ink-muted)]">
                    <Eye className="w-4 h-4" />
                    <span>{offer.viewsCount || 0} {t("oa.offer.views_label", "vues")}</span>
                  </span>
                </div>
              </div>

              <div className="border-t border-[var(--oa-border)] pt-5 space-y-2.5">
                <h2 className="text-sm font-semibold text-[var(--oa-ink)]">
                  {t("oa.offer.description_title", "Description de la prestation")}
                </h2>
                <p className="text-xs sm:text-[14px] text-[var(--oa-ink-secondary)] leading-relaxed whitespace-pre-line">
                  {offer.description}
                </p>
              </div>

              {offer.includedItems.length > 0 && (
                <div className="border-t border-[var(--oa-border)] pt-5 space-y-3">
                  <h2 className="text-sm font-semibold text-[var(--oa-ink)]">
                    {t("oa.offer.included_title", "Ce qui est inclus")}
                  </h2>
                  <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {offer.includedItems.map((item, idx) => (
                      <li key={`${item}-${idx}`} className="flex items-start gap-2 text-xs sm:text-[13px] text-[var(--oa-ink-secondary)]">
                        <CheckCircle2 className="w-4 h-4 text-[var(--oa-accent)] shrink-0 mt-0.5" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            <OfferArtisanReviewsSection offer={offer} reviews={reviews} />
          </div>

          <OfferQuotePanel offer={offer} />
        </div>
      </div>
    </OlmaArtisanShell>
  );
};

export default ArtisanOfferDetailPage;
