import type { ComponentData } from "@puckeditor/core";
import type { CustomPageSection } from "../../../../domains/seller/customPage.types";
import { isDomainPuckComponentType } from "./adapters/section.adapter";
import { olmartSectionsToPuckData, olmartSectionToPuckItem } from "./puck.migrations";
import {
  OLMART_PUCK_SCHEMA_VERSION,
  OLMART_STUDIO_VERSION,
  OlmartPuckData,
} from "./puck.types";
import { PUCK_MAX_NESTING_DEPTH } from "../../../../security/puckComponentAllowlist";

export const SLOT_PROP_KEYS = ["children", "columnOne", "columnTwo", "columnThree"] as const;

function getNodeOrder(node: ComponentData, sectionMap: Map<string, CustomPageSection>): number {
  const nodeId = typeof node.props?.id === "string" ? node.props.id : "";
  const matched = sectionMap.get(nodeId);
  return matched ? matched.order : Number.MAX_SAFE_INTEGER;
}

function reorderDomainNodesInPlace(
  nodes: ComponentData[],
  sectionMap: Map<string, CustomPageSection>
): void {
  const domainIndices: number[] = [];
  const domainNodes: ComponentData[] = [];
  nodes.forEach((node, idx) => {
    if (isDomainPuckComponentType(node.type)) {
      domainIndices.push(idx);
      domainNodes.push(node);
    }
  });
  if (domainNodes.length <= 1) return;
  domainNodes.sort((a, b) => getNodeOrder(a, sectionMap) - getNodeOrder(b, sectionMap));
  domainIndices.forEach((targetIdx, i) => {
    nodes[targetIdx] = domainNodes[i];
  });
}

function withPreservedPageSlug(data: OlmartPuckData, pageSlug?: string): OlmartPuckData {
  if (!pageSlug) return data;
  return {
    ...data,
    root: {
      props: {
        ...data.root.props,
        pageSlug,
      },
    },
  };
}

function collectExistingNodeIds(
  nodes: readonly ComponentData[],
  usedIds: Set<string>,
  depth = 0
): void {
  if (depth > PUCK_MAX_NESTING_DEPTH) return;
  for (const node of nodes) {
    const rawId = typeof node.props?.id === "string" ? node.props.id.trim() : "";
    if (rawId) usedIds.add(rawId);
    const propsRec = (node.props || {}) as Record<string, unknown>;
    for (const slotKey of SLOT_PROP_KEYS) {
      const slotVal = propsRec[slotKey];
      if (Array.isArray(slotVal)) {
        collectExistingNodeIds(slotVal as ComponentData[], usedIds, depth + 1);
      }
    }
  }
}

function generateUniqueFallbackId(baseType: string, usedIds: Set<string>): string {
  let idx = 1;
  while (usedIds.has(`${baseType}_${idx}`)) idx += 1;
  const candidate = `${baseType}_${idx}`;
  usedIds.add(candidate);
  return candidate;
}

function updateDomainNodesRecursively(
  nodes: readonly ComponentData[],
  sectionMap: Map<string, CustomPageSection>,
  matchedIds: Set<string>,
  usedIds: Set<string>,
  depth = 0
): ComponentData[] {
  if (depth > PUCK_MAX_NESTING_DEPTH) return [];
  const nextNodes: ComponentData[] = [];

  for (const node of nodes) {
    if (isDomainPuckComponentType(node.type)) {
      const nodeId = typeof node.props?.id === "string" ? node.props.id : "";
      const updated = sectionMap.get(nodeId);
      if (updated) {
        matchedIds.add(nodeId);
        usedIds.add(nodeId);
        nextNodes.push(olmartSectionToPuckItem(updated, updated.order));
      }
      continue;
    }

    const rawId = typeof node.props?.id === "string" ? node.props.id.trim() : "";
    const nodeId = rawId || generateUniqueFallbackId(node.type, usedIds);
    usedIds.add(nodeId);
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
          usedIds,
          depth + 1
        );
      }
    }
    nextNodes.push({ ...node, props: nextProps });
  }

  reorderDomainNodesInPlace(nextNodes, sectionMap);
  return nextNodes;
}

/**
 * Merges external Olmart section mutations (from legacy Inspector, SectionTreePanel,
 * Archetypes, or Undo/Redo) into an existing Puck tree while preserving structural
 * containers, columns, spacers, nested slots, pageSlug, and domain node ordering.
 */
export function mergeOlmartSectionsIntoPuckData(
  currentPuckData: OlmartPuckData | null | undefined,
  nextSections: readonly CustomPageSection[],
  shopName?: string
): OlmartPuckData {
  const existingPageSlug =
    typeof currentPuckData?.root?.props?.pageSlug === "string"
      ? currentPuckData.root.props.pageSlug
      : undefined;

  if (!currentPuckData || !Array.isArray(currentPuckData.content) || currentPuckData.content.length === 0) {
    return withPreservedPageSlug(olmartSectionsToPuckData(nextSections, shopName), existingPageSlug);
  }

  const hasStructuralBlocks = currentPuckData.content.some(
    (item) => !isDomainPuckComponentType(item.type)
  );
  if (!hasStructuralBlocks) {
    return withPreservedPageSlug(olmartSectionsToPuckData(nextSections, shopName), existingPageSlug);
  }

  const sectionMap = new Map<string, CustomPageSection>();
  nextSections.forEach((sec, idx) => sectionMap.set(sec.id, { ...sec, order: idx }));

  const matchedIds = new Set<string>();
  const usedIds = new Set<string>();
  collectExistingNodeIds(currentPuckData.content as ComponentData[], usedIds);
  nextSections.forEach((sec) => {
    if (sec.id) usedIds.add(sec.id);
  });
  const updatedContent = updateDomainNodesRecursively(
    currentPuckData.content as ComponentData[],
    sectionMap,
    matchedIds,
    usedIds
  );

  nextSections.forEach((sec, idx) => {
    if (!matchedIds.has(sec.id)) updatedContent.push(olmartSectionToPuckItem(sec, idx));
  });

  // Final pass ensures newly appended domain blocks respect nextSections order relative to existing top-level domain blocks
  reorderDomainNodesInPlace(updatedContent, sectionMap);

  return {
    ...currentPuckData,
    root: {
      props: {
        ...(currentPuckData.root?.props || {}),
        title: currentPuckData.root?.props?.title || shopName || "Boutique Olmart",
        schemaVersion: OLMART_PUCK_SCHEMA_VERSION,
        studioVersion: OLMART_STUDIO_VERSION,
        ...(existingPageSlug ? { pageSlug: existingPageSlug } : {}),
      },
    },
    content: updatedContent as OlmartPuckData["content"],
  };
}
