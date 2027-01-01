import { useMemo, useRef, useState } from "react";
import type { CustomPageSection, SellerStoreConfig } from "../../../../domains/seller/customPage.types";
import type { Product } from "../../../../domains/product/product.types";
import type { SaveStatus } from "../hooks/useStudioSaveManager";
import type { CatalogLoadStatus } from "../hooks/studioCatalogLoader";
import { evaluatePublishReadiness } from "../utils/publishReadinessChecks";

interface UseStudioPublishModalOptions {
  hasActiveSubscription: boolean;
  onOpenSubscriptionModal?: () => void;
  isPublishing: boolean;
  lastSaveError?: string | null;
  saveStatus: SaveStatus;
  sections?: CustomPageSection[];
  puckData?: Record<string, unknown> | null;
  products?: Product[];
  catalogStatus?: CatalogLoadStatus;
  storeConfig?: SellerStoreConfig | null;
  draftRevision?: number;
  versionNumber: number;
  onPublish: (changeSummary?: string) => boolean | void | Promise<boolean | void>;
}

/**
 * Shared publish modal state, readiness evaluation, and double-submit guard
 * used by both desktop StudioTopBar and MobileStudioBar.
 */
export function useStudioPublishModalController({
  hasActiveSubscription,
  onOpenSubscriptionModal,
  isPublishing,
  lastSaveError,
  saveStatus,
  sections,
  puckData,
  products = [],
  catalogStatus,
  storeConfig,
  draftRevision,
  versionNumber,
  onPublish,
}: UseStudioPublishModalOptions) {
  const [isPublishModalOpen, setIsPublishModalOpen] = useState(false);
  const [changeSummary, setChangeSummary] = useState("");
  const [localPublishing, setLocalPublishing] = useState(false);
  const [publishError, setPublishError] = useState<string | null>(null);
  const [publishFailed, setPublishFailed] = useState(false);
  const publishingLockRef = useRef(false);

  const readinessReport = useMemo(() => {
    if (!isPublishModalOpen || !sections) return undefined;
    return evaluatePublishReadiness({
      storeConfig,
      sections,
      puckData,
      products,
      catalogStatus,
      draftRevision,
      currentVersionNumber: versionNumber,
      hasUnsavedChanges:
        saveStatus === "unsaved" ||
        saveStatus === "saving" ||
        saveStatus === "retrying" ||
        saveStatus === "offline" ||
        saveStatus === "error" ||
        saveStatus === "conflict",
    });
  }, [isPublishModalOpen, catalogStatus, draftRevision, products, puckData, saveStatus, sections, storeConfig, versionNumber]);

  const effectivePublishing = isPublishing || localPublishing;
  const modalPublishError =
    publishError ??
    (publishFailed
      ? lastSaveError || "La publication a échoué. Vérifiez votre connexion ou les alertes puis réessayez."
      : null);

  const openPublishModal = () => {
    if (!hasActiveSubscription && onOpenSubscriptionModal) {
      onOpenSubscriptionModal();
      return;
    }
    setIsPublishModalOpen(true);
  };

  const closePublishModal = () => {
    setPublishError(null);
    setPublishFailed(false);
    setIsPublishModalOpen(false);
  };

  const handleConfirmPublish = async () => {
    if (effectivePublishing || publishingLockRef.current) return;
    if (saveStatus === "conflict") {
      setPublishError("Conflit de version détecté : rechargez la version serveur ou forcez votre brouillon avant de publier.");
      return;
    }
    if (saveStatus === "offline") {
      setPublishError("Impossible de publier hors ligne. Reconnectez-vous d'abord à Internet.");
      return;
    }
    publishingLockRef.current = true;
    setPublishError(null);
    setPublishFailed(false);
    try {
      const outcome = onPublish(changeSummary.trim() || undefined);
      if (outcome !== null && typeof outcome === "object" && "then" in outcome && typeof outcome.then === "function") {
        setLocalPublishing(true);
        const resolved = await outcome;
        if (resolved === false) {
          setPublishFailed(true);
          return;
        }
      } else if (outcome === false) {
        setPublishFailed(true);
        return;
      }
      setChangeSummary("");
      setIsPublishModalOpen(false);
    } catch (err: unknown) {
      setPublishError(err instanceof Error ? err.message : "Échec de la publication. Veuillez réessayer.");
    } finally {
      publishingLockRef.current = false;
      setLocalPublishing(false);
    }
  };

  return {
    isPublishModalOpen,
    changeSummary,
    setChangeSummary,
    effectivePublishing,
    modalPublishError,
    readinessReport,
    openPublishModal,
    closePublishModal,
    handleConfirmPublish,
  };
}
