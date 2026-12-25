import { create } from "zustand";
import { StudioStoreState, type StudioPreviewDir } from "./studioStore.types";

export type {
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

const getInitialPreviewDir = (): StudioPreviewDir =>
  typeof document !== "undefined" && document.documentElement.dir === "rtl" ? "rtl" : "ltr";

export const useStudioStore = create<StudioStoreState>((set, get) => ({
  selectedSectionId: null,
  selectedSubElement: null,
  hoveredSectionId: null,
  hoveredSubElement: null,
  viewport: "desktop",
  previewDir: getInitialPreviewDir(),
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

  setViewport: (viewport) => set((state) => (state.viewport === viewport ? state : { viewport })),
  setPreviewDir: (previewDir) => set((state) => (state.previewDir === previewDir ? state : { previewDir })),
  togglePreviewDir: () => set((state) => ({ previewDir: state.previewDir === "ltr" ? "rtl" : "ltr" })),

  setIsInteractiveMode: (next) =>
    set((state) => {
      const resolved = typeof next === "function" ? next(state.isInteractiveMode) : next;
      return state.isInteractiveMode === resolved ? state : { isInteractiveMode: resolved };
    }),
  toggleInteractiveMode: () => set((state) => ({ isInteractiveMode: !state.isInteractiveMode })),

  setIsDraggingSection: (isDraggingSection) =>
    set((state) => {
      const targetZoom = isDraggingSection ? 0.88 : state.zoom === 0.88 ? 1 : state.zoom;
      if (state.isDraggingSection === isDraggingSection && state.zoom === targetZoom) return state;
      return { isDraggingSection, zoom: targetZoom };
    }),

  setZoom: (zoom) =>
    set((state) => {
      const clamped = Math.min(1.5, Math.max(0.5, zoom));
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
