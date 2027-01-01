import { isSafeStudioUrl, sanitizeStudioText } from "../../../security/studioCyberSecurity";
import { isOversizedInlineDataUri, OVERSIZED_INLINE_MEDIA_ERROR_MSG } from "../../../security/studioInlineMediaGuard";
import { withFirestoreDeadline } from "../../../utils/firestoreDeadline";
import { runStudioTransaction, STUDIO_TX_DEADLINE_MS } from "./storeLayout.tx";
import { getStoreMediaCol, getStoreMediaRef } from "./storePage.repository";
import type { OlmartMediaAsset, OlmartMediaFolder } from "../studioPageV4.types";

const MAX_MEDIA_PAGE_SIZE = 50;
const DEFAULT_MEDIA_PAGE_SIZE = 24;
const MAX_MEDIA_SEARCH_SCAN = 100;

function foldSearchText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

export interface ListMediaOptions {
  cursor?: string;
  folder?: OlmartMediaFolder;
  q?: string;
  limit?: number;
}

export interface ListMediaResult {
  items: OlmartMediaAsset[];
  nextCursor: string | null;
}

export class StoreMediaService {
  static async listMediaPaginated(sellerId: string, options?: ListMediaOptions): Promise<ListMediaResult> {
    const pageSize = Math.min(MAX_MEDIA_PAGE_SIZE, Math.max(1, Math.floor(options?.limit ?? DEFAULT_MEDIA_PAGE_SIZE)));
    const searchQuery = options?.q ? foldSearchText(options.q) : "";
    let query: FirebaseFirestore.Query = getStoreMediaCol(sellerId);
    if (options?.folder) {
      query = query.where("folder", "==", options.folder);
    }
    query = query.orderBy("createdAt", "desc");

    if (options?.cursor) {
      const cursorSnap = await withFirestoreDeadline(
        getStoreMediaRef(sellerId, options.cursor).get(),
        STUDIO_TX_DEADLINE_MS,
        "studioV4.mediaCursor"
      );
      if (cursorSnap.exists && typeof query.startAfter === "function") {
        query = query.startAfter(cursorSnap);
      }
    }

    const fetchLimit = searchQuery ? MAX_MEDIA_SEARCH_SCAN : pageSize + 1;
    const snap = await withFirestoreDeadline(query.limit(fetchLimit).get(), STUDIO_TX_DEADLINE_MS, "studioV4.listMedia");
    const docs = snap.docs.map((d) => d.data() as OlmartMediaAsset);

    if (searchQuery) {
      const matched = docs.filter((asset) => {
        const hay = foldSearchText(`${asset.name} ${asset.alt ?? ""} ${asset.folder}`);
        return hay.includes(searchQuery);
      });
      const slice = matched.slice(0, pageSize);
      const hasMore = matched.length > pageSize || snap.docs.length === fetchLimit;
      return {
        items: slice,
        nextCursor: hasMore && slice.length > 0 ? slice[slice.length - 1].id : null,
      };
    }

    const hasMore = docs.length > pageSize;
    const items = hasMore ? docs.slice(0, pageSize) : docs;
    return {
      items,
      nextCursor: hasMore && items.length > 0 ? items[items.length - 1].id : null,
    };
  }

  static async registerMediaAsset(
    sellerId: string,
    input: Omit<OlmartMediaAsset, "id" | "sellerId" | "createdAt">
  ): Promise<{ asset: OlmartMediaAsset; deduplicated: boolean }> {
    const cleanUrl = input.url.trim();
    if (!/^https:\/\//i.test(cleanUrl) || !isSafeStudioUrl(cleanUrl)) {
      throw new Error("URL Storage HTTPS sécurisée requise.");
    }
    if (isOversizedInlineDataUri(cleanUrl)) {
      throw new Error(OVERSIZED_INLINE_MEDIA_ERROR_MSG);
    }
    const cleanHash = input.sha256.trim().toLowerCase();
    if (!/^[a-f0-9]{64}$/.test(cleanHash)) {
      throw new Error("Empreinte SHA-256 invalide.");
    }
    const assetId = `m_${cleanHash.slice(0, 32)}`;
    const now = new Date().toISOString();

    return await runStudioTransaction("studioV4.registerMedia", sellerId, async (t) => {
      const ref = getStoreMediaRef(sellerId, assetId);
      const existing = await t.get(ref);
      if (existing.exists) {
        return { asset: existing.data() as OlmartMediaAsset, deduplicated: true };
      }
      const asset: OlmartMediaAsset = {
        id: assetId,
        sellerId,
        url: cleanUrl,
        name: sanitizeStudioText(input.name).slice(0, 160),
        mimeType: input.mimeType,
        type: input.type,
        folder: input.folder,
        bytes: input.bytes,
        ...(typeof input.width === "number" ? { width: input.width } : {}),
        ...(typeof input.height === "number" ? { height: input.height } : {}),
        ...(input.alt ? { alt: sanitizeStudioText(input.alt).slice(0, 240) } : {}),
        sha256: cleanHash,
        createdAt: now,
      };
      t.set(ref, asset);
      return { asset, deduplicated: false };
    });
  }

  static async deleteMediaAsset(sellerId: string, assetId: string): Promise<{ deleted: true; id: string }> {
    return await runStudioTransaction("studioV4.deleteMedia", sellerId, async (t) => {
      const ref = getStoreMediaRef(sellerId, assetId);
      const snap = await t.get(ref);
      if (!snap.exists) {
        throw new Error(`Média '${assetId}' introuvable.`);
      }
      const asset = snap.data() as OlmartMediaAsset;
      if (asset.sellerId !== sellerId) {
        throw new Error("Violation d'accès : ce média n'appartient pas à votre boutique.");
      }
      t.delete(ref);
      return { deleted: true as const, id: assetId };
    });
  }
}
