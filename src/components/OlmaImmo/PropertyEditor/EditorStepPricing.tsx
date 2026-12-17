import React from 'react';
import { useTranslation } from 'react-i18next';
import { Banknote, Phone, FileText, CalendarClock } from 'lucide-react';
import { ListingType, UtilityCharges } from '../../../types/realEstate';
import { EditorStepFinancialsDZ } from './EditorStepFinancialsDZ';

interface EditorStepPricingProps {
  listingType: ListingType;
  price: number;
  setPrice: (val: number) => void;
  pricePeriod: 'night' | 'month' | 'total';
  setPricePeriod: (val: 'night' | 'month' | 'total') => void;
  paymentAdvanceMonths?: 1 | 3 | 6 | 12;
  setPaymentAdvanceMonths?: (months: 1 | 3 | 6 | 12) => void;
  securityDepositMonths?: number;
  setSecurityDepositMonths?: (months: number) => void;
  isPriceNegotiable?: boolean;
  setIsPriceNegotiable?: (negotiable: boolean) => void;
  utilityCharges?: UtilityCharges;
  setUtilityCharges?: (charges: UtilityCharges) => void;
  cleaningFee: number;
  setCleaningFee: (val: number) => void;
  serviceFee: number;
  setServiceFee: (val: number) => void;
  title: string;
  setTitle: (val: string) => void;
  description: string;
  setDescription: (val: string) => void;
  contactPhone: string;
  setContactPhone: (val: string) => void;
}

const PERIOD_LABELS: Record<ListingType, { value: 'total' | 'month' | 'night'; label: string; hint: string }> = {
  sale: { value: 'total', label: 'Prix Total (Vente)', hint: 'Montant global de cession du bien' },
  rent_long: { value: 'month', label: 'Loyer Mensuel', hint: 'Facturation par mois de bail' },
  rent_short: { value: 'night', label: 'Tarif par Nuitée', hint: 'Facturation par nuit de séjour' },
};

export const EditorStepPricing: React.FC<EditorStepPricingProps> = ({
  listingType,
  price,
  setPrice,
  paymentAdvanceMonths = 6,
  setPaymentAdvanceMonths,
  securityDepositMonths = 1,
  setSecurityDepositMonths,
  isPriceNegotiable = false,
  setIsPriceNegotiable,
  utilityCharges = { water: false, electricityGas: false, condoFees: false },
  setUtilityCharges,
  cleaningFee,
  setCleaningFee,
  serviceFee,
  setServiceFee,
  title,
  setTitle,
  description,
  setDescription,
  contactPhone,
  setContactPhone,
}) => {
  const { t } = useTranslation();
  const periodInfo = PERIOD_LABELS[listingType];

  return (
    <div className="olma-soft-card rounded-[24px] p-5 sm:p-7 space-y-7">
      {/* Price & Currency */}
      <div className="space-y-4">
        <div>
          <h3 className="text-lg sm:text-xl font-bold text-[#0B1A33] tracking-tight flex items-center gap-2">
            <Banknote className="w-5 h-5 text-[#1565F6]" />
            <span>{t('immo_ed_pricing_title', 'Prix & Conditions Financières')}</span>
          </h3>
          <p className="text-xs text-[#52637A] mt-0.5">
            {t('immo_ed_pricing_desc', 'Indiquez le montant en Dinars Algériens (DA).')}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="p-4 bg-[#F7F9FC] rounded-[20px] border border-[#DDE6F4] space-y-2">
            <label className="text-xs font-bold text-[#0B1A33] block">
              Montant {listingType === 'sale' ? 'global' : listingType === 'rent_long' ? 'du loyer mensuel' : 'de la nuitée'} (DA)
            </label>
            <input
              type="number"
              min="0"
              step={listingType === 'sale' ? '100000' : '1000'}
              value={price}
              onChange={(e) => setPrice(Math.max(0, Number(e.target.value)))}
              className="w-full px-3.5 py-2.5 bg-white border border-[#DDE6F4] rounded-xl text-base font-extrabold text-[#1565F6] tabular-nums focus:outline-none focus:border-[#1565F6] transition-colors"
            />
            <span className="text-[11px] text-[#52637A] block tabular-nums">
              {new Intl.NumberFormat('fr-DZ').format(price)} Dinars Algériens
            </span>
          </div>

          <div className="p-4 bg-[#F7F9FC] rounded-[20px] border border-[#DDE6F4] flex flex-col justify-between space-y-2">
            <span className="text-xs font-bold text-[#0B1A33] flex items-center gap-1.5">
              <CalendarClock className="w-4 h-4 text-[#1565F6]" />
              <span>Périodicité (synchronisée)</span>
            </span>
            <div className="px-3.5 py-2.5 bg-[#E7F0FD] border border-[#C7DCF9] rounded-xl text-xs font-extrabold text-[#1565F6]">
              {periodInfo.label}
            </div>
            <span className="text-[11px] text-[#52637A] block">{periodInfo.hint}</span>
          </div>
        </div>

        {listingType === 'rent_short' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
            <div className="p-4 bg-[#F7F9FC] rounded-[20px] border border-[#DDE6F4] space-y-2">
              <label className="text-xs font-bold text-[#0B1A33] block">Frais de ménage (DA)</label>
              <input
                type="number"
                min="0"
                step="500"
                value={cleaningFee}
                onChange={(e) => setCleaningFee(Math.max(0, Number(e.target.value)))}
                className="w-full px-3.5 py-2.5 bg-white border border-[#DDE6F4] rounded-xl text-xs font-bold text-[#0B1A33] tabular-nums focus:outline-none focus:border-[#1565F6] transition-colors"
              />
            </div>
            <div className="p-4 bg-[#F7F9FC] rounded-[20px] border border-[#DDE6F4] space-y-2">
              <label className="text-xs font-bold text-[#0B1A33] block">Frais de service (DA)</label>
              <input
                type="number"
                min="0"
                step="500"
                value={serviceFee}
                onChange={(e) => setServiceFee(Math.max(0, Number(e.target.value)))}
                className="w-full px-3.5 py-2.5 bg-white border border-[#DDE6F4] rounded-xl text-xs font-bold text-[#0B1A33] tabular-nums focus:outline-none focus:border-[#1565F6] transition-colors"
              />
            </div>
          </div>
        )}
      </div>

      {/* Spécifications Financières & Commerciales Algériennes */}
      {setPaymentAdvanceMonths && setSecurityDepositMonths && setIsPriceNegotiable && setUtilityCharges && (
        <EditorStepFinancialsDZ
          listingType={listingType}
          price={price}
          paymentAdvanceMonths={paymentAdvanceMonths}
          setPaymentAdvanceMonths={setPaymentAdvanceMonths}
          securityDepositMonths={securityDepositMonths}
          setSecurityDepositMonths={setSecurityDepositMonths}
          isPriceNegotiable={isPriceNegotiable}
          setIsPriceNegotiable={setIsPriceNegotiable}
          utilityCharges={utilityCharges}
          setUtilityCharges={setUtilityCharges}
        />
      )}

      {/* Title & Description */}
      <div className="space-y-4 pt-6 border-t border-[#E3EAF5]">
        <div>
          <h3 className="text-lg sm:text-xl font-bold text-[#0B1A33] tracking-tight flex items-center gap-2">
            <FileText className="w-5 h-5 text-[#1565F6]" />
            <span>{t('immo_ed_text_title', "Titre & Texte de l'Annonce")}</span>
          </h3>
          <p className="text-xs text-[#52637A] mt-0.5">
            {t('immo_ed_text_desc', 'Rédigez une présentation soignée et détaillée.')}
          </p>
        </div>

        <div className="space-y-3">
          <div>
            <label className="text-xs font-bold text-[#0B1A33] block mb-1">
              {t('immo_ed_listing_title', "Titre de l'annonce")}
            </label>
            <input
              type="text"
              placeholder="Ex: Superbe Appartement F4 avec vue dégagée et ascenseur"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-4 py-3 bg-[#F7F9FC] border border-[#DDE6F4] rounded-xl text-sm font-bold text-[#0B1A33] placeholder:text-[#7889A0] focus:outline-none focus:border-[#1565F6] focus:bg-white transition-colors"
            />
          </div>

          <div>
            <label className="text-xs font-bold text-[#0B1A33] block mb-1">
              {t('immo_ed_listing_desc', 'Description complète')}
            </label>
            <textarea
              rows={5}
              placeholder="Décrivez l'exposition, l'état du bien, la proximité des commerces, écoles et transports..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-4 py-3 bg-[#F7F9FC] border border-[#DDE6F4] rounded-xl text-xs text-[#0B1A33] placeholder:text-[#7889A0] leading-relaxed focus:outline-none focus:border-[#1565F6] focus:bg-white transition-colors"
            />
          </div>

          <div>
            <label className="text-xs font-bold text-[#0B1A33] mb-1 flex items-center gap-1">
              <Phone className="w-3.5 h-3.5 text-[#1565F6]" />
              <span>{t('immo_ed_contact_phone', 'Numéro de téléphone de contact')}</span>
            </label>
            <input
              type="tel"
              dir="ltr"
              placeholder="0550 12 34 56"
              value={contactPhone}
              onChange={(e) => setContactPhone(e.target.value)}
              className="w-full max-w-sm px-4 py-2.5 bg-[#F7F9FC] border border-[#DDE6F4] rounded-xl text-xs font-bold text-[#0B1A33] placeholder:text-[#7889A0] focus:outline-none focus:border-[#1565F6] focus:bg-white transition-colors text-start"
            />
          </div>
        </div>
      </div>
    </div>
  );
};
