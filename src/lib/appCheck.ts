import type { FirebaseApp } from "firebase/app";
import { initializeAppCheck, ReCaptchaEnterpriseProvider, getToken, type AppCheck } from "firebase/app-check";
import { safeLogger } from "../utils/logger";
import { withTimeout } from "./apiTimeout";

const APP_CHECK_TOKEN_TIMEOUT_MS = 3_500;

let appCheckInstance: AppCheck | null = null;

function resolveRecaptchaEnterpriseSiteKey(): string | null {
  const raw =
    import.meta.env?.VITE_RECAPTCHA_ENTERPRISE_SITE_KEY ||
    import.meta.env?.VITE_FIREBASE_APPCHECK_SITE_KEY;
  if (
    typeof raw !== "string" ||
    raw.trim().length === 0 ||
    raw === "undefined" ||
    raw === "null" ||
    raw.includes("YOUR_")
  ) {
    return null;
  }
  return raw.trim();
}

export function initializeClientAppCheck(app: FirebaseApp, isTestEnv: boolean): AppCheck | null {
  if (isTestEnv || typeof window === "undefined") {
    return null;
  }
  if (appCheckInstance) {
    return appCheckInstance;
  }
  const siteKey = resolveRecaptchaEnterpriseSiteKey();
  if (!siteKey) {
    return null;
  }
  try {
    appCheckInstance = initializeAppCheck(app, {
      provider: new ReCaptchaEnterpriseProvider(siteKey),
      isTokenAutoRefreshEnabled: true,
    });
    return appCheckInstance;
  } catch (err: unknown) {
    safeLogger.warn("[Firebase AppCheck] ⚠️ Client initialization skipped", {
      err: err instanceof Error ? err.message : String(err),
    });
    return null;
  }
}

export async function getAppCheckTokenHeader(forceRefresh = false): Promise<string | null> {
  if (!appCheckInstance) {
    return null;
  }
  try {
    const result = await withTimeout(
      getToken(appCheckInstance, forceRefresh),
      APP_CHECK_TOKEN_TIMEOUT_MS,
      "App Check token timeout"
    );
    return result?.token || null;
  } catch (err: unknown) {
    safeLogger.warn("[Firebase AppCheck] ⚠️ Unable to retrieve client App Check token", {
      err: err instanceof Error ? err.message : String(err),
    });
    return null;
  }
}

export function resetAppCheckForTests(): void {
  appCheckInstance = null;
}
