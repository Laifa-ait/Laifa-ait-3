import React, { useEffect, useState } from "react";
import { Puck } from "@puckeditor/core";
import { Sliders, Layers, X } from "lucide-react";
import type {
  CustomPageSection,
  CustomPageTheme,
  SellerStoreConfig,
} from "../../../../domains/seller/customPage.types";
import type { Product } from "../../../../domains/product/product.types";
import { SectionInspectorPanel } from "../components/inspector/SectionInspectorPanel";
import { useStudioStore } from "../store/useStudioStore";
import { useIsInsidePuckEditor } from "./PuckEditorAdapter";
import { useOlmartPuck } from "./puck.config";
import { isStructuralPuckComponentType } from "./adapters/section.adapter";

const STRUCTURAL_BLOCK_LABELS: Record<string, string> = {
  SectionContainer: "Conteneur de section",
  ColumnsGrid: "Grille multi-colonnes",
  SpacerBlock: "Séparateur & Espaceur",
  RichEditorialText: "Texte éditorial riche",
};

export interface StudioPuckInspectorBridgeProps {
  selectedSection: CustomPageSection | null;
  sections: CustomPageSection[];
  products: Product[];
  storeConfig?: SellerStoreConfig | null;
  currentTheme?: CustomPageTheme;
  onUpdateSection: (id: string, updatedData: Partial<CustomPageSection>) => void;
  onSelectSection?: (id: string) => void;
  onSaveStep?: () => unknown | Promise<unknown>;
}

const PuckInspectorModeHost: React.FC<StudioPuckInspectorBridgeProps> = ({
  selectedSection,
  sections,
  products,
  storeConfig,
  currentTheme,
  onUpdateSection,
  onSelectSection,
  onSaveStep,
}) => {
  const selectedItem = useOlmartPuck((s) => s.selectedItem);
  const dispatch = useOlmartPuck((s) => s.dispatch);
  const getSelectorForId = useOlmartPuck((s) => s.getSelectorForId);
  const selectedSubElement = useStudioStore((s) => s.selectedSubElement);
  const [inspectorView, setInspectorView] = useState<"olmart" | "puck">("olmart");

  useEffect(() => {
    if (selectedSubElement) setInspectorView("olmart");
  }, [selectedSubElement]);

  useEffect(() => {
    const handleOpenTab = (event: Event) => {
      const detail = (event as CustomEvent<{ tab?: string }>).detail;
      if (detail?.tab) setInspectorView("olmart");
    };
    window.addEventListener("studio:open-inspector-tab", handleOpenTab);
    return () => window.removeEventListener("studio:open-inspector-tab", handleOpenTab);
  }, []);

  useEffect(() => {
    if (inspectorView !== "puck" || !selectedSection) return;
    const currentPuckId =
      typeof selectedItem?.props?.id === "string" ? selectedItem.props.id : null;
    if (currentPuckId === selectedSection.id) return;
    const selector = getSelectorForId(selectedSection.id);
    if (selector) dispatch({ type: "setUi", ui: { itemSelector: selector } });
  }, [dispatch, getSelectorForId, inspectorView, selectedItem?.props?.id, selectedSection]);

  const handleActivatePuckView = () => {
    if (selectedSection) {
      const currentPuckId =
        typeof selectedItem?.props?.id === "string" ? selectedItem.props.id : null;
      if (currentPuckId !== selectedSection.id) {
        const selector = getSelectorForId(selectedSection.id);
        if (selector) dispatch({ type: "setUi", ui: { itemSelector: selector } });
      }
    }
    setInspectorView("puck");
  };

  const isStructuralSelected = Boolean(
    selectedItem && isStructuralPuckComponentType(selectedItem.type)
  );

  // Structural blocks (SectionContainer, ColumnsGrid, SpacerBlock, RichEditorialText) edit natively via Puck.Fields
  if (isStructuralSelected && selectedItem) {
    const structuralLabel = STRUCTURAL_BLOCK_LABELS[selectedItem.type] || selectedItem.type;
    return (
      <div
        className="olmart-puck-inspector-host flex flex-col flex-1 min-h-0 overflow-y-auto"
        data-testid="puck-structural-inspector"
      >
        <div className="px-3.5 py-2.5 border-b border-slate-200 bg-slate-50 flex items-center justify-between gap-2 shrink-0">
          <div className="min-w-0">
            <span className="block text-[10.5px] font-medium text-slate-500">
              Bloc de structure Puck
            </span>
            <h3 className="text-[13px] font-semibold text-slate-900 truncate">
              {structuralLabel}
            </h3>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <Layers className="w-4 h-4 text-[#005BD3]" />
            <button
              type="button"
              data-testid="puck-structural-deselect-btn"
              onClick={() => dispatch({ type: "setUi", ui: { itemSelector: null } })}
              title="Fermer le bloc"
              aria-label="Fermer le bloc"
              className="p-1 rounded-md text-slate-400 hover:text-slate-900 hover:bg-slate-200/70 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto">
          <Puck.Fields />
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col flex-1 min-h-0 overflow-hidden">
      {selectedSection && (
        <div className="px-3 py-2 border-b border-slate-200 bg-slate-50 shrink-0">
          <div className="grid grid-cols-2 gap-1 p-0.5 rounded-md bg-slate-200/80">
            <button
              type="button"
              data-testid="inspector-mode-olmart-btn"
              onClick={() => setInspectorView("olmart")}
              className={`inline-flex items-center justify-center gap-1.5 py-1.5 rounded text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                inspectorView === "olmart"
                  ? "bg-white text-slate-900 shadow-2xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Sliders className="w-3 h-3" />
              <span>Studio Olmart</span>
            </button>
            <button
              type="button"
              data-testid="inspector-mode-puck-btn"
              onClick={handleActivatePuckView}
              className={`inline-flex items-center justify-center gap-1.5 py-1.5 rounded text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                inspectorView === "puck"
                  ? "bg-white text-slate-900 shadow-2xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Layers className="w-3 h-3" />
              <span>Champs Puck</span>
            </button>
          </div>
        </div>
      )}

      {inspectorView === "puck" && selectedItem ? (
        <div
          className="olmart-puck-inspector-host flex-1 min-h-0 overflow-y-auto"
          data-testid="puck-fields-inspector"
        >
          <Puck.Fields />
        </div>
      ) : (
        <div className="flex-1 min-h-0 overflow-y-auto flex flex-col">
          <SectionInspectorPanel
            section={selectedSection}
            sections={sections}
            products={products}
            storeConfig={storeConfig}
            currentTheme={currentTheme}
            onUpdateSection={onUpdateSection}
            onSelectSection={onSelectSection}
            onSaveStep={onSaveStep}
          />
        </div>
      )}
    </div>
  );
};

export const StudioPuckInspectorBridge: React.FC<StudioPuckInspectorBridgeProps> = (
  props
) => {
  const isInsidePuckEditor = useIsInsidePuckEditor();

  if (!isInsidePuckEditor) {
    return (
      <SectionInspectorPanel
        section={props.selectedSection}
        sections={props.sections}
        products={props.products}
        storeConfig={props.storeConfig}
        currentTheme={props.currentTheme}
        onUpdateSection={props.onUpdateSection}
        onSelectSection={props.onSelectSection}
        onSaveStep={props.onSaveStep}
      />
    );
  }

  return <PuckInspectorModeHost {...props} />;
};
