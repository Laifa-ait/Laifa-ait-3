import type { CustomPageSection, CustomPageTheme } from "../../../../domains/seller/customPage.types";
import {
  fastDeepClone,
  loadStudioSessionHistory,
  StudioSessionSnapshot,
} from "./studioBackupStorage";

const STRUCTURAL_ACTION_PREFIXES = [
  "Ajout",
  "Suppression",
  "Duplication",
  "Réorganisation",
  "Application",
  "Restauration",
  "Visibilité",
  "Publication",
];

export function isStructuralBoundary(
  actionLabel: string,
  prevSections: CustomPageSection[],
  nextSections: CustomPageSection[]
): boolean {
  if (prevSections.length !== nextSections.length) return true;
  for (let i = 0; i < prevSections.length; i += 1) {
    if (prevSections[i]?.id !== nextSections[i]?.id || prevSections[i]?.type !== nextSections[i]?.type) {
      return true;
    }
  }
  return STRUCTURAL_ACTION_PREFIXES.some((prefix) => actionLabel.startsWith(prefix));
}

export function cloneChangedSections(
  prevSections: CustomPageSection[],
  nextSections: CustomPageSection[]
): CustomPageSection[] {
  const prevById = new Map<string, CustomPageSection>();
  for (let i = 0; i < prevSections.length; i += 1) {
    const s = prevSections[i];
    if (s) prevById.set(s.id, s);
  }
  return nextSections.map((nextSec) => {
    const prevSec = prevById.get(nextSec.id);
    if (prevSec && prevSec === nextSec) {
      return prevSec;
    }
    return fastDeepClone(nextSec);
  });
}

export function resolveInitialStudioHistory(
  storageKey: string | undefined,
  maxSteps: number,
  initialSections: CustomPageSection[],
  initialTheme?: CustomPageTheme,
  initialPuckData?: Record<string, unknown> | null
): {
  past: StudioSessionSnapshot[];
  present: StudioSessionSnapshot;
  future: StudioSessionSnapshot[];
} {
  const cached = loadStudioSessionHistory(storageKey, maxSteps);
  return {
    past: cached?.past ?? [],
    present:
      cached?.present && cached.present.sections.length > 0
        ? cached.present
        : {
            sections: fastDeepClone(initialSections),
            theme: initialTheme ? fastDeepClone(initialTheme) : undefined,
            puckData: initialPuckData ? fastDeepClone(initialPuckData) : undefined,
            actionLabel: "Initialisation",
            timestamp: Date.now(),
          },
    future: cached?.future ?? [],
  };
}
