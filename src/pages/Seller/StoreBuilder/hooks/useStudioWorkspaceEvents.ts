import React, { useEffect, useRef } from "react";
import { toast } from "react-hot-toast";
import {
  CustomPageSection,
  CustomPageSectionType,
  CustomPageTheme,
} from "../../../../domains/seller/customPage.types";
import { StudioNavMode } from "../components/studio/studio.types";
import { MobileStudioColumn } from "../components/studio/MobileStudioNavigation";
import { useStudioStore, type StudioAuditAutoFixType } from "../store/useStudioStore";
import { buildHarmoniousColorSchemes } from "../components/inspector/controls/ColorSchemePicker";
import { applyStudioAuditAutoFix } from "./studioAuditAutoFix";

interface UseStudioWorkspaceEventsProps {
  sections: CustomPageSection[];
  currentTheme?: CustomPageTheme;
  reorderSections: (fromIndex: number, toIndex: number) => void;
  updateSection?: (id: string, updatedData: Partial<CustomPageSection>) => void;
  duplicateSection?: (id: string) => void;
  toggleVisibility: (id: string) => void;
  deleteSection: (id: string) => void;
  addSection: (
    type: CustomPageSectionType,
    defaultSettings: Record<string, unknown>,
    defaultTitle?: string
  ) => void;
  onReplaceSections?: (sections: CustomPageSection[]) => void;
  setShowRightSidebar: (show: boolean) => void;
  setNavMode: (mode: StudioNavMode) => void;
  setMobileColumn: (col: MobileStudioColumn) => void;
  setIsCommandPaletteOpen: React.Dispatch<React.SetStateAction<boolean>>;
  onSelectSection?: (id: string | null) => void;
}

export function useStudioWorkspaceEvents({
  sections, currentTheme, reorderSections, updateSection, duplicateSection,
  toggleVisibility, deleteSection, addSection, onReplaceSections,
  setShowRightSidebar, setNavMode, setMobileColumn, setIsCommandPaletteOpen, onSelectSection,
}: UseStudioWorkspaceEventsProps) {
  const selectedSectionId = useStudioStore((s) => s.selectedSectionId);
  const selectedSubElement = useStudioStore((s) => s.selectedSubElement);
  const pendingSectionAction = useStudioStore((s) => s.pendingSectionAction);
  const clearPendingSectionAction = useStudioStore((s) => s.clearPendingSectionAction);
  const pendingAuditAutoFix = useStudioStore((s) => s.pendingAuditAutoFix);
  const clearPendingAuditAutoFix = useStudioStore((s) => s.clearPendingAuditAutoFix);
  const pendingInspectorOpen = useStudioStore((s) => s.pendingInspectorOpen);
  const clearPendingInspectorOpen = useStudioStore((s) => s.clearPendingInspectorOpen);

  useEffect(() => {
    if (selectedSectionId && selectedSubElement) {
      setShowRightSidebar(true);
      setNavMode("sections");
      setMobileColumn("inspector");
    }
  }, [selectedSectionId, selectedSubElement, setShowRightSidebar, setNavMode, setMobileColumn]);

  useEffect(() => {
    if (!pendingSectionAction) return;
    const { sectionId, action } = pendingSectionAction;
    const idx = sections.findIndex((s) => s.id === sectionId);
    const targetSec = idx >= 0 ? sections[idx] : undefined;
    const isLocked = Boolean((targetSec?.settings as Record<string, unknown> | undefined)?.isLocked);

    if (action === "toggle-lock" && targetSec && updateSection) {
      const nextLocked = !isLocked;
      updateSection(sectionId, {
        settings: { ...((targetSec.settings as unknown as Record<string, unknown>) || {}), isLocked: nextLocked } as unknown as CustomPageSection["settings"],
      });
      toast.success(nextLocked ? "Section verrouillée" : "Section déverrouillée");
    } else if ((action === "move-up" || action === "move-down" || action === "delete") && isLocked) {
      toast.error("Cette section est verrouillée. Déverrouillez-la avant de la déplacer ou la supprimer.");
    } else if (action === "move-up" && idx > 0) {
      reorderSections(idx, idx - 1);
    } else if (action === "move-down" && idx >= 0 && idx < sections.length - 1) {
      reorderSections(idx, idx + 1);
    } else if (action === "cycle-color-scheme" && targetSec && updateSection) {
      const schemes = buildHarmoniousColorSchemes(currentTheme);
      const currentIdx = schemes.findIndex((s) => s.id === targetSec.styles?.colorScheme);
      const nextScheme = schemes[(currentIdx + 1) % schemes.length];
      updateSection(sectionId, {
        styles: {
          ...(targetSec.styles || {}),
          colorScheme: nextScheme.id,
          backgroundColor: nextScheme.backgroundColor,
          textColor: nextScheme.textColor,
          buttonBgColor: nextScheme.buttonBgColor,
          buttonTextColor: nextScheme.buttonTextColor,
        },
      });
    } else if (action === "duplicate" && duplicateSection) {
      duplicateSection(sectionId);
    } else if (action === "toggle-visibility") {
      toggleVisibility(sectionId);
    } else if (action === "delete") {
      window.dispatchEvent(new CustomEvent("studio:request-delete-section", { detail: { sectionId } }));
    }
    clearPendingSectionAction();
  }, [
    pendingSectionAction, sections, currentTheme, reorderSections,
    updateSection, duplicateSection, toggleVisibility, deleteSection, clearPendingSectionAction,
  ]);

  useEffect(() => {
    if (!pendingAuditAutoFix) return;
    applyStudioAuditAutoFix(pendingAuditAutoFix.fixType, {
      sections, addSection, onReplaceSections, setShowRightSidebar, setNavMode, setMobileColumn,
    });
    clearPendingAuditAutoFix();
  }, [pendingAuditAutoFix, sections, addSection, onReplaceSections, setShowRightSidebar, setNavMode, setMobileColumn, clearPendingAuditAutoFix]);

  useEffect(() => {
    if (!pendingInspectorOpen) return;
    if (pendingInspectorOpen.sectionId) {
      useStudioStore.getState().selectSection(pendingInspectorOpen.sectionId, null);
      onSelectSection?.(pendingInspectorOpen.sectionId);
    }
    if (pendingInspectorOpen.tab) {
      useStudioStore.getState().setActiveInspectorTab(pendingInspectorOpen.tab);
    }
    const targetMode = (pendingInspectorOpen.navMode as StudioNavMode | undefined) || "sections";
    setShowRightSidebar(true);
    setNavMode(targetMode);
    setMobileColumn(targetMode === "sections" && !pendingInspectorOpen.sectionId && !pendingInspectorOpen.tab ? "tree" : "inspector");
    clearPendingInspectorOpen();
  }, [pendingInspectorOpen, onSelectSection, setShowRightSidebar, setNavMode, setMobileColumn, clearPendingInspectorOpen]);

  const latestRef = useRef({
    sections, updateSection, addSection, onReplaceSections,
    setShowRightSidebar, setNavMode, setMobileColumn, setIsCommandPaletteOpen, onSelectSection,
  });
  latestRef.current = {
    sections, updateSection, addSection, onReplaceSections,
    setShowRightSidebar, setNavMode, setMobileColumn, setIsCommandPaletteOpen, onSelectSection,
  };

  useEffect(() => {
    const navPageHandler = (event: Event) => {
      if ((event as CustomEvent<{ openCustomizer?: boolean }>).detail?.openCustomizer) {
        latestRef.current.setShowRightSidebar(true);
        latestRef.current.setNavMode("pages");
        latestRef.current.setMobileColumn("inspector");
      }
    };
    const selectNavModeHandler = (event: Event) => {
      const mode = (event as CustomEvent<{ mode?: StudioNavMode }>).detail?.mode;
      if (!mode) return;
      latestRef.current.setShowRightSidebar(true);
      latestRef.current.setNavMode(mode);
      latestRef.current.setMobileColumn(mode === "sections" ? "tree" : "inspector");
    };
    const cmdHandler = () => latestRef.current.setIsCommandPaletteOpen(true);
    const autoFixHandler = (event: Event) => {
      const fixType = (event as CustomEvent<{ fixType?: StudioAuditAutoFixType }>).detail?.fixType;
      if (fixType) applyStudioAuditAutoFix(fixType, latestRef.current);
    };
    const patchSettingsHandler = (event: Event) => {
      const { updateSection: updateSec, sections: currentSecs } = latestRef.current;
      if (!updateSec) return;
      const { sectionId, patch } = (event as CustomEvent<{ sectionId: string; patch: Record<string, unknown> }>).detail || {};
      const targetSec = sectionId && patch ? currentSecs.find((s) => s.id === sectionId) : undefined;
      if (!targetSec) return;
      const { __sectionTitle, ...cleanPatch } = patch;
      updateSec(sectionId, {
        ...(typeof __sectionTitle === "string" ? { title: __sectionTitle } : {}),
        settings: { ...((targetSec.settings as unknown as Record<string, unknown>) || {}), ...cleanPatch } as unknown as CustomPageSection["settings"],
      });
    };
    const openInspectorTabHandler = (event: Event) => {
      const detail = (event as CustomEvent<{ sectionId?: string; tab?: "content" | "style" | "layout" | "responsive" | "advanced" }>).detail;
      if (detail?.sectionId) {
        useStudioStore.getState().selectSection(detail.sectionId, null);
        latestRef.current.onSelectSection?.(detail.sectionId);
      }
      if (detail?.tab) useStudioStore.getState().setActiveInspectorTab(detail.tab);
      latestRef.current.setShowRightSidebar(true);
      latestRef.current.setNavMode("sections");
      latestRef.current.setMobileColumn("inspector");
    };
    const keyDownHandler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        latestRef.current.setIsCommandPaletteOpen((prev) => !prev);
      }
    };

    window.addEventListener("studio:navigate-page", navPageHandler);
    window.addEventListener("studio:select-nav-mode", selectNavModeHandler);
    window.addEventListener("studio:open-command-palette", cmdHandler);
    window.addEventListener("studio:audit-autofix", autoFixHandler);
    window.addEventListener("studio:patch-section-settings", patchSettingsHandler);
    window.addEventListener("studio:open-inspector-tab", openInspectorTabHandler);
    window.addEventListener("keydown", keyDownHandler);
    return () => {
      window.removeEventListener("studio:navigate-page", navPageHandler);
      window.removeEventListener("studio:select-nav-mode", selectNavModeHandler);
      window.removeEventListener("studio:open-command-palette", cmdHandler);
      window.removeEventListener("studio:audit-autofix", autoFixHandler);
      window.removeEventListener("studio:patch-section-settings", patchSettingsHandler);
      window.removeEventListener("studio:open-inspector-tab", openInspectorTabHandler);
      window.removeEventListener("keydown", keyDownHandler);
    };
  }, []);
}
