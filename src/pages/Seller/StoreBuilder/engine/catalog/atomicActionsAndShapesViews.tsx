import React from "react";
import type { ComponentConfig } from "@puckeditor/core";
import {
  Award, CheckCircle2, Clock, Flame, Gift, Heart, Leaf, MapPin,
  Phone, ShieldCheck, ShoppingBag, Sparkles, Star, Tag, Truck, Zap,
} from "lucide-react";
import { readableTextColor } from "../../../../../components/Store/sections/themeColorUtils";
import { usePuckStoreRuntime } from "../puck.runtimeContext";
import { resolveVisibilityClasses } from "../adapters/theme.adapter";
import { clampAtelierNumber, resolveAtelierStyleAstCss } from "../adapters/atelierStyleAstHelper";
import { SAFE_COLOR_RE } from "../adapters/atelierBoxStyleHelper";
import { resolveDataBindingText, useBoundProduct } from "../adapters/dataBindingResolver";
import { isSafeClientPuckUrl } from "../puck.data";
import type { AtomBadgeProps, AtomButtonProps, AtomIconName, AtomIconProps, AtomShapeProps } from "../puckAtomic.types";

const ICON_MAP: Record<AtomIconName, React.FC<{ className?: string; style?: React.CSSProperties }>> = {
  sparkles: Sparkles, truck: Truck, shield: ShieldCheck, star: Star,
  heart: Heart, flame: Flame, clock: Clock, mapPin: MapPin,
  phone: Phone, bag: ShoppingBag, award: Award, check: CheckCircle2,
  zap: Zap, gift: Gift, leaf: Leaf, tag: Tag,
};

const SHAPE_PATHS: Record<AtomShapeProps["shape"], string> = {
  wave: "M0,40 C240,100 480,-20 720,40 C960,100 1200,0 1440,40 L1440,100 L0,100 Z",
  arch: "M0,100 Q720,-40 1440,100 L1440,100 L0,100 Z",
  blob: "M0,65 C220,10 440,100 720,35 C1000,-10 1220,90 1440,45 L1440,100 L0,100 Z",
  curve: "M0,0 Q720,100 1440,0 L1440,100 L0,100 Z",
  diagonal: "M0,85 L1440,10 L1440,100 L0,100 Z",
};

const pickSafeColor = (raw?: string): string | undefined => {
  const trimmed = typeof raw === "string" ? raw.trim() : "";
  return trimmed && SAFE_COLOR_RE.test(trimmed) ? trimmed : undefined;
};

const resolveForeground = (explicitColor: string | undefined, cssFallbackVar: string): string => {
  if (explicitColor && explicitColor.startsWith("#")) return readableTextColor(explicitColor);
  return cssFallbackVar;
};

export const AtomButtonView: React.FC<Parameters<ComponentConfig<AtomButtonProps>["render"]>[0]> = ({
  id, label, href, variant = "primary", size = "md", borderRadiusPx = 10, fullWidth = false, color, visibility, styleAst, puck,
}) => {
  const { isEditable, previewViewport, storeConfig } = usePuckStoreRuntime();
  const product = useBoundProduct();
  const vis = resolveVisibilityClasses(visibility, isEditable, previewViewport);
  if (vis.hiddenInPublic && !isEditable) return <></>;
  const safeColor = pickSafeColor(color);
  const accent = safeColor || "var(--store-primary, #0F172A)";
  const fg = resolveForeground(safeColor, "var(--store-btn-text, #FFFFFF)");
  const resolvedLabel = resolveDataBindingText(label, product, storeConfig, isEditable) || "Bouton";
  const resolvedHref = resolveDataBindingText(href, product, storeConfig, false);
  const safeHref = resolvedHref && isSafeClientPuckUrl(resolvedHref) ? resolvedHref : "#";
  const sizeCls = size === "sm" ? "min-h-[36px] px-4 text-[12px]" : size === "lg" ? "min-h-[50px] px-7 text-[15px]" : "min-h-[44px] px-5 text-[13.5px]";
  const inlineStyle: React.CSSProperties = {
    borderRadius: `${clampAtelierNumber(borderRadiusPx, 0, 99, 10)}px`,
    ...(variant === "primary" ? { backgroundColor: accent, color: fg } : {}),
    ...(variant === "secondary" ? { backgroundColor: "var(--store-surface, #F1F5F9)", color: safeColor || "var(--store-text, #0F172A)", border: "1px solid var(--store-border, #E2E8F0)" } : {}),
    ...(variant === "outline" ? { border: `1.5px solid ${accent}`, color: accent, backgroundColor: "transparent" } : {}),
    ...(variant === "ghost" ? { color: safeColor || "var(--store-text, #0F172A)", backgroundColor: "transparent" } : {}),
    ...resolveAtelierStyleAstCss(styleAst, previewViewport),
  };
  return (
    <a
      ref={puck?.dragRef} id={`studio-atom-${id}`} data-puck-atom="AtomButton" href={safeHref}
      onClick={isEditable ? (e) => e.preventDefault() : undefined} style={inlineStyle}
      className={`inline-flex items-center justify-center font-semibold transition-opacity hover:opacity-90 ${sizeCls} ${fullWidth ? "w-full" : "w-fit"} ${vis.className}`.trim()}
    >
      {resolvedLabel}
    </a>
  );
};

export const AtomBadgeView: React.FC<Parameters<ComponentConfig<AtomBadgeProps>["render"]>[0]> = ({
  id, text, variant = "soft", color, visibility, styleAst, puck,
}) => {
  const { isEditable, previewViewport, storeConfig } = usePuckStoreRuntime();
  const product = useBoundProduct();
  const vis = resolveVisibilityClasses(visibility, isEditable, previewViewport);
  if (vis.hiddenInPublic && !isEditable) return <></>;
  const safeColor = pickSafeColor(color);
  const accent = safeColor || "var(--store-accent, var(--store-primary, #0F172A))";
  const fg = resolveForeground(safeColor, "var(--store-badge-text, #FFFFFF)");
  const resolved = resolveDataBindingText(text, product, storeConfig, isEditable) || "Badge";
  const style: React.CSSProperties = {
    ...(variant === "solid" ? { backgroundColor: accent, color: fg }
      : variant === "outline" ? { border: `1px solid ${accent}`, color: accent }
        : { backgroundColor: "var(--store-surface, #F1F5F9)", color: safeColor || "var(--store-text, #0F172A)", border: "1px solid var(--store-border, #E2E8F0)" }),
    ...resolveAtelierStyleAstCss(styleAst, previewViewport),
  };
  return (
    <span
      ref={puck?.dragRef} id={`studio-atom-${id}`} data-puck-atom="AtomBadge" style={style}
      className={`inline-flex items-center px-3 py-1 rounded-full text-[11.5px] font-semibold tabular-nums w-fit ${vis.className}`.trim()}
    >
      {resolved}
    </span>
  );
};

export const AtomIconView: React.FC<Parameters<ComponentConfig<AtomIconProps>["render"]>[0]> = ({
  id, iconName = "sparkles", sizePx = 28, color, frameStyle = "soft-circle", label, visibility, styleAst, puck,
}) => {
  const { isEditable, previewViewport } = usePuckStoreRuntime();
  const vis = resolveVisibilityClasses(visibility, isEditable, previewViewport);
  if (vis.hiddenInPublic && !isEditable) return <></>;
  const Icon = ICON_MAP[iconName] || Sparkles;
  const safeSize = clampAtelierNumber(sizePx, 16, 96, 28);
  const accent = pickSafeColor(color) || "var(--store-accent, var(--store-primary, #0F172A))";
  const frameCls =
    frameStyle === "soft-circle"
      ? "rounded-full bg-[var(--store-surface,#F1F5F9)] border border-[var(--store-border,#E2E8F0)] p-3"
      : frameStyle === "soft-square"
      ? "rounded-xl bg-[var(--store-surface,#F1F5F9)] border border-[var(--store-border,#E2E8F0)] p-3"
      : "";
  return (
    <span
      ref={puck?.dragRef} id={`studio-atom-${id}`} data-puck-atom="AtomIcon"
      role={label ? "img" : undefined} aria-label={label || undefined} aria-hidden={label ? undefined : true}
      style={resolveAtelierStyleAstCss(styleAst, previewViewport)}
      className={`inline-flex items-center justify-center w-fit ${frameCls} ${vis.className}`.trim()}
    >
      <Icon style={{ width: `${safeSize}px`, height: `${safeSize}px`, color: accent }} />
    </span>
  );
};

export const AtomShapeView: React.FC<Parameters<ComponentConfig<AtomShapeProps>["render"]>[0]> = ({
  id, shape = "wave", heightPx = 64, fillColor, flipY = false, visibility, styleAst, puck,
}) => {
  const { isEditable, previewViewport } = usePuckStoreRuntime();
  const vis = resolveVisibilityClasses(visibility, isEditable, previewViewport);
  if (vis.hiddenInPublic && !isEditable) return <></>;
  return (
    <div ref={puck?.dragRef} id={`studio-atom-${id}`} data-puck-atom="AtomShape" aria-hidden="true" style={resolveAtelierStyleAstCss(styleAst, previewViewport)} className={`w-full overflow-hidden leading-none ${vis.className}`.trim()}>
      <svg viewBox="0 0 1440 100" preserveAspectRatio="none" className="block w-full" style={{ height: `${clampAtelierNumber(heightPx, 24, 240, 64)}px`, transform: flipY ? "scaleY(-1)" : undefined }}>
        <path d={SHAPE_PATHS[shape] || SHAPE_PATHS.wave} fill={pickSafeColor(fillColor) || "var(--store-surface, #F1F5F9)"} />
      </svg>
    </div>
  );
};
