import React from "react";
import { FieldGroup, FieldTab, type ComponentConfig, type WithPuckProps } from "@puckeditor/core";
import { usePuckStoreRuntime } from "../puck.runtimeContext";
import { resolveVisibilityClasses } from "../adapters/theme.adapter";
import { ThemeColorField } from "../fields/ThemeColorField";
import { ResponsiveVisibilityField } from "../fields/ResponsiveVisibilityField";
import type { SpacerBlockProps } from "../puck.types";

const SpacerBlockView: React.FC<WithPuckProps<SpacerBlockProps> & { id?: string }> = ({
  id, heightPx = 32, showDivider = false, dividerColor, visibility, puck,
}) => {
  const { isEditable, previewViewport, theme } = usePuckStoreRuntime();
  const vis = resolveVisibilityClasses(visibility, isEditable, previewViewport);
  if (vis.hiddenInPublic && !isEditable) return null;
  const clampedHeight = Math.max(8, Math.min(200, Number(heightPx) || 32));

  return (
    <div
      ref={puck?.dragRef}
      id={`studio-section-${id || "spacer"}`}
      data-puck-structural="SpacerBlock"
      className={`w-full max-w-7xl mx-auto px-4 @3xl/store:px-6 flex items-center ${vis.className}`.trim()}
      style={{ height: `${clampedHeight}px` }}
    >
      {showDivider && (
        <hr
          className="w-full border-0 h-px"
          style={{ backgroundColor: dividerColor || theme.borderColor || "var(--store-border, #E2E8F0)" }}
        />
      )}
    </div>
  );
};

export const SpacerBlockConfig: ComponentConfig<SpacerBlockProps> = {
  label: "Espacement & Séparateur",
  inline: true,
  defaultProps: { heightPx: 36, showDivider: true, dividerColor: "", visibility: {} },
  fields: {
    heightPx: { type: "number", label: "Hauteur (px)", min: 8, max: 200 },
    showDivider: {
      type: "radio", label: "Ligne de séparation",
      options: [{ label: "Afficher", value: true }, { label: "Espace vide", value: false }],
    },
    dividerColor: {
      type: "custom", label: "Couleur de ligne",
      render: ({ value, onChange }) => <ThemeColorField label="Couleur du filet" value={value} onChange={onChange} />,
    },
    visibility: {
      type: "custom", label: "Visibilité",
      render: ({ value, onChange }) => <ResponsiveVisibilityField value={value} onChange={onChange} showAlignment={false} />,
    },
  },
  resolveFields: (data, { fields }) => {
    if (!data.props.showDivider) {
      const { dividerColor: _hidden, ...rest } = fields;
      return rest;
    }
    return fields;
  },
  renderFields: ({ fields }) => (
    <div className="space-y-3">
      <FieldTab label="Contenu">
        <FieldGroup label="Ligne de séparation" defaultExpanded>
          <FieldGroup.Item>{fields.showDivider}</FieldGroup.Item>
        </FieldGroup>
      </FieldTab>
      <FieldTab label="Style">
        <FieldGroup label="Hauteur & Couleur" defaultExpanded>
          <FieldGroup.Item>{fields.heightPx}</FieldGroup.Item>
          {fields.dividerColor && <FieldGroup.Item>{fields.dividerColor}</FieldGroup.Item>}
        </FieldGroup>
        <FieldGroup label="Affichage par écran" defaultExpanded={false}>
          <FieldGroup.Item>{fields.visibility}</FieldGroup.Item>
        </FieldGroup>
      </FieldTab>
    </div>
  ),
  render: (props) => <SpacerBlockView {...props} />,
};
