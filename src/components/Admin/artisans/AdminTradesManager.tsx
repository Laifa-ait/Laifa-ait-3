import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Tag, Plus, Edit2, Trash2, Check } from 'lucide-react';
import { ArtisanTrade } from '../../../types/artisan';
import { adminSaveTrade, adminDeleteTrade } from '../../../services/artisan.api';
import {
  localizeTradeDescription,
  localizeTradeName,
  localizeTradeSpecialty,
} from '../../../utils/artisanI18n';
import { safeLogger } from "../../../utils/logger";

interface AdminTradesManagerProps {
  trades: ArtisanTrade[];
  onTradesUpdated: () => void;
}

export const AdminTradesManager: React.FC<AdminTradesManagerProps> = ({
  trades,
  onTradesUpdated,
}) => {
  const { t, i18n } = useTranslation();
  const [editingTrade, setEditingTrade] = useState<Partial<ArtisanTrade> | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTrade?.name || !editingTrade?.slug) return;
    setSubmitting(true);
    try {
      const payload: ArtisanTrade = {
        id: editingTrade.id || `trade_${Date.now()}`,
        name: editingTrade.name,
        slug: editingTrade.slug,
        icon: editingTrade.icon || 'Wrench',
        description: editingTrade.description || '',
        specialties: editingTrade.specialties || [],
        popular: editingTrade.popular || false,
        active: editingTrade.active !== undefined ? editingTrade.active : true,
      };
      const res = await adminSaveTrade(payload);
      if (res.success) {
        setEditingTrade(null);
        setIsCreating(false);
        onTradesUpdated();
      }
    } catch (err) {
      safeLogger.error('Failed to save trade category', { err: err });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (tradeId: string) => {
    if (confirmDeleteId !== tradeId) {
      setConfirmDeleteId(tradeId);
      return;
    }
    try {
      const res = await adminDeleteTrade(tradeId);
      if (res.success) {
        setConfirmDeleteId(null);
        onTradesUpdated();
      }
    } catch (err) {
      safeLogger.error('Failed to delete trade category', { err: err });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap justify-between items-center gap-3 bg-white p-4 rounded-2xl border border-zinc-200 shadow-xs">
        <div>
          <h2 className="text-lg font-black text-zinc-900">{t('oa.adm.tr_title')}</h2>
          <p className="text-xs text-zinc-500 font-medium">{t('oa.adm.tr_subtitle')}</p>
        </div>
        <button
          onClick={() => {
            setEditingTrade({ name: '', slug: '', active: true, specialties: [] });
            setIsCreating(true);
          }}
          className="px-4 py-2 rounded-2xl bg-zinc-900 hover:bg-zinc-800 text-white font-bold text-xs flex items-center gap-2 cursor-pointer transition-colors"
        >
          <Plus className="w-4 h-4" />
          <span>{t('oa.adm.tr_add')}</span>
        </button>
      </div>

      {(isCreating || editingTrade) && (
        <form onSubmit={handleSave} className="bg-zinc-50 p-6 rounded-2xl border border-zinc-200 space-y-4">
          <h3 className="font-bold text-zinc-900 text-sm">
            {isCreating ? t('oa.adm.tr_new') : t('oa.adm.tr_edit')}
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-zinc-700 mb-1">{t('oa.adm.tr_name')}</label>
              <input
                type="text"
                required
                value={editingTrade?.name || ''}
                onChange={(e) =>
                  setEditingTrade((prev) => ({
                    ...prev,
                    name: e.target.value,
                    slug: e.target.value.toLowerCase().replace(/\s+/g, '-'),
                  }))
                }
                className="w-full px-3 py-2 rounded-2xl border border-zinc-200 text-xs font-medium bg-white"
                placeholder={t('oa.adm.tr_name_ph')}
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-zinc-700 mb-1">{t('oa.adm.tr_slug')}</label>
              <input
                type="text"
                required
                value={editingTrade?.slug || ''}
                onChange={(e) => setEditingTrade((prev) => ({ ...prev, slug: e.target.value }))}
                className="w-full px-3 py-2 rounded-2xl border border-zinc-200 text-xs font-medium bg-white"
                placeholder={t('oa.adm.tr_slug_ph')}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-zinc-700 mb-1">{t('oa.adm.tr_desc')}</label>
            <textarea
              rows={2}
              value={editingTrade?.description || ''}
              onChange={(e) => setEditingTrade((prev) => ({ ...prev, description: e.target.value }))}
              className="w-full px-3 py-2 rounded-2xl border border-zinc-200 text-xs font-medium bg-white"
              placeholder={t('oa.adm.tr_desc_ph')}
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => {
                setEditingTrade(null);
                setIsCreating(false);
              }}
              className="px-4 py-2 rounded-2xl bg-zinc-200 text-zinc-700 font-bold text-xs cursor-pointer"
            >
              {t('oa.adm.cancel')}
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs cursor-pointer flex items-center gap-1.5"
            >
              <Check className="w-4 h-4" />
              <span>{t('oa.adm.tr_save')}</span>
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {trades.map((trade) => (
          <div key={trade.id} className="bg-white p-5 rounded-2xl border border-zinc-200 shadow-xs space-y-3">
            <div className="flex justify-between items-start gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="p-2 rounded-2xl bg-amber-50 text-amber-700 font-bold shrink-0">
                  <Tag className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <h4 className="font-bold text-zinc-900 text-sm truncate">
                    {localizeTradeName(trade.id, trade.name, i18n.language)}
                  </h4>
                  <p className="text-[11px] text-zinc-400 font-mono truncate">{trade.slug}</p>
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  onClick={() => {
                    setEditingTrade(trade);
                    setIsCreating(false);
                  }}
                  className="p-1.5 rounded-lg text-zinc-500 hover:bg-zinc-100 transition-colors cursor-pointer"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => handleDelete(trade.id)}
                  onBlur={() => setConfirmDeleteId(null)}
                  className={`px-2 py-1.5 rounded-lg transition-colors cursor-pointer text-[11px] font-bold flex items-center gap-1 ${
                    confirmDeleteId === trade.id
                      ? 'bg-red-600 text-white'
                      : 'text-red-500 hover:bg-red-50'
                  }`}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  {confirmDeleteId === trade.id && <span>{t('oa.adm.tr_confirm_del')}</span>}
                </button>
              </div>
            </div>

            <p className="text-xs text-zinc-600 font-medium line-clamp-2">
              {localizeTradeDescription(trade.id, trade.description, i18n.language) || t('oa.adm.tr_no_desc')}
            </p>

            {trade.specialties && trade.specialties.length > 0 && (
              <div className="flex flex-wrap gap-1 pt-1">
                {trade.specialties.slice(0, 3).map((spec, i) => (
                  <span key={i} className="px-2 py-0.5 rounded-lg bg-zinc-100 text-zinc-600 text-[10px] font-bold">
                    {localizeTradeSpecialty(spec, i18n.language)}
                  </span>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};
