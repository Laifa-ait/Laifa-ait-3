import React, { useState } from 'react';
import toast from 'react-hot-toast';
import { Plus, Trash2, Tag, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { ArtisanProfile, ArtisanService } from '../../../types/artisan';
import { addArtisanService, deleteArtisanService } from '../../../services/artisan.api';
import { ARTISAN_UI } from '../design/artisanTheme';
import { formatArtisanAmount, getArtisanCurrency, localizeArtisanError } from '../../../utils/artisanI18n';

interface ArtisanServicesTabProps {
  profile: ArtisanProfile;
  onProfileUpdated: () => Promise<void>;
}

const INPUT_CLS =
  'w-full h-10 px-3 rounded-lg bg-[var(--oa-canvas)] border border-[var(--oa-border-strong)] text-xs font-medium text-[var(--oa-ink)] focus:outline-none focus:border-[var(--oa-accent)]';

const PRICE_UNIT_KEYS: Record<NonNullable<ArtisanService['priceUnit']>, string> = {
  heure: 'oa.dash.srv_unit_hour',
  m2: 'oa.dash.srv_unit_m2',
  jour: 'oa.dash.srv_unit_day',
  forfait: 'oa.dash.srv_unit_forfait',
  prestation: 'oa.dash.srv_unit_quote',
};

export const ArtisanServicesTab: React.FC<ArtisanServicesTabProps> = ({
  profile, onProfileUpdated,
}) => {
  const { t, i18n } = useTranslation();
  const currency = getArtisanCurrency(i18n.language);
  const [showAddModal, setShowAddModal] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [startingPrice, setStartingPrice] = useState<number | ''>('');
  const [priceUnit, setPriceUnit] = useState<ArtisanService['priceUnit']>('forfait');
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const handleAddService = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setSaving(true);
    try {
      const res = await addArtisanService({
        artisanId: profile.id,
        title: title.trim(),
        description: description.trim(),
        priceStartingFrom: startingPrice ? Number(startingPrice) : undefined,
        priceUnit,
        isActive: true,
      });
      if (!res.success) {
        toast.error(localizeArtisanError(res.error, i18n.language) || t('oa.dash.srv_err_add'));
        return;
      }
      toast.success(t('oa.dash.srv_toast_added'));
      setShowAddModal(false);
      setTitle('');
      setDescription('');
      setStartingPrice('');
      await onProfileUpdated();
    } catch {
      toast.error(t('oa.dash.srv_err_add'));
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteService = async (serviceId: string) => {
    setDeletingId(serviceId);
    try {
      const res = await deleteArtisanService(serviceId);
      if (!res.success) {
        toast.error(localizeArtisanError(res.error, i18n.language) || t('oa.dash.srv_err_delete'));
        return;
      }
      toast.success(t('oa.dash.srv_toast_deleted'));
      await onProfileUpdated();
    } catch {
      toast.error(t('oa.dash.srv_err_delete'));
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-semibold text-[var(--oa-ink)]">
            {t('oa.dash.srv_heading')}
          </h2>
          <p className="text-xs text-[var(--oa-ink-muted)] mt-0.5">{t('oa.dash.srv_sub')}</p>
        </div>
        <button
          type="button"
          onClick={() => setShowAddModal(true)}
          className={`${ARTISAN_UI.primaryBtn} h-10 px-4 text-xs`}
        >
          <Plus className="w-4 h-4" />
          <span>{t('oa.dash.srv_add')}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {(profile.services || []).length > 0 ? (
          profile.services.map((srv) => (
            <div
              key={srv.id}
              className="p-5 rounded-xl bg-[var(--oa-surface)] border border-[var(--oa-border)] flex flex-col justify-between space-y-3"
            >
              <div className="space-y-1.5">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-semibold text-[var(--oa-ink)] text-sm leading-snug">{srv.title}</h3>
                  <button
                    type="button"
                    disabled={deletingId === srv.id}
                    onClick={() => handleDeleteService(srv.id)}
                    aria-label={t('oa.dash.offer_delete')}
                    className="text-[var(--oa-ink-muted)] hover:text-rose-600 p-1 rounded-lg hover:bg-rose-50 transition-colors cursor-pointer disabled:opacity-40"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                {srv.description && (
                  <p className="text-xs text-[var(--oa-ink-secondary)] leading-relaxed">{srv.description}</p>
                )}
              </div>

              <div className="pt-2.5 border-t border-[var(--oa-border)] flex items-center justify-between">
                <span className="text-xs font-semibold text-[var(--oa-accent)] tabular-nums">
                  {srv.priceStartingFrom
                    ? `${t('oa.dash.srv_from_prefix')} ${formatArtisanAmount(srv.priceStartingFrom, i18n.language)}`
                    : t('oa.dash.srv_unit_quote')}
                </span>
                <span className="text-[11px] font-medium text-[var(--oa-ink-muted)]">
                  {t(PRICE_UNIT_KEYS[srv.priceUnit || 'forfait'])}
                </span>
              </div>
            </div>
          ))
        ) : (
          <div className="col-span-full p-12 text-center bg-[var(--oa-surface)] rounded-xl border border-[var(--oa-border)] space-y-2">
            <Tag className="w-7 h-7 mx-auto text-[var(--oa-ink-muted)]" />
            <p className="font-display text-base font-semibold text-[var(--oa-ink)]">
              {t('oa.dash.srv_empty_title')}
            </p>
            <p className="text-xs text-[var(--oa-ink-muted)]">{t('oa.dash.srv_empty_desc')}</p>
          </div>
        )}
      </div>

      {showAddModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0E1A1C]/60 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-[var(--oa-surface)] rounded-2xl max-w-md w-full p-6 shadow-xl border border-[var(--oa-border)] space-y-4">
            <div className="flex items-center justify-between border-b border-[var(--oa-border)] pb-3">
              <h3 className="font-display text-lg font-semibold text-[var(--oa-ink)]">
                {t('oa.dash.srv_add')}
              </h3>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                aria-label={t('oa.common.close')}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--oa-ink-muted)] hover:text-[var(--oa-ink)] hover:bg-[var(--oa-canvas)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleAddService} className="space-y-3.5">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[var(--oa-ink-secondary)]">
                  {t('oa.dash.form_title_label')}
                </label>
                <input
                  type="text"
                  required
                  placeholder={t('oa.dash.srv_title_ph')}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className={INPUT_CLS}
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-[var(--oa-ink-secondary)]">
                  {t('oa.dash.offer_desc')}
                </label>
                <textarea
                  rows={2}
                  placeholder={t('oa.dash.srv_desc_ph')}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full p-3 rounded-lg bg-[var(--oa-canvas)] border border-[var(--oa-border-strong)] text-xs font-medium text-[var(--oa-ink)] focus:outline-none focus:border-[var(--oa-accent)]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[var(--oa-ink-secondary)]">
                    {t('oa.dash.srv_price_label', { currency })}
                  </label>
                  <input
                    type="number"
                    placeholder="3000"
                    value={startingPrice}
                    onChange={(e) => setStartingPrice(e.target.value ? parseInt(e.target.value, 10) : '')}
                    className={`${INPUT_CLS} tabular-nums`}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[var(--oa-ink-secondary)]">
                    {t('oa.dash.srv_unit_label')}
                  </label>
                  <select
                    value={priceUnit}
                    onChange={(e) => setPriceUnit(e.target.value as ArtisanService['priceUnit'])}
                    className={INPUT_CLS}
                  >
                    <option value="forfait">{t('oa.dash.srv_unit_forfait')}</option>
                    <option value="heure">{t('oa.dash.srv_unit_hour')}</option>
                    <option value="jour">{t('oa.dash.srv_unit_day')}</option>
                    <option value="m2">{t('oa.dash.srv_unit_m2')}</option>
                    <option value="prestation">{t('oa.dash.srv_unit_quote')}</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-[var(--oa-border)]">
                <button type="button" onClick={() => setShowAddModal(false)} className={`${ARTISAN_UI.secondaryBtn} h-10 px-4 text-xs`}>
                  {t('oa.quotes.cancel_request')}
                </button>
                <button type="submit" disabled={saving} className={`${ARTISAN_UI.primaryBtn} h-10 px-5 text-xs`}>
                  {saving ? t('oa.dash.form_saving') : t('oa.dash.add_btn')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
