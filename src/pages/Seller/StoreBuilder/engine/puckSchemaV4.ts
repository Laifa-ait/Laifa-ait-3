import type { OlmartCanonicalPuckDoc } from "../../../../domains/seller/studioPageV4.types";
import { OLMART_PUCK_SCHEMA_VERSION_V4 } from "../../../../domains/seller/studioPageV4.types";
import { SLOT_PROP_KEYS } from "./puckSlotConstants";

export { OLMART_PUCK_SCHEMA_VERSION_V4 };

interface RawPuckNode {
  type: string;
  props: Record<string, unknown>;
}

function isRawNode(v: unknown): v is RawPuckNode {
  return Boolean(
    v &&
      typeof v === "object" &&
      !Array.isArray(v) &&
      typeof (v as Record<string, unknown>).type === "string" &&
      (v as Record<string, unknown>).props &&
      typeof (v as Record<string, unknown>).props === "object" &&
      !Array.isArray((v as Record<string, unknown>).props)
  );
}

function cloneNodes(nodes: unknown): RawPuckNode[] {
  if (!Array.isArray(nodes)) return [];
  return nodes.filter(isRawNode).map((n) => ({
    type: n.type,
    props: { ...n.props },
  }));
}

/**
 * Pure, deterministic, idempotent migration from Puck V3 (optional `zones` map)
 * to canonical Olmart V4 (`schemaVersion: 4`, strict Slots only, zero `zones`).
 * Any orphaned legacy zone nodes are wrapped in a SectionContainer so zero content is lost.
 */
export function migratePuckV3ToV4(raw: unknown): OlmartCanonicalPuckDoc {
  const input = (raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {}) as Record<string, unknown>;
  const rawRoot = (input.root && typeof input.root === "object" && !Array.isArray(input.root)
    ? input.root
    : {}) as Record<string, unknown>;
  const rawRootProps = (rawRoot.props && typeof rawRoot.props === "object" && !Array.isArray(rawRoot.props)
    ? rawRoot.props
    : {}) as Record<string, unknown>;

  const rawZones =
    input.zones && typeof input.zones === "object" && !Array.isArray(input.zones)
      ? (input.zones as Record<string, unknown>)
      : {};
  const consumedZoneKeys = new Set<string>();
  const seenIds = new Set<string>();

  const attachSlots = (nodes: RawPuckNode[], depth: number): RawPuckNode[] => {
    if (depth > 8) return nodes;
    return nodes.map((node, idx) => {
      const id = typeof node.props.id === "string" && node.props.id.trim()
        ? node.props.id.trim()
        : `${node.type}_v4_${depth}_${idx}`;
      seenIds.add(id);
      const nextProps: Record<string, unknown> = { ...node.props, id };

      for (const slotKey of SLOT_PROP_KEYS) {
        const zoneKey = `${id}:${slotKey}`;
        const existingSlot = cloneNodes(nextProps[slotKey]);
        if (existingSlot.length > 0) {
          nextProps[slotKey] = attachSlots(existingSlot, depth + 1);
          if (zoneKey in rawZones) consumedZoneKeys.add(zoneKey);
        } else if (zoneKey in rawZones) {
          consumedZoneKeys.add(zoneKey);
          const migrated = cloneNodes(rawZones[zoneKey]);
          if (migrated.length > 0) {
            nextProps[slotKey] = attachSlots(migrated, depth + 1);
          }
        }
      }

      return { type: node.type, props: nextProps };
    });
  };

  let content = attachSlots(cloneNodes(input.content), 0);

  if ("root:default-zone" in rawZones) {
    consumedZoneKeys.add("root:default-zone");
    const rootZoneNodes = cloneNodes(rawZones["root:default-zone"]).filter((n) => {
      const nid = typeof n.props.id === "string" ? n.props.id.trim() : "";
      return !nid || !seenIds.has(nid);
    });
    if (rootZoneNodes.length > 0) {
      content = [...content, ...attachSlots(rootZoneNodes, 0)];
    }
  }

  // Safely rescue any orphaned zone entries instead of dropping merchant content
  const orphanNodes: RawPuckNode[] = [];
  for (const [zKey, zVal] of Object.entries(rawZones)) {
    if (consumedZoneKeys.has(zKey)) continue;
    const rescued = cloneNodes(zVal);
    if (rescued.length > 0) orphanNodes.push(...attachSlots(rescued, 1));
  }
  if (orphanNodes.length > 0) {
    content = [
      ...content,
      {
        type: "SectionContainer",
        props: {
          id: "migrated_orphan_zone_container",
          children: orphanNodes,
        },
      },
    ];
  }

  return {
    root: {
      props: {
        ...(typeof rawRootProps.title === "string" ? { title: rawRootProps.title } : {}),
        schemaVersion: OLMART_PUCK_SCHEMA_VERSION_V4,
        ...(typeof rawRootProps.pageSlug === "string" && rawRootProps.pageSlug.trim()
          ? { pageSlug: rawRootProps.pageSlug.trim() }
          : {}),
        ...(typeof rawRootProps.studioVersion === "string" && rawRootProps.studioVersion.trim()
          ? { studioVersion: rawRootProps.studioVersion.trim() }
          : {}),
      },
    },
    content,
  };
}
