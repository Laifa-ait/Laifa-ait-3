import React from 'react';
import { useTranslation } from 'react-i18next';
import { MapPin, Building2, Landmark } from 'lucide-react';
import { ALGERIA_WILAYAS } from '../../../constants/wilayas';
import { findDairaForCommune, getCommunesForDaira, CommuneInfo } from '../../../data/algerianCommunesDatabase';
import { useAlgerianLocationData } from '../../../hooks/useAlgerianLocationData';
import { OlmaSelect } from '../primitives/OlmaSelect';

interface LocationFilterSelectsProps {
  wilaya?: string;
  daira?: string;
  commune?: string;
  onWilayaChange: (wilaya: string | undefined) => void;
  onDairaChange?: (daira: string | undefined) => void;
  onCommuneChange: (commune: string | undefined) => void;
  size?: 'sm' | 'md' | 'lg';
  layout?: 'row' | 'col';
  idPrefix?: string;
}

export const LocationFilterSelects: React.FC<LocationFilterSelectsProps> = ({
  wilaya,
  daira,
  commune,
  onWilayaChange,
  onDairaChange,
  onCommuneChange,
  size = 'md',
  layout = 'row',
  idPrefix = 'filter',
}) => {
  const { t, i18n } = useTranslation();
  const isAr = i18n.language?.startsWith('ar');

  const {
    dairas: availableDairas,
    communes: availableCommunes,
    isLoading: isCommunesLoading,
  } = useAlgerianLocationData(wilaya, daira);

  const handleWilayaSelect = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const val = e.target.value;
    const nextWilaya = val === 'all' || !val ? undefined : val;
    onWilayaChange(nextWilaya);
    if (onDairaChange) onDairaChange(undefined);
    if (commune) onCommuneChange(undefined);
  };

  const handleDairaSelect = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const val = e.target.value;
    const nextDaira = val === 'all' || !val ? undefined : val;
    if (onDairaChange) onDairaChange(nextDaira);

    if (commune && wilaya && nextDaira) {
      const dairaCommunes = getCommunesForDaira(wilaya, nextDaira);
      const isStillValid = dairaCommunes.some((c: CommuneInfo) => c.name.toLowerCase() === commune.toLowerCase());
      if (!isStillValid) onCommuneChange(undefined);
    }
  };

  const handleCommuneSelect = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const val = e.target.value;
    const nextCommune = val === 'all' || !val ? undefined : val;
    onCommuneChange(nextCommune);

    if (nextCommune && wilaya && (!daira || daira === 'all') && onDairaChange) {
      const resolvedDaira = findDairaForCommune(wilaya, nextCommune);
      if (resolvedDaira) onDairaChange(resolvedDaira);
    }
  };

  return (
    <div className="w-full space-y-3">
      <div className="flex items-center gap-1.5 text-xs font-bold text-[#0B1A33]">
        <MapPin className="w-3.5 h-3.5 text-[#1565F6]" />
        <span>{t('immo_filter_location', 'Localisation')}</span>
      </div>

      <div
        className={
          layout === 'row'
            ? 'grid grid-cols-1 sm:grid-cols-3 gap-2.5 w-full'
            : 'flex flex-col gap-2.5 w-full'
        }
      >
        <OlmaSelect
          id={`${idPrefix}-wilaya`}
          label={t('immo_filter_wilaya', 'Wilaya')}
          leftIcon={<Landmark className="w-4 h-4 text-[#1565F6] shrink-0" />}
          value={wilaya || 'all'}
          onChange={handleWilayaSelect}
          size={size}
          radius="2xl"
          fullWidth
        >
          <option value="all">
            {t('immo_filter_all_wilayas', 'Toutes les wilayas')} ({ALGERIA_WILAYAS.length})
          </option>
          {ALGERIA_WILAYAS.map((w) => (
            <option key={w.code} value={w.name}>
              {w.code} - {isAr && w.name_ar ? w.name_ar : w.name}
            </option>
          ))}
        </OlmaSelect>

        <OlmaSelect
          id={`${idPrefix}-daira`}
          label={t('immo_filter_daira', 'Daïra')}
          leftIcon={<Building2 className="w-4 h-4 text-[#52637A] shrink-0" />}
          value={daira || 'all'}
          onChange={handleDairaSelect}
          disabled={!wilaya || availableDairas.length === 0}
          size={size}
          radius="2xl"
          fullWidth
        >
          <option value="all">
            {!wilaya
              ? t('immo_filter_choose_wilaya', 'Choisir une wilaya')
              : availableDairas.length === 0
              ? t('immo_filter_no_daira', 'Aucune daïra')
              : `${t('immo_filter_all_dairas', 'Toutes les daïras')} (${availableDairas.length})`}
          </option>
          {availableDairas.map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </OlmaSelect>

        <OlmaSelect
          id={`${idPrefix}-commune`}
          label={t('immo_filter_commune', 'Commune')}
          leftIcon={<MapPin className="w-4 h-4 text-[#52637A] shrink-0" />}
          value={commune || 'all'}
          onChange={handleCommuneSelect}
          disabled={!wilaya || availableCommunes.length === 0}
          size={size}
          radius="2xl"
          fullWidth
        >
          <option value="all">
            {isCommunesLoading
              ? t('immo_filter_loading', 'Chargement...')
              : !wilaya
              ? t('immo_filter_choose_wilaya', 'Choisir une wilaya')
              : availableCommunes.length === 0
              ? t('immo_filter_no_commune', 'Aucune commune')
              : `${t('immo_filter_all_communes', 'Toutes les communes')} (${availableCommunes.length})`}
          </option>
          {availableCommunes.map((c) => (
            <option key={`${c.name}-${c.postal_code || ''}`} value={c.name}>
              {c.name}
            </option>
          ))}
        </OlmaSelect>
      </div>
    </div>
  );
};
