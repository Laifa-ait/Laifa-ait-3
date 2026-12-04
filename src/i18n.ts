import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import LanguageDetector from "i18next-browser-languagedetector";
import HttpBackend from "i18next-http-backend";
import { HOME_TRANSLATIONS } from "./locales/homeTranslations";
import { LAYOUT_TRANSLATIONS } from "./locales/layoutTranslations";
import { MOBILE_MENU_TRANSLATIONS } from "./locales/mobileMenuTranslations";
import { SUBCATEGORY_TRANSLATIONS } from "./locales/subcategoryTranslations";

type SupportedLng = "fr" | "ar" | "en";

const normalizeLng = (lng?: string): SupportedLng => {
  const clean = (lng || "fr").split("-")[0];
  return clean === "ar" || clean === "en" ? clean : "fr";
};

i18n
  .use(HttpBackend)
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    fallbackLng: "fr",
    supportedLngs: ["fr", "ar", "en"],
    load: "languageOnly",
    backend: {
      loadPath: "/locales/{{lng}}.json",
    },
    interpolation: {
      escapeValue: false,
    },
    react: {
      useSuspense: false,
    },
  });

const injectCoreTranslations = (lng: string) => {
  const cleanLng = normalizeLng(lng);
  if (HOME_TRANSLATIONS[cleanLng]) {
    i18n.addResourceBundle(cleanLng, "translation", HOME_TRANSLATIONS[cleanLng], true, true);
  }
  if (LAYOUT_TRANSLATIONS[cleanLng]) {
    i18n.addResourceBundle(cleanLng, "translation", LAYOUT_TRANSLATIONS[cleanLng], true, true);
  }
  if (MOBILE_MENU_TRANSLATIONS[cleanLng]) {
    i18n.addResourceBundle(cleanLng, "translation", MOBILE_MENU_TRANSLATIONS[cleanLng], true, true);
  }
  if (SUBCATEGORY_TRANSLATIONS[cleanLng]) {
    i18n.addResourceBundle(cleanLng, "translation", SUBCATEGORY_TRANSLATIONS[cleanLng], true, true);
  }
};

type SecondaryModuleCache = {
  checkout?: Record<string, Record<string, unknown>>;
  product?: Record<string, Record<string, unknown>>;
  artisan?: Record<string, Record<string, unknown>>;
};

const secondaryCache: SecondaryModuleCache = {};
let secondaryLoadPromise: Promise<void> | null = null;

const applySecondaryToLng = (lng: string) => {
  const cleanLng = normalizeLng(lng);
  if (secondaryCache.checkout?.[cleanLng]) {
    i18n.addResourceBundle(cleanLng, "translation", secondaryCache.checkout[cleanLng], true, true);
  }
  if (secondaryCache.product?.[cleanLng]) {
    i18n.addResourceBundle(cleanLng, "translation", secondaryCache.product[cleanLng], true, true);
  }
  if (secondaryCache.artisan?.[cleanLng]) {
    i18n.addResourceBundle(cleanLng, "translation", secondaryCache.artisan[cleanLng], true, true);
  }
};

export const ensureSecondaryTranslations = (lng?: string): Promise<void> => {
  const targetLng = normalizeLng(lng || i18n.language);
  if (secondaryCache.checkout && secondaryCache.product && secondaryCache.artisan) {
    applySecondaryToLng(targetLng);
    return Promise.resolve();
  }
  if (!secondaryLoadPromise) {
    secondaryLoadPromise = Promise.all([
      import("./locales/checkoutTranslations"),
      import("./locales/productTranslations"),
      import("./locales/artisan"),
    ])
      .then(([checkoutMod, productMod, artisanMod]) => {
        secondaryCache.checkout = checkoutMod.CHECKOUT_TRANSLATIONS as Record<string, Record<string, unknown>>;
        secondaryCache.product = productMod.PRODUCT_TRANSLATIONS as Record<string, Record<string, unknown>>;
        secondaryCache.artisan = artisanMod.ARTISAN_TRANSLATIONS as Record<string, Record<string, unknown>>;
        (["fr", "ar", "en"] as const).forEach(applySecondaryToLng);
        const active = normalizeLng(i18n.language);
        i18n.emit("added", active, "translation");
      })
      .catch(() => {
        secondaryLoadPromise = null;
      });
  }
  return secondaryLoadPromise;
};

// Pre-inject lightweight storefront core dictionaries synchronously so above-the-fold renders with zero flash
(["fr", "ar", "en"] as const).forEach(injectCoreTranslations);

// Load heavy domain-specific dictionaries (Artisan ~175 KB, Checkout, Product) after first paint or immediately on those routes
if (typeof window !== "undefined") {
  const pathname = window.location?.pathname || "/";
  const needsImmediateSecondary =
    pathname.startsWith("/artisan") ||
    pathname.startsWith("/bricolage") ||
    pathname.startsWith("/checkout") ||
    pathname.startsWith("/product");

  if (needsImmediateSecondary) {
    void ensureSecondaryTranslations(i18n.language);
  } else {
    const scheduleSecondary = () => {
      void ensureSecondaryTranslations(i18n.language);
    };
    const winWithIdle = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
    };
    if (typeof winWithIdle.requestIdleCallback === "function") {
      winWithIdle.requestIdleCallback(scheduleSecondary, { timeout: 2500 });
    } else {
      window.setTimeout(scheduleSecondary, 1200);
    }
  }
}

i18n.on("loaded", (loaded) => {
  if (loaded) {
    Object.keys(loaded).forEach((lng) => {
      injectCoreTranslations(lng);
      applySecondaryToLng(lng);
    });
  }
});

i18n.on("languageChanged", (lng) => {
  if (typeof document !== "undefined") {
    const cleanLng = normalizeLng(lng);
    document.documentElement.lang = cleanLng;
    document.documentElement.dir = cleanLng === "ar" ? "rtl" : "ltr";
    injectCoreTranslations(cleanLng);
    applySecondaryToLng(cleanLng);
  }
});

export default i18n;
