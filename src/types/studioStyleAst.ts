/**
 * Canonical Design Style AST types for Olmart Studio Next-Gen.
 * Separates structured, validated visual styling from raw DOM strings
 * to enable full visual freedom without XSS or cross-store CSS leakage.
 */

export type StudioChromeTheme = "light" | "dark";

export type StyleBreakpointKey = "desktop" | "tablet" | "mobile";
export type StyleStateKey = "base" | "hover" | "focus" | "active";

export type StyleDisplayValue = "block" | "flex" | "inline-flex" | "grid" | "none";
export type StyleFlexDirection = "row" | "row-reverse" | "column" | "column-reverse";
export type StyleFlexWrap = "nowrap" | "wrap" | "wrap-reverse";
export type StyleJustifyContent =
  | "flex-start"
  | "center"
  | "flex-end"
  | "space-between"
  | "space-around"
  | "space-evenly";
export type StyleAlignItems = "stretch" | "flex-start" | "center" | "flex-end" | "baseline";
export type StylePosition = "static" | "relative" | "absolute" | "sticky";
export type StyleOverflow = "visible" | "hidden" | "auto" | "clip";
export type StyleTextAlign = "start" | "center" | "end" | "justify" | "left" | "right";
export type StyleMixBlendMode =
  | "normal"
  | "multiply"
  | "screen"
  | "overlay"
  | "darken"
  | "lighten"
  | "soft-light"
  | "hard-light"
  | "difference";
export type StyleBorderStyle = "none" | "solid" | "dashed" | "dotted";

export interface NodeStyleTokens {
  display?: StyleDisplayValue;
  flexDirection?: StyleFlexDirection;
  flexWrap?: StyleFlexWrap;
  justifyContent?: StyleJustifyContent;
  alignItems?: StyleAlignItems;
  flexGrow?: number;
  flexShrink?: number;
  gap?: string;
  rowGap?: string;
  columnGap?: string;
  gridTemplateColumns?: string;
  gridColumn?: string;
  gridRow?: string;
  position?: StylePosition;
  top?: string;
  right?: string;
  bottom?: string;
  left?: string;
  insetInlineStart?: string;
  insetInlineEnd?: string;
  zIndex?: number;
  overflow?: StyleOverflow;
  aspectRatio?: string;
  width?: string;
  height?: string;
  minWidth?: string;
  maxWidth?: string;
  minHeight?: string;
  maxHeight?: string;
  padding?: string;
  paddingBlockStart?: string;
  paddingBlockEnd?: string;
  paddingInlineStart?: string;
  paddingInlineEnd?: string;
  margin?: string;
  marginBlockStart?: string;
  marginBlockEnd?: string;
  marginInlineStart?: string;
  marginInlineEnd?: string;
  color?: string;
  backgroundColor?: string;
  backgroundImage?: string;
  opacity?: number;
  borderWidth?: string;
  borderStyle?: StyleBorderStyle;
  borderColor?: string;
  borderRadius?: string;
  borderStartStartRadius?: string;
  borderStartEndRadius?: string;
  borderEndStartRadius?: string;
  borderEndEndRadius?: string;
  boxShadow?: string;
  textShadow?: string;
  backdropFilter?: string;
  mixBlendMode?: StyleMixBlendMode;
  clipPath?: string;
  transform?: string;
  fontFamily?: string;
  fontSize?: string;
  fontWeight?: number;
  lineHeight?: string;
  letterSpacing?: string;
  textAlign?: StyleTextAlign;
}

export interface NodeStyleStateMap {
  base?: NodeStyleTokens;
  hover?: NodeStyleTokens;
  focus?: NodeStyleTokens;
  active?: NodeStyleTokens;
}

export interface NodeResponsiveStyleMap {
  desktop?: NodeStyleStateMap;
  tablet?: NodeStyleStateMap;
  mobile?: NodeStyleStateMap;
}
