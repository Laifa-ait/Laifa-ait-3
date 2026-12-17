export const DEFAULT_API_TIMEOUT_MS = 20_000;
export const CSRF_TIMEOUT_MS = 8_000;
export const TOKEN_TIMEOUT_MS = 8_000;

export interface TimeoutApiError extends Error {
  status?: number;
  isTimeout?: boolean;
  isProxyHtml?: boolean;
}

export function createTimeoutError(
  message = "Délai de réponse dépassé. Vérifiez votre connexion et réessayez."
): TimeoutApiError {
  const err: TimeoutApiError = new Error(message);
  err.name = "TimeoutError";
  err.status = 408;
  err.isTimeout = true;
  return err;
}

export async function withTimeout<T>(
  work: Promise<T>,
  timeoutMs: number,
  timeoutMessage?: string
): Promise<T> {
  if (!Number.isFinite(timeoutMs) || timeoutMs <= 0) return work;
  let timer: ReturnType<typeof setTimeout> | null = null;
  const timeoutPromise = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      work.catch(() => undefined);
      reject(createTimeoutError(timeoutMessage));
    }, timeoutMs);
  });
  try {
    return await Promise.race([work, timeoutPromise]);
  } finally {
    if (timer !== null) clearTimeout(timer);
  }
}

export async function fetchWithTimeout(
  input: RequestInfo | URL,
  init: RequestInit = {},
  timeoutMs = DEFAULT_API_TIMEOUT_MS
): Promise<Response> {
  if (typeof AbortController === "undefined" || !Number.isFinite(timeoutMs) || timeoutMs <= 0) {
    return fetch(input, init);
  }

  const controller = new AbortController();
  const externalSignal = init.signal;
  let didTimeout = false;

  const onExternalAbort = () => controller.abort();
  if (externalSignal) {
    if (externalSignal.aborted) {
      const abortErr = new Error("Aborted");
      abortErr.name = "AbortError";
      throw abortErr;
    }
    externalSignal.addEventListener("abort", onExternalAbort, { once: true });
  }

  const timer = setTimeout(() => {
    didTimeout = true;
    controller.abort();
  }, timeoutMs);

  try {
    return await fetch(input, { ...init, signal: controller.signal });
  } catch (err: unknown) {
    if (didTimeout) throw createTimeoutError();
    throw err;
  } finally {
    clearTimeout(timer);
    if (externalSignal) externalSignal.removeEventListener("abort", onExternalAbort);
  }
}
