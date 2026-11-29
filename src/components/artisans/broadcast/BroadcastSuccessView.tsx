import React from 'react';
import { useTranslation } from 'react-i18next';
import { CheckCircle2, PhoneCall } from 'lucide-react';
import { ArtisanJobBroadcast } from '../../../types/artisan';
import { ARTISAN_UI } from '../design/artisanTheme';
import { localizeTradeName } from '../../../utils/artisanI18n';

interface BroadcastSuccessViewProps {
  broadcast: ArtisanJobBroadcast;
  onClose: () => void;
}

export const BroadcastSuccessView: React.FC<BroadcastSuccessViewProps> = ({
  broadcast,
  onClose,
}) => {
  const { t, i18n } = useTranslation();
  const tradeLabel = localizeTradeName(broadcast.tradeId, broadcast.tradeName, i18n.language);

  return (
    <div className="p-6 text-center space-y-4">
      <div className="w-12 h-12 rounded-xl bg-[var(--oa-accent-tint)] text-[var(--oa-accent)] flex items-center justify-center mx-auto">
        <CheckCircle2 className="w-6 h-6" />
      </div>
      <div className="space-y-1.5">
        <h4 className="font-display text-xl font-semibold text-[var(--oa-ink)]">
          {t('artisan_broadcast_success_title')}
        </h4>
        <p className="text-xs text-[var(--oa-ink-secondary)] max-w-md mx-auto leading-relaxed">
          {t('artisan_broadcast_success_msg_prefix')}{' '}
          <strong className="text-[var(--oa-ink)]">{broadcast.title}</strong>{' '}
          {t('artisan_broadcast_success_msg_mid')}{' '}
          {tradeLabel}{' '}
          {t('artisan_broadcast_success_msg_wilaya')} {broadcast.wilaya}.
        </p>
      </div>
      <div className="p-4 rounded-xl bg-[var(--oa-canvas)] border border-[var(--oa-border)] text-xs text-[var(--oa-ink-secondary)] text-start space-y-1">
        <p className="font-semibold text-[var(--oa-ink)] flex items-center gap-1.5">
          <PhoneCall className="w-3.5 h-3.5 text-[var(--oa-accent)]" />
          <span>{t('artisan_broadcast_next_step_title')}</span>
        </p>
        <p className="text-[11px] leading-relaxed">
          {t('artisan_broadcast_next_step_desc')}{' '}
          <strong className="text-[var(--oa-ink)] tabular-nums" dir="ltr">{broadcast.clientPhone}</strong>.
        </p>
      </div>
      <button
        type="button"
        onClick={onClose}
        className={`${ARTISAN_UI.primaryBtn} w-full h-10 text-xs`}
      >
        {t('artisan_broadcast_finish_btn')}
      </button>
    </div>
  );
};
