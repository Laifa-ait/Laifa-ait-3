import React, { useEffect } from "react";
import { createPortal } from "react-dom";
import { AlertTriangle, X } from "lucide-react";
import { CustomPageSection } from "../../../../../domains/seller/customPage.types";
import { useStudioStore } from "../../store/useStudioStore";

interface DeleteSectionModalProps {
  section: CustomPageSection | null;
  onClose: () => void;
  onConfirm: (id: string) => void;
}

export const DeleteSectionModal: React.FC<DeleteSectionModalProps> = ({
  section,
  onClose,
  onConfirm,
}) => {
  const studioTheme = useStudioStore((s) => s.studioTheme);

  useEffect(() => {
    if (!section) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [section, onClose]);

  if (!section) return null;

  const modalContent = (
    <div
      data-studio-theme={studioTheme}
      data-testid="delete-section-modal"
      className="fixed inset-0 bg-black/55 z-50 flex items-center justify-center p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="delete-section-modal-title"
        className="bg-[var(--studio-surface-elevated)] text-[var(--studio-black)] rounded-xl border border-[var(--studio-border-strong)] shadow-[var(--studio-shadow-float)] max-w-md w-full p-6 space-y-4 text-start"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-rose-500/15 border border-rose-500/35 flex items-center justify-center text-[var(--studio-red)] shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <h3 id="delete-section-modal-title" className="text-[16px] font-bold text-[var(--studio-black)]">
              Supprimer la section
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer la confirmation"
            className="w-8 h-8 flex items-center justify-center text-[var(--studio-muted)] hover:text-[var(--studio-black)] hover:bg-[var(--studio-surface-hover)] rounded-lg cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-2 text-[14px] text-[var(--studio-text)]">
          <p>
            Êtes-vous sûr de vouloir supprimer la section{" "}
            <span className="font-bold text-[var(--studio-black)]">
              « {section.title || section.type} »
            </span>{" "}
            de votre page ?
          </p>
          <p className="text-[13px] text-[var(--studio-muted)] bg-[var(--studio-surface-subtle)] p-3 rounded-lg border border-[var(--studio-border)]">
            Les réglages de contenu et de style de ce bloc seront retirés de la page. Vous pourrez toutefois annuler cette action via le bouton Annuler (Ctrl+Z).
          </p>
        </div>

        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="button"
            data-testid="cancel-delete-section-btn"
            onClick={onClose}
            className="h-[40px] px-4 rounded-lg border border-[var(--studio-border-strong)] bg-[var(--studio-surface-elevated)] hover:bg-[var(--studio-surface-hover)] text-[var(--studio-black)] text-[13px] font-semibold cursor-pointer"
          >
            Annuler
          </button>
          <button
            type="button"
            data-testid="confirm-delete-section-btn"
            onClick={() => {
              onConfirm(section.id);
              onClose();
            }}
            className="h-[40px] px-4 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[13px] font-semibold cursor-pointer shadow-xs"
          >
            Confirmer la suppression
          </button>
        </div>
      </div>
    </div>
  );

  if (typeof document !== "undefined" && document.body) {
    return createPortal(modalContent, document.body);
  }
  return modalContent;
};
