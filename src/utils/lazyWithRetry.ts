import React from "react";

let isReloadingInCurrentWindow = false;

export function isDynamicChunkLoadError(error: unknown): boolean {
  const errStr = error instanceof Error ? `${error.name}: ${error.message}` : String(error || "");
  return (
    errStr.includes("Failed to fetch dynamically imported module") ||
    errStr.includes("Loading chunk") ||
    errStr.includes("Loading CSS chunk") ||
    errStr.includes("Importing a module script failed") ||
    errStr.includes("error loading dynamically imported module") ||
    errStr.includes("Unable to preload CSS")
  );
}

export function triggerStaleChunkReload(): boolean {
  if (typeof window === "undefined") return false;
  if (isReloadingInCurrentWindow) return true;

  try {
    const lastReload = Number(window.sessionStorage.getItem("page_reloaded_timestamp") || "0");
    const now = Date.now();
    if (now - lastReload < 10000) {
      return false;
    }
    isReloadingInCurrentWindow = true;
    window.sessionStorage.setItem("page_reloaded_timestamp", String(now));
    window.location.reload();
    return true;
  } catch {
    isReloadingInCurrentWindow = true;
    window.location.reload();
    return true;
  }
}

export interface LazyWithRetryOptions {
  fallbackToNull?: boolean;
}

function isValidReactComponent(value: unknown): boolean {
  if (typeof value === "function") return true;
  if (typeof value === "object" && value !== null && "$$typeof" in value) {
    return true;
  }
  return false;
}

function resolveLoadedComponent<T>(loaded: unknown, exportName?: string): T | null {
  if (loaded && typeof loaded === "object") {
    const record = loaded as Record<string, unknown>;
    if (exportName && exportName in record && isValidReactComponent(record[exportName])) {
      return record[exportName] as T;
    }
    if ("default" in record && isValidReactComponent(record.default)) {
      return record.default as T;
    }
  }
  if (isValidReactComponent(loaded)) {
    return loaded as T;
  }
  return null;
}

/**
 * Wraps React.lazy to automatically handle chunk loading errors
 * caused by server redeployments or stale asset hashes, while
 * guaranteeing React.lazy never receives `{ default: undefined }`.
 */
export function lazyWithRetry<
  M extends object,
  K extends keyof M & string
>(
  componentImport: () => Promise<M>,
  exportName: K,
  options?: LazyWithRetryOptions
): M[K] extends React.ComponentType<infer P>
  ? React.LazyExoticComponent<React.ComponentType<P>>
  : React.LazyExoticComponent<React.ComponentType<Record<string, unknown>>>;
export function lazyWithRetry<
  P = Record<string, unknown>,
  T extends React.ComponentType<P> = React.ComponentType<P>
>(
  componentImport: () => Promise<Record<string, unknown> | { default: T } | T>,
  exportName?: string,
  options?: LazyWithRetryOptions
): React.LazyExoticComponent<T>;
export function lazyWithRetry<
  P = Record<string, unknown>,
  T extends React.ComponentType<P> = React.ComponentType<P>
>(
  componentImport: () => Promise<unknown>,
  exportName?: string,
  options?: LazyWithRetryOptions
): React.LazyExoticComponent<T> {
  return React.lazy(async () => {
    if (isReloadingInCurrentWindow) {
      return new Promise<never>(() => {});
    }

    let attempts = 0;
    while (attempts < 2) {
      try {
        attempts++;
        const loaded = await componentImport();

        // Browser location.reload() is async: if vite:preloadError triggered a reload
        // while this import was in flight, keep Suspense pending instead of mounting.
        if (isReloadingInCurrentWindow) {
          return new Promise<never>(() => {});
        }

        const resolvedComponent = resolveLoadedComponent<T>(loaded, exportName);
        if (!resolvedComponent) {
          throw new Error(
            `Failed to fetch dynamically imported module: invalid or missing export "${exportName || "default"}"`
          );
        }

        try {
          window.sessionStorage.removeItem("page_reloaded_timestamp");
        } catch {
          // ignore storage restriction
        }

        return { default: resolvedComponent };
      } catch (error: unknown) {
        if (isReloadingInCurrentWindow) {
          return new Promise<never>(() => {});
        }
        if (attempts < 2) {
          await new Promise((resolve) => setTimeout(resolve, 350));
          continue;
        }

        if (isDynamicChunkLoadError(error)) {
          if (triggerStaleChunkReload()) {
            return new Promise<never>(() => {});
          }
          if (options?.fallbackToNull) {
            const NullFallback: React.FC = () => null;
            return { default: NullFallback as unknown as T };
          }
        }

        if (options?.fallbackToNull) {
          const NullFallback: React.FC = () => null;
          return { default: NullFallback as unknown as T };
        }

        throw error;
      }
    }
    throw new Error("Failed to load component");
  });
}
