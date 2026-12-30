import type { ComponentData } from "@puckeditor/core";
import type { CustomPageSection } from "../../../../domains/seller/customPage.types";
import { OLMART_ALLOWED_PUCK_COMPONENTS } from "./adapters/section.adapter";
import {
  isValidOlmartPuckDataStructure,
  olmartSectionsToPuckData,
} from "./puck.migrations";
import {
  OLMART_PUCK_SCHEMA_VERSION,
  OLMART_STUDIO_VERSION,
  OlmartPuckData,
  PuckMigrationResult,
} from "./puck.types";
import { sanitizePuckRichTextHtml } from "../../../../security/puckRichTextSanitizer";
import { PUCK_MAX_NESTING_DEPTH } from "../../../../security/puckComponentAllowlist";
import { SLOT_PROP_KEYS } from "./puck.merge";

export { mergeOlmartSectionsIntoPuckData } from "./puck.merge";

const UNSAFE_URL_RE = /^(?:javascript|vbscript|data:text\/html|data:application\/)/i;
const URL_PROP_KEYS = new Set([
  "backgroundImageUrl", "mediaUrl", "ctaUrl", "imageUrl", "videoUrl",
  "posterUrl", "ctaLink", "secondaryCtaLink", "link", "url",
]);
const RICH_TEXT_PROP_KEYS = new Set(["body", "richBody", "richContent", "storyHtml"]);

export function isSafeClientPuckUrl(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return true;
  if (/^\{\{\s*(?:product\.image|store\.(?:logoUrl|bannerUrl))\s*\}\}$/.test(trimmed)) return true;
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
  if (depth > PUCK_MAX_NESTING_DEPTH + 4) return {};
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
    if (Array.isArray(val)) {
      clean[key] = val.map((entry) => {
        if (entry && typeof entry === "object" && !Array.isArray(entry)) {
          return sanitizePropsRecord(entry as Record<string, unknown>, depth + 1);
        }
        if (typeof entry === "string" && URL_PROP_KEYS.has(key)) {
          return isSafeClientPuckUrl(entry) ? entry : "";
        }
        return entry;
      });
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
  if (depth > PUCK_MAX_NESTING_DEPTH || !Array.isArray(nodes)) return [];
  const cleanNodes: ComponentData[] = [];
  for (const raw of nodes) {
    if (!raw || typeof raw !== "object") continue;
    const node = raw as ComponentData<Record<string, unknown>, string>;
    if (typeof node.type !== "string" || !OLMART_ALLOWED_PUCK_COMPONENTS.has(node.type)) {
      continue;
    }
    const rawProps = node.props && typeof node.props === "object" ? node.props : {};
    const sanitizedProps = sanitizePropsRecord(rawProps, depth);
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
