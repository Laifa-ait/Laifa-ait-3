import type { SaveStatus, CatalogLoadStatus } from "../../hooks/useSellerStudio";
import type { StudioLocalBackupData } from "../../hooks/studioBackupStorage";
import type {
  CustomPageSection, CustomPageSectionType, CustomPageTheme,
  SellerStoreConfig, StoreLayoutVersion, StoreHistoryEntry, MediaFolderCategory, MediaGalleryItem,
} from "../../../../../domains/seller/customPage.types";
import type { Product } from "../../../../../domains/product/product.types";
import type { OlmartPuckData } from "../../engine/puck.types";

export interface StudioWorkspaceProps {
  saveStatus: SaveStatus;
  lastSaveError?: string | null;
  isPublishing?: boolean;
  conflictServerRev?: number;
  hasActiveSubscription?: boolean;
  onOpenSubscriptionModal?: () => void;
  storeConfig?: SellerStoreConfig | null;
  draftLayout?: StoreLayoutVersion | null;
  publishedLayout?: StoreLayoutVersion | null;
  sections: CustomPageSection[];
  puckData?: OlmartPuckData | Record<string, unknown> | null;
  onPuckDataChange?: (nextData: OlmartPuckData, derivedSections: CustomPageSection[]) => void;
  products?: Product[];
  catalogStatus?: CatalogLoadStatus;
  catalogError?: string | null;
  catalogTruncated?: boolean;
  onReloadCatalog?: () => void | Promise<void>;
  historyList?: StoreHistoryEntry[];
  mediaGallery?: MediaGalleryItem[];
  onUploadMedia?: (file: File, options?: { folder?: MediaFolderCategory; allowVideo?: boolean }) => Promise<MediaGalleryItem>;
  onDeleteMedia?: (id: string) => Promise<void>;
  isMediaUploading?: boolean;
  mediaUploadProgress?: number;
  mediaUploadError?: string | null;
  selectedSectionId: string | null;
  setSelectedSectionId: (id: string | null) => void;
  recoverableBackup?: StudioLocalBackupData | null;
  onRestoreBackup?: () => void;
  onDismissBackup?: () => void;
  onReloadServerVersion?: () => void | Promise<void>;
  onForceOverwriteDraft?: () => unknown | Promise<unknown>;
  addSection: (type: CustomPageSectionType, settings: Record<string, unknown>, title?: string) => void;
  addSectionsBatch?: (items: Array<{ type: CustomPageSectionType; defaultSettings: Record<string, unknown>; defaultTitle?: string }>, insertAtIndex?: number) => void;
  updateSection: (id: string, updatedData: Partial<CustomPageSection>) => void;
  reorderSections: (fromIndex: number, toIndex: number) => void;
  deleteSection: (id: string) => void;
  duplicateSection?: (id: string) => void;
  toggleVisibility: (id: string) => void;
  saveStoreConfig: (updatedConfig: Partial<SellerStoreConfig>, options?: { skipUndoPush?: boolean; silent?: boolean }) => Promise<void>;
  onSaveDraft?: () => unknown | Promise<unknown>;
  publishStudio: (changeSummary?: string) => boolean | void | Promise<boolean | void>;
  onRollback?: (versionNumber: number) => boolean | void | Promise<boolean | void>;
  onReplaceSections?: (sections: CustomPageSection[], newTheme?: CustomPageTheme) => void;
  onExitStudio?: () => void;
  onOpenSponsorships?: () => void;
  undo?: () => void;
  redo?: () => void;
  canUndo?: boolean;
  canRedo?: boolean;
}
