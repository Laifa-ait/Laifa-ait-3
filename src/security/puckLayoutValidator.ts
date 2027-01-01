import { isSafeStudioUrl, sanitizeStudioText } from "./studioCyberSecurity";
import { sanitizePuckRichTextHtml } from "./puckRichTextSanitizer";
import { PUCK_COLOR_PROP_KEYS, sanitizePuckCssColor } from "./puckCssColor";
import { sanitizeStyleAst } from "./styleAstValidator";
import {
  PUCK_MAX_NESTING_DEPTH,
  SERVER_ALLOWED_PUCK_COMPONENT_TYPES,
} from "./puckComponentAllowlist";
import {
  isOversizedInlineDataUri,
  OVERSIZED_INLINE_MEDIA_ERROR_MSG,
} from "./studioInlineMediaGuard";

export { PUCK_MAX_NESTING_DEPTH, SERVER_ALLOWED_PUCK_COMPONENT_TYPES };

export const PUCK_MAX_PAYLOAD_BYTES = 750_000;
export const PUCK_MAX_NODES_TOTAL = 250;

const SLOT_KEYS = new Set(["children", "columnOne", "columnTwo", "columnThree"]);
const URL_PROP_KEYS = new Set([
  "backgroundImageUrl", "mediaUrl", "ctaUrl", "imageUrl", "tabletImageUrl", "mobileImageUrl",
  "backgroundImage", "backgroundImageMobile", "backgroundVideoUrl", "secondaryImageUrl",
  "tertiaryImageUrl", "videoUrl", "posterUrl", "ctaLink", "secondaryCtaLink", "link", "url",
  "href", "bentoTopCardImage", "bentoBottomCardImage", "spotlightProductImage", "logoUrl", "bannerUrl",
]);
const FORBIDDEN_KEYS = new Set(["__proto__", "constructor", "prototype"]);
const RICH_TEXT_PROP_KEYS = new Set(["body", "richBody", "richContent", "storyHtml"]);

export interface ValidatedPuckLayoutDocument {
  root: {
    props: {
      title?: string;
      schemaVersion: number;
      pageSlug?: string;
    };
  };
  content: Array<{
    type: string;
    props: Record<string, unknown>;
  }>;
  zones?: Record<string, Array<{ type: string; props: Record<string, unknown> }>>;
}

interface ValidationState {
  nodeCount: number;
  productIds: Set<string>;
}

function sanitizeValue(
  key: string,
  value: unknown,
  depth: number,
  state: ValidationState
): unknown {
  if (depth > PUCK_MAX_NESTING_DEPTH + 4) {
    throw new Error("Structure Puck trop profonde (limite de profondeur dépassée).");
  }
  if (value === null || value === undefined) return value;

  if (typeof value === "string") {
    if (URL_PROP_KEYS.has(key)) {
      const trimmed = value.trim();
      const isSafeBindingToken = /^\{\{\s*(?:product\.image|store\.(?:logoUrl|bannerUrl))\s*\}\}$/.test(trimmed);
      if (trimmed && !isSafeBindingToken && !isSafeStudioUrl(trimmed)) {
        throw new Error(`URL non autorisée dans le champ Puck '${key}'.`);
      }
      if (isOversizedInlineDataUri(trimmed)) {
        throw new Error(OVERSIZED_INLINE_MEDIA_ERROR_MSG);
      }
      return trimmed.slice(0, trimmed.startsWith("data:image/svg+xml") ? 16_384 : 4000);
    }
    if (key === "spotlightProductId" || key === "ctaTargetProductId" || key === "productId" || key === "boundProductId") {
      if (value.trim()) state.productIds.add(value.trim());
    }
    if (RICH_TEXT_PROP_KEYS.has(key)) return sanitizePuckRichTextHtml(value, 20_000);
    if (PUCK_COLOR_PROP_KEYS.has(key)) return sanitizePuckCssColor(value);
    return sanitizeStudioText(value).slice(0, 10_000);
  }

  if (typeof value === "number") {
    return Number.isFinite(value) ? value : 0;
  }
  if (typeof value === "boolean") {
    return value;
  }

  if (Array.isArray(value)) {
    if (SLOT_KEYS.has(key)) {
      return validateNodeArray(value, depth + 1, state);
    }
    if (key === "productIds" || key === "featuredProductIds") {
      const cleanIds: string[] = [];
      for (const item of value.slice(0, 60)) {
        if (typeof item === "string" && item.trim()) {
          const cleanId = item.trim().slice(0, 120);
          cleanIds.push(cleanId);
          state.productIds.add(cleanId);
        }
      }
      return cleanIds;
    }
    const maxItems = key === "customTariffs" ? 69 : 60;
    return value.slice(0, maxItems).map((entry) => sanitizeValue(key, entry, depth + 1, state));
  }

  if (typeof value === "object") {
    if (key === "styleAst") {
      return sanitizeStyleAst(value);
    }
    const record = value as Record<string, unknown>;
    const cleanObj: Record<string, unknown> = {};
    for (const [childKey, childVal] of Object.entries(record)) {
      if (FORBIDDEN_KEYS.has(childKey)) continue;
      cleanObj[childKey] = sanitizeValue(childKey, childVal, depth + 1, state);
    }
    return cleanObj;
  }

  return undefined;
}

function validateNodeArray(
  nodes: unknown[],
  depth: number,
  state: ValidationState
): Array<{ type: string; props: Record<string, unknown> }> {
  if (nodes.length === 0) return [];
  if (depth > PUCK_MAX_NESTING_DEPTH) {
    throw new Error(`Profondeur d'imbrication Puck maximale (${PUCK_MAX_NESTING_DEPTH}) dépassée.`);
  }
  const cleanNodes: Array<{ type: string; props: Record<string, unknown> }> = [];

  for (const rawNode of nodes) {
    if (!rawNode || typeof rawNode !== "object" || Array.isArray(rawNode)) {
      throw new Error("Élément de layout Puck invalide.");
    }
    state.nodeCount += 1;
    if (state.nodeCount > PUCK_MAX_NODES_TOTAL) {
      throw new Error(`Nombre maximal de blocs Puck (${PUCK_MAX_NODES_TOTAL}) dépassé.`);
    }

    const node = rawNode as Record<string, unknown>;
    if (typeof node.type !== "string" || !SERVER_ALLOWED_PUCK_COMPONENT_TYPES.has(node.type)) {
      throw new Error(`Composant Puck non autorisé : '${String(node.type)}'.`);
    }

    const rawProps =
      node.props && typeof node.props === "object" && !Array.isArray(node.props)
        ? (node.props as Record<string, unknown>)
        : {};
    const cleanProps: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(rawProps)) {
      if (FORBIDDEN_KEYS.has(k)) continue;
      cleanProps[k] = sanitizeValue(k, v, depth, state);
    }
    if (typeof cleanProps.id !== "string" || !cleanProps.id.trim()) {
      cleanProps.id = `${node.type}_${state.nodeCount}`;
    }

    cleanNodes.push({
      type: node.type,
      props: cleanProps,
    });
  }

  return cleanNodes;
}

/**
 * Strictly validates, size-bounds, allowlist-checks, and sanitizes a Puck layout payload on the server.
 */
export function validateAndSanitizePuckLayout(rawPayload: unknown): {
  puckData: ValidatedPuckLayoutDocument;
  referencedProductIds: string[];
  nodeCount: number;
} {
  if (!rawPayload || typeof rawPayload !== "object" || Array.isArray(rawPayload)) {
    throw new Error("Le payload Puck doit être un objet JSON valide.");
  }

  const serializedSize = Buffer.byteLength(JSON.stringify(rawPayload), "utf8");
  if (serializedSize > PUCK_MAX_PAYLOAD_BYTES) {
    throw new Error(
      `Le layout Puck dépasse la taille maximale autorisée (${Math.round(
        PUCK_MAX_PAYLOAD_BYTES / 1000
      )} Ko).`
    );
  }

  const doc = rawPayload as Record<string, unknown>;
  if (!Array.isArray(doc.content)) {
    throw new Error("Le champ 'content' du layout Puck doit être un tableau.");
  }

  const state: ValidationState = { nodeCount: 0, productIds: new Set<string>() };
  const cleanContent = validateNodeArray(doc.content, 0, state);

  const rawRoot =
    doc.root && typeof doc.root === "object" && !Array.isArray(doc.root)
      ? (doc.root as Record<string, unknown>)
      : {};
  const rawRootProps =
    rawRoot.props && typeof rawRoot.props === "object" && !Array.isArray(rawRoot.props)
      ? (rawRoot.props as Record<string, unknown>)
      : {};

  const cleanZones: Record<string, Array<{ type: string; props: Record<string, unknown> }>> = {};
  if (doc.zones && typeof doc.zones === "object" && !Array.isArray(doc.zones)) {
    const entries = Object.entries(doc.zones as Record<string, unknown>);
    if (entries.length > 60) throw new Error("Nombre maximal de zones Puck (60) dépassé.");
    for (const [zKey, zNodes] of entries) {
      if (FORBIDDEN_KEYS.has(zKey) || !Array.isArray(zNodes)) continue;
      const sanitized = validateNodeArray(zNodes, 1, state);
      if (sanitized.length > 0) cleanZones[sanitizeStudioText(zKey).slice(0, 120)] = sanitized;
    }
  }
  const puckData: ValidatedPuckLayoutDocument = {
    root: { props: {
      ...(typeof rawRootProps.title === "string" ? { title: sanitizeStudioText(rawRootProps.title).slice(0, 160) } : {}),
      schemaVersion: typeof rawRootProps.schemaVersion === "number" && Number.isFinite(rawRootProps.schemaVersion) ? Math.max(1, Math.min(99, Math.round(rawRootProps.schemaVersion))) : 3,
      ...(typeof rawRootProps.pageSlug === "string" && rawRootProps.pageSlug.trim() ? { pageSlug: sanitizeStudioText(rawRootProps.pageSlug).slice(0, 120) } : {}),
      ...(typeof rawRootProps.studioVersion === "string" && rawRootProps.studioVersion.trim() ? { studioVersion: sanitizeStudioText(rawRootProps.studioVersion).slice(0, 24) } : {}),
    } },
    content: cleanContent,
    ...(Object.keys(cleanZones).length > 0 ? { zones: cleanZones } : {}),
  };

  return { puckData, referencedProductIds: Array.from(state.productIds), nodeCount: state.nodeCount };
}

export function validateCustomPagesPuckLayouts<T extends { puckData?: Record<string, unknown>; puckSchemaVersion?: number }>(
  pages: T[]
): { pages: T[]; referencedProductIds: string[] } {
  const productIds = new Set<string>();
  const sanitized = pages.map((page) => {
    if (!page.puckData) return page;
    const res = validateAndSanitizePuckLayout(page.puckData);
    res.referencedProductIds.forEach((id) => productIds.add(id));
    return { ...page, puckData: res.puckData as unknown as Record<string, unknown>, puckSchemaVersion: page.puckSchemaVersion ?? res.puckData.root.props.schemaVersion };
  });
  return { pages: sanitized, referencedProductIds: Array.from(productIds) };
}
