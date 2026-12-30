import React, { Suspense, useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import "./studio-tokens.css";
import { useSellerStudio } from "./hooks/useSellerStudio";
import { StudioWorkspace } from "./StudioWorkspace";
import { lazyWithRetry } from "../../../utils/lazyWithRetry";
import { SectionErrorBoundary } from "../../../components/ErrorBoundary";
import { subscriptionApi } from "../../../services/api/subscription.api";
import type { SubscriptionStatusSummary } from "../../../domains/seller/subscription.types";
import { useStudioStore } from "./store/useStudioStore";
import { Loader2 } from "lucide-react";

const StudioSubscriptionModal = lazyWithRetry(
  () => import("./components/topbar/StudioSubscriptionModal").then((m) => ({ default: m.StudioSubscriptionModal })),
  "StudioSubscriptionModal"
);

interface StoreBuilderActiveProps {
  hasActiveSubscription?: boolean;
}

export const StoreBuilderActive: React.FC<StoreBuilderActiveProps> = ({
  hasActiveSubscription: hasActiveSubProp,
}) => {
  const navigate = useNavigate();
  const studioTheme = useStudioStore((s) => s.studioTheme);
  const [subscriptionStatus, setSubscriptionStatus] = useState<SubscriptionStatusSummary | null>(null);
  const [isSubscriptionModalOpen, setIsSubscriptionModalOpen] = useState(false);

  const refreshSubscriptionStatus = useCallback(async () => {
    try {
      const status = await subscriptionApi.getSellerStatus();
      setSubscriptionStatus(status);
    } catch {
      // Keep studio usable in trial mode if status check fails temporarily
    }
  }, []);

  useEffect(() => {
    void refreshSubscriptionStatus();
  }, [refreshSubscriptionStatus]);

  const hasActiveSubscription =
    subscriptionStatus !== null
      ? Boolean(subscriptionStatus.hasActiveSubscription)
      : Boolean(hasActiveSubProp);

  const handleSubscriptionRequired = useCallback(() => {
    setIsSubscriptionModalOpen(true);
    void refreshSubscriptionStatus();
  }, [refreshSubscriptionStatus]);

  const {
    loading,
    saveStatus,
    lastSaveError,
    conflictServerRev,
    isPublishing,
    storeConfig,
    sections,
    puckData,
    handlePuckDataChange,
    products,
    catalogStatus,
    catalogError,
    catalogTruncated,
    reloadCatalog,
    historyList,
    mediaGallery,
    draftLayout,
    publishedLayout,
    selectedSectionId,
    setSelectedSectionId,
    recoverableBackup,
    applyRecoveredBackup,
    dismissRecoveredBackup,
    addSection,
    addSectionsBatch,
    updateSection,
    reorderSections,
    deleteSection,
    duplicateSection,
    toggleVisibility,
    replaceSections,
    saveStoreConfig,
    uploadMedia,
    deleteMedia,
    isMediaUploading,
    mediaUploadProgress,
    mediaUploadError,
    publishStudio,
    rollbackVersion,
    saveDraftNow,
    forceOverwriteDraft,
    refreshData,
    undo,
    redo,
    canUndo,
    canRedo,
  } = useSellerStudio({ onSubscriptionRequired: handleSubscriptionRequired });

  if (loading) {
    return (
      <div
        data-studio-theme={studioTheme}
        className="flex items-center justify-center min-h-[500px] h-full bg-[var(--studio-background)] text-[var(--studio-black)]"
      >
        <div className="text-center space-y-2.5 p-7 bg-[var(--studio-surface-elevated)] rounded-xl border border-[var(--studio-border-strong)] max-w-xs w-full">
          <Loader2 className="w-6 h-6 text-[var(--studio-black)] animate-spin mx-auto" />
          <p className="text-[13px] font-semibold text-[var(--studio-black)]">
            Chargement de l&apos;éditeur boutique
          </p>
          <p className="text-[12px] text-[var(--studio-muted)]">
            Synchronisation de vos sections et du catalogue
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      data-studio-theme={studioTheme}
      className="flex flex-col h-full bg-[var(--studio-background)] overflow-hidden"
    >
      <StudioWorkspace
        saveStatus={saveStatus}
        lastSaveError={lastSaveError}
        conflictServerRev={conflictServerRev}
        isPublishing={isPublishing}
        hasActiveSubscription={hasActiveSubscription}
        onOpenSubscriptionModal={() => setIsSubscriptionModalOpen(true)}
        storeConfig={storeConfig}
        draftLayout={draftLayout}
        publishedLayout={publishedLayout}
        sections={sections}
        puckData={puckData}
        onPuckDataChange={handlePuckDataChange}
        products={products}
        catalogStatus={catalogStatus}
        catalogError={catalogError}
        catalogTruncated={catalogTruncated}
        onReloadCatalog={reloadCatalog}
        historyList={historyList}
        mediaGallery={mediaGallery}
        onUploadMedia={uploadMedia}
        onDeleteMedia={deleteMedia}
        isMediaUploading={isMediaUploading}
        mediaUploadProgress={mediaUploadProgress}
        mediaUploadError={mediaUploadError}
        selectedSectionId={selectedSectionId}
        setSelectedSectionId={setSelectedSectionId}
        recoverableBackup={recoverableBackup}
        onRestoreBackup={applyRecoveredBackup}
        onDismissBackup={dismissRecoveredBackup}
        onReloadServerVersion={() => refreshData(true)}
        onForceOverwriteDraft={forceOverwriteDraft}
        addSection={addSection}
        addSectionsBatch={addSectionsBatch}
        updateSection={updateSection}
        reorderSections={reorderSections}
        deleteSection={deleteSection}
        duplicateSection={duplicateSection}
        toggleVisibility={toggleVisibility}
        saveStoreConfig={saveStoreConfig}
        onSaveDraft={saveDraftNow}
        onReplaceSections={replaceSections}
        publishStudio={publishStudio}
        onRollback={rollbackVersion}
        onExitStudio={() => navigate("/dashboard/seller")}
        onOpenSponsorships={() => navigate("/dashboard/seller/sponsorships")}
        undo={undo}
        redo={redo}
        canUndo={canUndo}
        canRedo={canRedo}
      />

      {isSubscriptionModalOpen && (
        <SectionErrorBoundary fallback={null}>
          <Suspense fallback={null}>
            <StudioSubscriptionModal
              isOpen={isSubscriptionModalOpen}
              onClose={() => setIsSubscriptionModalOpen(false)}
              statusSummary={subscriptionStatus}
              onStatusUpdated={refreshSubscriptionStatus}
            />
          </Suspense>
        </SectionErrorBoundary>
      )}
    </div>
  );
};

export default StoreBuilderActive;
