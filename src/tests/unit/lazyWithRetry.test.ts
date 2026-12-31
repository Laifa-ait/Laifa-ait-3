import fs from "node:fs";
import path from "node:path";
import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

async function resolveLazyComponent(
  lazyComp: React.LazyExoticComponent<React.ComponentType<Record<string, unknown>>>
): Promise<React.ComponentType<Record<string, unknown>>> {
  const internal = lazyComp as unknown as {
    _payload: { _result: () => Promise<{ default: React.ComponentType<Record<string, unknown>> }> };
  };
  const resolved = await internal._payload._result();
  return resolved.default;
}

describe("lazyWithRetry — anti React Error #306 hardening", () => {
  const storageMap = new Map<string, string>();
  const reloadMock = vi.fn();

  beforeEach(() => {
    vi.resetModules();
    storageMap.clear();
    reloadMock.mockReset();
    Object.defineProperty(globalThis, "window", {
      configurable: true,
      writable: true,
      value: {
        sessionStorage: {
          getItem: (key: string) => storageMap.get(key) ?? null,
          setItem: (key: string, value: string) => {
            storageMap.set(key, value);
          },
          removeItem: (key: string) => {
            storageMap.delete(key);
          },
        },
        location: {
          reload: reloadMock,
        },
      },
    });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("resolves named, default, direct function, and React.memo exports cleanly", async () => {
    const { lazyWithRetry } = await import("../../utils/lazyWithRetry");
    const NamedComp: React.FC = () => null;
    const DefaultComp: React.FC = () => null;
    const MemoComp = React.memo(() => null);

    const c1 = lazyWithRetry(async () => ({ NamedComp }), "NamedComp");
    const c2 = lazyWithRetry(async () => ({ default: DefaultComp }));
    const c3 = lazyWithRetry(async () => NamedComp, "NamedComp");
    const c4 = lazyWithRetry(async () => ({ MemoComp }), "MemoComp");

    expect(await resolveLazyComponent(c1)).toBe(NamedComp);
    expect(await resolveLazyComponent(c2)).toBe(DefaultComp);
    expect(await resolveLazyComponent(c3)).toBe(NamedComp);
    expect(await resolveLazyComponent(c4)).toBe(MemoComp);
  });

  it("never returns { default: undefined } when dynamic import resolves to undefined", async () => {
    vi.useFakeTimers();
    const { lazyWithRetry, isDynamicChunkLoadError } = await import("../../utils/lazyWithRetry");
    // Cooldown active so reload returns false and error propagates instead of hanging forever
    storageMap.set("page_reloaded_timestamp", String(Date.now()));

    let calls = 0;
    const brokenLazy = lazyWithRetry(async () => {
      calls++;
      return undefined as unknown as Record<string, unknown>;
    }, "StoreBuilderGate");

    const promise = resolveLazyComponent(brokenLazy).then(
      () => null,
      (err: unknown) => err
    );
    await vi.advanceTimersByTimeAsync(350);
    const caughtError = await promise;

    expect(calls).toBe(2);
    expect(caughtError).toBeInstanceOf(Error);
    expect((caughtError as Error).message).toContain('StoreBuilderGate');
    expect(isDynamicChunkLoadError(caughtError)).toBe(true);
  });

  it("retries once and succeeds when first attempt resolves to undefined and second succeeds", async () => {
    vi.useFakeTimers();
    const { lazyWithRetry } = await import("../../utils/lazyWithRetry");
    const RecoveredComp: React.FC = () => null;
    let calls = 0;

    const flakyLazy = lazyWithRetry(async () => {
      calls++;
      if (calls === 1) {
        return { default: undefined } as unknown as Record<string, unknown>;
      }
      return { StoreBuilderGate: RecoveredComp };
    }, "StoreBuilderGate");

    const promise = resolveLazyComponent(flakyLazy);
    await vi.advanceTimersByTimeAsync(350);
    const resolved = await promise;
    expect(calls).toBe(2);
    expect(resolved).toBe(RecoveredComp);
  });

  it("returns NullFallback when fallbackToNull is enabled and export is invalid", async () => {
    vi.useFakeTimers();
    const { lazyWithRetry } = await import("../../utils/lazyWithRetry");
    storageMap.set("page_reloaded_timestamp", String(Date.now()));

    const optionalLazy = lazyWithRetry(
      async () => ({ WrongExport: 42 }),
      "MissingWidget",
      { fallbackToNull: true }
    );

    const promise = resolveLazyComponent(optionalLazy);
    await vi.advanceTimersByTimeAsync(350);
    const resolved = await promise;
    expect(typeof resolved).toBe("function");
    expect((resolved as React.FC)({})).toBeNull();
  });

  it("keeps Suspense pending if stale-chunk reload is triggered while import is in flight", async () => {
    vi.useFakeTimers();
    const { lazyWithRetry, triggerStaleChunkReload } = await import("../../utils/lazyWithRetry");

    const inflightLazy = lazyWithRetry(async () => {
      triggerStaleChunkReload();
      return undefined as unknown as Record<string, unknown>;
    }, "StoreBuilderGate");

    const racePromise = Promise.race([
      resolveLazyComponent(inflightLazy).then(() => "resolved"),
      new Promise<string>((resolve) => setTimeout(() => resolve("pending"), 60)),
    ]);
    await vi.advanceTimersByTimeAsync(60);
    const raceResult = await racePromise;

    expect(reloadMock).toHaveBeenCalledTimes(1);
    expect(raceResult).toBe("pending");
    expect(storageMap.has("page_reloaded_timestamp")).toBe(true);
  });

  it("ensures src/main.tsx vite:preloadError listener does not call event.preventDefault()", () => {
    const mainSource = fs.readFileSync(path.resolve(process.cwd(), "src/main.tsx"), "utf8");
    const match = mainSource.match(/addEventListener\(\s*["']vite:preloadError["'][\s\S]*?\}\s*\);/);
    expect(match).not.toBeNull();
    const codeOnly = match![0].replace(/\/\/[^\n]*/g, "").replace(/\/\*[\s\S]*?\*\//g, "");
    expect(codeOnly).not.toMatch(/\bpreventDefault\s*\(/);
  });
});
