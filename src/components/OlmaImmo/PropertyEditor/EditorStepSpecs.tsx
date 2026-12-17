import React from 'react';
import { useTranslation } from 'react-i18next';
import { Layers, Bed, Maximize, Bath, Check } from 'lucide-react';
import { PropertyType } from '../../../types/realEstate';

interface EditorStepSpecsProps {
  propertyType: PropertyType;
  areaSquareMeters: number;
  setAreaSquareMeters: (val: number) => void;
  rooms: number;
  setRooms: (val: number) => void;
  bathrooms: number;
  setBathrooms: (val: number) => void;
  features: string[];
  setFeatures: (features: string[]) => void;
}

export const RESIDENTIAL_AMENITIES = [
  'Climatisation',
  'Chauffage central',
  'Cuisine équipée',
  'Balcon / Terrasse',
  'Ascenseur',
  'Garage fermé',
  'Parking sous-sol',
  'Bâche à eau / Réservoir',
  'Jardin privatif',
  'Piscine',
  'Vue sur mer',
  'Entièrement meublé',
  'Sécurité 24/7',
];

export const LAND_AMENITIES = [
  'Eau / Réseau AEP',
  'Électricité & Gaz',
  'Assainissement',
  'Accès goudronné',
  'Terrain clôturé',
  'Façade sur route principale',
  'Vue sur mer',
  'Zone résidentielle',
];

export const COMMERCIAL_AMENITIES = [
  'Climatisation',
  'Chauffage central',
  'Vitrine / Grande façade',
  'Parking sous-sol',
  'Ascenseur',
  'Sécurité 24/7',
  'Bâche à eau / Réservoir',
  'Accès fibre optique',
  'Accès livraison / camion',
];

export function getAmenitiesForPropertyType(propertyType: PropertyType): string[] {
  if (propertyType === 'land') return LAND_AMENITIES;
  if (propertyType === 'commercial' || propertyType === 'office') return COMMERCIAL_AMENITIES;
  return RESIDENTIAL_AMENITIES;
}

export const EditorStepSpecs: React.FC<EditorStepSpecsProps> = ({
  propertyType,
  areaSquareMeters,
  setAreaSquareMeters,
  rooms,
  setRooms,
  bathrooms,
  setBathrooms,
  features,
  setFeatures,
}) => {
  const { t } = useTranslation();
  const isLand = propertyType === 'land';
  const isCommercial = propertyType === 'commercial' || propertyType === 'office';
  const amenitiesList = getAmenitiesForPropertyType(propertyType);

  const toggleFeature = (name: string) => {
    if (features.includes(name)) {
      setFeatures(features.filter((f) => f !== name));
    } else {
      setFeatures([...features, name]);
    }
  };

  return (
    <div className="olma-soft-card rounded-[24px] p-5 sm:p-7 space-y-7">
      {/* Physical Specs */}
      <div className="space-y-4">
        <div>
          <h3 className="text-lg sm:text-xl font-bold text-[#0B1A33] tracking-tight flex items-center gap-2">
            <Layers className="w-5 h-5 text-[#1565F6]" />
            <span>{t('immo_ed_specs_title', 'Caractéristiques Principales')}</span>
          </h3>
          <p className="text-xs text-[#52637A] mt-0.5">
            {isLand
              ? 'Indiquez la superficie totale du terrain en mètres carrés.'
              : isCommercial
              ? 'Superficie globale et aménagement de votre espace professionnel.'
              : 'Superficie globale et découpage des pièces.'}
          </p>
        </div>

        <div className={`grid grid-cols-1 ${isLand ? 'sm:grid-cols-1 max-w-sm' : 'sm:grid-cols-3'} gap-4`}>
          <div className="p-4 bg-[#F7F9FC] rounded-[20px] border border-[#DDE6F4] space-y-2">
            <label className="text-xs font-bold text-[#0B1A33] flex items-center gap-1.5">
              <Maximize className="w-4 h-4 text-[#1565F6]" />
              <span>{t('immo_ed_specs_area', 'Superficie (m²)')}</span>
            </label>
            <input
              type="number"
              min="10"
              max="500000"
              value={areaSquareMeters}
              onChange={(e) => setAreaSquareMeters(Math.max(1, Number(e.target.value)))}
              className="w-full px-3.5 py-2.5 bg-white border border-[#DDE6F4] rounded-xl text-sm font-bold text-[#0B1A33] tabular-nums focus:outline-none focus:border-[#1565F6] transition-colors"
            />
          </div>

          {!isLand && (
            <>
              <div className="p-4 bg-[#F7F9FC] rounded-[20px] border border-[#DDE6F4] space-y-2">
                <label className="text-xs font-bold text-[#0B1A33] flex items-center gap-1.5">
                  <Bed className="w-4 h-4 text-[#1565F6]" />
                  <span>
                    {isCommercial
                      ? t('immo_ed_specs_offices', 'Espaces / Bureaux')
                      : t('immo_ed_specs_rooms', 'Nombre de Pièces (F)')}
                  </span>
                </label>
                <input
                  type="number"
                  min="1"
                  max="50"
                  value={rooms}
                  onChange={(e) => setRooms(Math.max(1, Number(e.target.value)))}
                  className="w-full px-3.5 py-2.5 bg-white border border-[#DDE6F4] rounded-xl text-sm font-bold text-[#0B1A33] tabular-nums focus:outline-none focus:border-[#1565F6] transition-colors"
                />
              </div>

              <div className="p-4 bg-[#F7F9FC] rounded-[20px] border border-[#DDE6F4] space-y-2">
                <label className="text-xs font-bold text-[#0B1A33] flex items-center gap-1.5">
                  <Bath className="w-4 h-4 text-[#1565F6]" />
                  <span>
                    {isCommercial
                      ? t('immo_ed_specs_wc', 'Sanitaires')
                      : t('immo_ed_specs_baths', 'Salles de bain')}
                  </span>
                </label>
                <input
                  type="number"
                  min="0"
                  max="20"
                  value={bathrooms}
                  onChange={(e) => setBathrooms(Math.max(0, Number(e.target.value)))}
                  className="w-full px-3.5 py-2.5 bg-white border border-[#DDE6F4] rounded-xl text-sm font-bold text-[#0B1A33] tabular-nums focus:outline-none focus:border-[#1565F6] transition-colors"
                />
              </div>
            </>
          )}
        </div>
      </div>

      {/* Amenities & Equipments */}
      <div className="space-y-4 pt-6 border-t border-[#E3EAF5]">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-lg sm:text-xl font-bold text-[#0B1A33] tracking-tight">
              {isLand
                ? t('immo_ed_land_amenities_title', 'Viabilisation & Atouts')
                : t('immo_ed_amenities_title', 'Équipements & Atouts')}
            </h3>
            <p className="text-xs text-[#52637A] mt-0.5">
              {isLand
                ? 'Cochez les raccordements et avantages du terrain.'
                : 'Cochez les commodités disponibles pour enrichir la fiche.'}
            </p>
          </div>
          <span className="text-xs font-bold text-[#1565F6] bg-[#E7F0FD] px-3 py-1 rounded-full border border-[#C7DCF9] shrink-0 tabular-nums">
            {features.length} sélectionné{features.length > 1 ? 's' : ''}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
          {amenitiesList.map((item) => {
            const isChecked = features.includes(item);

            return (
              <button
                key={item}
                type="button"
                role="checkbox"
                aria-checked={isChecked}
                onClick={() => toggleFeature(item)}
                className={`p-3.5 rounded-[16px] border text-start transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                  isChecked
                    ? 'olma-soft-active-pill border-[#1565F6] text-[#1565F6] font-bold'
                    : 'border-[#DDE6F4] bg-[#F7F9FC] text-[#33465E] hover:bg-white hover:border-[#B8CBE6] font-medium'
                }`}
              >
                <span className="text-xs leading-snug">{item}</span>
                <span
                  className={`w-5 h-5 rounded-md border-2 flex items-center justify-center shrink-0 transition-colors ${
                    isChecked ? 'border-[#1565F6] bg-[#1565F6] text-white' : 'border-[#C5D3E8] bg-white'
                  }`}
                >
                  {isChecked && <Check className="w-3 h-3 stroke-[3]" />}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
