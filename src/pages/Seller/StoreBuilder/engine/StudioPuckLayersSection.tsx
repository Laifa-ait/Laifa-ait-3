import React from "react";
import { Puck } from "@puckeditor/core";
import { LayoutGrid } from "lucide-react";
import { useIsInsidePuckEditor } from "./PuckEditorAdapter";
import { useOlmartPuck } from "./puck.config";
import { isStructuralPuckComponentType } from "./adapters/section.adapter";

const PuckLayersInner: React.FC = () => {
  const content = useOlmartPuck((s) => s.appState.data.content);
  const hasStructuralBlocks =
    Array.isArray(content) && content.some((item) => isStructuralPuckComponentType(item.type));

  if (!hasStructuralBlocks) return null;

  return (
    <div
      className="pt-2.5 border-t border-[#E3E5E8] space-y-1.5"
      data-testid="unified-puck-layers-section"
    >
      <span className="flex items-center gap-1.5 text-[10.5px] font-medium text-slate-500 px-1">
        <LayoutGrid className="w-3 h-3 text-[#005BD3] shrink-0" />
        <span>Blocs &amp; colonnes imbriqués (Puck)</span>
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
