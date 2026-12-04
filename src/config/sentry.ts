import { safeLogger } from "../utils/logger";

type SentryModule = typeof import("@sentry/react");

const isProduction = typeof import.meta !== "undefined" && Boolean(import.meta.env?.PROD);
const rawDsn = typeof import.meta !== "undefined" ? import.meta.env?.VITE_SENTRY_DSN : undefined;
const hasValidDsn = Boolean(
  isProduction &&
    typeof rawDsn === "string" &&
    rawDsn.trim().length > 0 &&
    rawDsn !== "https://dummy@sentry.io/1" &&
    !rawDsn.includes("dummy")
);

let sentryModulePromise: Promise<SentryModule | null> | null = null;
let sentryInitialized = false;

const loadAndInitSentry = (): Promise<SentryModule | null> => {
  if (!hasValidDsn) return Promise.resolve(null);
  if (sentryModulePromise) return sentryModulePromise;

  sentryModulePromise = import("@sentry/react")
    .then((Sentry) => {
      if (!sentryInitialized && rawDsn) {
        Sentry.init({
          dsn: rawDsn,
          integrations: [
            Sentry.browserTracingIntegration(),
            Sentry.replayIntegration({
              maskAllText: true,
              blockAllMedia: true,
            }),
          ],
          tracesSampleRate: 0.1,
          replaysSessionSampleRate: 0.01,
          replaysOnErrorSampleRate: 1.0,
        });
        sentryInitialized = true;
      }
      return Sentry;
    })
    .catch((error: unknown) => {
      safeLogger.error("[Sentry] Failed to initialize safely", {
        err: error instanceof Error ? error.message : String(error),
      });
      return null;
    });

  return sentryModulePromise;
};

// Defer Sentry SDK download/init until browser is idle after first paint (only when DSN is configured in prod)
if (hasValidDsn && typeof window !== "undefined") {
  const scheduleInit = () => {
    void loadAndInitSentry();
  };
  const winWithIdle = window as Window & {
    requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
  };
  if (typeof winWithIdle.requestIdleCallback === "function") {
    winWithIdle.requestIdleCallback(scheduleInit, { timeout: 3000 });
  } else {
    window.setTimeout(scheduleInit, 2000);
  }
}

export const captureSentryException = (
  error: unknown,
  context?: { extra?: Record<string, unknown> }
): void => {
  if (!hasValidDsn) return;
  void loadAndInitSentry().then((Sentry) => {
    Sentry?.captureException(error, context);
  });
};
