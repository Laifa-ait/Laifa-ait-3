import React, { Suspense } from "react";
import { Sparkles } from "lucide-react";
import { CustomPageSection, CustomPageTheme, SellerStoreConfig } from "../../../../../domains/seller/customPage.types";
import { Product } from "../../../../../domains/product/product.types";
import { HeroContentEditor } from "./content/HeroContentEditor";
import { ProductSelectionEditor } from "./content/ProductSelectionEditor";
import { ListContentEditor } from "./content/ListContentEditor";
import { InfoContentEditor } from "./content/InfoContentEditor";
import { CategoryContentEditor } from "./content/CategoryContentEditor";
import { lazyWithRetry } from "../../../../../utils/lazyWithRetry";
import { SectionErrorBoundary } from "../../../../../components/ErrorBoundary";

const KineticMarqueeContentEditor = lazyWithRetry(
  () => import("./content/KineticMarqueeContentEditor").then((m) => ({ default: m.KineticMarqueeContentEditor })),
  "KineticMarqueeContentEditor"
);
const LookbookHotspotsEditor = lazyWithRetry(
  () => import("./content/LookbookHotspotsEditor").then((m) => ({ default: m.LookbookHotspotsEditor })),
  "LookbookHotspotsEditor"
);
const EditorialMosaicEditor = lazyWithRetry(
  () => import("./content/EditorialMosaicEditor").then((m) => ({ default: m.EditorialMosaicEditor })),
  "EditorialMosaicEditor"
);

const EDITOR_FALLBACK = <div className="p-4 text-center text-xs text-slate-400">Chargement de l&apos;éditeur…</div>;

interface SectionContentTabProps {
  sectionId?: string;
  sectionType?: string;
  settings: Record<string, unknown>;
  sections?: CustomPageSection[];
  products: Product[];
  storeConfig?: SellerStoreConfig | null;
  theme?: CustomPageTheme;
  onSettingsChange: (
    fieldOrPatch: string | Record<string, unknown>,
    value?: unknown
  ) => void;
  onSaveStep?: () => unknown | Promise<unknown>;
}

const inputClass =
  "h-9 w-full rounded-lg border border-[var(--studio-border)] bg-[var(--studio-surface-elevated)] px-3 text-[12px] text-[var(--studio-black)] focus:border-[var(--studio-primary)] focus:outline-none";
const labelClass = "block space-y-1 text-[12px] font-semibold text-[var(--studio-muted)]";

export const SectionContentTab: React.FC<SectionContentTabProps> = ({
  sectionId,
  sectionType,
  settings,
  sections = [],
  products,
  storeConfig,
  theme,
  onSettingsChange,
  onSaveStep,
}) => {
  if (sectionType === "kinetic_marquee") {
    return (
      <SectionErrorBoundary>
        <Suspense fallback={EDITOR_FALLBACK}>
          <KineticMarqueeContentEditor
            settings={settings}
            onSettingsChange={onSettingsChange}
            inputClass={inputClass}
            labelClass={labelClass}
          />
        </Suspense>
      </SectionErrorBoundary>
    );
  }

  if (sectionType === "lookbook_hotspots") {
    return (
      <SectionErrorBoundary>
        <Suspense fallback={EDITOR_FALLBACK}>
          <LookbookHotspotsEditor
            sectionId={sectionId}
            settings={settings}
            products={products}
            onSettingsChange={onSettingsChange}
            inputClass={inputClass}
            labelClass={labelClass}
          />
        </Suspense>
      </SectionErrorBoundary>
    );
  }

  if (sectionType === "editorial_mosaic") {
    return (
      <SectionErrorBoundary>
        <Suspense fallback={EDITOR_FALLBACK}>
          <EditorialMosaicEditor
            settings={settings}
            products={products}
            onSettingsChange={onSettingsChange}
            inputClass={inputClass}
            labelClass={labelClass}
          />
        </Suspense>
      </SectionErrorBoundary>
    );
  }

  const isCategorySection =
    sectionType === "featured_categories" || (!sectionType && "categories" in settings);

  if (isCategorySection) {
    return (
      <CategoryContentEditor
        sectionId={sectionId}
        settings={settings}
        sections={sections}
        products={products}
        onSettingsChange={onSettingsChange}
        onSaveStep={onSaveStep}
        inputClass={inputClass}
      />
    );
  }

  const isHeroOrVideo =
    sectionType === "hero_banner" ||
    sectionType === "showcase_video" ||
    (!sectionType && ("heroLayout" in settings || "videoUrl" in settings));

  const isProductSection =
    sectionType === "featured_products" ||
    sectionType === "new_arrivals" ||
    sectionType === "best_sellers" ||
    sectionType === "product_grid" ||
    (!sectionType && ("productIds" in settings || "maxItems" in settings));

  const isListSection =
    sectionType === "promo_carousel" ||
    sectionType === "curated_collections" ||
    sectionType === "faq_accordion" ||
    (!sectionType && ("slides" in settings || "collections" in settings || "items" in settings));

  const isInfoSection =
    sectionType === "brand_story" ||
    sectionType === "verified_reviews" ||
    sectionType === "delivery_info" ||
    sectionType === "return_policy" ||
    sectionType === "contact_footer";

  return (
    <div className="space-y-3" data-testid={`section-content-tab-${sectionType || "generic"}`}>
      {isHeroOrVideo && (
        <HeroContentEditor
          sectionId={sectionId}
          sectionType={sectionType}
          settings={settings}
          sections={sections}
          products={products}
          storeConfig={storeConfig}
          storeTheme={theme || storeConfig?.theme}
          onSettingsChange={(f, v) => onSettingsChange(f, v)}
          onSaveStep={onSaveStep}
          inputClass={inputClass}
          labelClass={labelClass}
        />
      )}

      {isProductSection && (
        <ProductSelectionEditor
          sectionId={sectionId}
          sectionType={sectionType}
          settings={settings}
          products={products}
          onSettingsChange={(f, v) => onSettingsChange(f, v)}
          onSaveStep={onSaveStep}
          inputClass={inputClass}
          labelClass={labelClass}
        />
      )}

      {isListSection && (
        <ListContentEditor
          sectionId={sectionId}
          sectionType={sectionType}
          settings={settings}
          sections={sections}
          products={products}
          onSettingsChange={(f, v) => onSettingsChange(f, v)}
          onSaveStep={onSaveStep}
          inputClass={inputClass}
        />
      )}

      {isInfoSection && (
        <InfoContentEditor
          sectionId={sectionId}
          sectionType={sectionType}
          settings={settings}
          products={products}
          storeConfig={storeConfig}
          onSettingsChange={(f, v) => onSettingsChange(f, v)}
          onSaveStep={onSaveStep}
          inputClass={inputClass}
          labelClass={labelClass}
        />
      )}

      {!isHeroOrVideo && !isProductSection && !isListSection && !isInfoSection && (
        <div className="rounded-lg border border-[var(--studio-border)] bg-[var(--studio-surface-subtle)] p-4 text-center text-[12px] text-[var(--studio-muted)]">
          Aucun éditeur de contenu spécifique n&apos;est disponible pour ce type de section.
        </div>
      )}

      {(isHeroOrVideo || isProductSection || (sectionType === "promo_carousel" || sectionType === "curated_collections" || sectionType === "brand_story")) && (
        <p className="text-[10px] text-[var(--studio-muted)] px-1 flex items-center gap-1">
          <Sparkles className="w-3 h-3 text-amber-500 shrink-0" />
          <span>Astuce : utilisez *mot* (italique) ou &#123;mot&#125; (souligné) dans vos titres.</span>
        </p>
      )}
    </div>
  );
};
