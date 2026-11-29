import {
  DEFAULT_GLOBAL_SETTINGS,
  GlobalSettingsData,
  SettingsValidationErrors,
} from "../types/adminSettings";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_PATTERN = /^[+\d\s().-]{6,30}$/;

function readString(value: unknown, fallback: string, maxLen: number): string {
  if (typeof value !== "string") return fallback;
  return value.trim().slice(0, maxLen);
}

function readBoolean(value: unknown, fallback: boolean): boolean {
  return typeof value === "boolean" ? value : fallback;
}

function readNumber(value: unknown, fallback: number): number {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return fallback;
}

export function normalizeGlobalSettings(raw: unknown): GlobalSettingsData {
  if (!raw || typeof raw !== "object") {
    return { ...DEFAULT_GLOBAL_SETTINGS };
  }
  const src = raw as Record<string, unknown>;
  return {
    aboutText: readString(src.aboutText, DEFAULT_GLOBAL_SETTINGS.aboutText, 6000),
    registrationRules: readString(
      src.registrationRules,
      DEFAULT_GLOBAL_SETTINGS.registrationRules,
      15000
    ),
    privacyPolicy: readString(src.privacyPolicy, DEFAULT_GLOBAL_SETTINGS.privacyPolicy, 15000),
    refundPolicy: readString(src.refundPolicy, DEFAULT_GLOBAL_SETTINGS.refundPolicy, 15000),
    supportEmail: readString(src.supportEmail, DEFAULT_GLOBAL_SETTINGS.supportEmail, 120),
    supportPhone: readString(src.supportPhone, DEFAULT_GLOBAL_SETTINGS.supportPhone, 30),
    supportHours: readString(src.supportHours, DEFAULT_GLOBAL_SETTINGS.supportHours, 120),
    announcementEnabled: readBoolean(
      src.announcementEnabled,
      DEFAULT_GLOBAL_SETTINGS.announcementEnabled
    ),
    announcementBannerText: readString(
      src.announcementBannerText,
      DEFAULT_GLOBAL_SETTINGS.announcementBannerText,
      220
    ),
    maintenanceMode: readBoolean(src.maintenanceMode, DEFAULT_GLOBAL_SETTINGS.maintenanceMode),
    maintenanceMessage: readString(
      src.maintenanceMessage,
      DEFAULT_GLOBAL_SETTINGS.maintenanceMessage,
      400
    ),
    minOrderAmountDzd: Math.round(
      readNumber(src.minOrderAmountDzd, DEFAULT_GLOBAL_SETTINGS.minOrderAmountDzd)
    ),
    defaultCommissionRatePercent: Number(
      readNumber(
        src.defaultCommissionRatePercent,
        DEFAULT_GLOBAL_SETTINGS.defaultCommissionRatePercent
      ).toFixed(2)
    ),
    codEnabled: readBoolean(src.codEnabled, DEFAULT_GLOBAL_SETTINGS.codEnabled),
    escrowProtectionEnabled: readBoolean(
      src.escrowProtectionEnabled,
      DEFAULT_GLOBAL_SETTINGS.escrowProtectionEnabled
    ),
    autoConfirmDeliveryDays: Math.round(
      readNumber(src.autoConfirmDeliveryDays, DEFAULT_GLOBAL_SETTINGS.autoConfirmDeliveryDays)
    ),
    updatedAt: typeof src.updatedAt === "string" ? src.updatedAt : undefined,
    updatedBy: typeof src.updatedBy === "string" ? src.updatedBy : undefined,
  };
}

export function validateGlobalSettings(data: GlobalSettingsData): SettingsValidationErrors {
  const errors: SettingsValidationErrors = {};

  if (!data.aboutText.trim()) {
    errors.aboutText = "Le texte « À propos d'Olmart » est obligatoire.";
  }

  if (data.supportEmail.trim() && !EMAIL_PATTERN.test(data.supportEmail.trim())) {
    errors.supportEmail = "Veuillez saisir une adresse email valide (ex: support@olmart.dz).";
  }

  if (data.supportPhone.trim() && !PHONE_PATTERN.test(data.supportPhone.trim())) {
    errors.supportPhone = "Format de téléphone invalide (chiffres, +, espaces ou tirets).";
  }

  if (data.minOrderAmountDzd < 0 || data.minOrderAmountDzd > 10_000_000) {
    errors.minOrderAmountDzd = "Le montant minimum doit être compris entre 0 et 10 000 000 DZD.";
  }

  if (data.defaultCommissionRatePercent < 0 || data.defaultCommissionRatePercent > 50) {
    errors.defaultCommissionRatePercent = "La commission par défaut doit être comprise entre 0 % et 50 %.";
  }

  if (data.autoConfirmDeliveryDays < 1 || data.autoConfirmDeliveryDays > 60) {
    errors.autoConfirmDeliveryDays = "Le délai d'auto-confirmation doit être entre 1 et 60 jours.";
  }

  if (data.announcementEnabled && !data.announcementBannerText.trim()) {
    errors.announcementBannerText = "Rédigez le message de la bannière avant de l'activer.";
  }

  if (data.maintenanceMode && !data.maintenanceMessage.trim()) {
    errors.maintenanceMessage = "Un message d'information est requis lorsque la maintenance est active.";
  }

  return errors;
}

export function hasValidationErrors(errors: SettingsValidationErrors): boolean {
  return Object.keys(errors).length > 0;
}
