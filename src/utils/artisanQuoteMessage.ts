import {
  formatArtisanAmount,
  getArtisanIntlLocale,
  getArtisanLang,
} from "./artisanI18n";
import { ArtisanLang } from "../locales/artisan/shellAndHome";

export type QuoteUrgency = "urgent" | "standard" | "flexible";

export interface QuoteMessageContext {
  offerTitle?: string;
  description: string;
  wilaya?: string;
  commune?: string;
  urgency?: QuoteUrgency;
  preferredDate?: string;
  estimatedBudget?: number;
  language?: string;
}

const MAX_INITIAL_MESSAGE_LENGTH = 2900;

const URGENCY_LABELS: Record<ArtisanLang, Record<QuoteUrgency, string>> = {
  fr: { urgent: "Urgent (24-48h)", standard: "Cette semaine", flexible: "Flexible" },
  ar: { urgent: "طارئ (24-48 ساعة)", standard: "هذا الأسبوع", flexible: "مرن" },
  en: { urgent: "Urgent (24-48h)", standard: "This week", flexible: "Flexible" },
};

const MSG_LABELS: Record<
  ArtisanLang,
  {
    service: string;
    location: string;
    delay: string;
    date: string;
    budget: string;
    header: string;
    fallback: string;
    greetingNamed: (n: string) => string;
    greetingAnon: string;
    replyWithTitle: (g: string, t: string) => string;
    replyGeneric: (g: string) => string;
  }
> = {
  fr: {
    service: "Prestation",
    location: "Lieu",
    delay: "Délai",
    date: "Date souhaitée",
    budget: "Budget indicatif",
    header: "— Détails de la demande —",
    fallback: "Demande de prestation",
    greetingNamed: (n) => `Bonjour ${n},`,
    greetingAnon: "Bonjour,",
    replyWithTitle: (g, t) =>
      `${g} j'ai bien reçu votre demande concernant « ${t} ». Comment puis-je vous aider ?`,
    replyGeneric: (g) =>
      `${g} j'ai bien reçu votre demande de prestation. Comment puis-je vous aider ?`,
  },
  ar: {
    service: "الخدمة",
    location: "المكان",
    delay: "الموعد",
    date: "التاريخ المفضل",
    budget: "الميزانية التقديرية",
    header: "— تفاصيل الطلب —",
    fallback: "طلب خدمة",
    greetingNamed: (n) => `مرحباً ${n}،`,
    greetingAnon: "مرحباً،",
    replyWithTitle: (g, t) =>
      `${g} لقد استلمت طلبك بخصوص « ${t} ». كيف يمكنني مساعدتك؟`,
    replyGeneric: (g) =>
      `${g} لقد استلمت طلب الخدمة الخاص بك. كيف يمكنني مساعدتك؟`,
  },
  en: {
    service: "Service",
    location: "Location",
    delay: "Timeframe",
    date: "Preferred date",
    budget: "Estimated budget",
    header: "— Request details —",
    fallback: "Service request",
    greetingNamed: (n) => `Hello ${n},`,
    greetingAnon: "Hello,",
    replyWithTitle: (g, t) =>
      `${g} I received your request regarding "${t}". How can I help you?`,
    replyGeneric: (g) =>
      `${g} I received your service request. How can I help you?`,
  },
};

export function formatQuoteLocation(commune?: string, wilaya?: string): string {
  const cleanCommune = (commune || "").trim();
  const cleanWilaya = (wilaya || "").trim();

  if (cleanCommune && cleanWilaya) {
    if (cleanCommune.toLowerCase() === cleanWilaya.toLowerCase()) {
      return cleanWilaya;
    }
    return `${cleanCommune}, ${cleanWilaya}`;
  }
  return cleanCommune || cleanWilaya;
}

export function formatUrgencyLabel(urgency?: QuoteUrgency, language?: string): string | null {
  if (!urgency) return null;
  const lang = getArtisanLang(language);
  return URGENCY_LABELS[lang][urgency] || null;
}

export function formatPreferredDate(dateStr?: string, language?: string): string | null {
  const trimmed = (dateStr || "").trim();
  if (!trimmed) return null;

  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (!isoMatch) return trimmed;

  const date = new Date(Number(isoMatch[1]), Number(isoMatch[2]) - 1, Number(isoMatch[3]));
  if (Number.isNaN(date.getTime())) return trimmed;

  return new Intl.DateTimeFormat(getArtisanIntlLocale(language), {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

export function buildOfferQuoteInitialMessage(ctx: QuoteMessageContext): string {
  const lang = getArtisanLang(ctx.language);
  const labels = MSG_LABELS[lang];
  const clientText = (ctx.description || "").trim();
  const detailLines: string[] = [];

  const cleanTitle = (ctx.offerTitle || "").trim();
  if (cleanTitle) detailLines.push(`${labels.service} : ${cleanTitle}`);

  const location = formatQuoteLocation(ctx.commune, ctx.wilaya);
  if (location) detailLines.push(`${labels.location} : ${location}`);

  const urgencyLabel = formatUrgencyLabel(ctx.urgency, lang);
  if (urgencyLabel) detailLines.push(`${labels.delay} : ${urgencyLabel}`);

  const formattedDate = formatPreferredDate(ctx.preferredDate, lang);
  if (formattedDate) detailLines.push(`${labels.date} : ${formattedDate}`);

  if (typeof ctx.estimatedBudget === "number" && Number.isFinite(ctx.estimatedBudget) && ctx.estimatedBudget > 0) {
    detailLines.push(`${labels.budget} : ${formatArtisanAmount(ctx.estimatedBudget, lang)}`);
  }

  const summaryBlock = detailLines.length > 0 ? `${labels.header}\n${detailLines.join("\n")}` : "";
  const composed =
    clientText && summaryBlock
      ? `${clientText}\n\n${summaryBlock}`
      : clientText || summaryBlock || labels.fallback;

  if (composed.length <= MAX_INITIAL_MESSAGE_LENGTH) return composed;
  return `${composed.slice(0, MAX_INITIAL_MESSAGE_LENGTH - 1).trimEnd()}…`;
}

export function buildArtisanReplyInitialMessage(params: {
  clientName?: string;
  offerTitle?: string;
  title?: string;
  language?: string;
}): string {
  const lang = getArtisanLang(params.language);
  const labels = MSG_LABELS[lang];
  const name = (params.clientName || "").trim();
  const serviceTitle = (params.offerTitle || params.title || "").trim();
  const greeting = name ? labels.greetingNamed(name) : labels.greetingAnon;

  return serviceTitle ? labels.replyWithTitle(greeting, serviceTitle) : labels.replyGeneric(greeting);
}
