export const OLMART_PUCK_SCHEMA_VERSION_V4 = 4 as const;
export const STUDIO_V4_HOME_PAGE_ID = "home" as const;
export const STUDIO_V4_MAX_CUSTOM_PAGES = 50;
export const STUDIO_V4_PUBLISH_HISTORY_RETENTION = 15;
export const STUDIO_V4_CHECKPOINT_RETENTION = 10;

export type OlmartPageKind = "home" | "system" | "custom";
export type OlmartPageStatus = "draft" | "published" | "hidden";
export type OlmartPageHistoryKind = "publish" | "checkpoint" | "pre_migration";

export type OlmartSymbolId =
  | "announcement_bar"
  | "header_nav"
  | "contact_footer"
  | "promo_strip";

export type OlmartMediaFolder =
  | "images"
  | "logos"
  | "banners"
  | "collections"
  | "videos";

export interface OlmartPageSeo {
  metaTitle?: string;
  metaDescription?: string;
  ogImage?: string;
}

export interface OlmartCanonicalPuckDoc {
  root: {
    props: {
      title?: string;
      schemaVersion: number;
      pageSlug?: string;
      studioVersion?: string;
    };
  };
  content: Array<{
    type: string;
    props: Record<string, unknown>;
  }>;
}

/** Lightweight page index stored at store_pages/{sellerId}/pages/{pageId} (< 4 KB). */
export interface OlmartPageMeta {
  id: string;
  sellerId: string;
  slug: string;
  title: string;
  kind: OlmartPageKind;
  status: OlmartPageStatus;
  seo?: OlmartPageSeo;
  draftRevision: number;
  publishedVersion: number;
  hasContent: boolean;
  nodeCount: number;
  createdAt: string;
  updatedAt: string;
  publishedAt?: string;
}

/** Active working draft stored at store_pages/{sellerId}/drafts/{pageId}. */
export interface OlmartPageDraft {
  pageId: string;
  sellerId: string;
  schemaVersion: number;
  draftRevision: number;
  puckData: OlmartCanonicalPuckDoc;
  updatedAt: string;
  updatedBy: string;
}

/** Immutable public snapshot stored at store_pages/{sellerId}/published/{pageId}. */
export interface OlmartPagePublished {
  pageId: string;
  sellerId: string;
  schemaVersion: number;
  versionNumber: number;
  puckData: OlmartCanonicalPuckDoc;
  changeSummary: string;
  publishedAt: string;
  publishedBy: string;
}

/** Versioned history entry stored at store_pages/{sellerId}/history/{historyId}. */
export interface OlmartPageHistoryEntry {
  historyId: string;
  pageId: string;
  sellerId: string;
  kind: OlmartPageHistoryKind;
  schemaVersion: number;
  versionNumber: number;
  label: string;
  puckData?: OlmartCanonicalPuckDoc;
  createdAt: string;
  createdBy: string;
}

/** Reusable global storefront symbol stored at store_symbols/{sellerId}/symbols/{symbolId}. */
export interface OlmartSymbolDoc {
  id: OlmartSymbolId;
  sellerId: string;
  revision: number;
  draftData: Record<string, unknown>;
  publishedData?: Record<string, unknown>;
  updatedAt: string;
  publishedAt?: string;
  updatedBy: string;
}

/** Paginated media record stored at store_media/{sellerId}/assets/{assetId}. */
export interface OlmartMediaAsset {
  id: string;
  sellerId: string;
  url: string;
  name: string;
  mimeType: string;
  type: "image" | "video";
  folder: OlmartMediaFolder;
  bytes: number;
  width?: number;
  height?: number;
  alt?: string;
  sha256: string;
  createdAt: string;
}

export interface StudioV4BootstrapResponse {
  storeConfig: Record<string, unknown>;
  pages: OlmartPageMeta[];
  symbols: OlmartSymbolDoc[];
  mediaCount: number;
  canonicalPagesEnabled: boolean;
}

export interface StudioV4PageBundle {
  meta: OlmartPageMeta;
  draft: OlmartPageDraft | null;
  published: OlmartPagePublished | null;
  history: OlmartPageHistoryEntry[];
}
