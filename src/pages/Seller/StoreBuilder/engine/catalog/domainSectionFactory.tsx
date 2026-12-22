import React from "react";
import { FieldGroup, FieldTab, type ComponentConfig, type WithPuckProps } from "@puckeditor/core";
import { StoreSectionRenderer } from "../../../../../components/Store/sections/StoreSectionRenderer";
import type { CustomPageSection } from "../../../../../domains/seller/customPage.types";
import { usePuckStoreRuntime } from "../puck.runtimeContext";
import { useIsInsidePuckEditor } from "../PuckEditorAdapter";
import {
  DomainComponentMetadata,
  OLMART_DOMAIN_COMPONENT_REGISTRY,
} from "../adapters/section.adapter";
import {
  DomainSectionPuckProps,
  OLMART_PUCK_SCHEMA_VERSION,
  OlmartDomainComponentType,
} from "../puck.types";
import { ProductSelectorField } from "../fields/ProductSelectorField";
import { MediaPickerField } from "../fields/MediaPickerField";

const PRODUCT_FEED_TYPES = new Set([
  "featured_products",
  "new_arrivals",
  "best_sellers",
  "product_grid",
]);

const MEDIA_PRIMARY_TYPES = new Set(["hero_banner", "brand_story"]);

interface DomainSectionPuckViewProps extends WithPuckProps<DomainSectionPuckProps> {
  id?: string;
  meta: DomainComponentMetadata;
}

const DomainSectionPuckView: React.FC<DomainSectionPuckViewProps> = ({
  id,
  sectionType,
  title,
  subtitle,
  isVisible,
  isLocked,
  order,
  settings,
  styles,
  schemaVersion,
  meta,
  puck,
}) => {
  const isInsidePuck = useIsInsidePuckEditor();
  const {
    theme,
    products,
    isEditable,
    previewViewport,
    selectedSectionId,
    onSelectSection,
    totalTopLevelSections,
    sectionOrderIndexMap,
  } = usePuckStoreRuntime();

  const resolvedSettings: Record<string, unknown> = {
    ...meta.defaultSettings,
    ...(settings && typeof settings === "object" ? settings : {}),
    ...(typeof isLocked === "boolean" ? { isLocked } : {}),
  };

  const resolvedId = id || `${meta.sectionType}_block`;
  const sectionModel: CustomPageSection = {
    id: resolvedId,
    type: sectionType || meta.sectionType,
    title: title ?? meta.defaultTitle,
    subtitle,
    settings: resolvedSettings as unknown as CustomPageSection["settings"],
    styles,
    isVisible: isVisible !== false,
    order:
      sectionOrderIndexMap.get(resolvedId) ??
      (typeof order === "number" ? order : 0),
    schemaVersion: schemaVersion ?? OLMART_PUCK_SCHEMA_VERSION,
  };

  const sectionIndex = sectionOrderIndexMap.get(sectionModel.id) ?? sectionModel.order;

  return (
    <div ref={puck?.dragRef} data-puck-domain-component={meta.puckType} data-section-type={sectionModel.type}>
      <StoreSectionRenderer
        section={sectionModel}
        theme={theme}
        products={products}
        isEditable={isEditable}
        isSelected={isEditable && selectedSectionId === sectionModel.id}
        sectionIndex={sectionIndex}
        totalSections={Math.max(1, totalTopLevelSections)}
        previewViewport={previewViewport}
        onSelectSection={isEditable ? onSelectSection : undefined}
        suppressFloatingDock={isInsidePuck}
      />
    </div>
  );
};

function createDomainComponentConfig(
  meta: DomainComponentMetadata
): ComponentConfig<DomainSectionPuckProps> {
  const isProductFeed = PRODUCT_FEED_TYPES.has(meta.sectionType);
  const hasPrimaryMedia = MEDIA_PRIMARY_TYPES.has(meta.sectionType);

  return {
    label: meta.label,
    inline: true,
    defaultProps: {
      sectionType: meta.sectionType,
      title: meta.defaultTitle,
      subtitle: "",
      isVisible: true,
      isLocked: false,
      order: 0,
      settings: { ...meta.defaultSettings },
      schemaVersion: OLMART_PUCK_SCHEMA_VERSION,
    },
    resolveData: (data, { trigger }) => {
      if (trigger !== "insert") return data;
      const existingSettings = data.props.settings && typeof data.props.settings === "object" ? data.props.settings : {};
      const missingDefault = Object.keys(meta.defaultSettings).some((key) => !(key in existingSettings));
      if (data.props.sectionType === meta.sectionType && data.props.schemaVersion === OLMART_PUCK_SCHEMA_VERSION && !missingDefault) {
        return data;
      }
      return {
        props: {
          ...data.props,
          sectionType: data.props.sectionType || meta.sectionType,
          schemaVersion: OLMART_PUCK_SCHEMA_VERSION,
          settings: { ...meta.defaultSettings, ...existingSettings },
        },
      };
    },
    resolvePermissions: ({ props }) => ({
      delete: !props.isLocked,
      drag: !props.isLocked,
      duplicate: true,
      edit: true,
    }),
    resolveFields: (data, { fields }) => {
      if (data.props.isVisible === false) {
        const { settings: _hiddenSettings, ...rest } = fields;
        return rest;
      }
      return fields;
    },
    renderFields: ({ fields }) => (
      <div className="space-y-3">
        <FieldTab label="Contenu">
          <FieldGroup label="Textes" defaultExpanded>
            <FieldGroup.Item>{fields.title}</FieldGroup.Item>
            <FieldGroup.Item>{fields.subtitle}</FieldGroup.Item>
          </FieldGroup>
          {fields.settings && (
            <FieldGroup label={isProductFeed ? "Produits" : "Média principal"} defaultExpanded>
              <FieldGroup.Item>{fields.settings}</FieldGroup.Item>
            </FieldGroup>
          )}
        </FieldTab>
        <FieldTab label="Style">
          <FieldGroup label="Visibilité & Protection" defaultExpanded={false}>
            <FieldGroup.Item>{fields.isVisible}</FieldGroup.Item>
            <FieldGroup.Item>{fields.isLocked}</FieldGroup.Item>
          </FieldGroup>
        </FieldTab>
      </div>
    ),
    fields: {
      title: { type: "text", label: "Titre de la section" },
      subtitle: { type: "text", label: "Sous-titre" },
      isVisible: {
        type: "radio",
        label: "Visibilité vitrine",
        options: [
          { label: "Visible", value: true },
          { label: "Masquée", value: false },
        ],
      },
      isLocked: {
        type: "radio",
        label: "Verrouillage",
        options: [
          { label: "Libre", value: false },
          { label: "Verrouillée", value: true },
        ],
      },
      ...(isProductFeed
        ? {
            settings: {
              type: "custom" as const,
              label: "Produits liés (catalogue)",
              render: ({ value, onChange }) => {
                const currentSettings =
                  value && typeof value === "object" ? (value as Record<string, unknown>) : {};
                const productIds = Array.isArray(currentSettings.productIds)
                  ? (currentSettings.productIds as string[])
                  : [];
                return (
                  <ProductSelectorField
                    label="Sélection manuelle de produits"
                    value={productIds}
                    onChange={(nextIds) =>
                      onChange({
                        ...currentSettings,
                        selectionMode: nextIds.length > 0 ? "manual" : "auto",
                        productIds: nextIds,
                      })
                    }
                  />
                );
              },
            },
          }
        : {}),
      ...(hasPrimaryMedia
        ? {
            settings: {
              type: "custom" as const,
              label: "Visuel principal",
              render: ({ value, onChange }) => {
                const currentSettings =
                  value && typeof value === "object" ? (value as Record<string, unknown>) : {};
                const imageUrl =
                  typeof currentSettings.imageUrl === "string" ? currentSettings.imageUrl : "";
                return (
                  <MediaPickerField
                    label="Image principale"
                    value={imageUrl}
                    onChange={(nextUrl) => onChange({ ...currentSettings, imageUrl: nextUrl })}
                  />
                );
              },
            },
          }
        : {}),
    },
    render: (props) => <DomainSectionPuckView {...props} meta={meta} />,
  };
}

export function buildDomainSectionPuckComponents(): Record<
  OlmartDomainComponentType,
  ComponentConfig<DomainSectionPuckProps>
> {
  const map = {} as Record<OlmartDomainComponentType, ComponentConfig<DomainSectionPuckProps>>;
  for (const meta of OLMART_DOMAIN_COMPONENT_REGISTRY) {
    map[meta.puckType] = createDomainComponentConfig(meta);
  }
  return map;
}
