import React from "react";
import type { ComponentConfig, WithPuckProps } from "@puckeditor/core";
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
    // Domain sections are edited exclusively via Olmart's unified SectionInspectorPanel (StudioPuckInspectorBridge).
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
