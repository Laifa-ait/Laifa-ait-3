import React from 'react';
import { Banknote, Droplets, Zap, Building, Handshake, Check, Info } from 'lucide-react';
import { ListingType, UtilityCharges } from '../../../types/realEstate';

interface EditorStepFinancialsDZProps {
  listingType: ListingType;
  price: number;
  paymentAdvanceMonths?: 1 | 3 | 6 | 12;
  setPaymentAdvanceMonths: (months: 1 | 3 | 6 | 12) => void;
  securityDepositMonths?: number;
  setSecurityDepositMonths: (months: number) => void;
  isPriceNegotiable: boolean;
  setIsPriceNegotiable: (negotiable: boolean) => void;
  utilityCharges: UtilityCharges;
  setUtilityCharges: (charges: UtilityCharges) => void;
}

const ADVANCE_OPTIONS = [
  { months: 1 as const, label: '1 Mois', badge: 'Mensuel' },
  { months: 3 as const, label: '3 Mois', badge: 'Trimestre' },
  { months: 6 as const, label: '6 Mois', badge: 'Standard DZ' },
  { months: 12 as const, label: '12 Mois', badge: 'Annuel' },
];

const UTILITY_OPTIONS: { key: keyof UtilityCharges; label: string; icon: typeof Droplets }[] = [
  { key: 'water', label: 'Eau (ADE)', icon: Droplets },
  { key: 'electricityGas', label: 'Sonelgaz (Élec/Gaz)', icon: Zap },
  { key: 'condoFees', label: 'Copropriété / Syndic', icon: Building },
];

export const EditorStepFinancialsDZ: React.FC<EditorStepFinancialsDZProps> = ({
  listingType,
  price,
  paymentAdvanceMonths = 6,
  setPaymentAdvanceMonths,
  securityDepositMonths = 1,
  setSecurityDepositMonths,
  isPriceNegotiable,
  setIsPriceNegotiable,
  utilityCharges,
  setUtilityCharges,
}) => {
  const toggleUtility = (key: keyof UtilityCharges) => {
    setUtilityCharges({ ...utilityCharges, [key]: !utilityCharges[key] });
  };

  const advanceTotalDZD = price * paymentAdvanceMonths;
  const depositTotalDZD = price * securityDepositMonths;
  const grandTotalInitialDZD = advanceTotalDZD + depositTotalDZD;

  return (
    <div className="space-y-6 pt-5 border-t border-[#E3EAF5]">
      {/* Négociabilité du Prix (Single choice radio) */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <label className="text-xs font-bold text-[#0B1A33] flex items-center gap-1.5">
            <Handshake className="w-4 h-4 text-[#1565F6]" />
            <span>Négociabilité du Prix</span>
          </label>
          <span className="text-[11px] font-medium text-[#52637A]">1 choix</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3" role="radiogroup" aria-label="Négociabilité du prix">
          {[
            { value: false, title: 'Prix Ferme', sub: 'Le montant affiché est définitif' },
            { value: true, title: 'Prix Négociable (Khasem)', sub: 'Ouvert aux offres sérieuses' },
          ].map((opt) => {
            const isSelected = isPriceNegotiable === opt.value;
            return (
              <button
                key={String(opt.value)}
                type="button"
                role="radio"
                aria-checked={isSelected}
                onClick={() => setIsPriceNegotiable(opt.value)}
                className={`p-3.5 rounded-[18px] border text-start transition-colors cursor-pointer flex items-center justify-between gap-3 ${
                  isSelected
                    ? 'olma-soft-active-pill border-[#1565F6]'
                    : 'border-[#DDE6F4] bg-[#F7F9FC] hover:bg-white hover:border-[#B8CBE6]'
                }`}
              >
                <div>
                  <span className={`text-xs font-bold block ${isSelected ? 'text-[#1565F6]' : 'text-[#0B1A33]'}`}>
                    {opt.title}
                  </span>
                  <span className="text-[11px] text-[#52637A] block">{opt.sub}</span>
                </div>
                <span
                  className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 transition-colors ${
                    isSelected ? 'border-[#1565F6] bg-[#1565F6]' : 'border-[#C5D3E8] bg-white'
                  }`}
                >
                  {isSelected && <span className="w-2 h-2 rounded-full bg-white" />}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Spécificités Location Longue Durée (Avance & Caution DZ) */}
      {listingType === 'rent_long' && (
        <div className="p-4 bg-[#F7F9FC] rounded-[20px] border border-[#DDE6F4] space-y-4">
          <div className="flex items-center justify-between border-b border-[#E3EAF5] pb-2.5 gap-2">
            <div>
              <h4 className="text-xs font-bold text-[#0B1A33] flex items-center gap-1.5">
                <Banknote className="w-4 h-4 text-[#1565F6]" />
                <span>Modalités de Bail & Avance Locative DZ</span>
              </h4>
              <p className="text-[11px] text-[#52637A] mt-0.5">
                Précisez l'avance demandée à la signature du bail.
              </p>
            </div>
            <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200 shrink-0">
              Standard DZ
            </span>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-bold text-[#0B1A33] block">Avance exigée à la signature :</label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2" role="radiogroup" aria-label="Avance locative">
              {ADVANCE_OPTIONS.map((opt) => {
                const isSel = paymentAdvanceMonths === opt.months;
                return (
                  <button
                    key={opt.months}
                    type="button"
                    role="radio"
                    aria-checked={isSel}
                    onClick={() => setPaymentAdvanceMonths(opt.months)}
                    className={`p-2.5 rounded-[14px] border text-center transition-colors cursor-pointer flex flex-col items-center justify-center gap-0.5 ${
                      isSel
                        ? 'olma-soft-active-pill border-[#1565F6] text-[#1565F6] font-bold'
                        : 'bg-white text-[#0B1A33] border-[#DDE6F4] hover:border-[#B8CBE6]'
                    }`}
                  >
                    <span className="text-xs font-bold">{opt.label}</span>
                    <span className={`text-[10px] ${isSel ? 'text-[#1565F6] font-semibold' : 'text-[#52637A]'}`}>
                      {opt.badge}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-[#0B1A33] block">Caution de garantie (mois de loyer) :</label>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min="0"
                  max="12"
                  value={securityDepositMonths}
                  onChange={(e) => setSecurityDepositMonths(Math.max(0, Number(e.target.value)))}
                  className="w-24 px-3 py-2 bg-white border border-[#DDE6F4] rounded-xl text-xs font-bold text-[#0B1A33] tabular-nums focus:outline-none focus:border-[#1565F6]"
                />
                <span className="text-xs text-[#52637A] font-semibold tabular-nums">
                  = {new Intl.NumberFormat('fr-DZ').format(depositTotalDZD)} DA
                </span>
              </div>
            </div>

            <div className="p-3 bg-[#E7F0FD]/75 border border-[#C7DCF9] rounded-2xl space-y-0.5">
              <div className="flex items-center justify-between text-[11px] font-bold text-[#0B1A33]">
                <span>Total à la signature :</span>
                <span className="text-xs font-extrabold text-[#1565F6] tabular-nums">
                  {new Intl.NumberFormat('fr-DZ').format(grandTotalInitialDZD)} DA
                </span>
              </div>
              <p className="text-[10px] text-[#475870] leading-tight tabular-nums">
                {paymentAdvanceMonths} mois d'avance ({new Intl.NumberFormat('fr-DZ').format(advanceTotalDZD)} DA) + {securityDepositMonths} mois de caution.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Charges Incluses — uniquement pertinent en location (longue ou courte durée) */}
      {listingType !== 'sale' && (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <label className="text-xs font-bold text-[#0B1A33] flex items-center gap-1.5">
                <Info className="w-4 h-4 text-[#1565F6]" />
                <span>Charges incluses dans le loyer</span>
              </label>
              <p className="text-[11px] text-[#52637A] mt-0.5">
                Cochez uniquement les charges comprises dans le montant annoncé.
              </p>
            </div>
            <span className="text-[11px] font-medium text-[#52637A] shrink-0">Optionnel</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {UTILITY_OPTIONS.map(({ key, label, icon: Icon }) => {
              const isInc = utilityCharges[key];
              return (
                <button
                  key={key}
                  type="button"
                  role="checkbox"
                  aria-checked={isInc}
                  onClick={() => toggleUtility(key)}
                  className={`p-3 rounded-[16px] border text-start transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                    isInc
                      ? 'olma-soft-active-pill border-[#1565F6]'
                      : 'border-[#DDE6F4] bg-[#F7F9FC] hover:bg-white hover:border-[#B8CBE6]'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <div
                      className={`p-1.5 rounded-xl shrink-0 transition-colors ${
                        isInc ? 'bg-[#1565F6] text-white' : 'bg-white border border-[#DDE6F4] text-[#52637A]'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                    </div>
                    <div className="min-w-0">
                      <span className={`text-xs font-bold block truncate ${isInc ? 'text-[#1565F6]' : 'text-[#0B1A33]'}`}>
                        {label}
                      </span>
                      <span className="text-[10px] text-[#52637A] block">{isInc ? 'Inclus' : 'Non inclus'}</span>
                    </div>
                  </div>
                  <span
                    className={`w-5 h-5 rounded-md border-2 flex items-center justify-center shrink-0 transition-colors ${
                      isInc ? 'border-[#1565F6] bg-[#1565F6] text-white' : 'border-[#C5D3E8] bg-white'
                    }`}
                  >
                    {isInc && <Check className="w-3 h-3 stroke-[3]" />}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
