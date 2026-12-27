import { create } from "zustand";
import { StudioStoreState, type StudioChromeTheme, type StudioPreviewDir } from "./studioStore.types";

export type {
  StudioChromeTheme,
  StudioViewport,
  SectionSubElement,
  StudioInspectorTab,
  StudioSectionActionType,
  PendingSectionAction,
  StudioExperienceMode,
  StudioPreviewDir,
  StudioAuditAutoFixType,
  PendingAuditAutoFix,
  PendingInspectorOpen,
  SectionStepProgressEntry,
  StudioStoreState,
} from "./studioStore.types";

const STUDIO_THEME_STORAGE_KEY = "olmart_studio_chrome_theme";

const getInitialPreviewDir = (): StudioPreviewDir =>
  typeof document !== "undefined" && document.documentElement.dir === "rtl" ? "rtl" : "ltr";

const getInitialStudioTheme = (): StudioChromeTheme => {
  if (typeof window === "undefined") return "light";
  try {
    const saved = window.localStorage.getItem(STUDIO_THEME_STORAGE_KEY);
    return saved === "dark" ? "dark" : "light";
  } catch {
    return "light";
  }
};

const persistStudioTheme = (theme: StudioChromeTheme): void => {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STUDIO_THEME_STORAGE_KEY, theme);
  } catch {
    // Ignore storage quota/privacy restrictions; UI state still updates.
  }
};

export const STUDIO_CANVAS_MIN_WIDTH = 320;
export const STUDIO_CANVAS_MAX_WIDTH = 1600;

export const useStudioStore = create<StudioStoreState>((set, get) => ({
  studioTheme: getInitialStudioTheme(),
  canvasWidthPx: null,
  canvasPanEnabled: false,
  isSideBySideMobile: false,
  copiedSectionStyles: null,
  selectedSectionId: null,
  selectedSubElement: null,
  hoveredSectionId: null,
  hoveredSubElement: null,
  viewport: "desktop",
  previewDir: getInitialPreviewDir(),
  previewIsDarkMode: false,
  isInteractiveMode: false,
  isDraggingSection: false,
  zoom: 1,
  activeInspectorTab: "content",
  pendingSectionAction: null,
  pendingAuditAutoFix: null,
  pendingInspectorOpen: null,
  studioExperienceMode: "expert",
  activeStudioStep: 1,
  unlockedStudioStep: 4,
  completedStudioSteps: [],
  sectionStepProgress: {},
  activeCustomPageId: null,

  setStudioTheme: (studioTheme) => {
    persistStudioTheme(studioTheme);
    set((state) => (state.studioTheme === studioTheme ? state : { studioTheme }));
  },

  toggleStudioTheme: () =>
    set((state) => {
      const next: StudioChromeTheme = state.studioTheme === "light" ? "dark" : "light";
      persistStudioTheme(next);
      return { studioTheme: next };
    }),

  setCanvasWidthPx: (widthPx) =>
    set((state) => {
      const next =
        widthPx === null
          ? null
          : Math.round(Math.min(STUDIO_CANVAS_MAX_WIDTH, Math.max(STUDIO_CANVAS_MIN_WIDTH, widthPx)));
      return state.canvasWidthPx === next ? state : { canvasWidthPx: next };
    }),

  setCanvasPanEnabled: (canvasPanEnabled) =>
    set((state) => (state.canvasPanEnabled === canvasPanEnabled ? state : { canvasPanEnabled })),

  toggleSideBySideMobile: () =>
    set((state) => ({ isSideBySideMobile: !state.isSideBySideMobile })),

  setCopiedSectionStyles: (copiedSectionStyles) => set({ copiedSectionStyles }),

  setActiveCustomPageId: (pageId) =>
    set((state) => (state.activeCustomPageId === pageId ? state : { activeCustomPageId: pageId })),

  selectSection: (sectionId, subElement) =>
    set((state) => {
      const nextSub =
        subElement !== undefined ? subElement : state.selectedSectionId === sectionId ? state.selectedSubElement : null;
      if (state.selectedSectionId === sectionId && state.selectedSubElement === nextSub) return state;
      return { selectedSectionId: sectionId, selectedSubElement: nextSub };
    }),

  hoverElement: (sectionId, subElement = null) =>
    set((state) => {
      const nextSub = subElement ?? null;
      if (state.hoveredSectionId === sectionId && state.hoveredSubElement === nextSub) return state;
      return { hoveredSectionId: sectionId, hoveredSubElement: nextSub };
    }),

  clearHover: () =>
    set((state) =>
      state.hoveredSectionId === null && state.hoveredSubElement === null
        ? state
        : { hoveredSectionId: null, hoveredSubElement: null }
    ),

  setViewport: (viewport) =>
    set((state) =>
      state.viewport === viewport && state.canvasWidthPx === null ? state : { viewport, canvasWidthPx: null }
    ),
  setPreviewDir: (previewDir) => set((state) => (state.previewDir === previewDir ? state : { previewDir })),
  togglePreviewDir: () => set((state) => ({ previewDir: state.previewDir === "ltr" ? "rtl" : "ltr" })),
  setPreviewIsDarkMode: (previewIsDarkMode) =>
    set((state) => (state.previewIsDarkMode === previewIsDarkMode ? state : { previewIsDarkMode })),

  setIsInteractiveMode: (next) =>
    set((state) => {
      const resolved = typeof next === "function" ? next(state.isInteractiveMode) : next;
      return state.isInteractiveMode === resolved ? state : { isInteractiveMode: resolved };
    }),
  toggleInteractiveMode: () => set((state) => ({ isInteractiveMode: !state.isInteractiveMode })),

  setIsDraggingSection: (isDraggingSection) =>
    set((state) => (state.isDraggingSection === isDraggingSection ? state : { isDraggingSection })),

  setZoom: (zoom) =>
    set((state) => {
      const clamped = Math.min(2, Math.max(0.4, zoom));
      return state.zoom === clamped ? state : { zoom: clamped };
    }),

  setActiveInspectorTab: (activeInspectorTab) =>
    set((state) => (state.activeInspectorTab === activeInspectorTab ? state : { activeInspectorTab })),

  triggerSectionAction: (sectionId, action) =>
    set({ pendingSectionAction: { sectionId, action, timestamp: Date.now() } }),
  clearPendingSectionAction: () =>
    set((state) => (state.pendingSectionAction === null ? state : { pendingSectionAction: null })),

  requestAuditAutoFix: (fixType) =>
    set({ pendingAuditAutoFix: { fixType, timestamp: Date.now() } }),
  clearPendingAuditAutoFix: () =>
    set((state) => (state.pendingAuditAutoFix === null ? state : { pendingAuditAutoFix: null })),

  requestOpenInspector: (payload) =>
    set({ pendingInspectorOpen: { ...payload, timestamp: Date.now() } }),
  clearPendingInspectorOpen: () =>
    set((state) => (state.pendingInspectorOpen === null ? state : { pendingInspectorOpen: null })),

  setStudioExperienceMode: (studioExperienceMode) => set({ studioExperienceMode }),
  setActiveStudioStep: (step) =>
    set((state) => ({ activeStudioStep: step, unlockedStudioStep: Math.max(state.unlockedStudioStep, step) as 1 | 2 | 3 | 4 })),

  completeAndAdvanceStudioStep: (step) => {
    const nextStep = (step < 4 ? step + 1 : 4) as 1 | 2 | 3 | 4;
    set((state) => ({
      completedStudioSteps: state.completedStudioSteps.includes(step)
        ? state.completedStudioSteps
        : [...state.completedStudioSteps, step],
      unlockedStudioStep: Math.max(state.unlockedStudioStep, nextStep) as 1 | 2 | 3 | 4,
      activeStudioStep: nextStep,
    }));
    return nextStep;
  },

  setSectionActiveStep: (key, step) =>
    set((state) => {
      const prev = state.sectionStepProgress[key] || { activeStep: 1, unlockedStep: 4, completedSteps: [] };
      return {
        sectionStepProgress: {
          ...state.sectionStepProgress,
          [key]: { ...prev, activeStep: step, unlockedStep: Math.max(prev.unlockedStep, step) },
        },
      };
    }),

  completeAndAdvanceSectionStep: (key, step, maxStep) => {
    const clampedNext = Math.min(maxStep, step + 1);
    const cur = get().sectionStepProgress[key] || { activeStep: 1, unlockedStep: maxStep, completedSteps: [] };
    const nextCompleted = cur.completedSteps.includes(step) ? cur.completedSteps : [...cur.completedSteps, step];
    set((state) => ({
      sectionStepProgress: {
        ...state.sectionStepProgress,
        [key]: { activeStep: clampedNext, unlockedStep: Math.max(cur.unlockedStep, clampedNext), completedSteps: nextCompleted },
      },
    }));
    return clampedNext;
  },

  resetStepProgress: () =>
    set({ studioExperienceMode: "expert", activeStudioStep: 1, unlockedStudioStep: 4, completedStudioSteps: [], sectionStepProgress: {} }),
}));
