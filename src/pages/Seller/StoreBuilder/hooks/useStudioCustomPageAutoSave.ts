import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { CustomPageTheme, SellerStoreConfig, StoreCustomPageItem } from "../../../../domains/seller/customPage.types";
import type { SaveStatus } from "./useSellerStudio";
import { areStudioValuesEqual } from "./studioBackupStorage";
import { buildPendingStoreConfigPatch, extractSaveErrorMessage, hasPendingStoreConfigChanges } from "../utils/studioConfigSanitizers";
import { DEFAULT_MODERN_THEME } from "../constants/studioThemeDefaults";
import { OLMART_PUCK_SCHEMA_VERSION, type OlmartPuckData } from "../engine/puck.types";

interface UseStudioCustomPageAutoSaveParams {
  pendingCustomPages?: StoreCustomPageItem[];
  hasPendingConfigChanges: boolean;
  debounceMs?: number;
  persistCustomPages: (pages: StoreCustomPageItem[]) => Promise<void>;
}

/**
 * Auto-saves secondary / campaign custom-page Puck edits with debounce and
 * registers a beforeunload warning whenever store config edits are pending.
 */
export function useStudioCustomPageAutoSave({
  pendingCustomPages,
  hasPendingConfigChanges,
  debounceMs = 1800,
  persistCustomPages,
}: UseStudioCustomPageAutoSaveParams) {
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingPagesRef = useRef<StoreCustomPageItem[] | undefined>(undefined);
  const persistRef = useRef(persistCustomPages);
  persistRef.current = persistCustomPages;
  const pendingFlagRef = useRef(hasPendingConfigChanges);
  pendingFlagRef.current = hasPendingConfigChanges;

  const cancelPendingCustomPageAutoSave = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  useEffect(() => () => {
    if (!timerRef.current) return;
    clearTimeout(timerRef.current);
    timerRef.current = null;
    const toFlush = pendingPagesRef.current;
    pendingPagesRef.current = undefined;
    if (toFlush && toFlush.length > 0 && (typeof navigator === "undefined" || navigator.onLine !== false)) {
      void persistRef.current(toFlush).catch(() => undefined);
    }
  }, []);

  useEffect(() => {
    cancelPendingCustomPageAutoSave();
    pendingPagesRef.current = pendingCustomPages;
    if (!pendingCustomPages || pendingCustomPages.length === 0) return;
    if (typeof navigator !== "undefined" && navigator.onLine === false) return;

    timerRef.current = setTimeout(() => {
      timerRef.current = null;
      const toFlush = pendingPagesRef.current;
      pendingPagesRef.current = undefined;
      if (toFlush && toFlush.length > 0) void persistRef.current(toFlush).catch(() => undefined);
    }, debounceMs);

    return cancelPendingCustomPageAutoSave;
  }, [pendingCustomPages, debounceMs, cancelPendingCustomPageAutoSave]);

  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (pendingFlagRef.current) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, []);

  return { cancelPendingCustomPageAutoSave };
}

interface UseStudioLiveConfigSyncParams {
  saveStatus: SaveStatus;
  lastSaveError?: string | null;
  storeConfig?: SellerStoreConfig | null;
  activeCustomPageId: string | null;
  saveStoreConfig: (updatedConfig: Partial<SellerStoreConfig>, options?: { skipUndoPush?: boolean; silent?: boolean }) => Promise<void>;
}

export function useStudioLiveConfigSync({
  saveStatus, lastSaveError, storeConfig, activeCustomPageId, saveStoreConfig,
}: UseStudioLiveConfigSyncParams) {
  const [liveThemeOverride, setLiveThemeOverride] = useState<CustomPageTheme | null>(null);
  const [liveStorePatch, setLiveStorePatch] = useState<Partial<SellerStoreConfig> | null>(null);
  const [configSaveError, setConfigSaveError] = useState<string | null>(null);
  const patchSeqRef = useRef(0);

  const currentTheme: CustomPageTheme = liveThemeOverride || liveStorePatch?.theme || storeConfig?.theme || DEFAULT_MODERN_THEME;
  const effectiveStoreConfig = useMemo<SellerStoreConfig | null>(() => {
    if (!storeConfig && !liveStorePatch && !liveThemeOverride) return null;
    const base = (storeConfig || { shopName: "Ma Boutique", wilaya: "Alger" }) as SellerStoreConfig;
    return { ...base, ...(liveStorePatch || {}), theme: currentTheme };
  }, [storeConfig, liveStorePatch, liveThemeOverride, currentTheme]);

  const pendingStorePatch = useMemo(() => buildPendingStoreConfigPatch(liveStorePatch, liveThemeOverride), [liveStorePatch, liveThemeOverride]);
  const hasPendingConfigChanges = useMemo(() => hasPendingStoreConfigChanges(pendingStorePatch, storeConfig, areStudioValuesEqual), [pendingStorePatch, storeConfig]);
  const effectiveSaveStatus: SaveStatus = configSaveError
    ? "error"
    : (saveStatus === "saved" || saveStatus === "idle") && hasPendingConfigChanges
      ? "unsaved"
      : saveStatus;
  const effectiveLastSaveError = configSaveError ?? lastSaveError ?? null;

  const handleLiveStorePatch = useCallback((patch: Partial<SellerStoreConfig>) => {
    patchSeqRef.current += 1;
    setConfigSaveError(null);
    if (patch.theme) setLiveThemeOverride(patch.theme);
    setLiveStorePatch((prev) => ({ ...(prev || {}), ...patch }));
  }, []);

  const handleCustomPagePuckChange = useCallback((nextData: OlmartPuckData) => {
    if (!activeCustomPageId) return;
    const updatedPages = (effectiveStoreConfig?.customPages || []).map((cp) =>
      cp.id === activeCustomPageId
        ? { ...cp, puckData: nextData as unknown as Record<string, unknown>, puckSchemaVersion: OLMART_PUCK_SCHEMA_VERSION, updatedAt: new Date().toISOString() }
        : cp
    );
    handleLiveStorePatch({ customPages: updatedPages });
  }, [activeCustomPageId, effectiveStoreConfig?.customPages, handleLiveStorePatch]);

  const persistStoreConfig = useCallback(async (payload: Partial<SellerStoreConfig>, options?: { skipUndoPush?: boolean; silent?: boolean }) => {
    const seqAtStart = patchSeqRef.current;
    const savedKeys = Object.keys(payload) as Array<keyof SellerStoreConfig>;
    setConfigSaveError(null);
    try {
      await saveStoreConfig(payload, options);
      if (patchSeqRef.current === seqAtStart) {
        setLiveStorePatch((prev) => {
          if (!prev) return null;
          const next = { ...prev };
          for (const k of savedKeys) delete next[k];
          return Object.keys(next).length > 0 ? next : null;
        });
        if (savedKeys.includes("theme")) setLiveThemeOverride(null);
      }
    } catch (err: unknown) {
      setConfigSaveError(extractSaveErrorMessage(err, "Échec de l'enregistrement de la configuration."));
      throw err;
    }
  }, [saveStoreConfig]);

  const { cancelPendingCustomPageAutoSave } = useStudioCustomPageAutoSave({
    pendingCustomPages: liveStorePatch?.customPages,
    hasPendingConfigChanges,
    persistCustomPages: (pages) => persistStoreConfig({ ...pendingStorePatch, customPages: pages }, { skipUndoPush: true, silent: true }),
  });

  const handleSaveStoreConfig = useCallback(async (updatedConfig: Partial<SellerStoreConfig>) => {
    cancelPendingCustomPageAutoSave();
    const mergedPayload: Partial<SellerStoreConfig> = { ...pendingStorePatch, ...updatedConfig };
    handleLiveStorePatch(mergedPayload);
    await persistStoreConfig(mergedPayload);
  }, [cancelPendingCustomPageAutoSave, handleLiveStorePatch, pendingStorePatch, persistStoreConfig]);

  const handleSaveTheme = useCallback(async (updatedTheme: CustomPageTheme) => {
    cancelPendingCustomPageAutoSave();
    patchSeqRef.current += 1;
    setLiveThemeOverride(updatedTheme);
    setLiveStorePatch((prev) => ({ ...(prev || {}), theme: updatedTheme }));
    await persistStoreConfig({ ...(liveStorePatch || {}), theme: updatedTheme });
  }, [cancelPendingCustomPageAutoSave, liveStorePatch, persistStoreConfig]);

  const resetTransientPatch = useCallback(() => {
    setConfigSaveError(null);
    setLiveThemeOverride(null);
    setLiveStorePatch((prev) => (prev?.customPages ? { customPages: prev.customPages } : null));
  }, []);

  const flushPendingStoreConfig = useCallback(async (): Promise<boolean> => {
    cancelPendingCustomPageAutoSave();
    if (!hasPendingConfigChanges) { setConfigSaveError(null); return true; }
    try { await persistStoreConfig(pendingStorePatch); return true; } catch { return false; }
  }, [cancelPendingCustomPageAutoSave, hasPendingConfigChanges, pendingStorePatch, persistStoreConfig]);

  const applyThemePatch = useCallback((newTheme: CustomPageTheme) => {
    cancelPendingCustomPageAutoSave();
    patchSeqRef.current += 1;
    setLiveThemeOverride(newTheme);
    setLiveStorePatch((prev) => ({ ...(prev || {}), theme: newTheme }));
  }, [cancelPendingCustomPageAutoSave]);

  return {
    currentTheme, effectiveStoreConfig, effectiveSaveStatus, effectiveLastSaveError,
    setLiveThemeOverride, handleLiveStorePatch, handleCustomPagePuckChange,
    persistStoreConfig, handleSaveStoreConfig, handleSaveTheme, resetTransientPatch,
    flushPendingStoreConfig, applyThemePatch,
  };
}
