import React, { useState } from "react";
import { Plus, Trash2, AlertTriangle } from "lucide-react";
import { Product } from "../../../../../domains/product/product.types";
import {
  CategoryItem,
  CustomPageSection,
  CustomPageSectionType,
  FeaturedCategoriesSettings,
  StoreThemeSector,
} from "../../../../../domains/seller/customPage.types";
import {
  resolveCategoryAssignedProducts,
  slugifyCategoryValue,
} from "../../../../../domains/seller/studioCatalogResolver";
import { getSectorPresetCategories } from "../../constants/sectorCoherenceDefaults";
import {
  SectorPresetCategoriesBar,
  mergeSectorPresetCategories,
} from "./SectorPresetCategoriesBar";

interface CatalogCategoriesSubPanelProps {
  categoriesSection?: CustomPageSection;
  products?: Product[];
  activeSector?: StoreThemeSector;
  onUpdateSection: (id: string, updatedData: Partial<CustomPageSection>) => void;
  onAddSection: (
    type: CustomPageSectionType,
    defaultSettings: Record<string, unknown>,
    defaultTitle?: string
  ) => void;
}

export const CatalogCategoriesSubPanel: React.FC<CatalogCategoriesSubPanelProps> = ({
  categoriesSection,
  products = [],
  activeSector = "mode",
  onUpdateSection,
  onAddSection,
}) => {
  const [newCatName, setNewCatName] = useState("");
  const [newCatSubtitle, setNewCatSubtitle] = useState("");
  const [newCatImage, setNewCatImage] = useState("");

  const categoriesList: CategoryItem[] = Array.isArray(
    (categoriesSection?.settings as FeaturedCategoriesSettings | undefined)?.categories
  )
    ? (categoriesSection?.settings as FeaturedCategoriesSettings).categories
    : [];

  const applyCategoriesUpdate = (nextCategories: CategoryItem[], defaultTitle = "Nos Rayons & Collections") => {
    if (categoriesSection) {
      onUpdateSection(categoriesSection.id, {
        settings: {
          ...(categoriesSection.settings as FeaturedCategoriesSettings),
          categories: nextCategories,
        },
      });
    } else {
      onAddSection(
        "featured_categories",
        {
          title: defaultTitle,
          subtitle: "Sélection thématique adaptée à votre univers",
          layout: "bento",
          categories: nextCategories,
        },
        "Rayons & Catégories"
      );
    }
  };

  const handleAddCategory = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = newCatName.trim();
    if (!cleanName) return;

    const slug = slugifyCategoryValue(cleanName) || `cat-${Date.now()}`;
    const sectorDefaults = getSectorPresetCategories(activeSector);
    const fallbackImg =
      sectorDefaults[categoriesList.length % Math.max(1, sectorDefaults.length)]?.imageUrl;

    const newCat: CategoryItem = {
      id: `cat-${Date.now()}`,
      name: cleanName,
      subtitle: newCatSubtitle.trim() || "Collection dédiée",
      slug,
      imageUrl: newCatImage.trim() || fallbackImg,
      selectionMode: "auto",
      categoryFilter: cleanName,
    };

    applyCategoriesUpdate([...categoriesList, newCat], "Nos Rayons & Catégories");
    setNewCatName("");
    setNewCatSubtitle("");
    setNewCatImage("");
  };

  const handleReplacePresets = () => {
    applyCategoriesUpdate(getSectorPresetCategories(activeSector));
  };

  const handleMergePresets = () => {
    const merged = mergeSectorPresetCategories(categoriesList, getSectorPresetCategories(activeSector));
    applyCategoriesUpdate(merged);
  };

  const handleRemoveCategory = (catId: string) => {
    if (!categoriesSection) return;
    applyCategoriesUpdate(categoriesList.filter((c) => c.id !== catId));
  };

  return (
    <div className="p-4 space-y-4">
      <SectorPresetCategoriesBar
        activeSector={activeSector}
        existingCount={categoriesList.length}
        onReplacePresets={handleReplacePresets}
        onMergePresets={handleMergePresets}
      />

      <form
        onSubmit={handleAddCategory}
        className="p-3 rounded-xl bg-[var(--studio-background)] border border-[var(--studio-border)] space-y-2.5"
      >
        <h4 className="text-xs font-extrabold text-[var(--studio-black)] flex items-center gap-1.5">
          <Plus className="w-3.5 h-3.5 text-[var(--studio-primary)]" />
          <span>Nouvelle Catégorie / Rayon</span>
        </h4>
        <input
          type="text"
          aria-label="Nom du rayon"
          value={newCatName}
          onChange={(e) => setNewCatName(e.target.value)}
          placeholder="Nom du rayon (ex: Nouveautés)"
          className="w-full h-8 px-2.5 rounded-lg bg-[var(--studio-white)] border border-[var(--studio-border)] text-xs font-medium text-[var(--studio-black)] focus:outline-none focus:border-[var(--studio-focus)]"
          required
        />
        <input
          type="text"
          aria-label="Sous-titre du rayon"
          value={newCatSubtitle}
          onChange={(e) => setNewCatSubtitle(e.target.value)}
          placeholder="Sous-titre (ex: Édition limitée)"
          className="w-full h-8 px-2.5 rounded-lg bg-[var(--studio-white)] border border-[var(--studio-border)] text-xs font-medium text-[var(--studio-black)] focus:outline-none focus:border-[var(--studio-focus)]"
        />
        <input
          type="url"
          dir="ltr"
          aria-label="URL photo du rayon"
          value={newCatImage}
          onChange={(e) => setNewCatImage(e.target.value)}
          placeholder="URL photo (optionnel — visuel auto sinon)"
          className="w-full h-8 px-2.5 rounded-lg bg-[var(--studio-white)] border border-[var(--studio-border)] text-xs font-medium text-[var(--studio-black)] focus:outline-none focus:border-[var(--studio-focus)]"
        />
        <button
          type="submit"
          className="w-full h-8 bg-[var(--studio-primary)] hover:bg-[var(--studio-primary-hover)] text-[var(--studio-on-primary)] rounded-lg text-xs font-bold transition-colors cursor-pointer"
        >
          + Ajouter cette catégorie
        </button>
      </form>

      <div className="space-y-2">
        <span className="text-[11px] font-bold text-[var(--studio-muted)] uppercase tracking-wider block">
          Rayons actifs sur la vitrine ({categoriesList.length})
        </span>
        {categoriesList.length === 0 ? (
          <p className="p-4 rounded-xl border border-dashed border-[var(--studio-border)] text-center text-[11px] text-[var(--studio-muted)]">
            Aucun rayon configuré pour le moment.
          </p>
        ) : categoriesList.map((cat) => {
          const resolved = products.length > 0 ? resolveCategoryAssignedProducts(cat, products) : null;
          const activeCount = resolved ? resolved.items.length : (cat.itemCount ?? 0);
          return (
            <div
              key={cat.id}
              className="flex items-center justify-between gap-2.5 p-2.5 rounded-xl border border-[var(--studio-border)] bg-[var(--studio-white)]"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                {cat.imageUrl ? (
                  <img
                    src={cat.imageUrl}
                    alt={cat.name}
                    referrerPolicy="no-referrer"
                    onError={(e) => { e.currentTarget.style.display = "none"; }}
                    className="w-9 h-9 rounded-lg object-cover border border-[var(--studio-border)] shrink-0"
                  />
                ) : (
                  <div className="w-9 h-9 rounded-lg bg-[var(--studio-primary-soft)] text-[var(--studio-primary)] flex items-center justify-center font-bold text-xs shrink-0">
                    {cat.name.slice(0, 2).toUpperCase()}
                  </div>
                )}
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[var(--studio-black)] truncate">{cat.name}</p>
                  <div className="flex items-center gap-1.5 text-[10px] text-[var(--studio-muted)] truncate">
                    <span>{cat.subtitle || `/${cat.slug}`}</span>
                    {products.length > 0 && (
                      <span
                        className={`inline-flex items-center gap-0.5 font-semibold ${
                          activeCount === 0 ? "text-[var(--studio-amber-ink)]" : "text-[var(--studio-green-ink)]"
                        }`}
                      >
                        {activeCount === 0 && <AlertTriangle className="w-2.5 h-2.5" />}
                        {activeCount} actif(s)
                      </span>
                    )}
                  </div>
                </div>
              </div>
              <button
                type="button"
                aria-label={`Supprimer le rayon ${cat.name}`}
                title={`Supprimer ${cat.name}`}
                onClick={() => handleRemoveCategory(cat.id)}
                className="p-1.5 rounded-lg text-[var(--studio-muted)] hover:text-[var(--studio-red-ink)] hover:bg-[var(--studio-surface-hover)] transition-colors cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};
