/**
 * OLMART — Design System Reference
 * @see DESIGN_SYSTEM.md at the root of the project
 * Colors: primary=#f97316, bg=#f9f4e8, surface=#ffffff
 * Icons: lucide-react only
 */

import React, { Suspense, useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { AppRouter } from "./AppRouter";
import { useTranslation } from "react-i18next";
import { ErrorBoundary } from "./components/ErrorBoundary";
import { MetaTags } from "./components/MetaTags";
import { useTranslationRealtimeSync } from "./hooks/useTranslationRealtimeSync";
import { ensureSecondaryTranslations } from "./i18n";
import { lazyWithRetry } from "./utils/lazyWithRetry";

const GlobalSearchModal = lazyWithRetry(
  () => import("./components/common/GlobalSearchModal"),
  "GlobalSearchModal",
  { fallbackToNull: true }
);
const DataConsentBanner = lazyWithRetry(
  () => import("./components/Consent/DataConsentBanner"),
  "DataConsentBanner",
  { fallbackToNull: true }
);
const InstallPrompt = lazyWithRetry(
  () => import("./components/InstallPrompt"),
  "InstallPrompt",
  { fallbackToNull: true }
);

const App = () => {
  const { i18n } = useTranslation();
  const location = useLocation();
  const [deferredReady, setDeferredReady] = useState(false);
  const [isGlobalSearchMounted, setIsGlobalSearchMounted] = useState(false);

  // Sync HTML dir/lang without loading the 4.18 MB client Firestore SDK on boot
  useTranslationRealtimeSync();

  // Load heavy domain-specific i18n dictionaries strictly on matching SPA routes
  useEffect(() => {
    const pathname = location.pathname;
    if (
      pathname.startsWith("/artisan") ||
      pathname.startsWith("/bricolage") ||
      pathname.startsWith("/services/bricolage") ||
      pathname.startsWith("/checkout") ||
      pathname.startsWith("/product")
    ) {
      void ensureSecondaryTranslations(i18n.language);
    }
  }, [location.pathname, i18n.language]);

  // Mount GlobalSearchModal (59 KB) strictly on demand when user presses Ctrl/Cmd+K or fires open-global-search
  useEffect(() => {
    if (isGlobalSearchMounted) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setIsGlobalSearchMounted(true);
      }
    };
    const handleCustomOpen = () => setIsGlobalSearchMounted(true);

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("open-global-search", handleCustomOpen);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("open-global-search", handleCustomOpen);
    };
  }, [isGlobalSearchMounted]);

  // Schedule low-priority overlays after idle/first paint so they never compete with LCP
  useEffect(() => {
    const winWithIdle = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    if (typeof winWithIdle.requestIdleCallback === "function") {
      const id = winWithIdle.requestIdleCallback(() => setDeferredReady(true), { timeout: 2200 });
      return () => winWithIdle.cancelIdleCallback?.(id);
    }
    const timer = window.setTimeout(() => setDeferredReady(true), 1400);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    const handleLangChange = (lng: string) => {
      if (!lng) return;
      const cleanLng = lng.split("-")[0];
      document.documentElement.dir = cleanLng === "ar" ? "rtl" : "ltr";
      document.documentElement.lang = cleanLng;
    };

    i18n.on("languageChanged", handleLangChange);
    handleLangChange(i18n.language || "fr");

    return () => {
      i18n.off("languageChanged", handleLangChange);
    };
  }, [i18n]);

  return (
    <ErrorBoundary>
      <MetaTags
        schema={{
          "@context": "https://schema.org",
          "@type": "Organization",
          name: "Olma Marketplace",
          url: "https://olma-dz.com",
          logo: "https://olma-dz.com/assets/icon.png",
          sameAs: [
            "https://facebook.com/olmadz",
            "https://instagram.com/olmadz",
          ],
        }}
      />
      <AppRouter />
      <Suspense fallback={null}>
        {isGlobalSearchMounted && <GlobalSearchModal initialOpen />}
        {deferredReady && (
          <>
            <DataConsentBanner />
            <InstallPrompt />
          </>
        )}
      </Suspense>
    </ErrorBoundary>
  );
};

export default App;
