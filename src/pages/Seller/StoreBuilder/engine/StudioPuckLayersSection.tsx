import React from "react";
import { Puck } from "@puckeditor/core";
import { LayoutGrid } from "lucide-react";
import { useIsInsidePuckEditor } from "./PuckEditorAdapter";
import { useOlmartPuck } from "./puck.config";
import { isStructuralPuckComponentType } from "./adapters/section.adapter";

const PuckStructuralProbe: React.FC<{ onChange: (hasStructural: boolean) => void }> = ({ onChange }) => {
  const content = useOlmartPuck((s) => s.appState.data.content);
  const hasStructural =
    Array.isArray(content) && content.some((item) => isStructuralPuckComponentType(item.type));

  React.useEffect(() => {
    onChange(hasStructural);
  }, [hasStructural, onChange]);

  return null;
};

/**
 * Safely detects whether the active Puck document contains structural blocks
 * (SectionContainer, ColumnsGrid, RichEditorialText, SpacerBlock) without calling
 * Puck hooks outside a <Puck> provider.
 */
export const PuckStructuralStateBridge: React.FC<{ onChange: (hasStructural: boolean) => void }> = ({
  onChange,
}) => {
  const isInsidePuck = useIsInsidePuckEditor();
  React.useEffect(() => {
    if (!isInsidePuck) onChange(false);
  }, [isInsidePuck, onChange]);
  if (!isInsidePuck) return null;
  return <PuckStructuralProbe onChange={onChange} />;
};

const PuckLayersInner: React.FC = () => {
  const content = useOlmartPuck((s) => s.appState.data.content);
  const hasStructuralBlocks =
    Array.isArray(content) && content.some((item) => isStructuralPuckComponentType(item.type));

  if (!hasStructuralBlocks) return null;

  return (
    <div
      className="pt-2 border-t border-[var(--studio-border)] space-y-1.5"
      data-testid="unified-puck-layers-section"
    >
      <span className="flex items-center gap-1.5 text-[10.5px] font-medium text-[var(--studio-muted)] px-1">
        <LayoutGrid className="w-3 h-3 text-[var(--studio-focus)] shrink-0" />
        <span>Arborescence de la page</span>
      </span>
      <Puck.Outline />
    </div>
  );
};

export const StudioPuckLayersSection: React.FC = () => {
  const isInsidePuck = useIsInsidePuckEditor();
  if (!isInsidePuck) return null;
  return <PuckLayersInner />;
};
