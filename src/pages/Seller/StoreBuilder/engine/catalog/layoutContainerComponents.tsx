import React from "react";
import { FieldGroup, FieldTab, type ComponentConfig } from "@puckeditor/core";
import { usePuckStoreRuntime } from "../puck.runtimeContext";
import {
  resolveBorderRadiusClass,
  resolveColumnsGridClass,
  resolveContainerMaxWidthClass,
  resolvePaddingXClass,
  resolvePaddingYClass,
  resolveVisibilityClasses,
} from "../adapters/theme.adapter";
import { isSafeClientPuckUrl } from "../puck.data";
import { MediaPickerField } from "../fields/MediaPickerField";
import { ThemeColorField } from "../fields/ThemeColorField";
import { ResponsiveVisibilityField } from "../fields/ResponsiveVisibilityField";
import type { ColumnsGridProps, SectionContainerProps } from "../puck.types";

type SectionContainerRenderProps = Parameters<
  ComponentConfig<SectionContainerProps>["render"]
>[0];

type ColumnsGridRenderProps = Parameters<
  ComponentConfig<ColumnsGridProps>["render"]
>[0];

const CONTAINER_SLOT_DISALLOW = ["ContactFooterBlock"];
const COLUMN_SLOT_DISALLOW = ["ContactFooterBlock", "HeroBannerBlock", "ColumnsGrid"];

const SectionContainerView: React.FC<SectionContainerRenderProps> = ({
  id, label, maxWidth = "contained", paddingY = "md", paddingX = "md",
  backgroundColor, backgroundImageUrl, borderRadius = "none", visibility, children: ContentSlot, puck,
}) => {
  const { isEditable, previewViewport } = usePuckStoreRuntime();
  const vis = resolveVisibilityClasses(visibility, isEditable, previewViewport);
  if (vis.hiddenInPublic && !isEditable) return null;

  const safeBgImage =
    backgroundImageUrl && isSafeClientPuckUrl(backgroundImageUrl) ? backgroundImageUrl : undefined;

  return (
    <section
      ref={puck?.dragRef}
      id={`studio-section-${id}`}
      data-puck-structural="SectionContainer"
      aria-label={label || "Conteneur de section"}
      className={`relative ${resolvePaddingYClass(paddingY)} ${resolvePaddingXClass(paddingX)} ${resolveBorderRadiusClass(borderRadius)} ${vis.className}`.trim()}
      style={{
        backgroundColor: backgroundColor || undefined,
        backgroundImage: safeBgImage ? `url("${safeBgImage}")` : undefined,
        backgroundSize: safeBgImage ? "cover" : undefined,
        backgroundPosition: safeBgImage ? "center" : undefined,
      }}
    >
      {vis.hiddenLabel && isEditable && (
        <span className="absolute top-2 end-2 z-20 px-2 py-0.5 rounded bg-slate-900 text-white text-[10px] font-semibold">
          {vis.hiddenLabel}
        </span>
      )}
      <div className={resolveContainerMaxWidthClass(maxWidth)}>
        <ContentSlot className="flex flex-col gap-4 min-h-[56px]" />
      </div>
    </section>
  );
};

const ColumnsGridView: React.FC<ColumnsGridRenderProps> = ({
  id, columns = "2", gap = "md", verticalAlign = "stretch", stackOnMobile = true,
  visibility, columnOne: ColumnOneSlot, columnTwo: ColumnTwoSlot, columnThree: ColumnThreeSlot, puck,
}) => {
  const { isEditable, previewViewport } = usePuckStoreRuntime();
  const vis = resolveVisibilityClasses(visibility, isEditable, previewViewport);
  if (vis.hiddenInPublic && !isEditable) return null;

  const gapClass = gap === "sm" ? "gap-3" : gap === "lg" ? "gap-8" : "gap-5";
  const alignClass =
    verticalAlign === "center" ? "items-center" : verticalAlign === "start" ? "items-start" : "items-stretch";

  return (
    <div
      ref={puck?.dragRef}
      id={`studio-section-${id}`}
      data-puck-structural="ColumnsGrid"
      className={`relative w-full max-w-7xl mx-auto px-4 @md/store:px-6 ${vis.className}`.trim()}
    >
      {vis.hiddenLabel && isEditable && (
        <span className="absolute top-1 end-4 z-20 px-2 py-0.5 rounded bg-slate-900 text-white text-[10px] font-semibold">
          {vis.hiddenLabel}
        </span>
      )}
      <div className={`${resolveColumnsGridClass(columns, stackOnMobile)} ${gapClass} ${alignClass}`}>
        <div className="min-w-0">
          <ColumnOneSlot className="flex flex-col gap-3 min-h-[64px]" />
        </div>
        <div className="min-w-0">
          <ColumnTwoSlot className="flex flex-col gap-3 min-h-[64px]" />
        </div>
        {columns === "3" && ColumnThreeSlot && (
          <div className="min-w-0">
            <ColumnThreeSlot className="flex flex-col gap-3 min-h-[64px]" />
          </div>
        )}
      </div>
    </div>
  );
};

export const SectionContainerConfig: ComponentConfig<SectionContainerProps> = {
  label: "Conteneur & Cadre",
  inline: true,
  defaultProps: {
    label: "Conteneur", maxWidth: "contained", paddingY: "md", paddingX: "md",
    backgroundColor: "", backgroundImageUrl: "", borderRadius: "none", visibility: {}, children: [],
  },
  fields: {
    label: { type: "text", label: "Nom du bloc" },
    maxWidth: {
      type: "select", label: "Largeur maximale",
      options: [
        { label: "Standard (1280px)", value: "contained" },
        { label: "Large (1360px)", value: "wide" },
        { label: "Pleine largeur", value: "full" },
        { label: "Éditorial étroit", value: "narrow" },
      ],
    },
    paddingY: {
      type: "select", label: "Marge verticale",
      options: [
        { label: "Aucune", value: "none" }, { label: "Compacte", value: "sm" },
        { label: "Équilibrée", value: "md" }, { label: "Généreuse", value: "lg" }, { label: "Spacieuse", value: "xl" },
      ],
    },
    paddingX: {
      type: "select", label: "Marge horizontale",
      options: [
        { label: "Aucune", value: "none" }, { label: "Fine", value: "sm" },
        { label: "Standard", value: "md" }, { label: "Large", value: "lg" },
      ],
    },
    borderRadius: {
      type: "select", label: "Arrondi des coins",
      options: [
        { label: "Droit", value: "none" }, { label: "Léger", value: "sm" },
        { label: "Moderne", value: "md" }, { label: "Prononcé", value: "lg" }, { label: "Ample", value: "xl" },
      ],
    },
    backgroundColor: {
      type: "custom", label: "Couleur de fond",
      render: ({ value, onChange }) => <ThemeColorField label="Couleur de fond" value={value} onChange={onChange} />,
    },
    backgroundImageUrl: {
      type: "custom", label: "Image d'arrière-plan",
      render: ({ value, onChange }) => <MediaPickerField label="Image d'arrière-plan" value={value} onChange={onChange} />,
    },
    visibility: {
      type: "custom", label: "Visibilité",
      render: ({ value, onChange }) => <ResponsiveVisibilityField value={value} onChange={onChange} showAlignment={false} />,
    },
    children: { type: "slot", disallow: CONTAINER_SLOT_DISALLOW },
  },
  renderFields: ({ fields }) => (
    <div className="space-y-3">
      <FieldTab label="Contenu">
        <FieldGroup label="Identité & Arrière-plan" defaultExpanded>
          <FieldGroup.Item>{fields.label}</FieldGroup.Item>
          <FieldGroup.Item>{fields.backgroundImageUrl}</FieldGroup.Item>
        </FieldGroup>
      </FieldTab>
      <FieldTab label="Style">
        <FieldGroup label="Gabarit & Espacements" defaultExpanded>
          <FieldGroup.Item>{fields.maxWidth}</FieldGroup.Item>
          <FieldGroup.Item>{fields.paddingY}</FieldGroup.Item>
          <FieldGroup.Item>{fields.paddingX}</FieldGroup.Item>
          <FieldGroup.Item>{fields.borderRadius}</FieldGroup.Item>
        </FieldGroup>
        <FieldGroup label="Couleur de surface" defaultExpanded={false}>
          <FieldGroup.Item>{fields.backgroundColor}</FieldGroup.Item>
        </FieldGroup>
        <FieldGroup label="Affichage par écran" defaultExpanded={false}>
          <FieldGroup.Item>{fields.visibility}</FieldGroup.Item>
        </FieldGroup>
      </FieldTab>
    </div>
  ),
  render: (props) => <SectionContainerView {...props} />,
};

export const ColumnsGridConfig: ComponentConfig<ColumnsGridProps> = {
  label: "Grille Multi-Colonnes",
  inline: true,
  defaultProps: {
    columns: "2", gap: "md", verticalAlign: "stretch", stackOnMobile: true,
    visibility: {}, columnOne: [], columnTwo: [], columnThree: [],
  },
  fields: {
    columns: {
      type: "select", label: "Disposition des colonnes",
      options: [
        { label: "2 colonnes égales (50 / 50)", value: "2" },
        { label: "3 colonnes égales", value: "3" },
        { label: "Asymétrique large gauche (2 / 1)", value: "2-1" },
        { label: "Asymétrique large droite (1 / 2)", value: "1-2" },
      ],
    },
    gap: {
      type: "radio", label: "Espacement",
      options: [{ label: "Fin", value: "sm" }, { label: "Standard", value: "md" }, { label: "Large", value: "lg" }],
    },
    verticalAlign: {
      type: "radio", label: "Alignement vertical",
      options: [{ label: "Haut", value: "start" }, { label: "Centré", value: "center" }, { label: "Étiré", value: "stretch" }],
    },
    stackOnMobile: {
      type: "radio", label: "Comportement mobile",
      options: [{ label: "Empiler (1 col)", value: true }, { label: "Côte à côte (2 col)", value: false }],
    },
    visibility: {
      type: "custom", label: "Visibilité",
      render: ({ value, onChange }) => <ResponsiveVisibilityField value={value} onChange={onChange} showAlignment={false} />,
    },
    columnOne: { type: "slot", disallow: COLUMN_SLOT_DISALLOW },
    columnTwo: { type: "slot", disallow: COLUMN_SLOT_DISALLOW },
    columnThree: { type: "slot", disallow: COLUMN_SLOT_DISALLOW },
  },
  resolveFields: (data, { fields }) => {
    if (data.props.columns !== "3") {
      const { columnThree: _hiddenCol3, ...rest } = fields;
      return rest;
    }
    return fields;
  },
  renderFields: ({ fields }) => (
    <div className="space-y-3">
      <FieldTab label="Contenu">
        <FieldGroup label="Grille & Colonnes" defaultExpanded>
          <FieldGroup.Item>{fields.columns}</FieldGroup.Item>
        </FieldGroup>
      </FieldTab>
      <FieldTab label="Style">
        <FieldGroup label="Rythme & Alignement" defaultExpanded>
          <FieldGroup.Item>{fields.gap}</FieldGroup.Item>
          <FieldGroup.Item>{fields.verticalAlign}</FieldGroup.Item>
        </FieldGroup>
        <FieldGroup label="Affichage mobile" defaultExpanded={false}>
          <FieldGroup.Item>{fields.stackOnMobile}</FieldGroup.Item>
          <FieldGroup.Item>{fields.visibility}</FieldGroup.Item>
        </FieldGroup>
      </FieldTab>
    </div>
  ),
  render: (props) => <ColumnsGridView {...props} />,
};
