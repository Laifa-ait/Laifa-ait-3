import React from 'react';
import { Calendar } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { WilayaCommuneSelector } from '../WilayaCommuneSelector';
import { getArtisanCurrency } from '../../../utils/artisanI18n';

interface QuoteRequestFormFieldsProps {
  clientName: string;
  setClientName: (v: string) => void;
  clientPhone: string;
  setClientPhone: (v: string) => void;
  clientEmail: string;
  setClientEmail: (v: string) => void;
  estimatedBudget: number | undefined;
  setEstimatedBudget: (v: number | undefined) => void;
  title: string;
  setTitle: (v: string) => void;
  description: string;
  setDescription: (v: string) => void;
  wilaya: string;
  setWilaya: (v: string) => void;
  commune: string;
  setCommune: (v: string) => void;
  address: string;
  setAddress: (v: string) => void;
  urgency: 'urgent' | 'standard' | 'flexible';
  setUrgency: (v: 'urgent' | 'standard' | 'flexible') => void;
  preferredDate: string;
  setPreferredDate: (v: string) => void;
}

export const QuoteRequestFormFields: React.FC<QuoteRequestFormFieldsProps> = ({
  clientName,
  setClientName,
  clientPhone,
  setClientPhone,
  clientEmail,
  setClientEmail,
  estimatedBudget,
  setEstimatedBudget,
  title,
  setTitle,
  description,
  setDescription,
  wilaya,
  setWilaya,
  commune,
  setCommune,
  address,
  setAddress,
  urgency,
  setUrgency,
  preferredDate,
  setPreferredDate,
}) => {
  const { t, i18n } = useTranslation();
  const currency = getArtisanCurrency(i18n.language);

  const fieldCls =
    "w-full h-10 px-3 rounded-lg bg-[var(--oa-canvas)] border border-[var(--oa-border-strong)] text-xs font-medium text-[var(--oa-ink)] focus:outline-none focus:border-[var(--oa-accent)]";

  return (
    <>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1">
          <label className="text-xs font-semibold text-[var(--oa-ink-secondary)]">
            {t("oa.quotes.form_name")}
          </label>
          <input
            type="text"
            required
            value={clientName}
            onChange={(e) => setClientName(e.target.value)}
            className={fieldCls}
          />
        </div>
        <div className="space-y-1">
          <label className="text-xs font-semibold text-[var(--oa-ink-secondary)]">
            {t("oa.quotes.form_phone")}
          </label>
          <input
            type="tel"
            required
            value={clientPhone}
            onChange={(e) => setClientPhone(e.target.value)}
            className={`${fieldCls} tabular-nums`}
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1">
          <label className="text-xs font-semibold text-[var(--oa-ink-secondary)]">
            {t("oa.quotes.form_email")}
          </label>
          <input
            type="email"
            value={clientEmail}
            onChange={(e) => setClientEmail(e.target.value)}
            className={fieldCls}
          />
        </div>
        <div className="space-y-1">
          <label className="text-xs font-semibold text-[var(--oa-ink-secondary)]">
            {t("oa.quotes.form_budget", { currency })}
          </label>
          <input
            type="number"
            placeholder={t("oa.quotes.form_budget_ph")}
            value={estimatedBudget || ''}
            onChange={(e) =>
              setEstimatedBudget(e.target.value ? parseInt(e.target.value, 10) : undefined)
            }
            className={`${fieldCls} tabular-nums`}
          />
        </div>
      </div>

      <div className="space-y-1">
        <label className="text-xs font-semibold text-[var(--oa-ink-secondary)]">
          {t("oa.quotes.form_title")}
        </label>
        <input
          type="text"
          required
          placeholder={t("oa.quotes.form_title_ph")}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className={fieldCls}
        />
      </div>

      <div className="space-y-1">
        <label className="text-xs font-semibold text-[var(--oa-ink-secondary)]">
          {t("oa.quotes.form_desc")}
        </label>
        <textarea
          rows={3}
          required
          placeholder={t("oa.quotes.form_desc_ph")}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className="w-full p-2.5 rounded-lg bg-[var(--oa-canvas)] border border-[var(--oa-border-strong)] text-xs font-medium text-[var(--oa-ink)] focus:outline-none focus:border-[var(--oa-accent)]"
        />
      </div>

      <div className="space-y-2">
        <label className="text-xs font-semibold text-[var(--oa-ink-secondary)]">
          {t("oa.quotes.form_location")}
        </label>
        <WilayaCommuneSelector
          selectedWilaya={wilaya}
          selectedCommune={commune}
          onWilayaChange={(w: string) => setWilaya(w)}
          onCommuneChange={(c: string) => setCommune(c)}
        />
      </div>

      <div className="space-y-1">
        <label className="text-xs font-semibold text-[var(--oa-ink-secondary)]">
          {t("oa.quotes.form_address")}
        </label>
        <input
          type="text"
          placeholder={t("oa.quotes.form_address_ph")}
          value={address}
          onChange={(e) => setAddress(e.target.value)}
          className={fieldCls}
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1">
          <label className="text-xs font-semibold text-[var(--oa-ink-secondary)]">
            {t("oa.quotes.form_urgency")}
          </label>
          <select
            value={urgency}
            onChange={(e) =>
              setUrgency(e.target.value as 'urgent' | 'standard' | 'flexible')
            }
            className={fieldCls}
          >
            <option value="standard">{t("oa.quotes.form_urgency_std")}</option>
            <option value="urgent">{t("oa.quotes.form_urgency_urg")}</option>
            <option value="flexible">{t("oa.quotes.form_urgency_flex")}</option>
          </select>
        </div>

        <div className="space-y-1">
          <label className="text-xs font-semibold text-[var(--oa-ink-secondary)]">
            {t("oa.quotes.form_date")}
          </label>
          <div className="relative">
            <input
              type="date"
              value={preferredDate}
              onChange={(e) => setPreferredDate(e.target.value)}
              className={`${fieldCls} tabular-nums`}
            />
            <Calendar className="w-3.5 h-3.5 text-[var(--oa-ink-muted)] absolute end-3 top-3 pointer-events-none" />
          </div>
        </div>
      </div>
    </>
  );
};
