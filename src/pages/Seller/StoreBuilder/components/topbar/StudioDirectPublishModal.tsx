import React, { useEffect } from "react";
import { AlertCircle, AlertTriangle, CheckCircle2, Layers, Loader2, PackageCheck, UploadCloud, X } from "lucide-react";
import { PublishCheckIssue, PublishReadinessReport } from "../../utils/publishReadinessChecks";
import { StudioNavMode } from "../studio/studio.types";
import { useStudioStore } from "../../store/useStudioStore";

interface StudioDirectPublishModalProps {
  isOpen: boolean;
  onClose: () => void;
  changeSummary: string;
  setChangeSummary: (v: string) => void;
  onConfirm: () => void;
  isPublishing?: boolean;
  publishError?: string | null;
  readinessReport?: PublishReadinessReport;
  onNavigateToFix?: (targetNav: StudioNavMode) => void;
  onSelectSectionToFix?: (sectionId: string) => void;
}

export const StudioDirectPublishModal: React.FC<StudioDirectPublishModalProps> = ({
  isOpen, onClose, changeSummary, setChangeSummary, onConfirm,
  isPublishing = false, publishError = null, readinessReport, onNavigateToFix, onSelectSectionToFix,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isPublishing) onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, isPublishing, onClose]);

  if (!isOpen) return null;

  const hasBlockers = Boolean(readinessReport && readinessReport.blockers.length > 0);
  const warnings = readinessReport?.warnings || [];
  const blockers = readinessReport?.blockers || [];
  const summary = readinessReport?.summary;

  const handleSafeClose = () => {
    if (!isPublishing) onClose();
  };

  const handleFixIssue = (issue: PublishCheckIssue) => {
    if (isPublishing) return;
    handleSafeClose();
    if (issue.targetSectionId) {
      if (onSelectSectionToFix) onSelectSectionToFix(issue.targetSectionId);
      else useStudioStore.getState().requestOpenInspector({ sectionId: issue.targetSectionId, tab: "content" });
      return;
    }
    if (issue.targetNav) {
      if (onNavigateToFix) onNavigateToFix(issue.targetNav);
      else useStudioStore.getState().requestOpenInspector({ navMode: issue.targetNav });
    }
  };

  return (
    <div className="fixed inset-0 bg-black/55 backdrop-blur-xs z-50 flex items-center justify-center p-4" onClick={handleSafeClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="publish-modal-title"
        className="bg-[var(--studio-surface-elevated)] text-[var(--studio-black)] rounded-xl max-w-md w-full border border-[var(--studio-border-strong)] shadow-[var(--studio-shadow-float)] overflow-hidden flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
        data-testid="studio-publish-modal"
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--studio-border)] shrink-0">
          <div className="flex items-center gap-2.5">
            <UploadCloud className="w-4 h-4 text-[var(--studio-text)]" />
            <div>
              <h3 id="publish-modal-title" className="text-[14px] font-semibold text-[var(--studio-black)]">Contrôle &amp; Mise en ligne</h3>
              <p className="text-[11.5px] text-[var(--studio-muted)]">Vérification avant déploiement sur la boutique publique</p>
            </div>
          </div>
          <button
            type="button" disabled={isPublishing} onClick={handleSafeClose} aria-label="Fermer"
            className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--studio-muted)] hover:text-[var(--studio-black)] hover:bg-[var(--studio-surface-hover)] disabled:opacity-40 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-3 overflow-y-auto">
          {summary && (
            <div data-testid="publish-summary-card" className="p-3 rounded-xl bg-[var(--studio-surface-subtle)] border border-[var(--studio-border)] space-y-2 text-[11.5px]">
              <div className="flex items-center justify-between font-semibold text-[var(--studio-black)]">
                <span className="flex items-center gap-1.5"><Layers className="w-3.5 h-3.5 text-[var(--studio-muted)]" /><span>Résumé de la publication</span></span>
                <span className="px-2 py-0.5 rounded bg-[var(--studio-primary)] text-[var(--studio-on-primary)] text-[10.5px] tabular-nums">
                  Cible v{summary.nextVersionNumber}{typeof summary.draftRevision === "number" ? ` • rév. #${summary.draftRevision}` : ""}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2 pt-1 text-[var(--studio-text)]">
                <div className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[var(--studio-green)] shrink-0" />
                  <span><strong className="text-[var(--studio-black)]">{summary.visibleSectionCount}</strong> section(s) active(s){summary.hiddenSectionCount > 0 ? ` (${summary.hiddenSectionCount} masquée)` : ""}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <PackageCheck className={`w-3.5 h-3.5 shrink-0 ${summary.catalogVerified ? "text-[var(--studio-green)]" : "text-[var(--studio-amber)]"}`} />
                  <span>{summary.catalogVerified ? `${summary.activeProductCount} produit(s) actif(s)` : summary.catalogStatus === "error" ? "Catalogue non vérifié" : "Chargement catalogue..."}</span>
                </div>
              </div>
              {summary.hasUnsavedChanges && (
                <p className="text-[11px] text-[var(--studio-muted)] border-t border-[var(--studio-border)] pt-1.5">
                  Vos dernières modifications de brouillon seront enregistrées et validées sur le serveur avant la publication.
                </p>
              )}
            </div>
          )}

          {blockers.length > 0 && (
            <div className="space-y-1.5" data-testid="publish-blockers-list">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--studio-red)] block">Blocages à corriger ({blockers.length})</span>
              {blockers.map((issue) => (
                <div key={issue.id} role="alert" className="p-2.5 rounded-lg bg-rose-500/10 border border-rose-500/30 text-[11.5px] text-[var(--studio-black)] flex items-start justify-between gap-2">
                  <div className="flex items-start gap-1.5"><AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[var(--studio-red)]" /><span>{issue.message}</span></div>
                  {(issue.targetNav || issue.targetSectionId) && (
                    <button type="button" disabled={isPublishing} data-testid={`publish-fix-${issue.id}`} onClick={() => handleFixIssue(issue)} className="text-[11px] font-semibold text-[var(--studio-red)] underline shrink-0 cursor-pointer disabled:opacity-40">
                      {issue.actionLabel || "Corriger"}
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}

          {warnings.length > 0 && (
            <div className="space-y-1.5" data-testid="publish-warnings-list">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--studio-amber)] block">Recommandations ({warnings.length})</span>
              {warnings.map((issue) => (
                <div key={issue.id} className="p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/30 text-[11.5px] text-[var(--studio-black)] flex items-start justify-between gap-2">
                  <div className="flex items-start gap-1.5"><AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[var(--studio-amber)]" /><span>{issue.message}</span></div>
                  {(issue.targetNav || issue.targetSectionId) && (
                    <button type="button" disabled={isPublishing} data-testid={`publish-warn-fix-${issue.id}`} onClick={() => handleFixIssue(issue)} className="text-[11px] font-semibold text-[var(--studio-amber)] underline shrink-0 cursor-pointer disabled:opacity-40">
                      {issue.actionLabel || "Compléter"}
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}

          <div className="space-y-1.5">
            <label htmlFor="publish-note-input" className="text-[12px] font-medium text-[var(--studio-text)] block">Note de version (optionnelle)</label>
            <textarea
              id="publish-note-input" disabled={isPublishing} value={changeSummary} onChange={(e) => setChangeSummary(e.target.value)}
              placeholder="Ex : Nouvelle bannière d'ouverture, rayons mis à jour..." rows={2}
              className="w-full text-[12.5px] p-3 bg-[var(--studio-white)] border border-[var(--studio-border-strong)] rounded-lg text-[var(--studio-black)] placeholder:text-[var(--studio-muted)] focus:outline-none focus:border-[var(--studio-focus)] disabled:opacity-60 transition-colors resize-none"
            />
          </div>

          {publishError && (
            <div role="alert" data-testid="publish-modal-error" className="p-2.5 rounded-lg bg-rose-500/10 border border-rose-500/30 text-[11.5px] font-medium text-[var(--studio-red)] flex items-start gap-1.5">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" /><span>{publishError}</span>
            </div>
          )}
        </div>

        <div className="px-5 py-3 border-t border-[var(--studio-border)] bg-[var(--studio-surface-subtle)] flex items-center justify-end gap-2 shrink-0">
          <button type="button" disabled={isPublishing} onClick={handleSafeClose} className="h-9 px-3.5 bg-[var(--studio-surface-elevated)] hover:bg-[var(--studio-surface-hover)] border border-[var(--studio-border-strong)] disabled:opacity-50 text-[var(--studio-text)] hover:text-[var(--studio-black)] text-[12px] font-medium rounded-lg transition-colors cursor-pointer">
            Annuler
          </button>
          <button
            type="button" disabled={isPublishing || hasBlockers} data-testid="confirm-publish-btn" onClick={onConfirm}
            className="h-9 px-4 bg-[var(--studio-primary)] hover:bg-[var(--studio-primary-hover)] disabled:opacity-50 text-[var(--studio-on-primary)] text-[12px] font-semibold rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer"
          >
            {isPublishing ? (<><Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" /><span>Publication en cours...</span></>) : (<span>{publishError ? "Réessayer la publication" : "Confirmer la publication"}</span>)}
          </button>
        </div>
      </div>
    </div>
  );
};
