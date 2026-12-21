export type AdminDensity = "comfortable" | "compact";

export type AutoRefreshInterval = 0 | 30 | 60 | 300;

export interface AdminWorkspacePreferences {
  density: AdminDensity;
  sidebarCollapsed: boolean;
  autoRefreshSeconds: AutoRefreshInterval;
  reducedAnimations: boolean;
}

export const DEFAULT_ADMIN_PREFERENCES: AdminWorkspacePreferences = {
  density: "comfortable",
  sidebarCollapsed: false,
  autoRefreshSeconds: 0,
  reducedAnimations: false,
};

export interface GlobalSettingsData {
  aboutText: string;
  registrationRules: string;
  privacyPolicy: string;
  refundPolicy: string;
  supportEmail: string;
  supportPhone: string;
  supportHours: string;
  announcementEnabled: boolean;
  announcementBannerText: string;
  maintenanceMode: boolean;
  maintenanceMessage: string;
  minOrderAmountDzd: number;
  defaultCommissionRatePercent: number;
  codEnabled: boolean;
  escrowProtectionEnabled: boolean;
  autoConfirmDeliveryDays: number;
  updatedAt?: string;
  updatedBy?: string;
}

export const DEFAULT_GLOBAL_SETTINGS: GlobalSettingsData = {
  aboutText: "",
  registrationRules: "",
  privacyPolicy: "",
  refundPolicy: "",
  supportEmail: "support@olmart.dz",
  supportPhone: "",
  supportHours: "Dimanche – Jeudi, 09:00 – 18:00 (CET)",
  announcementEnabled: false,
  announcementBannerText: "",
  maintenanceMode: false,
  maintenanceMessage: "Maintenance planifiée en cours. Retour imminent sur les 69 Wilayas.",
  minOrderAmountDzd: 500,
  defaultCommissionRatePercent: 0,
  codEnabled: true,
  escrowProtectionEnabled: false,
  autoConfirmDeliveryDays: 7,
};

export interface SettingsValidationErrors {
  aboutText?: string;
  supportEmail?: string;
  supportPhone?: string;
  minOrderAmountDzd?: string;
  defaultCommissionRatePercent?: string;
  autoConfirmDeliveryDays?: string;
  announcementBannerText?: string;
  maintenanceMessage?: string;
}

export type SettingsTabId = "general" | "operations" | "legal" | "workspace";
