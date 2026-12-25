import React, { useMemo, useState } from "react";
import { ArrowLeft, Undo2, Redo2, Monitor, Tablet, Smartphone, Maximize2, Eye, Pencil } from "lucide-react";
import { StudioViewport } from "../../store/useStudioStore";
import { SaveStatus } from "../../hooks/useStudioSaveManager";
import type { CustomPageSection, SellerStoreConfig, StoreHistoryEntry } from "../../../../../domains/seller/customPage.types";
import type { Product } from "../../../../../domains/product/product.types";
import type { CatalogLoadStatus } from "../../hooks/studioCatalogLoader";
import { StudioHistoryModal } from "../topbar/StudioHistoryModal";
import { StudioDirectPublishModal } from "../topbar/StudioDirectPublishModal";
import { StudioTopBarRightActions } from "./StudioTopBarRightActions";
import { StudioNavMode } from "./studio.types";
import { evaluatePublishReadiness } from "../../utils/publishReadinessChecks";

interface StudioTopBarProps {
  shopName?: string;
  shopSlug?: string;
  sellerId?: string;
  isPublished?: boolean;
  isPublishing?: boolean;
  hasActiveSubscription?: boolean;
  onOpenSubscriptionModal?: () => void;
  versionNumber?: number;
  draftRevision?: number;
  sectionCount?: number;
  productCount?: number;
  sections?: CustomPageSection[];
  products?: Product[];
  catalogStatus?: CatalogLoadStatus;
  storeConfig?: SellerStoreConfig | null;
  onSelectNavMode?: (mode: StudioNavMode) => void;
  historyList?: StoreHistoryEntry[];
  saveStatus: SaveStatus;
  lastSaveError?: string | null;
  canUndo?: boolean;
  canRedo?: boolean;
  onUndo?: () => void;
  onRedo?: () => void;
  viewport: StudioViewport;
  setViewport?: (vp: StudioViewport) => void;
  onViewportChange?: (vp: StudioViewport) => void;
  isFullWidthCanvas?: boolean;
  onSetFullWidthCanvas?: (next: boolean) => void;
  previewMode?: "edit" | "preview";
  onPreviewModeChange?: (mode: "edit" | "preview") => void;
  onOpenAudit?: () => void;
  onOpenCommandPalette?: () => void;
  onSaveDraft?: () => unknown | Promise<unknown>;
  onPublish: (changeSummary?: string) => boolean | void | Promise<boolean | void>;
  onRollback?: (versionNumber: number) => void;
  onExitStudio?: () => void;
  onOpenSponsorships?: () => void;
}

const VIEWPORT_OPTIONS = [
  { id: "mobile", label: "390px", title: "Mobile (390×844)", icon: Smartphone },
  { id: "tablet", label: "768px", title: "Tablette (768px)", icon: Tablet },
  { id: "desktop", label: "1280px", title: "Bureau (1280px)", icon: Monitor },
] as const;

export const StudioTopBar: React.FC<StudioTopBarProps> = ({
  shopName, shopSlug, sellerId, isPublished = false, isPublishing = false,
  hasActiveSubscription = true, onOpenSubscriptionModal, versionNumber = 1, draftRevision,
  sectionCount, productCount: _productCount, sections, products = [], catalogStatus, storeConfig, onSelectNavMode,
  historyList = [], saveStatus, lastSaveError, canUndo = false, canRedo = false, onUndo, onRedo,
  viewport, setViewport, onViewportChange, isFullWidthCanvas = false, onSetFullWidthCanvas, previewMode = "edit", onPreviewModeChange,
  onOpenAudit, onOpenCommandPalette, onSaveDraft, onPublish, onRollback,
  onExitStudio, onOpenSponsorships,
}) => {
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [isPublishModalOpen, setIsPublishModalOpen] = useState(false);
  const [changeSummary, setChangeSummary] = useState("");
  const [localPublishing, setLocalPublishing] = useState(false);
  const [publishError, setPublishError] = useState<string | null>(null);
  const [publishFailed, setPublishFailed] = useState(false);

  const readinessReport = useMemo(() => {
    if (!isPublishModalOpen || !sections) return undefined;
    return evaluatePublishReadiness({
      storeConfig, sections, products, catalogStatus,
      draftRevision,
      currentVersionNumber: versionNumber,
      hasUnsavedChanges: saveStatus === "unsaved" || saveStatus === "saving",
    });
  }, [isPublishModalOpen, catalogStatus, draftRevision, products, saveStatus, sections, storeConfig, versionNumber]);

  const effectivePublishing = isPublishing || localPublishing;
  const publishingLockRef = React.useRef(false);
  const modalPublishError =
    publishError ?? (publishFailed ? lastSaveError || "La publication a échoué. Vérifiez votre connexion ou corrigez les blocages puis réessayez." : null);

  const handleConfirmPublish = async () => {
    if (effectivePublishing || publishingLockRef.current) return;
    publishingLockRef.current = true;
    setPublishError(null);
    setPublishFailed(false);
    try {
      const outcome = onPublish(changeSummary.trim() || undefined);
      if (outcome !== null && typeof outcome === "object" && "then" in outcome && typeof outcome.then === "function") {
        setLocalPublishing(true);
        const resolved = await outcome;
        if (resolved === false) { setPublishFailed(true); return; }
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

  const handleViewport = (vp: StudioViewport) => {
    onSetFullWidthCanvas?.(false);
    setViewport?.(vp);
    onViewportChange?.(vp);
  };

  return (
    <>
      <header
        data-testid="studio-topbar"
        className="h-[48px] bg-[var(--studio-white)] border-b border-[var(--studio-border)] px-3 flex items-center justify-between gap-3 sticky top-0 z-30 shrink-0"
      >
        <div className="flex items-center gap-2 min-w-0">
          {onExitStudio && (
            <button
              type="button" data-testid="topbar-exit-dashboard-btn" onClick={onExitStudio} aria-label="Retour au tableau de bord" title="Retour au tableau de bord marchand"
              className="h-7 px-2 rounded-md border border-[var(--studio-border)] hover:bg-[var(--studio-surface-hover)] text-[var(--studio-text)] hover:text-[var(--studio-black)] flex items-center gap-1.5 text-[11.5px] font-medium transition-colors cursor-pointer shrink-0 whitespace-nowrap"
            >
              <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden xl:inline">Tableau de bord</span>
            </button>
          )}
          <div className="min-w-0 flex items-baseline gap-2">
            <h1 className="text-[13px] font-semibold tracking-tight text-[var(--studio-black)] truncate max-w-[160px] lg:max-w-[220px]">
              {shopName || "Ma Boutique"}
            </h1>
            <span className="hidden xl:inline-flex items-center gap-1.5 text-[11.5px] text-[var(--studio-muted)] whitespace-nowrap shrink-0 tabular-nums">
              <span aria-hidden="true">·</span>
              <span className={isPublished ? "text-[var(--studio-green)] font-medium" : "text-[var(--studio-text)] font-medium"}>
                {isPublished ? `Publié v${versionNumber}` : "Brouillon"}
              </span>
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <div className="flex items-center bg-[var(--studio-surface-subtle)] p-0.5 rounded-lg border border-[var(--studio-border)]" role="group" aria-label="Historique">
            <button
              type="button" onClick={onUndo} disabled={!canUndo} title="Annuler (Ctrl+Z)" aria-label="Annuler"
              className="w-6.5 h-6.5 flex items-center justify-center rounded-md text-[var(--studio-text)] hover:text-[var(--studio-black)] hover:bg-[var(--studio-surface-elevated)] disabled:opacity-35 disabled:pointer-events-none transition-colors cursor-pointer"
            >
              <Undo2 className="w-3.5 h-3.5" />
            </button>
            <button
              type="button" onClick={onRedo} disabled={!canRedo} title="Rétablir (Ctrl+Y)" aria-label="Rétablir"
              className="w-6.5 h-6.5 flex items-center justify-center rounded-md text-[var(--studio-text)] hover:text-[var(--studio-black)] hover:bg-[var(--studio-surface-elevated)] disabled:opacity-35 disabled:pointer-events-none transition-colors cursor-pointer"
            >
              <Redo2 className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="hidden md:flex items-center bg-[var(--studio-surface-subtle)] p-0.5 rounded-lg border border-[var(--studio-border)]" data-testid="topbar-viewport-switcher" role="group" aria-label="Taille d'écran">
            {VIEWPORT_OPTIONS.map((vp) => {
              const Icon = vp.icon;
              const active = !isFullWidthCanvas && viewport === vp.id;
              return (
                <button
                  key={vp.id} type="button" data-testid={`topbar-vp-${vp.id}`} aria-pressed={active} title={vp.title} onClick={() => handleViewport(vp.id)}
                  className={`h-6.5 px-2 rounded-md text-[11px] font-medium flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap shrink-0 tabular-nums ${
                    active ? "bg-[var(--studio-surface-elevated)] text-[var(--studio-black)] shadow-2xs font-semibold" : "text-[var(--studio-muted)] hover:text-[var(--studio-black)]"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" /><span className="hidden lg:inline">{vp.label}</span>
                </button>
              );
            })}
            {onSetFullWidthCanvas && (
              <button
                type="button" data-testid="topbar-vp-full" aria-pressed={isFullWidthCanvas} title="Pleine largeur" onClick={() => { setViewport?.("desktop"); onViewportChange?.("desktop"); onSetFullWidthCanvas(true); }}
                className={`h-6.5 px-2 rounded-md text-[11px] font-medium flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  isFullWidthCanvas ? "bg-[var(--studio-surface-elevated)] text-[var(--studio-black)] shadow-2xs font-semibold" : "text-[var(--studio-muted)] hover:text-[var(--studio-black)]"
                }`}
              >
                <Maximize2 className="w-3.5 h-3.5" /><span className="hidden xl:inline">Plein</span>
              </button>
            )}
          </div>

          {onPreviewModeChange && (
            <button
              type="button" aria-pressed={previewMode === "preview"} onClick={() => onPreviewModeChange(previewMode === "edit" ? "preview" : "edit")}
              className={`h-7 px-2.5 rounded-lg text-[11.5px] font-medium border flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                previewMode === "preview"
                  ? "bg-[var(--studio-primary)] text-[var(--studio-white)] border-[var(--studio-primary)]"
                  : "bg-[var(--studio-surface-elevated)] text-[var(--studio-text)] border-[var(--studio-border)] hover:bg-[var(--studio-surface-hover)] hover:text-[var(--studio-black)]"
              }`}
            >
              {previewMode === "preview" ? <Pencil className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              <span>{previewMode === "preview" ? "Édition" : "Aperçu client"}</span>
            </button>
          )}
        </div>

        <StudioTopBarRightActions
          saveStatus={saveStatus} shopSlug={shopSlug} sellerId={sellerId} isPublished={isPublished}
          hasActiveSubscription={hasActiveSubscription} onOpenSubscriptionModal={onOpenSubscriptionModal}
          onSaveDraft={onSaveDraft} onOpenHistory={onRollback ? () => setIsHistoryOpen(true) : undefined}
          onOpenAudit={onOpenAudit} onOpenCommandPalette={onOpenCommandPalette}
          onOpenSponsorships={onOpenSponsorships}
          onOpenPublishModal={() => {
            if (!hasActiveSubscription && onOpenSubscriptionModal) {
              onOpenSubscriptionModal();
              return;
            }
            setIsPublishModalOpen(true);
          }}
        />
      </header>

      {onRollback && isHistoryOpen && (
        <StudioHistoryModal
          isOpen={isHistoryOpen} onClose={() => setIsHistoryOpen(false)} historyList={historyList}
          currentPublishedVersion={isPublished ? versionNumber : undefined}
          draftSectionCount={sections?.length ?? sectionCount}
          hasUnsavedChanges={saveStatus === "unsaved" || saveStatus === "saving"}
          onRollback={onRollback}
        />
      )}

      {isPublishModalOpen && (
        <StudioDirectPublishModal
          isOpen={isPublishModalOpen}
          onClose={() => { setPublishError(null); setPublishFailed(false); setIsPublishModalOpen(false); }}
          changeSummary={changeSummary} setChangeSummary={setChangeSummary}
          isPublishing={effectivePublishing} publishError={modalPublishError}
          readinessReport={readinessReport} onNavigateToFix={onSelectNavMode}
          onConfirm={() => void handleConfirmPublish()}
        />
      )}
    </>
  );
};
