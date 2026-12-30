import { useSyncExternalStore } from "react";
import { sanitizeStyleAst } from "../../../../../security/styleAstValidator";
import { SAFE_COLOR_RE } from "./atelierBoxStyleHelper";

export type StyleCopyableBlockType =
  | "Frame"
  | "Grid"
  | "ArtboardOverlay"
  | "OverlayItem"
  | "SectionContainer"
  | "ColumnsGrid";

export interface CopiedBlockStyleSnapshot {
  sourceType: StyleCopyableBlockType;
  styles: Record<string, unknown>;
  copiedAt: number;
}

const ATELIER_BOX_KEYS = [
  "borderWidthPx",
  "borderColor",
  "shadow",
  "marginTopPx",
  "marginBottomPx",
  "backgroundColor",
  "borderRadiusPx",
  "styleAst",
] as const;

const ALLOWED_STYLE_KEYS_BY_TYPE: Record<StyleCopyableBlockType, readonly string[]> = {
  Frame: [...ATELIER_BOX_KEYS, "paddingX", "paddingY", "gapPx", "maxWidth", "overflow"],
  Grid: [...ATELIER_BOX_KEYS, "paddingX", "paddingY", "gapX", "gapY", "maxWidth", "alignItems", "justifyItems"],
  ArtboardOverlay: [...ATELIER_BOX_KEYS, "overflow"],
  OverlayItem: [...ATELIER_BOX_KEYS, "paddingPx", "opacity", "rotateDeg"],
  SectionContainer: ["backgroundColor", "borderRadius", "paddingX", "paddingY", "maxWidth"],
  ColumnsGrid: ["gap", "verticalAlign"],
};

const FORBIDDEN_KEYS: ReadonlySet<string> = new Set([
  "id",
  "children",
  "columnOne",
  "columnTwo",
  "columnThree",
  "label",
  "visibility",
  "isLocked",
  "text",
  "title",
  "subtitle",
  "heading",
  "body",
  "kicker",
  "ctaLabel",
  "ctaUrl",
  "href",
  "imageUrl",
  "videoUrl",
  "backgroundImageUrl",
  "mediaUrl",
  "boundProductId",
  "featuredProductIds",
  "items",
  "slides",
  "settings",
]);

const STRING_ENUMS: Record<string, ReadonlySet<string>> = {
  maxWidth: new Set(["full", "wide", "contained", "narrow"]),
  shadow: new Set(["none", "sm", "md", "lg", "floating"]),
  overflow: new Set(["visible", "clip", "auto"]),
  borderRadius: new Set(["none", "sm", "md", "lg", "xl"]),
  paddingX: new Set(["none", "sm", "md", "lg"]),
  paddingY: new Set(["none", "sm", "md", "lg", "xl"]),
  gap: new Set(["sm", "md", "lg"]),
  verticalAlign: new Set(["start", "center", "stretch"]),
  alignItems: new Set(["stretch", "start", "center", "end"]),
  justifyItems: new Set(["stretch", "start", "center", "end"]),
};

function isNumericStyleKey(type: StyleCopyableBlockType, key: string): boolean {
  if (key === "borderWidthPx" || key === "marginTopPx" || key === "marginBottomPx" || key === "borderRadiusPx") {
    return true;
  }
  if (key === "paddingPx" || key === "opacity" || key === "rotateDeg" || key === "gapPx" || key === "gapX" || key === "gapY") {
    return true;
  }
  return (type === "Frame" || type === "Grid") && (key === "paddingX" || key === "paddingY");
}

function isAllowedStyleValue(type: StyleCopyableBlockType, key: string, value: unknown): boolean {
  if (value === undefined) return false;
  if (key === "backgroundColor" || key === "borderColor") {
    return typeof value === "string" && SAFE_COLOR_RE.test(value.trim());
  }
  if (key === "styleAst") {
    return typeof value === "object" && value !== null && !Array.isArray(value);
  }
  if (isNumericStyleKey(type, key)) {
    return typeof value === "number" && Number.isFinite(value);
  }
  const allowedEnum = STRING_ENUMS[key];
  if (allowedEnum) {
    return typeof value === "string" && allowedEnum.has(value);
  }
  return false;
}

function cloneSafeValue(value: unknown, key?: string): unknown {
  if (key === "styleAst" && typeof value === "object" && value !== null && !Array.isArray(value)) {
    return sanitizeStyleAst(value);
  }
  if (typeof value === "object" && value !== null) {
    return JSON.parse(JSON.stringify(value));
  }
  return value;
}

export function isStyleCopyableBlockType(type: string): type is StyleCopyableBlockType {
  return Object.prototype.hasOwnProperty.call(ALLOWED_STYLE_KEYS_BY_TYPE, type);
}

let currentSnapshot: CopiedBlockStyleSnapshot | null = null;
const listeners = new Set<() => void>();

function notifyListeners() {
  for (const listener of listeners) listener();
}

export function subscribeCopiedBlockStyle(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getCopiedBlockStyleSnapshot(): CopiedBlockStyleSnapshot | null {
  return currentSnapshot;
}

export function clearCopiedBlockStyle(): void {
  currentSnapshot = null;
  notifyListeners();
}

/** Copies only allowlisted, sanitized visual props from a container/structural block. */
export function copyBlockStyle(
  type: string,
  props: Record<string, unknown>
): CopiedBlockStyleSnapshot | null {
  if (!isStyleCopyableBlockType(type)) return null;
  const allowlist = ALLOWED_STYLE_KEYS_BY_TYPE[type];
  const styles: Record<string, unknown> = {};

  for (const key of allowlist) {
    if (FORBIDDEN_KEYS.has(key)) continue;
    if (!Object.prototype.hasOwnProperty.call(props, key)) continue;
    const raw = props[key];
    if (!isAllowedStyleValue(type, key, raw)) continue;
    styles[key] = typeof raw === "string" ? raw.trim() : cloneSafeValue(raw, key);
  }

  currentSnapshot = {
    sourceType: type,
    styles,
    copiedAt: Date.now(),
  };
  notifyListeners();
  return currentSnapshot;
}

/** Builds a safe patch containing only visual props compatible with the target container block. */
export function resolvePastedStylePatch(
  targetType: string,
  snapshot: CopiedBlockStyleSnapshot | null = currentSnapshot
): Record<string, unknown> | null {
  if (!snapshot || !isStyleCopyableBlockType(targetType)) return null;
  const targetAllowlist = ALLOWED_STYLE_KEYS_BY_TYPE[targetType];
  const patch: Record<string, unknown> = {};

  for (const key of targetAllowlist) {
    if (FORBIDDEN_KEYS.has(key)) continue;
    if (!Object.prototype.hasOwnProperty.call(snapshot.styles, key)) continue;
    const value = snapshot.styles[key];
    if (!isAllowedStyleValue(targetType, key, value)) continue;
    if (targetType === "ArtboardOverlay" && key === "overflow" && value === "auto") continue;
    patch[key] = cloneSafeValue(value, key);
  }

  return Object.keys(patch).length > 0 ? patch : null;
}

export function useCopiedBlockStyle(): CopiedBlockStyleSnapshot | null {
  return useSyncExternalStore(
    subscribeCopiedBlockStyle,
    getCopiedBlockStyleSnapshot,
    () => null
  );
}
