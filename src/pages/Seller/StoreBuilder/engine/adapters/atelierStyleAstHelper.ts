import type React from "react";
import { sanitizeStyleAst } from "../../../../../security/styleAstValidator";
import type { NodeResponsiveStyleMap, NodeStyleTokens } from "../../../../../types/studioStyleAst";

export function clampAtelierNumber(
  value: unknown,
  min: number,
  max: number,
  fallback: number
): number {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, num));
}

function tokensToReactStyle(tokens?: NodeStyleTokens): React.CSSProperties {
  if (!tokens) return {};
  const style: React.CSSProperties = {};
  if (tokens.display) style.display = tokens.display;
  if (tokens.flexDirection) style.flexDirection = tokens.flexDirection;
  if (tokens.flexWrap) style.flexWrap = tokens.flexWrap;
  if (tokens.justifyContent) style.justifyContent = tokens.justifyContent;
  if (tokens.alignItems) style.alignItems = tokens.alignItems;
  if (typeof tokens.flexGrow === "number") style.flexGrow = tokens.flexGrow;
  if (typeof tokens.flexShrink === "number") style.flexShrink = tokens.flexShrink;
  if (tokens.gap) style.gap = tokens.gap;
  if (tokens.rowGap) style.rowGap = tokens.rowGap;
  if (tokens.columnGap) style.columnGap = tokens.columnGap;
  if (tokens.gridTemplateColumns) style.gridTemplateColumns = tokens.gridTemplateColumns;
  if (tokens.gridColumn) style.gridColumn = tokens.gridColumn;
  if (tokens.gridRow) style.gridRow = tokens.gridRow;
  if (tokens.position) style.position = tokens.position;
  if (tokens.top) style.top = tokens.top;
  if (tokens.insetInlineStart) style.insetInlineStart = tokens.insetInlineStart;
  if (tokens.insetInlineEnd) style.insetInlineEnd = tokens.insetInlineEnd;
  if (typeof tokens.zIndex === "number") style.zIndex = tokens.zIndex;
  if (tokens.overflow) style.overflow = tokens.overflow;
  if (tokens.aspectRatio) style.aspectRatio = tokens.aspectRatio;
  if (tokens.width) style.width = tokens.width;
  if (tokens.height) style.height = tokens.height;
  if (tokens.minWidth) style.minWidth = tokens.minWidth;
  if (tokens.maxWidth) style.maxWidth = tokens.maxWidth;
  if (tokens.minHeight) style.minHeight = tokens.minHeight;
  if (tokens.maxHeight) style.maxHeight = tokens.maxHeight;
  if (tokens.padding) style.padding = tokens.padding;
  if (tokens.paddingBlockStart) style.paddingBlockStart = tokens.paddingBlockStart;
  if (tokens.paddingBlockEnd) style.paddingBlockEnd = tokens.paddingBlockEnd;
  if (tokens.paddingInlineStart) style.paddingInlineStart = tokens.paddingInlineStart;
  if (tokens.paddingInlineEnd) style.paddingInlineEnd = tokens.paddingInlineEnd;
  if (tokens.margin) style.margin = tokens.margin;
  if (tokens.marginBlockStart) style.marginBlockStart = tokens.marginBlockStart;
  if (tokens.marginBlockEnd) style.marginBlockEnd = tokens.marginBlockEnd;
  if (tokens.marginInlineStart) style.marginInlineStart = tokens.marginInlineStart;
  if (tokens.marginInlineEnd) style.marginInlineEnd = tokens.marginInlineEnd;
  if (tokens.color) style.color = tokens.color;
  if (tokens.backgroundColor) style.backgroundColor = tokens.backgroundColor;
  if (tokens.backgroundImage) style.backgroundImage = tokens.backgroundImage;
  if (typeof tokens.opacity === "number") style.opacity = tokens.opacity;
  if (tokens.borderWidth) style.borderWidth = tokens.borderWidth;
  if (tokens.borderStyle) style.borderStyle = tokens.borderStyle;
  if (tokens.borderColor) style.borderColor = tokens.borderColor;
  if (tokens.borderRadius) style.borderRadius = tokens.borderRadius;
  if (tokens.boxShadow) style.boxShadow = tokens.boxShadow;
  if (tokens.textShadow) style.textShadow = tokens.textShadow;
  if (tokens.backdropFilter) style.backdropFilter = tokens.backdropFilter;
  if (tokens.mixBlendMode) style.mixBlendMode = tokens.mixBlendMode;
  if (tokens.clipPath) style.clipPath = tokens.clipPath;
  if (tokens.transform) style.transform = tokens.transform;
  if (tokens.fontFamily) style.fontFamily = tokens.fontFamily;
  if (tokens.fontSize) style.fontSize = tokens.fontSize;
  if (typeof tokens.fontWeight === "number") style.fontWeight = tokens.fontWeight;
  if (tokens.lineHeight) style.lineHeight = tokens.lineHeight;
  if (tokens.letterSpacing) style.letterSpacing = tokens.letterSpacing;
  if (tokens.textAlign) style.textAlign = tokens.textAlign;
  return style;
}

/**
 * Safely resolves sanitized Style AST tokens for the active viewport cascade
 * (desktop -> tablet -> mobile) without ever injecting raw CSS strings.
 */
export function resolveAtelierStyleAstCss(
  rawStyleAst?: NodeResponsiveStyleMap,
  viewport?: "mobile" | "tablet" | "desktop"
): React.CSSProperties {
  if (!rawStyleAst || typeof rawStyleAst !== "object") return {};
  const clean = sanitizeStyleAst(rawStyleAst);
  const desktopBase = tokensToReactStyle(clean.desktop?.base);
  if (viewport === "tablet") {
    return { ...desktopBase, ...tokensToReactStyle(clean.tablet?.base) };
  }
  if (viewport === "mobile") {
    return {
      ...desktopBase,
      ...tokensToReactStyle(clean.tablet?.base),
      ...tokensToReactStyle(clean.mobile?.base),
    };
  }
  return desktopBase;
}
