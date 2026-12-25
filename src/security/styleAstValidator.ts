import { z } from "zod";
import { isSafePuckCssColor } from "./puckCssColor";
import type { NodeResponsiveStyleMap, NodeStyleTokens } from "../types/studioStyleAst";

export const MAX_STYLE_AST_BYTES = 16_000;

const UNSAFE_CSS_RE =
  /[;{}<>\\]|url\s*\(|expression\s*\(|@import|javascript\s*:|vbscript\s*:|data\s*:\s*text\/html|data\s*:\s*image\/svg\+xml/i;
const SAFE_LENGTH_RE =
  /^(?:auto|0|-?\d+(?:\.\d+)?(?:px|%|rem|em|vw|vh|dvh|fr|ch)|clamp\(\s*[\d.\s,%rempxvwvhdvh+-]+\s*\)|minmax\(\s*[\d.\s,%rempxfrauto]+\s*\))$/i;
const SAFE_SPACING_SHORTHAND_RE =
  /^(?:0|-?\d+(?:\.\d+)?(?:px|%|rem|em|vw|vh)|auto)(?:\s+(?:0|-?\d+(?:\.\d+)?(?:px|%|rem|em|vw|vh)|auto)){0,3}$/i;
const SAFE_GRID_TEMPLATE_RE =
  /^(?:none|subgrid|(?:repeat\(\s*(?:auto-fit|auto-fill|[1-9]|1[0-2])\s*,\s*(?:minmax\(\s*[\d.a-z%]+\s*,\s*[\d.a-z%]+\s*\)|[\d.]+(?:fr|px|%|rem))\s*\)|(?:[\d.]+(?:fr|px|%|rem)|auto|minmax\(\s*[\d.a-z%]+\s*,\s*[\d.a-z%]+\s*\)))(?:\s+(?:[\d.]+(?:fr|px|%|rem)|auto|minmax\(\s*[\d.a-z%]+\s*,\s*[\d.a-z%]+\s*\))){0,11})$/i;
const SAFE_GRID_SPAN_RE = /^(?:auto|span\s+(?:[1-9]|1[0-2])|-?(?:[1-9]|1[0-3])(?:\s*\/\s*(?:span\s+(?:[1-9]|1[0-2])|-?(?:[1-9]|1[0-3])))?)$/i;
const SAFE_GRADIENT_RE = /^(?:linear|radial|conic)-gradient\(\s*[a-z0-9#(),.\s%/+-]+\s*\)$/i;
const SAFE_SHADOW_RE = /^(?:none|(?:inset\s+)?-?\d+(?:\.\d+)?px\s+-?\d+(?:\.\d+)?px(?:\s+\d+(?:\.\d+)?px){0,2}\s+(?:#[0-9a-f]{3,8}|rgba?\([0-9.,%\s/+-]+\)|hsla?\([0-9.,%\s/+-]+\)|oklch\([0-9.,%\s/+-]+\)|var\(--store-[a-z0-9-]+\))(?:\s*,\s*(?:inset\s+)?-?\d+(?:\.\d+)?px\s+-?\d+(?:\.\d+)?px(?:\s+\d+(?:\.\d+)?px){0,2}\s+(?:#[0-9a-f]{3,8}|rgba?\([0-9.,%\s/+-]+\)|hsla?\([0-9.,%\s/+-]+\)|oklch\([0-9.,%\s/+-]+\)|var\(--store-[a-z0-9-]+\))){0,3})$/i;
const SAFE_BACKDROP_RE = /^(?:none|(?:blur\(\s*\d{1,2}(?:\.\d+)?px\s*\)|saturate\(\s*\d{1,3}(?:\.\d+)?%?\s*\)|brightness\(\s*\d(?:\.\d+)?\s*\))(?:\s+(?:blur\(\s*\d{1,2}(?:\.\d+)?px\s*\)|saturate\(\s*\d{1,3}(?:\.\d+)?%?\s*\)|brightness\(\s*\d(?:\.\d+)?\s*\))){0,2})$/i;
const SAFE_CLIP_PATH_RE = /^(?:none|inset\([0-9.%\spxround]+\)|circle\([0-9.%\spxat]+\)|ellipse\([0-9.%\spxat]+\)|polygon\([0-9.,%\spx]+\))$/i;
const SAFE_TRANSFORM_RE = /^(?:none|(?:translate[XY]?\(\s*-?[\d.]+(?:px|%|rem)(?:\s*,\s*-?[\d.]+(?:px|%|rem))?\s*\)|scale[XY]?\(\s*-?[\d.]+(?:\s*,\s*-?[\d.]+)?\s*\)|rotate\(\s*-?[\d.]+deg\s*\)|skew[XY]?\(\s*-?[\d.]+deg\s*\))(?:\s+(?:translate[XY]?\(\s*-?[\d.]+(?:px|%|rem)(?:\s*,\s*-?[\d.]+(?:px|%|rem))?\s*\)|scale[XY]?\(\s*-?[\d.]+(?:\s*,\s*-?[\d.]+)?\s*\)|rotate\(\s*-?[\d.]+deg\s*\)|skew[XY]?\(\s*-?[\d.]+deg\s*\))){0,4})$/i;
const SAFE_ASPECT_RATIO_RE = /^(?:auto|\d{1,3}(?:\.\d+)?(?:\s*\/\s*\d{1,3}(?:\.\d+)?)?)$/i;
const SAFE_LINE_HEIGHT_RE = /^(?:normal|\d(?:\.\d{1,3})?(?:px|rem|em|%)?)$/i;
const SAFE_LETTER_SPACING_RE = /^(?:normal|-?0?\.\d{1,3}(?:em|rem|px)|-?\d+(?:\.\d+)?px)$/i;
const SAFE_FONT_FAMILY_RE = /^(?:var\(--store-font-[a-z0-9-]+\)|[a-zA-Z0-9\s,'"-]{1,120})$/;

const safeString = (regex: RegExp, maxLen = 160) =>
  z.string().trim().max(maxLen).refine((v) => !UNSAFE_CSS_RE.test(v) && regex.test(v), "Valeur CSS non autorisée.");

const safeColor = z
  .string()
  .trim()
  .max(160)
  .refine((v) => !UNSAFE_CSS_RE.test(v) && isSafePuckCssColor(v), "Couleur CSS non autorisée.");

const safeGradient = z
  .string()
  .trim()
  .max(480)
  .refine(
    (v) => v === "none" || (!UNSAFE_CSS_RE.test(v) && SAFE_GRADIENT_RE.test(v)),
    "Dégradé CSS non autorisé."
  );

const safeLength = safeString(SAFE_LENGTH_RE, 80);
const safeSpacing = safeString(SAFE_SPACING_SHORTHAND_RE, 80);

export const nodeStyleTokensSchema = z
  .object({
    display: z.enum(["block", "flex", "inline-flex", "grid", "none"]).optional(),
    flexDirection: z.enum(["row", "row-reverse", "column", "column-reverse"]).optional(),
    flexWrap: z.enum(["nowrap", "wrap", "wrap-reverse"]).optional(),
    justifyContent: z
      .enum(["flex-start", "center", "flex-end", "space-between", "space-around", "space-evenly"])
      .optional(),
    alignItems: z.enum(["stretch", "flex-start", "center", "flex-end", "baseline"]).optional(),
    flexGrow: z.number().min(0).max(12).optional(),
    flexShrink: z.number().min(0).max(12).optional(),
    gap: safeSpacing.optional(),
    rowGap: safeLength.optional(),
    columnGap: safeLength.optional(),
    gridTemplateColumns: safeString(SAFE_GRID_TEMPLATE_RE, 180).optional(),
    gridColumn: safeString(SAFE_GRID_SPAN_RE, 40).optional(),
    gridRow: safeString(SAFE_GRID_SPAN_RE, 40).optional(),
    position: z.enum(["static", "relative", "absolute", "sticky"]).optional(),
    top: safeLength.optional(),
    right: safeLength.optional(),
    bottom: safeLength.optional(),
    left: safeLength.optional(),
    insetInlineStart: safeLength.optional(),
    insetInlineEnd: safeLength.optional(),
    zIndex: z.number().int().min(-10).max(100).optional(),
    overflow: z.enum(["visible", "hidden", "auto", "clip"]).optional(),
    aspectRatio: safeString(SAFE_ASPECT_RATIO_RE, 24).optional(),
    width: safeLength.optional(),
    height: safeLength.optional(),
    minWidth: safeLength.optional(),
    maxWidth: safeLength.optional(),
    minHeight: safeLength.optional(),
    maxHeight: safeLength.optional(),
    padding: safeSpacing.optional(),
    paddingBlockStart: safeLength.optional(),
    paddingBlockEnd: safeLength.optional(),
    paddingInlineStart: safeLength.optional(),
    paddingInlineEnd: safeLength.optional(),
    margin: safeSpacing.optional(),
    marginBlockStart: safeLength.optional(),
    marginBlockEnd: safeLength.optional(),
    marginInlineStart: safeLength.optional(),
    marginInlineEnd: safeLength.optional(),
    color: safeColor.optional(),
    backgroundColor: safeColor.optional(),
    backgroundImage: safeGradient.optional(),
    opacity: z.number().min(0).max(1).optional(),
    borderWidth: safeSpacing.optional(),
    borderStyle: z.enum(["none", "solid", "dashed", "dotted"]).optional(),
    borderColor: safeColor.optional(),
    borderRadius: safeSpacing.optional(),
    borderStartStartRadius: safeLength.optional(),
    borderStartEndRadius: safeLength.optional(),
    borderEndStartRadius: safeLength.optional(),
    borderEndEndRadius: safeLength.optional(),
    boxShadow: safeString(SAFE_SHADOW_RE, 360).optional(),
    textShadow: safeString(SAFE_SHADOW_RE, 240).optional(),
    backdropFilter: safeString(SAFE_BACKDROP_RE, 140).optional(),
    mixBlendMode: z
      .enum(["normal", "multiply", "screen", "overlay", "darken", "lighten", "soft-light", "hard-light", "difference"])
      .optional(),
    clipPath: safeString(SAFE_CLIP_PATH_RE, 180).optional(),
    transform: safeString(SAFE_TRANSFORM_RE, 220).optional(),
    fontFamily: safeString(SAFE_FONT_FAMILY_RE, 120).optional(),
    fontSize: safeLength.optional(),
    fontWeight: z.number().int().min(100).max(900).optional(),
    lineHeight: safeString(SAFE_LINE_HEIGHT_RE, 24).optional(),
    letterSpacing: safeString(SAFE_LETTER_SPACING_RE, 24).optional(),
    textAlign: z.enum(["start", "center", "end", "justify", "left", "right"]).optional(),
  })
  .strict();

export const nodeStyleStateMapSchema = z
  .object({
    base: nodeStyleTokensSchema.optional(),
    hover: nodeStyleTokensSchema.optional(),
    focus: nodeStyleTokensSchema.optional(),
    active: nodeStyleTokensSchema.optional(),
  })
  .strict();

export const nodeResponsiveStyleMapSchema = z
  .object({
    desktop: nodeStyleStateMapSchema.optional(),
    tablet: nodeStyleStateMapSchema.optional(),
    mobile: nodeStyleStateMapSchema.optional(),
  })
  .strict();

function stripUnsafeTokens(raw: unknown): NodeStyleTokens {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const shape = nodeStyleTokensSchema.shape;
  const clean: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
    if (key === "__proto__" || key === "constructor" || key === "prototype") continue;
    if (!(key in shape)) continue;
    const fieldSchema = shape[key as keyof typeof shape];
    const parsed = fieldSchema.safeParse(value);
    if (parsed.success && parsed.data !== undefined) {
      clean[key] = parsed.data;
    }
  }
  return clean as NodeStyleTokens;
}

/**
 * Strictly validates and sanitizes a node Style AST (responsive + pseudo-states).
 * Drops invalid/unsafe CSS tokens instead of passing raw strings downstream.
 */
export function sanitizeStyleAst(raw: unknown): NodeResponsiveStyleMap {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const serialized = JSON.stringify(raw);
  if (serialized.length > MAX_STYLE_AST_BYTES) {
    throw new Error(`Le style AST dépasse la limite autorisée (${Math.round(MAX_STYLE_AST_BYTES / 1000)} Ko).`);
  }
  const breakpoints = ["desktop", "tablet", "mobile"] as const;
  const states = ["base", "hover", "focus", "active"] as const;
  const output: NodeResponsiveStyleMap = {};
  const source = raw as Record<string, unknown>;

  for (const bp of breakpoints) {
    const bpObj = source[bp];
    if (!bpObj || typeof bpObj !== "object" || Array.isArray(bpObj)) continue;
    const cleanStateMap: Record<string, NodeStyleTokens> = {};
    for (const st of states) {
      const tokens = stripUnsafeTokens((bpObj as Record<string, unknown>)[st]);
      if (Object.keys(tokens).length > 0) cleanStateMap[st] = tokens;
    }
    if (Object.keys(cleanStateMap).length > 0) {
      output[bp] = cleanStateMap;
    }
  }

  return output;
}
