import React from "react";
import { FieldGroup, FieldTab, type ComponentConfig } from "@puckeditor/core";
import { usePuckStoreRuntime } from "../puck.runtimeContext";
import {
  resolveContainerMaxWidthClass,
  resolveVisibilityClasses,
} from "../adapters/theme.adapter";
import {
  clampAtelierNumber,
  resolveAtelierStyleAstCss,
} from "../adapters/atelierStyleAstHelper";
import { ThemeColorField } from "../fields/ThemeColorField";
import { ResponsiveVisibilityField } from "../fields/ResponsiveVisibilityField";
import type { FrameProps } from "../puck.types";

type FrameRenderProps = Parameters<ComponentConfig<FrameProps>["render"]>[0];

const FRAME_SLOT_DISALLOW = ["ContactFooterBlock"];

const FrameView: React.FC<FrameRenderProps> = ({
  id,
  label,
  direction = "column",
  wrap = "wrap",
  gapPx = 16,
  justify = "flex-start",
  align = "stretch",
  paddingX = 16,
  paddingY = 16,
  minHeightPx = 0,
  maxWidth = "contained",
  overflow = "visible",
  sticky = false,
  backgroundColor,
  borderRadiusPx = 0,
  visibility,
  styleAst,
  children: ContentSlot,
  puck,
}) => {
  const { isEditable, previewViewport } = usePuckStoreRuntime();
  const vis = resolveVisibilityClasses(visibility, isEditable, previewViewport);
  if (vis.hiddenInPublic && !isEditable) return null;

  const safeGap = clampAtelierNumber(gapPx, 0, 96, 16);
  const safePadX = clampAtelierNumber(paddingX, 0, 120, 16);
  const safePadY = clampAtelierNumber(paddingY, 0, 120, 16);
  const safeMinH = clampAtelierNumber(minHeightPx, 0, 900, 0);
  const safeRadius = clampAtelierNumber(borderRadiusPx, 0, 64, 0);
  const astStyle = resolveAtelierStyleAstCss(styleAst, previewViewport);

  return (
    <div
      ref={puck?.dragRef}
      id={`studio-section-${id}`}
      data-puck-structural="Frame"
      data-atelier-container="frame"
      aria-label={label || "Frame Auto-Layout"}
      className={`relative min-w-0 ${resolveContainerMaxWidthClass(maxWidth)} ${sticky ? "sticky top-4 z-20" : ""} ${vis.className}`.trim()}
      style={{
        display: "flex",
        flexDirection: direction,
        flexWrap: wrap,
        gap: `${safeGap}px`,
        justifyContent: justify,
        alignItems: align,
        paddingInline: `${safePadX}px`,
        paddingBlock: `${safePadY}px`,
        minHeight: safeMinH > 0 ? `${safeMinH}px` : undefined,
        overflow,
        backgroundColor: backgroundColor || undefined,
        borderRadius: safeRadius > 0 ? `${safeRadius}px` : undefined,
        ...astStyle,
      }}
    >
      {vis.hiddenLabel && isEditable && (
        <span className="absolute top-1.5 end-2 z-20 px-2 py-0.5 rounded bg-slate-900 text-white text-[10px] font-semibold">
          {vis.hiddenLabel}
        </span>
      )}
      <ContentSlot
        className={`flex flex-1 min-w-0 min-h-[48px] ${
          direction === "row" ? "flex-row flex-wrap" : "flex-col"
        }`}
        style={{
          gap: `${safeGap}px`,
          justifyContent: justify,
          alignItems: align,
        }}
      />
    </div>
  );
};

export const FrameConfig: ComponentConfig<FrameProps> = {
  label: "Frame (Auto-Layout)",
  inline: true,
  defaultProps: {
    label: "Frame",
    direction: "column",
    wrap: "wrap",
    gapPx: 16,
    justify: "flex-start",
    align: "stretch",
    paddingX: 16,
    paddingY: 16,
    minHeightPx: 0,
    maxWidth: "contained",
    overflow: "visible",
    sticky: false,
    backgroundColor: "",
    borderRadiusPx: 0,
    visibility: {},
    children: [],
  },
  fields: {
    label: { type: "text", label: "Nom du calque" },
    direction: {
      type: "radio",
      label: "Direction Flex",
      options: [
        { label: "Colonne", value: "column" },
        { label: "Ligne", value: "row" },
      ],
    },
    wrap: {
      type: "radio",
      label: "Retour à la ligne",
      options: [
        { label: "Auto (wrap)", value: "wrap" },
        { label: "Ligne unique", value: "nowrap" },
      ],
    },
    gapPx: { type: "number", label: "Espacement (px)", min: 0, max: 96 },
    justify: {
      type: "select",
      label: "Axe principal (justify)",
      options: [
        { label: "Début", value: "flex-start" },
        { label: "Centré", value: "center" },
        { label: "Fin", value: "flex-end" },
        { label: "Réparti (between)", value: "space-between" },
        { label: "Aéré (around)", value: "space-around" },
        { label: "Égal (evenly)", value: "space-evenly" },
      ],
    },
    align: {
      type: "select",
      label: "Axe secondaire (align)",
      options: [
        { label: "Étirer", value: "stretch" },
        { label: "Début", value: "flex-start" },
        { label: "Centré", value: "center" },
        { label: "Fin", value: "flex-end" },
        { label: "Ligne de base", value: "baseline" },
      ],
    },
    paddingX: { type: "number", label: "Padding horizontal (px)", min: 0, max: 120 },
    paddingY: { type: "number", label: "Padding vertical (px)", min: 0, max: 120 },
    minHeightPx: { type: "number", label: "Hauteur min (px)", min: 0, max: 900 },
    maxWidth: {
      type: "select",
      label: "Largeur maximale",
      options: [
        { label: "Pleine largeur", value: "full" },
        { label: "Large (1360px)", value: "wide" },
        { label: "Standard (1280px)", value: "contained" },
        { label: "Étroit (768px)", value: "narrow" },
      ],
    },
    overflow: {
      type: "select",
      label: "Débordement",
      options: [
        { label: "Visible", value: "visible" },
        { label: "Rogner (clip)", value: "clip" },
        { label: "Défilement (auto)", value: "auto" },
      ],
    },
    sticky: {
      type: "radio",
      label: "Position Sticky",
      options: [
        { label: "Non", value: false },
        { label: "Sticky", value: true },
      ],
    },
    backgroundColor: {
      type: "custom",
      label: "Couleur de fond",
      render: ({ value, onChange }) => (
        <ThemeColorField label="Couleur de fond" value={value} onChange={onChange} />
      ),
    },
    borderRadiusPx: { type: "number", label: "Arrondi (px)", min: 0, max: 64 },
    visibility: {
      type: "custom",
      label: "Visibilité",
      render: ({ value, onChange }) => (
        <ResponsiveVisibilityField value={value} onChange={onChange} showAlignment={false} />
      ),
    },
    children: { type: "slot", disallow: FRAME_SLOT_DISALLOW },
  },
  renderFields: ({ fields }) => (
    <div className="space-y-3">
      <FieldTab label="Layout">
        <FieldGroup label="Flux Flexbox" defaultExpanded>
          <FieldGroup.Item>{fields.label}</FieldGroup.Item>
          <FieldGroup.Item>{fields.direction}</FieldGroup.Item>
          <FieldGroup.Item>{fields.wrap}</FieldGroup.Item>
          <FieldGroup.Item>{fields.gapPx}</FieldGroup.Item>
          <FieldGroup.Item>{fields.justify}</FieldGroup.Item>
          <FieldGroup.Item>{fields.align}</FieldGroup.Item>
        </FieldGroup>
        <FieldGroup label="Gabarit & Comportement" defaultExpanded={false}>
          <FieldGroup.Item>{fields.maxWidth}</FieldGroup.Item>
          <FieldGroup.Item>{fields.minHeightPx}</FieldGroup.Item>
          <FieldGroup.Item>{fields.overflow}</FieldGroup.Item>
          <FieldGroup.Item>{fields.sticky}</FieldGroup.Item>
        </FieldGroup>
      </FieldTab>
      <FieldTab label="Style">
        <FieldGroup label="Surface & Marges logiques" defaultExpanded>
          <FieldGroup.Item>{fields.paddingX}</FieldGroup.Item>
          <FieldGroup.Item>{fields.paddingY}</FieldGroup.Item>
          <FieldGroup.Item>{fields.borderRadiusPx}</FieldGroup.Item>
          <FieldGroup.Item>{fields.backgroundColor}</FieldGroup.Item>
        </FieldGroup>
        <FieldGroup label="Affichage par écran" defaultExpanded={false}>
          <FieldGroup.Item>{fields.visibility}</FieldGroup.Item>
        </FieldGroup>
      </FieldTab>
    </div>
  ),
  render: (props) => <FrameView {...props} />,
};
