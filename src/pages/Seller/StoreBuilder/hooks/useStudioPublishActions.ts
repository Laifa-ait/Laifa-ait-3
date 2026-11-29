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
  pushState: (newSections: CustomPageSection[], newTheme?: CustomPageTheme, label?: string) => void;
  currentTheme?: CustomPageTheme;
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
    pushState,
    currentTheme,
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
        toast.success("Votre boutique est publiée en ligne !");
        await refreshData(true, true, { skipCatalogReload: true, silent: true });
        return true;
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : "Échec de la publication";
        setSaveStatus(isRevisionConflict(msg) ? "conflict" : "error");
        toast.error(msg);
        return false;
      } finally {
        isPublishingRef.current = false;
        setIsPublishing(false);
      }
    },
    [refreshData, saveDraft, sectionsRef, setHasUnsavedChanges, setPublishedLayout, setSaveStatus]
  );

  const rollbackVersion = useCallback(
    async (versionNumber: number): Promise<boolean> => {
      if (isRollingBackRef.current) return false;
      isRollingBackRef.current = true;
      try {
        setSaveStatus("saving");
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
          pushState(res.data.sections, currentTheme, `Restauration v${versionNumber}`);
        }
        setSaveStatus("saved");
        setHasUnsavedChanges(false);
        toast.success(`Version v${versionNumber} restaurée !`);
        await refreshData(true, true, { skipCatalogReload: true, silent: true });
        return true;
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : "Échec de la restauration";
        setSaveStatus(isRevisionConflict(msg) ? "conflict" : "error");
        toast.error(msg);
        return false;
      } finally {
        isRollingBackRef.current = false;
      }
    },
    [
      confirmedServerRevision,
      currentTheme,
      pushState,
      refreshData,
      setDraftLayout,
      setHasUnsavedChanges,
      setSaveStatus,
      syncServerDraftRevision,
    ]
  );

  return { isPublishing, publishStudio, rollbackVersion };
}
