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
import type { GridProps } from "../puck.types";

type GridRenderProps = Parameters<ComponentConfig<GridProps>["render"]>[0];

const GRID_SLOT_DISALLOW = ["ContactFooterBlock"];

const GridView: React.FC<GridRenderProps> = ({
  id,
  label,
  colsDesktop = 3,
  colsTablet = 2,
  colsMobile = 1,
  gapX = 20,
  gapY = 20,
  alignItems = "stretch",
  justifyItems = "stretch",
  subgrid = false,
  paddingX = 0,
  paddingY = 0,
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

  const safeDesktop = Math.round(clampAtelierNumber(colsDesktop, 1, 12, 3));
  const safeTablet = Math.round(clampAtelierNumber(colsTablet, 1, 12, 2));
  const safeMobile = Math.round(clampAtelierNumber(colsMobile, 1, 6, 1));
  const safeGapX = clampAtelierNumber(gapX, 0, 80, 20);
  const safeGapY = clampAtelierNumber(gapY, 0, 80, 20);
  const safePadX = clampAtelierNumber(paddingX, 0, 120, 0);
  const safePadY = clampAtelierNumber(paddingY, 0, 120, 0);
  const safeRadius = clampAtelierNumber(borderRadiusPx, 0, 64, 0);
  const astStyle = resolveAtelierStyleAstCss(styleAst, previewViewport);

  const gridVars = {
    "--ol-cols-desktop": String(safeDesktop),
    "--ol-cols-tablet": String(safeTablet),
    "--ol-cols-mobile": String(safeMobile),
    columnGap: `${safeGapX}px`,
    rowGap: `${safeGapY}px`,
    alignItems,
    justifyItems,
  } as React.CSSProperties;

  return (
    <div
      ref={puck?.dragRef}
      id={`studio-section-${id}`}
      data-puck-structural="Grid"
      data-atelier-container="grid"
      data-subgrid={subgrid ? "true" : "false"}
      data-cols-desktop={safeDesktop}
      data-cols-tablet={safeTablet}
      data-cols-mobile={safeMobile}
      aria-label={label || "Grille CSS responsive"}
      className={`relative w-full min-w-0 ${vis.className}`.trim()}
      style={{
        paddingInline: `${safePadX}px`,
        paddingBlock: `${safePadY}px`,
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
        className={`ol-atelier-grid min-h-[64px] w-full ${subgrid ? "ol-atelier-subgrid" : ""}`.trim()}
        style={gridVars}
      />
    </div>
  );
};

export const GridConfig: ComponentConfig<GridProps> = {
  label: "Grid (CSS / Subgrid)",
  inline: true,
  defaultProps: {
    label: "Grille responsive",
    colsDesktop: 3,
    colsTablet: 2,
    colsMobile: 1,
    gapX: 20,
    gapY: 20,
    alignItems: "stretch",
    justifyItems: "stretch",
    subgrid: false,
    paddingX: 0,
    paddingY: 0,
    backgroundColor: "",
    borderRadiusPx: 0,
    visibility: {},
    children: [],
  },
  fields: {
    label: { type: "text", label: "Nom de la grille" },
    colsDesktop: { type: "number", label: "Colonnes Desktop (1–12)", min: 1, max: 12 },
    colsTablet: { type: "number", label: "Colonnes Tablette (1–12)", min: 1, max: 12 },
    colsMobile: { type: "number", label: "Colonnes Mobile (1–6)", min: 1, max: 6 },
    gapX: { type: "number", label: "Gouttière horizontale (px)", min: 0, max: 80 },
    gapY: { type: "number", label: "Gouttière verticale (px)", min: 0, max: 80 },
    alignItems: {
      type: "select",
      label: "Alignement vertical",
      options: [
        { label: "Étirer", value: "stretch" },
        { label: "Haut", value: "start" },
        { label: "Centré", value: "center" },
        { label: "Bas", value: "end" },
      ],
    },
    justifyItems: {
      type: "select",
      label: "Alignement horizontal",
      options: [
        { label: "Étirer", value: "stretch" },
        { label: "Début", value: "start" },
        { label: "Centré", value: "center" },
        { label: "Fin", value: "end" },
      ],
    },
    subgrid: {
      type: "radio",
      label: "Mode Subgrid",
      options: [
        { label: "Standard", value: false },
        { label: "Subgrid", value: true },
      ],
    },
    paddingX: { type: "number", label: "Padding horizontal (px)", min: 0, max: 120 },
    paddingY: { type: "number", label: "Padding vertical (px)", min: 0, max: 120 },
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
    children: { type: "slot", disallow: GRID_SLOT_DISALLOW },
  },
  renderFields: ({ fields }) => (
    <div className="space-y-3">
      <FieldTab label="Layout">
        <FieldGroup label="Colonnes par écran" defaultExpanded>
          <FieldGroup.Item>{fields.label}</FieldGroup.Item>
          <FieldGroup.Item>{fields.colsDesktop}</FieldGroup.Item>
          <FieldGroup.Item>{fields.colsTablet}</FieldGroup.Item>
          <FieldGroup.Item>{fields.colsMobile}</FieldGroup.Item>
        </FieldGroup>
        <FieldGroup label="Gouttières & Alignement" defaultExpanded={false}>
          <FieldGroup.Item>{fields.gapX}</FieldGroup.Item>
          <FieldGroup.Item>{fields.gapY}</FieldGroup.Item>
          <FieldGroup.Item>{fields.alignItems}</FieldGroup.Item>
          <FieldGroup.Item>{fields.justifyItems}</FieldGroup.Item>
          <FieldGroup.Item>{fields.subgrid}</FieldGroup.Item>
        </FieldGroup>
      </FieldTab>
      <FieldTab label="Style">
        <FieldGroup label="Surface & Marges" defaultExpanded>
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
  render: (props) => <GridView {...props} />,
};
