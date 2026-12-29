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
import { ThemeColorField } from "../fields/ThemeColorField";
import { ResponsiveVisibilityField } from "../fields/ResponsiveVisibilityField";
import type { OverlayItemProps } from "../puck.types";

type OverlayItemRenderProps = Parameters<
  ComponentConfig<OverlayItemProps>["render"]
>[0];

const OVERLAY_SLOT_DISALLOW = ["ContactFooterBlock"];

const OverlayItemView: React.FC<OverlayItemRenderProps> = ({
  id,
  label,
  insetInlineStartPct = 8,
  topPct = 10,
  widthPct = 40,
  zIndex = 2,
  rotateDeg = 0,
  opacity = 1,
  backgroundColor,
  paddingPx = 0,
  borderRadiusPx = 0,
  borderWidthPx = 0,
  borderColor,
  shadow = "none",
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
  const boxStyle = resolveAtelierBoxStyle({
    backgroundColor,
    paddingPx,
    borderRadiusPx,
    borderWidthPx,
    borderColor,
    shadow,
  });
  const astStyle = resolveAtelierStyleAstCss(styleAst, previewViewport);

  return (
    <div
      ref={puck?.dragRef}
      id={`studio-section-${id}`}
      data-puck-structural="OverlayItem"
      data-atelier-container="overlay-item"
      aria-label={label || "Élément flottant"}
      className={`absolute min-w-0 ${vis.className}`.trim()}
      style={{
        insetInlineStart: `${safeStart}%`,
        top: `${safeTop}%`,
        width: `${safeWidth}%`,
        zIndex: safeZ,
        transform: safeRotate !== 0 ? `rotate(${safeRotate}deg)` : undefined,
        opacity: safeOpacity,
        ...boxStyle,
        ...astStyle,
      }}
    >
      <ContentSlot className="flex flex-col gap-2 min-h-[32px] w-full" />
    </div>
  );
};

export const OverlayItemConfig: ComponentConfig<OverlayItemProps> = {
  label: "Élément flottant",
  inline: true,
  defaultProps: {
    label: "Calque flottant",
    insetInlineStartPct: 8,
    topPct: 10,
    widthPct: 40,
    zIndex: 2,
    rotateDeg: 0,
    opacity: 1,
    backgroundColor: "",
    paddingPx: 0,
    borderRadiusPx: 0,
    borderWidthPx: 0,
    borderColor: "",
    shadow: "none",
    visibility: {},
    children: [],
  },
  fields: {
    label: { type: "text", label: "Nom de l'élément" },
    insetInlineStartPct: { type: "number", label: "Position horizontale (%)", min: 0, max: 100 },
    topPct: { type: "number", label: "Position verticale (%)", min: 0, max: 100 },
    widthPct: { type: "number", label: "Largeur (%)", min: 5, max: 100 },
    zIndex: { type: "number", label: "Superposition (ordre)", min: 0, max: 50 },
    rotateDeg: { type: "number", label: "Rotation (deg)", min: -180, max: 180 },
    opacity: { type: "number", label: "Opacité (0–1)", min: 0, max: 1 },
    backgroundColor: {
      type: "custom",
      label: "Couleur de fond",
      render: ({ value, onChange }) => (
        <ThemeColorField label="Couleur de fond" value={value} onChange={onChange} />
      ),
    },
    paddingPx: { type: "number", label: "Marge interne (px)", min: 0, max: 96 },
    borderRadiusPx: { type: "number", label: "Arrondi (px)", min: 0, max: 64 },
    borderWidthPx: { type: "number", label: "Épaisseur bordure (px)", min: 0, max: 12 },
    borderColor: {
      type: "custom",
      label: "Couleur de bordure",
      render: ({ value, onChange }) => (
        <ThemeColorField label="Couleur de bordure" value={value} onChange={onChange} />
      ),
    },
    shadow: {
      type: "select",
      label: "Ombre portée",
      options: [...ATELIER_SHADOW_OPTIONS],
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
      <FieldTab label="Position">
        <FieldGroup label="Placement libre" defaultExpanded>
          <FieldGroup.Item>{fields.label}</FieldGroup.Item>
          <FieldGroup.Item>{fields.insetInlineStartPct}</FieldGroup.Item>
          <FieldGroup.Item>{fields.topPct}</FieldGroup.Item>
          <FieldGroup.Item>{fields.widthPct}</FieldGroup.Item>
          <FieldGroup.Item>{fields.zIndex}</FieldGroup.Item>
        </FieldGroup>
      </FieldTab>
      <FieldTab label="Style">
        <FieldGroup label="Surface & Cadre" defaultExpanded>
          <FieldGroup.Item>{fields.backgroundColor}</FieldGroup.Item>
          <FieldGroup.Item>{fields.paddingPx}</FieldGroup.Item>
          <FieldGroup.Item>{fields.borderRadiusPx}</FieldGroup.Item>
          <FieldGroup.Item>{fields.borderWidthPx}</FieldGroup.Item>
          <FieldGroup.Item>{fields.borderColor}</FieldGroup.Item>
          <FieldGroup.Item>{fields.shadow}</FieldGroup.Item>
        </FieldGroup>
        <FieldGroup label="Transformation & Opacité" defaultExpanded={false}>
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
