import { z } from "zod";
import { isSafeStudioUrl, sanitizeStudioText } from "../../../security/studioCyberSecurity";
import {
  isOversizedInlineDataUri,
  OVERSIZED_INLINE_MEDIA_ERROR_MSG,
} from "../../../security/studioInlineMediaGuard";

const SAFE_HEX_LITERAL_SRC = "#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})";
const HEX_OR_TRANSPARENT_REGEX = /^(#([0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})|transparent)$/i;
const SAFE_SECTION_STYLE_COLOR_REGEX = new RegExp(
  `^(?:${SAFE_HEX_LITERAL_SRC}|transparent|var\\(--store-scheme-(?:light|sand|dark)-(?:bg|ink|muted|accent|accent-text),\\s*(?:${SAFE_HEX_LITERAL_SRC}|var\\(--store-(?:surface|canvas|ink|muted|primary|accent),\\s*${SAFE_HEX_LITERAL_SRC}\\))\\))$`,
  "i"
);
const SAFE_SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

// Safe URL validator ensuring no javascript:, data:text/html, poisoned SVG, or oversized inline base64 is permitted
const safeMediaUrl = z
  .string()
  .max(500000)
  .refine((val) => isSafeStudioUrl(val), "L'URL du média doit être un lien sécurisé HTTPS ou un chemin valide sans script")
  .refine((val) => !isOversizedInlineDataUri(val), OVERSIZED_INLINE_MEDIA_ERROR_MSG);

const optionalSafeMediaUrl = z
  .union([safeMediaUrl, z.literal(""), z.null()])
  .optional()
  .transform((val) => (val === null ? undefined : val));

const MAX_PUCK_DATA_BYTES = 750_000;
const MAX_PUCK_DATA_DEPTH = 12;
const PUCK_DANGEROUS_KEYS = new Set(["__proto__", "constructor", "prototype"]);
const PUCK_UNSAFE_STRING_REGEX =
  /javascript\s*:|vbscript\s*:|data\s*:\s*text\/html|data\s*:\s*image\/svg\+xml|<\s*script\b|\bon(?:abort|blur|change|click|contextmenu|dblclick|drag(?:end|enter|leave|over|start)?|drop|error|focus(?:in|out)?|input|invalid|key(?:down|press|up)|load(?:eddata|edmetadata|start)?|mouse(?:down|enter|leave|move|out|over|up)|paste|pointer(?:cancel|down|enter|leave|move|out|over|up)|reset|resize|scroll|select|submit|toggle|touch(?:cancel|end|move|start)|wheel)\s*=/i;
const PUCK_URL_KEY_REGEX =
  /^(?:url|href|src|link|website|image|video|poster|banner|logo|ogImage|backgroundImage(?:Mobile|Tablet|Desktop)?|bentoTopCardImage|bentoBottomCardImage|spotlightProductImage)$|(?:Url|Href|Src|Link|Uri|(?:image|video|poster|media|banner|logo)Source)$/i;

function isUnsafePuckNode(node: unknown, depth: number): string | null {
  if (depth > MAX_PUCK_DATA_DEPTH) {
    return `La profondeur d'imbrication de puckData dépasse la limite autorisée (${MAX_PUCK_DATA_DEPTH} niveaux).`;
  }
  if (node === null || node === undefined) {
    return null;
  }
  if (typeof node === "string") {
    let candidate = node;
    for (let p = 0; p < 2; p++) {
      try {
        const next = decodeURIComponent(candidate);
        if (next === candidate) break;
        candidate = next;
      } catch {
        break;
      }
    }
    if (PUCK_UNSAFE_STRING_REGEX.test(node) || PUCK_UNSAFE_STRING_REGEX.test(candidate)) {
      return "Contenu non sécurisé détecté dans puckData.";
    }
    return null;
  }
  if (typeof node !== "object") {
    return null;
  }
  if (Array.isArray(node)) {
    for (let i = 0; i < node.length; i++) {
      const err = isUnsafePuckNode(node[i], depth + 1);
      if (err) return err;
    }
    return null;
  }

  const record = node as Record<string, unknown>;
  const keys = Object.getOwnPropertyNames(record);
  for (let i = 0; i < keys.length; i++) {
    const key = keys[i];
    if (PUCK_DANGEROUS_KEYS.has(key)) {
      return `Clé interdite détectée dans puckData : ${key}.`;
    }
    const val = record[key];
    if (typeof val === "string") {
      if (PUCK_UNSAFE_STRING_REGEX.test(val)) {
        return `Contenu non sécurisé détecté dans puckData (${key}).`;
      }
      if (PUCK_URL_KEY_REGEX.test(key) && val.trim().length > 0) {
        const isSafeBinding = /^\{\{\s*(?:product\.image|store\.(?:logoUrl|bannerUrl))\s*\}\}$/.test(val.trim());
        if (!isSafeBinding && !isSafeStudioUrl(val)) {
          return `URL non sécurisée détectée dans puckData (${key}).`;
        }
      }
    } else {
      const nestedErr = isUnsafePuckNode(val, depth + 1);
      if (nestedErr) return nestedErr;
    }
  }
  return null;
}

export const safePuckDataSchema = z
  .custom<Record<string, unknown>>(
    (val) => typeof val === "object" && val !== null && !Array.isArray(val),
    "puckData doit être un objet JSON valide."
  )
  .superRefine((data, ctx) => {
    let serialized: string;
    try {
      serialized = JSON.stringify(data);
    } catch {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Impossible de sérialiser puckData en JSON valide.",
      });
      return;
    }
    const byteLength = new TextEncoder().encode(serialized).byteLength;
    if (byteLength > MAX_PUCK_DATA_BYTES) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `Le volume de puckData dépasse la limite autorisée (${MAX_PUCK_DATA_BYTES} octets).`,
      });
      return;
    }
    const violation = isUnsafePuckNode(data, 0);
    if (violation) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: violation,
      });
    }
  })
  .nullable()
  .optional();

const hexColor = z
  .union([
    z.string().trim().regex(HEX_OR_TRANSPARENT_REGEX, "Format hexadécimal invalide (#RRGGBB)"),
    z.literal(""),
    z.null(),
  ])
  .optional()
  .transform((val) => {
    if (val === null || val === "" || val === undefined) return undefined;
    return val.toLowerCase() === "transparent" ? "transparent" : val;
  });

const sectionStyleColor = z
  .union([
    z.string().trim().regex(SAFE_SECTION_STYLE_COLOR_REGEX, "Format couleur invalide (#RRGGBB ou jeton de thème)"),
    z.literal(""),
    z.null(),
  ])
  .optional()
  .transform((val) => {
    if (val === null || val === "" || val === undefined) return undefined;
    return val.toLowerCase() === "transparent" ? "transparent" : val;
  });

const optStr = (max = 500) =>
  z
    .union([z.string().max(max), z.null()])
    .optional()
    .transform((val) => (val === null || val === undefined ? undefined : sanitizeStudioText(val)));

const surfaceTextureEnum = z
  .enum(["none", "film-grain", "cotton-paper", "zellige-watermark", "silk-mesh", "architectural-grid"])
  .nullable()
  .optional()
  .transform((v) => v ?? undefined);

const ambientLightingEnum = z
  .enum(["natural", "golden-hour", "spotlight-atelier", "neon-aura"])
  .nullable()
  .optional()
  .transform((v) => v ?? undefined);

const cardMaterialEnum = z
  .enum(["solid-matte", "frosted-crystal", "velvet-shadow"])
  .nullable()
  .optional()
  .transform((v) => v ?? undefined);

const frameShapeEnum = z
  .enum([
    "sharp-couture",
    "soft-modern",
    "arch-minimal",
    "casbah-arch",
    "medallion-oval",
    "polaroid-atelier",
    "chamfered-tech",
    "none",
    "rounded",
    "pill",
    "arch",
    "cut-corners",
    "blob",
    "diamond",
  ])
  .nullable()
  .optional()
  .transform((v) => v ?? undefined);

const headingAccentStyleEnum = z
  .enum(["accent-color", "metallic-gold", "copper-bronze"])
  .nullable()
  .optional()
  .transform((v) => v ?? undefined);

const headingUnderlineStyleEnum = z
  .enum(["hairline", "brush-stroke", "golden-wave"])
  .nullable()
  .optional()
  .transform((v) => v ?? undefined);

const studioShadowEnum = z.enum([
  "none",
  "sm",
  "md",
  "lg",
  "xl",
  "floating",
  "glow",
  "brutal",
  "soft",
  "strong",
]);

export const sectionStylesSchema = z
  .object({
    backgroundColor: sectionStyleColor,
    textColor: sectionStyleColor,
    paddingY: z.union([z.enum(["sm", "md", "lg", "xl"]), z.number().min(0).max(240), z.null()]).optional().transform((v) => (v === null ? undefined : v)),
    paddingX: z.union([z.number().min(0).max(200), z.null()]).optional().transform((v) => (v === null ? undefined : v)),
    containerWidth: z.union([z.enum(["contained", "full", "narrow"]), z.null()]).optional().transform((v) => (v === null ? undefined : v)),
    borderRadius: z.union([z.enum(["none", "sm", "md", "lg", "xl", "2xl", "full"]), z.number().min(0).max(120), z.null()]).optional().transform((v) => (v === null ? undefined : v)),
    divider: z.union([z.enum(["none", "wave", "slant", "curve"]), z.null()]).optional().transform((v) => (v === null ? undefined : v)),
    animation: z.union([z.enum(["none", "fade", "slide-up", "zoom"]), z.null()]).optional().transform((v) => (v === null ? undefined : v)),
    shadow: z.union([studioShadowEnum, z.null()]).optional().transform((v) => (v === null ? undefined : v)),
    surfaceTexture: surfaceTextureEnum,
    ambientLighting: ambientLightingEnum,
    cardMaterial: cardMaterialEnum,
    frameShape: frameShapeEnum,
    letterSpacing: z.number().min(-0.1).max(0.5).nullable().optional().transform((v) => v ?? undefined),
    lineHeight: z.number().min(0.8).max(2.2).nullable().optional().transform((v) => v ?? undefined),
    headingAccentStyle: headingAccentStyleEnum,
    headingUnderlineStyle: headingUnderlineStyleEnum,
  })
  .passthrough()
  .optional();

const commonSectionSettings = {
  hideOnMobile: z.boolean().nullable().optional().transform((v) => Boolean(v)),
  hideOnDesktop: z.boolean().nullable().optional().transform((v) => Boolean(v)),
  anchorId: optStr(120),
  textAlignment: z.union([z.enum(["left", "center", "right"]), z.null()]).optional().transform((v) => v ?? undefined),
};

const productCardDesignSchemaFields = {
  cardStyle: z.enum(["modern", "minimal", "bordered", "elevated"]).nullable().optional().transform((v) => v ?? undefined),
  cardAspectRatio: z.enum(["1/1", "4/5", "4/3", "16/9"]).nullable().optional().transform((v) => v ?? undefined),
  cardImagePosition: z.enum(["top", "center", "bottom"]).nullable().optional().transform((v) => v ?? undefined),
  cardImageFit: z.enum(["cover", "contain"]).nullable().optional().transform((v) => v ?? undefined),
  columnsDesktop: z.union([z.literal(2), z.literal(3), z.literal(4), z.number().int().min(1).max(6)]).nullable().optional().transform((v) => v ?? undefined),
  cardAccentColor: hexColor,
  showStockBadge: z.boolean().nullable().optional().transform((v) => (v === null ? undefined : v)),
  showCategory: z.boolean().nullable().optional().transform((v) => (v === null ? undefined : v)),
  showCtaButton: z.boolean().nullable().optional().transform((v) => (v === null ? undefined : v)),
  ctaLabel: optStr(60),
  showCountdown: z.boolean().nullable().optional().transform((v) => (v === null ? undefined : v)),
  countdownLabel: optStr(120),
  countdownSubtitle: optStr(240),
  countdownEndDate: optStr(60),
  countdownStyle: z.enum(["dark-pro", "minimal-pill", "warm-sunset", "nordic-fresh", "y2k-pink", "theme-match"]).nullable().optional().transform((v) => v ?? undefined),
  countdownBgColor: hexColor,
  countdownTextColor: hexColor,
  countdownAccentColor: hexColor,
  showColorSwatches: z.boolean().nullable().optional().transform((v) => (v === null ? undefined : v)),
  colorSwatches: z.array(z.string()).max(10).optional(),
  showSizeChips: z.boolean().nullable().optional().transform((v) => (v === null ? undefined : v)),
  sizeChips: z.array(z.string()).max(10).optional(),
  showStockProgress: z.boolean().nullable().optional().transform((v) => (v === null ? undefined : v)),
  soldCount: z.number().int().min(0).optional(),
  totalStock: z.number().int().min(1).optional(),
  showWishlistButton: z.boolean().nullable().optional().transform((v) => (v === null ? undefined : v)),
  showRatingStars: z.boolean().nullable().optional().transform((v) => (v === null ? undefined : v)),
  ratingValue: z.number().min(0).max(5).optional(),
};

const bannerContentPositionEnum = z
  .enum([
    "top-left",
    "top-center",
    "top-right",
    "center-left",
    "center",
    "center-right",
    "bottom-left",
    "bottom-center",
    "bottom-right",
  ])
  .nullable()
  .optional()
  .transform((v) => v ?? undefined);

const heroLayoutModelEnum = z.enum([
  "editorial-split",
  "cinema-full",
  "bento-hero",
  "arch-palace",
  "glass-dock",
  "product-spotlight",
  "atelier-collage",
  "magazine-ssense",
  "flash-offer",
  "lookbook-hotspots",
  "full-bleed",
  "split",
  "arch",
  "gallery",
  "diptych",
  "minimal",
]);

const heroHotspotSchema = z
  .object({
    id: z.string().min(1).max(60),
    x: z.number().min(0).max(100),
    y: z.number().min(0).max(100),
    label: z.string().max(120),
    price: optStr(60),
    badge: optStr(60),
    link: optStr(3000),
    productId: optStr(120),
  })
  .passthrough();

// 1. Hero Banner
const heroBannerSchema = z.object({
  id: z.string().min(1),
  type: z.literal("hero_banner"),
  title: optStr(160),
  settings: z
    .object({
      ...commonSectionSettings,
      title: z.string().max(200).nullable().optional().transform((v) => v ?? "Bienvenue dans notre boutique"),
      subtitle: optStr(400),
      badgeText: optStr(80),
      imageUrl: optionalSafeMediaUrl.transform((v) => v ?? ""),
      tabletImageUrl: optionalSafeMediaUrl,
      mobileImageUrl: optionalSafeMediaUrl,
      backgroundImage: optionalSafeMediaUrl,
      backgroundImageMobile: optionalSafeMediaUrl,
      backgroundVideoUrl: optionalSafeMediaUrl,
      ctaText: optStr(80),
      ctaLink: optStr(3000),
      textAlignment: z.enum(["left", "center", "right"]).nullable().optional().transform((v) => v || "center"),
      verticalAlignment: z.enum(["top", "center", "bottom"]).nullable().optional().transform((v) => v ?? undefined),
      contentPosition: bannerContentPositionEnum,
      overlayOpacity: z.number().min(0).max(100).nullable().optional().transform((v) => v ?? 35),
      imagePositionDesktop: optStr(60),
      imagePositionTablet: optStr(60),
      imagePositionMobile: optStr(60),
      backgroundPosition: optStr(60),
      backgroundPositionTablet: optStr(60),
      backgroundPositionMobile: optStr(60),
      imageFit: z.enum(["cover", "contain"]).nullable().optional().transform((v) => v ?? undefined),
      imageAspectRatio: z.enum(["4/5", "1/1", "3/4", "16/9"]).nullable().optional().transform((v) => v ?? undefined),
      imageAspectRatioTablet: z.enum(["inherit", "4/5", "1/1", "3/4", "16/9"]).nullable().optional().transform((v) => v ?? undefined),
      imageAspectRatioMobile: z.enum(["inherit", "4/5", "1/1", "3/4", "16/9"]).nullable().optional().transform((v) => v ?? undefined),
      imageSide: z.enum(["right", "left"]).nullable().optional().transform((v) => v ?? undefined),
      splitRatio: z.enum(["60-40", "50-50", "40-60", "70-30", "30-70"]).nullable().optional().transform((v) => v ?? undefined),
      mobileStackOrder: z.enum(["image-first", "text-first"]).nullable().optional().transform((v) => v ?? undefined),
      imageShadow: studioShadowEnum.nullable().optional().transform((v) => v ?? undefined),
      bannerShadow: studioShadowEnum.nullable().optional().transform((v) => v ?? undefined),
      imageMargin: z.number().min(0).max(80).nullable().optional().transform((v) => (v === null ? undefined : v)),
      bannerHeightDesktop: z.enum(["sm", "md", "lg", "xl"]).nullable().optional().transform((v) => v ?? undefined),
      bannerHeightTablet: z.enum(["inherit", "sm", "md", "lg", "xl"]).nullable().optional().transform((v) => v ?? undefined),
      bannerHeightMobile: z.enum(["sm", "md", "lg", "xl"]).nullable().optional().transform((v) => v ?? undefined),
      badgeBgColor: hexColor,
      badgeTextColor: hexColor,
      badgeStyle: z.enum(["solid", "soft", "outline"]).nullable().optional().transform((v) => v ?? undefined),
      titleColor: hexColor,
      titleSizeDesktop: z.enum(["sm", "md", "lg", "xl"]).nullable().optional().transform((v) => v ?? undefined),
      titleSizeTablet: z.enum(["inherit", "sm", "md", "lg", "xl"]).nullable().optional().transform((v) => v ?? undefined),
      titleSizeMobile: z.enum(["sm", "md", "lg", "xl"]).nullable().optional().transform((v) => v ?? undefined),
      textShadow: z.enum(["none", "sm", "md", "lg", "soft", "strong"]).nullable().optional().transform((v) => v ?? undefined),
      subtitleColor: hexColor,
      ctaBgColor: hexColor,
      ctaTextColor: hexColor,
      ctaStyle: z.enum(["solid", "outline", "pill", "glass", "sharp", "rounded", "minimal"]).nullable().optional().transform((v) => v ?? undefined),
      ctaShadow: studioShadowEnum.nullable().optional().transform((v) => v ?? undefined),
      showBadge: z.boolean().nullable().optional().transform((v) => (v === null ? undefined : v)),
      showSubtitle: z.boolean().nullable().optional().transform((v) => (v === null ? undefined : v)),
      showCta: z.boolean().nullable().optional().transform((v) => (v === null ? undefined : v)),
      socialProofBadge: optStr(160),
      showSocialProofBadge: z.boolean().nullable().optional().transform((v) => (v === null ? undefined : v)),
      secondaryCtaText: optStr(80),
      secondaryCtaLink: optStr(3000),
      secondaryCtaStyle: z.enum(["solid", "outline", "pill", "glass", "sharp", "rounded", "minimal"]).nullable().optional().transform((v) => v ?? undefined),
      secondaryCtaShadow: studioShadowEnum.nullable().optional().transform((v) => v ?? undefined),
      secondaryCtaBgColor: hexColor,
      secondaryCtaTextColor: hexColor,
      showSecondaryCta: z.boolean().nullable().optional().transform((v) => (v === null ? undefined : v)),
      heroLayout: heroLayoutModelEnum.nullable().optional().transform((v) => v ?? undefined),
      heroLayoutTablet: z.union([z.literal("inherit"), heroLayoutModelEnum]).nullable().optional().transform((v) => v ?? undefined),
      heroLayoutMobile: z.union([z.literal("inherit"), heroLayoutModelEnum]).nullable().optional().transform((v) => v ?? undefined),
      secondaryImageUrl: optionalSafeMediaUrl,
      tertiaryImageUrl: optionalSafeMediaUrl,
      bentoTopCardImage: optionalSafeMediaUrl,
      bentoBottomCardImage: optionalSafeMediaUrl,
      spotlightProductImage: optionalSafeMediaUrl,
      spotlightProductId: optStr(120),
      hotspots: z.array(heroHotspotSchema).max(8).optional(),
      textFrame: z
        .object({
          enabled: z.boolean().optional(),
          placement: z.enum(["auto", "overlay", "docked-below", "docked-above"]).optional(),
          fillMode: z.enum(["solid", "gradient"]).optional(),
          bgColor: hexColor,
          gradientColor2: hexColor,
          gradientAngle: z.number().min(0).max(360).optional(),
          opacity: z.number().min(0).max(100).optional(),
          blurPx: z.number().min(0).max(24).optional(),
          borderWidthPx: z.number().min(0).max(6).optional(),
          borderStyle: z.enum(["solid", "dashed", "dotted", "double"]).optional(),
          borderColor: hexColor,
          borderOpacity: z.number().min(0).max(100).optional(),
          borderRadiusPx: z.number().min(0).max(48).optional(),
          paddingXPx: z.number().min(0).max(64).optional(),
          paddingYPx: z.number().min(0).max(64).optional(),
          maxWidthMode: z.enum(["auto", "custom", "full"]).optional(),
          maxWidthPx: z.number().min(240).max(800).optional(),
          shadow: z.enum(["none", "sm", "md", "lg", "floating", "glow", "brutal"]).optional(),
          shadowColor: hexColor,
          offsetXPx: z.number().min(-60).max(60).optional(),
          offsetYPx: z.number().min(-60).max(60).optional(),
        })
        .passthrough()
        .optional(),
    })
    .passthrough(),
  styles: sectionStylesSchema,
  isVisible: z.boolean().default(true),
  order: z.number().int().nonnegative().default(0),
});

// 2. Promo Carousel
const promoSlideSchema = z
  .object({
    id: z.string().min(1),
    imageUrl: optionalSafeMediaUrl.transform((v) => v || ""),
    badge: optStr(80),
    title: optStr(160),
    subtitle: optStr(320),
    highlightPrice: optStr(60),
    ctaText: optStr(80),
    link: optStr(3000),
    contentPosition: bannerContentPositionEnum,
    overlayOpacity: z.number().min(0).max(100).nullable().optional().transform((v) => v ?? undefined),
  })
  .passthrough();

const promoCarouselSchema = z.object({
  id: z.string().min(1),
  type: z.literal("promo_carousel"),
  title: optStr(160),
  settings: z
    .object({
      ...commonSectionSettings,
      slides: z.array(promoSlideSchema).max(12).default([]),
      carouselStyle: z
        .enum(["editorial_luxury", "floating_glass", "split_magazine", "offer_spotlight", "lookbook_peek"])
        .nullable()
        .optional()
        .transform((v) => v || "editorial_luxury"),
      bannerHeight: z.enum(["sm", "md", "lg", "xl"]).nullable().optional().transform((v) => v ?? "md"),
      overlayOpacity: z.number().min(0).max(100).nullable().optional().transform((v) => v ?? 45),
      showArrows: z.boolean().nullable().optional().transform((v) => v ?? true),
      showDots: z.boolean().nullable().optional().transform((v) => v ?? true),
      showSlideCounter: z.boolean().nullable().optional().transform((v) => v ?? true),
      autoplay: z.boolean().nullable().optional().transform((v) => v ?? true),
      intervalSec: z.number().min(1).max(30).nullable().optional().transform((v) => v ?? 5),
      contentPosition: bannerContentPositionEnum,
      verticalAlignment: z.enum(["top", "center", "bottom"]).nullable().optional().transform((v) => v ?? undefined),
      activePresetId: optStr(80),
    })
    .passthrough(),
  styles: sectionStylesSchema,
  isVisible: z.boolean().default(true),
  order: z.number().int().nonnegative().default(0),
});

// 2b. Kinetic Marquee Section (Pilier 3)
const kineticMarqueeSchema = z.object({
  id: z.string().min(1),
  type: z.literal("kinetic_marquee"),
  title: optStr(160),
  settings: z
    .object({
      ...commonSectionSettings,
      textFr: z.string().max(300).nullable().optional().transform((v) => v ?? "COLLECTION CONTEMPORAINE • ÉDITION STUDIO • LIVRAISON NATIONALE"),
      textAr: optStr(300),
      showBilingual: z.boolean().nullable().optional().transform((v) => v ?? true),
      speed: z.enum(["slow", "normal", "fast"]).nullable().optional().transform((v) => v ?? "normal"),
      textStyle: z.enum(["solid", "hollow-stroke", "alternating"]).nullable().optional().transform((v) => v ?? "alternating"),
      separator: z.enum(["star", "diamond", "crescent", "dot"]).nullable().optional().transform((v) => v ?? "star"),
      direction: z.enum(["ltr", "rtl"]).nullable().optional().transform((v) => v ?? "ltr"),
      tiltDeg: z.union([z.literal(-2), z.literal(0), z.literal(2)]).nullable().optional().transform((v) => v ?? 0),
      uppercase: z.boolean().nullable().optional().transform((v) => v ?? true),
    })
    .passthrough(),
  styles: sectionStylesSchema,
  isVisible: z.boolean().default(true),
  order: z.number().int().nonnegative().default(0),
});

// 3. Featured Categories
const categoryItemSchema = z
  .object({
    id: z.string().min(1),
    name: z.string().max(120).default("Catégorie"),
    subtitle: optStr(200),
    imageUrl: optionalSafeMediaUrl,
    slug: z.string().max(120).default("categorie"),
    iconName: optStr(60),
    badge: optStr(60),
    badgeColor: optStr(40),
    itemCount: z.union([z.number(), z.string(), z.null()]).optional().transform((v) => (v === null ? undefined : v)),
    colSpan: z.union([z.literal(1), z.literal(2), z.null()]).optional().transform((v) => (v === null ? undefined : v)),
    accentColor: optStr(40),
    selectionMode: z.enum(["manual", "auto"]).nullable().optional().transform((v) => v ?? undefined),
    productIds: z.array(z.string()).max(60).optional(),
    categoryFilter: optStr(120),
  })
  .passthrough();

const featuredCategoriesSchema = z.object({
  id: z.string().min(1),
  type: z.literal("featured_categories"),
  title: optStr(160),
  settings: z
    .object({
      ...commonSectionSettings,
      title: optStr(160),
      subtitle: optStr(300),
      categories: z.array(categoryItemSchema).max(24).default([]),
      layout: z
        .enum([
          "grid",
          "bento",
          "bubbles",
          "overlay",
          "carousel",
          "pills",
          "mesh-3d",
          "accordion",
          "arch",
          "polaroid",
          "magazine",
          "glass-dock",
        ])
        .nullable()
        .optional()
        .transform((v) => v || "grid"),
      layoutTablet: z
        .enum([
          "inherit",
          "grid",
          "bento",
          "bubbles",
          "overlay",
          "carousel",
          "pills",
          "mesh-3d",
          "accordion",
          "arch",
          "polaroid",
          "magazine",
          "glass-dock",
        ])
        .nullable()
        .optional()
        .transform((v) => v ?? undefined),
      layoutMobile: z
        .enum([
          "inherit",
          "grid",
          "bento",
          "bubbles",
          "overlay",
          "carousel",
          "pills",
          "mesh-3d",
          "accordion",
          "arch",
          "polaroid",
          "magazine",
          "glass-dock",
        ])
        .nullable()
        .optional()
        .transform((v) => v ?? undefined),
      cardSize: z.enum(["compact", "balanced", "large"]).nullable().optional().transform((v) => v ?? undefined),
      cardSizeTablet: z.enum(["inherit", "compact", "balanced", "large"]).nullable().optional().transform((v) => v ?? undefined),
      cardSizeMobile: z.enum(["inherit", "compact", "balanced", "large"]).nullable().optional().transform((v) => v ?? undefined),
      aspectRatio: z.enum(["1/1", "4/5", "16/9", "circle", "4/3"]).nullable().optional().transform((v) => v ?? undefined),
      aspectRatioTablet: z.enum(["inherit", "1/1", "4/5", "16/9", "circle", "4/3"]).nullable().optional().transform((v) => v ?? undefined),
      aspectRatioMobile: z.enum(["inherit", "1/1", "4/5", "16/9", "circle", "4/3"]).nullable().optional().transform((v) => v ?? undefined),
      borderRadius: z.enum(["none", "sm", "md", "lg", "xl", "2xl", "full"]).nullable().optional().transform((v) => v ?? undefined),
      hoverEffect: z.enum(["zoom", "lift", "glow", "shine", "grayscale-reveal", "none"]).nullable().optional().transform((v) => v ?? undefined),
      textPosition: z.enum(["below", "overlay-bottom", "overlay-center", "card-inside", "none"]).nullable().optional().transform((v) => v ?? undefined),
      textTransform: z.enum(["none", "uppercase", "capitalize"]).nullable().optional().transform((v) => v ?? undefined),
      overlayOpacity: z.number().min(0).max(100).nullable().optional().transform((v) => v ?? undefined),
      glassmorphism: z.boolean().nullable().optional().transform((v) => (v === null ? undefined : v)),
      showBadge: z.boolean().nullable().optional().transform((v) => (v === null ? undefined : v)),
      showItemCount: z.boolean().nullable().optional().transform((v) => (v === null ? undefined : v)),
      showIcon: z.boolean().nullable().optional().transform((v) => (v === null ? undefined : v)),
      gapSize: z.enum(["compact", "normal", "spacious"]).nullable().optional().transform((v) => v ?? undefined),
      columnsDesktop: z.number().int().min(1).max(6).nullable().optional().transform((v) => v ?? undefined),
      columnsTablet: z.number().int().min(1).max(4).nullable().optional().transform((v) => v ?? undefined),
      columnsMobile: z.number().int().min(1).max(3).nullable().optional().transform((v) => v ?? undefined),
    })
    .passthrough(),
  styles: sectionStylesSchema,
  isVisible: z.boolean().default(true),
  order: z.number().int().nonnegative().default(0),
});

// 4. Curated Collections
const curatedCollectionItemSchema = z
  .object({
    id: z.string().min(1),
    title: z.string().max(120).default("Collection"),
    imageUrl: optionalSafeMediaUrl,
    productIds: z.array(z.string()).max(50).default([]),
    categoryFilter: optStr(120),
  })
  .passthrough();

const curatedCollectionsSchema = z.object({
  id: z.string().min(1),
  type: z.literal("curated_collections"),
  title: optStr(160),
  settings: z
    .object({
      ...commonSectionSettings,
      title: optStr(160),
      collections: z.array(curatedCollectionItemSchema).max(16).default([]),
    })
    .passthrough(),
  styles: sectionStylesSchema,
  isVisible: z.boolean().default(true),
  order: z.number().int().nonnegative().default(0),
});

// 5, 7, 8. Generic product feed schema
const productFeedSchema = (type: "new_arrivals" | "best_sellers" | "product_grid") =>
  z.object({
    id: z.string().min(1),
    type: z.literal(type),
    title: optStr(160),
    settings: z
      .object({
        ...commonSectionSettings,
        ...productCardDesignSchemaFields,
        title: optStr(160),
        subtitle: optStr(300),
        selectionMode: z.enum(["manual", "auto"]).nullable().optional().transform((v) => v ?? undefined),
        productIds: z.array(z.string()).max(48).optional(),
        maxItems: z.number().int().min(1).max(48).nullable().optional().transform((v) => v ?? 8),
        layout: z.enum(["grid", "carousel", "vertical"]).nullable().optional().transform((v) => v || "grid"),
        filterCategoryId: optStr(120),
      })
      .passthrough(),
    styles: sectionStylesSchema,
    isVisible: z.boolean().default(true),
    order: z.number().int().nonnegative().default(0),
  });

// 6. Featured Products
const featuredProductsSchema = z.object({
  id: z.string().min(1),
  type: z.literal("featured_products"),
  title: optStr(160),
  settings: z
    .object({
      ...commonSectionSettings,
      ...productCardDesignSchemaFields,
      title: optStr(160),
      subtitle: optStr(300),
      selectionMode: z.enum(["manual", "auto"]).nullable().optional().transform((v) => v ?? undefined),
      productIds: z.array(z.string()).max(48).default([]),
      filterCategoryId: optStr(120),
      maxItems: z.number().int().min(1).max(48).nullable().optional().transform((v) => v ?? undefined),
      layout: z.enum(["grid", "carousel", "vertical"]).nullable().optional().transform((v) => v || "grid"),
    })
    .passthrough(),
  styles: sectionStylesSchema,
  isVisible: z.boolean().default(true),
  order: z.number().int().nonnegative().default(0),
});

// 9. Brand Story
const brandStorySchema = z.object({
  id: z.string().min(1),
  type: z.literal("brand_story"),
  title: optStr(160),
  settings: z
    .object({
      ...commonSectionSettings,
      heading: z.string().max(200).nullable().optional().transform((v) => v ?? "Notre Histoire"),
      bodyText: z.string().max(4000).nullable().optional().transform((v) => v ?? ""),
      imageUrl: optionalSafeMediaUrl,
      videoUrl: optionalSafeMediaUrl,
      signature: optStr(120),
      yearsOfExperience: z.number().int().min(0).max(200).nullable().optional().transform((v) => v ?? undefined),
      dropCap: z.boolean().nullable().optional().transform((v) => (v === null ? undefined : v)),
    })
    .passthrough(),
  styles: sectionStylesSchema,
  isVisible: z.boolean().default(true),
  order: z.number().int().nonnegative().default(0),
});

// 10. Showcase Video
const showcaseVideoSchema = z.object({
  id: z.string().min(1),
  type: z.literal("showcase_video"),
  title: optStr(160),
  settings: z
    .object({
      ...commonSectionSettings,
      title: optStr(160),
      videoUrl: optionalSafeMediaUrl.transform((v) => v || ""),
      posterUrl: optionalSafeMediaUrl,
      autoplay: z.boolean().nullable().optional().transform((v) => Boolean(v)),
      loop: z.boolean().nullable().optional().transform((v) => Boolean(v)),
      muted: z.boolean().nullable().optional().transform((v) => v ?? true),
    })
    .passthrough(),
  styles: sectionStylesSchema,
  isVisible: z.boolean().default(true),
  order: z.number().int().nonnegative().default(0),
});

// 11. Verified Reviews
const verifiedReviewsSchema = z.object({
  id: z.string().min(1),
  type: z.literal("verified_reviews"),
  title: optStr(160),
  settings: z
    .object({
      ...commonSectionSettings,
      title: optStr(160),
      maxReviews: z.number().int().min(1).max(24).nullable().optional().transform((v) => v ?? 6),
      filterMinRating: z.number().min(1).max(5).nullable().optional().transform((v) => v ?? 4),
    })
    .passthrough(),
  styles: sectionStylesSchema,
  isVisible: z.boolean().default(true),
  order: z.number().int().nonnegative().default(0),
});

// 12. Delivery Info
const deliveryInfoItemSchema = z
  .object({
    wilayaName: z.string().max(80).default(""),
    estimatedDays: z.string().max(60).default("24h - 48h"),
    priceDZD: z.number().nonnegative().default(0),
    homeDeliveryAvailable: z.boolean().default(true),
  })
  .passthrough();

const deliveryInfoSchema = z.object({
  id: z.string().min(1),
  type: z.literal("delivery_info"),
  title: optStr(160),
  settings: z
    .object({
      ...commonSectionSettings,
      title: optStr(160),
      defaultTimeframe: optStr(100),
      customTariffs: z.array(deliveryInfoItemSchema).max(69).nullable().optional().transform((v) => v ?? undefined),
      freeShippingAbove: z.number().nonnegative().nullable().optional().transform((v) => v ?? undefined),
    })
    .passthrough(),
  styles: sectionStylesSchema,
  isVisible: z.boolean().default(true),
  order: z.number().int().nonnegative().default(0),
});

// 13. Return Policy
const returnPolicySchema = z.object({
  id: z.string().min(1),
  type: z.literal("return_policy"),
  title: optStr(160),
  settings: z
    .object({
      ...commonSectionSettings,
      title: optStr(160),
      delayDays: z.number().int().min(0).max(365).nullable().optional().transform((v) => v ?? 14),
      conditions: z.string().max(3000).nullable().optional().transform((v) => v ?? ""),
      returnShippingFeeBy: z.enum(["buyer", "seller", "free"]).nullable().optional().transform((v) => v || "buyer"),
    })
    .passthrough(),
  styles: sectionStylesSchema,
  isVisible: z.boolean().default(true),
  order: z.number().int().nonnegative().default(0),
});

// 14. FAQ Accordion
const faqItemSchema = z
  .object({
    question: z.string().max(300).default(""),
    answer: z.string().max(2000).default(""),
  })
  .passthrough();

const faqAccordionSchema = z.object({
  id: z.string().min(1),
  type: z.literal("faq_accordion"),
  title: optStr(160),
  settings: z
    .object({
      ...commonSectionSettings,
      title: optStr(160),
      items: z.array(faqItemSchema).max(24).default([]),
    })
    .passthrough(),
  styles: sectionStylesSchema,
  isVisible: z.boolean().default(true),
  order: z.number().int().nonnegative().default(0),
});

// 15. Contact Footer
const contactFooterSchema = z.object({
  id: z.string().min(1),
  type: z.literal("contact_footer"),
  title: optStr(160),
  settings: z
    .object({
      ...commonSectionSettings,
      shopPhone: optStr(60),
      shopEmail: optStr(150),
      address: optStr(300),
      wilaya: optStr(80),
      workingHours: optStr(150),
      socialInstagram: optStr(150),
      socialFacebook: optStr(150),
      socialTiktok: optStr(150),
    })
    .passthrough(),
  styles: sectionStylesSchema,
  isVisible: z.boolean().default(true),
  order: z.number().int().nonnegative().default(0),
});

// 16. Lookbook Hotspots
const lookbookHotspotItemSchema = z
  .object({
    id: z.string().min(1).max(80),
    x: z.number().min(0).max(100),
    y: z.number().min(0).max(100),
    label: optStr(120),
    price: optStr(60),
    link: optionalSafeMediaUrl,
    productId: optStr(120),
  })
  .passthrough();

const lookbookHotspotsSchema = z.object({
  id: z.string().min(1),
  type: z.literal("lookbook_hotspots"),
  title: optStr(160),
  settings: z
    .object({
      ...commonSectionSettings,
      kicker: optStr(80),
      title: optStr(180),
      subtitle: optStr(400),
      imageUrl: optionalSafeMediaUrl,
      imageAlt: optStr(180),
      layout: z.enum(["split-side", "overlay-card"]).nullable().optional().transform((v) => v || "split-side"),
      aspectRatio: z.enum(["4/5", "16/10", "16/9", "1/1"]).nullable().optional().transform((v) => v || "16/10"),
      imageSide: z.enum(["start", "end"]).nullable().optional().transform((v) => v || "start"),
      hotspots: z.array(lookbookHotspotItemSchema).max(12).default([]),
    })
    .passthrough(),
  styles: sectionStylesSchema,
  isVisible: z.boolean().default(true),
  order: z.number().int().nonnegative().default(0),
});

// 17. Editorial Mosaic
const editorialMosaicTileSchema = z
  .object({
    id: z.string().min(1).max(80),
    kicker: optStr(80),
    title: z.string().max(160).default(""),
    subtitle: optStr(300),
    imageUrl: optionalSafeMediaUrl,
    ctaText: optStr(60),
    link: optionalSafeMediaUrl,
    productId: optStr(120),
  })
  .passthrough();

const editorialMosaicSchema = z.object({
  id: z.string().min(1),
  type: z.literal("editorial_mosaic"),
  title: optStr(160),
  settings: z
    .object({
      ...commonSectionSettings,
      kicker: optStr(80),
      title: optStr(180),
      subtitle: optStr(400),
      layout: z.enum(["hero-left", "hero-right", "staggered-3"]).nullable().optional().transform((v) => v || "hero-left"),
      textPlacement: z.enum(["overlay", "below"]).nullable().optional().transform((v) => v || "overlay"),
      tiles: z.array(editorialMosaicTileSchema).max(6).default([]),
    })
    .passthrough(),
  styles: sectionStylesSchema,
  isVisible: z.boolean().default(true),
  order: z.number().int().nonnegative().default(0),
});

export const customPageSectionSchema = z.discriminatedUnion("type", [
  heroBannerSchema,
  promoCarouselSchema,
  kineticMarqueeSchema,
  featuredCategoriesSchema,
  curatedCollectionsSchema,
  productFeedSchema("new_arrivals"),
  featuredProductsSchema,
  productFeedSchema("best_sellers"),
  productFeedSchema("product_grid"),
  brandStorySchema,
  showcaseVideoSchema,
  lookbookHotspotsSchema,
  editorialMosaicSchema,
  verifiedReviewsSchema,
  deliveryInfoSchema,
  returnPolicySchema,
  faqAccordionSchema,
  contactFooterSchema,
]);

export const storeConfigThemeSchema = z
  .object({
    sector: z
      .enum(["mode", "beaute", "artisanat", "tech", "maison", "alimentation", "sport", "accessoires", "enfants"])
      .nullable()
      .optional()
      .transform((v) => v ?? undefined),
    primaryColor: hexColor,
    secondaryColor: hexColor,
    accentColor: hexColor,
    canvasColor: hexColor,
    surfaceColor: hexColor,
    fontFamily: optStr(120),
    headingFontFamily: optStr(120),
    bodyFontFamily: optStr(120),
    accentBadgeColor: hexColor,
    borderRadiusPx: z.number().min(0).max(60).nullable().optional().transform((v) => v ?? undefined),
    spacingYPx: z.number().min(0).max(160).nullable().optional().transform((v) => v ?? undefined),
    titleFontSizePx: z.number().min(8).max(120).nullable().optional().transform((v) => v ?? undefined),
    bodyFontSizePx: z.number().min(8).max(60).nullable().optional().transform((v) => v ?? undefined),
    surfaceTexture: surfaceTextureEnum,
    ambientLighting: ambientLightingEnum,
    cardMaterial: cardMaterialEnum,
    frameShape: frameShapeEnum,
    letterSpacing: z.number().min(-0.1).max(0.5).nullable().optional().transform((v) => v ?? undefined),
    lineHeight: z.number().min(0.8).max(2.2).nullable().optional().transform((v) => v ?? undefined),
    headingAccentStyle: headingAccentStyleEnum,
    headingUnderlineStyle: headingUnderlineStyleEnum,
  })
  .passthrough();

export const storeConfigSeoSchema = z
  .object({
    metaTitle: optStr(160),
    metaDescription: optStr(500),
    ogImage: optionalSafeMediaUrl,
  })
  .passthrough();

const customPageItemSchema = z
  .object({
    id: z.string().min(1).max(120),
    title: z.string().min(1).max(140),
    slug: z.string().min(1).max(140),
    subtitle: optStr(300),
    bannerUrl: optionalSafeMediaUrl,
    productIds: z.array(z.string()).max(100).optional(),
    isHome: z.boolean().optional(),
    isPublished: z.boolean().optional(),
    sectionIds: z.array(z.string()).optional(),
    puckData: safePuckDataSchema,
    puckSchemaVersion: z.number().int().min(1).max(99).optional(),
    updatedAt: z.string().max(100),
  })
  .passthrough();

const collectionPageConfigSchema = z
  .object({
    headerStyle: z.enum(["hero-image", "minimal", "split-banner"]).optional(),
    headerHeight: z.enum(["sm", "md", "lg"]).optional(),
    headerOverlayOpacity: z.number().min(0).max(100).optional(),
    showSearch: z.boolean().optional(),
    showSortDropdown: z.boolean().optional(),
    showCategoryPills: z.boolean().optional(),
    columnsDesktop: z.union([z.literal(2), z.literal(3), z.literal(4)]).optional(),
    cardStyle: z.enum(["modern", "minimal", "bordered", "elevated"]).optional(),
    cardAspectRatio: z.enum(["1/1", "4/5", "4/3", "16/9"]).optional(),
    showStockBadge: z.boolean().optional(),
    showCtaButton: z.boolean().optional(),
    ctaLabel: optStr(60),
  })
  .passthrough();

const mediaGalleryItemSchema = z
  .object({
    id: z.string().min(1).max(200),
    url: safeMediaUrl.refine(
      (val) => !(val.startsWith("data:image/") && !val.startsWith("data:image/svg+xml") && val.length > 4096),
      "Le stockage Base64 volumineux est interdit dans la médiathèque ; utilisez un import Storage."
    ),
    type: z.enum(["image", "video"]),
    name: optStr(200),
    folder: z.enum(["images", "logos", "banners", "collections", "videos"]).optional(),
    width: z.number().int().positive().max(12000).nullable().optional().transform((v) => v ?? undefined),
    height: z.number().int().positive().max(12000).nullable().optional().transform((v) => v ?? undefined),
    mimeType: optStr(100),
    sizeBytes: z.number().nonnegative().nullable().optional().transform((v) => v ?? undefined),
    storagePath: optStr(300),
    uploadedAt: z.string().max(100),
  })
  .passthrough();

export const storeConfigSchema = z
  .object({
    shopName: z.string().min(1, "Le nom de la boutique est requis").max(120).optional(),
    shopSlug: z
      .string()
      .min(2)
      .max(80)
      .regex(SAFE_SLUG_REGEX, "Le slug doit contenir uniquement lettres minuscules, chiffres et tirets")
      .optional(),
    shopDescription: optStr(1000),
    wilaya: optStr(80),
    commune: optStr(80),
    logoUrl: optionalSafeMediaUrl,
    bannerUrl: optionalSafeMediaUrl,
    brandStory: optStr(4000),
    returnPolicy: optStr(3000),
    avgPreparationTime: optStr(80),
    legalStatus: optStr(100),
    theme: storeConfigThemeSchema.optional(),
    seo: storeConfigSeoSchema.optional(),
    customPages: z.array(customPageItemSchema).max(30).optional(),
    collectionPageConfig: collectionPageConfigSchema.optional(),
    mediaGallery: z
      .array(mediaGalleryItemSchema)
      .max(500, "Maximum 500 médias autorisés dans la médiathèque")
      .refine(
        (items) => items.reduce((acc, item) => acc + (item.url?.length || 0) + (item.name?.length || 0) + 120, 0) <= 750_000,
        "Le volume total de la médiathèque dépasse la limite de stockage autorisée."
      )
      .optional(),
    announcementBar: z
      .object({
        enabled: z.boolean().default(false),
        text: optStr(240).transform((v) => v ?? ""),
        link: optStr(300),
        bgColor: hexColor,
        textColor: hexColor,
        dismissible: z.boolean().optional(),
      })
      .passthrough()
      .optional(),
    headerConfig: z
      .object({
        layout: z.enum(["left", "center", "minimal"]).default("left"),
        sticky: z.boolean().default(true),
        showSearch: z.boolean().default(true),
        showTrustBar: z.boolean().default(true),
        navLinks: z
          .array(
            z.object({
              id: z.string().min(1).max(80),
              label: z.string().min(1).max(60).transform((v) => sanitizeStudioText(v)),
              target: z.enum([
                "home",
                "collection",
                "about",
                "contact",
                "faq",
                "delivery",
                "returns",
                "page",
                "url",
              ]),
              url: optionalSafeMediaUrl,
              pageSlug: optStr(140),
            })
          )
          .max(10)
          .default([]),
      })
      .passthrough()
      .optional(),
    commerceConfig: z
      .object({
        codEnabled: z.boolean().default(true),
        freeShippingThresholdDZD: z.number().nonnegative().max(10000000).optional(),
        minOrderAmountDZD: z.number().nonnegative().max(10000000).optional(),
        whatsappOrderEnabled: z.boolean().default(false),
        whatsappNumber: optStr(40),
        preparationTimeHours: z
          .union([z.string().max(60), z.number().min(0).max(10000), z.null()])
          .optional()
          .transform((val) => {
            if (val === null || val === undefined) return undefined;
            const s = String(val).trim();
            return s.length > 0 ? s.slice(0, 60) : undefined;
          }),
        showTrustBadges: z.boolean().default(true),
      })
      .passthrough()
      .optional(),
    storeStatus: z
      .object({
        mode: z.enum(["open", "vacation", "password"]).default("open"),
        vacationMessage: optStr(500),
        storefrontPassword: optStr(100),
        passwordProtectionCode: optStr(100),
        clearPassword: z.boolean().optional(),
      })
      .passthrough()
      .optional(),
    pixelsConfig: z
      .object({
        metaPixelId: optStr(80),
        tiktokPixelId: optStr(80),
        ga4MeasurementId: optStr(80),
      })
      .passthrough()
      .optional(),
    socialLinks: z
      .object({
        instagram: optStr(150),
        facebook: optStr(150),
        tiktok: optStr(150),
        website: optionalSafeMediaUrl,
      })
      .passthrough()
      .optional(),
    contacts: z
      .object({
        phone: optStr(50),
        email: optStr(150),
      })
      .passthrough()
      .optional(),
  })
  .passthrough();

export const saveDraftLayoutSchema = z.object({
  sections: z.array(customPageSectionSchema).max(40, "Maximum 40 sections autorisées"),
  puckData: safePuckDataSchema,
  puckSchemaVersion: z.number().int().min(1).max(99).optional(),
  expectedRevision: z.number().int().nonnegative().optional(),
  expectedUpdatedAt: optStr(100),
  forceOverwrite: z.boolean().optional(),
});

export const publishLayoutSchema = z.object({
  changeSummary: optStr(300),
  expectedRevision: z.number().int().nonnegative().optional(),
});

export const rollbackLayoutSchema = z.object({
  versionNumber: z.number().int().positive("Le numéro de version doit être positif"),
  expectedRevision: z.number().int().nonnegative().optional(),
});
