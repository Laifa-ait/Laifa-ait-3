import React, { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { AlertTriangle, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';

interface ImmoConfirmDialogProps {
  isOpen: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: 'danger' | 'primary';
  isProcessing?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export const ImmoConfirmDialog: React.FC<ImmoConfirmDialogProps> = ({
  isOpen,
  title,
  description,
  confirmLabel,
  cancelLabel,
  variant = 'danger',
  isProcessing = false,
  onConfirm,
  onCancel,
}) => {
  const { t } = useTranslation();
  const cancelBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    cancelBtnRef.current?.focus();
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isProcessing) {
        onCancel();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, isProcessing, onCancel]);

  if (!isOpen) return null;

  const resolvedConfirm = confirmLabel || t('immo_confirm_default', 'Confirmer');
  const resolvedCancel = cancelLabel || t('immo_cancel_default', 'Annuler');

  const modal = (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="immo-confirm-title"
      className="fixed inset-0 z-[110] h-dvh w-screen bg-[#081E42]/55 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={() => !isProcessing && onCancel()}
    >
      <div
        className="w-full max-w-md bg-white rounded-[24px] p-6 shadow-[0_20px_50px_-12px_rgba(13,43,91,0.35)] border border-[#DCE5F2] space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div
              className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${
                variant === 'danger'
                  ? 'bg-rose-50 text-rose-600 border border-rose-100'
                  : 'bg-[#E7F0FD] text-[#1565F6] border border-[#CFE0FB]'
              }`}
            >
              <AlertTriangle className="w-5 h-5" />
            </div>
            <h2 id="immo-confirm-title" className="text-base font-extrabold text-[#0B1A33] leading-snug">
              {title}
            </h2>
          </div>

          <button
            type="button"
            disabled={isProcessing}
            onClick={onCancel}
            aria-label={t('superapp.close', 'Fermer')}
            className="w-9 h-9 rounded-full flex items-center justify-center text-[#52637A] hover:text-[#0B1A33] hover:bg-[#EDF2FA] transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-xs sm:text-sm text-[#52637A] leading-relaxed">{description}</p>

        <div className="flex items-center justify-end gap-2.5 pt-2">
          <button
            ref={cancelBtnRef}
            type="button"
            disabled={isProcessing}
            onClick={onCancel}
            className="px-4 py-2.5 rounded-full text-xs font-semibold text-[#0B1A33] bg-[#EDF2FA] hover:bg-[#DDE6F4] transition-colors cursor-pointer min-h-[40px]"
          >
            {resolvedCancel}
          </button>
          <button
            type="button"
            disabled={isProcessing}
            onClick={onConfirm}
            className={`px-5 py-2.5 rounded-full text-xs font-bold text-white transition-[transform,background-color] active:scale-[0.97] cursor-pointer min-h-[40px] disabled:opacity-50 ${
              variant === 'danger'
                ? 'bg-rose-600 hover:bg-rose-700'
                : 'olma-soft-navy-cta'
            }`}
          >
            {isProcessing ? t('immo_processing', 'Traitement...') : resolvedConfirm}
          </button>
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modal, document.body) : modal;
};
