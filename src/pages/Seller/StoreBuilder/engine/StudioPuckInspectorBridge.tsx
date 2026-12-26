import React from "react";
import { Puck } from "@puckeditor/core";
import { Layers, X } from "lucide-react";
import type {
  CustomPageSection,
  CustomPageTheme,
  SellerStoreConfig,
} from "../../../../domains/seller/customPage.types";
import type { Product } from "../../../../domains/product/product.types";
import { SectionInspectorPanel } from "../components/inspector/SectionInspectorPanel";
import { useIsInsidePuckEditor } from "./PuckEditorAdapter";
import { useOlmartPuck } from "./puck.config";
import { isStructuralPuckComponentType } from "./adapters/section.adapter";
import { OLMART_ATOMIC_LABELS } from "./catalog/atomicCatalogRegistry";

const STRUCTURAL_BLOCK_LABELS: Record<string, string> = {
  Frame: "Frame (Auto-Layout Flexbox)",
  Grid: "Grid (CSS / Subgrid)",
  ArtboardOverlay: "Calque Libre (Overlay)",
  OverlayItem: "Élément Libre (Overlay)",
  SectionContainer: "Conteneur de section",
  ColumnsGrid: "Grille multi-colonnes",
  SpacerBlock: "Séparateur & Espaceur",
  RichEditorialText: "Texte éditorial",
  ...OLMART_ATOMIC_LABELS,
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

  const isStructuralSelected = Boolean(
    selectedItem && isStructuralPuckComponentType(selectedItem.type)
  );

  // Structural blocks edit seamlessly in the single unified inspector via Puck.Fields (2 FieldTabs: Contenu / Style)
  if (isStructuralSelected && selectedItem) {
    const structuralLabel = STRUCTURAL_BLOCK_LABELS[selectedItem.type] || selectedItem.type;
    return (
      <div
        className="olmart-puck-inspector-host flex flex-col flex-1 min-h-0 overflow-y-auto"
        data-testid="puck-structural-inspector"
      >
        <div className="px-3.5 py-2.5 border-b border-[#E3E5E8] bg-white flex items-center justify-between gap-2 shrink-0">
          <div className="min-w-0">
            <span className="block text-[10.5px] font-medium text-slate-500">
              Bloc de mise en page · Contenu &amp; Style
            </span>
            <h3 className="text-[13px] font-semibold text-slate-900 truncate">
              {structuralLabel}
            </h3>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <Layers className="w-4 h-4 text-slate-500" />
            <button
              type="button"
              data-testid="puck-structural-deselect-btn"
              onClick={() => dispatch({ type: "setUi", ui: { itemSelector: null } })}
              title="Fermer le bloc"
              aria-label="Fermer le bloc"
              className="p-1 rounded-md text-slate-400 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"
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
    <div className="flex flex-col flex-1 min-h-0 overflow-y-auto">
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
