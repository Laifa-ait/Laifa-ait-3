import React from "react";
import { Puck } from "@puckeditor/core";
import { Box, Columns2, Layers, LayoutGrid, Minus, Move, Sparkles, Type } from "lucide-react";
import { toast } from "react-hot-toast";
import { useIsInsidePuckEditor } from "./PuckEditorAdapter";
import { useOlmartPuck } from "./puck.config";
import { OLMART_PUCK_PRESETS_31, type OlmartMultiColumnPreset } from "./catalog/puckPresets31";
import { useStudioStore } from "../store/useStudioStore";
import type { OlmartPuckData, OlmartStructuralComponentType } from "./puck.types";

const QUICK_STRUCTURAL_BLOCKS: ReadonlyArray<{
  type: OlmartStructuralComponentType;
  label: string;
  Icon: React.FC<{ className?: string }>;
}> = [
  { type: "Frame", label: "Frame Flex", Icon: Box },
  { type: "Grid", label: "Grid CSS", Icon: LayoutGrid },
  { type: "ArtboardOverlay", label: "Calque Libre", Icon: Layers },
  { type: "OverlayItem", label: "Élément Libre", Icon: Move },
  { type: "SectionContainer", label: "Conteneur", Icon: LayoutGrid },
  { type: "ColumnsGrid", label: "Colonnes", Icon: Columns2 },
  { type: "RichEditorialText", label: "Éditorial", Icon: Type },
  { type: "SpacerBlock", label: "Séparateur", Icon: Minus },
];

const PuckBlocksDrawerInner: React.FC = () => {
  const currentData = useOlmartPuck((s) => s.appState.data);
  const contentLength = Array.isArray(currentData.content) ? currentData.content.length : 0;
  const dispatch = useOlmartPuck((s) => s.dispatch);

  const handleQuickInsert = (componentType: OlmartStructuralComponentType, label: string) => {
    dispatch({
      type: "insert",
      componentType,
      destinationZone: "root:default-zone",
      destinationIndex: contentLength,
    });
    dispatch({
      type: "setUi",
      ui: {
        itemSelector: {
          zone: "root:default-zone",
          index: contentLength,
        },
      },
    });
    useStudioStore.getState().requestOpenInspector({ navMode: "sections", tab: "content" });
    toast.success(`Bloc « ${label} » ajouté`);
  };

  const handleInsertPreset = (preset: OlmartMultiColumnPreset) => {
    const seed = `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`;
    const nextBlock = preset.buildBlock(seed);
    const nextContent = [...(currentData.content || []), nextBlock];
    const nextData: OlmartPuckData = {
      ...currentData,
      content: nextContent as OlmartPuckData["content"],
    };
    dispatch({ type: "setData", data: nextData });
    dispatch({
      type: "setUi",
      ui: {
        itemSelector: {
          zone: "root:default-zone",
          index: nextContent.length - 1,
        },
      },
    });
    useStudioStore.getState().requestOpenInspector({ navMode: "sections", tab: "content" });
    toast.success(`Preset « ${preset.label} » inséré`);
  };

  return (
    <div
      className="olmart-puck-blocks-drawer space-y-3"
      data-testid="studio-puck-blocks-drawer"
    >
      <div className="space-y-1.5">
        <span className="block text-[10.5px] font-medium text-slate-500 px-0.5">
          Insertion rapide de mise en page
        </span>
        <div className="grid grid-cols-2 gap-1.5">
          {QUICK_STRUCTURAL_BLOCKS.map(({ type, label, Icon }) => (
            <button
              key={type}
              type="button"
              data-testid={`puck-quick-insert-${type}`}
              onClick={() => handleQuickInsert(type, label)}
              className="flex items-center gap-1.5 px-2.5 py-2 rounded-md border border-slate-200 bg-white hover:border-slate-900 hover:bg-slate-50 text-[11.5px] font-medium text-slate-800 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Icon className="w-3.5 h-3.5 text-[#005BD3] shrink-0" />
              <span className="truncate">{label}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="pt-2 border-t border-slate-200 space-y-1.5" data-testid="puck-presets-31-section">
        <span className="flex items-center gap-1 text-[10.5px] font-semibold text-slate-700 px-0.5">
          <Sparkles className="w-3 h-3 text-[#005BD3]" />
          <span>Presets Multi-Colonnes 3.1</span>
        </span>
        <div className="space-y-1.5">
          {OLMART_PUCK_PRESETS_31.map((preset) => (
            <button
              key={preset.id}
              type="button"
              data-testid={`puck-preset-insert-${preset.id}`}
              onClick={() => handleInsertPreset(preset)}
              className="w-full text-start px-2.5 py-2 rounded-lg border border-slate-200 bg-white hover:border-[#005BD3] hover:bg-blue-50/40 transition-colors cursor-pointer"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11.5px] font-semibold text-slate-900 truncate">
                  {preset.label}
                </span>
                <span className="text-[10px] font-medium text-[#005BD3] shrink-0">
                  {preset.sector}
                </span>
              </div>
              <p className="text-[10.5px] text-slate-500 mt-0.5 line-clamp-1">
                {preset.description}
              </p>
            </button>
          ))}
        </div>
      </div>

      <div className="pt-2 border-t border-slate-200 space-y-1.5">
        <span className="block text-[10.5px] font-medium text-slate-500 px-0.5">
          Glisser-déposer sur le canvas
        </span>
        <Puck.Components />
      </div>
    </div>
  );
};

export const StudioPuckBlocksDrawer: React.FC = () => {
  const isInsidePuckEditor = useIsInsidePuckEditor();
  if (!isInsidePuckEditor) {
    return (
      <div className="p-3 rounded-lg border border-dashed border-slate-200 text-center text-[11.5px] text-slate-500">
        Ouvrez le Studio complet pour utiliser la bibliothèque visuelle Puck.
      </div>
    );
  }
  return <PuckBlocksDrawerInner />;
};
