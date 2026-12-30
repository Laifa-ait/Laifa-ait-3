import React from "react";
import type { ComponentConfig } from "@puckeditor/core";
import { Film } from "lucide-react";
import { usePuckStoreRuntime } from "../puck.runtimeContext";
import { resolveVisibilityClasses } from "../adapters/theme.adapter";
import { clampAtelierNumber, resolveAtelierStyleAstCss } from "../adapters/atelierStyleAstHelper";
import { SAFE_COLOR_RE } from "../adapters/atelierBoxStyleHelper";
import {
  resolveBoundMediaUrl,
  resolveDataBindingText,
  useBoundProduct,
} from "../adapters/dataBindingResolver";
import { resolveSafeVideoSource } from "../adapters/embedUrlAllowlist";
import { isSafeClientPuckUrl } from "../puck.data";
import { resolveObjectPositionCss } from "../../utils/imageRatioCheck";
import type {
  AtomHeadingProps,
  AtomImageProps,
  AtomTextProps,
  AtomVideoProps,
} from "../puckAtomic.types";

const ALIGN_MAP = { start: "text-start", center: "text-center", end: "text-end" } as const;
const pickSafeColor = (raw?: string): string | undefined => {
  const trimmed = typeof raw === "string" ? raw.trim() : "";
  return trimmed && SAFE_COLOR_RE.test(trimmed) ? trimmed : undefined;
};

export const AtomHeadingView: React.FC<Parameters<ComponentConfig<AtomHeadingProps>["render"]>[0]> = ({
  id, text, tag = "h2", fontSizePx = 28, weight = "700", align = "start", color, visibility, styleAst, puck,
}) => {
  const { isEditable, previewViewport, storeConfig } = usePuckStoreRuntime();
  const product = useBoundProduct();
  const vis = resolveVisibilityClasses(visibility, isEditable, previewViewport);
  if (vis.hiddenInPublic && !isEditable) return <></>;
  const resolved = resolveDataBindingText(text, product, storeConfig, isEditable);
  const Tag = tag;
  return (
    <Tag
      ref={puck?.dragRef} id={`studio-atom-${id}`} data-puck-atom="AtomHeading"
      className={`w-full min-w-0 leading-tight tracking-tight text-balance ${ALIGN_MAP[align]} ${vis.className}`.trim()}
      style={{
        fontSize: `${clampAtelierNumber(fontSizePx, 14, 96, 28)}px`,
        fontWeight: Number(weight) || 700,
        color: pickSafeColor(color) || "var(--store-text, #0F172A)",
        fontFamily: "var(--store-font-heading, inherit)",
        ...resolveAtelierStyleAstCss(styleAst, previewViewport),
      }}
    >
      {resolved || (isEditable ? "Titre" : "")}
    </Tag>
  );
};

export const AtomTextView: React.FC<Parameters<ComponentConfig<AtomTextProps>["render"]>[0]> = ({
  id, text, fontSizePx = 15, maxWidthCh = 65, align = "start", color, visibility, styleAst, puck,
}) => {
  const { isEditable, previewViewport, storeConfig } = usePuckStoreRuntime();
  const product = useBoundProduct();
  const vis = resolveVisibilityClasses(visibility, isEditable, previewViewport);
  if (vis.hiddenInPublic && !isEditable) return <></>;
  const resolved = resolveDataBindingText(text, product, storeConfig, isEditable);
  return (
    <p
      ref={puck?.dragRef} id={`studio-atom-${id}`} data-puck-atom="AtomText"
      className={`w-full min-w-0 leading-relaxed ${ALIGN_MAP[align]} ${align === "center" ? "mx-auto" : ""} ${vis.className}`.trim()}
      style={{
        fontSize: `${clampAtelierNumber(fontSizePx, 11, 32, 15)}px`,
        maxWidth: `${clampAtelierNumber(maxWidthCh, 20, 120, 65)}ch`,
        color: pickSafeColor(color) || "var(--store-muted-text, #475569)",
        ...resolveAtelierStyleAstCss(styleAst, previewViewport),
      }}
    >
      {resolved}
    </p>
  );
};

export const AtomImageView: React.FC<Parameters<ComponentConfig<AtomImageProps>["render"]>[0]> = ({
  id, imageUrl, alt, aspectRatio = "4/3", objectFit = "cover", focalPosition, borderRadiusPx = 12, visibility, styleAst, puck,
}) => {
  const { isEditable, previewViewport, storeConfig } = usePuckStoreRuntime();
  const product = useBoundProduct();
  const vis = resolveVisibilityClasses(visibility, isEditable, previewViewport);
  if (vis.hiddenInPublic && !isEditable) return <></>;
  const resolvedUrl = resolveBoundMediaUrl(imageUrl, product, storeConfig);
  const safeSrc = resolvedUrl && isSafeClientPuckUrl(resolvedUrl) ? resolvedUrl : "";
  if (!safeSrc && !isEditable) return <></>;
  const resolvedAlt = resolveDataBindingText(alt, product, storeConfig, false) || "Visuel boutique";
  return (
    <div
      ref={puck?.dragRef} id={`studio-atom-${id}`} data-puck-atom="AtomImage"
      className={`w-full overflow-hidden bg-[var(--store-surface,#F1F5F9)] ${vis.className}`.trim()}
      style={{
        aspectRatio: aspectRatio === "auto" ? undefined : aspectRatio,
        borderRadius: `${clampAtelierNumber(borderRadiusPx, 0, 64, 12)}px`,
        ...resolveAtelierStyleAstCss(styleAst, previewViewport),
      }}
    >
      {safeSrc ? (
        <img
          src={safeSrc} alt={resolvedAlt} loading="lazy" className="block w-full h-full"
          style={{ objectFit, objectPosition: resolveObjectPositionCss(focalPosition) }}
        />
      ) : (
        <div className="w-full h-full min-h-[140px] flex items-center justify-center text-[12px] text-[var(--store-muted-text,#64748B)] px-3 text-center">
          Choisissez une image ou liez {"{{product.image}}"}
        </div>
      )}
    </div>
  );
};

export const AtomVideoView: React.FC<Parameters<ComponentConfig<AtomVideoProps>["render"]>[0]> = ({
  id, videoUrl, posterUrl, title, aspectRatio = "16/9", muted = true, borderRadiusPx = 12, visibility, styleAst, puck,
}) => {
  const { isEditable, previewViewport, storeConfig } = usePuckStoreRuntime();
  const product = useBoundProduct();
  const vis = resolveVisibilityClasses(visibility, isEditable, previewViewport);
  if (vis.hiddenInPublic && !isEditable) return <></>;
  const source = resolveSafeVideoSource(videoUrl);
  if (!source && !isEditable) return <></>;
  const resolvedPoster = resolveBoundMediaUrl(posterUrl, product, storeConfig);
  const safePoster = resolvedPoster && isSafeClientPuckUrl(resolvedPoster) ? resolvedPoster : undefined;
  return (
    <div
      ref={puck?.dragRef} id={`studio-atom-${id}`} data-puck-atom="AtomVideo"
      className={`w-full overflow-hidden bg-slate-950 ${vis.className}`.trim()}
      style={{ aspectRatio, borderRadius: `${clampAtelierNumber(borderRadiusPx, 0, 48, 12)}px`, ...resolveAtelierStyleAstCss(styleAst, previewViewport) }}
    >
      {source?.kind === "embed" ? (
        <iframe src={source.src} title={title || "Vidéo"} loading="lazy" allow="accelerometer; autoplay; encrypted-media; picture-in-picture" allowFullScreen className="w-full h-full border-0" />
      ) : source?.kind === "native" ? (
        <video src={source.src} poster={safePoster} controls muted={muted} playsInline className="block w-full h-full object-cover" />
      ) : (
        <div className="w-full h-full min-h-[160px] flex flex-col items-center justify-center gap-2 text-slate-400 text-[12px] p-4 text-center">
          <Film className="w-6 h-6 opacity-70" />
          <span>Collez un lien HTTPS YouTube, Vimeo ou MP4/WebM autorisé.</span>
        </div>
      )}
    </div>
  );
};
