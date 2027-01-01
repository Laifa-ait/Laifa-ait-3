import { apiDelete, apiGet, apiPost, apiPut } from "../../../../lib/api";
import type {
  OlmartCanonicalPuckDoc,
  OlmartMediaAsset,
  OlmartMediaFolder,
  OlmartPageDraft,
  OlmartPageHistoryEntry,
  OlmartPageMeta,
  OlmartPagePublished,
  OlmartPageSeo,
  OlmartSymbolDoc,
  OlmartSymbolId,
  StudioV4BootstrapResponse,
  StudioV4PageBundle,
} from "../../../../domains/seller/studioPageV4.types";

interface ApiEnvelope<T> {
  success: boolean;
  data: T;
}

export interface CreateStudioV4PageInput {
  title: string;
  slug: string;
  kind?: "custom" | "system";
  seo?: OlmartPageSeo;
  puckData?: OlmartCanonicalPuckDoc | Record<string, unknown>;
}

export interface SaveStudioV4DraftResponse {
  meta: OlmartPageMeta;
  draft: OlmartPageDraft;
}

export interface PublishStudioV4Response {
  meta: OlmartPageMeta;
  published: OlmartPagePublished;
  historyEntry: OlmartPageHistoryEntry;
}

export interface ListStudioV4MediaResult {
  items: OlmartMediaAsset[];
  nextCursor: string | null;
}

const V4_BASE = "/api/v1/seller/studio";

export const studioV4Api = {
  async bootstrap(): Promise<StudioV4BootstrapResponse> {
    const res = await apiGet<ApiEnvelope<StudioV4BootstrapResponse>>(`${V4_BASE}/bootstrap`);
    return res.data;
  },

  async listPages(): Promise<OlmartPageMeta[]> {
    const res = await apiGet<ApiEnvelope<OlmartPageMeta[]>>(`${V4_BASE}/pages`);
    return res.data;
  },

  async getPageBundle(pageId: string): Promise<StudioV4PageBundle> {
    const res = await apiGet<ApiEnvelope<StudioV4PageBundle>>(
      `${V4_BASE}/pages/${encodeURIComponent(pageId)}`
    );
    return res.data;
  },

  async createPage(input: CreateStudioV4PageInput): Promise<StudioV4PageBundle> {
    const res = await apiPost<ApiEnvelope<StudioV4PageBundle>>(`${V4_BASE}/pages`, input);
    return res.data;
  },

  async saveDraft(
    pageId: string,
    input: {
      puckData: OlmartCanonicalPuckDoc | Record<string, unknown>;
      expectedRevision: number;
      forceOverwrite?: boolean;
    }
  ): Promise<SaveStudioV4DraftResponse> {
    const res = await apiPut<ApiEnvelope<SaveStudioV4DraftResponse>>(
      `${V4_BASE}/pages/${encodeURIComponent(pageId)}/draft`,
      input
    );
    return res.data;
  },

  async saveCheckpoint(
    pageId: string,
    input: { expectedRevision: number; label?: string }
  ): Promise<OlmartPageHistoryEntry> {
    const res = await apiPost<ApiEnvelope<OlmartPageHistoryEntry>>(
      `${V4_BASE}/pages/${encodeURIComponent(pageId)}/checkpoint`,
      input
    );
    return res.data;
  },

  async publishPage(
    pageId: string,
    input: { expectedRevision: number; changeSummary?: string }
  ): Promise<PublishStudioV4Response> {
    const res = await apiPost<ApiEnvelope<PublishStudioV4Response>>(
      `${V4_BASE}/pages/${encodeURIComponent(pageId)}/publish`,
      input
    );
    return res.data;
  },

  async rollbackPage(
    pageId: string,
    input: { historyId: string; expectedRevision: number }
  ): Promise<SaveStudioV4DraftResponse> {
    const res = await apiPost<ApiEnvelope<SaveStudioV4DraftResponse>>(
      `${V4_BASE}/pages/${encodeURIComponent(pageId)}/rollback`,
      input
    );
    return res.data;
  },

  async listSymbols(): Promise<OlmartSymbolDoc[]> {
    const res = await apiGet<ApiEnvelope<OlmartSymbolDoc[]>>(`${V4_BASE}/symbols`);
    return res.data;
  },

  async saveSymbol(
    symbolId: OlmartSymbolId,
    input: { data: Record<string, unknown>; expectedRevision: number; publish?: boolean }
  ): Promise<OlmartSymbolDoc> {
    const res = await apiPut<ApiEnvelope<OlmartSymbolDoc>>(
      `${V4_BASE}/symbols/${encodeURIComponent(symbolId)}`,
      input
    );
    return res.data;
  },

  async listMedia(params?: {
    cursor?: string;
    folder?: OlmartMediaFolder;
    q?: string;
    limit?: number;
  }): Promise<ListStudioV4MediaResult> {
    const qs = new URLSearchParams();
    if (params?.cursor) qs.set("cursor", params.cursor);
    if (params?.folder) qs.set("folder", params.folder);
    if (params?.q) qs.set("q", params.q);
    if (typeof params?.limit === "number") qs.set("limit", String(params.limit));
    const suffix = qs.toString() ? `?${qs.toString()}` : "";
    const res = await apiGet<ApiEnvelope<ListStudioV4MediaResult>>(`${V4_BASE}/media${suffix}`);
    return res.data;
  },

  async registerMedia(
    input: Omit<OlmartMediaAsset, "id" | "sellerId" | "createdAt">
  ): Promise<{ asset: OlmartMediaAsset; deduplicated: boolean }> {
    const res = await apiPost<ApiEnvelope<{ asset: OlmartMediaAsset; deduplicated: boolean }>>(
      `${V4_BASE}/media`,
      input
    );
    return res.data;
  },

  async deleteMedia(assetId: string): Promise<{ deleted: true; id: string }> {
    const res = await apiDelete<ApiEnvelope<{ deleted: true; id: string }>>(
      `${V4_BASE}/media/${encodeURIComponent(assetId)}`
    );
    return res.data;
  },
};
