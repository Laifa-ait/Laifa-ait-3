import React from "react";
import { FieldGroup, FieldTab, type ComponentConfig } from "@puckeditor/core";
import { usePuckStoreRuntime } from "../puck.runtimeContext";
import { resolveVisibilityClasses } from "../adapters/theme.adapter";
import {
  clampAtelierNumber,
  resolveAtelierStyleAstCss,
} from "../adapters/atelierStyleAstHelper";
import { ThemeColorField } from "../fields/ThemeColorField";
import { ResponsiveVisibilityField } from "../fields/ResponsiveVisibilityField";
import type { ArtboardOverlayProps, OverlayItemProps } from "../puck.types";

type ArtboardRenderProps = Parameters<
  ComponentConfig<ArtboardOverlayProps>["render"]
>[0];
type OverlayItemRenderProps = Parameters<
  ComponentConfig<OverlayItemProps>["render"]
>[0];

const OVERLAY_SLOT_DISALLOW = ["ContactFooterBlock"];

const ArtboardOverlayView: React.FC<ArtboardRenderProps> = ({
  id,
  label,
  heightPx = 420,
  backgroundColor,
  borderRadiusPx = 0,
  overflow = "clip",
  visibility,
  styleAst,
  children: ContentSlot,
  puck,
}) => {
  const { isEditable, previewViewport } = usePuckStoreRuntime();
  const vis = resolveVisibilityClasses(visibility, isEditable, previewViewport);
  if (vis.hiddenInPublic && !isEditable) return null;

  const safeHeight = clampAtelierNumber(heightPx, 160, 1200, 420);
  const safeRadius = clampAtelierNumber(borderRadiusPx, 0, 64, 0);
  const astStyle = resolveAtelierStyleAstCss(styleAst, previewViewport);

  return (
    <div
      ref={puck?.dragRef}
      id={`studio-section-${id}`}
      data-puck-structural="ArtboardOverlay"
      data-atelier-container="artboard-overlay"
      aria-label={label || "Calque libre borné"}
      className={`relative w-full min-w-0 ${vis.className}`.trim()}
      style={{
        minHeight: `${safeHeight}px`,
        backgroundColor: backgroundColor || undefined,
        borderRadius: safeRadius > 0 ? `${safeRadius}px` : undefined,
        overflow,
        ...astStyle,
      }}
    >
      {vis.hiddenLabel && isEditable && (
        <span className="absolute top-1.5 end-2 z-30 px-2 py-0.5 rounded bg-slate-900 text-white text-[10px] font-semibold">
          {vis.hiddenLabel}
        </span>
      )}
      <ContentSlot className="relative w-full h-full" style={{ minHeight: `${safeHeight}px` }} />
    </div>
  );
};

const OverlayItemView: React.FC<OverlayItemRenderProps> = ({
  id,
  label,
  insetInlineStartPct = 8,
  topPct = 10,
  widthPct = 40,
  zIndex = 2,
  rotateDeg = 0,
  opacity = 1,
  visibility,
  styleAst,
  children: ContentSlot,
  puck,
}) => {
  const { isEditable, previewViewport } = usePuckStoreRuntime();
  const vis = resolveVisibilityClasses(visibility, isEditable, previewViewport);
  if (vis.hiddenInPublic && !isEditable) return null;

  const safeStart = clampAtelierNumber(insetInlineStartPct, 0, 100, 8);
  const safeTop = clampAtelierNumber(topPct, 0, 100, 10);
  const safeWidth = clampAtelierNumber(widthPct, 5, 100, 40);
  const safeZ = Math.round(clampAtelierNumber(zIndex, 0, 50, 2));
  const safeRotate = clampAtelierNumber(rotateDeg, -180, 180, 0);
  const safeOpacity = clampAtelierNumber(opacity, 0, 1, 1);
  const astStyle = resolveAtelierStyleAstCss(styleAst, previewViewport);

  return (
    <div
      ref={puck?.dragRef}
      id={`studio-section-${id}`}
      data-puck-structural="OverlayItem"
      data-atelier-container="overlay-item"
      aria-label={label || "Élément superposé"}
      className={`absolute min-w-0 ${vis.className}`.trim()}
      style={{
        insetInlineStart: `${safeStart}%`,
        top: `${safeTop}%`,
        width: `${safeWidth}%`,
        zIndex: safeZ,
        transform: safeRotate !== 0 ? `rotate(${safeRotate}deg)` : undefined,
        opacity: safeOpacity,
        ...astStyle,
      }}
    >
      <ContentSlot className="flex flex-col gap-2 min-h-[32px] w-full" />
    </div>
  );
};

export const ArtboardOverlayConfig: ComponentConfig<ArtboardOverlayProps> = {
  label: "Calque Libre (Overlay)",
  inline: true,
  defaultProps: {
    label: "Calque libre",
    heightPx: 420,
    backgroundColor: "",
    borderRadiusPx: 0,
    overflow: "clip",
    visibility: {},
    children: [],
  },
  fields: {
    label: { type: "text", label: "Nom du calque" },
    heightPx: { type: "number", label: "Hauteur de la scène (px)", min: 160, max: 1200 },
    backgroundColor: {
      type: "custom",
      label: "Couleur de fond",
      render: ({ value, onChange }) => (
        <ThemeColorField label="Couleur de fond" value={value} onChange={onChange} />
      ),
    },
    borderRadiusPx: { type: "number", label: "Arrondi (px)", min: 0, max: 64 },
    overflow: {
      type: "radio",
      label: "Débordement",
      options: [
        { label: "Rogner (clip)", value: "clip" },
        { label: "Visible", value: "visible" },
      ],
    },
    visibility: {
      type: "custom",
      label: "Visibilité",
      render: ({ value, onChange }) => (
        <ResponsiveVisibilityField value={value} onChange={onChange} showAlignment={false} />
      ),
    },
    children: { type: "slot", disallow: OVERLAY_SLOT_DISALLOW },
  },
  renderFields: ({ fields }) => (
    <div className="space-y-3">
      <FieldTab label="Layout">
        <FieldGroup label="Scène bornée" defaultExpanded>
          <FieldGroup.Item>{fields.label}</FieldGroup.Item>
          <FieldGroup.Item>{fields.heightPx}</FieldGroup.Item>
          <FieldGroup.Item>{fields.overflow}</FieldGroup.Item>
        </FieldGroup>
      </FieldTab>
      <FieldTab label="Style">
        <FieldGroup label="Surface" defaultExpanded>
          <FieldGroup.Item>{fields.backgroundColor}</FieldGroup.Item>
          <FieldGroup.Item>{fields.borderRadiusPx}</FieldGroup.Item>
        </FieldGroup>
        <FieldGroup label="Affichage par écran" defaultExpanded={false}>
          <FieldGroup.Item>{fields.visibility}</FieldGroup.Item>
        </FieldGroup>
      </FieldTab>
    </div>
  ),
  render: (props) => <ArtboardOverlayView {...props} />,
};

export const OverlayItemConfig: ComponentConfig<OverlayItemProps> = {
  label: "Élément Libre (Overlay)",
  inline: true,
  defaultProps: {
    label: "Calque flottant",
    insetInlineStartPct: 8,
    topPct: 10,
    widthPct: 40,
    zIndex: 2,
    rotateDeg: 0,
    opacity: 1,
    visibility: {},
    children: [],
  },
  fields: {
    label: { type: "text", label: "Nom de l'élément" },
    insetInlineStartPct: { type: "number", label: "Position X logique (%)", min: 0, max: 100 },
    topPct: { type: "number", label: "Position Y (%)", min: 0, max: 100 },
    widthPct: { type: "number", label: "Largeur (%)", min: 5, max: 100 },
    zIndex: { type: "number", label: "Profondeur (z-index)", min: 0, max: 50 },
    rotateDeg: { type: "number", label: "Rotation (deg)", min: -180, max: 180 },
    opacity: { type: "number", label: "Opacité (0–1)", min: 0, max: 1 },
    visibility: {
      type: "custom",
      label: "Visibilité",
      render: ({ value, onChange }) => (
        <ResponsiveVisibilityField value={value} onChange={onChange} showAlignment={false} />
      ),
    },
    children: { type: "slot", disallow: OVERLAY_SLOT_DISALLOW },
  },
  renderFields: ({ fields }) => (
    <div className="space-y-3">
      <FieldTab label="Layout">
        <FieldGroup label="Position libre (RTL logique)" defaultExpanded>
          <FieldGroup.Item>{fields.label}</FieldGroup.Item>
          <FieldGroup.Item>{fields.insetInlineStartPct}</FieldGroup.Item>
          <FieldGroup.Item>{fields.topPct}</FieldGroup.Item>
          <FieldGroup.Item>{fields.widthPct}</FieldGroup.Item>
          <FieldGroup.Item>{fields.zIndex}</FieldGroup.Item>
        </FieldGroup>
      </FieldTab>
      <FieldTab label="Style">
        <FieldGroup label="Transformation & Opacité" defaultExpanded>
          <FieldGroup.Item>{fields.rotateDeg}</FieldGroup.Item>
          <FieldGroup.Item>{fields.opacity}</FieldGroup.Item>
        </FieldGroup>
        <FieldGroup label="Affichage par écran" defaultExpanded={false}>
          <FieldGroup.Item>{fields.visibility}</FieldGroup.Item>
        </FieldGroup>
      </FieldTab>
    </div>
  ),
  render: (props) => <OverlayItemView {...props} />,
};
