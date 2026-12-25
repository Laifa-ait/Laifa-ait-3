import { toast } from "react-hot-toast";
import type {
  CustomPageSection,
  CustomPageSectionType,
} from "../../../../domains/seller/customPage.types";
import { SECTION_CATALOG } from "../constants/sectionCatalog";
import { stripHardcodedSectionColors } from "../components/context/themeInspectorDefaults";
import type { StudioAuditAutoFixType } from "../store/studioStore.types";
import type { StudioNavMode } from "../components/studio/studio.types";
import type { MobileStudioColumn } from "../components/studio/MobileStudioNavigation";

export interface ApplyAuditAutoFixDeps {
  sections: CustomPageSection[];
  addSection: (
    type: CustomPageSectionType,
    defaultSettings: Record<string, unknown>,
    defaultTitle?: string
  ) => void;
  onReplaceSections?: (sections: CustomPageSection[]) => void;
  setShowRightSidebar: (show: boolean) => void;
  setNavMode: (mode: StudioNavMode) => void;
  setMobileColumn: (col: MobileStudioColumn) => void;
}

const SECTION_TYPE_BY_FIX: Partial<Record<StudioAuditAutoFixType, CustomPageSectionType>> = {
  "add-hero": "hero_banner",
  "add-categories": "featured_categories",
  "add-products": "featured_products",
  "add-trust": "delivery_info",
};

export function applyStudioAuditAutoFix(
  fixType: StudioAuditAutoFixType,
  deps: ApplyAuditAutoFixDeps
): void {
  if (fixType === "fix-contrast") {
    deps.setShowRightSidebar(true);
    deps.setNavMode("theme");
    deps.setMobileColumn("inspector");
    return;
  }
  if (fixType === "open-seo") {
    deps.setShowRightSidebar(true);
    deps.setNavMode("settings");
    deps.setMobileColumn("inspector");
    return;
  }
  if (fixType === "harmonize-theme") {
    if (!deps.onReplaceSections) return;
    const harmonized = stripHardcodedSectionColors(deps.sections, {
      preserveSchemeTokens: true,
    });
    deps.onReplaceSections(harmonized);
    toast.success("Surcharges locales nettoyées — couleurs harmonisées au thème");
    return;
  }
  const targetType = SECTION_TYPE_BY_FIX[fixType];
  if (!targetType) return;
  const found = SECTION_CATALOG.find((s) => s.type === targetType);
  if (found) deps.addSection(found.type, found.defaultSettings, found.title);
}
