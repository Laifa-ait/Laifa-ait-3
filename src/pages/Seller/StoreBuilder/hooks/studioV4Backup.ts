import type { OlmartCanonicalPuckDoc } from "../../../../domains/seller/studioPageV4.types";

export interface StudioV4LocalBackup {
  pageId: string;
  sellerId: string;
  baseRevision: number;
  puckData: OlmartCanonicalPuckDoc;
  updatedAt: number;
}

export function buildV4BackupKey(sellerId: string | undefined, pageId: string): string {
  return `olmart_studio_v4_backup_${sellerId || "anon"}_${pageId}`;
}

export function writeV4LocalBackup(
  sellerId: string | undefined,
  pageId: string,
  puckData: OlmartCanonicalPuckDoc,
  baseRevision: number
): void {
  if (typeof window === "undefined" || !window.localStorage) return;
  const payload: StudioV4LocalBackup = {
    pageId,
    sellerId: sellerId || "anon",
    baseRevision,
    puckData,
    updatedAt: Date.now(),
  };
  try {
    window.localStorage.setItem(buildV4BackupKey(sellerId, pageId), JSON.stringify(payload));
  } catch {
    /* Ignore storage quota limits gracefully */
  }
}

export function readV4LocalBackup(
  sellerId: string | undefined,
  pageId: string
): StudioV4LocalBackup | null {
  if (typeof window === "undefined" || !window.localStorage) return null;
  try {
    const raw = window.localStorage.getItem(buildV4BackupKey(sellerId, pageId));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StudioV4LocalBackup>;
    if (!parsed || typeof parsed.updatedAt !== "number" || !parsed.puckData) return null;
    return parsed as StudioV4LocalBackup;
  } catch {
    return null;
  }
}

export function removeV4LocalBackup(sellerId: string | undefined, pageId: string): void {
  if (typeof window === "undefined" || !window.localStorage) return;
  try {
    window.localStorage.removeItem(buildV4BackupKey(sellerId, pageId));
  } catch {
    /* Ignore storage errors */
  }
}
