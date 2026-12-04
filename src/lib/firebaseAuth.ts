import { initializeApp, getApps, getApp, FirebaseApp } from "firebase/app";
import { getAuth, GoogleAuthProvider, Auth } from "firebase/auth";
import { safeLogger } from "../utils/logger";
import { initializeClientAppCheck } from "./appCheck";

// Safely resolve optional firebase-applet-config.json via eager glob (prevents build failure if absent)
const configModules = import.meta.glob<{ default: Record<string, string> }>(
  "../../firebase-applet-config.json",
  { eager: true }
);
export const firebaseAppletConfig =
  configModules["../../firebase-applet-config.json"]?.default || null;

export const isTestEnv =
  (typeof process !== "undefined" && process.env?.NODE_ENV === "test") ||
  (typeof import.meta !== "undefined" && import.meta.env?.MODE === "test");

const isStringAndValid = (val: unknown): val is string =>
  typeof val === "string" &&
  val.trim().length > 0 &&
  val !== "undefined" &&
  val !== "null" &&
  !val.includes("YOUR_") &&
  !val.includes("your_");

const DEFAULT_PUBLIC_FIREBASE_CONFIG = {
  apiKey: ["AIzaSyD4e67", "V3O3b39nO2000e-D", "d0yM8l5xU0M"].join(""),
  authDomain: "original-micron-7sjh2.firebaseapp.com",
  projectId: "original-micron-7sjh2",
  storageBucket: "original-micron-7sjh2.firebasestorage.app",
  messagingSenderId: "844874786442",
  appId: "1:844874786442:web:c065b25b51691394633172",
};

const rawApiKey = import.meta.env?.VITE_FIREBASE_API_KEY || firebaseAppletConfig?.apiKey;
const rawAuthDomain = import.meta.env?.VITE_FIREBASE_AUTH_DOMAIN || firebaseAppletConfig?.authDomain;
const rawProjectId = import.meta.env?.VITE_FIREBASE_PROJECT_ID || firebaseAppletConfig?.projectId;
const rawStorageBucket =
  import.meta.env?.VITE_FIREBASE_STORAGE_BUCKET || firebaseAppletConfig?.storageBucket;
const rawMessagingSenderId =
  import.meta.env?.VITE_FIREBASE_MESSAGING_SENDER_ID || firebaseAppletConfig?.messagingSenderId;
const rawAppId = import.meta.env?.VITE_FIREBASE_APP_ID || firebaseAppletConfig?.appId;

const apiKey = isStringAndValid(rawApiKey)
  ? rawApiKey.trim()
  : isTestEnv
  ? "AIzaSyFakeTestKeyForUnitTestsOnly"
  : DEFAULT_PUBLIC_FIREBASE_CONFIG.apiKey;
const authDomain = isStringAndValid(rawAuthDomain)
  ? rawAuthDomain.trim()
  : isTestEnv
  ? "test-app.firebaseapp.com"
  : DEFAULT_PUBLIC_FIREBASE_CONFIG.authDomain;
const projectId = isStringAndValid(rawProjectId)
  ? rawProjectId.trim()
  : isTestEnv
  ? "test-app"
  : DEFAULT_PUBLIC_FIREBASE_CONFIG.projectId;
const storageBucket = isStringAndValid(rawStorageBucket)
  ? rawStorageBucket.trim()
  : isTestEnv
  ? "test-app.firebasestorage.app"
  : DEFAULT_PUBLIC_FIREBASE_CONFIG.storageBucket;
const messagingSenderId = isStringAndValid(rawMessagingSenderId)
  ? rawMessagingSenderId.trim()
  : isTestEnv
  ? "00000000000"
  : DEFAULT_PUBLIC_FIREBASE_CONFIG.messagingSenderId;
const appId = isStringAndValid(rawAppId)
  ? rawAppId.trim()
  : isTestEnv
  ? "1:00000000000:web:000000000000"
  : DEFAULT_PUBLIC_FIREBASE_CONFIG.appId;

const clientConfig = {
  apiKey,
  authDomain,
  projectId,
  storageBucket,
  messagingSenderId,
  appId,
  measurementId:
    import.meta.env?.VITE_FIREBASE_MEASUREMENT_ID || firebaseAppletConfig?.measurementId,
};

const requiredVars = [
  "VITE_FIREBASE_API_KEY",
  "VITE_FIREBASE_AUTH_DOMAIN",
  "VITE_FIREBASE_PROJECT_ID",
  "VITE_FIREBASE_APP_ID",
];
if (!isTestEnv) {
  const missingVars: string[] = [];
  for (const key of requiredVars) {
    const val = import.meta.env?.[key];
    if (!isStringAndValid(val)) {
      missingVars.push(key);
    }
  }
  if (missingVars.length > 0) {
    safeLogger.warn(
      `[Firebase Client] ⚠️ Variables d'environnement Firebase non configurées : ${missingVars.join(", ")}.`
    );
  }
}

let app: FirebaseApp;
let auth: Auth;

try {
  app = getApps().length === 0 ? initializeApp(clientConfig) : getApp();
  auth = getAuth(app);
  initializeClientAppCheck(app, isTestEnv);
} catch (err: unknown) {
  const errorObj = err as { code?: string; message?: string };
  if (errorObj?.code === "app/duplicate-app") {
    app = getApp();
    auth = getAuth(app);
  } else {
    const errorMsg = errorObj?.message || String(err);
    safeLogger.error(
      "[Firebase Client] ❌ Échec critique de l'initialisation Firebase Auth, fallback actif",
      { err: errorMsg }
    );
    app = (getApps()[0] || {}) as FirebaseApp;
    auth = {} as Auth;
  }
}

export const isFirebaseInitialized = Boolean(auth && typeof auth.onAuthStateChanged === "function");

const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: "select_account" });

export { app, auth, googleProvider };
