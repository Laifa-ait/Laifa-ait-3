import React from 'react';
import { ALGERIA_WILAYAS } from '../../../constants/wilayas';
import { ListFilter, Edit3, CheckCircle2 } from 'lucide-react';

export interface AdminTerritorySelectorGridProps {
  wilaya?: string;
  daira?: string;
  commune?: string;
  effectiveDaira?: string;
  availableDairas: string[];
  availableCommunes: { name: string; postal_code?: string; name_ar?: string }[];
  isManualTextEntry: boolean;
  onToggleManualTextEntry: () => void;
  onWilayaChange: (e: React.ChangeEvent<HTMLSelectElement>) => void;
  onDairaChange: (e: React.ChangeEvent<HTMLSelectElement>) => void;
  onCommuneSelect: (e: React.ChangeEvent<HTMLSelectElement>) => void;
  onCommuneTextChange: (val: string) => void;
}

export const AdminTerritorySelectorGrid: React.FC<AdminTerritorySelectorGridProps> = ({
  wilaya,
  daira,
  commune,
  effectiveDaira,
  availableDairas,
  availableCommunes,
  isManualTextEntry,
  onToggleManualTextEntry,
  onWilayaChange,
  onDairaChange,
  onCommuneSelect,
  onCommuneTextChange,
}) => {
  return (
    <>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {/* Wilaya */}
        <div>
          <label className="block text-xs font-bold text-[#0B1A33] mb-1.5">
            Wilaya * ({ALGERIA_WILAYAS.length})
          </label>
          <select
            value={wilaya || ''}
            onChange={onWilayaChange}
            required
            className="w-full bg-[#F7F9FC] border border-[#DDE6F4] text-[#0B1A33] text-xs font-bold rounded-2xl px-3 py-2.5 focus:bg-white focus:outline-none focus:border-[#1565F6] min-h-[44px] cursor-pointer transition-colors"
          >
            <option value="" disabled>
              Sélectionnez une wilaya
            </option>
            {ALGERIA_WILAYAS.map((w) => (
              <option key={w.code} value={w.name}>
                {w.code} - {w.name}
              </option>
            ))}
          </select>
        </div>

        {/* Daïra */}
        <div>
          <label className="block text-xs font-bold text-[#0B1A33] mb-1.5">
            Daïra {availableDairas.length > 0 ? `(${availableDairas.length})` : ''}
          </label>
          <select
            value={daira || ''}
            onChange={onDairaChange}
            disabled={!wilaya}
            className="w-full bg-[#F7F9FC] border border-[#DDE6F4] text-[#0B1A33] text-xs font-medium rounded-2xl px-3 py-2.5 focus:bg-white focus:outline-none focus:border-[#1565F6] min-h-[44px] disabled:opacity-55 disabled:cursor-not-allowed cursor-pointer transition-colors"
          >
            <option value="">
              {wilaya ? 'Toutes les daïras (auto)' : "Choisissez d'abord une wilaya"}
            </option>
            {availableDairas.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </div>

        {/* Commune */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="block text-xs font-bold text-[#0B1A33]">
              Commune * {availableCommunes.length > 0 ? `(${availableCommunes.length})` : ''}
            </label>
            {wilaya && availableCommunes.length > 0 && (
              <button
                type="button"
                onClick={onToggleManualTextEntry}
                className="text-[11px] text-[#1565F6] hover:text-[#104FC4] font-semibold flex items-center gap-1 cursor-pointer"
              >
                {isManualTextEntry ? (
                  <>
                    <ListFilter className="w-3 h-3" />
                    <span>Liste</span>
                  </>
                ) : (
                  <>
                    <Edit3 className="w-3 h-3" />
                    <span>Saisie libre</span>
                  </>
                )}
              </button>
            )}
          </div>

          {!isManualTextEntry ? (
            <select
              value={commune || ''}
              onChange={onCommuneSelect}
              required
              disabled={!wilaya}
              className="w-full bg-[#F7F9FC] border border-[#DDE6F4] text-[#0B1A33] text-xs font-bold rounded-2xl px-3 py-2.5 focus:bg-white focus:outline-none focus:border-[#1565F6] min-h-[44px] disabled:opacity-55 disabled:cursor-not-allowed cursor-pointer transition-colors"
            >
              <option value="" disabled>
                {wilaya
                  ? `Choisir une commune (${availableCommunes.length})`
                  : "Choisissez d'abord une wilaya"}
              </option>
              {availableCommunes.map((c) => (
                <option key={c.name} value={c.name}>
                  {c.name} {c.postal_code ? `(${c.postal_code})` : ''}
                </option>
              ))}
              <option value="__custom__">Autre commune / saisie manuelle...</option>
            </select>
          ) : (
            <div className="relative">
              <input
                type="text"
                required
                list="communes-datalist"
                placeholder="Ex: Bab Ezzouar, Hydra, Bir El Djir..."
                value={commune || ''}
                onChange={(e) => onCommuneTextChange(e.target.value)}
                className="w-full bg-[#F7F9FC] border border-[#DDE6F4] text-[#0B1A33] text-xs font-medium rounded-2xl px-3 py-2.5 focus:bg-white focus:outline-none focus:border-[#1565F6] min-h-[44px] transition-colors"
              />
              {availableCommunes.length > 0 && (
                <datalist id="communes-datalist">
                  {availableCommunes.map((c) => (
                    <option key={c.name} value={c.name} />
                  ))}
                </datalist>
              )}
            </div>
          )}
        </div>
      </div>

      {wilaya && commune && (
        <div className="bg-[#E7F0FD]/80 border border-[#C7DCF9] rounded-2xl px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs text-[#0B1A33] font-medium">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#1565F6] shrink-0" />
            <span>
              <strong>{commune}</strong>
              {effectiveDaira ? ` · ${effectiveDaira}` : ''} · <strong>{wilaya}</strong>
            </span>
          </div>
          <span className="text-[10px] text-[#1565F6] bg-white px-2.5 py-0.5 rounded-full font-bold shrink-0">
            Localisation prête
          </span>
        </div>
      )}
    </>
  );
};
