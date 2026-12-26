import React from "react";
import { RefreshCw, ShieldCheck } from "lucide-react";
import { SellerStoreConfig } from "../../../../../../domains/seller/customPage.types";
import { useSectionStepProgress } from "../../../hooks/useSectionStepProgress";
import { StepWizardBar, StepWizardFooter, StepDefinition } from "../controls/StepWizardControls";

interface ContactFooterContentEditorProps {
  sectionId?: string;
  settings: Record<string, unknown>;
  storeConfig?: SellerStoreConfig | null;
  inputClass: string;
  labelClass: string;
  onSettingsChange: (fieldOrPatch: string | Record<string, unknown>, value?: unknown) => void;
  onSaveStep?: () => unknown | Promise<unknown>;
  justSavedStep?: number | null;
  isSavingStep?: boolean;
  saveStepError?: string | null;
  onPrev?: () => void;
  onSaveAndNext?: () => void;
}

const CONTACT_FOOTER_STEPS: StepDefinition[] = [
  { id: 1, shortLabel: "1. Horaires", title: "1. Accueil & Horaires", subtitle: "Titre d'assistance et plages de préparation." },
  { id: 2, shortLabel: "2. Coordonnées", title: "2. Wilaya & Contact Direct", subtitle: "Wilaya, adresse et coordonnées de contact direct." },
];

export const ContactFooterContentEditor: React.FC<ContactFooterContentEditorProps> = ({
  sectionId,
  settings,
  storeConfig,
  inputClass,
  labelClass,
  onSettingsChange,
  onSaveStep,
}) => {
  const {
    activeStep, unlockedStep, completedSteps, isExpert, justSavedStep, isSavingStep, saveStepError,
    selectStep, goToPrevStep, saveAndAdvanceStep,
  } = useSectionStepProgress("contact_footer", 2, sectionId);

  const handleImportFromStoreProfile = () => {
    const wilaya = storeConfig?.wilaya || "";
    const commune = storeConfig?.commune ? `${storeConfig.commune}, ` : "";
    const defaultAddress = wilaya ? `${commune}${wilaya}, Algérie` : "";
    onSettingsChange({
      wilaya: wilaya || (settings.wilaya as string) || "",
      address: (settings.address as string) || defaultAddress,
      workingHours: (settings.workingHours as string) || "Samedi au Jeudi : 09h00 - 18h00",
      shopPhone: storeConfig?.contacts?.phone || (settings.shopPhone as string) || "",
      shopEmail: storeConfig?.contacts?.email || (settings.shopEmail as string) || "",
      socialInstagram: storeConfig?.socialLinks?.instagram || (settings.socialInstagram as string) || "",
    });
  };

  const renderField = (field: string, label: string, placeholder: string) => (
    <div key={field}>
      <label className={labelClass}>{label}</label>
      <input
        type="text"
        value={(settings[field] as string) || ""}
        onChange={(e) => onSettingsChange(field, e.target.value)}
        placeholder={placeholder}
        className={inputClass}
      />
    </div>
  );

  return (
    <div className="space-y-4">
      <div
        data-testid="contact-footer-internal-policy-banner"
        className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 flex items-start gap-2 text-start"
      >
        <ShieldCheck className="w-4 h-4 text-[var(--studio-primary)] shrink-0 mt-0.5" />
        <p className="text-[11px] font-medium text-slate-700 leading-snug">
          Modèle de mise en relation directe Olmart : vous pouvez afficher votre téléphone, WhatsApp, e-mail et Instagram pour permettre aux acheteurs de vous contacter directement.
        </p>
      </div>

      <button
        type="button"
        data-testid="contact-footer-import-profile-btn"
        onClick={handleImportFromStoreProfile}
        className="w-full py-2 px-3 rounded-xl bg-[var(--studio-surface-subtle)] hover:bg-slate-200/70 text-[var(--studio-primary)] border border-[var(--studio-border)] text-[11px] font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
      >
        <RefreshCw className="w-3.5 h-3.5" />
        <span>Synchroniser ma Wilaya &amp; mes coordonnées</span>
      </button>

      <StepWizardBar
        steps={CONTACT_FOOTER_STEPS}
        activeStep={activeStep}
        unlockedStep={unlockedStep}
        completedSteps={completedSteps}
        isExpert={isExpert}
        testIdPrefix="contact-footer-step"
        onSelectStep={selectStep}
      />

      {activeStep === 1 && (
        <div className="space-y-3" data-testid="contact-footer-step-panel-1">
          {renderField("title", "Titre du bloc d'assistance", "Ex: Service Client & Horaires")}
          {renderField("subtitle", "Engagement service", "Ex: Suivi de commande en temps réel via votre espace Olmart")}
          {renderField("workingHours", "Horaires de préparation & réponse", "Ex: Sam - Jeu, 9h00 - 18h00")}
          <div className="pt-2 border-t border-slate-200 space-y-2">
            <label className="flex items-center gap-2 text-[11.5px] font-medium text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                data-testid="contact-footer-toggle-internal-badge"
                checked={settings.showInternalChannelBadge !== false}
                onChange={(e) => onSettingsChange("showInternalChannelBadge", e.target.checked)}
                className="rounded border-slate-300 accent-slate-900"
              />
              <span>Afficher le badge canal Olmart</span>
            </label>
            {settings.showInternalChannelBadge !== false &&
              renderField("internalChannelLabel", "Texte du badge", "Notifications internes Olmart")}
          </div>
        </div>
      )}

      {activeStep === 2 && (
        <div className="space-y-3" data-testid="contact-footer-step-panel-2">
          {renderField("wilaya", "Wilaya d'expédition", "Ex: Alger (16)")}
          {renderField("address", "Zone / Showroom", "Ex: Hydra, Alger, Algérie")}
          {renderField("shopPhone", "Téléphone / WhatsApp", "Ex: +213 551 23 45 67")}
          {renderField("shopEmail", "E-mail professionnel", "Ex: contact@boutique.dz")}
          {renderField("socialInstagram", "Instagram", "Ex: @maboutique")}
        </div>
      )}

      <StepWizardFooter
        activeStep={activeStep}
        totalSteps={2}
        justSavedStep={justSavedStep}
        isSavingStep={isSavingStep}
        saveStepError={saveStepError}
        saveTestId="contact-footer-save-step-btn"
        onPrev={goToPrevStep}
        onSaveAndNext={() => void saveAndAdvanceStep(onSaveStep)}
      />
    </div>
  );
};
