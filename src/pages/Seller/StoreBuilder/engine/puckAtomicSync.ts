import type { OlmartPuckData } from "./puck.types";
import type { PuckAction } from "@puckeditor/core";
import { areStudioValuesEqual } from "../hooks/studioBackupStorage";

export type AtomicSyncAction = Extract<
  PuckAction,
  { type: "replace" | "replaceRoot" | "setData" }
>;

/**
 * Selects the cheapest Puck dispatch action when syncing external Studio state
 * into Puck, avoiding full-tree `setData` re-renders for single-block or root edits.
 */
export function buildAtomicPuckSyncAction(
  prevData: OlmartPuckData,
  nextData: OlmartPuckData
): AtomicSyncAction | null {
  const rootChanged = !areStudioValuesEqual(prevData.root, nextData.root);
  const prevContent = Array.isArray(prevData.content) ? prevData.content : [];
  const nextContent = Array.isArray(nextData.content) ? nextData.content : [];

  if (prevContent.length !== nextContent.length) {
    return { type: "setData", data: nextData };
  }

  let changedIndex = -1;
  let changedCount = 0;

  for (let i = 0; i < nextContent.length; i += 1) {
    const prevItem = prevContent[i];
    const nextItem = nextContent[i];
    if (!areStudioValuesEqual(prevItem, nextItem)) {
      changedIndex = i;
      changedCount += 1;
      if (changedCount > 1) {
        return { type: "setData", data: nextData };
      }
    }
  }

  if (changedCount === 0) {
    return rootChanged ? { type: "replaceRoot", root: nextData.root } : null;
  }

  if (!rootChanged && changedIndex >= 0) {
    const prevItem = prevContent[changedIndex];
    const nextItem = nextContent[changedIndex];
    if (prevItem?.type === nextItem?.type && prevItem?.props?.id === nextItem?.props?.id) {
      return {
        type: "replace",
        destinationZone: "root:default-zone",
        destinationIndex: changedIndex,
        data: nextItem,
      };
    }
  }

  return { type: "setData", data: nextData };
}
