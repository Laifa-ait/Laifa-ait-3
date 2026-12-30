import React, { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Product } from "../../../../../domains/product/product.types";
import {
  CustomPageSection,
  CustomPageSectionType,
  FeaturedProductsSettings,
  SellerStoreConfig,
  StoreThemeSector,
} from "../../../../../domains/seller/customPage.types";
import { isCatalogProductPubliclyActive } from "../../../../../domains/seller/studioCatalogResolver";
import { CollectionPageCustomizer } from "./CollectionPageCustomizer";
import { CatalogCategoriesSubPanel } from "./CatalogCategoriesSubPanel";
import { CatalogProductsSubPanel } from "./CatalogProductsSubPanel";
import { AlertCircle, Star, FolderTree, ExternalLink, Sliders } from "lucide-react";
import { CatalogLoadStatus } from "../../hooks/studioCatalogLoader";
import { extractSaveErrorMessage } from "../../utils/studioConfigSanitizers";

interface CatalogInspectorPanelProps {
  products: Product[];
  catalogStatus?: CatalogLoadStatus;
  catalogError?: string | null;
  catalogTruncated?: boolean;
  onReloadCatalog?: () => void | Promise<void>;
  sections: CustomPageSection[];
  storeConfig?: SellerStoreConfig | null;
  activeSector?: StoreThemeSector;
  onUpdateSection: (id: string, updatedData: Partial<CustomPageSection>) => void;
  onAddSection: (
    type: CustomPageSectionType,
    defaultSettings: Record<string, unknown>,
    defaultTitle?: string
  ) => void;
  onSaveConfig?: (updatedConfig: Partial<SellerStoreConfig>) => Promise<void>;
}

const FEED_TYPES: CustomPageSectionType[] = [
  "featured_products",
  "new_arrivals",
  "best_sellers",
  "product_grid",
];

export const CatalogInspectorPanel: React.FC<CatalogInspectorPanelProps> = ({
  products,
  catalogStatus,
  catalogError,
  catalogTruncated,
  onReloadCatalog,
  sections,
  storeConfig,
  activeSector = "mode",
  onUpdateSection,
  onAddSection,
  onSaveConfig,
}) => {
  const [subTab, setSubTab] = useState<"products" | "categories" | "page-design">("products");
  const [configSaveError, setConfigSaveError] = useState<string | null>(null);
  const productFeedSections = useMemo(
    () => sections.filter((s) => FEED_TYPES.includes(s.type)),
    [sections]
  );
  const [selectedFeedId, setSelectedFeedId] = useState<string>(
    () => productFeedSections[0]?.id || ""
  );

  const activeFeedSection =
    productFeedSections.find((s) => s.id === selectedFeedId) || productFeedSections[0];
  const categoriesSection = sections.find((s) => s.type === "featured_categories");

  const featuredProductIds: string[] = useMemo(() => {
    const ids = (activeFeedSection?.settings as FeaturedProductsSettings | undefined)?.productIds;
    return Array.isArray(ids) ? ids : [];
  }, [activeFeedSection]);

  const activeIdsSet = useMemo(
    () => new Set(products.filter(isCatalogProductPubliclyActive).map((p) => p.id)),
    [products]
  );

  const invalidFeaturedIds = useMemo(
    () => featuredProductIds.filter((id) => !activeIdsSet.has(id)),
    [featuredProductIds, activeIdsSet]
  );

  const handlePurgeInvalidFeatured = () => {
    if (!activeFeedSection) return;
    onUpdateSection(activeFeedSection.id, {
      settings: {
        ...(activeFeedSection.settings as Record<string, unknown>),
        productIds: featuredProductIds.filter((id) => activeIdsSet.has(id)),
      } as CustomPageSection["settings"],
    });
  };

  const handleToggleFeaturedProduct = (productId: string) => {
    const exists = featuredProductIds.includes(productId);
    const nextIds = exists
      ? featuredProductIds.filter((id) => id !== productId)
      : [...featuredProductIds, productId];

    if (activeFeedSection) {
      onUpdateSection(activeFeedSection.id, {
        settings: {
          ...(activeFeedSection.settings as Record<string, unknown>),
          selectionMode: nextIds.length > 0 ? "manual" : "auto",
          productIds: nextIds,
        } as CustomPageSection["settings"],
      });
    } else {
      onAddSection(
        "featured_products",
        {
          title: "Nos Produits Vedettes",
          subtitle: "Sélection officielle de la boutique",
          selectionMode: "manual",
          productIds: [productId],
          layout: "grid",
        },
        "Produits Vedettes"
      );
    }
  };

  return (
    <div className="flex flex-col h-full bg-[var(--studio-white)] text-[var(--studio-black)] select-none" data-testid="catalog-inspector-panel">
      <div className="px-4 pt-3.5 border-b border-[var(--studio-border)] space-y-3 shrink-0">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-[13px] font-semibold text-[var(--studio-black)]">Catalogue &amp; Rayons</h3>
            <p className="text-[11px] text-[var(--studio-muted)]">
              Épinglez vos produits et organisez vos collections
            </p>
          </div>
          <Link
            to="/dashboard/seller/catalog"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[var(--studio-border-strong)] bg-[var(--studio-white)] hover:bg-[var(--studio-surface-hover)] text-[11px] font-medium text-[var(--studio-text)] transition-colors shrink-0"
          >
            <span>Stock</span>
            <ExternalLink className="w-3 h-3 rtl:rotate-180" />
          </Link>
        </div>

        <div className="flex items-center gap-1 border-t border-[var(--studio-border)]" role="tablist" aria-label="Onglets Catalogue et Rayons">
          {[
            { id: "products" as const, label: `Produits (${featuredProductIds.length})`, icon: Star },
            { id: "categories" as const, label: "Rayons", icon: FolderTree },
            { id: "page-design" as const, label: "Design page", icon: Sliders },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = subTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSubTab(tab.id)}
                className={`flex-1 py-2.5 border-b-2 text-[11px] flex items-center justify-center gap-1 transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? "border-[var(--studio-primary)] text-[var(--studio-black)] font-semibold"
                    : "border-transparent text-[var(--studio-muted)] hover:text-[var(--studio-black)] font-medium"
                }`}
              >
                <Icon className="w-3 h-3 shrink-0" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto min-h-0">
        {subTab === "page-design" ? (
          <div className="p-4 space-y-3">
            {configSaveError && (
              <div role="alert" data-testid="catalog-config-save-error" className="p-2.5 rounded-lg bg-[var(--studio-red)]/10 border border-[var(--studio-red)]/30 text-[var(--studio-red-ink)] text-[11px] font-medium flex items-start gap-1.5">
                <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                <span>{configSaveError}</span>
              </div>
            )}
            <CollectionPageCustomizer
              config={storeConfig?.collectionPageConfig}
              onChange={(nextConfig) => {
                setConfigSaveError(null);
                if (typeof window !== "undefined") {
                  window.dispatchEvent(
                    new CustomEvent("studio:collection-config-updated", {
                      detail: { collectionPageConfig: nextConfig },
                    })
                  );
                }
                if (onSaveConfig) {
                  void onSaveConfig({ collectionPageConfig: nextConfig }).catch((err: unknown) => {
                    setConfigSaveError(extractSaveErrorMessage(err, "Impossible d'enregistrer le design de la page catalogue."));
                  });
                }
              }}
              onPreviewCollectionPage={() => {
                if (typeof window !== "undefined") {
                  window.dispatchEvent(
                    new CustomEvent("studio:navigate-page", { detail: { viewMode: "collection" } })
                  );
                }
              }}
            />
          </div>
        ) : subTab === "categories" ? (
          <CatalogCategoriesSubPanel
            categoriesSection={categoriesSection}
            products={products}
            activeSector={activeSector || storeConfig?.theme?.sector || "mode"}
            onUpdateSection={onUpdateSection}
            onAddSection={onAddSection}
          />
        ) : (
          <CatalogProductsSubPanel
            products={products}
            catalogStatus={catalogStatus}
            catalogError={catalogError}
            catalogTruncated={catalogTruncated}
            onReloadCatalog={onReloadCatalog}
            productFeedSections={productFeedSections}
            activeFeedSection={activeFeedSection}
            selectedFeedId={selectedFeedId}
            onSelectFeedId={setSelectedFeedId}
            featuredProductIds={featuredProductIds}
            invalidFeaturedIds={invalidFeaturedIds}
            onToggleFeaturedProduct={handleToggleFeaturedProduct}
            onPurgeInvalidFeatured={handlePurgeInvalidFeatured}
          />
        )}
      </div>
    </div>
  );
};
