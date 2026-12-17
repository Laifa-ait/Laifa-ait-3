import React, { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { OlmaImmoShell } from '../../components/OlmaImmo/OlmaImmoShell';
import { useAuth } from '../../context/AuthContext';
import {
  PropertyType, ListingType, LegalPaperType, GeoPointLocation,
  PropertyStatus, UtilityCharges, PropertyResponse,
} from '../../types/realEstate';
import { apiGet, apiPost, apiPut } from '../../lib/api';
import { ArrowLeft, ChevronRight, ChevronLeft, Check } from 'lucide-react';
import toast from 'react-hot-toast';

import { EditorStepper, StepItem } from '../../components/OlmaImmo/PropertyEditor/EditorStepper';
import { EditorStepTransaction, PROPERTY_TYPES_CONFIG } from '../../components/OlmaImmo/PropertyEditor/EditorStepTransaction';
import { EditorStepLocation } from '../../components/OlmaImmo/PropertyEditor/EditorStepLocation';
import { EditorStepMedia } from '../../components/OlmaImmo/PropertyEditor/EditorStepMedia';
import { EditorStepSpecs, getAmenitiesForPropertyType } from '../../components/OlmaImmo/PropertyEditor/EditorStepSpecs';
import { EditorStepPricing } from '../../components/OlmaImmo/PropertyEditor/EditorStepPricing';
import { EditorStepPreview } from '../../components/OlmaImmo/PropertyEditor/EditorStepPreview';
import { OlmaButton } from '../../components/OlmaImmo/primitives';

const DEFAULT_PRICES: Record<ListingType, number> = {
  sale: 18500000,
  rent_long: 65000,
  rent_short: 12000,
};

const PERIOD_BY_LISTING: Record<ListingType, 'total' | 'month' | 'night'> = {
  sale: 'total',
  rent_long: 'month',
  rent_short: 'night',
};

export const PropertyEditor: React.FC = () => {
  const { t } = useTranslation();
  const { id } = useParams<{ id: string }>();
  const isEditMode = Boolean(id);
  const navigate = useNavigate();

  const steps: StepItem[] = useMemo(
    () => [
      { id: 1, title: t('immo_ed_step_1', 'Transaction'), short: '01' },
      { id: 2, title: t('immo_ed_step_2', 'Localisation'), short: '02' },
      { id: 3, title: t('immo_ed_step_3', 'Photos'), short: '03' },
      { id: 4, title: t('immo_ed_step_4', 'Caractéristiques'), short: '04' },
      { id: 5, title: t('immo_ed_step_5', 'Prix & Texte'), short: '05' },
      { id: 6, title: t('immo_ed_step_6', 'Aperçu & Validation'), short: '06' },
    ],
    [t]
  );

  const [currentStep, setCurrentStep] = useState<number>(1);
  const [listingType, setListingType] = useState<ListingType>('sale');
  const [propertyType, setPropertyType] = useState<PropertyType>('apartment');
  const [legalPapers, setLegalPapers] = useState<LegalPaperType[]>(['acte_notarie_individuel', 'livret_foncier']);
  const [legalPaperType, setLegalPaperType] = useState<LegalPaperType>('acte_notarie_individuel');
  const [location, setLocation] = useState<GeoPointLocation>({
    wilaya: 'Alger', commune: 'Bab Ezzouar', address: 'Cité résidentielle', lat: 36.721, lng: 3.183,
  });
  const [images, setImages] = useState<string[]>([
    'https://images.unsplash.com/photo-1560518883-ce09059eeffa?auto=format&fit=crop&w=1200&q=80',
  ]);

  const [areaSquareMeters, setAreaSquareMeters] = useState<number>(120);
  const [rooms, setRooms] = useState<number>(4);
  const [bathrooms, setBathrooms] = useState<number>(2);
  const [cleaningFee, setCleaningFee] = useState<number>(0);
  const [serviceFee, setServiceFee] = useState<number>(0);
  const [features, setFeatures] = useState<string[]>(['Climatisation', 'Ascenseur']);

  const [price, setPrice] = useState<number>(DEFAULT_PRICES.sale);
  const [pricePeriod, setPricePeriod] = useState<'night' | 'month' | 'total'>('total');
  const [paymentAdvanceMonths, setPaymentAdvanceMonths] = useState<1 | 3 | 6 | 12>(6);
  const [securityDepositMonths, setSecurityDepositMonths] = useState<number>(1);
  const [isPriceNegotiable, setIsPriceNegotiable] = useState<boolean>(false);
  const [utilityCharges, setUtilityCharges] = useState<UtilityCharges>({
    water: false, electricityGas: false, condoFees: false,
  });

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [contactPhone, setContactPhone] = useState('0550123456');
  const [status, setStatus] = useState<PropertyStatus>('active');

  const { currentUser, loading: authLoading } = useAuth();
  const [isLoading, setIsLoading] = useState(isEditMode);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handlePropertyTypeChange = (nextType: PropertyType) => {
    setPropertyType(nextType);
    if (nextType === 'land') {
      setRooms(0);
      setBathrooms(0);
    } else if (rooms === 0) {
      setRooms(nextType === 'studio' ? 1 : 3);
      setBathrooms(1);
    }
    const allowed = new Set(getAmenitiesForPropertyType(nextType));
    setFeatures((prev) => prev.filter((f) => allowed.has(f)));
  };

  const handleListingTypeChange = (nextType: ListingType) => {
    setListingType(nextType);
    setPricePeriod(PERIOD_BY_LISTING[nextType]);
    if (Object.values(DEFAULT_PRICES).includes(price)) {
      setPrice(DEFAULT_PRICES[nextType]);
    }
    if (nextType === 'rent_short') {
      const cfg = PROPERTY_TYPES_CONFIG.find((c) => c.type === propertyType);
      if (!cfg?.shortStayCompatible) {
        handlePropertyTypeChange('apartment');
      }
    }
    if (nextType !== 'sale') {
      setLegalPapers((prev) => prev.filter((p) => p !== 'promesse_vente'));
    } else if (legalPapers.length === 0) {
      setLegalPapers(['acte_notarie_individuel']);
      setLegalPaperType('acte_notarie_individuel');
    }
  };

  useEffect(() => {
    if (!isEditMode || !id) return;
    setIsLoading(true);
    apiGet<PropertyResponse>(`/api/v1/real-estate/properties/${id}`)
      .then((res) => {
        if (!res.success || !res.data) return;
        const p = res.data;
        setTitle(p.title);
        setDescription(p.description || '');
        setPropertyType(p.propertyType);
        setListingType(p.listingType);
        const loadedPapers: LegalPaperType[] = Array.isArray(p.legalPapers) && p.legalPapers.length > 0
          ? p.legalPapers
          : (p.legalPaperType ? [p.legalPaperType] : []);
        setLegalPapers(loadedPapers);
        if (loadedPapers[0]) setLegalPaperType(loadedPapers[0]);
        setPrice(p.price);
        setPricePeriod(p.pricePeriod || PERIOD_BY_LISTING[p.listingType]);
        setPaymentAdvanceMonths(p.paymentAdvanceMonths || 6);
        setSecurityDepositMonths(p.securityDepositMonths ?? 1);
        setIsPriceNegotiable(Boolean(p.isPriceNegotiable));
        setUtilityCharges(p.utilityCharges || { water: false, electricityGas: false, condoFees: false });
        setAreaSquareMeters(p.areaSquareMeters);
        setRooms(p.rooms);
        setBathrooms(p.bathrooms || 0);
        setFeatures(p.features || []);
        setImages(p.images && p.images.length > 0 ? p.images : []);
        setLocation(p.location);
        setContactPhone(p.contactPhone || '');
        setStatus(p.status);
        setCleaningFee(p.cleaningFee || 0);
        setServiceFee(p.serviceFee || 0);
      })
      .catch(() => toast.error("Erreur de chargement de l'annonce"))
      .finally(() => setIsLoading(false));
  }, [isEditMode, id]);

  const handleSubmit = async () => {
    if (!currentUser && !authLoading) {
      toast.error('Veuillez vous connecter pour publier une annonce');
      navigate('/auth?redirect=/immo/publish');
      return;
    }
    if (!title.trim()) {
      toast.error("Veuillez saisir un titre pour l'annonce");
      setCurrentStep(5);
      return;
    }
    if (images.length === 0) {
      toast.error('Veuillez ajouter au moins une photo');
      setCurrentStep(3);
      return;
    }

    setIsSubmitting(true);
    const cleanTitle = title.trim();
    const payload = {
      title: cleanTitle,
      description: description.trim() || cleanTitle,
      propertyType,
      listingType,
      legalPapers,
      legalPaperType: legalPapers[0] || (listingType === 'sale' ? legalPaperType : undefined),
      price: Number(price),
      pricePeriod: PERIOD_BY_LISTING[listingType],
      paymentAdvanceMonths: listingType === 'rent_long' ? paymentAdvanceMonths : undefined,
      securityDepositMonths: listingType !== 'sale' ? securityDepositMonths : undefined,
      isPriceNegotiable,
      utilityCharges: listingType !== 'sale' ? utilityCharges : undefined,
      areaSquareMeters: Number(areaSquareMeters),
      rooms: propertyType === 'land' ? 0 : Number(rooms),
      bathrooms: propertyType === 'land' ? 0 : Number(bathrooms),
      features,
      images,
      location,
      contactPhone: contactPhone || '',
      cleaningFee: listingType === 'rent_short' ? Number(cleaningFee) : undefined,
      serviceFee: listingType === 'rent_short' ? Number(serviceFee) : undefined,
      status: isEditMode ? status : 'active',
    };

    try {
      const res = isEditMode && id
        ? await apiPut<{ success: boolean; error?: string }>(`/api/v1/real-estate/properties/${id}`, payload)
        : await apiPost<PropertyResponse>('/api/v1/real-estate/properties', payload);

      if (res.success) {
        toast.success(isEditMode ? 'Annonce mise à jour avec succès' : 'Votre annonce a été publiée avec succès !');
        navigate('/immo/owner');
      } else {
        toast.error(res.error || 'Erreur lors de la publication');
      }
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Erreur lors de l'enregistrement de l'annonce");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <OlmaImmoShell showBottomNav={false}>
        <div className="max-w-4xl mx-auto px-4 py-20 text-center animate-pulse text-xs font-bold text-slate-500">
          {t('immo_processing', 'Traitement...')}
        </div>
      </OlmaImmoShell>
    );
  }

  return (
    <OlmaImmoShell showBottomNav={false} className="max-w-4xl py-8 space-y-6">
      <div className="flex items-center justify-between">
        <Link to="/immo/owner" className="olma-soft-raised inline-flex items-center gap-2 text-xs font-semibold text-[#0B1A33] hover:text-[#1565F6] px-4 py-2 rounded-full transition-colors duration-150">
          <ArrowLeft className="w-4 h-4 text-[#1565F6] rtl:rotate-180" />
          <span>{t('immo_ed_dashboard', 'Tableau de bord')}</span>
        </Link>
        <span className="text-xs font-bold text-[#52637A] bg-[#EDF2FA] px-3 py-1 rounded-full tabular-nums">
          {t('immo_ed_step_counter', {
            current: currentStep,
            total: steps.length,
            defaultValue: `Étape ${currentStep} sur ${steps.length}`,
          })}
        </span>
      </div>

      <EditorStepper steps={steps} currentStep={currentStep} onStepClick={setCurrentStep} />

      {currentStep === 1 && (
        <EditorStepTransaction
          listingType={listingType} setListingType={handleListingTypeChange}
          propertyType={propertyType} setPropertyType={handlePropertyTypeChange}
          legalPaperType={legalPaperType} setLegalPaperType={setLegalPaperType}
          legalPapers={legalPapers} setLegalPapers={setLegalPapers}
        />
      )}
      {currentStep === 2 && <EditorStepLocation location={location} setLocation={setLocation} />}
      {currentStep === 3 && <EditorStepMedia images={images} setImages={setImages} />}
      {currentStep === 4 && (
        <EditorStepSpecs
          propertyType={propertyType}
          areaSquareMeters={areaSquareMeters} setAreaSquareMeters={setAreaSquareMeters}
          rooms={rooms} setRooms={setRooms}
          bathrooms={bathrooms} setBathrooms={setBathrooms}
          features={features} setFeatures={setFeatures}
        />
      )}
      {currentStep === 5 && (
        <EditorStepPricing
          listingType={listingType} price={price} setPrice={setPrice}
          pricePeriod={pricePeriod} setPricePeriod={setPricePeriod}
          paymentAdvanceMonths={paymentAdvanceMonths} setPaymentAdvanceMonths={setPaymentAdvanceMonths}
          securityDepositMonths={securityDepositMonths} setSecurityDepositMonths={setSecurityDepositMonths}
          isPriceNegotiable={isPriceNegotiable} setIsPriceNegotiable={setIsPriceNegotiable}
          utilityCharges={utilityCharges} setUtilityCharges={setUtilityCharges}
          cleaningFee={cleaningFee} setCleaningFee={setCleaningFee}
          serviceFee={serviceFee} setServiceFee={setServiceFee}
          title={title} setTitle={setTitle} description={description} setDescription={setDescription}
          contactPhone={contactPhone} setContactPhone={setContactPhone}
        />
      )}
      {currentStep === 6 && (
        <EditorStepPreview
          title={title} description={description} listingType={listingType}
          propertyType={propertyType} legalPaperType={legalPapers[0]} legalPapers={legalPapers}
          location={location} price={price} pricePeriod={pricePeriod}
          rooms={rooms} areaSquareMeters={areaSquareMeters} bathrooms={bathrooms}
          images={images} features={features} contactPhone={contactPhone}
        />
      )}

      <div className="flex items-center justify-between pt-4 border-t border-[#DCE5F2]">
        <OlmaButton type="button" disabled={currentStep === 1} onClick={() => setCurrentStep((prev) => Math.max(1, prev - 1))} variant="outline" size="md" radius="xl">
          <ChevronLeft className="w-4 h-4 me-1 rtl:rotate-180" />
          <span>{t('immo_ed_prev', 'Précédent')}</span>
        </OlmaButton>

        {currentStep < 6 ? (
          <OlmaButton type="button" onClick={() => setCurrentStep((prev) => Math.min(6, prev + 1))} variant="primary" size="md" radius="xl" className="shadow-md">
            <span>{t('immo_ed_next', 'Suivant')}</span>
            <ChevronRight className="w-4 h-4 ms-1 rtl:rotate-180" />
          </OlmaButton>
        ) : (
          <OlmaButton type="button" disabled={isSubmitting} onClick={handleSubmit} variant="primary" size="lg" radius="2xl" className="shadow-lg active:scale-98">
            <Check className="w-4 h-4 me-2" />
            <span>
              {isSubmitting
                ? t('immo_ed_publishing', 'Publication en cours...')
                : isEditMode
                  ? t('immo_ed_save_changes', 'Enregistrer les modifications')
                  : t('immo_ed_publish', "Publier l'annonce")}
            </span>
          </OlmaButton>
        )}
      </div>
    </OlmaImmoShell>
  );
};
