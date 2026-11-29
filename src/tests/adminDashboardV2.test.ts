import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { sanitizeAdminPreferences } from "../hooks/useAdminPreferences";
import {
  normalizeGlobalSettings,
  validateGlobalSettings,
  hasValidationErrors,
} from "../utils/adminSettingsValidation";
import { DEFAULT_ADMIN_PREFERENCES, DEFAULT_GLOBAL_SETTINGS } from "../types/adminSettings";

const ADMIN_V2_FILES = [
  "src/types/adminSettings.ts",
  "src/hooks/useAdminPreferences.ts",
  "src/utils/adminSettingsValidation.ts",
  "src/components/Admin/AdminCommandPalette.tsx",
  "src/components/Admin/AdminMobileChrome.tsx",
  "src/components/Admin/AdminSidebarMenu.tsx",
  "src/components/Admin/AdminInternalNotifications.tsx",
  "src/pages/Admin/AdminDashboardLayout.tsx",
  "src/components/ui/Admin/AdminPageHeader.tsx",
  "src/components/ui/Admin/AdminDataTable.tsx",
  "src/components/ui/Admin/StatusBadge.tsx",
  "src/components/ui/Admin/AdminToggleSwitch.tsx",
  "src/components/Admin/OverviewChart.tsx",
  "src/components/Admin/TrafficChart.tsx",
  "src/components/Admin/Overview/OverviewKpiCards.tsx",
  "src/components/Admin/Overview/OverviewQuickActions.tsx",
  "src/components/Admin/Overview/OverviewGlobalOrdersTable.tsx",
  "src/components/Admin/Overview/FunnelEventStreamTable.tsx",
  "src/components/Admin/Overview/OverviewFunnelAnalytics.tsx",
  "src/components/Admin/Overview/OverviewTopLists.tsx",
  "src/components/Admin/WorkspaceActions.tsx",
  "src/components/Admin/AdminManualGuide.tsx",
  "src/pages/Admin/Overview.tsx",
  "src/pages/Admin/components/SettingsGeneralTab.tsx",
  "src/pages/Admin/components/SettingsOperationsTab.tsx",
  "src/pages/Admin/components/SettingsLegalTab.tsx",
  "src/pages/Admin/components/SettingsWorkspaceTab.tsx",
  "src/pages/Admin/SettingsAdmin.tsx",
];

describe("Admin Dashboard 2.0 Architecture & Hygiene Audit", () => {
  it("enforces the strict <= 250 lines limit across every upgraded Admin 2.0 file", () => {
    const violations: string[] = [];
    for (const relPath of ADMIN_V2_FILES) {
      const fullPath = path.resolve(process.cwd(), relPath);
      const lines = fs.readFileSync(fullPath, "utf8").split("\n").length;
      if (lines > 250) {
        violations.push(`${relPath} (${lines} lines)`);
      }
    }
    expect(violations).toEqual([]);
  });

  it("removes legacy plum/orange colors, invalid Tailwind classes, and internal hook leaks from Admin 2.0 files", () => {
    const forbiddenPatterns: { label: string; regex: RegExp }[] = [
      { label: "legacy plum #A54055", regex: /#A54055/i },
      { label: "legacy aubergine #42164B", regex: /#42164B/i },
      { label: "legacy midnight #1A1836", regex: /#1A1836/i },
      { label: "legacy orange #ea580c", regex: /#ea580c/i },
      { label: "invalid border-zinc-150", regex: /border-zinc-150/ },
      { label: "invalid text-zinc-650", regex: /text-zinc-650/ },
      { label: "hook leak useUserHabits", regex: /useUserHabits/ },
      { label: "strict any type", regex: /:\s*any\b|\bas\s+any\b/ },
    ];

    const failures: string[] = [];
    for (const relPath of ADMIN_V2_FILES) {
      const content = fs.readFileSync(path.resolve(process.cwd(), relPath), "utf8");
      for (const { label, regex } of forbiddenPatterns) {
        if (regex.test(content)) {
          failures.push(`${relPath} matched ${label}`);
        }
      }
    }
    expect(failures).toEqual([]);
  });

  it("sanitizes invalid workspace preferences safely back to defaults", () => {
    expect(sanitizeAdminPreferences(null)).toEqual(DEFAULT_ADMIN_PREFERENCES);
    expect(
      sanitizeAdminPreferences({
        density: "ultra-wide",
        sidebarCollapsed: "yes",
        autoRefreshSeconds: 999,
        reducedAnimations: true,
      })
    ).toEqual({
      density: "comfortable",
      sidebarCollapsed: false,
      autoRefreshSeconds: 0,
      reducedAnimations: true,
    });
    expect(
      sanitizeAdminPreferences({
        density: "compact",
        sidebarCollapsed: true,
        autoRefreshSeconds: 60,
        reducedAnimations: false,
      })
    ).toEqual({
      density: "compact",
      sidebarCollapsed: true,
      autoRefreshSeconds: 60,
      reducedAnimations: false,
    });
  });

  it("normalizes and validates global marketplace settings strictly", () => {
    const valid = normalizeGlobalSettings({
      aboutText: "Olmart relie les marchands sur les 69 Wilayas.",
      supportEmail: "support@olmart.dz",
      supportPhone: "+213 21 55 44 33",
      minOrderAmountDzd: 1000,
      defaultCommissionRatePercent: 7.5,
      autoConfirmDeliveryDays: 10,
      announcementEnabled: true,
      announcementBannerText: "Livraison nationale disponible.",
      maintenanceMode: false,
    });
    expect(hasValidationErrors(validateGlobalSettings(valid))).toBe(false);

    const invalid = normalizeGlobalSettings({
      ...DEFAULT_GLOBAL_SETTINGS,
      aboutText: "   ",
      supportEmail: "not-an-email",
      minOrderAmountDzd: -50,
      defaultCommissionRatePercent: 75,
      autoConfirmDeliveryDays: 0,
      announcementEnabled: true,
      announcementBannerText: "",
      maintenanceMode: true,
      maintenanceMessage: "",
    });
    const errors = validateGlobalSettings(invalid);
    expect(errors.aboutText).toBeTruthy();
    expect(errors.supportEmail).toBeTruthy();
    expect(errors.minOrderAmountDzd).toBeTruthy();
    expect(errors.defaultCommissionRatePercent).toBeTruthy();
    expect(errors.autoConfirmDeliveryDays).toBeTruthy();
    expect(errors.announcementBannerText).toBeTruthy();
    expect(errors.maintenanceMessage).toBeTruthy();
  });
});
