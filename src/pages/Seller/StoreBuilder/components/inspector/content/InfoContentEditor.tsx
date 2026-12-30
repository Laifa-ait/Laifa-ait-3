import React, { useEffect } from "react";
import { Plus, Trash2, Type } from "lucide-react";
import { Product } from "../../../../../../domains/product/product.types";
import { DeliveryInfoItem, SellerStoreConfig } from "../../../../../../domains/seller/customPage.types";
import { StudioImagePicker } from "./StudioImagePicker";
import { AlgeriaEcommercePresets } from "../controls/AlgeriaEcommercePresets";
import { useStudioStore } from "../../../store/useStudioStore";
import { useSectionStepProgress } from "../../../hooks/useSectionStepProgress";
import { StepWizardBar, StepWizardFooter, StepDefinition } from "../controls/StepWizardControls";
import { FocalPointControl } from "../controls/FocalPointControl";
import { ContactFooterContentEditor } from "./ContactFooterContentEditor";

interface InfoContentEditorProps {
  sectionId?: string;
  sectionType?: string;
  settings: Record<string, unknown>;
  products?: Product[];
  storeConfig?: SellerStoreConfig | null;
  onSettingsChange: (fieldOrPatch: string | Record<string, unknown>, value?: unknown) => void;
  onSaveStep?: () => unknown | Promise<unknown>;
  inputClass: string;
  labelClass: string;
}

const STEP_MAP: Record<string, StepDefinition[]> = {
  brand_story: [
    { id: 1, shortLabel: "1. Photo", title: "Photo & Disposition" },
    { id: 2, shortLabel: "2. Récit", title: "Récit & Signature" },
  ],
  verified_reviews: [
    { id: 1, shortLabel: "1. En-tête", title: "Titre & Limite d'avis" },
    { id: 2, shortLabel: "2. Avis", title: "Témoignages Clients" },
  ],
  delivery_info: [
    { id: 1, shortLabel: "1. Tarifs", title: "Tarifs Globaux 69 Wilayas" },
    { id: 2, shortLabel: "2. Zones", title: "Zones & Délais Détaillés" },
  ],
};

export const InfoContentEditor: React.FC<InfoContentEditorProps> = ({
  sectionId, sectionType, settings, products = [], storeConfig, onSettingsChange, onSaveStep, inputClass, labelClass,
}) => {
  const selectedSubElement = useStudioStore((s) => s.selectedSubElement);
  const stepDefs = sectionType ? STEP_MAP[sectionType] : undefined;
  const totalSteps = stepDefs ? stepDefs.length : 1;
  const {
    activeStep, unlockedStep, completedSteps, isExpert, justSavedStep, isSavingStep, saveStepError,
    selectStep, goToPrevStep, saveAndAdvanceStep,
  } = useSectionStepProgress("info", totalSteps, sectionId);

  useEffect(() => {
    if (!selectedSubElement || totalSteps < 2) return;
    if (sectionType === "brand_story") selectStep(selectedSubElement === "background" ? 1 : 2, true);
    else if (sectionType === "verified_reviews") selectStep(selectedSubElement.startsWith("review-") ? 2 : 1, true);
    else if (sectionType === "delivery_info") selectStep(selectedSubElement === "tarifs" ? 2 : 1, true);
  }, [selectedSubElement, sectionType, totalSteps, selectStep]);

  const renderText = (field: string, label: string, placeholder = "") => (
    <label key={field} className={labelClass}>
      <span>{label}</span>
      <input
        type="text"
        value={typeof settings[field] === "string" ? (settings[field] as string) : ""}
        placeholder={placeholder}
        onChange={(event) => onSettingsChange(field, event.target.value)}
        className={inputClass}
      />
    </label>
  );

  const renderNumber = (field: string, label: string, min: number, max: number, step = 1) => (
    <label key={field} className={labelClass}>
      <span>{label}</span>
      <input
        type="number" min={min} max={max} step={step}
        value={typeof settings[field] === "number" ? (settings[field] as number) : ""}
        onChange={(event) => onSettingsChange(field, event.target.value === "" ? undefined : Number(event.target.value))}
        className={inputClass}
      />
    </label>
  );

  if (sectionType === "brand_story") {
    const dropCapEnabled = Boolean(settings.dropCap);
    return (
      <div className="space-y-3 bg-slate-50 p-3 rounded-xl border border-slate-200 select-none" data-testid="info-content-stepper">
        <StepWizardBar steps={STEP_MAP.brand_story} activeStep={activeStep} unlockedStep={unlockedStep} completedSteps={completedSteps} isExpert={isExpert} testIdPrefix="info-step" onSelectStep={selectStep} />
        {activeStep === 1 && (
          <div className="space-y-3">
            <AlgeriaEcommercePresets sectionType="brand_story" onApplyPreset={(patch) => onSettingsChange(patch)} />
            <StudioImagePicker label="Photo éditoriale de marque" value={typeof settings.imageUrl === "string" ? settings.imageUrl : ""} onChange={(newUrl) => onSettingsChange("imageUrl", newUrl)} products={products} expectedAspectRatio={4 / 3} />
            {typeof settings.imageUrl === "string" && settings.imageUrl.trim().length > 0 && (
              <FocalPointControl label="Cadrage (point focal)" value={typeof settings.mediaFocalPosition === "string" ? settings.mediaFocalPosition : "center"} onChange={(pos) => onSettingsChange("mediaFocalPosition", pos)} testIdPrefix="brand-story-focal" />
            )}
            <div className="grid grid-cols-2 gap-2">
              {(["left", "right"] as const).map((pos) => (
                <button key={pos} type="button" onClick={() => onSettingsChange("imagePosition", pos)} className={`h-8 rounded-lg border text-xs font-semibold cursor-pointer ${(settings.imagePosition || "left") === pos ? "border-[var(--studio-primary)] bg-[var(--studio-highlight-soft)] text-[var(--studio-primary)] font-bold" : "border-slate-200 bg-white text-slate-600"}`}>
                  {pos === "left" ? "Image à gauche" : "Image à droite"}
                </button>
              ))}
            </div>
          </div>
        )}
        {activeStep === 2 && (
          <div className="space-y-3">
            {renderText("heading", "Titre de votre histoire", "Notre *Vision* & {Signature}")}
            <label className={labelClass}>
              <span>Récit / Manifeste</span>
              <textarea rows={4} maxLength={2000} value={typeof settings.bodyText === "string" ? settings.bodyText : ""} onChange={(e) => onSettingsChange("bodyText", e.target.value)} className="w-full rounded-lg border border-[var(--studio-border)] bg-white p-2.5 text-xs text-[var(--studio-black)] focus:border-[var(--studio-primary)] focus:outline-none" />
            </label>
            <label className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-white border border-slate-200 cursor-pointer">
              <div className="flex items-center gap-2">
                <span className="w-7 h-7 rounded-lg bg-slate-100 border border-slate-200 text-slate-800 flex items-center justify-center"><Type className="w-3.5 h-3.5" /></span>
                <span className="text-[11px] font-bold text-[var(--studio-black)]">Lettrine Éditoriale (Drop Cap)</span>
              </div>
              <input type="checkbox" checked={dropCapEnabled} onChange={(e) => onSettingsChange("dropCap", e.target.checked)} className="w-4 h-4 accent-[var(--studio-primary)] cursor-pointer" />
            </label>
            {renderText("signature", "Signature", "Studio Olmart")}
            {renderNumber("yearsOfExperience", "Années d'expérience", 0, 120)}
            <div className="grid grid-cols-2 gap-2">
              {renderText("ctaText", "Texte du bouton", "Découvrir")}
              {renderText("ctaLink", "Lien du bouton", "#catalog")}
            </div>
          </div>
        )}
        <StepWizardFooter activeStep={activeStep} totalSteps={2} justSavedStep={justSavedStep} isSavingStep={isSavingStep} saveStepError={saveStepError} saveTestId="info-save-step-btn" onPrev={goToPrevStep} onSaveAndNext={() => void saveAndAdvanceStep(onSaveStep)} />
      </div>
    );
  }

  if (sectionType === "verified_reviews") {
    const customReviews = Array.isArray(settings.customReviews) ? (settings.customReviews as Array<{ author: string; rating: number; comment: string }>) : [];
    return (
      <div className="space-y-3 bg-slate-50 p-3 rounded-xl border border-slate-200 select-none" data-testid="info-content-stepper">
        <StepWizardBar steps={STEP_MAP.verified_reviews} activeStep={activeStep} unlockedStep={unlockedStep} completedSteps={completedSteps} isExpert={isExpert} testIdPrefix="info-step" onSelectStep={selectStep} />
        {activeStep === 1 && (
          <div className="space-y-2.5">
            {renderText("title", "Titre de la section", "Ils nous font *confiance*")}
            {renderText("subtitle", "Sous-titre", "Retours vérifiés en Algérie")}
            {renderNumber("maxReviews", "Nombre d'avis affichés", 1, 24)}
          </div>
        )}
        {activeStep === 2 && (
          <div className="space-y-2">
            <p className="text-[11px] text-slate-600 bg-white p-2 rounded-lg border border-slate-200">
              Seuls les avis réels et vérifiables doivent être publiés. Aucun avis fictif n&apos;est affiché sur la boutique.
            </p>
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[var(--studio-black)]">Témoignages vérifiés ({customReviews.length})</span>
              <button type="button" data-testid="add-verified-review-btn" onClick={() => onSettingsChange("customReviews", [...customReviews, { author: "", rating: 5, comment: "" }])} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[var(--studio-primary)] text-white text-[11px] font-bold cursor-pointer">
                <Plus className="w-3 h-3" /><span>Ajouter</span>
              </button>
            </div>
            {customReviews.map((rev, idx) => (
              <div key={idx} className="p-2 bg-white rounded-lg border border-slate-200 space-y-1.5">
                <div className="flex gap-1.5">
                  <input value={rev.author} onChange={(e) => { const next = [...customReviews]; next[idx] = { ...next[idx], author: e.target.value }; onSettingsChange("customReviews", next); }} placeholder="Prénom & Wilaya du client réel" className={inputClass} />
                  <select value={rev.rating || 5} onChange={(e) => { const next = [...customReviews]; next[idx] = { ...next[idx], rating: Number(e.target.value) }; onSettingsChange("customReviews", next); }} className="h-9 rounded-lg border border-[var(--studio-border)] px-2 text-xs font-bold text-slate-900 bg-white">
                    {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} ★</option>)}
                  </select>
                  <button type="button" onClick={() => onSettingsChange("customReviews", customReviews.filter((_, i) => i !== idx))} className="px-2 rounded border border-rose-200 text-rose-600 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                </div>
                <textarea rows={2} value={rev.comment} onChange={(e) => { const next = [...customReviews]; next[idx] = { ...next[idx], comment: e.target.value }; onSettingsChange("customReviews", next); }} placeholder="Retour authentique du client" className="w-full rounded-lg border border-[var(--studio-border)] p-2 text-xs focus:border-[var(--studio-primary)] focus:outline-none" />
              </div>
            ))}
          </div>
        )}
        <StepWizardFooter activeStep={activeStep} totalSteps={2} justSavedStep={justSavedStep} isSavingStep={isSavingStep} saveStepError={saveStepError} saveTestId="info-save-step-btn" onPrev={goToPrevStep} onSaveAndNext={() => void saveAndAdvanceStep(onSaveStep)} />
      </div>
    );
  }

  if (sectionType === "delivery_info") {
    const customTariffs = Array.isArray(settings.customTariffs) ? (settings.customTariffs as DeliveryInfoItem[]) : [];
    return (
      <div className="space-y-3 bg-slate-50 p-3 rounded-xl border border-slate-200 select-none" data-testid="info-content-stepper">
        <StepWizardBar steps={STEP_MAP.delivery_info} activeStep={activeStep} unlockedStep={unlockedStep} completedSteps={completedSteps} isExpert={isExpert} testIdPrefix="info-step" onSelectStep={selectStep} />
        {activeStep === 1 && (
          <div className="space-y-2.5">
            <AlgeriaEcommercePresets sectionType="delivery_info" onApplyPreset={(patch) => onSettingsChange(patch)} />
            {renderText("title", "Titre de la section", "Expédition Rapide sur les {69 Wilayas}")}
            {renderText("defaultTimeframe", "Délai moyen", "24h - 48h")}
            <div className="grid grid-cols-2 gap-2">
              {renderNumber("stopDeskPrice", "Stop-Desk (DA)", 0, 5000, 50)}
              {renderNumber("homeDeliveryPrice", "Domicile (DA)", 0, 5000, 50)}
            </div>
            {renderNumber("freeShippingAbove", "Gratuit dès (DA)", 0, 1000000, 500)}
          </div>
        )}
        {activeStep === 2 && (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-[var(--studio-black)]">Zones &amp; Wilayas ({customTariffs.length})</span>
              <button type="button" onClick={() => onSettingsChange("customTariffs", [...customTariffs, { wilayaName: "Nouvelle Zone", estimatedDays: "24h - 48h", priceDZD: 500, homeDeliveryAvailable: true }])} className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[var(--studio-primary)] text-white text-[10px] font-bold cursor-pointer">
                <Plus className="w-3 h-3" /><span>Ajouter</span>
              </button>
            </div>
            {customTariffs.map((t, i) => (
              <div key={`${t.wilayaName}-${i}`} className="flex flex-wrap sm:grid sm:grid-cols-12 gap-1.5 items-center bg-[var(--studio-surface)] p-2 rounded-lg border border-[var(--studio-border)]">
                <input value={t.wilayaName} aria-label="Nom de la wilaya" onChange={(e) => { const n = [...customTariffs]; n[i] = { ...n[i], wilayaName: e.target.value }; onSettingsChange("customTariffs", n); }} placeholder="Wilaya" className="w-full sm:col-span-5 h-8 px-2 text-[11px] border border-[var(--studio-border)] bg-[var(--studio-surface)] text-[var(--studio-text)] rounded" />
                <input value={t.estimatedDays} aria-label="Délai estimé" onChange={(e) => { const n = [...customTariffs]; n[i] = { ...n[i], estimatedDays: e.target.value }; onSettingsChange("customTariffs", n); }} placeholder="24-48h" className="flex-1 sm:col-span-3 h-8 px-1.5 text-[11px] border border-[var(--studio-border)] bg-[var(--studio-surface)] text-[var(--studio-text)] rounded" />
                <input type="number" min={0} aria-label="Tarif en dinars" value={t.priceDZD} onChange={(e) => { const val = Math.max(0, Number(e.target.value) || 0); const n = [...customTariffs]; n[i] = { ...n[i], priceDZD: val }; onSettingsChange("customTariffs", n); }} className="w-20 sm:w-auto sm:col-span-3 h-8 px-1.5 text-[11px] border border-[var(--studio-border)] bg-[var(--studio-surface)] text-[var(--studio-text)] rounded tabular-nums" />
                <button type="button" aria-label={`Supprimer le tarif ${t.wilayaName}`} onClick={() => onSettingsChange("customTariffs", customTariffs.filter((_, idx) => idx !== i))} className="sm:col-span-1 h-8 w-8 text-[var(--studio-red-ink,#be123c)] flex items-center justify-center rounded hover:bg-[var(--studio-hover)] cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
              </div>
            ))}
          </div>
        )}
        <StepWizardFooter activeStep={activeStep} totalSteps={2} justSavedStep={justSavedStep} isSavingStep={isSavingStep} saveStepError={saveStepError} saveTestId="info-save-step-btn" onPrev={goToPrevStep} onSaveAndNext={() => void saveAndAdvanceStep(onSaveStep)} />
      </div>
    );
  }

  if (sectionType === "return_policy") {
    const feeBy = (settings.returnShippingFeeBy as string) || "buyer";
    return (
      <div className="space-y-3 bg-[var(--studio-surface-muted)] p-3 rounded-xl border border-[var(--studio-border)] select-none">
        <AlgeriaEcommercePresets sectionType="return_policy" onApplyPreset={(patch) => onSettingsChange(patch)} />
        {renderText("title", "Titre de la section", "Retours & *Échanges*")}
        {renderNumber("delayDays", "Délai accepté (jours)", 1, 90)}
        <label className={labelClass}>
          <span>Frais de retour</span>
          <select value={feeBy} onChange={(e) => onSettingsChange("returnShippingFeeBy", e.target.value)} data-testid="return-shipping-fee-select" className={inputClass}>
            <option value="buyer">À la charge de l&apos;acheteur</option>
            <option value="seller">Pris en charge par la boutique</option>
            <option value="free">Gratuit selon conditions</option>
          </select>
        </label>
        <label className={labelClass}>
          <span>Conditions</span>
          <textarea rows={3} value={String(settings.conditions || "")} onChange={(e) => onSettingsChange("conditions", e.target.value)} className="w-full rounded-lg border border-[var(--studio-border)] bg-[var(--studio-surface)] text-[var(--studio-text)] p-2.5 text-xs focus:border-[var(--studio-primary)] focus:outline-none" />
        </label>
        <StepWizardFooter activeStep={1} totalSteps={1} justSavedStep={justSavedStep} isSavingStep={isSavingStep} saveStepError={saveStepError} saveTestId="info-save-step-btn" onPrev={goToPrevStep} onSaveAndNext={() => void saveAndAdvanceStep(onSaveStep)} />
      </div>
    );
  }

  if (sectionType === "contact_footer") {
    return (
      <ContactFooterContentEditor
        sectionId={sectionId}
        settings={settings} storeConfig={storeConfig} onSettingsChange={onSettingsChange}
        onSaveStep={onSaveStep}
        inputClass={inputClass} labelClass={labelClass}
      />
    );
  }

  return null;
};
