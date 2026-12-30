import React, { useState, useMemo } from "react";
import { CategoryItem, CollectionPageDesignConfig, CustomPageTheme } from "../../domains/seller/customPage.types";
import { Product } from "../../domains/product/product.types";
import { isCatalogProductPubliclyActive, parseProductTimestampMs, resolveCategoryAssignedProducts } from "../../domains/seller/studioCatalogResolver";
import { ArrowLeft, Search, SlidersHorizontal, PackageOpen, Sparkles, Grid, LayoutList } from "lucide-react";
import { SectionProductItemCard } from "./sections/SectionProductItemCard";
import { EditorialHeading } from "./EditorialHeading";
import { useStorefrontViewport } from "./sections/responsiveInheritanceHelper";

interface StoreCollectionPageViewProps {
  activeCategory: CategoryItem | null;
  allCategories: CategoryItem[];
  products: Product[];
  theme: CustomPageTheme;
  config?: CollectionPageDesignConfig;
  pageTitle?: string;
  pageSubtitle?: string;
  pageBannerUrl?: string;
  isStudioPreview?: boolean;
  previewViewport?: "mobile" | "tablet" | "desktop";
  onSelectCategory: (cat: CategoryItem | null) => void;
  onBackToHome: () => void;
}

const INITIAL_PAGE_LIMIT = 48;

export const StoreCollectionPageView: React.FC<StoreCollectionPageViewProps> = ({
  activeCategory, allCategories, products, theme, config, pageTitle, pageSubtitle, pageBannerUrl,
  isStudioPreview = false, previewViewport, onSelectCategory, onBackToHome,
}) => {
  const effectiveViewport = useStorefrontViewport(previewViewport);
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<"featured" | "price-asc" | "price-desc" | "newest">("featured");
  const [colsOverride, setColsOverride] = useState<2 | 3 | 4 | null>(null);
  const [visibleLimit, setVisibleLimit] = useState(INITIAL_PAGE_LIMIT);
  const [failedBannerUrl, setFailedBannerUrl] = useState<string | null>(null);
  const resolvedBannerUrl = (activeCategory?.imageUrl || pageBannerUrl || "").trim();
  const showHeaderBanner = Boolean(resolvedBannerUrl && failedBannerUrl !== resolvedBannerUrl && config?.headerStyle !== "minimal");
  const overlayOpacity = Math.max(20, Math.min(80, config?.headerOverlayOpacity ?? 45)) / 100;

  const showSearch = config?.showSearch !== false;
  const showSortDropdown = config?.showSortDropdown !== false;
  const showCategoryPills = config?.showCategoryPills !== false;
  const columnsDesktop = colsOverride || config?.columnsDesktop || 4;
  const cardStyle = config?.cardStyle || "modern";
  const cardAspectRatio = config?.cardAspectRatio || "4/5";
  const showStockBadge = config?.showStockBadge !== false;
  const showCtaButton = config?.showCtaButton !== false;
  const ctaLabel = config?.ctaLabel || "Voir le détail";

  const accentColor = theme.accentColor || theme.primaryColor || "#0F172A";
  const textColor = theme.secondaryColor || "#0F172A";

  const activeProducts = useMemo(() => products.filter(isCatalogProductPubliclyActive), [products]);

  const filteredProducts = useMemo(() => {
    let list = activeCategory
      ? resolveCategoryAssignedProducts(activeCategory, activeProducts).items
      : [...activeProducts];

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      list = list.filter(
        (p) => (p.name || "").toLowerCase().includes(q) || (p.category || "").toLowerCase().includes(q)
      );
    }

    if (sortBy === "price-asc") {
      list.sort((a, b) => Number(a.price || 0) - Number(b.price || 0));
    } else if (sortBy === "price-desc") {
      list.sort((a, b) => Number(b.price || 0) - Number(a.price || 0));
    } else if (sortBy === "newest") {
      list.sort((a, b) => {
        const diff = parseProductTimestampMs(b.createdAt) - parseProductTimestampMs(a.createdAt);
        return diff !== 0 ? diff : a.id.localeCompare(b.id);
      });
    }
    return list;
  }, [activeProducts, activeCategory, searchQuery, sortBy]);

  const displayedProducts = useMemo(() => filteredProducts.slice(0, visibleLimit), [filteredProducts, visibleLimit]);
  const visibleCategories = useMemo(
    () => allCategories.filter((c) => !(c as CategoryItem & { hidden?: boolean }).hidden),
    [allCategories]
  );

  const title = activeCategory?.name || pageTitle || "Catalogue & *Collections*";
  const subtitle =
    activeCategory?.description || activeCategory?.subtitle || pageSubtitle ||
    "Explorez nos pièces sélectionnées et commandez en paiement à la livraison sur tout le territoire.";

  const gridColsClass =
    effectiveViewport === "mobile" ? "grid-cols-2 gap-3.5"
    : effectiveViewport === "tablet" ? "grid-cols-2 @3xl/store:grid-cols-3 gap-4"
    : columnsDesktop === 2 ? "grid-cols-2 gap-6"
    : columnsDesktop === 3 ? "grid-cols-2 @3xl/store:grid-cols-3 gap-5"
    : "grid-cols-2 @3xl/store:grid-cols-3 @5xl/store:grid-cols-4 gap-5";

  return (
    <div className="min-h-[560px] flex flex-col transition-colors select-none" style={{ backgroundColor: `var(--store-canvas, ${theme.canvasColor || "#F8FAFC"})`, color: `var(--store-text, ${textColor})` }}>
      <div className="px-4 @3xl/store:px-8 py-3 border-b border-slate-200/80 flex items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2 min-w-0">
          <button type="button" onClick={onBackToHome} style={{ backgroundColor: "var(--store-surface, #FFFFFF)", color: `var(--store-text, ${textColor})` }} className="inline-flex items-center gap-1.5 font-semibold px-3 py-1.5 rounded-lg border border-slate-200/80 transition-colors cursor-pointer shrink-0 hover:opacity-85">
            <ArrowLeft className="w-3.5 h-3.5 rtl:rotate-180" /><span>Accueil Vitrine</span>
          </button>
          <span className="opacity-40">/</span>
          <span className="font-semibold truncate">{activeCategory ? activeCategory.name : "Collections"}</span>
        </div>
        {isStudioPreview && (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-sm bg-blue-50 text-blue-900 border border-blue-200 text-[10px] font-bold shrink-0">
            <Sparkles className="w-3 h-3" /> Aperçu Collection
          </span>
        )}
      </div>

      <header className="pt-6 @3xl/store:pt-8 pb-6 px-4 @3xl/store:px-8 max-w-7xl w-full mx-auto">
        {showHeaderBanner && config?.headerStyle === "split-banner" ? (
          <div style={{ backgroundColor: "var(--store-surface, #FFFFFF)" }} className="grid grid-cols-1 @3xl/store:grid-cols-2 gap-5 items-center rounded-2xl border border-slate-200/80 overflow-hidden" data-testid="collection-official-banner">
            <div className="p-6 @3xl/store:p-8">
              <span className="block text-[10px] @3xl/store:text-[11px] font-bold uppercase tracking-[0.28em] mb-2" style={{ color: accentColor }}>{activeCategory?.badge || "COLLECTION STUDIO"}</span>
              <EditorialHeading as="h1" text={title} theme={theme} accentColorOverride={accentColor} className="text-2xl @3xl/store:text-3xl font-extrabold tracking-tight leading-tight break-words text-balance" style={{ color: textColor }} />
              {subtitle && <p className="text-xs @3xl/store:text-sm opacity-70 mt-2 leading-relaxed break-words">{subtitle}</p>}
            </div>
            <img src={resolvedBannerUrl} alt={activeCategory?.name || "Bannière officielle"} onError={() => setFailedBannerUrl(resolvedBannerUrl)} className="w-full h-44 @3xl/store:h-56 object-cover" />
          </div>
        ) : showHeaderBanner ? (
          <div className="relative rounded-2xl overflow-hidden min-h-[170px] @3xl/store:min-h-[210px] flex items-end p-6 @3xl/store:p-8" data-testid="collection-official-banner">
            <img src={resolvedBannerUrl} alt={activeCategory?.name || "Bannière officielle"} onError={() => setFailedBannerUrl(resolvedBannerUrl)} className="absolute inset-0 w-full h-full object-cover" />
            <div className="absolute inset-0" style={{ backgroundColor: `rgba(15, 23, 42, ${overlayOpacity})` }} />
            <div className="relative z-10 text-white max-w-2xl">
              <span className="block text-[10px] @3xl/store:text-[11px] font-bold uppercase tracking-[0.28em] mb-1.5 text-white/85">{activeCategory?.badge || "COLLECTION STUDIO"}</span>
              <EditorialHeading as="h1" text={title} theme={theme} accentColorOverride="#FFFFFF" className="text-2xl @3xl/store:text-4xl font-extrabold tracking-tight leading-tight break-words text-balance text-white" />
              {subtitle && <p className="text-xs @3xl/store:text-sm text-white/85 max-w-xl mt-2 leading-relaxed break-words">{subtitle}</p>}
            </div>
          </div>
        ) : (
          <>
            <span className="block text-[10px] @3xl/store:text-[11px] font-bold uppercase tracking-[0.28em] mb-2" style={{ color: accentColor }}>{activeCategory?.badge || "COLLECTION STUDIO"}</span>
            <EditorialHeading as="h1" text={title} theme={theme} accentColorOverride={accentColor} className="text-2xl @3xl/store:text-4xl font-extrabold tracking-tight leading-tight break-words text-balance" style={{ color: textColor }} />
            {subtitle && <p className="text-xs @3xl/store:text-sm opacity-65 max-w-xl mt-2 leading-relaxed break-words">{subtitle}</p>}
          </>
        )}
      </header>

      <div className="px-4 @3xl/store:px-8 pb-8 max-w-7xl w-full mx-auto flex-1 flex flex-col">
        {showCategoryPills && visibleCategories.length > 0 && (
          <div className="flex items-center gap-2 overflow-x-auto pb-3 mb-4 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
            <button
              type="button"
              onClick={() => { setVisibleLimit(INITIAL_PAGE_LIMIT); onSelectCategory(null); }}
              style={!activeCategory ? { backgroundColor: textColor, color: "#FFFFFF" } : undefined}
              className={`px-4 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer shrink-0 ${!activeCategory ? "shadow-sm" : "bg-slate-900/[0.04] text-slate-600 hover:bg-slate-900/[0.08]"}`}
            >
              Tous les rayons ({activeProducts.length})
            </button>
            {visibleCategories.map((cat) => {
              const isSelected = activeCategory?.id === cat.id || activeCategory?.slug === cat.slug;
              return (
                <button
                  key={cat.id} type="button"
                  onClick={() => { setVisibleLimit(INITIAL_PAGE_LIMIT); onSelectCategory(cat); }}
                  style={isSelected ? { backgroundColor: textColor, color: "#FFFFFF" } : undefined}
                  className={`px-4 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer shrink-0 ${isSelected ? "shadow-sm" : "bg-slate-900/[0.04] text-slate-600 hover:bg-slate-900/[0.08]"}`}
                >
                  {cat.name}
                </button>
              );
            })}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 mb-7 pb-4 border-b border-slate-200/80">
          <div className="flex items-center gap-2 flex-1 min-w-[200px] max-w-md">
            {showSearch && (
              <div className="relative flex-1">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute start-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text" aria-label="Rechercher une pièce dans ce rayon" value={searchQuery} onChange={(e) => { setSearchQuery(e.target.value); setVisibleLimit(INITIAL_PAGE_LIMIT); }}
                  placeholder="Rechercher une pièce dans ce rayon..."
                  className="w-full ps-9 pe-4 py-2.5 border border-slate-200 bg-white rounded-lg text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-slate-500 transition-colors"
                />
              </div>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            <span className="text-[11px] font-medium text-slate-500 tabular-nums">
              <strong className="text-slate-900">{filteredProducts.length}</strong> pièce{filteredProducts.length > 1 ? "s" : ""}
            </span>
            {showSortDropdown && (
              <div className="flex items-center gap-1.5 border border-slate-200 bg-white rounded-lg px-3.5 py-2">
                <SlidersHorizontal className="w-3.5 h-3.5 text-slate-400" />
                <select aria-label="Trier les produits" value={sortBy} onChange={(e) => setSortBy(e.target.value as typeof sortBy)} className="text-xs font-medium text-slate-700 bg-transparent focus:outline-none cursor-pointer">
                  <option value="featured">Tri : Mis en avant</option>
                  <option value="price-asc">Prix : Croissant</option>
                  <option value="price-desc">Prix : Décroissant</option>
                  <option value="newest">Nouveautés</option>
                </select>
              </div>
            )}
            {effectiveViewport === "desktop" && (
              <div className="hidden @3xl/store:flex items-center bg-black/[0.04] p-0.5 rounded-full" role="group" aria-label="Nombre de colonnes">
                {([2, 3, 4] as const).map((colCount) => (
                  <button
                    key={colCount} type="button" onClick={() => setColsOverride(colCount)}
                    aria-pressed={columnsDesktop === colCount}
                    aria-label={`${colCount} colonnes`}
                    className={`px-2 py-1 rounded-full cursor-pointer transition-colors text-[11px] font-semibold flex items-center gap-1 ${columnsDesktop === colCount ? "bg-white text-zinc-900 shadow-2xs" : "text-zinc-500"}`}
                    title={`${colCount} colonnes`}
                  >
                    {colCount === 2 ? <span className="tabular-nums">2</span> : colCount === 3 ? <LayoutList className="w-3.5 h-3.5" /> : <Grid className="w-3.5 h-3.5" />}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {filteredProducts.length === 0 ? (
          <div data-testid="collection-empty-state" className="flex-1 flex flex-col items-center justify-center py-16 text-center">
            <PackageOpen className="w-10 h-10 text-zinc-300 mb-3" />
            <p className="text-sm font-bold text-zinc-800">Aucune pièce trouvée dans cette collection</p>
          </div>
        ) : (
          <div className="space-y-6">
            <div className={`grid ${gridColsClass}`}>
              {displayedProducts.map((prod) => (
                <SectionProductItemCard
                  key={prod.id} product={prod} cardStyle={cardStyle} aspectRatio={cardAspectRatio}
                  imagePosition="center" imageFit="cover" accentColor={accentColor}
                  showCategory showStockBadge={showStockBadge} showQuickWishlist
                  showStockProgressBar={false} showCompareAtPrice showStarRating
                  ctaText={showCtaButton ? ctaLabel : undefined} theme={theme}
                />
              ))}
            </div>
            {filteredProducts.length > visibleLimit && (
              <div className="text-center pt-2">
                <button type="button" onClick={() => setVisibleLimit((prev) => prev + INITIAL_PAGE_LIMIT)} className="px-5 py-2.5 rounded-full bg-white border border-black/15 text-xs font-bold text-zinc-800 hover:bg-zinc-50 cursor-pointer shadow-2xs">
                  Afficher plus d&apos;articles ({filteredProducts.length - visibleLimit} restants)
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
