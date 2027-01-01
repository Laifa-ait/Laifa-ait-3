import React from "react";
import { Helmet } from "react-helmet-async";
import { useParams } from "react-router-dom";
import { safeLogger } from "../../utils/logger";
import { StoreAboutView } from "../../components/Store/StoreAboutView";
import { DefaultSellerProfileView } from "../../components/Store/DefaultSellerProfileView";
import { StoreProfileHeader } from "../../components/Store/StoreProfileHeader";
import { StoreBoutiqueNavbar } from "../../components/Store/StoreBoutiqueNavbar";
import { StoreCustomHeaderBar } from "../../components/Store/StoreCustomHeaderBar";
import { StoreProfileModals } from "../../components/Store/StoreProfileModals";
import { StoreLoadingState, StoreErrorState } from "../../components/Store/StoreProfileStates";
import { StoreVipLockGate } from "../../components/Store/StoreVipLockGate";
import { SellerCouponBanner } from "../../components/Shop/SellerCouponBanner";
import { StoreSectionRenderer } from "../../components/Store/sections/StoreSectionRenderer";
import { StoreCollectionPageView } from "../../components/Store/StoreCollectionPageView";
import { ArtisticAtmosphereLayer } from "../../components/Store/ArtisticAtmosphereLayer";
import {
  useStoreFontLoader,
  buildStoreThemeCssVariables,
  resolveThemeDataAttributes,
} from "../../components/Store/useStoreFontLoader";
import { buildFiveActsHomeLayout } from "../Seller/StoreBuilder/constants/fiveActsLayoutPreset";
import { DEFAULT_MODERN_THEME } from "../Seller/StoreBuilder/constants/studioThemeDefaults";
import { lazyWithRetry } from "../../utils/lazyWithRetry";
import { isValidOlmartPuckDataStructure } from "../Seller/StoreBuilder/engine/puckStructureGuard";
import { useTranslation } from "react-i18next";

const PuckPublicRenderer = lazyWithRetry(
  () => import("../Seller/StoreBuilder/engine/PuckPublicRenderer").then((m) => ({ default: m.PuckPublicRenderer })),
  "PuckPublicRenderer"
);
import { useStoreProfile } from "./hooks/useStoreProfile";
import { PublicStoreInfo } from "./hooks/storeProfileVipHelper";
import { apiPost } from "../../lib/api";
import type { CategoryItem, CustomPageTheme, StoreConfig, StoreCustomPageItem } from "../../domains/seller/customPage.types";

export type { PublicStoreInfo };

const DEFAULT_PROFILE_THEME: CustomPageTheme = {
  ...DEFAULT_MODERN_THEME,
  primaryColor: "#D91E49",
  secondaryColor: "#1F2937",
  accentColor: "#D91E49",
  canvasColor: "#F6F8FB",
  surfaceColor: "#FFFFFF",
  borderColor: "#E5E9F0",
};

export const StoreProfile: React.FC = () => {
  const { i18n } = useTranslation();
  const { pageSlug } = useParams<{ pageSlug?: string }>();
  const effectiveDir: "ltr" | "rtl" = i18n.language?.startsWith("ar") ? "rtl" : "ltr";
  const sp = useStoreProfile();
  const { storeInfo, publishedLayout, products, loading, d, activeTab, setActiveTab, navigate } = sp;

  const [activeRayonView, setActiveRayonView] = React.useState<CategoryItem | null>(null);
  const [isCollectionViewOpen, setIsCollectionViewOpen] = React.useState<boolean>(false);
  const [activeCustomPage, setActiveCustomPage] = React.useState<StoreCustomPageItem | null>(null);
  const [customPageNotFound, setCustomPageNotFound] = React.useState<boolean>(false);

  const isDraftPreview = React.useMemo(() => {
    if (typeof window === "undefined") return false;
    return new URLSearchParams(window.location.search).get("preview") === "draft" || publishedLayout?.status === "draft";
  }, [publishedLayout?.status]);

  React.useEffect(() => {
    if (!pageSlug) {
      setCustomPageNotFound(false);
      setActiveCustomPage(null);
      return;
    }
    if (loading || !storeInfo) return;
    const match = (storeInfo.customPages || []).find(
      (cp) => cp.slug === pageSlug && (isDraftPreview || cp.isPublished !== false)
    );
    if (match) {
      setCustomPageNotFound(false);
      setActiveCustomPage(match);
      setIsCollectionViewOpen(match.templateId === "collection");
      setActiveRayonView(null);
      setActiveTab("home");
    } else {
      setActiveCustomPage(null);
      setIsCollectionViewOpen(false);
      setCustomPageNotFound(true);
    }
  }, [pageSlug, loading, storeInfo, isDraftPreview, setActiveTab]);

  const hasPublishedPuckContent = Boolean(
    isValidOlmartPuckDataStructure(publishedLayout?.puckData) &&
      publishedLayout.puckData.content.length > 0
  );
  const showStudioStorefront = Boolean(
    isDraftPreview ||
      (storeInfo?.hasPaidStudioSubscription &&
        ((publishedLayout?.sections && publishedLayout.sections.length > 0) ||
          hasPublishedPuckContent))
  );

  const theme = React.useMemo<CustomPageTheme>(() => {
    if (!showStudioStorefront) return DEFAULT_PROFILE_THEME;
    return storeInfo?.theme ? { ...DEFAULT_MODERN_THEME, ...storeInfo.theme } : DEFAULT_MODERN_THEME;
  }, [showStudioStorefront, storeInfo?.theme]);

  useStoreFontLoader(theme, storeInfo?.shopSlug || storeInfo?.sellerId || "public-store", effectiveDir);

  const effectiveSections = React.useMemo(() => {
    if (!showStudioStorefront) return [];
    if (publishedLayout?.sections && publishedLayout.sections.length > 0) {
      return publishedLayout.sections;
    }
    if (hasPublishedPuckContent) return [];
    return buildFiveActsHomeLayout(
      storeInfo?.shopName || "Notre Maison",
      storeInfo?.shopDescription || "Créations authentiques livrées dans les 69 wilayas.",
      storeInfo?.bannerUrl,
      products.map((p) => p.id),
      "editorial-split",
      theme.sector || DEFAULT_MODERN_THEME.sector
    );
  }, [showStudioStorefront, publishedLayout?.sections, hasPublishedPuckContent, storeInfo?.shopName, storeInfo?.shopDescription, storeInfo?.bannerUrl, products, theme.sector]);

  const displayedSections = React.useMemo(() => {
    if (activeCustomPage?.sectionIds && activeCustomPage.sectionIds.length > 0) {
      return effectiveSections.filter((s) => activeCustomPage.sectionIds?.includes(s.id));
    }
    return effectiveSections;
  }, [effectiveSections, activeCustomPage]);

  const allStoreRayons = React.useMemo<CategoryItem[]>(() => {
    const catSec = effectiveSections.find((s) => s.type === "featured_categories");
    const raw = (catSec?.settings as { categories?: CategoryItem[] } | undefined)?.categories;
    return Array.isArray(raw) ? raw : [];
  }, [effectiveSections]);

  React.useEffect(() => {
    const storeKey = storeInfo?.shopSlug || storeInfo?.sellerId || storeInfo?.id;
    const handler = (event: Event) => {
      const detail = (
        event as CustomEvent<{
          viewMode?: string;
          categorySlug?: string;
          categoryItem?: CategoryItem;
          customPage?: StoreCustomPageItem;
          scrollToSectionType?: string;
        }>
      ).detail || {};

      if (detail.viewMode === "category") {
        setCustomPageNotFound(false);
        setActiveCustomPage(null);
        setActiveRayonView(detail.categoryItem || allStoreRayons.find((c) => c.slug === detail.categorySlug) || null);
        setIsCollectionViewOpen(true);
      } else if (detail.viewMode === "collection") {
        setCustomPageNotFound(false);
        setActiveCustomPage(null);
        setActiveRayonView(null);
        setIsCollectionViewOpen(true);
      } else if (detail.viewMode === "about") {
        setCustomPageNotFound(false);
        setActiveCustomPage(null);
        setIsCollectionViewOpen(false);
        setActiveTab("about");
      } else if (detail.viewMode === "custom-page" && detail.customPage) {
        setCustomPageNotFound(false);
        setIsCollectionViewOpen(detail.customPage.templateId === "collection");
        setActiveRayonView(null);
        setActiveCustomPage(detail.customPage);
        setActiveTab("home");
        if (storeKey && detail.customPage.slug && pageSlug !== detail.customPage.slug) {
          navigate(`/store/${encodeURIComponent(storeKey)}/p/${encodeURIComponent(detail.customPage.slug)}`);
        }
      } else if (detail.viewMode === "home") {
        setCustomPageNotFound(false);
        setActiveCustomPage(null);
        setIsCollectionViewOpen(false);
        setActiveRayonView(null);
        setActiveTab("home");
        if (storeKey && pageSlug) {
          navigate(`/store/${encodeURIComponent(storeKey)}`);
        }
        if (detail.scrollToSectionType) {
          const targetType = detail.scrollToSectionType;
          requestAnimationFrame(() => {
            document.querySelector(`[data-section-type="${targetType}"]`)?.scrollIntoView({
              behavior: "smooth",
              block: "start",
            });
          });
        }
      }
    };
    window.addEventListener("studio:navigate-page", handler);
    return () => window.removeEventListener("studio:navigate-page", handler);
  }, [allStoreRayons, setActiveTab, pageSlug, storeInfo?.shopSlug, storeInfo?.sellerId, storeInfo?.id, navigate]);

  React.useEffect(() => {
    if (storeInfo?.sellerId && !sp.isVipLocked) {
      apiPost(`/api/v1/public/stores/${encodeURIComponent(storeInfo.sellerId)}/track`, {
        eventType: "store_view",
        source: new URLSearchParams(window.location.search).get("src") || "direct",
      }).catch((err: unknown) => {
        safeLogger.debug("[StoreProfile] Failed to track store view", {
          sellerId: storeInfo.sellerId,
          err: err instanceof Error ? err.message : String(err),
        });
      });
    }
  }, [storeInfo?.sellerId, sp.isVipLocked]);

  const storeThemeStyles = React.useMemo(() => buildStoreThemeCssVariables(theme, false, effectiveDir), [theme, effectiveDir]);
  const themeDataAttrs = React.useMemo(() => resolveThemeDataAttributes(theme), [theme]);
  const primary = theme.primaryColor || DEFAULT_MODERN_THEME.primaryColor;
  const textColor = theme.secondaryColor || DEFAULT_MODERN_THEME.secondaryColor;
  const sectionGapPx = typeof theme.spacingYPx === "number" ? theme.spacingYPx : DEFAULT_MODERN_THEME.spacingYPx;

  if (loading) return <StoreLoadingState message={d("loading")} />;
  if (!storeInfo) {
    return <StoreErrorState errorType={sp.errorType} d={d} onRetry={sp.reloadStore} onBack={() => sp.navigate("/shop")} />;
  }
  if (sp.isVipLocked) {
    return (
      <div id="storefront-root" style={storeThemeStyles} className="min-h-screen relative overflow-hidden">
        <ArtisticAtmosphereLayer theme={theme} />
        <div className="relative z-10">
          <StoreVipLockGate
            shopName={storeInfo.shopName} logoUrl={storeInfo.logoUrl} primaryColor={primary}
            vipError={sp.vipError} vipSubmitting={sp.vipSubmitting} onSubmitPassword={sp.submitVipPassword}
          />
        </div>
      </div>
    );
  }

  const totalProductsCount = sp.totalCount ?? products.length;
  const storeSlugOrId = storeInfo.shopSlug || storeInfo.sellerId || storeInfo.id;
  const seoTitle = activeCustomPage
    ? `${activeCustomPage.title} | ${storeInfo.shopName}`
    : (storeInfo.seo?.metaTitle || `${storeInfo.shopName} | Olmart Algérie`);
  const seoDesc = activeCustomPage?.subtitle || storeInfo.seo?.metaDescription || storeInfo.shopDescription || `Découvrez ${storeInfo.shopName} sur Olmart.`;
  const seoImage = activeCustomPage?.bannerUrl || storeInfo.seo?.ogImage || storeInfo.bannerUrl || storeInfo.logoUrl;
  const canonicalUrl = activeCustomPage
    ? `https://olmart.dz/store/${storeSlugOrId}/p/${activeCustomPage.slug}`
    : `https://olmart.dz/store/${storeSlugOrId}`;
  const activeHeaderView = activeCustomPage
    ? `page:${activeCustomPage.slug}`
    : isCollectionViewOpen || activeTab === "products"
    ? "collection"
    : activeTab;

  const firstVisibleSection = displayedSections.find((s) => s.isVisible !== false);
  const firstHeroLayout =
    firstVisibleSection?.type === "hero_banner"
      ? ((firstVisibleSection.settings as { heroLayout?: string } | undefined)?.heroLayout || "")
      : "";
  const isFullBleedHomeHero =
    !isCollectionViewOpen &&
    activeTab !== "products" &&
    activeTab !== "about" &&
    firstVisibleSection?.type === "hero_banner" &&
    firstHeroLayout === "cinema-full";
  const hasMarqueeBelow = displayedSections
    .slice(0, 3)
    .some((s) => s.isVisible !== false && s.type === "kinetic_marquee");

  return (
    <div id="storefront-root" {...themeDataAttrs} style={storeThemeStyles} className="@container/store @container relative min-h-screen pb-16 transition-colors overflow-x-clip">
      {showStudioStorefront && <ArtisticAtmosphereLayer theme={theme} />}
      <Helmet>
        <title>{seoTitle}</title>
        <meta name="description" content={seoDesc} />
        <link rel="canonical" href={canonicalUrl} />
        <meta property="og:type" content="website" />
        <meta property="og:site_name" content="Olmart Algérie" />
        <meta property="og:url" content={canonicalUrl} />
        <meta property="og:title" content={seoTitle} />
        <meta property="og:description" content={seoDesc} />
        {seoImage && <meta property="og:image" content={seoImage} />}
        {seoImage && <meta property="og:image:alt" content={storeInfo.shopName} />}
        <meta name="twitter:card" content={seoImage ? "summary_large_image" : "summary"} />
        <meta name="twitter:title" content={seoTitle} />
        <meta name="twitter:description" content={seoDesc} />
        {seoImage && <meta name="twitter:image" content={seoImage} />}
      </Helmet>

      <div className="relative z-40">
        <StoreBoutiqueNavbar
          storeInfo={storeInfo}
          theme={theme}
          isOwner={sp.isOwner}
          isDraftPreview={isDraftPreview}
          isFollowing={sp.isFollowing}
          followLoading={sp.followLoading}
          onFollowToggle={sp.handleFollowToggle}
        />
      </div>

      {!showStudioStorefront ? (
        <main className="relative z-10">
          <DefaultSellerProfileView
            storeInfo={storeInfo}
            products={products}
            totalProductsCount={totalProductsCount}
            isOwner={sp.isOwner}
            isRTL={sp.isRTL}
            activeTab={activeTab}
            setActiveTab={setActiveTab}
            productsError={sp.productsError}
            onRetry={sp.reloadStore}
            uploadingBanner={sp.uploadingBanner}
            uploadingLogo={sp.uploadingLogo}
            isFollowing={sp.isFollowing}
            followLoading={sp.followLoading}
            isEditingAbout={sp.isEditingAbout}
            setIsEditingAbout={sp.setIsEditingAbout}
            savingAbout={sp.savingAbout}
            editForm={sp.editForm}
            setEditForm={sp.setEditForm}
            onBannerSelect={sp.handleBannerFileSelect}
            onLogoSelect={sp.handleLogoFileSelect}
            onFollowToggle={sp.handleFollowToggle}
            onSaveAbout={sp.handleSaveAbout}
            d={d}
            t={sp.t}
          />
        </main>
      ) : (
      <div className={isFullBleedHomeHero ? "relative" : undefined}>
        <StoreCustomHeaderBar
          storeConfig={storeInfo as unknown as StoreConfig}
          theme={theme}
          shopName={storeInfo.shopName}
          isEditable={false}
          disableSticky={false}
          transparentOverHero={isFullBleedHomeHero}
          hasMarqueeBelow={hasMarqueeBelow}
          activeView={activeHeaderView}
          onNavigateView={(mode) => {
            setActiveCustomPage(null);
            if (mode === "collection") {
              setActiveRayonView(null);
              setIsCollectionViewOpen(true);
            } else {
              setIsCollectionViewOpen(false);
              setActiveTab("home");
            }
          }}
        />

      <main className="relative z-10">
        {sp.productsError && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4">
            <div
              role="alert"
              className="rounded-2xl border border-rose-200 bg-rose-50 px-5 py-4 text-rose-900 flex flex-wrap items-center justify-between gap-3"
            >
              <div>
                <h3 className="text-sm font-bold">{d("productsError")}</h3>
                <p className="text-xs text-rose-800/90 mt-0.5">{d("productsErrorDesc")}</p>
              </div>
              <button
                type="button"
                onClick={sp.reloadStore}
                className="px-3.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold cursor-pointer"
              >
                {d("retry")}
              </button>
            </div>
          </div>
        )}

        {customPageNotFound ? (
          <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-16 text-center space-y-4" data-testid="custom-page-not-found">
            <h1 className="text-xl font-bold" style={{ color: textColor }}>Page introuvable</h1>
            <p className="text-sm opacity-75" style={{ color: textColor }}>
              Cette page n&apos;existe pas ou n&apos;est plus publiée dans {storeInfo.shopName}.
            </p>
            <button
              type="button"
              onClick={() => {
                setCustomPageNotFound(false);
                sp.navigate(`/store/${encodeURIComponent(storeSlugOrId || "")}`);
              }}
              style={{ backgroundColor: primary, color: "#FFFFFF" }}
              className="px-5 py-2.5 rounded-lg text-sm font-semibold cursor-pointer"
            >
              Retour à la boutique
            </button>
          </div>
        ) : isCollectionViewOpen || activeTab === "products" ? (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
            <SellerCouponBanner sellerId={storeInfo.sellerId || storeInfo.id || storeInfo.uid} className="mb-5" />
            <StoreCollectionPageView
              activeCategory={activeRayonView} allCategories={allStoreRayons} products={products}
              theme={theme} config={storeInfo.collectionPageConfig}
              pageTitle={activeCustomPage?.title}
              pageSubtitle={activeCustomPage?.subtitle}
              pageBannerUrl={activeCustomPage?.bannerUrl || storeInfo.bannerUrl}
              onSelectCategory={(cat) => setActiveRayonView(cat)}
              onBackToHome={() => { setIsCollectionViewOpen(false); setActiveRayonView(null); setActiveCustomPage(null); setActiveTab("home"); }}
            />
          </div>
        ) : activeTab === "about" ? (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
            <StoreProfileHeader
              storeInfo={storeInfo} productsCount={totalProductsCount} isOwner={sp.isOwner}
              uploadingBanner={sp.uploadingBanner} uploadingLogo={sp.uploadingLogo}
              isFollowing={sp.isFollowing} followLoading={sp.followLoading} d={d}
              onBannerSelect={sp.handleBannerFileSelect} onLogoSelect={sp.handleLogoFileSelect} onFollowToggle={sp.handleFollowToggle}
            />
            <StoreAboutView
              storeInfo={storeInfo} isOwner={sp.isOwner} isEditingAbout={sp.isEditingAbout}
              setIsEditingAbout={sp.setIsEditingAbout} savingAbout={sp.savingAbout}
              editForm={sp.editForm} setEditForm={sp.setEditForm} saveAboutInfo={sp.handleSaveAbout}
              totalCount={totalProductsCount} isRTL={sp.isRTL} d={d} t={sp.t}
            />
          </div>
        ) : (activeCustomPage &&
            isValidOlmartPuckDataStructure(activeCustomPage.puckData) &&
            activeCustomPage.puckData.content.length > 0) ||
          (!activeCustomPage &&
            isValidOlmartPuckDataStructure(publishedLayout?.puckData) &&
            publishedLayout.puckData.content.length > 0) ? (
          <div data-testid="storefront-public-sections" className="flex flex-col">
            <React.Suspense
              fallback={
                <div
                  data-testid="puck-renderer-skeleton"
                  aria-busy="true"
                  className="min-h-[320px] w-full animate-pulse bg-[var(--store-surface,#ffffff)]"
                />
              }
            >
              <PuckPublicRenderer
                puckData={activeCustomPage ? activeCustomPage.puckData : publishedLayout?.puckData}
                fallbackSections={displayedSections}
                theme={theme}
                products={products}
                storeConfig={storeInfo as unknown as StoreConfig}
                sectionGapPx={sectionGapPx}
              />
            </React.Suspense>
            <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 mt-6">
              <SellerCouponBanner sellerId={storeInfo.sellerId || storeInfo.id || storeInfo.uid} />
            </div>
          </div>
        ) : (
          <div data-testid="storefront-public-sections" className="flex flex-col" style={{ gap: `${sectionGapPx}px` }}>
            {displayedSections.map((section, idx) => (
              <React.Fragment key={section.id}>
                <div data-section-type={section.type}>
                  <StoreSectionRenderer section={section} theme={theme} products={products} isEditable={false} />
                </div>
                {idx === 0 && (
                  <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8">
                    <SellerCouponBanner sellerId={storeInfo.sellerId || storeInfo.id || storeInfo.uid} />
                    {!sp.productsError && products.length === 0 && (
                      <div className="mt-4 rounded-2xl border border-black/10 bg-white/80 px-5 py-4 flex items-center justify-between gap-3">
                        <div>
                          <h3 className="text-sm font-bold" style={{ color: textColor }}>{d("emptyStore")}</h3>
                          <p className="text-xs opacity-75 mt-0.5" style={{ color: textColor }}>{d("emptyDesc")}</p>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </React.Fragment>
            ))}
          </div>
        )}
      </main>
      </div>
      )}

      <StoreProfileModals
        adjustingImage={sp.adjustingImage} setAdjustingImage={sp.setAdjustingImage}
        showConfirm={sp.showConfirm} setShowConfirm={sp.setShowConfirm}
        isRTL={sp.isRTL} onSaveAdjustedImage={sp.handleSaveAdjustedImage} onExecuteFollowAction={sp.executeFollowAction}
      />
    </div>
  );
};
