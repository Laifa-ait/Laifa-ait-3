import { ArtisanProfile, ArtisanTrade } from "./artisan";

export type ArtisanOfferPricingType = "forfait" | "a_partir_de" | "au_m2" | "sur_devis";

export type ArtisanOfferStatus =
  | "draft"
  | "pending_review"
  | "active"
  | "paused"
  | "rejected";

export interface ArtisanOffer {
  id: string;
  artisanId: string;
  ownerId: string;
  artisanName: string;
  artisanAvatarUrl?: string;
  artisanVerified: boolean;
  artisanRating: number;
  artisanReviewCount: number;
  artisanYearsExp: number;
  title: string;
  tradeId: string;
  tradeName: string;
  description: string;
  includedItems: string[];
  images: string[];
  coverImageUrl: string;
  pricingType: ArtisanOfferPricingType;
  priceDzd?: number;
  wilaya: string;
  wilayaCode: string;
  communes: string[];
  interventionDelay: string;
  isAvailable: boolean;
  isSponsored?: boolean;
  status: ArtisanOfferStatus;
  rejectionReason?: string;
  viewsCount: number;
  quoteRequestsCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface ArtisanOfferPayload {
  title: string;
  tradeId: string;
  tradeName: string;
  description: string;
  includedItems: string[];
  images: string[];
  coverImageUrl?: string;
  pricingType: ArtisanOfferPricingType;
  priceDzd?: number;
  wilaya: string;
  wilayaCode: string;
  communes: string[];
  interventionDelay: string;
  isAvailable?: boolean;
  status?: "draft" | "active" | "paused";
}

export interface ArtisanOfferFilters {
  q?: string;
  tradeId?: string;
  wilaya?: string;
  commune?: string;
  pricingType?: ArtisanOfferPricingType;
  maxPrice?: number;
  availableOnly?: boolean;
  sort?: "relevance" | "rating" | "price_asc" | "price_desc" | "recent";
  limit?: number;
}

export interface OfferQuoteSubmissionPayload {
  offerId: string;
  artisanId: string;
  tradeId: string;
  offerTitle: string;
  offerImageUrl?: string;
  clientName: string;
  description: string;
  wilaya: string;
  commune: string;
  address?: string;
  urgency: "urgent" | "standard" | "flexible";
  preferredDate?: string;
  estimatedBudget?: number;
  initialMessage?: string;
}

export interface ArtisanInstantSearchParams {
  q?: string;
  wilaya?: string;
  commune?: string;
  tradeId?: string;
  limit?: number;
}

export interface ArtisanInstantSearchResult {
  query: string;
  trades: ArtisanTrade[];
  offers: ArtisanOffer[];
  artisans: ArtisanProfile[];
  totalOffers: number;
  totalArtisans: number;
}

export function formatOfferPriceLabel(
  offer: Pick<ArtisanOffer, "pricingType" | "priceDzd">,
  language?: string
): string {
  const clean = (language || "fr").toLowerCase().slice(0, 2);
  const lang: "fr" | "ar" | "en" = clean === "ar" ? "ar" : clean === "en" ? "en" : "fr";

  if (offer.pricingType === "sur_devis" || !offer.priceDzd || offer.priceDzd <= 0) {
    return lang === "ar" ? "حسب عرض السعر" : lang === "en" ? "Upon quote" : "Sur devis";
  }

  const locale = lang === "ar" ? "ar-DZ" : lang === "en" ? "en-US" : "fr-DZ";
  const currency = lang === "ar" ? "دج" : lang === "en" ? "DZD" : "DA";
  const formatted = offer.priceDzd.toLocaleString(locale);

  if (offer.pricingType === "a_partir_de") {
    return lang === "ar"
      ? `ابتداءً من ${formatted} ${currency}`
      : lang === "en"
      ? `From ${formatted} ${currency}`
      : `À partir de ${formatted} ${currency}`;
  }
  if (offer.pricingType === "au_m2") {
    return lang === "ar"
      ? `${formatted} ${currency} / م²`
      : `${formatted} ${currency} / m²`;
  }
  return lang === "ar"
    ? `سعر جزافي ${formatted} ${currency}`
    : lang === "en"
    ? `Fixed ${formatted} ${currency}`
    : `Forfait ${formatted} ${currency}`;
}
