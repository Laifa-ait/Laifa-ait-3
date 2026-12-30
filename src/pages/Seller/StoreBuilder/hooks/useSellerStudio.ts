import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { apiGet, apiPut } from "../../../../lib/api";
import { useAuth } from "../../../../context/AuthContext";
import {
  CustomPageSection, StoreConfig, StoreLayoutVersion, StudioDataResponse,
  StoreHistoryEntry, MediaGalleryItem, CustomPageTheme,
} from "../../../../domains/seller/customPage.types";
import { Product } from "../../../../domains/product/product.types";
import { toast } from "react-hot-toast";
import { useStudioSaveManager, SaveStatus } from "./useStudioSaveManager";
import { writeLocalStudioThemeBackup } from "./studioBackupStorage";
import { useStudioUndoRedo } from "./useStudioUndoRedo";
import { createStableSectionMutationHandlers, SectionMutationParams } from "./studioSectionMutations";
import { useStudioMediaManager } from "./useStudioMediaManager";
import { useStudioStore } from "../store/useStudioStore";
import { CatalogLoadStatus, fetchSellerCatalogSafely, fetchStudioBundle } from "./studioCatalogLoader";
import { useStudioPublishActions, RefreshStudioOptions } from "./useStudioPublishActions";
import { mergeOlmartSectionsIntoPuckData } from "../engine/puck.data";
import type { OlmartPuckData } from "../engine/puck.types";

export type { SaveStatus, CatalogLoadStatus, RefreshStudioOptions };

export interface UseSellerStudioOptions {
  onSubscriptionRequired?: () => void;
}

export function useSellerStudio(options?: UseSellerStudioOptions) {
  const { currentUser } = useAuth();
  const [loading, setLoading] = useState<boolean>(true);
  const [storeConfig, setStoreConfig] = useState<StoreConfig | null>(null);
  const [draftLayout, setDraftLayout] = useState<StoreLayoutVersion | null>(null);
  const [publishedLayout, setPublishedLayout] = useState<StoreLayoutVersion | null>(null);
  const [historyList, setHistoryList] = useState<StoreHistoryEntry[]>([]);
  const [mediaGallery, setMediaGallery] = useState<MediaGalleryItem[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [catalogStatus, setCatalogStatus] = useState<CatalogLoadStatus>("loading");
  const [catalogError, setCatalogError] = useState<string | null>(null);
  const [catalogTruncated, setCatalogTruncated] = useState<boolean>(false);
  const [selectedSectionId, setSelectedSectionIdState] = useState<string | null>(null);
  const [puckData, setPuckData] = useState<OlmartPuckData | Record<string, unknown> | null>(null);

  const selectSectionInStore = useStudioStore((s) => s.selectSection);
  const setSelectedSectionId = useCallback(
    (id: string | null) => { setSelectedSectionIdState(id); selectSectionInStore(id); },
    [selectSectionInStore]
  );

  const backupKey = currentUser?.uid ? `olmart_studio_backup_${currentUser.uid}` : "olmart_studio_unsaved_backup";
  const handleDraftSaved = useCallback((saved: StoreLayoutVersion) => { setDraftLayout(saved); }, []);
  const saveManager = useStudioSaveManager({ debounceMs: 1000, maxRetries: 2, backupKey, onDraftSaved: handleDraftSaved });
  const {
    saveStatus, setSaveStatus, hasUnsavedChanges, setHasUnsavedChanges,
    saveDraft, triggerAutoSave, syncServerDraftRevision, setLatestPuckData, markSyncedFromServer,
    cancelPendingAutoSave, setExternalWriteLock, hasPendingOrInFlightSave, isSaveInFlight, getConfirmedServerRevision,
    retryCount, lastSaveError, setLastSaveError, recoverableBackup, checkRecoverableBackup, clearLocalBackup, dismissRecoveryBanner, confirmedServerRevision, conflictServerRev,
  } = saveManager;

  const persistThemeRestore = useCallback(async (restoredTheme: CustomPageTheme) => {
    setStoreConfig((prev) => (prev ? { ...prev, theme: restoredTheme } : prev));
    try {
      const response = await apiPut<{ success: boolean; data: StoreConfig }>("/api/v1/seller/store/config", { theme: restoredTheme });
      if (response?.data) setStoreConfig(response.data);
    } catch { /* Silent restore fallback */ }
  }, []);

  const puckDataRef = useRef<OlmartPuckData | Record<string, unknown> | null>(null);
  const isSyncingFromPuckRef = useRef<boolean>(false);
  const shopNameRef = useRef<string | undefined>(undefined);
  shopNameRef.current = storeConfig?.shopName;

  const syncPuckAndAutoSave = useCallback((updatedSections: CustomPageSection[]) => {
    if (!isSyncingFromPuckRef.current && puckDataRef.current) {
      const merged = mergeOlmartSectionsIntoPuckData(puckDataRef.current as OlmartPuckData, updatedSections, shopNameRef.current);
      puckDataRef.current = merged;
      setPuckData(merged);
      setLatestPuckData(merged as unknown as Record<string, unknown>);
    }
    isSyncingFromPuckRef.current = false;
    triggerAutoSave(updatedSections);
  }, [setLatestPuckData, triggerAutoSave]);

  const restorePuckSnapshot = useCallback((restoredPuck: Record<string, unknown> | null) => {
    isSyncingFromPuckRef.current = true;
    puckDataRef.current = restoredPuck; setPuckData(restoredPuck); setLatestPuckData(restoredPuck);
  }, [setLatestPuckData]);

  const historyStorageKey = currentUser?.uid ? `olmart_studio_history_${currentUser.uid}` : "olmart_studio_history_session";
  const {
    sections, setSectionsDirectly, resetHistory, pushState, pushThemeState,
    undo, redo, canUndo, canRedo, currentActionLabel, historyDepth, futureDepth,
  } = useStudioUndoRedo(draftLayout?.sections || [], syncPuckAndAutoSave, {
    storageKey: historyStorageKey, initialTheme: storeConfig?.theme,
    initialPuckData: (draftLayout?.puckData as Record<string, unknown> | undefined) ?? null,
    onThemeChange: (restoredTheme) => { void persistThemeRestore(restoredTheme); },
    onPuckDataRestore: restorePuckSnapshot,
  });

  const reloadCatalog = useCallback(async () => {
    setCatalogStatus("loading"); setCatalogError(null);
    const outcome = await fetchSellerCatalogSafely();
    if (outcome.ok) { setProducts(outcome.products); setCatalogTruncated(outcome.truncated); setCatalogStatus("loaded"); }
    else { setCatalogStatus("error"); setCatalogError(outcome.errorMessage); }
  }, []);

  const refreshData = useCallback(
    async (discardLocalBackup = false, preserveUndoHistory = false, options?: RefreshStudioOptions) => {
      if (!currentUser?.uid) { setLoading(false); return; }
      const silent = Boolean(options?.silent);
      const skipCatalogReload = Boolean(options?.skipCatalogReload);
      try {
        if (!silent) setLoading(true);
        if (!skipCatalogReload) { setCatalogStatus("loading"); setCatalogError(null); }

        const studioRes = skipCatalogReload
          ? await apiGet<{ success: boolean; data: StudioDataResponse }>("/api/v1/seller/studio")
          : null;
        const bundle = skipCatalogReload ? null : await fetchStudioBundle();
        const resolvedStudioRes = studioRes ?? bundle?.studioRes;

        if (resolvedStudioRes?.data) {
          const data = resolvedStudioRes.data;
          setStoreConfig(data.storeConfig); setPublishedLayout(data.publishedLayout);
          setHistoryList(data.historyList || []); setMediaGallery(data.mediaGallery || []);
          const preserveLocalDraft = silent && hasPendingOrInFlightSave();
          if (!preserveLocalDraft) {
            setDraftLayout(data.draftLayout);
            syncServerDraftRevision(data.draftLayout?.draftRevision, !silent);
            const loadedPuck = data.draftLayout?.puckData ?? null;
            puckDataRef.current = loadedPuck; setPuckData(loadedPuck);
            const loadedSections = data.draftLayout?.sections || [];
            markSyncedFromServer(loadedSections, loadedPuck);
            setSectionsDirectly(loadedSections, data.storeConfig?.theme, preserveUndoHistory, loadedPuck);
            if (discardLocalBackup) clearLocalBackup();
            else checkRecoverableBackup(data.draftLayout?.updatedAt, loadedSections, loadedPuck);
            if (loadedSections.length > 0) {
              setSelectedSectionIdState((prev) => (!prev ? (selectSectionInStore(loadedSections[0].id), loadedSections[0].id) : prev));
            }
          }
        }
        if (bundle) {
          if (bundle.catalog.ok) {
            setProducts(bundle.catalog.products); setCatalogTruncated(bundle.catalog.truncated); setCatalogStatus("loaded");
          } else {
            setProducts([]); setCatalogTruncated(false); setCatalogStatus("error"); setCatalogError(bundle.catalog.errorMessage);
          }
        }
        if (!(silent && hasPendingOrInFlightSave())) { setSaveStatus((prev) => (prev === "conflict" ? "conflict" : "idle")); setHasUnsavedChanges(false); }
      } catch {
        if (!silent) {
          toast.error("Impossible de charger votre studio boutique");
          setSaveStatus("error");
        }
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [currentUser?.uid, setSectionsDirectly, selectSectionInStore, setSaveStatus, setHasUnsavedChanges, syncServerDraftRevision, markSyncedFromServer, clearLocalBackup, checkRecoverableBackup, hasPendingOrInFlightSave]
  );

  useEffect(() => { void refreshData(); }, [refreshData]);

  const applyRecoveredBackup = useCallback(() => {
    if (!recoverableBackup?.sections) return;
    if (recoverableBackup.theme) void persistThemeRestore(recoverableBackup.theme);
    if (recoverableBackup.puckData !== undefined) restorePuckSnapshot(recoverableBackup.puckData);
    pushState(recoverableBackup.sections, recoverableBackup.theme || storeConfig?.theme, "Récupération locale", recoverableBackup.puckData);
    dismissRecoveryBanner();
    toast.success("Modifications locales restaurées");
  }, [recoverableBackup, pushState, restorePuckSnapshot, storeConfig?.theme, persistThemeRestore, dismissRecoveryBanner]);

  const dismissRecoveredBackup = useCallback(() => {
    clearLocalBackup();
    toast.success("Sauvegarde locale ignorée");
  }, [clearLocalBackup]);

  const latestMutationCtxRef = useRef<SectionMutationParams>({
    sections, selectedSectionId, setSelectedSectionId, pushState,
    activeSector: storeConfig?.theme?.sector, storeWilaya: storeConfig?.wilaya, products,
  });
  latestMutationCtxRef.current = {
    sections, selectedSectionId: useStudioStore.getState().selectedSectionId ?? selectedSectionId,
    setSelectedSectionId, pushState, activeSector: storeConfig?.theme?.sector, storeWilaya: storeConfig?.wilaya, products,
  };
  const hasUnsavedDraftRef = useRef(hasUnsavedChanges);
  hasUnsavedDraftRef.current = hasUnsavedChanges;

  const saveStoreConfig = useCallback(async (updatedConfig: Partial<StoreConfig>, options?: { skipUndoPush?: boolean; silent?: boolean }) => {
    const currentSections = latestMutationCtxRef.current.sections;
    try {
      setSaveStatus((prev) => (prev === "conflict" || prev === "retrying" || prev === "error" ? prev : "saving"));
      if (updatedConfig.theme && !options?.skipUndoPush) pushState(currentSections, updatedConfig.theme);
      const response = await apiPut<{ success: boolean; data: StoreConfig }>("/api/v1/seller/store/config", updatedConfig);
      if (response?.data) setStoreConfig(response.data);
      setSaveStatus((prev) => (prev === "conflict" || prev === "retrying" || prev === "error" ? prev : hasUnsavedDraftRef.current ? "unsaved" : "saved"));
      if (!options?.silent) toast.success("Paramètres de la boutique enregistrés");
    } catch (err: unknown) {
      if (updatedConfig.theme) writeLocalStudioThemeBackup(backupKey, updatedConfig.theme, currentSections);
      setSaveStatus((prev) => (prev === "conflict" ? "conflict" : "error"));
      toast.error(err instanceof Error ? err.message : "Erreur de sauvegarde des paramètres");
      throw err;
    }
  }, [backupKey, pushState, setSaveStatus]);

  // Stable callback identities across renders so React.memo on sections & panels remains effective
  const sectionMutations = useMemo(() => createStableSectionMutationHandlers(latestMutationCtxRef), []);

  const mediaManager = useStudioMediaManager({ userId: currentUser?.uid, mediaGallery, setMediaGallery, setStoreConfig });

  const handleRollbackApplied = useCallback((restored: StoreLayoutVersion) => {
    const restoredPuck = (restored.puckData as Record<string, unknown> | undefined) ?? null;
    puckDataRef.current = restoredPuck; setPuckData(restoredPuck);
    markSyncedFromServer(restored.sections, restoredPuck);
    setSectionsDirectly(restored.sections, undefined, true, restoredPuck, true);
  }, [markSyncedFromServer, setSectionsDirectly]);

  const { isPublishing, publishStudio, rollbackVersion } = useStudioPublishActions({
    sectionsRef: latestMutationCtxRef, saveDraft, confirmedServerRevision: confirmedServerRevision ?? null,
    getConfirmedServerRevision, isSaveInFlight,
    syncServerDraftRevision, setPublishedLayout, setDraftLayout, setSaveStatus, setHasUnsavedChanges,
    setLastSaveError, clearLocalBackup, cancelPendingAutoSave, setExternalWriteLock, hasPendingOrInFlightSave,
    pushState, currentTheme: storeConfig?.theme, onRollbackApplied: handleRollbackApplied,
    onSubscriptionRequired: options?.onSubscriptionRequired, refreshData,
  });

  const saveDraftNow = useCallback(() => saveDraft(latestMutationCtxRef.current.sections), [saveDraft]);
  const forceOverwriteDraft = useCallback(() => saveDraft(latestMutationCtxRef.current.sections, true), [saveDraft]);

  const handlePuckDataChange = useCallback((nextPuckData: OlmartPuckData, derivedSections: CustomPageSection[]) => {
    isSyncingFromPuckRef.current = true; puckDataRef.current = nextPuckData; setPuckData(nextPuckData);
    setLatestPuckData(nextPuckData as unknown as Record<string, unknown>);
    pushState(derivedSections, undefined, "Édition visuelle Puck", nextPuckData as unknown as Record<string, unknown>);
  }, [pushState, setLatestPuckData]);

  return {
    loading, saveStatus, isPublishing, hasUnsavedChanges, retryCount, lastSaveError, conflictServerRev, recoverableBackup,
    applyRecoveredBackup, dismissRecoveredBackup, storeConfig, draftLayout, publishedLayout,
    sections, puckData, handlePuckDataChange, historyList, mediaGallery, products, catalogStatus, catalogError, catalogTruncated, reloadCatalog,
    selectedSectionId, setSelectedSectionId, ...sectionMutations, saveStoreConfig, saveDraftNow, forceOverwriteDraft,
    uploadMedia: mediaManager.uploadMedia, deleteMedia: mediaManager.deleteMedia, isMediaUploading: mediaManager.isUploading,
    mediaUploadProgress: mediaManager.uploadProgress, mediaUploadError: mediaManager.uploadError, publishStudio, rollbackVersion, refreshData,
    undo, redo, canUndo, canRedo, resetHistory, pushThemeState, currentActionLabel, historyDepth, futureDepth,
  };
}
