import type { StudioChromeTheme } from "../../../../types/studioStyleAst";

export type { StudioChromeTheme };
export type StudioViewport = "desktop" | "tablet" | "mobile";
export type SectionSubElement = string;

export type StudioInspectorTab =
  | "content"
  | "style"
  | "layout"
  | "responsive"
  | "advanced";

export type StudioSectionActionType =
  | "move-up"
  | "move-down"
  | "cycle-color-scheme"
  | "duplicate"
  | "toggle-visibility"
  | "toggle-lock"
  | "delete";

export interface PendingSectionAction {
  sectionId: string;
  action: StudioSectionActionType;
  timestamp: number;
}

export type StudioExperienceMode = "guided" | "expert";
export type StudioPreviewDir = "ltr" | "rtl";
export type StudioAuditAutoFixType =
  | "add-hero"
  | "add-categories"
  | "add-products"
  | "add-trust"
  | "fix-contrast"
  | "harmonize-theme"
  | "open-seo";

export interface PendingAuditAutoFix {
  fixType: StudioAuditAutoFixType;
  timestamp: number;
}

export interface PendingInspectorOpen {
  sectionId?: string;
  tab?: StudioInspectorTab;
  navMode?: string;
  timestamp: number;
}

export interface SectionStepProgressEntry {
  activeStep: number;
  unlockedStep: number;
  completedSteps: number[];
}

export interface StudioStoreState {
  studioTheme: StudioChromeTheme;
  canvasWidthPx: number | null;
  canvasPanEnabled: boolean;
  isSideBySideMobile: boolean;
  copiedSectionStyles: Record<string, unknown> | null;
  selectedSectionId: string | null;
  selectedSubElement: string | null;
  hoveredSectionId: string | null;
  hoveredSubElement: string | null;
  viewport: StudioViewport;
  previewDir: StudioPreviewDir;
  previewIsDarkMode: boolean;
  isInteractiveMode: boolean;
  isDraggingSection: boolean;
  zoom: number;
  activeInspectorTab: StudioInspectorTab;
  pendingSectionAction: PendingSectionAction | null;
  pendingAuditAutoFix: PendingAuditAutoFix | null;
  pendingInspectorOpen: PendingInspectorOpen | null;
  studioExperienceMode: StudioExperienceMode;
  activeStudioStep: 1 | 2 | 3 | 4;
  unlockedStudioStep: 1 | 2 | 3 | 4;
  completedStudioSteps: number[];
  sectionStepProgress: Record<string, SectionStepProgressEntry>;
  activeCustomPageId: string | null;

  setStudioTheme: (theme: StudioChromeTheme) => void;
  toggleStudioTheme: () => void;
  setCanvasWidthPx: (widthPx: number | null) => void;
  setCanvasPanEnabled: (enabled: boolean) => void;
  toggleSideBySideMobile: () => void;
  setCopiedSectionStyles: (styles: Record<string, unknown> | null) => void;
  selectSection: (sectionId: string | null, subElement?: string | null) => void;
  setActiveCustomPageId: (pageId: string | null) => void;
  hoverElement: (sectionId: string | null, subElement?: string | null) => void;
  clearHover: () => void;
  setViewport: (viewport: StudioViewport) => void;
  setPreviewDir: (dir: StudioPreviewDir) => void;
  togglePreviewDir: () => void;
  setPreviewIsDarkMode: (dark: boolean) => void;
  setIsInteractiveMode: (isInteractive: boolean | ((prev: boolean) => boolean)) => void;
  toggleInteractiveMode: () => void;
  setIsDraggingSection: (isDragging: boolean) => void;
  setZoom: (zoom: number) => void;
  setActiveInspectorTab: (tab: StudioInspectorTab) => void;
  triggerSectionAction: (sectionId: string, action: StudioSectionActionType) => void;
  clearPendingSectionAction: () => void;
  requestAuditAutoFix: (fixType: StudioAuditAutoFixType) => void;
  clearPendingAuditAutoFix: () => void;
  requestOpenInspector: (payload: Omit<PendingInspectorOpen, "timestamp">) => void;
  clearPendingInspectorOpen: () => void;
  setStudioExperienceMode: (mode: StudioExperienceMode) => void;
  setActiveStudioStep: (step: 1 | 2 | 3 | 4) => void;
  completeAndAdvanceStudioStep: (step: 1 | 2 | 3 | 4) => 1 | 2 | 3 | 4;
  setSectionActiveStep: (key: string, step: number, forceUnlock?: boolean) => void;
  completeAndAdvanceSectionStep: (key: string, step: number, maxStep: number) => number;
  resetStepProgress: () => void;
}
