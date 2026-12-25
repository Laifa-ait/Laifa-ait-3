import { toast } from "react-hot-toast";
import type { CustomPageSection } from "../../../../domains/seller/customPage.types";
import { useStudioStore } from "../store/useStudioStore";

export interface StudioShortcutHandlers {
  sections: CustomPageSection[];
  updateSection?: (id: string, updatedData: Partial<CustomPageSection>) => void;
  duplicateSection?: (id: string) => void;
  setIsCommandPaletteOpen: (updater: (prev: boolean) => boolean) => void;
}

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName.toLowerCase();
  return tag === "input" || tag === "textarea" || tag === "select" || target.isContentEditable;
}

export function copySectionStyleToClipboard(section: CustomPageSection): void {
  const styles = (section.styles || {}) as Record<string, unknown>;
  useStudioStore.getState().setCopiedSectionStyles({ ...styles });
  toast.success(`Style copié depuis « ${section.title || section.type} »`);
}

export function pasteStyleOntoSection(
  sectionId: string,
  sections: CustomPageSection[],
  updateSection?: (id: string, updatedData: Partial<CustomPageSection>) => void
): void {
  const copied = useStudioStore.getState().copiedSectionStyles;
  if (!copied || !updateSection) return;
  const target = sections.find((s) => s.id === sectionId);
  if (!target) return;
  if ((target.settings as unknown as Record<string, unknown> | undefined)?.isLocked) {
    toast.error("Section verrouillée. Déverrouillez-la pour coller le style.");
    return;
  }
  updateSection(sectionId, { styles: { ...(target.styles || {}), ...copied } as CustomPageSection["styles"] });
  toast.success("Style appliqué à la section");
}

/**
 * Handles Studio V1 pro keyboard shortcuts while avoiding interference with text inputs.
 */
export function handleStudioKeyboardShortcut(
  e: KeyboardEvent,
  handlers: StudioShortcutHandlers
): void {
  const mod = e.metaKey || e.ctrlKey;
  const key = e.key.toLowerCase();

  if (mod && key === "k") {
    e.preventDefault();
    handlers.setIsCommandPaletteOpen((prev) => !prev);
    return;
  }
  if (mod && e.shiftKey && key === "l") {
    e.preventDefault();
    useStudioStore.getState().toggleStudioTheme();
    return;
  }
  if (mod && key === "0" && !isEditableTarget(e.target)) {
    e.preventDefault();
    useStudioStore.getState().setZoom(1);
    return;
  }

  if (isEditableTarget(e.target)) return;

  const store = useStudioStore.getState();
  const activeId = store.selectedSectionId;

  if (mod && key === "i") {
    e.preventDefault();
    store.toggleInteractiveMode();
    return;
  }
  if (mod && key === "d" && activeId && handlers.duplicateSection) {
    e.preventDefault();
    handlers.duplicateSection(activeId);
    toast.success("Section dupliquée");
    return;
  }
  if (mod && e.altKey && key === "c" && activeId) {
    const sec = handlers.sections.find((s) => s.id === activeId);
    if (sec) {
      e.preventDefault();
      copySectionStyleToClipboard(sec);
    }
    return;
  }
  if (mod && e.altKey && key === "v" && activeId) {
    e.preventDefault();
    pasteStyleOntoSection(activeId, handlers.sections, handlers.updateSection);
    return;
  }
  if ((e.key === "Delete" || e.key === "Backspace") && activeId) {
    const sec = handlers.sections.find((s) => s.id === activeId);
    if (!sec) return;
    if ((sec.settings as unknown as Record<string, unknown> | undefined)?.isLocked) {
      toast.error("Section verrouillée. Déverrouillez-la avant de la supprimer.");
      return;
    }
    e.preventDefault();
    window.dispatchEvent(new CustomEvent("studio:request-delete-section", { detail: { sectionId: activeId } }));
  }
}
