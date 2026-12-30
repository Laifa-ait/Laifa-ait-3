import React, { useState, useMemo, useEffect } from "react";
import { createPortal } from "react-dom";
import { X, Search, Plus } from "lucide-react";
import { CustomPageSectionType, StoreThemeSector } from "../../../../domains/seller/customPage.types";
import { SECTION_CATALOG, SectionOption } from "../constants/sectionCatalog";
import { buildSectorAwareSectionDefaults, getSectorCategoryPreset } from "../constants/sectorCoherenceDefaults";
import { matchesBlockSearch } from "../engine/puckBlockFilterContext";
import { useStudioStore } from "../store/useStudioStore";

interface BatchSectionInput {
  type: CustomPageSectionType;
  defaultSettings: Record<string, unknown>;
  defaultTitle?: string;
}

interface AddSectionModalProps {
  isOpen: boolean;
  onClose: () => void;
  activeSector?: StoreThemeSector;
  insertAtIndex?: number;
  onAddSection: (
    type: CustomPageSectionType,
    defaultSettings: Record<string, unknown>,
    defaultTitle?: string,
    insertAtIndex?: number
  ) => void;
  onAddSectionsBatch?: (items: BatchSectionInput[], insertAtIndex?: number) => void;
}

const SECTOR_OPTIONS: Array<{ id: StoreThemeSector; label: string }> = [
  { id: "mode", label: "Mode & Chic" }, { id: "tech", label: "High-Tech" }, { id: "beaute", label: "Beauté & Soins" },
  { id: "artisanat", label: "Design & Objets" }, { id: "maison", label: "Maison & Déco" }, { id: "alimentation", label: "Alimentation" },
  { id: "sport", label: "Sport & Fitness" }, { id: "accessoires", label: "Accessoires" }, { id: "enfants", label: "Enfants & Bébés" },
];

export const AddSectionModal: React.FC<AddSectionModalProps> = ({
  isOpen, onClose, activeSector = "mode", insertAtIndex, onAddSection, onAddSectionsBatch,
}) => {
  const studioTheme = useStudioStore((s) => s.studioTheme);
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState<string>("all");
  const [selectedSector, setSelectedSector] = useState<StoreThemeSector>(activeSector);

  useEffect(() => { if (activeSector) setSelectedSector(activeSector); }, [activeSector]);
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  const categories: Array<SectionOption["category"]> = [
    "Bannières & Vitrine", "Catalogue Produits", "Marque & Histoire", "Confiance & Contact",
  ];
  const sectorPreset = useMemo(() => getSectorCategoryPreset(selectedSector), [selectedSector]);

  const dynamicBlueprints = useMemo(() => [
    {
      id: `blueprint-${selectedSector}-flagship`,
      title: `Pack Complet ${sectorPreset.name}`,
      tag: sectorPreset.tag,
      description: `Bannière + Rayons (${sectorPreset.settings.categories.length} catégories) + Produits Vedettes + Livraison 69 Wilayas + Avis.`,
      sections: [
        { type: "hero_banner" as const, title: `Vitrine ${sectorPreset.name}` },
        { type: "featured_categories" as const, title: sectorPreset.settings.title },
        { type: "featured_products" as const, title: "Articles Phares en Stock" },
        { type: "delivery_info" as const, title: "Livraison Rapide 69 Wilayas" },
        { type: "verified_reviews" as const, title: "Avis Clients Vérifiés" },
      ],
    },
    {
      id: `blueprint-${selectedSector}-promo`,
      title: `Pack Campagne & Conversion (${sectorPreset.tag})`,
      tag: "Conversion",
      description: `Carrousel Promo + Rayons ${sectorPreset.tag} + Meilleures Ventes + FAQ + Contact.`,
      sections: [
        { type: "promo_carousel" as const, title: "Offres Flash de la Semaine" },
        { type: "featured_categories" as const, title: sectorPreset.settings.title },
        { type: "best_sellers" as const, title: "Nos Meilleures Ventes" },
        { type: "faq_accordion" as const, title: "Questions Fréquentes" },
        { type: "contact_footer" as const, title: "Support & Coordonnées" },
      ],
    },
  ], [selectedSector, sectorPreset]);

  const filteredSections = useMemo(
    () =>
      SECTION_CATALOG.filter((s) => {
        const matchesCat = activeCategory === "all" || s.category === activeCategory;
        return matchesCat && matchesBlockSearch([s.title, s.description, s.category, s.type], search);
      }),
    [search, activeCategory]
  );

  if (!isOpen) return null;

  const buildCoherentPayload = (type: CustomPageSectionType, baseSettings: Record<string, unknown>, customTitle?: string): BatchSectionInput => ({
    type,
    defaultSettings: { ...buildSectorAwareSectionDefaults(type, baseSettings, selectedSector), _sector: selectedSector },
    defaultTitle: customTitle,
  });

  const handleApplyBlueprint = (bpSections: Array<{ type: CustomPageSectionType; title: string }>) => {
    const batch = bpSections
      .map((item) => {
        const found = SECTION_CATALOG.find((s) => s.type === item.type);
        return found ? buildCoherentPayload(found.type, found.defaultSettings, item.title) : null;
      })
      .filter((item): item is BatchSectionInput => item !== null);
    if (batch.length === 0) return;
    if (onAddSectionsBatch) {
      onAddSectionsBatch(batch, insertAtIndex);
    } else {
      batch.forEach((item, offset) => {
        const nextIdx = typeof insertAtIndex === "number" ? insertAtIndex + offset : undefined;
        onAddSection(item.type, item.defaultSettings, item.defaultTitle, nextIdx);
      });
    }
    onClose();
  };

  const modalNode = (
    <div data-studio-theme={studioTheme} className="fixed inset-0 bg-black/55 backdrop-blur-xs z-50 flex items-center justify-center p-4 select-none" onClick={onClose}>
      <div
        role="dialog" aria-modal="true" aria-labelledby="add-section-modal-title"
        className="bg-[var(--studio-surface-elevated)] text-[var(--studio-black)] rounded-xl max-w-3xl w-full shadow-[var(--studio-shadow-float)] border border-[var(--studio-border-strong)] max-h-[88vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()} data-testid="add-section-modal"
      >
        <div className="px-5 py-4 border-b border-[var(--studio-border)] flex items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 id="add-section-modal-title" className="text-[15px] font-semibold text-[var(--studio-black)]">Bibliothèque de sections</h2>
              {typeof insertAtIndex === "number" && (
                <span data-testid="add-section-insert-position-badge" className="px-2 py-0.5 rounded-md bg-[var(--studio-primary)] text-[var(--studio-white)] text-[10.5px] font-semibold">
                  Insertion en position #{insertAtIndex + 1}
                </span>
              )}
            </div>
            <p className="text-[12px] text-[var(--studio-muted)]">Les contenus créés s&apos;adaptent automatiquement au secteur sélectionné</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Fermer" className="w-8 h-8 rounded-lg text-[var(--studio-muted)] hover:text-[var(--studio-black)] hover:bg-[var(--studio-surface-hover)] flex items-center justify-center cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-5 py-3 bg-[var(--studio-surface-subtle)] border-b border-[var(--studio-border)] space-y-2">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span className="text-[11.5px] font-medium text-[var(--studio-text)]">Secteur d&apos;activité cible</span>
            <div className="flex flex-wrap gap-1" data-testid="modal-sector-selector">
              {SECTOR_OPTIONS.map((secOpt) => (
                <button
                  key={secOpt.id} type="button" data-testid={`modal-sector-${secOpt.id}`} onClick={() => setSelectedSector(secOpt.id)}
                  className={`px-2 py-1 rounded-md text-[11px] font-medium transition-colors cursor-pointer ${
                    selectedSector === secOpt.id ? "bg-[var(--studio-primary)] text-[var(--studio-white)]" : "bg-[var(--studio-surface-elevated)] text-[var(--studio-text)] border border-[var(--studio-border-strong)] hover:text-[var(--studio-black)]"
                  }`}
                >
                  {secOpt.label}
                </button>
              ))}
            </div>
          </div>
          <div className="flex flex-col sm:flex-row gap-2 items-stretch sm:items-center">
            <div className="relative flex-1">
              <Search className="w-3.5 h-3.5 text-[var(--studio-muted)] absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search" data-testid="add-section-search-input" value={search} onChange={(e) => setSearch(e.target.value)}
                placeholder="Rechercher (bannière, rayons, livraison, avis)..."
                className="w-full h-8.5 ps-8 pe-3 rounded-lg bg-[var(--studio-white)] border border-[var(--studio-border-strong)] text-[12px] text-[var(--studio-black)] placeholder:text-[var(--studio-muted)] focus:border-[var(--studio-focus)] focus:outline-none"
              />
            </div>
            <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
              <button type="button" onClick={() => setActiveCategory("all")} className={`h-8 px-2.5 rounded-md text-[11.5px] font-medium shrink-0 cursor-pointer whitespace-nowrap ${activeCategory === "all" ? "bg-[var(--studio-primary)] text-[var(--studio-white)]" : "bg-[var(--studio-surface-elevated)] border border-[var(--studio-border-strong)] text-[var(--studio-text)]"}`}>Toutes ({SECTION_CATALOG.length})</button>
              {categories.map((cat) => (
                <button key={cat} type="button" onClick={() => setActiveCategory(cat)} className={`h-8 px-2.5 rounded-md text-[11.5px] font-medium shrink-0 cursor-pointer whitespace-nowrap ${activeCategory === cat ? "bg-[var(--studio-primary)] text-[var(--studio-white)]" : "bg-[var(--studio-surface-elevated)] border border-[var(--studio-border-strong)] text-[var(--studio-text)]"}`}>{cat}</button>
              ))}
            </div>
          </div>
        </div>

        <div className="overflow-y-auto p-5 space-y-5 flex-1">
          {activeCategory === "all" && !search.trim() && (
            <div className="space-y-2">
              <span className="text-[11.5px] font-medium text-[var(--studio-muted)] block">Packs pré-assemblés · {sectorPreset.name}</span>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {dynamicBlueprints.map((bp) => (
                  <button key={bp.id} type="button" data-testid={`apply-blueprint-${bp.id}`} onClick={() => handleApplyBlueprint(bp.sections)} className="p-3.5 rounded-lg border border-[var(--studio-border-strong)] hover:border-[var(--studio-focus)] bg-[var(--studio-surface-subtle)] hover:bg-[var(--studio-surface-hover)] transition-colors cursor-pointer flex flex-col justify-between gap-2 text-start">
                    <div>
                      <div className="flex items-baseline justify-between gap-2 mb-1">
                        <span className="font-semibold text-[12.5px] text-[var(--studio-black)]">{bp.title}</span>
                        <span className="text-[11px] text-[var(--studio-muted)] shrink-0">{bp.tag}</span>
                      </div>
                      <p className="text-[11.5px] text-[var(--studio-muted)] leading-relaxed">{bp.description}</p>
                    </div>
                    <span className="text-[11.5px] font-medium text-[var(--studio-black)] flex items-center gap-1"><Plus className="w-3.5 h-3.5" /><span>Ajouter les {bp.sections.length} sections</span></span>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="space-y-2">
            <span className="text-[11.5px] font-medium text-[var(--studio-muted)] block">Sections individuelles</span>
            {filteredSections.length === 0 ? (
              <div data-testid="add-section-empty-state" className="py-8 px-4 text-center rounded-xl border border-dashed border-[var(--studio-border-strong)] bg-[var(--studio-surface-subtle)] space-y-2">
                <p className="text-[12.5px] font-medium text-[var(--studio-text)]">Aucune section trouvée pour « {search} »</p>
                <button type="button" onClick={() => { setSearch(""); setActiveCategory("all"); }} className="text-[11.5px] font-semibold text-[var(--studio-focus)] hover:underline cursor-pointer">
                  Réinitialiser les filtres
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {filteredSections.map((sec) => {
                  const Icon = sec.icon;
                  return (
                    <button key={sec.type} type="button" data-testid={`add-section-option-${sec.type}`} onClick={() => { const p = buildCoherentPayload(sec.type, sec.defaultSettings, sec.title); onAddSection(p.type, p.defaultSettings, p.defaultTitle, insertAtIndex); onClose(); }} className="p-3 bg-[var(--studio-surface-elevated)] hover:bg-[var(--studio-surface-hover)] border border-[var(--studio-border)] hover:border-[var(--studio-focus)] rounded-lg text-start transition-colors group cursor-pointer flex items-start gap-3">
                      <div className="w-8 h-8 rounded-md bg-[var(--studio-surface-subtle)] group-hover:bg-[var(--studio-primary)] text-[var(--studio-text)] group-hover:text-[var(--studio-white)] shrink-0 border border-[var(--studio-border)] flex items-center justify-center transition-colors"><Icon className="w-4 h-4" /></div>
                      <div className="space-y-0.5 flex-1 min-w-0">
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="font-medium text-[12.5px] text-[var(--studio-black)] truncate">{sec.title}</span>
                          <span className="text-[11px] text-[var(--studio-muted)] shrink-0">{sec.category.split(" ")[0]}</span>
                        </div>
                        <span className="text-[11.5px] text-[var(--studio-muted)] line-clamp-2 leading-relaxed block">{sec.description}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );

  if (typeof document !== "undefined" && document.body) {
    return createPortal(modalNode, document.body);
  }
  return modalNode;
};
