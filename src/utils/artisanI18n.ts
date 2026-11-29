import {
  ARTISAN_TRADE_TRANSLATIONS,
  ARTISAN_SPECIALTY_TRANSLATIONS,
} from "../locales/artisan/tradesAndGeo";
import { ArtisanLang } from "../locales/artisan/shellAndHome";

export function getArtisanLang(language?: string | null): ArtisanLang {
  const clean = (language || "fr").split("-")[0].toLowerCase();
  if (clean === "ar" || clean === "en" || clean === "fr") return clean;
  return "fr";
}

export function isArtisanRtl(language?: string | null): boolean {
  return getArtisanLang(language) === "ar";
}

export function getArtisanIntlLocale(language?: string | null): string {
  const lang = getArtisanLang(language);
  if (lang === "ar") return "ar-DZ";
  if (lang === "en") return "en-US";
  return "fr-DZ";
}

export function getArtisanCurrency(language?: string | null): string {
  const lang = getArtisanLang(language);
  if (lang === "ar") return "دج";
  if (lang === "en") return "DZD";
  return "DA";
}

export function formatArtisanAmount(amount: number, language?: string | null): string {
  const locale = getArtisanIntlLocale(language);
  const formatted = Number.isFinite(amount) ? Math.round(amount).toLocaleString(locale) : "0";
  return `${formatted} ${getArtisanCurrency(language)}`;
}

export function formatArtisanDate(
  value: string | number | Date | { _seconds?: number; seconds?: number } | null | undefined,
  language?: string | null,
  options: Intl.DateTimeFormatOptions = { day: "numeric", month: "short", year: "numeric" }
): string {
  if (!value) return "";
  let date: Date;
  if (value instanceof Date) {
    date = value;
  } else if (typeof value === "object") {
    const secs = value._seconds ?? value.seconds;
    if (typeof secs !== "number") return "";
    date = new Date(secs * 1000);
  } else {
    date = new Date(value);
  }
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString(getArtisanIntlLocale(language), options);
}

const TRADE_BY_NORMALIZED_NAME: Record<string, string> = Object.entries(
  ARTISAN_TRADE_TRANSLATIONS
).reduce<Record<string, string>>((acc, [id, entry]) => {
  acc[entry.name.fr.toLowerCase()] = id;
  acc[id.toLowerCase()] = id;
  return acc;
}, {});

export function localizeTradeName(
  tradeIdOrName: string | undefined | null,
  fallbackName?: string,
  language?: string | null
): string {
  const lang = getArtisanLang(language);
  const raw = (tradeIdOrName || "").trim();
  const key = ARTISAN_TRADE_TRANSLATIONS[raw]
    ? raw
    : TRADE_BY_NORMALIZED_NAME[raw.toLowerCase()] ||
      (fallbackName ? TRADE_BY_NORMALIZED_NAME[fallbackName.trim().toLowerCase()] : undefined);
  if (key && ARTISAN_TRADE_TRANSLATIONS[key]) {
    return ARTISAN_TRADE_TRANSLATIONS[key].name[lang];
  }
  return fallbackName || raw;
}

export function localizeTradeDescription(
  tradeId: string | undefined | null,
  fallbackDesc?: string,
  language?: string | null
): string {
  const lang = getArtisanLang(language);
  if (tradeId && ARTISAN_TRADE_TRANSLATIONS[tradeId]) {
    return ARTISAN_TRADE_TRANSLATIONS[tradeId].description[lang];
  }
  return fallbackDesc || "";
}

export function localizeTradeSpecialty(specialty: string, language?: string | null): string {
  const lang = getArtisanLang(language);
  if (lang === "fr") return specialty;
  const match = ARTISAN_SPECIALTY_TRANSLATIONS[specialty];
  if (match) return match[lang];
  return specialty;
}

const BOOKING_CATEGORY_MAP: Record<string, Record<ArtisanLang, string>> = {
  "Tous les métiers": { fr: "Tous les métiers", ar: "كل المهن", en: "All trades" },
  "Dépannage urgent": { fr: "Dépannage urgent", ar: "إصلاح استعجالي", en: "Urgent repair" },
  "Rénovation": { fr: "Rénovation", ar: "تجديد وترميم", en: "Renovation" },
  "Installation": { fr: "Installation", ar: "تركيب وتجهيز", en: "Installation" },
  "Entretien": { fr: "Entretien", ar: "صيانة دورية", en: "Maintenance" },
};

export function localizeBookingLabel(label: string, language?: string | null): string {
  const lang = getArtisanLang(language);
  if (BOOKING_CATEGORY_MAP[label]) return BOOKING_CATEGORY_MAP[label][lang];
  return localizeTradeName(label, label, lang);
}

const BACKEND_ERROR_MAP: Array<{ pattern: RegExp; ar: string; en: string }> = [
  { pattern: /non authentifi|authentification|connecter/i, ar: "يرجى تسجيل الدخول للمتابعة.", en: "Please sign in to continue." },
  { pattern: /introuvable/i, ar: "العنصر المطلوب غير موجود.", en: "Requested item not found." },
  { pattern: /autoris|interdit|accès refusé/i, ar: "ليس لديك صلاحية تنفيذ هذا الإجراء.", en: "You do not have permission for this action." },
  { pattern: /champ|obligatoire|invalide/i, ar: "يرجى التحقق من جميع الحقول المطلوبة.", en: "Please check all required fields." },
  { pattern: /téléphone/i, ar: "رقم الهاتف غير صالح.", en: "Invalid phone number." },
  { pattern: /déjà un profil|existe déjà/i, ar: "لديك ملف حرفي مسجل مسبقاً.", en: "You already have a registered craftsman profile." },
  { pattern: /erreur interne|serveur/i, ar: "حدث خطأ تقني، يرجى المحاولة لاحقاً.", en: "Server error, please try again later." },
];

export function localizeArtisanError(message: string | undefined | null, language?: string | null): string {
  const lang = getArtisanLang(language);
  const raw = (message || "").trim();
  if (!raw) {
    return lang === "ar" ? "حدث خطأ غير متوقع." : lang === "en" ? "An unexpected error occurred." : "Une erreur est survenue.";
  }
  if (lang === "fr") return raw;
  for (const rule of BACKEND_ERROR_MAP) {
    if (rule.pattern.test(raw)) return rule[lang];
  }
  return raw;
}
