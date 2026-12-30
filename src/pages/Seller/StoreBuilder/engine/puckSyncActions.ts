import type { ComponentData } from "@puckeditor/core";
import { areStudioValuesEqual } from "../hooks/studioBackupStorage";
import { SLOT_PROP_KEYS } from "./puck.merge";
import type { OlmartPuckData } from "./puck.types";

export const ROOT_PUCK_ZONE = "root:default-zone";

export interface PuckNodeSelector {
  zone?: string;
  index: number;
}

export type PuckSyncAction =
  | {
      type: "replaceRoot";
      root: OlmartPuckData["root"];
    }
  | {
      type: "replace";
      data: ComponentData;
      destinationZone: string;
      destinationIndex: number;
    }
  | {
      type: "insert";
      componentType: string;
      destinationZone: string;
      destinationIndex: number;
      id: string;
    }
  | {
      type: "remove";
      zone: string;
      index: number;
    }
  | {
      type: "setData";
      data: OlmartPuckData;
    };

export type PuckSelectorLookup = (id: string) => PuckNodeSelector | null | undefined;

function getNodeId(node: ComponentData | undefined): string {
  return typeof node?.props?.id === "string" ? node.props.id : "";
}

function stripSlotsForPropCheck(node: ComponentData): Record<string, unknown> {
  const props = (node.props || {}) as Record<string, unknown>;
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(props)) {
    if ((SLOT_PROP_KEYS as readonly string[]).includes(key)) continue;
    out[key] = value;
  }
  return out;
}

function collectNestedReplaceActions(
  currentNode: ComponentData,
  nextNode: ComponentData,
  zone: string,
  index: number,
  getSelectorForId: PuckSelectorLookup,
  out: PuckSyncAction[]
): boolean {
  if (currentNode.type !== nextNode.type) return false;
  const currId = getNodeId(currentNode);
  const nextId = getNodeId(nextNode);
  if (!currId || currId !== nextId) return false;

  const currOwnProps = stripSlotsForPropCheck(currentNode);
  const nextOwnProps = stripSlotsForPropCheck(nextNode);
  const currProps = (currentNode.props || {}) as Record<string, unknown>;
  const nextProps = (nextNode.props || {}) as Record<string, unknown>;

  if (!areStudioValuesEqual(currOwnProps, nextOwnProps)) {
    out.push({
      type: "replace",
      data: nextNode,
      destinationZone: zone,
      destinationIndex: index,
    });
    return true;
  }

  for (const slotKey of SLOT_PROP_KEYS) {
    const currSlot = Array.isArray(currProps[slotKey]) ? (currProps[slotKey] as ComponentData[]) : null;
    const nextSlot = Array.isArray(nextProps[slotKey]) ? (nextProps[slotKey] as ComponentData[]) : null;
    if (!currSlot && !nextSlot) continue;
    if (!currSlot || !nextSlot || currSlot.length !== nextSlot.length) {
      out.push({
        type: "replace",
        data: nextNode,
        destinationZone: zone,
        destinationIndex: index,
      });
      return true;
    }

    const slotActionsStart = out.length;
    for (let i = 0; i < currSlot.length; i += 1) {
      if (areStudioValuesEqual(currSlot[i], nextSlot[i])) continue;
      const childId = getNodeId(currSlot[i]);
      const childSelector = childId ? getSelectorForId(childId) : null;
      const childZone = childSelector?.zone || `${currId}:${slotKey}`;
      const childIndex = typeof childSelector?.index === "number" ? childSelector.index : i;
      const ok = collectNestedReplaceActions(
        currSlot[i],
        nextSlot[i],
        childZone,
        childIndex,
        getSelectorForId,
        out
      );
      if (!ok) {
        out.length = slotActionsStart;
        out.push({
          type: "replace",
          data: nextNode,
          destinationZone: zone,
          destinationIndex: index,
        });
        return true;
      }
    }
  }

  return true;
}

function findSingleInsertionIndex(
  curr: readonly ComponentData[],
  next: readonly ComponentData[]
): number {
  if (next.length !== curr.length + 1) return -1;
  let i = 0;
  let j = 0;
  let insertedAt = -1;
  while (i < curr.length && j < next.length) {
    const sameIdentity = curr[i].type === next[j].type && getNodeId(curr[i]) === getNodeId(next[j]);
    if (sameIdentity) {
      i += 1;
      j += 1;
      continue;
    }
    if (insertedAt !== -1) return -1;
    insertedAt = j;
    j += 1;
  }
  return insertedAt === -1 ? next.length - 1 : insertedAt;
}

function findSingleRemovalIndex(
  curr: readonly ComponentData[],
  next: readonly ComponentData[]
): number {
  if (next.length !== curr.length - 1) return -1;
  let i = 0;
  let j = 0;
  let removedAt = -1;
  while (i < curr.length && j < next.length) {
    const sameIdentity = curr[i].type === next[j].type && getNodeId(curr[i]) === getNodeId(next[j]);
    if (sameIdentity) {
      i += 1;
      j += 1;
      continue;
    }
    if (removedAt !== -1) return -1;
    removedAt = i;
    i += 1;
  }
  return removedAt === -1 ? curr.length - 1 : removedAt;
}

/**
 * Computes minimal atomic Puck actions (`replaceRoot`, `replace`, `insert`, `remove`)
 * to synchronize external Olmart updates without triggering expensive `setData` walks.
 * Falls back to `setData` only for bulk structural replacements or reorders.
 */
export function planPuckSyncActions(
  currentData: OlmartPuckData | null | undefined,
  externalData: OlmartPuckData,
  getSelectorForId: PuckSelectorLookup
): PuckSyncAction[] {
  if (!currentData || !Array.isArray(currentData.content) || !Array.isArray(externalData.content)) {
    return [{ type: "setData", data: externalData }];
  }

  const actions: PuckSyncAction[] = [];
  if (!areStudioValuesEqual(currentData.root?.props ?? {}, externalData.root?.props ?? {})) {
    actions.push({ type: "replaceRoot", root: externalData.root });
  }

  const currContent = currentData.content as ComponentData[];
  const nextContent = externalData.content as ComponentData[];

  if (currContent.length === nextContent.length) {
    const canReplaceAll = currContent.every((item, i) => {
      const currId = getNodeId(item);
      const nextId = getNodeId(nextContent[i]);
      return Boolean(currId && currId === nextId && item.type === nextContent[i].type);
    });
    if (!canReplaceAll) return [{ type: "setData", data: externalData }];

    for (let i = 0; i < currContent.length; i += 1) {
      if (areStudioValuesEqual(currContent[i], nextContent[i])) continue;
      collectNestedReplaceActions(
        currContent[i],
        nextContent[i],
        ROOT_PUCK_ZONE,
        i,
        getSelectorForId,
        actions
      );
    }
    return actions;
  }

  const insertIdx = findSingleInsertionIndex(currContent, nextContent);
  if (insertIdx !== -1) {
    const inserted = nextContent[insertIdx];
    const insertedId = getNodeId(inserted);
    if (!insertedId) return [{ type: "setData", data: externalData }];
    actions.push({
      type: "insert",
      componentType: inserted.type,
      destinationZone: ROOT_PUCK_ZONE,
      destinationIndex: insertIdx,
      id: insertedId,
    });
    actions.push({
      type: "replace",
      data: inserted,
      destinationZone: ROOT_PUCK_ZONE,
      destinationIndex: insertIdx,
    });
    return actions;
  }

  const removeIdx = findSingleRemovalIndex(currContent, nextContent);
  if (removeIdx !== -1) {
    actions.push({ type: "remove", zone: ROOT_PUCK_ZONE, index: removeIdx });
    return actions;
  }

  return [{ type: "setData", data: externalData }];
}
