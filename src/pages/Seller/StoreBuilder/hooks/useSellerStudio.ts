import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { apiGet, apiPut } from "../../../../lib/api";
import { useAuth } from "../../../../context/AuthContext";
import {
  StoreConfig, StoreLayoutVersion, StudioDataResponse,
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

export type { SaveStatus, CatalogLoadStatus, RefreshStudioOptions };

export function useSellerStudio() {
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

  const selectSectionInStore = useStudioStore((s) => s.selectSection);
  const setSelectedSectionId = useCallback(
    (id: string | null) => { setSelectedSectionIdState(id); selectSectionInStore(id); },
    [selectSectionInStore]
  );

  const backupKey = currentUser?.uid ? `olmart_studio_backup_${currentUser.uid}` : "olmart_studio_unsaved_backup";
  const saveManager = useStudioSaveManager({ debounceMs: 1500, maxRetries: 3, backupKey });
  const {
    saveStatus, setSaveStatus, hasUnsavedChanges, setHasUnsavedChanges,
    saveDraft, triggerAutoSave, syncServerDraftRevision, retryCount, lastSaveError,
    recoverableBackup, checkRecoverableBackup, clearLocalBackup, dismissRecoveryBanner, confirmedServerRevision,
  } = saveManager;

  const persistThemeRestore = useCallback(async (restoredTheme: CustomPageTheme) => {
    setStoreConfig((prev) => (prev ? { ...prev, theme: restoredTheme } : prev));
    try {
      const response = await apiPut<{ success: boolean; data: StoreConfig }>("/api/v1/seller/store/config", { theme: restoredTheme });
      if (response?.data) setStoreConfig(response.data);
    } catch { /* Silent restore fallback */ }
  }, []);

  const historyStorageKey = currentUser?.uid ? `olmart_studio_history_${currentUser.uid}` : "olmart_studio_history_session";
  const {
    sections, setSectionsDirectly, resetHistory, pushState, pushThemeState,
    undo, redo, canUndo, canRedo, currentActionLabel, historyDepth, futureDepth,
  } = useStudioUndoRedo(draftLayout?.sections || [], triggerAutoSave, {
    storageKey: historyStorageKey,
    initialTheme: storeConfig?.theme,
    onThemeChange: (restoredTheme) => { void persistThemeRestore(restoredTheme); },
  });

  const reloadCatalog = useCallback(async () => {
    setCatalogStatus("loading");
    setCatalogError(null);
    const outcome = await fetchSellerCatalogSafely();
    if (outcome.ok) {
      setProducts(outcome.products);
      setCatalogTruncated(outcome.truncated);
      setCatalogStatus("loaded");
    } else {
      setCatalogStatus("error");
      setCatalogError(outcome.errorMessage);
    }
  }, []);

  const refreshData = useCallback(
    async (
      discardLocalBackup = false,
      preserveUndoHistory = false,
      options?: RefreshStudioOptions
    ) => {
      if (!currentUser?.uid) { setLoading(false); return; }
      const silent = Boolean(options?.silent);
      const skipCatalogReload = Boolean(options?.skipCatalogReload);
      try {
        if (!silent) setLoading(true);
        if (!skipCatalogReload) {
          setCatalogStatus("loading");
          setCatalogError(null);
        }

        const studioRes = skipCatalogReload
          ? await apiGet<{ success: boolean; data: StudioDataResponse }>("/api/v1/seller/studio")
          : null;
        const bundle = skipCatalogReload ? null : await fetchStudioBundle();
        const resolvedStudioRes = studioRes ?? bundle?.studioRes;

        if (resolvedStudioRes?.data) {
          const data = resolvedStudioRes.data;
          setStoreConfig(data.storeConfig);
          setDraftLayout(data.draftLayout);
          setPublishedLayout(data.publishedLayout);
          setHistoryList(data.historyList || []);
          setMediaGallery(data.mediaGallery || []);
          syncServerDraftRevision(data.draftLayout?.draftRevision);

          const loadedSections = data.draftLayout?.sections || [];
          setSectionsDirectly(loadedSections, data.storeConfig?.theme, preserveUndoHistory);
          if (discardLocalBackup) clearLocalBackup();
          else checkRecoverableBackup(data.draftLayout?.updatedAt, loadedSections);
          if (loadedSections.length > 0) {
            setSelectedSectionIdState((prev) => {
              if (!prev) { selectSectionInStore(loadedSections[0].id); return loadedSections[0].id; }
              return prev;
            });
          }
        }
        if (bundle) {
          if (bundle.catalog.ok) {
            setProducts(bundle.catalog.products);
            setCatalogTruncated(bundle.catalog.truncated);
            setCatalogStatus("loaded");
          } else {
            setProducts([]);
            setCatalogTruncated(false);
            setCatalogStatus("error");
            setCatalogError(bundle.catalog.errorMessage);
          }
        }
        setSaveStatus("idle");
        setHasUnsavedChanges(false);
      } catch {
        toast.error("Impossible de charger votre studio boutique");
        setSaveStatus("error");
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [currentUser?.uid, setSectionsDirectly, selectSectionInStore, setSaveStatus, setHasUnsavedChanges, syncServerDraftRevision, clearLocalBackup, checkRecoverableBackup]
  );

  useEffect(() => { void refreshData(); }, [refreshData]);

  const applyRecoveredBackup = useCallback(() => {
    if (!recoverableBackup?.sections) return;
    if (recoverableBackup.theme) void persistThemeRestore(recoverableBackup.theme);
    pushState(recoverableBackup.sections, recoverableBackup.theme || storeConfig?.theme);
    dismissRecoveryBanner();
    toast.success("Modifications locales restaurées");
  }, [recoverableBackup, pushState, storeConfig?.theme, persistThemeRestore, dismissRecoveryBanner]);

  const dismissRecoveredBackup = useCallback(() => {
    clearLocalBackup();
    toast.success("Sauvegarde locale ignorée");
  }, [clearLocalBackup]);

  const saveStoreConfig = useCallback(async (updatedConfig: Partial<StoreConfig>, options?: { skipUndoPush?: boolean }) => {
    try {
      setSaveStatus("saving");
      if (updatedConfig.theme && !options?.skipUndoPush) pushState(sections, updatedConfig.theme);
      const response = await apiPut<{ success: boolean; data: StoreConfig }>("/api/v1/seller/store/config", updatedConfig);
      if (response?.data) setStoreConfig(response.data);
      setSaveStatus("saved");
      toast.success("Paramètres de la boutique enregistrés");
    } catch (err: unknown) {
      if (updatedConfig.theme) writeLocalStudioThemeBackup(backupKey, updatedConfig.theme, sections);
      setSaveStatus("error");
      toast.error(err instanceof Error ? err.message : "Erreur de sauvegarde des paramètres");
      throw err;
    }
  }, [backupKey, pushState, sections, setSaveStatus]);

  const latestMutationCtxRef = useRef<SectionMutationParams>({
    sections,
    selectedSectionId,
    setSelectedSectionId,
    pushState,
    activeSector: storeConfig?.theme?.sector,
    storeWilaya: storeConfig?.wilaya,
    products,
  });
  latestMutationCtxRef.current = {
    sections,
    selectedSectionId: useStudioStore.getState().selectedSectionId ?? selectedSectionId,
    setSelectedSectionId,
    pushState,
    activeSector: storeConfig?.theme?.sector,
    storeWilaya: storeConfig?.wilaya,
    products,
  };

  // Stable callback identities across renders so React.memo on sections & panels remains effective
  const sectionMutations = useMemo(() => createStableSectionMutationHandlers(latestMutationCtxRef), []);

  const mediaManager = useStudioMediaManager({
    userId: currentUser?.uid, mediaGallery, setMediaGallery, setStoreConfig,
  });

  const { isPublishing, publishStudio, rollbackVersion } = useStudioPublishActions({
    sectionsRef: latestMutationCtxRef,
    saveDraft,
    confirmedServerRevision: confirmedServerRevision ?? null,
    syncServerDraftRevision,
    setPublishedLayout,
    setDraftLayout,
    setSaveStatus,
    setHasUnsavedChanges,
    pushState,
    currentTheme: storeConfig?.theme,
    refreshData,
  });

  const saveDraftNow = useCallback(() => saveDraft(latestMutationCtxRef.current.sections), [saveDraft]);
  const forceOverwriteDraft = useCallback(() => saveDraft(latestMutationCtxRef.current.sections, true), [saveDraft]);

  return {
    loading, saveStatus, isPublishing, hasUnsavedChanges, retryCount, lastSaveError, recoverableBackup,
    applyRecoveredBackup, dismissRecoveredBackup, storeConfig, draftLayout, publishedLayout,
    sections, historyList, mediaGallery, products, catalogStatus, catalogError, catalogTruncated, reloadCatalog,
    selectedSectionId, setSelectedSectionId, ...sectionMutations, saveStoreConfig,
    saveDraftNow, forceOverwriteDraft,
    uploadMedia: mediaManager.uploadMedia, deleteMedia: mediaManager.deleteMedia,
    isMediaUploading: mediaManager.isUploading, mediaUploadProgress: mediaManager.uploadProgress,
    mediaUploadError: mediaManager.uploadError, publishStudio, rollbackVersion, refreshData,
    undo, redo, canUndo, canRedo, resetHistory, pushThemeState, currentActionLabel, historyDepth, futureDepth,
  };
}
