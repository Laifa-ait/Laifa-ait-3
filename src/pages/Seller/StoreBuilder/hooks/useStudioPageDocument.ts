import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "react-hot-toast";
import type { ApiError } from "../../../../lib/api";
import type {
  OlmartCanonicalPuckDoc, OlmartPageHistoryEntry, OlmartPageMeta, OlmartPagePublished,
} from "../../../../domains/seller/studioPageV4.types";
import { studioV4Api } from "../services/studioV4Api";
import type { SaveStatus } from "./useStudioSaveManager";
import { isConflictSaveError, parseServerRev } from "./studioSaveErrors";
import { areStudioValuesEqual, fastDeepClone } from "./studioBackupStorage";
import { removeV4LocalBackup, writeV4LocalBackup } from "./studioV4Backup";

export interface UseStudioPageDocumentOptions {
  sellerId?: string;
  pageId: string | null;
  enabled: boolean;
  debounceMs?: number;
  onMetaUpdated?: (meta: OlmartPageMeta) => void;
  onDocumentLoaded?: (doc: OlmartCanonicalPuckDoc, meta: OlmartPageMeta) => void;
  onSubscriptionRequired?: () => void;
}

/**
 * Unified canonical persistence hook for Home, System, and Custom pages via
 * `/api/v1/seller/studio/pages/:pageId/*` with strict expectedRevision,
 * per-page local backup, offline queue, 409 conflict resolution, and Ctrl+S checkpoints.
 */
export function useStudioPageDocument({
  sellerId, pageId, enabled, debounceMs = 1000, onMetaUpdated, onDocumentLoaded, onSubscriptionRequired,
}: UseStudioPageDocumentOptions) {
  const [loading, setLoading] = useState(false);
  const [meta, setMeta] = useState<OlmartPageMeta | null>(null);
  const [published, setPublished] = useState<OlmartPagePublished | null>(null);
  const [history, setHistory] = useState<OlmartPageHistoryEntry[]>([]);
  const [puckDoc, setPuckDoc] = useState<OlmartCanonicalPuckDoc | null>(null);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("idle");
  const [lastSaveError, setLastSaveError] = useState<string | null>(null);
  const [conflictServerRev, setConflictServerRev] = useState<number | undefined>(undefined);
  const [isPublishing, setIsPublishing] = useState(false);

  const serverRevRef = useRef(0);
  const lastSavedDocRef = useRef<OlmartCanonicalPuckDoc | null>(null);
  const pendingDocRef = useRef<OlmartCanonicalPuckDoc | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const inFlightRef = useRef(false);
  const onMetaRef = useRef(onMetaUpdated);
  const onLoadedRef = useRef(onDocumentLoaded);
  onMetaRef.current = onMetaUpdated;
  onLoadedRef.current = onDocumentLoaded;

  const clearTimer = useCallback(() => {
    if (timerRef.current) { clearTimeout(timerRef.current); timerRef.current = null; }
  }, []);

  const loadPage = useCallback(async (targetPageId: string) => {
    if (!enabled) return null;
    clearTimer();
    pendingDocRef.current = null;
    setLoading(true);
    setLastSaveError(null);
    setConflictServerRev(undefined);
    try {
      const bundle = await studioV4Api.getPageBundle(targetPageId);
      serverRevRef.current = bundle.draft?.draftRevision ?? bundle.meta.draftRevision ?? 0;
      setMeta(bundle.meta);
      setPublished(bundle.published);
      setHistory(bundle.history || []);
      const activeDoc = bundle.draft?.puckData ?? bundle.published?.puckData ?? null;
      lastSavedDocRef.current = activeDoc ? fastDeepClone(activeDoc) : null;
      setPuckDoc(activeDoc);
      setSaveStatus("idle");
      onMetaRef.current?.(bundle.meta);
      if (activeDoc) onLoadedRef.current?.(activeDoc, bundle.meta);
      return bundle;
    } catch (err: unknown) {
      setLastSaveError(err instanceof Error ? err.message : "Impossible de charger la page.");
      setSaveStatus("error");
      return null;
    } finally {
      setLoading(false);
    }
  }, [clearTimer, enabled]);

  useEffect(() => {
    if (!enabled || !pageId) return;
    void loadPage(pageId);
    return () => clearTimer();
  }, [clearTimer, enabled, loadPage, pageId]);

  const commitDraft = useCallback(async (docToSave: OlmartCanonicalPuckDoc, forceOverwrite = false): Promise<number | null> => {
    if (!enabled || !pageId) return null;
    if (typeof navigator !== "undefined" && navigator.onLine === false) {
      pendingDocRef.current = docToSave;
      writeV4LocalBackup(sellerId, pageId, docToSave, serverRevRef.current);
      setSaveStatus("offline");
      setLastSaveError("Hors ligne : vos modifications restent enregistrées localement.");
      return null;
    }
    if (inFlightRef.current) { pendingDocRef.current = docToSave; return null; }
    inFlightRef.current = true;
    setSaveStatus("saving");
    setLastSaveError(null);
    try {
      const saved = await studioV4Api.saveDraft(pageId, {
        puckData: docToSave,
        expectedRevision: serverRevRef.current,
        ...(forceOverwrite ? { forceOverwrite: true } : {}),
      });
      serverRevRef.current = saved.draft.draftRevision;
      lastSavedDocRef.current = fastDeepClone(saved.draft.puckData);
      setMeta(saved.meta);
      setPuckDoc(saved.draft.puckData);
      setConflictServerRev(undefined);
      onMetaRef.current?.(saved.meta);
      removeV4LocalBackup(sellerId, pageId);

      const queued = pendingDocRef.current;
      pendingDocRef.current = null;
      if (queued && !areStudioValuesEqual(queued, saved.draft.puckData)) {
        inFlightRef.current = false;
        return await commitDraft(queued, false);
      }
      setSaveStatus("saved");
      return saved.draft.draftRevision;
    } catch (err: unknown) {
      const apiErr = err as ApiError;
      const msg = err instanceof Error ? err.message : "Erreur de sauvegarde du brouillon.";
      if (apiErr?.code === "CONFLICT_NEWER_VERSION" || isConflictSaveError(apiErr?.status, msg)) {
        setConflictServerRev(typeof apiErr?.serverRevision === "number" ? apiErr.serverRevision : parseServerRev(msg));
        setSaveStatus("conflict");
        setLastSaveError(msg);
        toast.error("Conflit de révision détecté sur cette page.");
        return null;
      }
      setSaveStatus("error");
      setLastSaveError(msg);
      return null;
    } finally {
      inFlightRef.current = false;
    }
  }, [enabled, pageId, sellerId]);

  const scheduleDraftSave = useCallback((nextDoc: OlmartCanonicalPuckDoc) => {
    if (!enabled || !pageId) return;
    setPuckDoc(nextDoc);
    if (lastSavedDocRef.current && areStudioValuesEqual(nextDoc, lastSavedDocRef.current)) { setSaveStatus("saved"); return; }
    pendingDocRef.current = nextDoc;
    writeV4LocalBackup(sellerId, pageId, nextDoc, serverRevRef.current);
    setSaveStatus(typeof navigator !== "undefined" && navigator.onLine === false ? "offline" : "unsaved");
    clearTimer();
    timerRef.current = setTimeout(() => {
      timerRef.current = null;
      const candidate = pendingDocRef.current;
      pendingDocRef.current = null;
      if (candidate) void commitDraft(candidate, false);
    }, debounceMs);
  }, [clearTimer, commitDraft, debounceMs, enabled, pageId, sellerId]);

  const flushDraft = useCallback(async (forceOverwrite = false): Promise<number | null> => {
    clearTimer();
    const pending = pendingDocRef.current;
    pendingDocRef.current = null;
    if (!forceOverwrite && !pending && lastSavedDocRef.current && puckDoc && areStudioValuesEqual(puckDoc, lastSavedDocRef.current)) {
      return serverRevRef.current;
    }
    const target = pending ?? puckDoc;
    return target ? await commitDraft(target, forceOverwrite) : serverRevRef.current;
  }, [clearTimer, commitDraft, puckDoc]);

  const saveCheckpoint = useCallback(async (label?: string): Promise<OlmartPageHistoryEntry | null> => {
    if (!enabled || !pageId) return null;
    const rev = await flushDraft(false);
    if (rev === null) return null;
    try {
      const entry = await studioV4Api.saveCheckpoint(pageId, { expectedRevision: rev, label });
      setHistory((prev) => [entry, ...prev].slice(0, 25));
      toast.success("Point de sauvegarde enregistré");
      return entry;
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Échec du checkpoint");
      return null;
    }
  }, [enabled, flushDraft, pageId]);

  const publishPage = useCallback(async (changeSummary?: string): Promise<boolean> => {
    if (!enabled || !pageId) return false;
    setIsPublishing(true);
    try {
      const rev = await flushDraft(false);
      if (rev === null) return false;
      const res = await studioV4Api.publishPage(pageId, { expectedRevision: rev, changeSummary });
      setMeta(res.meta);
      setPublished(res.published);
      setHistory((prev) => [res.historyEntry, ...prev].slice(0, 25));
      onMetaRef.current?.(res.meta);
      toast.success(`Page publiée (v${res.published.versionNumber})`);
      return true;
    } catch (err: unknown) {
      if ((err as ApiError)?.code === "SUBSCRIPTION_REQUIRED") onSubscriptionRequired?.();
      toast.error(err instanceof Error ? err.message : "Échec de la publication");
      return false;
    } finally {
      setIsPublishing(false);
    }
  }, [enabled, flushDraft, onSubscriptionRequired, pageId]);

  const rollbackToHistory = useCallback(async (historyId: string): Promise<boolean> => {
    if (!enabled || !pageId) return false;
    try {
      const res = await studioV4Api.rollbackPage(pageId, { historyId, expectedRevision: serverRevRef.current });
      serverRevRef.current = res.draft.draftRevision;
      lastSavedDocRef.current = fastDeepClone(res.draft.puckData);
      setMeta(res.meta);
      setPuckDoc(res.draft.puckData);
      setSaveStatus("saved");
      onMetaRef.current?.(res.meta);
      onLoadedRef.current?.(res.draft.puckData, res.meta);
      toast.success("Version restaurée en brouillon");
      return true;
    } catch (err: unknown) {
      if ((err as ApiError)?.code === "SUBSCRIPTION_REQUIRED") onSubscriptionRequired?.();
      toast.error(err instanceof Error ? err.message : "Échec de la restauration");
      return false;
    }
  }, [enabled, onSubscriptionRequired, pageId]);

  useEffect(() => {
    if (!enabled || !pageId) return;
    const onOnline = () => {
      if (!pendingDocRef.current) return;
      const queued = pendingDocRef.current;
      pendingDocRef.current = null;
      void commitDraft(queued, false);
    };
    window.addEventListener("online", onOnline);
    return () => window.removeEventListener("online", onOnline);
  }, [commitDraft, enabled, pageId]);

  return {
    loading, meta, published, history, puckDoc, saveStatus, lastSaveError, conflictServerRev, isPublishing,
    loadPage, scheduleDraftSave, flushDraft, saveCheckpoint, publishPage, rollbackToHistory,
  };
}
