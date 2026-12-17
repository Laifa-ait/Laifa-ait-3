import React, { useState } from 'react';
import { GeoPointLocation } from '../../types/realEstate';
import { Navigation, MapPin, CheckCircle } from 'lucide-react';
import { AutoGpsLocator } from './PropertyEditor/AutoGpsLocator';
import { ManualLocationPicker } from './PropertyEditor/ManualLocationPicker';

interface LocationPickerProps {
  location: GeoPointLocation;
  onChange: (updatedLocation: GeoPointLocation) => void;
}

type LocalizationMode = 'gps' | 'manual';

export const LocationPicker: React.FC<LocationPickerProps> = ({ location, onChange }) => {
  const [mode, setMode] = useState<LocalizationMode>('manual');

  return (
    <div className="space-y-4 bg-[#F7F9FC] p-4 sm:p-5 rounded-[22px] border border-[#E3EAF5]">
      {/* Header & Mode Switcher */}
      <div className="space-y-3 pb-3 border-b border-[#E3EAF5]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-sm sm:text-base font-bold text-[#0B1A33] flex items-center gap-2">
              <MapPin className="w-4 h-4 text-[#1565F6]" />
              <span>Système de Géolocalisation du Logement</span>
            </h3>
            <p className="text-xs text-[#52637A] mt-0.5">
              Positionnez votre logement par glissement sur la carte ou par signal GPS direct.
            </p>
          </div>

          {location.wilaya && (
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E7F0FD] text-[#1565F6] text-xs font-bold border border-[#C7DCF9] shrink-0">
              <CheckCircle className="w-3.5 h-3.5 text-[#1565F6]" />
              <span>{location.commune ? `${location.commune}, ` : ''}{location.wilaya}</span>
            </div>
          )}
        </div>

        {/* Segmented Controller Tabs */}
        <div className="grid grid-cols-2 p-1 rounded-2xl bg-[#EDF2FA] border border-[#DDE6F4]">
          <button
            type="button"
            onClick={() => setMode('manual')}
            className={`py-2.5 px-3 rounded-xl text-xs font-bold transition-colors flex items-center justify-center gap-2 cursor-pointer ${
              mode === 'manual'
                ? 'bg-white text-[#0B1A33] shadow-xs'
                : 'text-[#52637A] hover:text-[#0B1A33]'
            }`}
          >
            <MapPin className={`w-4 h-4 ${mode === 'manual' ? 'text-[#1565F6]' : 'text-[#52637A]'}`} />
            <span>Positionnement par Glissement</span>
          </button>

          <button
            type="button"
            onClick={() => setMode('gps')}
            className={`py-2.5 px-3 rounded-xl text-xs font-bold transition-colors flex items-center justify-center gap-2 cursor-pointer ${
              mode === 'gps'
                ? 'bg-[#0D2B5B] text-white shadow-xs'
                : 'text-[#52637A] hover:text-[#0B1A33]'
            }`}
          >
            <Navigation className={`w-4 h-4 ${mode === 'gps' ? 'text-white' : 'text-[#1565F6]'}`} />
            <span>Localisation par GPS</span>
          </button>
        </div>
      </div>

      {/* Tab Panels */}
      {mode === 'gps' ? (
        <AutoGpsLocator location={location} onChange={onChange} />
      ) : (
        <ManualLocationPicker location={location} onChange={onChange} />
      )}
    </div>
  );
};
