import React from 'react';
import { useTranslation } from 'react-i18next';
import { localizeBookingPreset } from '../../../locales/artisan/bookingPresets';

interface BroadcastPresetSelectorProps {
  presets: string[];
  selectedPreset: string;
  onSelectPreset: (preset: string) => void;
}

export const BroadcastPresetSelector: React.FC<BroadcastPresetSelectorProps> = ({
  presets,
  selectedPreset,
  onSelectPreset,
}) => {
  const { t, i18n } = useTranslation();
  return (
    <div className="space-y-2">
      <label className="text-xs font-semibold text-[var(--oa-ink)] block">
        {t('artisan_broadcast_presets_title')}
      </label>
      <div className="flex flex-wrap gap-1.5">
        {presets.map((preset) => {
          const localizedPreset = localizeBookingPreset(preset, i18n.language);
          const isSelected = selectedPreset === preset || selectedPreset === localizedPreset;
          return (
            <button
              key={preset}
              type="button"
              onClick={() => onSelectPreset(localizedPreset)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer border ${
                isSelected
                  ? 'bg-[var(--oa-ink)] text-white border-[var(--oa-ink)]'
                  : 'bg-[var(--oa-canvas)] hover:bg-[var(--oa-surface-subtle)] text-[var(--oa-ink-secondary)] border-[var(--oa-border-strong)]'
              }`}
            >
              {localizedPreset}
            </button>
          );
        })}
      </div>
    </div>
  );
};
