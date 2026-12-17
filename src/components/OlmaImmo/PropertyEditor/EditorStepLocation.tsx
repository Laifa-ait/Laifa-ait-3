import React from 'react';
import { useTranslation } from 'react-i18next';
import { GeoPointLocation } from '../../../types/realEstate';
import { LocationPicker } from '../LocationPicker';
import { MapPin } from 'lucide-react';

interface EditorStepLocationProps {
  location: GeoPointLocation;
  setLocation: (loc: GeoPointLocation) => void;
}

export const EditorStepLocation: React.FC<EditorStepLocationProps> = ({
  location,
  setLocation,
}) => {
  const { t } = useTranslation();

  return (
    <div className="olma-soft-card rounded-[24px] p-5 sm:p-7 space-y-6">
      <div>
        <h3 className="text-lg sm:text-xl font-bold text-[#0B1A33] tracking-tight flex items-center gap-2">
          <MapPin className="w-5 h-5 text-[#1565F6]" />
          <span>{t('immo_ed_loc_title', 'Localisation & Emplacement')}</span>
        </h3>
        <p className="text-xs text-[#52637A] mt-0.5">
          {t('immo_ed_loc_desc', 'Indiquez la wilaya, commune, et positionnez le repère GPS sur la carte interactive.')}
        </p>
      </div>

      <LocationPicker
        location={location}
        onChange={setLocation}
      />
    </div>
  );
};
