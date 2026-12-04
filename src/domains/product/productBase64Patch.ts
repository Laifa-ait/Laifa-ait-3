/**
 * Pure helpers to locate and replace inline `data:image/*` slots in product documents.
 */

export function isDataImageString(val: unknown): val is string {
  return typeof val === "string" && val.trim().toLowerCase().startsWith("data:image/");
}

export function sanitizePathSegment(raw: unknown, fallback: string): string {
  const cleaned = String(raw || "")
    .replace(/[^a-zA-Z0-9_-]/g, "")
    .slice(0, 64);
  return cleaned || fallback;
}

export function collectProductBase64Slots(data: Record<string, unknown>): string[] {
  const slots: string[] = [];

  if (isDataImageString(data.image)) {
    slots.push(data.image.trim());
  }

  if (Array.isArray(data.images)) {
    for (const item of data.images) {
      if (isDataImageString(item)) slots.push(item.trim());
    }
  }

  if (Array.isArray(data.media)) {
    for (const item of data.media) {
      if (item && typeof item === "object" && "url" in item) {
        const url = (item as { url?: unknown }).url;
        if (isDataImageString(url)) slots.push(url.trim());
      }
    }
  }

  if (Array.isArray(data.variants)) {
    for (const variant of data.variants) {
      if (variant && typeof variant === "object" && "image" in variant) {
        const img = (variant as { image?: unknown }).image;
        if (isDataImageString(img)) slots.push(img.trim());
      }
    }
  }

  return slots;
}

export function applyStorageUrlsToProduct(
  data: Record<string, unknown>,
  urlMap: Map<string, string>
): Record<string, unknown> {
  const patch: Record<string, unknown> = {};

  if (isDataImageString(data.image)) {
    const mapped = urlMap.get(data.image.trim());
    if (mapped) patch.image = mapped;
  }

  if (Array.isArray(data.images)) {
    let changed = false;
    const nextImages = data.images.map((item) => {
      if (isDataImageString(item)) {
        const mapped = urlMap.get(item.trim());
        if (mapped) {
          changed = true;
          return mapped;
        }
      }
      return item;
    });
    if (changed) patch.images = nextImages;
  }

  if (Array.isArray(data.media)) {
    let changed = false;
    const nextMedia = data.media.map((item) => {
      if (item && typeof item === "object" && "url" in item) {
        const record = item as Record<string, unknown>;
        if (isDataImageString(record.url)) {
          const mapped = urlMap.get(record.url.trim());
          if (mapped) {
            changed = true;
            return { ...record, url: mapped };
          }
        }
      }
      return item;
    });
    if (changed) patch.media = nextMedia;
  }

  if (Array.isArray(data.variants)) {
    let changed = false;
    const nextVariants = data.variants.map((variant) => {
      if (variant && typeof variant === "object" && "image" in variant) {
        const record = variant as Record<string, unknown>;
        if (isDataImageString(record.image)) {
          const mapped = urlMap.get(record.image.trim());
          if (mapped) {
            changed = true;
            return { ...record, image: mapped };
          }
        }
      }
      return variant;
    });
    if (changed) patch.variants = nextVariants;
  }

  return patch;
}
