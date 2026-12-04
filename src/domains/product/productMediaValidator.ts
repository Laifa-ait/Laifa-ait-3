import crypto from "crypto";
import { validateFileContent } from "../../utils/fileSignatureValidator";

export interface ProductMediaValidationResult {
  isValid: boolean;
  error?: string;
  field?: string;
}

export interface ProductMediaValidationOptions {
  /**
   * Existing Firestore product document when handling an UPDATE (PUT).
   * Allows unchanged legacy raster Base64 strings already stored before migration
   * so sellers can still update stock/price/description without disruption,
   * while strictly blocking any newly introduced Base64 string or unsafe URI.
   */
  existingProduct?: Record<string, unknown>;
}

export interface ParsedBase64Image {
  mimeType: "image/jpeg" | "image/png" | "image/webp" | "image/gif";
  extension: "jpg" | "png" | "webp" | "gif";
  buffer: Buffer;
  sha256Short: string;
}

const MAX_IMAGES_COUNT = 15;
const MAX_MEDIA_COUNT = 20;
const MAX_URL_LENGTH = 2048;
const MAX_BASE64_IMAGE_BYTES = 10 * 1024 * 1024; // 10 Mo

const DANGEROUS_SCHEME_REGEX = /^(javascript:|vbscript:|file:|data:text\/html|data:image\/svg\+xml|data:application\/)/i;
const ALLOWED_RASTER_DATA_URI_REGEX = /^data:(image\/(?:jpeg|jpg|png|webp|gif));base64,([A-Za-z0-9+/=\s]+)$/i;

const MIME_TO_EXT: Record<string, "jpg" | "png" | "webp" | "gif"> = {
  "image/jpeg": "jpg",
  "image/jpg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
};

function isAllowedRemoteOrRelativeUrl(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return true;
  if (trimmed.length > MAX_URL_LENGTH) return false;
  if (trimmed.startsWith("/")) return !trimmed.startsWith("//");
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

function collectExistingLegacyRasterDataUris(existing?: Record<string, unknown>): Set<string> {
  const allowed = new Set<string>();
  if (!existing) return allowed;

  const maybeAdd = (val: unknown): void => {
    if (typeof val !== "string") return;
    const trimmed = val.trim();
    if (ALLOWED_RASTER_DATA_URI_REGEX.test(trimmed)) {
      allowed.add(trimmed);
    }
  };

  maybeAdd(existing.image);
  if (Array.isArray(existing.images)) {
    existing.images.forEach(maybeAdd);
  }
  if (Array.isArray(existing.media)) {
    existing.media.forEach((entry) => {
      if (entry && typeof entry === "object" && "url" in entry) {
        maybeAdd((entry as { url?: unknown }).url);
      }
    });
  }
  if (Array.isArray(existing.variants)) {
    existing.variants.forEach((variant) => {
      if (variant && typeof variant === "object" && "image" in variant) {
        maybeAdd((variant as { image?: unknown }).image);
      }
    });
  }

  return allowed;
}

function validateSingleMediaValue(
  value: unknown,
  field: string,
  legacyAllowedSet: Set<string>
): ProductMediaValidationResult {
  if (value === undefined || value === null || value === "") {
    return { isValid: true };
  }
  if (typeof value !== "string") {
    return {
      isValid: false,
      field,
      error: `Format média invalide pour le champ "${field}".`,
    };
  }

  const trimmed = value.trim();
  if (!trimmed) return { isValid: true };

  if (DANGEROUS_SCHEME_REGEX.test(trimmed)) {
    return {
      isValid: false,
      field,
      error: `URL non autorisée dans "${field}" (protocole ou format interdit).`,
    };
  }

  if (trimmed.toLowerCase().startsWith("data:")) {
    if (legacyAllowedSet.has(trimmed)) {
      return { isValid: true };
    }
    return {
      isValid: false,
      field,
      error:
        "Les images encodées en Base64 ne sont plus autorisées dans les produits. Veuillez importer vos images via le stockage sécurisé Firebase Storage.",
    };
  }

  if (!isAllowedRemoteOrRelativeUrl(trimmed)) {
    return {
      isValid: false,
      field,
      error: `URL média invalide ou trop longue pour le champ "${field}".`,
    };
  }

  return { isValid: true };
}

/**
 * Validates all media fields of a product creation or update payload.
 * Blocks new inline Base64 strings and unsafe URI schemes across image, images[],
 * media[], variants[].image, video, and sellerLogo.
 */
export function validateProductMediaPayload(
  payload: Record<string, unknown>,
  options: ProductMediaValidationOptions = {}
): ProductMediaValidationResult {
  const legacyAllowedSet = collectExistingLegacyRasterDataUris(options.existingProduct);

  const directFields = ["image", "video", "sellerLogo"] as const;
  for (const field of directFields) {
    if (field in payload) {
      const res = validateSingleMediaValue(payload[field], field, legacyAllowedSet);
      if (!res.isValid) return res;
    }
  }

  if ("images" in payload && payload.images !== undefined) {
    if (!Array.isArray(payload.images)) {
      return { isValid: false, field: "images", error: "Le champ images doit être un tableau." };
    }
    if (payload.images.length > MAX_IMAGES_COUNT) {
      return {
        isValid: false,
        field: "images",
        error: `Maximum ${MAX_IMAGES_COUNT} images autorisées par produit.`,
      };
    }
    for (let i = 0; i < payload.images.length; i++) {
      const res = validateSingleMediaValue(payload.images[i], `images[${i}]`, legacyAllowedSet);
      if (!res.isValid) return res;
    }
  }

  if ("media" in payload && payload.media !== undefined) {
    if (!Array.isArray(payload.media)) {
      return { isValid: false, field: "media", error: "Le champ media doit être un tableau." };
    }
    if (payload.media.length > MAX_MEDIA_COUNT) {
      return {
        isValid: false,
        field: "media",
        error: `Maximum ${MAX_MEDIA_COUNT} médias autorisés par produit.`,
      };
    }
    for (let i = 0; i < payload.media.length; i++) {
      const item = payload.media[i];
      if (item && typeof item === "object" && "url" in item) {
        const res = validateSingleMediaValue(
          (item as { url?: unknown }).url,
          `media[${i}].url`,
          legacyAllowedSet
        );
        if (!res.isValid) return res;
      }
    }
  }

  if ("variants" in payload && Array.isArray(payload.variants)) {
    for (let i = 0; i < payload.variants.length; i++) {
      const variant = payload.variants[i];
      if (variant && typeof variant === "object" && "image" in variant) {
        const res = validateSingleMediaValue(
          (variant as { image?: unknown }).image,
          `variants[${i}].image`,
          legacyAllowedSet
        );
        if (!res.isValid) return res;
      }
    }
  }

  return { isValid: true };
}

/**
 * Decodes and validates a raster `data:image/*;base64,...` URI using strict
 * MIME allowlist, size ceiling, and binary magic-byte signature verification.
 */
export function parseBase64ImageDataUri(
  raw: string
): { ok: true; data: ParsedBase64Image } | { ok: false; error: string } {
  const trimmed = raw.trim();
  const match = ALLOWED_RASTER_DATA_URI_REGEX.exec(trimmed);
  if (!match) {
    return {
      ok: false,
      error: "Data URI non pris en charge (seuls JPEG, PNG, WebP et GIF Base64 sont acceptés).",
    };
  }

  const rawMime = match[1].toLowerCase();
  const normalizedMime = (rawMime === "image/jpg" ? "image/jpeg" : rawMime) as ParsedBase64Image["mimeType"];
  const extension = MIME_TO_EXT[normalizedMime];
  const base64Body = match[2].replace(/\s+/g, "");

  const estimatedBytes = Math.ceil((base64Body.length * 3) / 4);
  if (estimatedBytes <= 0 || estimatedBytes > MAX_BASE64_IMAGE_BYTES) {
    return {
      ok: false,
      error: "Image Base64 vide ou supérieure à la limite de 10 Mo.",
    };
  }

  const buffer = Buffer.from(base64Body, "base64");
  if (buffer.length === 0 || buffer.length > MAX_BASE64_IMAGE_BYTES) {
    return {
      ok: false,
      error: "Tampon d'image décodé vide ou supérieur à 10 Mo.",
    };
  }

  const sigCheck = validateFileContent(buffer, `migrated.${extension}`, normalizedMime);
  if (!sigCheck.isValid) {
    return {
      ok: false,
      error: sigCheck.error || "Signature binaire d'image invalide.",
    };
  }

  const sha256Short = crypto.createHash("sha256").update(buffer).digest("hex").slice(0, 12);
  return {
    ok: true,
    data: {
      mimeType: normalizedMime,
      extension,
      buffer,
      sha256Short,
    },
  };
}
