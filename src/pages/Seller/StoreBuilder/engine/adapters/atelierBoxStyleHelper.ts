import type React from "react";
import { clampAtelierNumber } from "./atelierStyleAstHelper";

export type AtelierShadowPreset = "none" | "sm" | "md" | "lg" | "floating";

export const ATELIER_SHADOW_OPTIONS: ReadonlyArray<{ label: string; value: AtelierShadowPreset }> = [
  { label: "Aucune", value: "none" },
  { label: "Douce", value: "sm" },
  { label: "Moyenne", value: "md" },
  { label: "Marquée", value: "lg" },
  { label: "Flottante", value: "floating" },
];

const SHADOW_MAP: Record<AtelierShadowPreset, string | undefined> = {
  none: undefined,
  sm: "0 2px 8px -2px rgba(15, 23, 42, 0.10), 0 1px 3px -1px rgba(15, 23, 42, 0.06)",
  md: "0 8px 20px -4px rgba(15, 23, 42, 0.14), 0 3px 8px -2px rgba(15, 23, 42, 0.08)",
  lg: "0 16px 36px -8px rgba(15, 23, 42, 0.20), 0 6px 14px -4px rgba(15, 23, 42, 0.10)",
  floating: "0 24px 48px -12px rgba(15, 23, 42, 0.26), 0 10px 20px -6px rgba(15, 23, 42, 0.14)",
};

export const SAFE_COLOR_RE =
  /^(#([0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})|transparent|var\(\s*--store-[a-z0-9-]+\s*,\s*(#[0-9a-fA-F]{3,8}|transparent|var\(\s*--store-[a-z0-9-]+\s*,\s*(#[0-9a-fA-F]{3,8}|transparent)\s*\))\s*\))$/i;

export interface AtelierBoxProps {
  borderWidthPx?: number;
  borderColor?: string;
  shadow?: AtelierShadowPreset;
  marginTopPx?: number;
  marginBottomPx?: number;
}

export interface AtelierSurfaceStyleInput extends AtelierBoxProps {
  paddingPx?: number;
  borderRadiusPx?: number;
  backgroundColor?: string;
}

/** Resolves safe inline box styling (border, shadow, external vertical margins) for Atelier containers. */
export function resolveAtelierBoxStyle(input: AtelierSurfaceStyleInput): React.CSSProperties {
  const style: React.CSSProperties = {};
  const bw = clampAtelierNumber(input.borderWidthPx, 0, 12, 0);
  if (bw > 0) {
    const rawColor = typeof input.borderColor === "string" ? input.borderColor.trim() : "";
    const safeBorderColor = rawColor && SAFE_COLOR_RE.test(rawColor) ? rawColor : "rgba(15, 23, 42, 0.14)";
    style.border = `${bw}px solid ${safeBorderColor}`;
  }
  const shadowCss = input.shadow ? SHADOW_MAP[input.shadow] : undefined;
  if (shadowCss) style.boxShadow = shadowCss;

  const mt = clampAtelierNumber(input.marginTopPx, 0, 120, 0);
  const mb = clampAtelierNumber(input.marginBottomPx, 0, 120, 0);
  if (mt > 0) style.marginBlockStart = `${mt}px`;
  if (mb > 0) style.marginBlockEnd = `${mb}px`;

  if (input.paddingPx !== undefined) {
    const p = clampAtelierNumber(input.paddingPx, 0, 96, 0);
    if (p > 0) style.padding = `${p}px`;
  }
  if (input.borderRadiusPx !== undefined) {
    const r = clampAtelierNumber(input.borderRadiusPx, 0, 64, 0);
    if (r > 0) style.borderRadius = `${r}px`;
  }
  if (typeof input.backgroundColor === "string" && input.backgroundColor.trim()) {
    const bg = input.backgroundColor.trim();
    if (SAFE_COLOR_RE.test(bg)) style.backgroundColor = bg;
  }
  return style;
}
