import { useEffect } from "react";
import { useTranslation } from "react-i18next";

/**
 * Translation synchronization hook.
 *
 * Performance note: Express serves merged Firestore + disk translations directly
 * via `GET /locales/:lang.json` (LocaleStorageService.getMergedLocale).
 * Avoiding a redundant client-side `firebase/firestore` import here removes
 * ~4.18 MB of decoded JS & Firestore SDK heap overhead from every public route boot.
 */
export function useTranslationRealtimeSync(): void {
  const { i18n } = useTranslation();

  useEffect(() => {
    const rawLang = i18n.language || "fr";
    const cleanLng = rawLang.split("-")[0];
    if (!["fr", "ar", "en"].includes(cleanLng)) return;
    if (typeof document !== "undefined") {
      document.documentElement.lang = cleanLng;
      document.documentElement.dir = cleanLng === "ar" ? "rtl" : "ltr";
    }
  }, [i18n.language]);
}

