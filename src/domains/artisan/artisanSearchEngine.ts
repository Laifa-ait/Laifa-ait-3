import { ArtisanProfile, ArtisanTrade } from "../../types/artisan";
import { ArtisanOffer } from "../../types/artisanOffers";

const MAX_QUERY_LENGTH = 120;
const MAX_TOKENS = 8;

export function normalizeSearchText(value?: string | null): string {
  if (!value) return "";
  return String(value)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/['’\-_/.,;:()]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function sanitizeQueryParam(value?: unknown, maxLength = MAX_QUERY_LENGTH): string | undefined {
  if (value === undefined || value === null) return undefined;
  const cleaned = String(value).trim().slice(0, maxLength);
  return cleaned.length > 0 ? cleaned : undefined;
}

export function tokenizeSearchQuery(query?: string | null): string[] {
  const normalized = normalizeSearchText(sanitizeQueryParam(query, MAX_QUERY_LENGTH));
  if (!normalized) return [];
  const uniqueTokens = Array.from(new Set(normalized.split(" ").filter(Boolean)));
  return uniqueTokens.slice(0, MAX_TOKENS);
}

interface WeightedField {
  text: string;
  weight: number;
  startsWithBonus?: number;
}

function scoreWeightedFields(fields: WeightedField[], tokens: string[]): number {
  if (tokens.length === 0) return 1;

  let totalScore = 0;
  for (const token of tokens) {
    let bestTokenScore = 0;
    for (const field of fields) {
      if (!field.text) continue;
      if (field.text === token) {
        bestTokenScore = Math.max(bestTokenScore, field.weight + (field.startsWithBonus || 0) + 15);
      } else if (field.text.startsWith(token) || field.text.includes(` ${token}`)) {
        bestTokenScore = Math.max(bestTokenScore, field.weight + (field.startsWithBonus || 0));
      } else if (field.text.includes(token)) {
        bestTokenScore = Math.max(bestTokenScore, field.weight);
      }
    }
    if (bestTokenScore === 0) {
      return 0;
    }
    totalScore += bestTokenScore;
  }

  return totalScore;
}

export function scoreOfferMatch(offer: ArtisanOffer, tokens: string[]): number {
  if (tokens.length === 0) return 1;

  const fields: WeightedField[] = [
    { text: normalizeSearchText(offer.title), weight: 50, startsWithBonus: 20 },
    { text: normalizeSearchText(offer.tradeName), weight: 40, startsWithBonus: 15 },
    { text: normalizeSearchText(offer.tradeId), weight: 30, startsWithBonus: 10 },
    { text: normalizeSearchText(offer.artisanName), weight: 30, startsWithBonus: 10 },
    { text: normalizeSearchText(offer.wilaya), weight: 25, startsWithBonus: 10 },
    {
      text: normalizeSearchText(Array.isArray(offer.communes) ? offer.communes.join(" ") : ""),
      weight: 22,
      startsWithBonus: 8,
    },
    {
      text: normalizeSearchText(Array.isArray(offer.includedItems) ? offer.includedItems.join(" ") : ""),
      weight: 18,
    },
    { text: normalizeSearchText(offer.description), weight: 12 },
  ];

  return scoreWeightedFields(fields, tokens);
}

export function scoreArtisanMatch(artisan: ArtisanProfile, tokens: string[]): number {
  if (tokens.length === 0) return 1;

  const fields: WeightedField[] = [
    { text: normalizeSearchText(artisan.professionalName), weight: 50, startsWithBonus: 20 },
    { text: normalizeSearchText(artisan.fullName), weight: 48, startsWithBonus: 18 },
    { text: normalizeSearchText(artisan.tradeName), weight: 42, startsWithBonus: 15 },
    { text: normalizeSearchText(artisan.tradeId), weight: 30, startsWithBonus: 10 },
    {
      text: normalizeSearchText(Array.isArray(artisan.specialties) ? artisan.specialties.join(" ") : ""),
      weight: 30,
      startsWithBonus: 10,
    },
    { text: normalizeSearchText(artisan.wilaya), weight: 25, startsWithBonus: 10 },
    { text: normalizeSearchText(artisan.commune), weight: 22, startsWithBonus: 8 },
    {
      text: normalizeSearchText(Array.isArray(artisan.serviceArea) ? artisan.serviceArea.join(" ") : ""),
      weight: 18,
    },
    { text: normalizeSearchText(artisan.bio), weight: 10 },
  ];

  return scoreWeightedFields(fields, tokens);
}

export function scoreTradeMatch(trade: ArtisanTrade, tokens: string[]): number {
  if (tokens.length === 0) return 1;

  const fields: WeightedField[] = [
    { text: normalizeSearchText(trade.name), weight: 60, startsWithBonus: 25 },
    { text: normalizeSearchText(trade.slug), weight: 45, startsWithBonus: 15 },
    { text: normalizeSearchText(trade.id), weight: 35 },
    {
      text: normalizeSearchText(Array.isArray(trade.specialties) ? trade.specialties.join(" ") : ""),
      weight: 30,
      startsWithBonus: 10,
    },
    { text: normalizeSearchText(trade.description), weight: 12 },
  ];

  return scoreWeightedFields(fields, tokens);
}
