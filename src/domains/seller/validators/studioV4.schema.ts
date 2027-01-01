import { z } from "zod";
import { isSafeStudioUrl } from "../../../security/studioCyberSecurity";
import { isOversizedInlineDataUri } from "../../../security/studioInlineMediaGuard";
import { safePuckDataSchema } from "./storeLayout.schema";

const slugRegex = /^[a-z0-9](?:[a-z0-9-]{0,78}[a-z0-9])?$/;
const pageIdRegex = /^[a-zA-Z0-9_-]{2,80}$/;

export const studioV4PageIdParamSchema = z.object({
  pageId: z.string().regex(pageIdRegex, "Identifiant de page invalide."),
});

export const studioV4SymbolIdSchema = z.enum([
  "announcement_bar",
  "header_nav",
  "contact_footer",
  "promo_strip",
]);

export const studioV4CreatePageSchema = z.object({
  title: z.string().trim().min(1, "Le titre est requis.").max(120),
  slug: z.string().trim().toLowerCase().regex(slugRegex, "Slug URL invalide (lettres minuscules, chiffres et tirets)."),
  kind: z.enum(["custom", "system"]).optional().default("custom"),
  seo: z
    .object({
      metaTitle: z.string().trim().max(160).optional(),
      metaDescription: z.string().trim().max(320).optional(),
      ogImage: z
        .string()
        .max(2000)
        .refine((v) => !v || (isSafeStudioUrl(v) && !isOversizedInlineDataUri(v)), "URL image OG invalide.")
        .optional(),
    })
    .optional(),
  puckData: safePuckDataSchema.optional(),
});

export const studioV4SaveDraftSchema = z.object({
  puckData: safePuckDataSchema.refine((v) => v !== undefined, "puckData est requis."),
  expectedRevision: z.number({ error: "expectedRevision est obligatoire." }).int().nonnegative(),
  forceOverwrite: z.boolean().optional().default(false),
});

export const studioV4CheckpointSchema = z.object({
  expectedRevision: z.number({ error: "expectedRevision est obligatoire." }).int().nonnegative(),
  label: z.string().trim().max(120).optional(),
});

export const studioV4PublishPageSchema = z.object({
  expectedRevision: z.number({ error: "expectedRevision est obligatoire." }).int().nonnegative(),
  changeSummary: z.string().trim().max(240).optional(),
});

export const studioV4RollbackPageSchema = z.object({
  historyId: z.string().trim().regex(pageIdRegex, "Identifiant d'historique invalide."),
  expectedRevision: z.number({ error: "expectedRevision est obligatoire." }).int().nonnegative(),
});

export const studioV4SaveSymbolSchema = z.object({
  data: z.record(z.string(), z.unknown()).refine((obj) => {
    try {
      return Buffer.byteLength(JSON.stringify(obj), "utf8") <= 30_000;
    } catch {
      return false;
    }
  }, "Le symbole dépasse la limite maximale (30 Ko)."),
  expectedRevision: z.number({ error: "expectedRevision est obligatoire." }).int().nonnegative(),
  publish: z.boolean().optional().default(false),
});

export const studioV4RegisterMediaSchema = z.object({
  url: z
    .string()
    .trim()
    .min(8)
    .max(4000)
    .refine((v) => /^https:\/\//i.test(v) && isSafeStudioUrl(v) && !isOversizedInlineDataUri(v), "URL Storage HTTPS sécurisée requise."),
  name: z.string().trim().min(1).max(160),
  mimeType: z.enum(["image/jpeg", "image/png", "image/webp", "image/avif", "video/mp4", "video/webm"]),
  type: z.enum(["image", "video"]),
  folder: z.enum(["images", "logos", "banners", "collections", "videos"]).default("images"),
  bytes: z.number().int().positive().max(26_214_400),
  width: z.number().int().positive().max(16_000).optional(),
  height: z.number().int().positive().max(16_000).optional(),
  alt: z.string().trim().max(240).optional(),
  sha256: z.string().regex(/^[a-f0-9]{64}$/i, "Empreinte SHA-256 invalide."),
});

export const studioV4SymbolIdParamSchema = z.object({
  symbolId: studioV4SymbolIdSchema,
});

export const studioV4AssetIdParamSchema = z.object({
  assetId: z.string().regex(/^[a-zA-Z0-9_-]{3,80}$/, "Identifiant média invalide."),
});

export const studioV4MediaQuerySchema = z.object({
  cursor: z.string().regex(/^[a-zA-Z0-9_-]{3,80}$/).optional(),
  folder: z.enum(["images", "logos", "banners", "collections", "videos"]).optional(),
  q: z.string().trim().max(100).optional(),
  limit: z
    .union([z.string(), z.number()])
    .optional()
    .transform((v) => (v === undefined || v === "" ? 24 : Number(v)))
    .pipe(z.number().int().min(1).max(50)),
});

export const studioV4PublicPageParamSchema = z.object({
  slugOrId: z.string().trim().min(1).max(128).regex(/^[a-zA-Z0-9_-]+$/),
  pageSlug: z.string().trim().toLowerCase().regex(slugRegex, "Slug de page invalide."),
});

