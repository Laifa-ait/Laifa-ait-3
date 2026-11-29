import React from 'react';
import { useTranslation } from 'react-i18next';
import { motion, AnimatePresence } from 'motion/react';
import { X, Send, AlertCircle } from 'lucide-react';
import { BookingCategoryCard } from '../data/artisanBookingCategories';
import { ArtisanJobBroadcast } from '../../../types/artisan';
import { BroadcastPresetSelector } from './BroadcastPresetSelector';
import { BroadcastLocationSection } from './BroadcastLocationSection';
import { BroadcastContactSection } from './BroadcastContactSection';
import { BroadcastSuccessView } from './BroadcastSuccessView';
import { useArtisanBroadcastForm } from './useArtisanBroadcastForm';
import { ARTISAN_UI } from '../design/artisanTheme';
import { localizeTradeName } from '../../../utils/artisanI18n';
import { localizeBookingBadge } from '../../../locales/artisan/bookingPresets';

interface ArtisanJobBroadcastModalProps {
  category: BookingCategoryCard | null;
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: (broadcast: ArtisanJobBroadcast) => void;
}

export const ArtisanJobBroadcastModal: React.FC<ArtisanJobBroadcastModalProps> = ({
  category,
  isOpen,
  onClose,
  onSuccess,
}) => {
  const { t, i18n } = useTranslation();
  const {
    selectedPreset,
    title,
    setTitle,
    description,
    setDescription,
    urgency,
    setUrgency,
    wilaya,
    setWilaya,
    commune,
    setCommune,
    budget,
    setBudget,
    clientName,
    setClientName,
    clientPhone,
    setClientPhone,
    loading,
    error,
    submittedBroadcast,
    communes,
    handleSelectPreset,
    handleSubmit,
  } = useArtisanBroadcastForm({ category, isOpen, onClose, onSuccess });

  if (!isOpen || !category) return null;

  const localizedName = localizeTradeName(category.id, category.name, i18n.language);
  const localizedBadge = localizeBookingBadge(category.badge, i18n.language);

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          onTouchMove={(e) => e.preventDefault()}
          className="fixed inset-0 bg-black/60 backdrop-blur-xs"
        />

        <motion.div
          initial={{ scale: 0.96, opacity: 0, y: 12 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.96, opacity: 0, y: 12 }}
          className="relative w-full max-w-xl bg-[var(--oa-surface)] rounded-2xl shadow-2xl overflow-hidden z-10 my-auto border border-[var(--oa-border)]"
        >
          <div className="relative h-32 sm:h-36 bg-[var(--oa-surface-dark)] overflow-hidden">
            {category.artComponent ? (
              <div className="w-full h-full opacity-85">
                <category.artComponent className="w-full h-full" />
              </div>
            ) : (
              <img
                src={category.image}
                alt={localizedName}
                className="w-full h-full object-cover opacity-55"
              />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-[var(--oa-surface-dark)] via-[var(--oa-surface-dark)]/60 to-transparent pointer-events-none" />
            <button
              type="button"
              onClick={onClose}
              aria-label={t('oa.common.close')}
              className="absolute top-3 end-3 w-8 h-8 rounded-lg bg-black/50 text-white hover:bg-black/75 flex items-center justify-center cursor-pointer transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
            <div className="absolute bottom-3.5 inset-x-5 text-white">
              <p className="text-[11px] font-medium text-[var(--oa-gold)] mb-0.5">
                {localizedBadge}
              </p>
              <h3 className="font-display text-xl font-semibold leading-tight">{localizedName}</h3>
              <p className="text-xs text-white/75 mt-0.5">
                {t('artisan_broadcast_subtitle')}
              </p>
            </div>
          </div>

          {submittedBroadcast ? (
            <BroadcastSuccessView broadcast={submittedBroadcast} onClose={onClose} />
          ) : (
            <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-4 max-h-[72vh] overflow-y-auto">
              {error && (
                <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                  <span>{error}</span>
                </div>
              )}

              <BroadcastPresetSelector
                presets={category.presets}
                selectedPreset={selectedPreset}
                onSelectPreset={handleSelectPreset}
              />

              <div className="space-y-1">
                <label className="text-xs font-semibold text-[var(--oa-ink)]">
                  {t('artisan_broadcast_title_label', "Titre de l'annonce *")}
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={t('artisan_broadcast_title_placeholder', "Ex: Réparation fuite d'eau urgente")}
                  className="w-full h-10 px-3 rounded-lg bg-[var(--oa-canvas)] border border-[var(--oa-border-strong)] text-xs font-medium text-[var(--oa-ink)] focus:outline-none focus:border-[var(--oa-accent)]"
                />
              </div>

              <BroadcastLocationSection
                urgency={urgency}
                setUrgency={setUrgency}
                wilaya={wilaya}
                setWilaya={setWilaya}
                commune={commune}
                setCommune={setCommune}
                communes={communes}
              />

              <div className="space-y-1">
                <label className="text-xs font-semibold text-[var(--oa-ink)]">
                  {t('artisan_broadcast_desc_label', 'Détails des travaux *')}
                </label>
                <textarea
                  required
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder={t('artisan_broadcast_desc_placeholder', "Décrivez l'état des lieux, les symptômes, les dimensions, l'étage...")}
                  className="w-full px-3 py-2.5 rounded-lg bg-[var(--oa-canvas)] border border-[var(--oa-border-strong)] text-xs text-[var(--oa-ink)] focus:outline-none focus:border-[var(--oa-accent)]"
                />
              </div>

              <BroadcastContactSection
                clientName={clientName}
                setClientName={setClientName}
                clientPhone={clientPhone}
                setClientPhone={setClientPhone}
                budget={budget}
                setBudget={setBudget}
              />

              <button
                type="submit"
                disabled={loading}
                className={`${ARTISAN_UI.primaryBtn} w-full h-11 px-4 text-xs disabled:opacity-50`}
              >
                <Send className="w-4 h-4 rtl:rotate-180" />
                <span>
                  {loading
                    ? t('artisan_broadcast_submit_loading', 'Publication en cours...')
                    : t('artisan_broadcast_submit_cta', 'Publier mon annonce aux artisans vérifiés')}
                </span>
              </button>
            </form>
          )}
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
