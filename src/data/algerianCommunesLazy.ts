/**
 * Lazy-loading facade for the 1.5 MB Algerian Communes database.
 * Keeps `algerianCommunesDatabase.json` completely off initial route bundles
 * (`/immo`, `/artisans`) while providing instant 58-wilaya search from `constants/wilayas`.
 */

import { ALGERIA_WILAYAS } from "../constants/wilayas";
import type {
  CommuneInfo,
  WilayaInfo,
  LocationSearchResult,
} from "./algerianCommunesDatabase";

export type { CommuneInfo, WilayaInfo, LocationSearchResult };

type CommunesModule = typeof import("./algerianCommunesDatabase");

let cachedModule: CommunesModule | null = null;
let loadingPromise: Promise<CommunesModule> | null = null;

function normalizeGeoString(str: string): string {
  return str
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9\u0600-\u06FF]/g, "");
}

export async function loadAlgerianCommunesModule(): Promise<CommunesModule> {
  if (cachedModule) return cachedModule;
  if (!loadingPromise) {
    loadingPromise = import("./algerianCommunesDatabase").then((mod) => {
      cachedModule = mod;
      return mod;
    });
  }
  return loadingPromise;
}

/**
 * Synchronous lightweight wilaya search (uses 6 KB constants/wilayas, zero JSON chunk load).
 * Used for instant feedback before the full 1,541-commune database finishes lazy-loading.
 */
export function searchWilayasQuick(query: string, limit = 8): LocationSearchResult[] {
  const trimmed = query.trim();
  if (trimmed.length < 2) return [];
  const normQuery = normalizeGeoString(trimmed);
  const results: LocationSearchResult[] = [];

  for (const w of ALGERIA_WILAYAS) {
    const codeMatch = w.code === trimmed || w.code.replace(/^0+/, "") === trimmed;
    const nameMatch = normalizeGeoString(w.name).includes(normQuery);
    const arMatch = Boolean(w.name_ar && w.name_ar.includes(trimmed));
    if (nameMatch || codeMatch || arMatch) {
      results.push({
        type: "wilaya",
        label: `${w.name} (${w.code})`,
        wilaya: w.name,
        wilayaCode: w.code,
        nameAr: w.name_ar,
      });
      if (results.length >= limit) break;
    }
  }
  return results;
}

export async function searchAlgerianLocationsLazy(
  query: string,
  limit = 8
): Promise<LocationSearchResult[]> {
  if (!query || query.trim().length < 2) return [];
  const mod = await loadAlgerianCommunesModule();
  return mod.searchAlgerianLocations(query, limit);
}

export function findDairaForCommuneIfLoaded(
  wilayaIdentifier: string,
  communeName: string
): string | null {
  if (!cachedModule || !wilayaIdentifier || !communeName) return null;
  return cachedModule.findDairaForCommune(wilayaIdentifier, communeName);
}

export function findClosestLocationIfLoaded(
  lat: number,
  lng: number
): { wilaya: string; wilayaCode: string; daira: string; commune: string; lat: number; lng: number } | null {
  if (!cachedModule) return null;
  return cachedModule.findClosestLocation(lat, lng);
}
