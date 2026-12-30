import crypto from "crypto";
import type { StoreConfig } from "../domains/seller/customPage.types";
export { isSafeStudioUrl } from "./studioUrlSecurity";

const DANGEROUS_OBJECT_KEYS = new Set([
  "__proto__",
  "constructor",
  "prototype",
  "isAdmin",
  "customClaims",
  "permissions",
  "sellerTrustScore",
  "trustScore",
  "kycStatus",
  "twoFactorSecret",
]);

const DOM_EVENTS = "abort|auxclick|beforeinput|beforetoggle|begin|blur|cancel|change|click|close|contextmenu|copy|cut|dblclick|drag(?:end|enter|leave|over|start)?|drop|end(?:ed)?|error|focus(?:in|out)?|formdata|fullscreenchange|input|invalid|key(?:down|press|up)|load(?:eddata|edmetadata|start)?|mouse(?:down|enter|leave|move|out|over|up)|paste|pause|play|playing|pointer(?:cancel|down|enter|leave|move|out|over|up)|repeat|reset|resize|scroll|search|seeked|select|show|submit|toggle|touch(?:cancel|end|move|start)|transition(?:end|run|start)|animation(?:end|iteration|start)|volumechange|wheel";
const XSS_DANGEROUS_PATTERNS = new RegExp(`<\\s*\\/?\\s*(?:script|iframe|object|embed|applet|meta|link|style|base|form|svg|foreignobject)\\b|\\bon(?:${DOM_EVENTS})\\s*=|javascript\\s*:|vbscript\\s*:|data\\s*:\\s*text\\/html|xlink:href\\s*=\\s*["']?\\s*javascript:`, "gi");

const SAFE_CSS_POSITION_REGEX = /^[0-9a-zA-Z%\s.-]{1,40}$/;
const SAFE_PIXEL_ID_REGEX = /^[a-zA-Z0-9_-]{1,64}$/;

const ALLOWED_ANALYTICS_EVENTS = new Set([
  "store_view",
  "product_view",
  "product_click",
  "add_to_cart",
  "checkout_start",
  "whatsapp_click",
  "share_store",
  "category_view",
  "directory_search_click",
]);

/** Supprime récursivement les clés de Prototype Pollution et les vecteurs XSS. */
export function sanitizeStudioPayloadDeep<T>(input: T, depth = 0, parentKey?: string): T {
  if (depth > 12 || input === null || input === undefined) return input;

  if (typeof input === "string") {
    return sanitizeStudioText(input) as unknown as T;
  }

  if (Array.isArray(input)) {
    const maxLen = parentKey === "mediaGallery" ? 500 : 150;
    return input.slice(0, maxLen).map((item) => sanitizeStudioPayloadDeep(item, depth + 1, parentKey)) as unknown as T;
  }

  if (typeof input === "object") {
    const cleanObj: Record<string, unknown> = Object.create(null);
    for (const [key, value] of Object.entries(input as Record<string, unknown>)) {
      if (DANGEROUS_OBJECT_KEYS.has(key) || key.startsWith("__") || key.startsWith("$")) {
        continue;
      }
      cleanObj[key] = sanitizeStudioPayloadDeep(value, depth + 1, key);
    }
    return { ...cleanObj } as T;
  }

  return input;
}

function stripControlChars(raw: string): string {
  let out = "";
  for (let i = 0; i < raw.length; i++) {
    const code = raw.charCodeAt(i);
    if (code !== 0) out += raw[i];
  }
  return out;
}

/**
 * Nettoie un texte libre du Studio contre l'injection de balises <script>, <iframe>,
 * gestionnaires d'événements inline (onerror=, onload=) et URIs javascript:/vbscript:.
 */
export function sanitizeStudioText(raw: string): string {
  if (typeof raw !== "string") return "";
  let current = stripControlChars(raw);
  for (let pass = 0; pass < 5; pass++) {
    XSS_DANGEROUS_PATTERNS.lastIndex = 0;
    const next = current.replace(XSS_DANGEROUS_PATTERNS, "");
    if (next === current) break;
    current = next;
  }
  return current;
}

/**
 * Nettoie une valeur de positionnement CSS (object-position / background-position)
 * pour empêcher toute évasion de propriété CSS (; background-image: url(...)).
 */
export function sanitizeCssPositionValue(raw?: string, fallback = "50% 50%"): string {
  if (!raw || typeof raw !== "string") return fallback;
  const trimmed = raw.trim();
  if (!SAFE_CSS_POSITION_REGEX.test(trimmed) || /[:;{}()<>\\]/.test(trimmed)) {
    return fallback;
  }
  return trimmed;
}

/**
 * Nettoie un identifiant de Pixel Marketing (Meta, TikTok, GA4) pour empêcher toute injection.
 */
export function sanitizePixelId(raw?: string): string | undefined {
  if (!raw || typeof raw !== "string") return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  return SAFE_PIXEL_ID_REGEX.test(trimmed) ? trimmed : undefined;
}

const SCRYPT_HASH_PREFIX = "scrypt$";
const SCRYPT_KEY_LENGTH = 64;

export function isHashedStorePassword(value?: string): boolean {
  return typeof value === "string" && value.startsWith(SCRYPT_HASH_PREFIX);
}

/**
 * Hache un code d'accès pré-lancement avec scrypt et un sel aléatoire unique (16 octets).
 */
export function hashStorePrelaunchPassword(plainCode: string): string {
  const normalized = (plainCode || "").trim();
  if (!normalized) return "";
  if (isHashedStorePassword(normalized)) return normalized;
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(normalized, salt, SCRYPT_KEY_LENGTH).toString("hex");
  return `${SCRYPT_HASH_PREFIX}${salt}$${derived}`;
}

/**
 * Fusionne storeStatus lors d'une mise à jour vendeur en hachant tout nouveau code VIP,
 * en conservant l'empreinte existante si le champ est omis, et en supprimant sur clearPassword.
 */
export function resolveMergedStoreStatus(
  baseStatus?: StoreConfig["storeStatus"],
  incomingStatus?: StoreConfig["storeStatus"]
): StoreConfig["storeStatus"] {
  const mergedMode = incomingStatus?.mode ?? baseStatus?.mode ?? "open";
  const mergedMessage =
    incomingStatus?.vacationMessage !== undefined
      ? incomingStatus.vacationMessage
      : baseStatus?.vacationMessage;
  if (incomingStatus?.clearPassword === true) {
    return { mode: mergedMode, ...(mergedMessage !== undefined ? { vacationMessage: mergedMessage } : {}) };
  }
  const incomingCode =
    typeof incomingStatus?.passwordProtectionCode === "string"
      ? incomingStatus.passwordProtectionCode.trim()
      : "";
  const incomingLegacy =
    typeof incomingStatus?.storefrontPassword === "string"
      ? incomingStatus.storefrontPassword.trim()
      : "";
  const rawNewSecret = incomingCode || incomingLegacy;
  const existingCode = baseStatus?.passwordProtectionCode?.trim() || "";
  const existingLegacy = baseStatus?.storefrontPassword?.trim() || "";
  const nextSecret = rawNewSecret
    ? hashStorePrelaunchPassword(rawNewSecret)
    : existingCode
      ? (isHashedStorePassword(existingCode) ? existingCode : hashStorePrelaunchPassword(existingCode))
      : existingLegacy
        ? (isHashedStorePassword(existingLegacy) ? existingLegacy : hashStorePrelaunchPassword(existingLegacy))
        : "";
  return {
    mode: mergedMode,
    ...(mergedMessage !== undefined ? { vacationMessage: mergedMessage } : {}),
    ...(nextSecret ? { passwordProtectionCode: nextSecret } : {}),
  };
}

/**
 * Supprime les empreintes/mots de passe VIP avant de renvoyer StoreConfig au vendeur.
 */
export function redactStorePasswordHashForSeller(config: StoreConfig): StoreConfig {
  const rawStatus = config.storeStatus;
  if (!rawStatus) return config;
  const hasPassword = Boolean(
    rawStatus.passwordProtectionCode?.trim() || rawStatus.storefrontPassword?.trim()
  );
  return {
    ...config,
    storeStatus: {
      mode: rawStatus.mode || "open",
      ...(rawStatus.vacationMessage !== undefined ? { vacationMessage: rawStatus.vacationMessage } : {}),
      isPasswordProtected: hasPassword,
    },
  };
}

/**
 * Supprime les secrets (passwordProtectionCode, storefrontPassword) et les pages brouillons
 * avant d'exposer StoreConfig sur les endpoints publics (/api/v1/public/stores/*).
 */
export function redactStoreConfigForPublic(config: StoreConfig): StoreConfig & {
  storeStatus?: {
    mode: "open" | "vacation" | "password";
    vacationMessage?: string;
    isPasswordProtected?: boolean;
  };
} {
  const rawStatus = config.storeStatus;
  const hasPassword = Boolean(
    (rawStatus?.passwordProtectionCode && rawStatus.passwordProtectionCode.trim()) ||
      (rawStatus?.storefrontPassword && rawStatus.storefrontPassword.trim())
  );

  const publishedCustomPages = Array.isArray(config.customPages)
    ? config.customPages.filter((cp) => cp.isPublished !== false)
    : undefined;

  return {
    ...config,
    customPages: publishedCustomPages,
    storeStatus: rawStatus
      ? {
          mode: rawStatus.mode || "open",
          vacationMessage: rawStatus.vacationMessage,
          isPasswordProtected: hasPassword,
        }
      : { mode: "open", isPasswordProtected: false },
  };
}

/**
 * Vérifie en temps constant (Anti-Timing Attack) le code d'accès VIP d'une boutique en mode Pré-lancement.
 * Prend en charge les empreintes scrypt$<salt>$<hash> et les anciens codes en clair (migration transparente).
 */
export function verifyStorePrelaunchPassword(
  storedConfig: StoreConfig,
  candidateCode: string
): boolean {
  const secret =
    storedConfig.storeStatus?.passwordProtectionCode?.trim() ||
    storedConfig.storeStatus?.storefrontPassword?.trim() ||
    "";
  const candidate = (candidateCode || "").trim();
  if (!secret || !candidate) return false;

  if (isHashedStorePassword(secret)) {
    const parts = secret.split("$");
    if (parts.length !== 3 || !parts[1] || !parts[2] || parts[2].length !== SCRYPT_KEY_LENGTH * 2) {
      return false;
    }
    try {
      const expectedBuf = Buffer.from(parts[2], "hex");
      const derivedBuf = crypto.scryptSync(candidate, parts[1], SCRYPT_KEY_LENGTH);
      return expectedBuf.length === derivedBuf.length && crypto.timingSafeEqual(expectedBuf, derivedBuf);
    } catch {
      return false;
    }
  }

  const secretHash = crypto.createHash("sha256").update(secret, "utf8").digest();
  const candidateHash = crypto.createHash("sha256").update(candidate, "utf8").digest();
  return crypto.timingSafeEqual(secretHash, candidateHash);
}

/**
 * Valide et borne un événement analytique public pour bloquer l'injection de clés ou le flooding.
 */
export function sanitizeTrackEventPayload(body: Record<string, unknown>): {
  valid: boolean;
  eventType: string;
  productId?: string;
  source: string;
} {
  const rawEvent = typeof body?.eventType === "string" ? body.eventType.trim() : "";
  if (!ALLOWED_ANALYTICS_EVENTS.has(rawEvent)) {
    return { valid: false, eventType: "", source: "direct" };
  }
  const productId =
    typeof body?.productId === "string" && /^[a-zA-Z0-9_-]{1,80}$/.test(body.productId.trim())
      ? body.productId.trim()
      : undefined;
  const rawSource = typeof body?.source === "string" ? body.source.trim() : "direct";
  const source = /^[a-zA-Z0-9_.-]{1,40}$/.test(rawSource) ? rawSource : "direct";
  return { valid: true, eventType: rawEvent, productId, source };
}
