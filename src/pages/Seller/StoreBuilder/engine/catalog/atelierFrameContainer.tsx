import React from "react";
import { FieldGroup, FieldTab, type ComponentConfig } from "@puckeditor/core";
import { usePuckStoreRuntime } from "../puck.runtimeContext";
import { resolveContainerMaxWidthClass, resolveVisibilityClasses } from "../adapters/theme.adapter";
import { clampAtelierNumber, resolveAtelierStyleAstCss } from "../adapters/atelierStyleAstHelper";
import { ATELIER_SHADOW_OPTIONS, resolveAtelierBoxStyle } from "../adapters/atelierBoxStyleHelper";
import { ThemeColorField } from "../fields/ThemeColorField";
import { ResponsiveVisibilityField } from "../fields/ResponsiveVisibilityField";
import type { FrameProps } from "../puck.types";

type FrameRenderProps = Parameters<ComponentConfig<FrameProps>["render"]>[0];
const FRAME_SLOT_DISALLOW = ["ContactFooterBlock"];

const FrameView: React.FC<FrameRenderProps> = ({
  id, label, direction = "column", wrap = "wrap", gapPx = 16, justify = "flex-start", align = "stretch",
  paddingX = 16, paddingY = 16, minHeightPx = 0, maxWidth = "contained", overflow = "visible", sticky = false,
  backgroundColor, borderRadiusPx = 0, borderWidthPx = 0, borderColor, shadow = "none",
  marginTopPx = 0, marginBottomPx = 0, visibility, styleAst, children: ContentSlot, puck,
}) => {
  const { isEditable, previewViewport } = usePuckStoreRuntime();
  const vis = resolveVisibilityClasses(visibility, isEditable, previewViewport);
  if (vis.hiddenInPublic && !isEditable) return null;

  const safeGap = clampAtelierNumber(gapPx, 0, 96, 16);
  const safePadX = clampAtelierNumber(paddingX, 0, 120, 16);
  const safePadY = clampAtelierNumber(paddingY, 0, 120, 16);
  const safeMinH = clampAtelierNumber(minHeightPx, 0, 900, 0);
  const safeRadius = clampAtelierNumber(borderRadiusPx, 0, 64, 0);
  const boxStyle = resolveAtelierBoxStyle({ borderWidthPx, borderColor, shadow, marginTopPx, marginBottomPx });
  const astStyle = resolveAtelierStyleAstCss(styleAst, previewViewport);

  return (
    <div
      ref={puck?.dragRef}
      id={`studio-section-${id}`}
      data-puck-structural="Frame"
      data-atelier-container="frame"
      aria-label={label || "Bloc flexible"}
      className={`relative min-w-0 ${resolveContainerMaxWidthClass(maxWidth)} ${sticky ? "sticky top-4 z-20" : ""} ${vis.className}`.trim()}
      style={{
        display: "flex", flexDirection: direction, flexWrap: wrap, gap: `${safeGap}px`,
        justifyContent: justify, alignItems: align, paddingInline: `${safePadX}px`, paddingBlock: `${safePadY}px`,
        minHeight: safeMinH > 0 ? `${safeMinH}px` : undefined, overflow,
        backgroundColor: backgroundColor || undefined, borderRadius: safeRadius > 0 ? `${safeRadius}px` : undefined,
        ...boxStyle, ...astStyle,
      }}
    >
      {vis.hiddenLabel && isEditable && (
        <span className="absolute top-1.5 end-2 z-20 px-2 py-0.5 rounded bg-slate-900 text-white text-[10px] font-semibold">
          {vis.hiddenLabel}
        </span>
      )}
      <ContentSlot
        className={`flex flex-1 min-w-0 min-h-[48px] ${direction === "row" ? "flex-row flex-wrap" : "flex-col"}`}
        style={{ gap: `${safeGap}px`, justifyContent: justify, alignItems: align }}
      />
    </div>
  );
};

export const FrameConfig: ComponentConfig<FrameProps> = {
  label: "Bloc flexible",
  inline: true,
  defaultProps: {
    label: "Bloc flexible", direction: "column", wrap: "wrap", gapPx: 16, justify: "flex-start", align: "stretch",
    paddingX: 16, paddingY: 16, minHeightPx: 0, maxWidth: "contained", overflow: "visible", sticky: false,
    backgroundColor: "", borderRadiusPx: 0, borderWidthPx: 0, borderColor: "", shadow: "none",
    marginTopPx: 0, marginBottomPx: 0, visibility: {}, children: [],
  },
  fields: {
    label: { type: "text", label: "Nom du bloc" },
    direction: { type: "radio", label: "Direction", options: [{ label: "Colonne", value: "column" }, { label: "Ligne", value: "row" }] },
    wrap: { type: "radio", label: "Retour à la ligne", options: [{ label: "Auto", value: "wrap" }, { label: "Ligne unique", value: "nowrap" }] },
    gapPx: { type: "number", label: "Espacement interne (px)", min: 0, max: 96 },
    justify: {
      type: "select", label: "Répartition principale",
      options: [
        { label: "Début", value: "flex-start" }, { label: "Centré", value: "center" }, { label: "Fin", value: "flex-end" },
        { label: "Espace entre", value: "space-between" }, { label: "Aéré", value: "space-around" }, { label: "Égal", value: "space-evenly" },
      ],
    },
    align: {
      type: "select", label: "Alignement croisé",
      options: [
        { label: "Étirer", value: "stretch" }, { label: "Début", value: "flex-start" }, { label: "Centré", value: "center" },
        { label: "Fin", value: "flex-end" }, { label: "Ligne de base", value: "baseline" },
      ],
    },
    paddingX: { type: "number", label: "Marge interne horizontale (px)", min: 0, max: 120 },
    paddingY: { type: "number", label: "Marge interne verticale (px)", min: 0, max: 120 },
    marginTopPx: { type: "number", label: "Marge externe haut (px)", min: 0, max: 120 },
    marginBottomPx: { type: "number", label: "Marge externe bas (px)", min: 0, max: 120 },
    minHeightPx: { type: "number", label: "Hauteur min (px)", min: 0, max: 900 },
    maxWidth: {
      type: "select", label: "Largeur maximale",
      options: [
        { label: "Pleine largeur", value: "full" }, { label: "Large (1360px)", value: "wide" },
        { label: "Standard (1280px)", value: "contained" }, { label: "Étroit (768px)", value: "narrow" },
      ],
    },
    overflow: {
      type: "select", label: "Débordement",
      options: [{ label: "Visible", value: "visible" }, { label: "Rogner", value: "clip" }, { label: "Défilement", value: "auto" }],
    },
    sticky: { type: "radio", label: "Rester fixé au scroll", options: [{ label: "Non", value: false }, { label: "Oui", value: true }] },
    backgroundColor: { type: "custom", label: "Couleur de fond", render: ({ value, onChange }) => <ThemeColorField label="Couleur de fond" value={value} onChange={onChange} /> },
    borderRadiusPx: { type: "number", label: "Arrondi (px)", min: 0, max: 64 },
    borderWidthPx: { type: "number", label: "Épaisseur bordure (px)", min: 0, max: 12 },
    borderColor: { type: "custom", label: "Couleur de bordure", render: ({ value, onChange }) => <ThemeColorField label="Couleur de bordure" value={value} onChange={onChange} /> },
    shadow: { type: "select", label: "Ombre portée", options: [...ATELIER_SHADOW_OPTIONS] },
    visibility: { type: "custom", label: "Visibilité", render: ({ value, onChange }) => <ResponsiveVisibilityField value={value} onChange={onChange} showAlignment={false} /> },
    children: { type: "slot", disallow: FRAME_SLOT_DISALLOW },
  },
  renderFields: ({ fields }) => (
    <div className="space-y-3">
      <FieldTab label="Disposition">
        <FieldGroup label="Alignement" defaultExpanded>
          <FieldGroup.Item>{fields.label}</FieldGroup.Item>
          <FieldGroup.Item>{fields.direction}</FieldGroup.Item>
          <FieldGroup.Item>{fields.wrap}</FieldGroup.Item>
          <FieldGroup.Item>{fields.gapPx}</FieldGroup.Item>
          <FieldGroup.Item>{fields.justify}</FieldGroup.Item>
          <FieldGroup.Item>{fields.align}</FieldGroup.Item>
        </FieldGroup>
        <FieldGroup label="Dimensions & Comportement" defaultExpanded={false}>
          <FieldGroup.Item>{fields.maxWidth}</FieldGroup.Item>
          <FieldGroup.Item>{fields.minHeightPx}</FieldGroup.Item>
          <FieldGroup.Item>{fields.overflow}</FieldGroup.Item>
          <FieldGroup.Item>{fields.sticky}</FieldGroup.Item>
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
        <FieldGroup label="Marges" defaultExpanded={false}>
          <FieldGroup.Item>{fields.paddingX}</FieldGroup.Item>
          <FieldGroup.Item>{fields.paddingY}</FieldGroup.Item>
          <FieldGroup.Item>{fields.marginTopPx}</FieldGroup.Item>
          <FieldGroup.Item>{fields.marginBottomPx}</FieldGroup.Item>
        </FieldGroup>
        <FieldGroup label="Affichage par écran" defaultExpanded={false}>
          <FieldGroup.Item>{fields.visibility}</FieldGroup.Item>
        </FieldGroup>
      </FieldTab>
    </div>
  ),
  render: (props) => <FrameView {...props} />,
};
