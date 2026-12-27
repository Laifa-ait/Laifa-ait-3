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
  syncServerDraftRevision: (rev?: number) => void;
  setPublishedLayout: (layout: StoreLayoutVersion) => void;
  setDraftLayout: (layout: StoreLayoutVersion) => void;
  setSaveStatus: (status: SaveStatus) => void;
  setHasUnsavedChanges: (dirty: boolean) => void;
  setLastSaveError?: (err: string | null) => void;
  clearLocalBackup?: () => void;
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

const isRevisionConflict = (msg: string): boolean =>
  msg.includes("CONFLICT_NEWER_VERSION") ||
  msg.includes("Conflit de version") ||
  msg.includes("Conflit de révision");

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
    syncServerDraftRevision,
    setPublishedLayout,
    setDraftLayout,
    setSaveStatus,
    setHasUnsavedChanges,
    setLastSaveError,
    clearLocalBackup,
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
        setSaveStatus("saving");
        const publishRes = await apiPost<{ success: boolean; data?: StoreLayoutVersion }>(
          "/api/v1/seller/studio/layout/publish",
          { changeSummary, expectedRevision: confirmedRevision }
        );
        if (publishRes && publishRes.success === false) {
          throw new Error("La publication n'a pas été confirmée par le serveur.");
        }
        if (publishRes?.data) setPublishedLayout(publishRes.data);
        setSaveStatus("saved");
        setHasUnsavedChanges(false);
        setLastSaveError?.(null);
        clearLocalBackup?.();
        toast.success("Votre boutique est publiée en ligne !");
        // Non-blocking background sync: never stall or falsely fail an already-committed publish.
        void refreshData(true, true, { skipCatalogReload: true, silent: true }).catch(() => undefined);
        return true;
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : "Échec de la publication";
        if (isSubscriptionRequiredError(err) && onSubscriptionRequired) {
          setSaveStatus("saved");
          setLastSaveError?.(null);
          toast.error(msg);
          onSubscriptionRequired();
          return false;
        }
        setSaveStatus(isRevisionConflict(msg) ? "conflict" : "error");
        setLastSaveError?.(msg);
        toast.error(msg);
        return false;
      } finally {
        isPublishingRef.current = false;
        setIsPublishing(false);
      }
    },
    [clearLocalBackup, onSubscriptionRequired, refreshData, saveDraft, sectionsRef, setHasUnsavedChanges, setLastSaveError, setPublishedLayout, setSaveStatus]
  );

  const rollbackVersion = useCallback(
    async (versionNumber: number): Promise<boolean> => {
      if (isRollingBackRef.current) return false;
      isRollingBackRef.current = true;
      try {
        setSaveStatus("saving");
        setLastSaveError?.(null);
        const res = await apiPost<{ success: boolean; data?: StoreLayoutVersion }>(
          "/api/v1/seller/studio/layout/rollback",
          {
            versionNumber,
            ...(typeof confirmedServerRevision === "number"
              ? { expectedRevision: confirmedServerRevision }
              : {}),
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
        setSaveStatus("saved");
        setHasUnsavedChanges(false);
        setLastSaveError?.(null);
        clearLocalBackup?.();
        toast.success(`Version v${versionNumber} restaurée !`);
        void refreshData(true, true, { skipCatalogReload: true, silent: true }).catch(() => undefined);
        return true;
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : "Échec de la restauration";
        if (isSubscriptionRequiredError(err) && onSubscriptionRequired) {
          setSaveStatus("saved");
          setLastSaveError?.(null);
          toast.error(msg);
          onSubscriptionRequired();
          return false;
        }
        setSaveStatus(isRevisionConflict(msg) ? "conflict" : "error");
        setLastSaveError?.(msg);
        toast.error(msg);
        return false;
      } finally {
        isRollingBackRef.current = false;
      }
    },
    [
      clearLocalBackup,
      confirmedServerRevision,
      currentTheme,
      onRollbackApplied,
      onSubscriptionRequired,
      pushState,
      refreshData,
      setDraftLayout,
      setHasUnsavedChanges,
      setLastSaveError,
      setSaveStatus,
      syncServerDraftRevision,
    ]
  );

  return { isPublishing, publishStudio, rollbackVersion };
}
