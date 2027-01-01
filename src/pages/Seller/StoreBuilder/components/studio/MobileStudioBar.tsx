import React, { Suspense, useState } from "react";
import { SaveStatus } from "../../hooks/useStudioSaveManager";
import { CatalogLoadStatus } from "../../hooks/studioCatalogLoader";
import { useStudioPublishModalController } from "../../hooks/useStudioPublishModalController";
import { CustomPageSection, SellerStoreConfig, StoreHistoryEntry } from "../../../../../domains/seller/customPage.types";
import { Product } from "../../../../../domains/product/product.types";
import { StudioNavMode } from "./studio.types";
import { MobileStudioHeader } from "./MobileStudioHeader";
import { MobileStudioNavigation, MobileStudioColumn } from "./MobileStudioNavigation";
import { MobileGuidedJourneyBar } from "./MobileGuidedJourneyBar";
import { StudioMobileMenu } from "./StudioMobileMenu";
import { lazyWithRetry } from "../../../../../utils/lazyWithRetry";
import { SectionErrorBoundary } from "../../../../../components/ErrorBoundary";

const StudioDirectPublishModal = lazyWithRetry(
  () => import("../topbar/StudioDirectPublishModal").then((m) => ({ default: m.StudioDirectPublishModal })),
  "StudioDirectPublishModal"
);
const StudioHistoryModal = lazyWithRetry(
  () => import("../topbar/StudioHistoryModal").then((m) => ({ default: m.StudioHistoryModal })),
  "StudioHistoryModal"
);

interface MobileStudioBarProps {
  shopName?: string;
  shopSlug?: string;
  sellerId?: string;
  isPublished: boolean;
  isPublishing?: boolean;
  hasActiveSubscription?: boolean;
  onOpenSubscriptionModal?: () => void;
  versionNumber?: number;
  draftRevision?: number;
  saveStatus: SaveStatus;
  lastSaveError?: string | null;
  canUndo?: boolean;
  canRedo?: boolean;
  onUndo?: () => void;
  onRedo?: () => void;
  mobileColumn: MobileStudioColumn;
  setMobileColumn: (col: MobileStudioColumn) => void;
  navMode: StudioNavMode;
  onSelectNavMode: (mode: StudioNavMode) => void;
  sections: CustomPageSection[];
  puckData?: Record<string, unknown> | null;
  products: Product[];
  catalogStatus?: CatalogLoadStatus;
  storeConfig?: SellerStoreConfig | null;
  historyList?: StoreHistoryEntry[];
  onSaveDraft?: () => unknown | Promise<unknown>;
  onPublish: (changeSummary?: string) => boolean | void | Promise<boolean | void>;
  onRollback?: (versionNumber: number) => boolean | void | Promise<boolean | void>;
  onOpenAudit?: () => void;
  onOpenSponsorships?: () => void;
  onExitStudio?: () => void;
}

export const MobileStudioBar: React.FC<MobileStudioBarProps> = ({
  shopName, shopSlug, sellerId, isPublished, isPublishing = false,
  hasActiveSubscription = true, onOpenSubscriptionModal, versionNumber = 1,
  draftRevision, saveStatus, lastSaveError, canUndo, canRedo, onUndo, onRedo,
  mobileColumn, setMobileColumn, navMode, onSelectNavMode, sections, puckData, products,
  catalogStatus, storeConfig, historyList = [], onSaveDraft, onPublish,
  onRollback, onOpenAudit, onOpenSponsorships, onExitStudio,
}) => {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);

  const {
    isPublishModalOpen, changeSummary, setChangeSummary, effectivePublishing,
    modalPublishError, readinessReport, openPublishModal, closePublishModal, handleConfirmPublish,
  } = useStudioPublishModalController({
    hasActiveSubscription, onOpenSubscriptionModal, isPublishing, lastSaveError,
    saveStatus, sections, puckData, products, catalogStatus, storeConfig, draftRevision, versionNumber, onPublish,
  });

  const hasPendingEdits =
    saveStatus === "unsaved" ||
    saveStatus === "saving" ||
    saveStatus === "retrying" ||
    saveStatus === "offline" ||
    saveStatus === "error" ||
    saveStatus === "conflict";

  return (
    <>
      <div className="block md:hidden shrink-0">
        <MobileStudioHeader
          shopName={shopName}
          isPublished={isPublished}
          versionNumber={versionNumber}
          hasActiveSubscription={hasActiveSubscription}
          saveStatus={saveStatus}
          canUndo={canUndo}
          canRedo={canRedo}
          onUndo={onUndo}
          onRedo={onRedo}
          onSaveDraft={onSaveDraft}
          onPublish={openPublishModal}
          onOpenMenu={() => setIsMobileMenuOpen(true)}
          onExitStudio={onExitStudio}
        />
        <MobileStudioNavigation
          mobileColumn={mobileColumn}
          setMobileColumn={setMobileColumn}
          sectionCount={sections.length}
        />
        <MobileGuidedJourneyBar
          navMode={navMode}
          onSelectNavMode={onSelectNavMode}
          onSaveDraft={onSaveDraft}
          lastSaveError={lastSaveError}
        />
      </div>

      {isMobileMenuOpen && (
        <StudioMobileMenu
          isOpen={isMobileMenuOpen}
          onClose={() => setIsMobileMenuOpen(false)}
          navMode={navMode}
          onSelectNavMode={onSelectNavMode}
          onSaveDraft={onSaveDraft}
          saveStatus={saveStatus}
          lastSaveError={lastSaveError}
          shopName={shopName}
          shopSlug={shopSlug}
          sellerId={sellerId}
          isPublished={isPublished}
          versionNumber={versionNumber}
          onOpenHistory={onRollback ? () => setIsHistoryOpen(true) : undefined}
          onOpenAudit={onOpenAudit}
          onOpenSponsorships={onOpenSponsorships}
          onExitStudio={onExitStudio}
        />
      )}

      {onRollback && isHistoryOpen && (
        <SectionErrorBoundary fallback={null}><Suspense fallback={null}>
          <StudioHistoryModal
            isOpen={isHistoryOpen}
            onClose={() => setIsHistoryOpen(false)}
            historyList={historyList}
            currentPublishedVersion={isPublished ? versionNumber : undefined}
            draftSectionCount={sections.length}
            hasUnsavedChanges={hasPendingEdits}
            onRollback={onRollback}
          />
        </Suspense></SectionErrorBoundary>
      )}

      {isPublishModalOpen && (
        <SectionErrorBoundary fallback={null}><Suspense fallback={null}>
          <StudioDirectPublishModal
            isOpen={isPublishModalOpen}
            onClose={closePublishModal}
            changeSummary={changeSummary} setChangeSummary={setChangeSummary}
            isPublishing={effectivePublishing} publishError={modalPublishError}
            readinessReport={readinessReport} onNavigateToFix={onSelectNavMode}
            onConfirm={() => void handleConfirmPublish()}
          />
        </Suspense></SectionErrorBoundary>
      )}
    </>
  );
};
