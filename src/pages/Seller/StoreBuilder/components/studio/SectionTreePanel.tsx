import React, { Suspense, useState, useEffect, useRef } from "react";
import { Plus, Layers, Phone, ChevronRight, Search, LayoutGrid } from "lucide-react";
import { CustomPageSection, CustomPageSectionType, SellerStoreConfig, StoreThemeSector } from "../../../../../domains/seller/customPage.types";
import { Product } from "../../../../../domains/product/product.types";
import { SectionCard } from "./SectionCard";
import { DeleteSectionModal } from "./DeleteSectionModal";
import { StudioNavMode } from "./studio.types";
import { StudioPuckBlocksDrawer } from "../../engine/StudioPuckBlocksDrawer";
import { PuckStructuralStateBridge, StudioPuckLayersSection } from "../../engine/StudioPuckLayersSection";
import { useIsInsidePuckEditor } from "../../engine/PuckEditorAdapter";
import { useStudioStore } from "../../store/useStudioStore";
import { lazyWithRetry } from "../../../../../utils/lazyWithRetry";

const AddSectionModal = lazyWithRetry(() => import("../AddSectionModal"), "AddSectionModal");

interface SectionTreePanelProps {
  sections: CustomPageSection[];
  selectedSectionId: string | null;
  products?: Product[];
  activeSector?: StoreThemeSector;
  storeConfig?: SellerStoreConfig | null;
  navMode?: StudioNavMode | "identity";
  leftTab?: "structure" | "blocks";
  onLeftTabChange?: (tab: "structure" | "blocks") => void;
  onSelectNavMode?: (mode: StudioNavMode | "identity") => void;
  onSelectSection: (id: string) => void;
  onUpdateSection?: (id: string, updatedData: Partial<CustomPageSection>) => void;
  onReorder: (fromIndex: number, toIndex: number) => void;
  onToggleVisibility: (id: string) => void;
  onDeleteSection: (id: string) => void;
  onDuplicateSection?: (id: string) => void;
  onAddSection: (type: CustomPageSectionType, defaultSettings: Record<string, unknown>, defaultTitle?: string, insertAtIndex?: number) => void;
  onSaveDraft?: () => unknown | Promise<unknown>;
  lastSaveError?: string | null;
}

export const SectionTreePanel: React.FC<SectionTreePanelProps> = ({
  sections, selectedSectionId, products = [], activeSector, storeConfig,
  navMode = "sections", leftTab, onLeftTabChange, onSelectNavMode, onSelectSection, onUpdateSection,
  onReorder, onToggleVisibility, onDeleteSection, onDuplicateSection, onAddSection,
}) => {
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [pendingInsertIndex, setPendingInsertIndex] = useState<number | undefined>(undefined);
  const [deletingSection, setDeletingSection] = useState<CustomPageSection | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [internalTab, setInternalTab] = useState<"structure" | "blocks">("structure");
  const [hasStructuralBlocks, setHasStructuralBlocks] = useState(false);
  const isInsidePuck = useIsInsidePuckEditor();
  const activeCustomPageId = useStudioStore((s) => s.activeCustomPageId);
  const activeCustomPage = activeCustomPageId ? storeConfig?.customPages?.find((p) => p.id === activeCustomPageId) || null : null;
  const sectionsRef = useRef(sections);
  useEffect(() => { sectionsRef.current = sections; }, [sections]);

  const activeTab = leftTab ?? internalTab;
  const setActiveTab = (tab: "structure" | "blocks") => { setInternalTab(tab); onLeftTabChange?.(tab); };

  useEffect(() => {
    if (activeCustomPageId && isInsidePuck && !leftTab) setInternalTab("blocks");
  }, [activeCustomPageId, isInsidePuck, leftTab]);

  useEffect(() => {
    const handleRequestDelete = (e: Event) => {
      const secId = (e as CustomEvent<{ sectionId?: string }>).detail?.sectionId;
      const found = secId ? sectionsRef.current.find((s) => s.id === secId) : undefined;
      if (found) setDeletingSection(found);
    };
    const handleOpenAddModal = (e: Event) => {
      const idx = (e as CustomEvent<{ insertAtIndex?: number }>).detail?.insertAtIndex;
      setPendingInsertIndex(typeof idx === "number" ? idx : undefined);
      setIsAddModalOpen(true);
    };
    window.addEventListener("studio:request-delete-section", handleRequestDelete);
    window.addEventListener("studio:open-add-section-modal", handleOpenAddModal);
    return () => {
      window.removeEventListener("studio:request-delete-section", handleRequestDelete);
      window.removeEventListener("studio:open-add-section-modal", handleOpenAddModal);
    };
  }, []);

  const bodySections = sections.map((sec, idx) => ({ sec, idx })).filter(({ sec }) => sec.type !== "contact_footer" && sec.type !== "return_policy");
  const filteredBodySections = searchQuery.trim()
    ? bodySections.filter(({ sec }) => (sec.title || sec.type).toLowerCase().includes(searchQuery.trim().toLowerCase()))
    : bodySections;
  const footerSections = sections.map((sec, idx) => ({ sec, idx })).filter(({ sec }) => sec.type === "contact_footer" || sec.type === "return_policy");
  const resolvedSector: StoreThemeSector = activeSector || storeConfig?.theme?.sector || "mode";
  const showUnifiedPuckTree = isInsidePuck && hasStructuralBlocks;

  const handleAddContactFooter = () => {
    const wilaya = (storeConfig?.wilaya || "").trim();
    const commune = storeConfig?.commune ? `${storeConfig.commune}, ` : "";
    const address = wilaya ? `${commune}${wilaya}, Algérie` : "";
    onAddSection("contact_footer", {
      shopPhone: "", shopEmail: "", socialInstagram: "", wilaya, address, workingHours: "Sam - Jeu : 09h00 - 18h00",
    }, "Pied de boutique & Contact");
  };

  return (
    <div data-testid="studio-structure-panel" className="w-full h-full bg-[var(--studio-white)] text-[var(--studio-black)] border-e border-[var(--studio-border)] flex flex-col shrink-0 overflow-hidden min-h-0 select-none">
      <PuckStructuralStateBridge onChange={setHasStructuralBlocks} />
      <div className="px-3 py-2.5 border-b border-[var(--studio-border)] flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-1.5 text-[12px] font-semibold text-[var(--studio-black)] min-w-0">
          {activeTab === "blocks" ? <LayoutGrid className="w-3.5 h-3.5 text-[var(--studio-muted)] shrink-0" /> : <Layers className="w-3.5 h-3.5 text-[var(--studio-muted)] shrink-0" />}
          <span className="truncate tabular-nums">{activeTab === "blocks" ? "Blocs" : `Structure (${bodySections.length})`}</span>
        </div>
        {activeTab === "structure" && (
          <button
            type="button" data-testid="tree-add-section-btn" onClick={() => setIsAddModalOpen(true)}
            className="inline-flex items-center gap-1 h-6.5 px-2 rounded-md border border-[var(--studio-border)] bg-[var(--studio-surface-elevated)] hover:bg-[var(--studio-primary)] text-[11px] font-medium text-[var(--studio-text)] hover:text-[var(--studio-white)] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" /><span>Ajouter</span>
          </button>
        )}
      </div>

      {isInsidePuck && (
        <div className="px-2.5 py-2 border-b border-[var(--studio-border)] bg-[var(--studio-surface-subtle)] shrink-0">
          <div className="grid grid-cols-2 gap-1 p-0.5 rounded-lg bg-[var(--studio-border)]">
            <button type="button" data-testid="tree-tab-sections-btn" onClick={() => setActiveTab("structure")}
              className={`py-1 rounded-md text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${activeTab === "structure" ? "bg-[var(--studio-surface-elevated)] text-[var(--studio-black)] font-semibold shadow-2xs" : "text-[var(--studio-muted)] hover:text-[var(--studio-black)]"}`}>
              Calques
            </button>
            <button type="button" data-testid="tree-tab-puck-blocks-btn" onClick={() => setActiveTab("blocks")}
              className={`py-1 rounded-md text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${activeTab === "blocks" ? "bg-[var(--studio-surface-elevated)] text-[var(--studio-black)] font-semibold shadow-2xs" : "text-[var(--studio-muted)] hover:text-[var(--studio-black)]"}`}>
              Ajouter
            </button>
          </div>
        </div>
      )}

      <div className="flex-1 overflow-y-auto p-2.5 space-y-2.5 min-h-0">
        {activeCustomPage && (
          <div className="p-2 rounded-md bg-[var(--studio-surface-subtle)] border border-[var(--studio-border)] flex items-center justify-between gap-2 text-[11px]" data-testid="tree-custom-page-banner">
            <span className="font-medium text-[var(--studio-black)] truncate">Page : {activeCustomPage.title}</span>
            <button type="button" onClick={() => window.dispatchEvent(new CustomEvent("studio:navigate-page", { detail: { viewMode: "home" } }))} className="text-[10.5px] font-semibold text-[var(--studio-focus)] hover:underline shrink-0 cursor-pointer">
              Accueil
            </button>
          </div>
        )}

        {activeTab === "blocks" ? (
          <StudioPuckBlocksDrawer />
        ) : (
          <>
            {onSelectNavMode && (
              <div className="pb-2 border-b border-[var(--studio-border)] space-y-1">
                <span className="block text-[10.5px] font-medium text-[var(--studio-muted)] px-1">En-tête</span>
                <button
                  type="button" data-testid="tree-header-quick-btn" onClick={() => onSelectNavMode("header")}
                  className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-md border text-[11.5px] font-medium transition-colors cursor-pointer ${
                    navMode === "header"
                      ? "bg-[var(--studio-primary)] text-[var(--studio-white)] border-[var(--studio-primary)]"
                      : "bg-[var(--studio-surface-elevated)] border-[var(--studio-border)] text-[var(--studio-text)] hover:bg-[var(--studio-surface-hover)] hover:text-[var(--studio-black)]"
                  }`}
                >
                  <span className="truncate">Barre d&apos;annonce &amp; Menu</span>
                  <ChevronRight className="w-3.5 h-3.5 opacity-60 shrink-0" />
                </button>
              </div>
            )}

            {showUnifiedPuckTree ? (
              <>
                <StudioPuckLayersSection />
                <button
                  type="button" data-testid="tree-bottom-add-section-btn"
                  onClick={() => { setPendingInsertIndex(undefined); setIsAddModalOpen(true); }}
                  className="w-full h-8 px-2.5 rounded-lg border border-dashed border-[var(--studio-border-strong)] text-[var(--studio-text)] hover:bg-[var(--studio-surface-hover)] text-[11.5px] font-medium flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5 shrink-0" /><span>Ajouter une section</span>
                </button>
              </>
            ) : (
              <>
                {bodySections.length > 5 && (
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-[var(--studio-muted)] absolute start-2.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="Filtrer..."
                      className="w-full h-8 ps-8 pe-2.5 rounded-md border border-[var(--studio-border)] bg-[var(--studio-surface-subtle)] text-[11.5px] text-[var(--studio-black)] placeholder:text-[var(--studio-muted)] focus:bg-[var(--studio-surface-elevated)] focus:border-[var(--studio-focus)] focus:outline-none"
                    />
                  </div>
                )}

                {filteredBodySections.length === 0 ? (
                  <div className="p-4 text-center rounded-lg border border-dashed border-[var(--studio-border-strong)] space-y-2">
                    <p className="text-[12px] font-medium text-[var(--studio-muted)]">{bodySections.length === 0 ? "Aucune section sur l'accueil" : "Aucun résultat"}</p>
                    {bodySections.length === 0 && (
                      <button type="button" onClick={() => setIsAddModalOpen(true)} className="w-full h-8 bg-[var(--studio-primary)] hover:bg-[var(--studio-primary-hover)] text-[var(--studio-white)] text-[12px] font-medium rounded-md transition-colors cursor-pointer">
                        + Ajouter une section
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="space-y-1" data-testid="tree-flat-sections-list">
                    {filteredBodySections.map(({ sec, idx }) => (
                      <SectionCard
                        key={sec.id} sec={sec} idx={idx} totalSections={sections.length}
                        isSelected={sec.id === selectedSectionId} products={products}
                        onSelectSection={onSelectSection} onUpdateSection={onUpdateSection}
                        onReorder={onReorder} onToggleVisibility={onToggleVisibility}
                        onRequestDelete={(targetSec) => setDeletingSection(targetSec)} onDuplicateSection={onDuplicateSection}
                      />
                    ))}
                    <button
                      type="button" data-testid="tree-bottom-add-section-btn"
                      onClick={() => { setPendingInsertIndex(undefined); setIsAddModalOpen(true); }}
                      className="w-full h-8 px-2.5 mt-1 rounded-lg text-[var(--studio-text)] hover:bg-[var(--studio-surface-hover)] hover:text-[var(--studio-black)] text-[11.5px] font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5 shrink-0" /><span>Ajouter une section</span>
                    </button>
                  </div>
                )}

                <div className="pt-2.5 border-t border-[var(--studio-border)] space-y-1">
                  <span className="block text-[10.5px] font-medium text-[var(--studio-muted)] px-1">Pied de page</span>
                  {footerSections.map(({ sec, idx }) => (
                    <SectionCard
                      key={sec.id} sec={sec} idx={idx} totalSections={sections.length} isSelected={sec.id === selectedSectionId}
                      products={products} onSelectSection={onSelectSection} onUpdateSection={onUpdateSection} onReorder={onReorder}
                      onToggleVisibility={onToggleVisibility} onRequestDelete={(targetSec) => setDeletingSection(targetSec)} onDuplicateSection={onDuplicateSection}
                    />
                  ))}
                  {footerSections.length === 0 && (
                    <button type="button" onClick={handleAddContactFooter} className="w-full flex items-center justify-between px-2.5 py-2 rounded-md border border-dashed border-[var(--studio-border-strong)] hover:bg-[var(--studio-surface-hover)] text-[11.5px] font-medium text-[var(--studio-text)] cursor-pointer">
                      <span className="flex items-center gap-1.5"><Phone className="w-3.5 h-3.5 text-[var(--studio-muted)]" /><span>Activer le pied de page</span></span>
                      <ChevronRight className="w-3.5 h-3.5 text-[var(--studio-muted)]" />
                    </button>
                  )}
                </div>
              </>
            )}
          </>
        )}
      </div>

      <DeleteSectionModal section={deletingSection} onClose={() => setDeletingSection(null)} onConfirm={onDeleteSection} />
      {isAddModalOpen && (
        <Suspense fallback={null}>
          <AddSectionModal isOpen={isAddModalOpen} activeSector={resolvedSector} insertAtIndex={pendingInsertIndex} onClose={() => { setPendingInsertIndex(undefined); setIsAddModalOpen(false); }} onAddSection={onAddSection} />
        </Suspense>
      )}
    </div>
  );
};
