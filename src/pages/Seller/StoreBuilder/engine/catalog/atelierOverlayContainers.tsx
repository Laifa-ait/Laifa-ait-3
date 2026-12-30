import React from "react";
import { FieldGroup, FieldTab, type ComponentConfig } from "@puckeditor/core";
import { usePuckStoreRuntime } from "../puck.runtimeContext";
import { resolveVisibilityClasses } from "../adapters/theme.adapter";
import {
  clampAtelierNumber,
  resolveAtelierStyleAstCss,
} from "../adapters/atelierStyleAstHelper";
import {
  ATELIER_SHADOW_OPTIONS,
  resolveAtelierBoxStyle,
} from "../adapters/atelierBoxStyleHelper";
import { isSafeClientPuckUrl } from "../puck.data";
import { MediaPickerField } from "../fields/MediaPickerField";
import { ThemeColorField } from "../fields/ThemeColorField";
import { ResponsiveVisibilityField } from "../fields/ResponsiveVisibilityField";
import type { ArtboardOverlayProps } from "../puck.types";
export { OverlayItemConfig } from "./atelierOverlayItem";

type ArtboardRenderProps = Parameters<
  ComponentConfig<ArtboardOverlayProps>["render"]
>[0];

const OVERLAY_SLOT_DISALLOW = ["ContactFooterBlock"];

const ArtboardOverlayView: React.FC<ArtboardRenderProps> = ({
  id,
  label,
  heightPx = 420,
  backgroundColor,
  backgroundImageUrl,
  borderRadiusPx = 0,
  borderWidthPx = 0,
  borderColor,
  shadow = "none",
  marginTopPx = 0,
  marginBottomPx = 0,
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
  const safeBgImage =
    backgroundImageUrl && isSafeClientPuckUrl(backgroundImageUrl) && !/["'()\\\r\n]/.test(backgroundImageUrl)
      ? backgroundImageUrl
      : undefined;
  const boxStyle = resolveAtelierBoxStyle({ backgroundColor, borderWidthPx, borderColor, shadow, marginTopPx, marginBottomPx });
  const astStyle = resolveAtelierStyleAstCss(styleAst, previewViewport);

  return (
    <div
      ref={puck?.dragRef}
      id={`studio-section-${id}`}
      data-puck-structural="ArtboardOverlay"
      data-atelier-container="artboard-overlay"
      aria-label={label || "Zone libre"}
      className={`relative w-full min-w-0 ${vis.className}`.trim()}
      style={{
        minHeight: `${safeHeight}px`,
        backgroundImage: safeBgImage ? `url("${safeBgImage}")` : undefined,
        backgroundSize: safeBgImage ? "cover" : undefined,
        backgroundPosition: safeBgImage ? "center" : undefined,
        borderRadius: safeRadius > 0 ? `${safeRadius}px` : undefined,
        overflow,
        ...boxStyle,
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

export const ArtboardOverlayConfig: ComponentConfig<ArtboardOverlayProps> = {
  label: "Zone libre",
  inline: true,
  defaultProps: {
    label: "Zone libre",
    heightPx: 420,
    backgroundColor: "",
    backgroundImageUrl: "",
    borderRadiusPx: 0,
    borderWidthPx: 0,
    borderColor: "",
    shadow: "none",
    marginTopPx: 0,
    marginBottomPx: 0,
    overflow: "clip",
    visibility: {},
    children: [],
  },
  fields: {
    label: { type: "text", label: "Nom de la zone" },
    heightPx: { type: "number", label: "Hauteur de la zone (px)", min: 160, max: 1200 },
    backgroundImageUrl: {
      type: "custom",
      label: "Image de fond",
      render: ({ value, onChange }) => (
        <MediaPickerField label="Image de fond" value={value} onChange={onChange} />
      ),
    },
    backgroundColor: {
      type: "custom",
      label: "Couleur de fond",
      render: ({ value, onChange }) => (
        <ThemeColorField label="Couleur de fond" value={value} onChange={onChange} />
      ),
    },
    borderRadiusPx: { type: "number", label: "Arrondi (px)", min: 0, max: 64 },
    borderWidthPx: { type: "number", label: "Épaisseur bordure (px)", min: 0, max: 12 },
    borderColor: {
      type: "custom",
      label: "Couleur de bordure",
      render: ({ value, onChange }) => (
        <ThemeColorField label="Couleur de bordure" value={value} onChange={onChange} />
      ),
    },
    shadow: { type: "select", label: "Ombre portée", options: [...ATELIER_SHADOW_OPTIONS] },
    marginTopPx: { type: "number", label: "Marge externe haut (px)", min: 0, max: 120 },
    marginBottomPx: { type: "number", label: "Marge externe bas (px)", min: 0, max: 120 },
    overflow: {
      type: "radio",
      label: "Débordement",
      options: [
        { label: "Rogner", value: "clip" },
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
      <FieldTab label="Disposition">
        <FieldGroup label="Zone libre" defaultExpanded>
          <FieldGroup.Item>{fields.label}</FieldGroup.Item>
          <FieldGroup.Item>{fields.heightPx}</FieldGroup.Item>
          <FieldGroup.Item>{fields.backgroundImageUrl}</FieldGroup.Item>
          <FieldGroup.Item>{fields.overflow}</FieldGroup.Item>
        </FieldGroup>
      </FieldTab>
      <FieldTab label="Style">
        <FieldGroup label="Surface & Cadre" defaultExpanded>
          <FieldGroup.Item>{fields.backgroundColor}</FieldGroup.Item>
          <FieldGroup.Item>{fields.borderRadiusPx}</FieldGroup.Item>
          <FieldGroup.Item>{fields.borderWidthPx}</FieldGroup.Item>
          <FieldGroup.Item>{fields.borderColor}</FieldGroup.Item>
          <FieldGroup.Item>{fields.shadow}</FieldGroup.Item>
        </FieldGroup>
        <FieldGroup label="Marges externes" defaultExpanded={false}>
          <FieldGroup.Item>{fields.marginTopPx}</FieldGroup.Item>
          <FieldGroup.Item>{fields.marginBottomPx}</FieldGroup.Item>
        </FieldGroup>
        <FieldGroup label="Affichage par écran" defaultExpanded={false}>
          <FieldGroup.Item>{fields.visibility}</FieldGroup.Item>
        </FieldGroup>
      </FieldTab>
    </div>
  ),
  render: (props) => <ArtboardOverlayView {...props} />,
};
