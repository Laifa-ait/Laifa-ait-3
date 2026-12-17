import type { ComponentData } from "@puckeditor/core";
import type { CustomPageSection } from "../../../../domains/seller/customPage.types";
import {
  isDomainPuckComponentType,
  OLMART_ALLOWED_PUCK_COMPONENTS,
} from "./adapters/section.adapter";
import {
  isValidOlmartPuckDataStructure,
  olmartSectionsToPuckData,
  olmartSectionToPuckItem,
} from "./puck.migrations";
import {
  OLMART_PUCK_SCHEMA_VERSION,
  OLMART_STUDIO_VERSION,
  OlmartPuckData,
  PuckMigrationResult,
} from "./puck.types";
import { sanitizePuckRichTextHtml } from "../../../../security/puckRichTextSanitizer";

const SLOT_PROP_KEYS = ["children", "columnOne", "columnTwo", "columnThree"] as const;
const UNSAFE_URL_RE = /^(?:javascript|vbscript|data:text\/html|data:application\/)/i;
const URL_PROP_KEYS = new Set([
  "backgroundImageUrl", "mediaUrl", "ctaUrl", "imageUrl", "videoUrl",
  "posterUrl", "ctaLink", "secondaryCtaLink", "link", "url",
]);
const RICH_TEXT_PROP_KEYS = new Set(["body", "richBody", "richContent", "storyHtml"]);

export function isSafeClientPuckUrl(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return true;
  if (UNSAFE_URL_RE.test(trimmed)) return false;
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) return true;
  if (trimmed.startsWith("#")) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

function sanitizePropsRecord(
  props: Record<string, unknown>,
  depth: number
): Record<string, unknown> {
  if (depth > 8) return {};
  const clean: Record<string, unknown> = {};
  for (const [key, val] of Object.entries(props)) {
    if (key === "__proto__" || key === "constructor" || key === "prototype") {
      continue;
    }
    if (typeof val === "string" && URL_PROP_KEYS.has(key)) {
      clean[key] = isSafeClientPuckUrl(val) ? val : "";
      continue;
    }
    if (typeof val === "string" && RICH_TEXT_PROP_KEYS.has(key)) {
      clean[key] = sanitizePuckRichTextHtml(val, 20_000);
      continue;
    }
    if ((SLOT_PROP_KEYS as readonly string[]).includes(key) && Array.isArray(val)) {
      clean[key] = sanitizeNodesArray(val, depth + 1);
      continue;
    }
    if (val && typeof val === "object" && !Array.isArray(val)) {
      clean[key] = sanitizePropsRecord(val as Record<string, unknown>, depth + 1);
      continue;
    }
    clean[key] = val;
  }
  return clean;
}

function sanitizeNodesArray(nodes: readonly unknown[], depth: number): ComponentData[] {
  if (depth > 6 || !Array.isArray(nodes)) return [];
  const cleanNodes: ComponentData[] = [];
  for (const raw of nodes) {
    if (!raw || typeof raw !== "object") continue;
    const node = raw as ComponentData<Record<string, unknown>, string>;
    if (typeof node.type !== "string" || !OLMART_ALLOWED_PUCK_COMPONENTS.has(node.type)) {
      continue;
    }
    const rawProps = node.props && typeof node.props === "object" ? node.props : {};
    const sanitizedProps = sanitizePropsRecord(rawProps, depth + 1);
    const id =
      typeof sanitizedProps.id === "string" && sanitizedProps.id.trim()
        ? sanitizedProps.id.trim()
        : `${node.type}_${cleanNodes.length + 1}`;
    cleanNodes.push({
      type: node.type,
      props: { ...sanitizedProps, id },
    });
  }
  return cleanNodes;
}

export function sanitizeOlmartPuckData(raw: unknown, fallbackTitle?: string): OlmartPuckData {
  if (!isValidOlmartPuckDataStructure(raw)) {
    return {
      root: {
        props: {
          title: fallbackTitle || "Boutique Olmart",
          schemaVersion: OLMART_PUCK_SCHEMA_VERSION,
        },
      },
      content: [],
    };
  }

  const rootPropsRaw =
    raw.root && typeof raw.root === "object" && raw.root.props && typeof raw.root.props === "object"
      ? (raw.root.props as Record<string, unknown>)
      : {};

  return {
    root: {
      props: {
        title:
          typeof rootPropsRaw.title === "string" && rootPropsRaw.title.trim()
            ? rootPropsRaw.title
            : fallbackTitle || "Boutique Olmart",
        schemaVersion: OLMART_PUCK_SCHEMA_VERSION,
        studioVersion:
          typeof rootPropsRaw.studioVersion === "string" && rootPropsRaw.studioVersion.trim()
            ? rootPropsRaw.studioVersion
            : OLMART_STUDIO_VERSION,
        ...(typeof rootPropsRaw.pageSlug === "string" ? { pageSlug: rootPropsRaw.pageSlug } : {}),
      },
    },
    content: sanitizeNodesArray(raw.content, 0) as OlmartPuckData["content"],
  };
}

/**
 * Resolves effective Puck data: uses persisted Puck data when valid & non-empty,
 * otherwise cleanly migrates legacy Olmart sections[] with zero breaking changes.
 */
export function resolveEffectivePuckData(
  sections: readonly CustomPageSection[],
  persistedPuckData?: Record<string, unknown> | null,
  shopName?: string
): PuckMigrationResult {
  if (isValidOlmartPuckDataStructure(persistedPuckData) && persistedPuckData.content.length > 0) {
    const sanitized = sanitizeOlmartPuckData(persistedPuckData, shopName);
    if (sanitized.content.length > 0) {
      return {
        puckData: sanitized,
        migratedFromLegacy: false,
        sourceSectionsCount: sections.length,
      };
    }
  }

  return {
    puckData: olmartSectionsToPuckData(sections, shopName),
    migratedFromLegacy: true,
    sourceSectionsCount: sections.length,
  };
}

function updateDomainNodesRecursively(
  nodes: readonly ComponentData[],
  sectionMap: Map<string, CustomPageSection>,
  matchedIds: Set<string>,
  depth = 0
): ComponentData[] {
  if (depth > 6) return [];
  const nextNodes: ComponentData[] = [];

  for (const node of nodes) {
    if (isDomainPuckComponentType(node.type)) {
      const nodeId = typeof node.props?.id === "string" ? node.props.id : "";
      const updated = sectionMap.get(nodeId);
      if (updated) {
        matchedIds.add(nodeId);
        nextNodes.push(olmartSectionToPuckItem(updated, updated.order));
      }
      continue;
    }

    const nodeId =
      typeof node.props?.id === "string" && node.props.id.trim()
        ? node.props.id
        : `${node.type}_${nextNodes.length + 1}`;
    const nextProps: Record<string, unknown> & { id: string } = {
      ...(node.props || {}),
      id: nodeId,
    };
    for (const slotKey of SLOT_PROP_KEYS) {
      const slotVal = nextProps[slotKey];
      if (Array.isArray(slotVal)) {
        nextProps[slotKey] = updateDomainNodesRecursively(
          slotVal as ComponentData[],
          sectionMap,
          matchedIds,
          depth + 1
        );
      }
    }
    nextNodes.push({ ...node, props: nextProps });
  }

  return nextNodes;
}

/**
 * Merges external Olmart section mutations (from legacy Inspector, SectionTreePanel,
 * Archetypes, or Undo/Redo) into an existing Puck tree while preserving structural
 * containers, columns, spacers, and nested slots.
 */
export function mergeOlmartSectionsIntoPuckData(
  currentPuckData: OlmartPuckData | null | undefined,
  nextSections: readonly CustomPageSection[],
  shopName?: string
): OlmartPuckData {
  if (!currentPuckData || !Array.isArray(currentPuckData.content) || currentPuckData.content.length === 0) {
    return olmartSectionsToPuckData(nextSections, shopName);
  }

  const hasStructuralBlocks = currentPuckData.content.some((item) => !isDomainPuckComponentType(item.type));
  if (!hasStructuralBlocks) return olmartSectionsToPuckData(nextSections, shopName);

  const sectionMap = new Map<string, CustomPageSection>();
  nextSections.forEach((sec, idx) => sectionMap.set(sec.id, { ...sec, order: idx }));

  const matchedIds = new Set<string>();
  const updatedContent = updateDomainNodesRecursively(currentPuckData.content as ComponentData[], sectionMap, matchedIds);

  nextSections.forEach((sec, idx) => {
    if (!matchedIds.has(sec.id)) updatedContent.push(olmartSectionToPuckItem(sec, idx));
  });

  return {
    ...currentPuckData,
    root: {
      props: {
        title: currentPuckData.root?.props?.title || shopName || "Boutique Olmart",
        schemaVersion: OLMART_PUCK_SCHEMA_VERSION,
        studioVersion: OLMART_STUDIO_VERSION,
      },
    },
    content: updatedContent as OlmartPuckData["content"],
  };
}
