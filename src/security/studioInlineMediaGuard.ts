export const MAX_INLINE_RASTER_DATA_URI_CHARS = 4_096;
export const MAX_INLINE_SVG_DATA_URI_CHARS = 16_384;
export const OVERSIZED_INLINE_MEDIA_ERROR_MSG =
  "Les images volumineuses intégrées en Base64 sont interdites dans le Studio. Importez le visuel via la Médiathèque (Firebase Storage) ou utilisez une URL HTTPS.";

export interface OversizedInlineMediaField {
  sectionId: string;
  sectionType: string;
  fieldKey: string;
  fieldPath: string;
  bytes: number;
  mimeType?: string;
  isDuplicate: boolean;
  value: string;
}

export interface InlineMediaDiagnostics {
  hasInlineDataUri: boolean;
  hasOversizedInlineDataUri: boolean;
  inlineDataUriCount: number;
  oversizedDataUriCount: number;
  inlineDataUriBytes: number;
  largestFieldKey?: string;
  largestFieldPath?: string;
  largestFieldBytes: number;
  largestFieldMime?: string;
  duplicateOversizedFieldCount: number;
  oversizedFields: OversizedInlineMediaField[];
}

const HERO_SECONDARY_KEYS = ["backgroundImage", "tabletImageUrl", "mobileImageUrl", "backgroundImageMobile"] as const;
const MIME_EXT: Record<string, string> = {
  "image/jpeg": "jpg", "image/jpg": "jpg", "image/png": "png", "image/webp": "webp", "image/avif": "avif",
};

function measureUtf8Bytes(input: string): number {
  return typeof TextEncoder !== "undefined" ? new TextEncoder().encode(input).length : input.length;
}

function dataUriPrefix(raw: string): string {
  return raw.trimStart().slice(0, 64).toLowerCase();
}

export function isInlineImageDataUri(value: string): boolean {
  return typeof value === "string" && dataUriPrefix(value).startsWith("data:image/");
}

export function detectInlineDataUriMime(value: string): string | undefined {
  if (!isInlineImageDataUri(value)) return undefined;
  const match = value.trimStart().match(/^data:(image\/[a-z0-9.+-]+)[;,]/i);
  return match ? match[1].toLowerCase() : undefined;
}

export function isOversizedInlineDataUri(value: string): boolean {
  if (typeof value !== "string") return false;
  const trimmed = value.trim();
  const prefix = dataUriPrefix(trimmed);
  if (!prefix.startsWith("data:image/")) return false;
  const maxChars = prefix.startsWith("data:image/svg+xml") ? MAX_INLINE_SVG_DATA_URI_CHARS : MAX_INLINE_RASTER_DATA_URI_CHARS;
  return trimmed.length > maxChars;
}

/** Returns fallback whenever a candidate URL is an oversized inline Base64 data URI. */
export function pickSafeStudioMediaUrl(candidate: string | undefined, fallback = ""): string {
  const trimmed = (candidate || "").trim();
  return !trimmed || isOversizedInlineDataUri(trimmed) ? fallback : trimmed;
}

export function inspectSectionsInlineMedia(sections: unknown): InlineMediaDiagnostics {
  const oversizedFields: OversizedInlineMediaField[] = [];
  const seenOversized = new Set<string>();
  let inlineDataUriCount = 0;
  let inlineDataUriBytes = 0;
  let largestFieldKey: string | undefined;
  let largestFieldPath: string | undefined;
  let largestFieldBytes = 0;
  let largestFieldMime: string | undefined;
  let duplicateOversizedFieldCount = 0;

  const walk = (value: unknown, sectionId: string, sectionType: string, fieldKey: string, fieldPath: string, depth: number): void => {
    if (depth > 10 || value === null || value === undefined) return;
    if (typeof value === "string") {
      if (!isInlineImageDataUri(value)) return;
      const bytes = measureUtf8Bytes(value);
      const mimeType = detectInlineDataUriMime(value);
      inlineDataUriCount += 1;
      inlineDataUriBytes += bytes;
      if (bytes > largestFieldBytes) {
        largestFieldBytes = bytes;
        largestFieldKey = fieldKey;
        largestFieldPath = fieldPath;
        largestFieldMime = mimeType;
      }
      if (isOversizedInlineDataUri(value)) {
        const trimmed = value.trim();
        const isDuplicate = seenOversized.has(trimmed);
        if (isDuplicate) duplicateOversizedFieldCount += 1;
        seenOversized.add(trimmed);
        oversizedFields.push({ sectionId, sectionType, fieldKey, fieldPath, bytes, mimeType, isDuplicate, value: trimmed });
      }
      return;
    }
    if (Array.isArray(value)) {
      for (let i = 0; i < value.length; i++) walk(value[i], sectionId, sectionType, fieldKey, `${fieldPath}[${i}]`, depth + 1);
      return;
    }
    if (typeof value === "object") {
      for (const [k, v] of Object.entries(value as Record<string, unknown>)) walk(v, sectionId, sectionType, k, `${fieldPath}.${k}`, depth + 1);
    }
  };

  if (Array.isArray(sections)) {
    for (let i = 0; i < sections.length; i++) {
      const sec = sections[i] as Record<string, unknown> | null;
      if (!sec || typeof sec !== "object") continue;
      const sectionId = typeof sec.id === "string" && sec.id ? sec.id : `sec_${i}`;
      const sectionType = typeof sec.type === "string" && sec.type ? sec.type : "unknown";
      walk(sec, sectionId, sectionType, "root", sectionType, 0);
    }
  }

  return {
    hasInlineDataUri: inlineDataUriCount > 0,
    hasOversizedInlineDataUri: oversizedFields.length > 0,
    inlineDataUriCount,
    oversizedDataUriCount: oversizedFields.length,
    inlineDataUriBytes,
    largestFieldKey,
    largestFieldPath,
    largestFieldBytes,
    largestFieldMime,
    duplicateOversizedFieldCount,
    oversizedFields,
  };
}

/** Lossless cleanup: clears redundant hero_banner aliases identical to imageUrl. */
export function deduplicateOversizedHeroMedia<T>(sections: T): { sections: T; removedDuplicates: number; savedBytes: number } {
  if (!Array.isArray(sections)) return { sections, removedDuplicates: 0, savedBytes: 0 };
  let removedDuplicates = 0;
  let savedBytes = 0;

  const next = sections.map((entry) => {
    if (!entry || typeof entry !== "object") return entry;
    const sec = entry as Record<string, unknown>;
    if (sec.type !== "hero_banner" || !sec.settings || typeof sec.settings !== "object") return entry;
    const settings = sec.settings as Record<string, unknown>;
    const primary = typeof settings.imageUrl === "string" ? settings.imageUrl.trim() : "";
    if (!primary || !isOversizedInlineDataUri(primary)) return entry;

    let patched: Record<string, unknown> | null = null;
    for (const key of HERO_SECONDARY_KEYS) {
      const candidate = settings[key];
      if (typeof candidate === "string" && candidate.trim() === primary) {
        if (!patched) patched = { ...settings };
        delete patched[key];
        removedDuplicates += 1;
        savedBytes += measureUtf8Bytes(candidate);
      }
    }
    return patched ? { ...sec, settings: patched } : entry;
  });

  return { sections: (removedDuplicates > 0 ? next : sections) as T, removedDuplicates, savedBytes };
}

function rewriteOversizedValues<T>(input: T, replacer: (uri: string) => string | undefined, depth = 0): { value: T; count: number } {
  if (depth > 10 || input === null || input === undefined) return { value: input, count: 0 };
  if (typeof input === "string") {
    if (!isOversizedInlineDataUri(input)) return { value: input, count: 0 };
    const next = replacer(input.trim());
    return next !== undefined ? { value: next as unknown as T, count: 1 } : { value: input, count: 0 };
  }
  if (Array.isArray(input)) {
    let count = 0;
    const mapped = input.map((item) => {
      const res = rewriteOversizedValues(item, replacer, depth + 1);
      count += res.count;
      return res.value;
    });
    return { value: (count > 0 ? mapped : input) as unknown as T, count };
  }
  if (typeof input === "object") {
    let count = 0;
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(input as Record<string, unknown>)) {
      const res = rewriteOversizedValues(v, replacer, depth + 1);
      count += res.count;
      out[k] = res.value;
    }
    return { value: (count > 0 ? out : input) as unknown as T, count };
  }
  return { value: input, count: 0 };
}

export function replaceOversizedInlineMedia<T>(sections: T, replacements: ReadonlyMap<string, string>): { sections: T; replacedCount: number } {
  const res = rewriteOversizedValues(sections, (uri) => replacements.get(uri));
  return { sections: res.value, replacedCount: res.count };
}

export function clearOversizedInlineMedia<T>(sections: T): { sections: T; clearedCount: number } {
  const res = rewriteOversizedValues(sections, () => "");
  return { sections: res.value, clearedCount: res.count };
}

export function dataUriToImageFile(dataUri: string, baseName = "hero-migrated"): File | null {
  if (typeof File === "undefined" || typeof atob !== "function") return null;
  const match = dataUri.trim().match(/^data:(image\/(?:jpeg|jpg|png|webp|avif));base64,([A-Za-z0-9+/=\s]+)$/i);
  if (!match) return null;
  const rawMime = match[1].toLowerCase();
  const mime = rawMime === "image/jpg" ? "image/jpeg" : rawMime;
  try {
    const binary = atob(match[2].replace(/\s+/g, ""));
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return new File([bytes], `${baseName}.${MIME_EXT[rawMime] || "jpg"}`, { type: mime });
  } catch {
    return null;
  }
}
