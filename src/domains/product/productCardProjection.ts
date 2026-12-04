/**
 * Compacts oversized inline base64 gallery payloads (`data:image/...`) on product list/card
 * projections (`home-data`, `home-endless-grid`, `search`) while preserving the primary card image
 * and all product metadata. Full galleries remain intact on single-product detail endpoints.
 */

interface ProductCardLike {
  image?: unknown;
  images?: unknown;
  media?: unknown;
  [key: string]: unknown;
}

const isInlineDataUri = (val: unknown): val is string =>
  typeof val === "string" && val.startsWith("data:");

export function projectProductForCard<T extends object>(product: T): T {
  const item = product as T & ProductCardLike;
  let changed = false;
  let nextImages = item.images;
  let nextMedia = item.media;

  if (Array.isArray(item.images) && item.images.length > 1) {
    const hasSecondaryInline = item.images.slice(1).some(isInlineDataUri);
    if (hasSecondaryInline) {
      const primary =
        typeof item.image === "string" && item.image.length > 0
          ? item.image
          : item.images[0];
      nextImages = primary ? [primary] : [];
      changed = true;
    }
  }

  if (Array.isArray(item.media) && item.media.length > 1) {
    const hasSecondaryInlineMedia = item.media
      .slice(1)
      .some(
        (m) =>
          m &&
          typeof m === "object" &&
          "url" in m &&
          isInlineDataUri((m as { url?: unknown }).url)
      );
    if (hasSecondaryInlineMedia) {
      nextMedia = item.media.slice(0, 1);
      changed = true;
    }
  }

  if (!changed) return product;
  return {
    ...product,
    images: nextImages,
    media: nextMedia,
  };
}
