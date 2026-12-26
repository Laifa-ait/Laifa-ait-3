import type { ComponentData } from "@puckeditor/core";
import type {
  CustomPageSection,
  CustomPageSectionStyles,
} from "../../../../domains/seller/customPage.types";
import {
  isDomainPuckComponentType,
  PUCK_TYPE_TO_OLMART_SECTION,
  resolvePuckTypeFromSectionType,
} from "./adapters/section.adapter";
import {
  DomainSectionPuckProps,
  OLMART_PUCK_SCHEMA_VERSION,
  OlmartPuckData,
} from "./puck.types";
import { PUCK_MAX_NESTING_DEPTH } from "../../../../security/puckComponentAllowlist";

const SLOT_PROP_KEYS = ["children", "columnOne", "columnTwo", "columnThree"] as const;

export function olmartSectionToPuckItem(
  section: CustomPageSection,
  index: number
): ComponentData<DomainSectionPuckProps & { id: string }, string> {
  const puckType = resolvePuckTypeFromSectionType(section.type);
  const rawSettings = (section.settings || {}) as Record<string, unknown>;
  const isLocked = Boolean(rawSettings.isLocked);

  return {
    type: puckType,
    props: {
      id: section.id,
      sectionType: section.type,
      title: section.title,
      subtitle: section.subtitle,
      isVisible: section.isVisible !== false,
      isLocked,
      order: typeof section.order === "number" ? section.order : index,
      settings: rawSettings,
      ...(section.styles ? { styles: section.styles } : {}),
      schemaVersion: section.schemaVersion ?? OLMART_PUCK_SCHEMA_VERSION,
    },
  };
}

export function olmartSectionsToPuckData(
  sections: readonly CustomPageSection[],
  shopName?: string,
  pageSlug?: string
): OlmartPuckData {
  const safeSections = Array.isArray(sections) ? sections : [];
  const content = safeSections.map((section, index) =>
    olmartSectionToPuckItem(section, index)
  ) as unknown as OlmartPuckData["content"];

  return {
    root: {
      props: {
        title: shopName || "Boutique Olmart",
        schemaVersion: OLMART_PUCK_SCHEMA_VERSION,
        ...(pageSlug ? { pageSlug } : {}),
      },
    },
    content,
  };
}

function collectDomainSectionsFromNodes(
  nodes: readonly ComponentData[],
  out: CustomPageSection[],
  depth = 0
): void {
  if (depth > PUCK_MAX_NESTING_DEPTH || !Array.isArray(nodes)) return;

  for (const node of nodes) {
    if (!node || typeof node !== "object" || typeof node.type !== "string") continue;
    const nodeType: string = node.type;
    const props = (node.props || {}) as Record<string, unknown>;

    if (isDomainPuckComponentType(nodeType)) {
      const mappedType = PUCK_TYPE_TO_OLMART_SECTION[nodeType];
      const id =
        typeof props.id === "string" && props.id.trim()
          ? props.id.trim()
          : `${mappedType}_${out.length + 1}`;
      const rawSettings =
        props.settings && typeof props.settings === "object"
          ? ({ ...(props.settings as Record<string, unknown>) })
          : {};
      if (typeof props.isLocked === "boolean") {
        rawSettings.isLocked = props.isLocked;
      }

      const section: CustomPageSection = {
        id,
        type: mappedType,
        title: typeof props.title === "string" ? props.title : undefined,
        subtitle: typeof props.subtitle === "string" ? props.subtitle : undefined,
        settings: rawSettings as unknown as CustomPageSection["settings"],
        ...(props.styles && typeof props.styles === "object"
          ? { styles: props.styles as CustomPageSectionStyles }
          : {}),
        isVisible: props.isVisible !== false,
        order: out.length,
        schemaVersion:
          typeof props.schemaVersion === "number"
            ? props.schemaVersion
            : OLMART_PUCK_SCHEMA_VERSION,
      };
      out.push(section);
      continue;
    }

    // Traverse nested slots inside structural containers (SectionContainer, ColumnsGrid)
    for (const slotKey of SLOT_PROP_KEYS) {
      const slotValue = props[slotKey];
      if (Array.isArray(slotValue)) {
        collectDomainSectionsFromNodes(slotValue as ComponentData[], out, depth + 1);
      }
    }
  }
}

export function puckDataToOlmartSections(
  puckData: OlmartPuckData | { content?: ComponentData[] } | null | undefined
): CustomPageSection[] {
  if (!puckData || !Array.isArray(puckData.content)) return [];
  const extracted: CustomPageSection[] = [];
  collectDomainSectionsFromNodes(puckData.content as ComponentData[], extracted, 0);
  return extracted.map((sec, idx) => ({ ...sec, order: idx }));
}

export function isValidOlmartPuckDataStructure(
  candidate: unknown
): candidate is { root: { props?: Record<string, unknown> }; content: ComponentData[] } {
  if (!candidate || typeof candidate !== "object") return false;
  const record = candidate as Record<string, unknown>;
  if (!Array.isArray(record.content)) return false;
  if (!record.root || typeof record.root !== "object") return false;
  return true;
}
