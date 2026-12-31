import fs from "fs";
import path from "path";
import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import { CHECKOUT_TRANSLATIONS } from "../locales/checkoutTranslations";

// Configure React 19 act() environment globally for all hook and component tests
(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;

// Polyfill ResizeObserver and matchMedia in jsdom for @dnd-kit/dom inside @puckeditor/core
if (typeof globalThis.ResizeObserver === "undefined") {
  class JsdomResizeObserver {
    observe(): void { /* no-op */ }
    unobserve(): void { /* no-op */ }
    disconnect(): void { /* no-op */ }
  }
  (globalThis as unknown as { ResizeObserver: typeof JsdomResizeObserver }).ResizeObserver =
    JsdomResizeObserver;
}
if (typeof window !== "undefined" && typeof window.matchMedia !== "function") {
  window.matchMedia = (query: string) =>
    ({
      matches: false,
      media: query,
      onchange: null,
      addListener: () => { /* no-op */ },
      removeListener: () => { /* no-op */ },
      addEventListener: () => { /* no-op */ },
      removeEventListener: () => { /* no-op */ },
      dispatchEvent: () => false,
    }) as MediaQueryList;
}

function loadRealLocaleDictionary(lang: "fr" | "ar" | "en"): Record<string, unknown> {
  try {
    const filePath = path.resolve(process.cwd(), "public", "locales", `${lang}.json`);
    const baseDict = fs.existsSync(filePath)
      ? (JSON.parse(fs.readFileSync(filePath, "utf8")) as Record<string, unknown>)
      : {};
    const checkoutDict = CHECKOUT_TRANSLATIONS[lang] || {};
    return { ...baseDict, ...checkoutDict };
  } catch {
    return CHECKOUT_TRANSLATIONS[lang] || {};
  }
}

// Initialize i18next with the real Olmart FR/AR/EN dictionaries + checkout translations for coherent test rendering
if (!i18n.isInitialized) {
  i18n.use(initReactI18next).init({
    lng: "fr",
    fallbackLng: "fr",
    supportedLngs: ["fr", "ar", "en"],
    load: "languageOnly",
    ns: ["translation"],
    defaultNS: "translation",
    resources: {
      fr: { translation: loadRealLocaleDictionary("fr") },
      ar: { translation: loadRealLocaleDictionary("ar") },
      en: { translation: loadRealLocaleDictionary("en") },
    },
    interpolation: { escapeValue: false },
    react: { useSuspense: false },
  });
}

function isPortListening(port: number): boolean {
  try {
    const hexPort = port.toString(16).toUpperCase().padStart(4, "0");
    const checkFile = (filePath: string) => {
      if (!fs.existsSync(filePath)) return false;
      const content = fs.readFileSync(filePath, "utf8");
      const lines = content.split("\n");
      for (const line of lines) {
        const parts = line.trim().split(/\s+/);
        if (parts.length >= 4) {
          const localAddr = parts[1];
          const state = parts[3];
          if (localAddr && localAddr.endsWith(":" + hexPort) && state === "0A") {
            return true;
          }
        }
      }
      return false;
    };

    return checkFile("/proc/net/tcp") || checkFile("/proc/net/tcp6");
  } catch {
    return false;
  }
}

// Ensure tests run in isolated test environment and never target production
process.env.NODE_ENV = "test";

// Strip any real Google credentials and disable GCE metadata probes during tests
delete process.env.GOOGLE_APPLICATION_CREDENTIALS;
delete process.env.FIREBASE_SERVICE_ACCOUNT_KEY;
process.env.METADATA_SERVER_DETECTION = process.env.METADATA_SERVER_DETECTION || "none";

// Check for active emulator ports BEFORE determining project ID
const firestorePortActive = isPortListening(8085);
process.env.FIREBASE_EMULATOR_ACTIVE = firestorePortActive ? "true" : "false";

// Set isolated test Firebase project ID to prevent any test from targeting production
const emuProject = process.env.FIREBASE_TEST_PROJECT_ID || process.env.GCLOUD_PROJECT || "demo-olmart-test";
const targetTestProject = firestorePortActive
  ? emuProject
  : (process.env.FIREBASE_TEST_PROJECT_ID || "olmart-test-harness");
process.env.FIREBASE_PROJECT_ID = targetTestProject;
process.env.GCLOUD_PROJECT = targetTestProject;
process.env.GOOGLE_CLOUD_PROJECT = targetTestProject;
process.env.FIREBASE_DATABASE_ID = process.env.FIREBASE_DATABASE_ID || "(default)";

const hasEmulatorHost = Boolean(
  process.env.FIRESTORE_EMULATOR_HOST && process.env.FIRESTORE_EMULATOR_HOST.trim().length > 0
);

if (!firestorePortActive && !hasEmulatorHost && process.env.ALLOW_TESTS_WITHOUT_EMULATOR !== "true") {
  throw new Error(
    "Refus: aucun émulateur détecté (port 8085 inactif et FIRESTORE_EMULATOR_HOST non défini)."
  );
}

// Always route to loopback emulator host to guarantee zero outbound network calls to GCP production
process.env.FIRESTORE_EMULATOR_HOST = process.env.FIRESTORE_EMULATOR_HOST || "127.0.0.1:8085";
process.env.FIREBASE_STORAGE_EMULATOR_HOST =
  process.env.FIREBASE_STORAGE_EMULATOR_HOST || "127.0.0.1:9199";
process.env.FIREBASE_AUTH_EMULATOR_HOST =
  process.env.FIREBASE_AUTH_EMULATOR_HOST || "127.0.0.1:9099";
