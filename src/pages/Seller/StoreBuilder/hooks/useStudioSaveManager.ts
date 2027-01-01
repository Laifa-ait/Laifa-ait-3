import { useState, useEffect, useRef, useCallback } from "react";
import { apiPut, ApiError } from "../../../../lib/api";
import { CustomPageSection, StoreLayoutVersion } from "../../../../domains/seller/customPage.types";
import { toast } from "react-hot-toast";
import {
  areStudioValuesEqual, fastDeepClone, readLocalStudioBackup, removeLocalStudioBackup,
  sanitizeStudioSections, StudioLocalBackupData, writeLocalStudioBackup,
} from "./studioBackupStorage";
import {
  isConflictSaveError, isNonRetryableSaveError, isQuotaErrorMatch,
  LOCAL_BACKUP_DEBOUNCE_MS, parseServerRev, QUOTA_COOLDOWN_MS, QUOTA_ERROR_MSG,
} from "./studioSaveErrors";
import { deduplicateOversizedHeroMedia } from "../../../../security/studioInlineMediaGuard";
import { OLMART_PUCK_SCHEMA_VERSION } from "../engine/puck.types";

export type { StudioLocalBackupData };
export type SaveStatus = "idle" | "unsaved" | "saving" | "retrying" | "saved" | "offline" | "error" | "conflict";
export interface StudioSaveManagerOptions {
  debounceMs?: number; maxRetries?: number; retryDelayBaseMs?: number; backupKey?: string;
  onConflict?: (serverRev?: number) => void; onDraftSaved?: (savedDraft: StoreLayoutVersion) => void;
}

export function useStudioSaveManager(options?: StudioSaveManagerOptions) {
  const debounceMs = options?.debounceMs ?? 1500;
  const maxRetries = options?.maxRetries ?? 3;
  const retryDelayBaseMs = options?.retryDelayBaseMs ?? 1000;
  const backupKey = options?.backupKey ?? "olmart_studio_unsaved_backup";
  const onConflictCallback = options?.onConflict;
  const onDraftSavedCallback = options?.onDraftSaved;

  const [saveStatus, setSaveStatus] = useState<SaveStatus>("idle");
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [retryCount, setRetryCount] = useState(0);
  const [lastSaveError, setLastSaveError] = useState<string | null>(null);
  const [recoverableBackup, setRecoverableBackup] = useState<StudioLocalBackupData | null>(null);
  const [confirmedServerRevision, setConfirmedServerRevision] = useState<number | undefined>(undefined);
  const [conflictServerRev, setConflictServerRev] = useState<number | undefined>(undefined);
  const latestRequestedRevisionRef = useRef(0); const lastSavedRevisionRef = useRef(0);
  const confirmedServerRevisionRef = useRef<number | undefined>(undefined);
  const lastSavedSectionsRef = useRef<CustomPageSection[] | null>(null);
  const latestPuckDataRef = useRef<Record<string, unknown> | null>(null);
  const lastSavedPuckDataRef = useRef<Record<string, unknown> | null>(null);
  const pendingSectionsRef = useRef<CustomPageSection[] | null>(null);
  const pendingPuckDataRef = useRef<Record<string, unknown> | null | undefined>(undefined);
  const pendingForceOverwriteRef = useRef(false);
  const pendingBackupRef = useRef<{ sections: CustomPageSection[]; rev: number; puckData?: Record<string, unknown> | null } | null>(null);
  const localBackupTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const autoSaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const retryTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isSavingRef = useRef(false); const hasUnsavedChangesRef = useRef(false); const quotaCooldownUntilRef = useRef(0);
  const saveStatusRef = useRef<SaveStatus>("idle"); const externalWriteLockRef = useRef(false);
  const waitersRef = useRef<Array<(rev: number | null) => void>>([]);
  const retryResolveRef = useRef<((cancelled: boolean) => void) | null>(null);

  useEffect(() => { hasUnsavedChangesRef.current = hasUnsavedChanges; }, [hasUnsavedChanges]);
  useEffect(() => { saveStatusRef.current = saveStatus; }, [saveStatus]);

  const notifyWaiters = useCallback((rev: number | null) => { waitersRef.current.splice(0, waitersRef.current.length).forEach((cb) => cb(rev)); }, []);
  const readLocalBackup = useCallback(() => readLocalStudioBackup(backupKey), [backupKey]);
  const consumePending = useCallback(() => {
    const res = { sections: pendingSectionsRef.current, puck: pendingPuckDataRef.current, force: pendingForceOverwriteRef.current };
    pendingSectionsRef.current = null; pendingPuckDataRef.current = undefined; pendingForceOverwriteRef.current = false;
    return res;
  }, []);
  const flushPendingLocalBackup = useCallback(() => {
    if (localBackupTimerRef.current) { clearTimeout(localBackupTimerRef.current); localBackupTimerRef.current = null; }
    const pending = pendingBackupRef.current; if (!pending) return;
    pendingBackupRef.current = null; writeLocalStudioBackup(backupKey, pending.sections, pending.rev, undefined, pending.puckData);
  }, [backupKey]);
  const clearLocalBackup = useCallback(() => {
    if (localBackupTimerRef.current) { clearTimeout(localBackupTimerRef.current); localBackupTimerRef.current = null; }
    pendingBackupRef.current = null; removeLocalStudioBackup(backupKey); setRecoverableBackup(null);
  }, [backupKey]);
  const dismissRecoveryBanner = useCallback(() => setRecoverableBackup(null), []);
  const checkRecoverableBackup = useCallback((serverUpdatedAtIso?: string, serverSections?: CustomPageSection[], serverPuckData?: Record<string, unknown> | null): StudioLocalBackupData | null => {
    const backup = readLocalBackup();
    if (!backup) { setRecoverableBackup(null); return null; }
    const serverMs = serverUpdatedAtIso ? new Date(serverUpdatedAtIso).getTime() : 0;
    const isNewerThanServer = Number.isNaN(serverMs) || backup.updatedAt > serverMs;
    const puckDiff = backup.puckData !== undefined && !areStudioValuesEqual(backup.puckData, serverPuckData ?? null);
    const isDifferent = Boolean(backup.theme) || puckDiff || !serverSections || !areStudioValuesEqual(backup.sections, serverSections);
    if (isNewerThanServer && isDifferent) { setRecoverableBackup(backup); return backup; }
    clearLocalBackup(); return null;
  }, [clearLocalBackup, readLocalBackup]);
  const cancelPendingAutoSave = useCallback(() => { if (autoSaveTimerRef.current) { clearTimeout(autoSaveTimerRef.current); autoSaveTimerRef.current = null; } }, []);
  const hasPendingOrInFlightSave = useCallback(() => Boolean(isSavingRef.current || pendingSectionsRef.current || autoSaveTimerRef.current), []);
  const isSaveInFlight = useCallback(() => isSavingRef.current, []);
  const getConfirmedServerRevision = useCallback(() => confirmedServerRevisionRef.current, []);
  const clearAllTimers = useCallback(() => {
    cancelPendingAutoSave();
    if (retryTimerRef.current) clearTimeout(retryTimerRef.current);
    if (localBackupTimerRef.current) clearTimeout(localBackupTimerRef.current);
    retryTimerRef.current = null; localBackupTimerRef.current = null;
    if (retryResolveRef.current) { const resolveRetry = retryResolveRef.current; retryResolveRef.current = null; resolveRetry(true); }
  }, [cancelPendingAutoSave]);
  const syncServerDraftRevision = useCallback((revision?: number, force = false) => {
    if (typeof revision !== "number" || !Number.isFinite(revision)) return;
    if (force || confirmedServerRevisionRef.current === undefined || revision >= confirmedServerRevisionRef.current) {
      confirmedServerRevisionRef.current = revision; setConfirmedServerRevision(revision);
    }
  }, []);
  const setLatestPuckData = useCallback((nextPuckData: Record<string, unknown> | null, markAsSaved = false) => {
    latestPuckDataRef.current = nextPuckData;
    if (markAsSaved) lastSavedPuckDataRef.current = nextPuckData ? fastDeepClone(nextPuckData) : null;
  }, []);
  const markSyncedFromServer = useCallback((serverSections: CustomPageSection[], serverPuckData?: Record<string, unknown> | null) => {
    cancelPendingAutoSave(); consumePending(); setConflictServerRev(undefined); lastSavedSectionsRef.current = fastDeepClone(serverSections);
    if (serverPuckData !== undefined) {
      latestPuckDataRef.current = serverPuckData;
      lastSavedPuckDataRef.current = serverPuckData ? fastDeepClone(serverPuckData) : null;
    }
  }, [cancelPendingAutoSave, consumePending]);

  const executeSave = useCallback(async (
    targetSections: CustomPageSection[], targetRevision: number, currentRetry = 0, forceOverwrite = false,
    isInternalContinuation = false, puckOverride?: Record<string, unknown> | null
  ): Promise<number | null> => {
    const queuePending = (sections: CustomPageSection[], force: boolean) => {
      pendingSectionsRef.current = sections;
      pendingPuckDataRef.current = latestPuckDataRef.current ? fastDeepClone(latestPuckDataRef.current) : null;
      pendingForceOverwriteRef.current = pendingForceOverwriteRef.current || force;
    };
    if (typeof navigator !== "undefined" && navigator.onLine === false) {
      queuePending(targetSections, forceOverwrite); isSavingRef.current = false; saveStatusRef.current = "offline"; setSaveStatus("offline");
      setLastSaveError("Vous êtes hors ligne. Vos modifications restent sauvegardées localement.");
      setHasUnsavedChanges(true); notifyWaiters(null); return null;
    }
    if (isSavingRef.current && !isInternalContinuation) {
      queuePending(targetSections, forceOverwrite);
      return new Promise<number | null>((resolve) => { waitersRef.current.push(resolve); });
    }
    isSavingRef.current = true; let handedOff = false; let finalOutcome: number | null = null;
    const abortSave = (status: SaveStatus, errMsg: string, toastMsg = errMsg) => {
      saveStatusRef.current = status; setSaveStatus(status); setLastSaveError(errMsg); setRetryCount(0); clearAllTimers(); toast.error(toastMsg); return null;
    };
    const continuePending = async (): Promise<number | null> => {
      cancelPendingAutoSave();
      const next = consumePending(); const nextRev = latestRequestedRevisionRef.current;
      handedOff = true; return await executeSave(next.sections!, nextRev, 0, next.force, true, next.puck);
    };
    try {
      const nextStatus: SaveStatus = currentRetry > 0 ? "retrying" : "saving";
      saveStatusRef.current = nextStatus; setRetryCount(currentRetry); setLastSaveError(null); setSaveStatus(nextStatus);
      const sourcePuck = puckOverride !== undefined ? puckOverride : latestPuckDataRef.current;
      const puckSnapshot = sourcePuck ? fastDeepClone(sourcePuck) : null;
      const payload = {
        sections: deduplicateOversizedHeroMedia(sanitizeStudioSections(targetSections)).sections,
        ...(puckSnapshot ? { puckData: puckSnapshot, puckSchemaVersion: OLMART_PUCK_SCHEMA_VERSION } : {}),
        ...(typeof confirmedServerRevisionRef.current === "number" ? { expectedRevision: confirmedServerRevisionRef.current } : {}),
        ...(forceOverwrite ? { forceOverwrite: true } : {}),
      };
      const res = await apiPut<{ success?: boolean; data?: StoreLayoutVersion }>("/api/v1/seller/studio/layout/draft", payload);
      const nextRev = typeof res?.data?.draftRevision === "number" ? res.data.draftRevision : (confirmedServerRevisionRef.current ?? 0) + 1;
      confirmedServerRevisionRef.current = nextRev; setConfirmedServerRevision(nextRev); setConflictServerRev(undefined);
      if (res?.data) onDraftSavedCallback?.(res.data);
      lastSavedRevisionRef.current = targetRevision;
      lastSavedSectionsRef.current = fastDeepClone(res?.data?.sections ?? targetSections);
      lastSavedPuckDataRef.current = res?.data?.puckData !== undefined ? (res.data.puckData ? fastDeepClone(res.data.puckData as Record<string, unknown>) : null) : puckSnapshot;
      setRetryCount(0);
      const hasNewerPending = Boolean(pendingSectionsRef.current && latestRequestedRevisionRef.current > targetRevision);
      if (hasNewerPending && !externalWriteLockRef.current) return await continuePending();
      if (!hasNewerPending) {
        consumePending(); saveStatusRef.current = "saved"; setSaveStatus("saved"); setHasUnsavedChanges(false); setLastSaveError(null); clearLocalBackup();
        finalOutcome = confirmedServerRevisionRef.current ?? 1;
      }
      return finalOutcome;
    } catch (err: unknown) {
      const apiErr = err as ApiError; const msg = err instanceof Error ? err.message : "Échec de la sauvegarde du brouillon";
      const errStatus = typeof apiErr?.status === "number" ? apiErr.status : undefined;
      if (apiErr?.code === "CONFLICT_NEWER_VERSION" || isConflictSaveError(errStatus, msg)) {
        const realServerRev = typeof apiErr?.serverRevision === "number" ? apiErr.serverRevision : (parseServerRev(msg) ?? confirmedServerRevisionRef.current);
        setConflictServerRev(realServerRev);
        consumePending(); try { onConflictCallback?.(realServerRev); } catch { /* ignore */ }
        return abortSave("conflict", msg, "Conflit de version : votre boutique a été modifiée sur un autre écran.");
      }
      if (isQuotaErrorMatch(errStatus, msg)) { quotaCooldownUntilRef.current = Date.now() + QUOTA_COOLDOWN_MS; return abortSave("error", QUOTA_ERROR_MSG); }
      if (isNonRetryableSaveError(apiErr, errStatus, msg)) return abortSave("error", msg);
      if (pendingSectionsRef.current && latestRequestedRevisionRef.current > targetRevision && !externalWriteLockRef.current) return await continuePending();
      if (currentRetry < maxRetries) {
        const nextRetry = currentRetry + 1; saveStatusRef.current = "retrying"; setSaveStatus("retrying"); setRetryCount(nextRetry);
        const delayMs = Math.min(10_000, retryDelayBaseMs * Math.pow(2, nextRetry - 1)) + Math.floor(Math.random() * 250);
        const wasCancelled = await new Promise<boolean>((resolve) => {
          retryResolveRef.current = resolve;
          retryTimerRef.current = setTimeout(() => { retryTimerRef.current = null; retryResolveRef.current = null; resolve(false); }, delayMs);
        });
        if (wasCancelled) return null;
        handedOff = true; return await executeSave(targetSections, targetRevision, nextRetry, forceOverwrite, true, puckOverride);
      }
      return abortSave("error", msg);
    } finally {
      if (!handedOff) { isSavingRef.current = false; notifyWaiters(finalOutcome); }
    }
  }, [cancelPendingAutoSave, clearAllTimers, clearLocalBackup, consumePending, maxRetries, notifyWaiters, onConflictCallback, onDraftSavedCallback, retryDelayBaseMs]);

  const saveDraft = useCallback(async (sectionsToSave: CustomPageSection[], forceOverwrite = false): Promise<number | null> => {
    latestRequestedRevisionRef.current += 1; const targetRevision = latestRequestedRevisionRef.current;
    if (localBackupTimerRef.current) { clearTimeout(localBackupTimerRef.current); localBackupTimerRef.current = null; }
    pendingBackupRef.current = null; writeLocalStudioBackup(backupKey, sectionsToSave, targetRevision, undefined, latestPuckDataRef.current);
    cancelPendingAutoSave(); return await executeSave(sectionsToSave, targetRevision, 0, forceOverwrite);
  }, [backupKey, cancelPendingAutoSave, executeSave]);

  const isUnchangedFromSaved = useCallback((candidateSections: CustomPageSection[]) =>
    Boolean(lastSavedSectionsRef.current) && areStudioValuesEqual(candidateSections, lastSavedSectionsRef.current) && areStudioValuesEqual(latestPuckDataRef.current, lastSavedPuckDataRef.current), []);

  const scheduleAutoSave = useCallback((_revision?: number) => {
    cancelPendingAutoSave();
    autoSaveTimerRef.current = setTimeout(() => {
      if (!pendingSectionsRef.current || externalWriteLockRef.current) return;
      const next = consumePending();
      if (isUnchangedFromSaved(next.sections!) && !isSavingRef.current) { saveStatusRef.current = "saved"; setSaveStatus("saved"); setHasUnsavedChanges(false); return; }
      void executeSave(next.sections!, latestRequestedRevisionRef.current, 0, next.force, false, next.puck);
    }, debounceMs);
  }, [cancelPendingAutoSave, consumePending, debounceMs, executeSave, isUnchangedFromSaved]);
  const triggerAutoSave = useCallback((updatedSections: CustomPageSection[]) => {
    if (!pendingSectionsRef.current && isUnchangedFromSaved(updatedSections) && !isSavingRef.current) { saveStatusRef.current = "saved"; setSaveStatus("saved"); setHasUnsavedChanges(false); return; }
    latestRequestedRevisionRef.current += 1; const thisRevision = latestRequestedRevisionRef.current;
    pendingSectionsRef.current = updatedSections; pendingPuckDataRef.current = latestPuckDataRef.current ? fastDeepClone(latestPuckDataRef.current) : null;
    pendingForceOverwriteRef.current = false; setHasUnsavedChanges(true);
    pendingBackupRef.current = { sections: updatedSections, rev: thisRevision, puckData: latestPuckDataRef.current };
    if (localBackupTimerRef.current) clearTimeout(localBackupTimerRef.current);
    localBackupTimerRef.current = setTimeout(() => flushPendingLocalBackup(), LOCAL_BACKUP_DEBOUNCE_MS);
    if (!isSavingRef.current) { const next: SaveStatus = typeof navigator !== "undefined" && navigator.onLine === false ? "offline" : "unsaved"; saveStatusRef.current = next; setSaveStatus(next); }
    if (Date.now() < quotaCooldownUntilRef.current || externalWriteLockRef.current) return;
    scheduleAutoSave(thisRevision);
  }, [flushPendingLocalBackup, isUnchangedFromSaved, scheduleAutoSave]);
  const setExternalWriteLock = useCallback((locked: boolean) => {
    externalWriteLockRef.current = locked;
    if (locked) { cancelPendingAutoSave(); return; }
    if (saveStatusRef.current !== "conflict" && pendingSectionsRef.current && !isSavingRef.current && Date.now() >= quotaCooldownUntilRef.current && (typeof navigator === "undefined" || navigator.onLine !== false)) {
      scheduleAutoSave(latestRequestedRevisionRef.current);
    }
  }, [cancelPendingAutoSave, scheduleAutoSave]);
  const cleanupFnsRef = useRef({ flushPendingLocalBackup, clearAllTimers, notifyWaiters });
  cleanupFnsRef.current = { flushPendingLocalBackup, clearAllTimers, notifyWaiters };
  useEffect(() => {
    const handleOnline = () => {
      if (pendingSectionsRef.current && !externalWriteLockRef.current && saveStatusRef.current !== "conflict" && Date.now() >= quotaCooldownUntilRef.current) {
        const next = consumePending(); void executeSave(next.sections!, latestRequestedRevisionRef.current, 0, next.force, false, next.puck);
      } else setSaveStatus((prev) => (prev === "offline" ? "idle" : prev));
    };
    const handleOffline = () => { saveStatusRef.current = "offline"; setSaveStatus("offline"); };
    const handleBeforeUnload = (e: BeforeUnloadEvent) => { flushPendingLocalBackup(); if (hasUnsavedChangesRef.current || isSavingRef.current) { e.preventDefault(); e.returnValue = ""; } };
    const handlePageHide = () => flushPendingLocalBackup();
    window.addEventListener("online", handleOnline); window.addEventListener("offline", handleOffline); window.addEventListener("beforeunload", handleBeforeUnload); window.addEventListener("pagehide", handlePageHide);
    return () => { window.removeEventListener("online", handleOnline); window.removeEventListener("offline", handleOffline); window.removeEventListener("beforeunload", handleBeforeUnload); window.removeEventListener("pagehide", handlePageHide); };
  }, [consumePending, executeSave, flushPendingLocalBackup]);
  useEffect(() => () => { cleanupFnsRef.current.flushPendingLocalBackup(); cleanupFnsRef.current.clearAllTimers(); isSavingRef.current = false; cleanupFnsRef.current.notifyWaiters(null); }, []);
  return {
    saveStatus, setSaveStatus, hasUnsavedChanges: hasUnsavedChanges || isSavingRef.current, setHasUnsavedChanges, saveDraft, triggerAutoSave,
    syncServerDraftRevision, setLatestPuckData, markSyncedFromServer, cancelPendingAutoSave, setExternalWriteLock, hasPendingOrInFlightSave,
    isSaveInFlight, getConfirmedServerRevision, retryCount, lastSaveError, setLastSaveError, recoverableBackup, checkRecoverableBackup,
    clearLocalBackup, dismissRecoveryBanner, readLocalBackup, currentRevision: latestRequestedRevisionRef.current,
    lastSavedRevision: lastSavedRevisionRef.current, confirmedServerRevision, conflictServerRev,
  };
}
