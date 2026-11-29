import React from 'react';
import { useTranslation } from 'react-i18next';
import { User, Phone, DollarSign } from 'lucide-react';
import { getArtisanCurrency } from '../../../utils/artisanI18n';

interface BroadcastContactSectionProps {
  clientName: string;
  setClientName: (v: string) => void;
  clientPhone: string;
  setClientPhone: (v: string) => void;
  budget: string;
  setBudget: (v: string) => void;
}

export const BroadcastContactSection: React.FC<BroadcastContactSectionProps> = ({
  clientName,
  setClientName,
  clientPhone,
  setClientPhone,
  budget,
  setBudget,
}) => {
  const { t, i18n } = useTranslation();
  const currency = getArtisanCurrency(i18n.language);
  return (
    <div className="p-4 rounded-xl bg-[var(--oa-canvas)] border border-[var(--oa-border)] space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h5 className="text-xs font-semibold text-[var(--oa-ink)] flex items-center gap-1.5">
          <Phone className="w-3.5 h-3.5 text-[var(--oa-accent)]" />
          <span>{t('artisan_broadcast_contact_title')}</span>
        </h5>
        <span className="text-[11px] font-medium text-[var(--oa-accent)]">
          {t('artisan_broadcast_direct_free')}
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="space-y-1">
          <label className="text-[11px] font-semibold text-[var(--oa-ink-secondary)] flex items-center gap-1">
            <User className="w-3 h-3 text-[var(--oa-ink-muted)]" />
            <span>{t('artisan_broadcast_name_label')}</span>
          </label>
          <input
            type="text"
            required
            value={clientName}
            onChange={(e) => setClientName(e.target.value)}
            placeholder={t('artisan_broadcast_name_placeholder')}
            className="w-full h-9 px-3 rounded-lg bg-[var(--oa-surface)] border border-[var(--oa-border-strong)] text-xs font-medium text-[var(--oa-ink)] focus:outline-none focus:border-[var(--oa-accent)]"
          />
        </div>

        <div className="space-y-1">
          <label className="text-[11px] font-semibold text-[var(--oa-ink-secondary)] flex items-center gap-1">
            <Phone className="w-3 h-3 text-[var(--oa-ink-muted)]" />
            <span>{t('artisan_broadcast_phone_label')}</span>
          </label>
          <input
            type="tel"
            required
            value={clientPhone}
            onChange={(e) => setClientPhone(e.target.value)}
            placeholder={t('artisan_broadcast_phone_placeholder')}
            className="w-full h-9 px-3 rounded-lg bg-[var(--oa-surface)] border border-[var(--oa-border-strong)] text-xs font-medium text-[var(--oa-ink)] tabular-nums focus:outline-none focus:border-[var(--oa-accent)]"
          />
        </div>
      </div>

      <div className="space-y-1 pt-2 border-t border-[var(--oa-border)]">
        <label className="text-[11px] font-semibold text-[var(--oa-ink-secondary)] flex items-center gap-1">
          <DollarSign className="w-3 h-3 text-[var(--oa-accent)]" />
          <span>{t('artisan_broadcast_budget_label', { currency })}</span>
        </label>
        <input
          type="number"
          value={budget}
          onChange={(e) => setBudget(e.target.value)}
          placeholder={t('artisan_broadcast_budget_placeholder')}
          className="w-full h-9 px-3 rounded-lg bg-[var(--oa-surface)] border border-[var(--oa-border-strong)] text-xs font-medium text-[var(--oa-ink)] tabular-nums focus:outline-none focus:border-[var(--oa-accent)]"
        />
      </div>
    </div>
  );
};
