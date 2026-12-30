import { useCallback, useRef, useState } from "react";
import { toast } from "react-hot-toast";
import { apiPost } from "../../../../lib/api";
import {
  CustomPageSection,
  CustomPageTheme,
  StoreLayoutVersion,
} from "../../../../domains/seller/customPage.types";
import { SaveStatus } from "./useStudioSaveManager";

export interface RefreshStudioOptions {
  skipCatalogReload?: boolean;
  silent?: boolean;
}

interface UseStudioPublishActionsParams {
  sectionsRef: { current: { sections: CustomPageSection[] } };
  saveDraft: (sections: CustomPageSection[], force?: boolean) => Promise<number | null>;
  confirmedServerRevision: number | null;
  getConfirmedServerRevision?: () => number | undefined;
  isSaveInFlight?: () => boolean;
  syncServerDraftRevision: (rev?: number) => void;
  setPublishedLayout: (layout: StoreLayoutVersion) => void;
  setDraftLayout: (layout: StoreLayoutVersion) => void;
  setSaveStatus: (status: SaveStatus) => void;
  setHasUnsavedChanges: (dirty: boolean) => void;
  setLastSaveError?: (err: string | null) => void;
  clearLocalBackup?: () => void;
  cancelPendingAutoSave?: () => void;
  setExternalWriteLock?: (locked: boolean) => void;
  hasPendingOrInFlightSave?: () => boolean;
  pushState: (newSections: CustomPageSection[], newTheme?: CustomPageTheme, label?: string) => void;
  currentTheme?: CustomPageTheme;
  onRollbackApplied?: (restored: StoreLayoutVersion) => void;
  onSubscriptionRequired?: () => void;
  refreshData: (
    discardLocalBackup?: boolean,
    preserveUndoHistory?: boolean,
    options?: RefreshStudioOptions
  ) => Promise<void>;
}

const isRevisionConflict = (err: unknown, msg: string): boolean => {
  if (err && typeof err === "object") {
    const code = (err as { code?: unknown }).code;
    if (code === "CONFLICT_NEWER_VERSION") return true;
  }
  return (
    msg.includes("CONFLICT_NEWER_VERSION") ||
    msg.includes("Conflit de version") ||
    msg.includes("Conflit de révision")
  );
};

const isSubscriptionRequiredError = (err: unknown): boolean => {
  if (!err || typeof err !== "object") return false;
  const typed = err as { code?: unknown; status?: unknown; message?: unknown };
  if (typed.code === "SUBSCRIPTION_REQUIRED") return true;
  if (typed.status === 403 && typeof typed.message === "string" && typed.message.toLowerCase().includes("abonnement")) {
    return true;
  }
  return false;
};

export function useStudioPublishActions(params: UseStudioPublishActionsParams) {
  const {
    sectionsRef,
    saveDraft,
    confirmedServerRevision,
    getConfirmedServerRevision,
    isSaveInFlight,
    syncServerDraftRevision,
    setPublishedLayout,
    setDraftLayout,
    setSaveStatus,
    setHasUnsavedChanges,
    setLastSaveError,
    clearLocalBackup,
    cancelPendingAutoSave,
    setExternalWriteLock,
    hasPendingOrInFlightSave,
    pushState,
    currentTheme,
    onRollbackApplied,
    onSubscriptionRequired,
    refreshData,
  } = params;

  const [isPublishing, setIsPublishing] = useState<boolean>(false);
  const isPublishingRef = useRef<boolean>(false);
  const isRollingBackRef = useRef<boolean>(false);

  const publishStudio = useCallback(
    async (changeSummary = "Mise à jour depuis le Studio"): Promise<boolean> => {
      if (isPublishingRef.current) return false;
      isPublishingRef.current = true;
      try {
        setIsPublishing(true);
        setLastSaveError?.(null);
        const confirmedRevision = await saveDraft(sectionsRef.current.sections);
        if (confirmedRevision === null) return false;
        cancelPendingAutoSave?.();
        setExternalWriteLock?.(true);
        setSaveStatus("saving");
        const publishRes = await apiPost<{ success: boolean; data?: StoreLayoutVersion }>(
          "/api/v1/seller/studio/layout/publish",
          { changeSummary, expectedRevision: confirmedRevision }
        );
        if (publishRes && publishRes.success === false) {
          throw new Error("La publication n'a pas été confirmée par le serveur.");
        }
        if (publishRes?.data) setPublishedLayout(publishRes.data);
        if (!hasPendingOrInFlightSave?.()) {
          setSaveStatus("saved");
          setHasUnsavedChanges(false);
          setLastSaveError?.(null);
          clearLocalBackup?.();
        }
        toast.success("Votre boutique est publiée en ligne !");
        void refreshData(true, true, { skipCatalogReload: true, silent: true }).catch(() => undefined);
        return true;
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : "Échec de la publication";
        if (isSubscriptionRequiredError(err) && onSubscriptionRequired) {
          setSaveStatus(hasPendingOrInFlightSave?.() ? "unsaved" : "saved");
          setLastSaveError?.(null);
          toast.error(msg);
          onSubscriptionRequired();
          return false;
        }
        if (isRevisionConflict(err, msg)) {
          setSaveStatus("conflict");
          setLastSaveError?.(msg);
        } else {
          setSaveStatus(hasPendingOrInFlightSave?.() ? "unsaved" : "saved");
          setLastSaveError?.(null);
        }
        toast.error(msg);
        return false;
      } finally {
        setExternalWriteLock?.(false);
        isPublishingRef.current = false;
        setIsPublishing(false);
      }
    },
    [cancelPendingAutoSave, clearLocalBackup, hasPendingOrInFlightSave, onSubscriptionRequired, refreshData, saveDraft, sectionsRef, setExternalWriteLock, setHasUnsavedChanges, setLastSaveError, setPublishedLayout, setSaveStatus]
  );

  const rollbackVersion = useCallback(
    async (versionNumber: number): Promise<boolean> => {
      if (isRollingBackRef.current || isPublishingRef.current) return false;
      if (isSaveInFlight?.()) {
        toast.error("Une sauvegarde est en cours. Patientez un instant avant de restaurer.");
        return false;
      }
      isRollingBackRef.current = true;
      try {
        cancelPendingAutoSave?.();
        setExternalWriteLock?.(true);
        setSaveStatus("saving");
        setLastSaveError?.(null);
        const liveRevision = getConfirmedServerRevision?.() ?? confirmedServerRevision;
        const res = await apiPost<{ success: boolean; data?: StoreLayoutVersion }>(
          "/api/v1/seller/studio/layout/rollback",
          {
            versionNumber,
            ...(typeof liveRevision === "number" ? { expectedRevision: liveRevision } : {}),
          }
        );
        if (res && res.success === false) {
          throw new Error("La restauration n'a pas été confirmée par le serveur.");
        }
        if (typeof res?.data?.draftRevision === "number") {
          syncServerDraftRevision(res.data.draftRevision);
        }
        if (Array.isArray(res?.data?.sections)) {
          setDraftLayout(res.data);
          if (onRollbackApplied) onRollbackApplied(res.data);
          else pushState(res.data.sections, currentTheme, `Restauration v${versionNumber}`);
        }
        if (!hasPendingOrInFlightSave?.()) {
          setSaveStatus("saved");
          setHasUnsavedChanges(false);
          setLastSaveError?.(null);
          clearLocalBackup?.();
        }
        toast.success(`Version v${versionNumber} restaurée !`);
        void refreshData(true, true, { skipCatalogReload: true, silent: true }).catch(() => undefined);
        return true;
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : "Échec de la restauration";
        if (isSubscriptionRequiredError(err) && onSubscriptionRequired) {
          setSaveStatus(hasPendingOrInFlightSave?.() ? "unsaved" : "saved");
          setLastSaveError?.(null);
          toast.error(msg);
          onSubscriptionRequired();
          return false;
        }
        if (isRevisionConflict(err, msg)) {
          setSaveStatus("conflict");
          setLastSaveError?.(msg);
        } else {
          setSaveStatus(hasPendingOrInFlightSave?.() ? "unsaved" : "saved");
          setLastSaveError?.(null);
        }
        toast.error(msg);
        return false;
      } finally {
        setExternalWriteLock?.(false);
        isRollingBackRef.current = false;
      }
    },
    [
      cancelPendingAutoSave,
      clearLocalBackup,
      confirmedServerRevision,
      currentTheme,
      getConfirmedServerRevision,
      hasPendingOrInFlightSave,
      isSaveInFlight,
      onRollbackApplied,
      onSubscriptionRequired,
      pushState,
      refreshData,
      setDraftLayout,
      setExternalWriteLock,
      setHasUnsavedChanges,
      setLastSaveError,
      setSaveStatus,
      syncServerDraftRevision,
    ]
  );

  return { isPublishing, publishStudio, rollbackVersion };
}
