import React from 'react';
import { useTranslation } from 'react-i18next';
import { CheckCircle2 } from 'lucide-react';
import { ArtisanProfile } from '../../types/artisan';
import { ARTISAN_UI } from './design/artisanTheme';

interface QuoteRequestSuccessProps {
  artisan: ArtisanProfile;
  onClose: () => void;
}

export const QuoteRequestSuccess: React.FC<QuoteRequestSuccessProps> = ({ artisan, onClose }) => {
  const { t } = useTranslation();
  return (
    <div className="text-center py-6 space-y-4">
      <div className="w-12 h-12 rounded-xl bg-[var(--oa-accent-tint)] text-[var(--oa-accent)] flex items-center justify-center mx-auto">
        <CheckCircle2 className="w-6 h-6" />
      </div>
      <div className="space-y-1.5">
        <h3 className="font-display text-xl font-semibold text-[var(--oa-ink)]">
          {t("oa.quotes.success_title")}
        </h3>
        <p className="text-xs text-[var(--oa-ink-secondary)] leading-relaxed max-w-sm mx-auto">
          {t("oa.quotes.success_desc_pre")}{" "}
          <strong className="text-[var(--oa-ink)]">{artisan.fullName}</strong>{" "}
          {t("oa.quotes.success_desc_post")}
        </p>
      </div>
      <button
        type="button"
        onClick={onClose}
        className={`${ARTISAN_UI.primaryBtn} h-10 px-6 text-xs`}
      >
        {t("oa.common.close")}
      </button>
    </div>
  );
};
