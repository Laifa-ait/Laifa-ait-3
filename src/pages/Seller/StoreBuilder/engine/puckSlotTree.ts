import { SLOT_PROP_KEYS } from "./puckSlotConstants";

export interface MinimalSlotNode {
  type?: string;
  props?: Record<string, unknown>;
}

export interface MinimalSlotTreeData {
  content?: MinimalSlotNode[];
  zones?: Record<string, MinimalSlotNode[]>;
}

export interface SlotNodeLocation {
  zone: string;
  list: MinimalSlotNode[];
  index: number;
  parentId: string | null;
}

function getNodeId(node: MinimalSlotNode | undefined): string {
  return typeof node?.props?.id === "string" ? node.props.id : "";
}

function findSlotInNodes(
  nodes: unknown,
  parentId: string,
  slotKey: string,
  depth = 0
): MinimalSlotNode[] | null {
  if (!Array.isArray(nodes) || depth > 12) return null;
  for (const raw of nodes) {
    if (!raw || typeof raw !== "object") continue;
    const node = raw as MinimalSlotNode;
    if (getNodeId(node) === parentId && node.props && Array.isArray(node.props[slotKey])) {
      return node.props[slotKey] as MinimalSlotNode[];
    }
    if (node.props) {
      for (const key of SLOT_PROP_KEYS) {
        const val = node.props[key];
        if (Array.isArray(val)) {
          const hit = findSlotInNodes(val, parentId, slotKey, depth + 1);
          if (hit) return hit;
        }
      }
    }
  }
  return null;
}

/**
 * Resolves the node array for either root, a legacy V3 zone key, or any nested
 * V4 Slot key (`<parentId>:<slotKey>`) at arbitrary depth.
 */
export function resolveSlotNodeList(
  data: MinimalSlotTreeData,
  zone: string
): MinimalSlotNode[] {
  if (zone === "root:default-zone") return data.content || [];
  if (data.zones && Array.isArray(data.zones[zone])) return data.zones[zone];
  const sep = zone.indexOf(":");
  if (sep > 0) {
    const parentId = zone.slice(0, sep);
    const slotKey = zone.slice(sep + 1);
    const nested = findSlotInNodes(data.content, parentId, slotKey);
    if (nested) return nested;
  }
  return [];
}

function searchNodeRecursively(
  nodes: MinimalSlotNode[],
  itemId: string,
  zone: string,
  parentId: string | null,
  depth: number
): SlotNodeLocation | null {
  if (depth > 12) return null;
  const directIdx = nodes.findIndex((n) => getNodeId(n) === itemId);
  if (directIdx >= 0) {
    return { zone, list: nodes, index: directIdx, parentId };
  }
  for (const node of nodes) {
    const nodeId = getNodeId(node);
    if (!nodeId || !node.props) continue;
    for (const slotKey of SLOT_PROP_KEYS) {
      const slotVal = node.props[slotKey];
      if (!Array.isArray(slotVal)) continue;
      const found = searchNodeRecursively(
        slotVal as MinimalSlotNode[],
        itemId,
        `${nodeId}:${slotKey}`,
        nodeId,
        depth + 1
      );
      if (found) return found;
    }
  }
  return null;
}

/**
 * Locates a Puck node across root, V4 nested Slots, and legacy V3 zones so
 * floating action bars and inspector toolbars behave identically at every depth.
 */
export function findNodeSlotLocation(
  data: MinimalSlotTreeData,
  itemId: string,
  selector?: { zone?: string; index?: number } | null
): SlotNodeLocation | null {
  if (!itemId) return null;
  if (selector?.zone) {
    const list = resolveSlotNodeList(data, selector.zone);
    if (list.length > 0) {
      const idx =
        typeof selector.index === "number" && getNodeId(list[selector.index]) === itemId
          ? selector.index
          : list.findIndex((n) => getNodeId(n) === itemId);
      if (idx >= 0) {
        const parentId = selector.zone === "root:default-zone" ? null : selector.zone.split(":")[0] || null;
        return { zone: selector.zone, list, index: idx, parentId };
      }
    }
  }
  const fromRoot = searchNodeRecursively(data.content || [], itemId, "root:default-zone", null, 0);
  if (fromRoot) return fromRoot;
  if (data.zones) {
    for (const [zKey, zNodes] of Object.entries(data.zones)) {
      if (!Array.isArray(zNodes)) continue;
      const found = searchNodeRecursively(zNodes, itemId, zKey, zKey.split(":")[0] || null, 1);
      if (found) return found;
    }
  }
  return null;
}
