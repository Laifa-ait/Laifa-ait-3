import { OLMART_ATOMIC_COMPONENT_TYPES } from "./catalog/atomicComponentTypes";

const ATOMIC_TYPE_SET = new Set<string>(OLMART_ATOMIC_COMPONENT_TYPES);
const SINGLE_CHILD_SLOT_CONTAINERS = new Set<string>([
  "Frame",
  "Grid",
  "SectionContainer",
  "ArtboardOverlay",
  "OverlayItem",
  "AtomCard",
]);

interface MinimalPuckNode {
  type?: string;
  props?: Record<string, unknown>;
}

export interface MinimalPuckData {
  content?: MinimalPuckNode[];
  zones?: Record<string, MinimalPuckNode[]>;
}

export interface SmartInsertTarget {
  zone: string;
  index: number;
  blockedReason?: undefined;
}

export interface SmartInsertBlocked {
  blockedReason: string;
}

export type SmartInsertResolution = SmartInsertTarget | SmartInsertBlocked;

function extractNodeId(node: MinimalPuckNode | null | undefined): string {
  return typeof node?.props?.id === "string" ? node.props.id : "";
}

function nodeContainsType(node: unknown, targetType: string): boolean {
  if (!node || typeof node !== "object") return false;
  if (Array.isArray(node)) return node.some((item) => nodeContainsType(item, targetType));
  const record = node as Record<string, unknown>;
  if (record.type === targetType) return true;
  const props = record.props;
  if (props && typeof props === "object") {
    for (const value of Object.values(props as Record<string, unknown>)) {
      if (Array.isArray(value) && nodeContainsType(value, targetType)) return true;
    }
  }
  return false;
}

/** Checks root content, legacy zones, and nested slot arrays for a component type. */
export function hasComponentTypeInData(data: MinimalPuckData | undefined, targetType: string): boolean {
  if (!data) return false;
  if (nodeContainsType(data.content, targetType)) return true;
  if (data.zones) {
    return Object.values(data.zones).some((list) => nodeContainsType(list, targetType));
  }
  return false;
}

function findNodeTypeById(data: MinimalPuckData | undefined, id: string): string | null {
  if (!data || !id) return null;
  const search = (value: unknown): string | null => {
    if (!value || typeof value !== "object") return null;
    if (Array.isArray(value)) {
      for (const entry of value) {
        const hit = search(entry);
        if (hit) return hit;
      }
      return null;
    }
    const record = value as MinimalPuckNode;
    if (extractNodeId(record) === id && typeof record.type === "string") return record.type;
    if (record.props) {
      for (const propVal of Object.values(record.props)) {
        if (Array.isArray(propVal)) {
          const hit = search(propVal);
          if (hit) return hit;
        }
      }
    }
    return null;
  };
  const fromContent = search(data.content);
  if (fromContent) return fromContent;
  if (data.zones) {
    for (const list of Object.values(data.zones)) {
      const hit = search(list);
      if (hit) return hit;
    }
  }
  return null;
}

function getZoneLength(data: MinimalPuckData | undefined, zone: string): number {
  if (!data) return 0;
  if (zone === "root:default-zone") return Array.isArray(data.content) ? data.content.length : 0;
  if (data.zones && Array.isArray(data.zones[zone])) return data.zones[zone].length;
  const sep = zone.indexOf(":");
  if (sep <= 0) return 0;
  const parentId = zone.slice(0, sep);
  const slotKey = zone.slice(sep + 1);
  const findSlotLen = (value: unknown): number | null => {
    if (!value || typeof value !== "object") return null;
    if (Array.isArray(value)) {
      for (const entry of value) {
        const found = findSlotLen(entry);
        if (found !== null) return found;
      }
      return null;
    }
    const record = value as MinimalPuckNode;
    if (extractNodeId(record) === parentId && record.props && Array.isArray(record.props[slotKey])) {
      return (record.props[slotKey] as unknown[]).length;
    }
    if (record.props) {
      for (const propVal of Object.values(record.props)) {
        if (Array.isArray(propVal)) {
          const found = findSlotLen(propVal);
          if (found !== null) return found;
        }
      }
    }
    return null;
  };
  return findSlotLen(data.content) ?? 0;
}

export function resolvePresetInsertIndex(
  contentLength: number,
  itemSelector: { zone?: string; index?: number } | null | undefined
): number {
  if (itemSelector?.zone === "root:default-zone" && typeof itemSelector.index === "number") {
    return Math.min(contentLength, Math.max(0, itemSelector.index + 1));
  }
  return contentLength;
}

export function resolveSmartQuickInsertTarget(params: {
  componentType: string;
  data: MinimalPuckData | undefined;
  selectedItem: MinimalPuckNode | null | undefined;
  itemSelector: { zone?: string; index?: number } | null | undefined;
}): SmartInsertResolution {
  const { componentType, data, selectedItem, itemSelector } = params;
  const rootLength = Array.isArray(data?.content) ? data.content.length : 0;

  if (componentType === "ContactFooterBlock" && hasComponentTypeInData(data, "ContactFooterBlock")) {
    return {
      blockedReason: "Le pied de page Contact est déjà présent sur votre vitrine.",
    };
  }

  const selectedId = extractNodeId(selectedItem);
  const selectedType = selectedItem?.type || "";

  if (componentType === "OverlayItem") {
    if (selectedType === "ArtboardOverlay" && selectedId) {
      const zone = `${selectedId}:children`;
      return { zone, index: getZoneLength(data, zone) };
    }
    const zone = itemSelector?.zone || "";
    const parentId = zone.includes(":") ? zone.slice(0, zone.indexOf(":")) : "";
    const parentType = parentId ? findNodeTypeById(data, parentId) : null;
    if (parentType === "ArtboardOverlay" && typeof itemSelector?.index === "number") {
      return { zone, index: Math.min(getZoneLength(data, zone), itemSelector.index + 1) };
    }
    return {
      blockedReason: "Ajoutez ou sélectionnez d'abord une Zone libre pour y placer un élément flottant.",
    };
  }

  if (ATOMIC_TYPE_SET.has(componentType) && selectedId) {
    if (SINGLE_CHILD_SLOT_CONTAINERS.has(selectedType)) {
      const zone = `${selectedId}:children`;
      return { zone, index: getZoneLength(data, zone) };
    }
    if (selectedType === "ColumnsGrid") {
      const zone = `${selectedId}:columnOne`;
      return { zone, index: getZoneLength(data, zone) };
    }
  }

  if (itemSelector?.zone && typeof itemSelector.index === "number") {
    const zoneLen = getZoneLength(data, itemSelector.zone);
    return {
      zone: itemSelector.zone,
      index: Math.min(zoneLen, Math.max(0, itemSelector.index + 1)),
    };
  }

  return { zone: "root:default-zone", index: rootLength };
}
