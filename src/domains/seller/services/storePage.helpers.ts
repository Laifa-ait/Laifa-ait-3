import { validateAndSanitizePuckLayout } from "../../../security/puckLayoutValidator";
import { migratePuckV3ToV4 } from "../../../pages/Seller/StoreBuilder/engine/puckSchemaV4";
import {
  OLMART_PUCK_SCHEMA_VERSION_V4,
  STUDIO_V4_HOME_PAGE_ID,
  STUDIO_V4_MAX_CUSTOM_PAGES,
  type OlmartCanonicalPuckDoc,
  type OlmartPageMeta,
} from "../studioPageV4.types";

/**
 * Enforces mandatory integer optimistic concurrency on all Studio V4 writes.
 * Rejects missing/malformed values with REVISION_REQUIRED (HTTP 400) and stale
 * revisions with CONFLICT_NEWER_VERSION (HTTP 409).
 */
export function assertExpectedRevisionStrict(
  currentRev: number,
  expectedRev: unknown,
  context: string
): void {
  if (typeof expectedRev !== "number" || !Number.isInteger(expectedRev) || expectedRev < 0) {
    throw new Error(`REVISION_REQUIRED : expectedRevision entier obligatoire pour ${context}.`);
  }
  if (expectedRev !== currentRev) {
    throw new Error(
      `Conflit de révision (CONFLICT_NEWER_VERSION) lors de ${context} : rév. serveur #${currentRev} vs soumise #${expectedRev}.`
    );
  }
}

export function resolveCanonicalPageId(cleanSlug: string): string {
  return cleanSlug === STUDIO_V4_HOME_PAGE_ID
    ? STUDIO_V4_HOME_PAGE_ID
    : `page_${cleanSlug.replace(/[^a-z0-9-]/g, "-")}`;
}

export function assertCustomPageQuota(existingPages: OlmartPageMeta[], newSlug: string): void {
  if (existingPages.some((p) => p.slug === newSlug)) {
    throw new Error(`Le lien personnalisé '${newSlug}' est déjà utilisé par une autre page.`);
  }
  if (newSlug === STUDIO_V4_HOME_PAGE_ID) return;
  const customCount = existingPages.filter((p) => p.kind !== "home").length;
  if (customCount >= STUDIO_V4_MAX_CUSTOM_PAGES) {
    throw new Error(`Limite maximale de pages atteinte (${STUDIO_V4_MAX_CUSTOM_PAGES}).`);
  }
}

export function buildSanitizedV4Doc(rawPuckData: unknown): {
  doc: OlmartCanonicalPuckDoc;
  nodeCount: number;
  productIds: string[];
} {
  const migrated = migratePuckV3ToV4(rawPuckData);
  const validated = validateAndSanitizePuckLayout(migrated);
  return {
    doc: {
      root: {
        ...validated.puckData.root,
        props: {
          ...validated.puckData.root.props,
          schemaVersion: OLMART_PUCK_SCHEMA_VERSION_V4,
        },
      },
      content: validated.puckData.content,
    },
    nodeCount: validated.nodeCount,
    productIds: validated.referencedProductIds,
  };
}

export function buildPublishArtifacts(
  meta: { publishedVersion?: number; sellerId: string; id: string },
  puckData: OlmartCanonicalPuckDoc,
  sellerId: string,
  now: string,
  changeSummary?: string
) {
  const nextVersion = (meta.publishedVersion || 0) + 1;
  const summary = changeSummary?.trim() || "Mise en ligne de la page";
  const historyId = `pub_${meta.id}_v${nextVersion}`;
  return {
    nextVersion,
    published: {
      pageId: meta.id, sellerId, schemaVersion: OLMART_PUCK_SCHEMA_VERSION_V4,
      versionNumber: nextVersion, puckData, changeSummary: summary, publishedAt: now, publishedBy: sellerId,
    },
    historyEntry: {
      historyId, pageId: meta.id, sellerId, kind: "publish" as const,
      schemaVersion: OLMART_PUCK_SCHEMA_VERSION_V4, versionNumber: nextVersion,
      label: summary, puckData, createdAt: now, createdBy: sellerId,
    },
    historyId,
  };
}

export function buildUpdatedDraftPair(
  meta: OlmartPageMeta,
  pageId: string,
  sellerId: string,
  puckData: OlmartCanonicalPuckDoc,
  nodeCount: number,
  currentRev: number,
  now: string
) {
  const nextRev = currentRev + 1;
  return {
    draft: {
      pageId, sellerId, schemaVersion: OLMART_PUCK_SCHEMA_VERSION_V4,
      draftRevision: nextRev, puckData, updatedAt: now, updatedBy: sellerId,
    },
    meta: {
      ...meta, draftRevision: nextRev, hasContent: puckData.content.length > 0, nodeCount, updatedAt: now,
    },
  };
}

const SLOT_KEYS = ["children", "columnOne", "columnTwo", "columnThree"] as const;

export function countCanonicalNodes(puckData: OlmartCanonicalPuckDoc): number {
  let count = 0;
  const walk = (nodes: unknown, depth: number) => {
    if (!Array.isArray(nodes) || depth > 12) return;
    for (const node of nodes) {
      if (!node || typeof node !== "object") continue;
      count += 1;
      const props = (node as { props?: unknown }).props;
      if (props && typeof props === "object" && !Array.isArray(props)) {
        const record = props as Record<string, unknown>;
        for (const key of SLOT_KEYS) {
          if (Array.isArray(record[key])) walk(record[key], depth + 1);
        }
      }
    }
  };
  walk(puckData.content, 0);
  return count;
}


