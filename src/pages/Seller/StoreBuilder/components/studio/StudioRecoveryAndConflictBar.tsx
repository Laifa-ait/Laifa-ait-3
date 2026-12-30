import React, { useState } from "react";
import { AlertTriangle, RefreshCw, ShieldAlert, UploadCloud } from "lucide-react";
import { SaveStatus } from "../../hooks/useStudioSaveManager";
import { StudioLocalBackupData } from "../../hooks/studioBackupStorage";
import type { CustomPageSection, MediaFolderCategory, MediaGalleryItem } from "../../../../../domains/seller/customPage.types";
import { StudioInlineMediaBanner } from "./StudioInlineMediaBanner";

interface StudioRecoveryAndConflictBarProps {
  saveStatus: SaveStatus;
  lastSaveError?: string | null;
  recoverableBackup?: StudioLocalBackupData | null;
  localSectionCount?: number;
  serverRevision?: number;
  sections?: CustomPageSection[];
  onUploadMedia?: (file: File, options?: { folder?: MediaFolderCategory; allowVideo?: boolean }) => Promise<MediaGalleryItem>;
  onReplaceSections?: (sections: CustomPageSection[]) => void;
  onRestoreBackup?: () => void;
  onDismissBackup?: () => void;
  onReloadServerVersion?: () => void | Promise<void>;
  onForceOverwriteDraft?: () => unknown | Promise<unknown>;
  onRetrySave?: () => void | Promise<unknown>;
}

export const StudioRecoveryAndConflictBar: React.FC<StudioRecoveryAndConflictBarProps> = ({
  saveStatus, lastSaveError, recoverableBackup, localSectionCount, serverRevision,
  sections, onUploadMedia, onReplaceSections, onRestoreBackup, onDismissBackup,
  onReloadServerVersion, onForceOverwriteDraft, onRetrySave,
}) => {
  const [isResolving, setIsResolving] = useState(false);
  const [confirmingOverwrite, setConfirmingOverwrite] = useState(false);
  const inlineMediaBanner = (
    <StudioInlineMediaBanner sections={sections} onUploadMedia={onUploadMedia} onReplaceSections={onReplaceSections} />
  );

  if (saveStatus === "conflict") {
    const handleReload = async () => {
      if (!onReloadServerVersion || isResolving) return;
      setIsResolving(true);
      setConfirmingOverwrite(false);
      try {
        await onReloadServerVersion();
      } finally {
        setIsResolving(false);
      }
    };

    const handleConfirmForceOverwrite = async () => {
      if (!onForceOverwriteDraft || isResolving) return;
      setIsResolving(true);
      try {
        await onForceOverwriteDraft();
        setConfirmingOverwrite(false);
      } finally {
        setIsResolving(false);
      }
    };

    return (
      <>
        {inlineMediaBanner}
        <div
        role="alert"
        data-testid="studio-conflict-banner"
        className="shrink-0 bg-[var(--studio-surface-subtle)] border-b border-[var(--studio-amber-ink)]/40 px-4 py-2.5 flex flex-col gap-2 text-xs text-[var(--studio-black)]"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <AlertTriangle className="w-4 h-4 text-[var(--studio-amber-ink)] shrink-0" />
            <span className="font-medium">
              Conflit de version : cette boutique a été modifiée sur un autre onglet ou appareil.
              {typeof localSectionCount === "number" ? ` (Brouillon local : ${localSectionCount} section(s)` : ""}
              {typeof serverRevision === "number" ? ` • Révision serveur : r${serverRevision})` : typeof localSectionCount === "number" ? ")" : ""}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={isResolving}
              data-testid="studio-conflict-reload-btn"
              onClick={() => void handleReload()}
              className="min-h-[30px] px-2.5 rounded-lg border border-[var(--studio-amber-ink)]/40 bg-[var(--studio-white)] hover:bg-[var(--studio-surface-hover)] text-[var(--studio-amber-ink)] font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Charger la version serveur</span>
            </button>
            <button
              type="button"
              disabled={isResolving}
              data-testid="studio-conflict-overwrite-btn"
              onClick={() => setConfirmingOverwrite(true)}
              className="min-h-[30px] px-2.5 rounded-lg bg-[var(--studio-primary)] hover:bg-[var(--studio-primary-hover)] text-[var(--studio-on-primary)] font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
            >
              <UploadCloud className="w-3.5 h-3.5" />
              <span>Conserver et forcer ma version</span>
            </button>
          </div>
        </div>

        {confirmingOverwrite && (
          <div
            role="alertdialog"
            aria-label="Confirmer l'écrasement serveur"
            data-testid="studio-conflict-confirm-box"
            className="p-2.5 rounded-lg bg-[var(--studio-white)] border border-[var(--studio-red-ink)]/40 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--studio-black)]"
          >
            <span className="flex items-center gap-1.5 font-medium">
              <ShieldAlert className="w-4 h-4 text-[var(--studio-red-ink)] shrink-0" />
              <span>
                Attention : forcer votre version locale écrasera les modifications enregistrées depuis l&apos;autre écran. Confirmez-vous cet écrasement ?
              </span>
            </span>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                disabled={isResolving}
                data-testid="studio-conflict-cancel-overwrite-btn"
                onClick={() => setConfirmingOverwrite(false)}
                className="min-h-[28px] px-2.5 rounded-md border border-[var(--studio-border-strong)] bg-[var(--studio-surface-subtle)] hover:bg-[var(--studio-surface-hover)] text-[var(--studio-text)] font-semibold cursor-pointer"
              >
                Annuler
              </button>
              <button
                type="button"
                disabled={isResolving}
                data-testid="studio-conflict-confirm-overwrite-btn"
                onClick={() => void handleConfirmForceOverwrite()}
                className="min-h-[28px] px-2.5 rounded-md bg-rose-700 hover:bg-rose-800 text-white font-bold cursor-pointer disabled:opacity-50"
              >
                Confirmer l&apos;écrasement serveur
              </button>
            </div>
          </div>
        )}
        </div>
      </>
    );
  }

  if (recoverableBackup && onRestoreBackup) {
    return (
      <>
        {inlineMediaBanner}
        <div
          role="status"
          data-testid="studio-backup-recovery-banner"
          className="shrink-0 bg-[var(--studio-highlight-soft)] border-b border-[var(--studio-accent-ink)]/30 px-4 py-2 flex flex-wrap items-center justify-between gap-3 text-xs text-[var(--studio-black)]"
        >
          <div className="flex items-center gap-2 min-w-0">
            <AlertTriangle className="w-4 h-4 text-[var(--studio-accent-ink)] shrink-0" />
            <span className="font-medium truncate">
              Brouillon local plus récent détecté ({recoverableBackup.sections.length} section{recoverableBackup.sections.length > 1 ? "s" : ""}). Souhaitez-vous le restaurer ?
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {onDismissBackup && (
              <button
                type="button"
                data-testid="studio-dismiss-backup-btn"
                onClick={onDismissBackup}
                className="min-h-[30px] px-2.5 rounded-lg border border-[var(--studio-border-strong)] bg-[var(--studio-white)] hover:bg-[var(--studio-surface-hover)] text-[var(--studio-text)] font-semibold transition-colors cursor-pointer"
              >
                Ignorer
              </button>
            )}
            <button
              type="button"
              data-testid="studio-restore-backup-btn"
              onClick={onRestoreBackup}
              className="min-h-[30px] px-2.5 rounded-lg bg-[var(--studio-primary)] hover:bg-[var(--studio-primary-hover)] text-[var(--studio-on-primary)] font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Restaurer le brouillon</span>
            </button>
          </div>
        </div>
      </>
    );
  }

  if (saveStatus === "error") {
    const handleRetry = async () => {
      if (!onRetrySave || isResolving) return;
      setIsResolving(true);
      try {
        await onRetrySave();
      } finally {
        setIsResolving(false);
      }
    };

    return (
      <>
        {inlineMediaBanner}
        <div
          role="alert"
          data-testid="studio-save-error-banner"
          className="shrink-0 bg-[var(--studio-surface-subtle)] border-b border-[var(--studio-red-ink)]/40 px-4 py-2 flex flex-wrap items-center justify-between gap-3 text-xs text-[var(--studio-black)]"
        >
          <div className="flex items-center gap-2 min-w-0">
            <AlertTriangle className="w-4 h-4 text-[var(--studio-red-ink)] shrink-0" />
            <span className="font-medium truncate">
              {lastSaveError?.trim() || "Erreur lors de l'enregistrement des modifications."}
            </span>
          </div>
          {onRetrySave && (
            <button
              type="button"
              disabled={isResolving}
              data-testid="studio-retry-save-btn"
              onClick={() => void handleRetry()}
              className="min-h-[30px] px-2.5 rounded-lg bg-rose-700 hover:bg-rose-800 text-white font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50 shrink-0"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Réessayer</span>
            </button>
          )}
        </div>
      </>
    );
  }

  return inlineMediaBanner;
};
