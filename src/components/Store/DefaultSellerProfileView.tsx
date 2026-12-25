import React, { useMemo, useState } from "react";
import { Search, Package, Info, AlertCircle, RotateCcw } from "lucide-react";
import type { TFunction } from "i18next";
import type { Product } from "../../domains/product/product.types";
import type { PublicStoreInfo } from "../../pages/Public/StoreProfile";
import { StoreProfileHeader } from "./StoreProfileHeader";
import { StoreAboutView } from "./StoreAboutView";
import { SellerCouponBanner } from "../Shop/SellerCouponBanner";
import { ProductCard } from "../Product/ProductCard";

interface DefaultSellerProfileViewProps {
  storeInfo: PublicStoreInfo;
  products: Product[];
  totalProductsCount: number;
  isOwner: boolean;
  isRTL: boolean;
  activeTab: "home" | "products" | "collections" | "reviews" | "about";
  setActiveTab: (tab: "home" | "products" | "collections" | "reviews" | "about") => void;
  productsError: boolean;
  onRetry: () => void;
  uploadingBanner: boolean;
  uploadingLogo: boolean;
  isFollowing: boolean;
  followLoading: boolean;
  isEditingAbout: boolean;
  setIsEditingAbout: (editing: boolean) => void;
  savingAbout: boolean;
  editForm: {
    shopName: string;
    shopDescription: string;
    wilaya: string;
    legalStatus: string;
    avgPreparationTime: string;
    returnPolicy: string;
  };
  setEditForm: React.Dispatch<
    React.SetStateAction<{
      shopName: string;
      shopDescription: string;
      wilaya: string;
      legalStatus: string;
      avgPreparationTime: string;
      returnPolicy: string;
    }>
  >;
  onBannerSelect: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onLogoSelect: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onFollowToggle: () => void;
  onSaveAbout: () => Promise<void>;
  d: (key: string) => string;
  t: TFunction;
}

export const DefaultSellerProfileView: React.FC<DefaultSellerProfileViewProps> = ({
  storeInfo,
  products,
  totalProductsCount,
  isOwner,
  isRTL,
  activeTab,
  setActiveTab,
  productsError,
  onRetry,
  uploadingBanner,
  uploadingLogo,
  isFollowing,
  followLoading,
  isEditingAbout,
  setIsEditingAbout,
  savingAbout,
  editForm,
  setEditForm,
  onBannerSelect,
  onLogoSelect,
  onFollowToggle,
  onSaveAbout,
  d,
  t,
}) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");

  const categories = useMemo(() => {
    const set = new Set<string>();
    for (const p of products) {
      if (typeof p.category === "string" && p.category.trim()) {
        set.add(p.category.trim());
      }
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [products]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      if (selectedCategory !== "all" && (p.category || "").trim() !== selectedCategory) {
        return false;
      }
      if (!q) return true;
      const name = String(p.name || "").toLowerCase();
      const cat = String(p.category || "").toLowerCase();
      return name.includes(q) || cat.includes(q);
    });
  }, [products, searchQuery, selectedCategory]);

  const isAboutActive = activeTab === "about";

  return (
    <div
      data-testid="default-seller-profile-view"
      className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 pt-4 pb-12"
    >
      <StoreProfileHeader
        storeInfo={storeInfo}
        productsCount={totalProductsCount}
        isOwner={isOwner}
        uploadingBanner={uploadingBanner}
        uploadingLogo={uploadingLogo}
        isFollowing={isFollowing}
        followLoading={followLoading}
        d={d}
        onBannerSelect={onBannerSelect}
        onLogoSelect={onLogoSelect}
        onFollowToggle={onFollowToggle}
      />

      <div className="flex items-center gap-2 border-b border-[#E5E9F0] mb-5">
        <button
          type="button"
          data-testid="default-profile-tab-products"
          onClick={() => setActiveTab("home")}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs sm:text-sm font-bold border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
            !isAboutActive
              ? "border-[#D91E49] text-[#D91E49]"
              : "border-transparent text-[#64748B] hover:text-[#1F2937]"
          }`}
        >
          <Package className="w-4 h-4" />
          <span>{d("allArticles")}</span>
          <span className="text-[11px] font-semibold opacity-80 tabular-nums">({totalProductsCount})</span>
        </button>

        <button
          type="button"
          data-testid="default-profile-tab-about"
          onClick={() => setActiveTab("about")}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs sm:text-sm font-bold border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
            isAboutActive
              ? "border-[#D91E49] text-[#D91E49]"
              : "border-transparent text-[#64748B] hover:text-[#1F2937]"
          }`}
        >
          <Info className="w-4 h-4" />
          <span>{isRTL ? "حول المتجر" : "À propos"}</span>
        </button>
      </div>

      {isAboutActive ? (
        <StoreAboutView
          storeInfo={storeInfo}
          isOwner={isOwner}
          isEditingAbout={isEditingAbout}
          setIsEditingAbout={setIsEditingAbout}
          savingAbout={savingAbout}
          editForm={editForm}
          setEditForm={setEditForm}
          saveAboutInfo={onSaveAbout}
          totalCount={totalProductsCount}
          isRTL={isRTL}
          d={d}
          t={t}
        />
      ) : (
        <div className="space-y-4">
          <SellerCouponBanner sellerId={storeInfo.sellerId || storeInfo.id || storeInfo.uid} />

          {productsError && (
            <div
              role="alert"
              className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3.5 text-rose-900 flex flex-wrap items-center justify-between gap-3"
            >
              <div className="flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 mt-0.5 shrink-0 text-rose-600" />
                <div>
                  <h3 className="text-xs sm:text-sm font-bold">{d("productsError")}</h3>
                  <p className="text-xs text-rose-800/90 mt-0.5">{d("productsErrorDesc")}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={onRetry}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#D91E49] hover:bg-[#B8163B] text-white text-xs font-semibold cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{d("retry")}</span>
              </button>
            </div>
          )}

          {!productsError && products.length > 0 && (
            <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
              <div className="relative flex-1 max-w-sm">
                <Search className="w-4 h-4 text-[#64748B] absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={isRTL ? "ابحث في هذا المتجر..." : "Rechercher dans cette boutique..."}
                  className="w-full h-9 ps-9 pe-3 rounded-xl bg-white border border-[#E5E9F0] text-xs sm:text-sm text-[#1F2937] placeholder:text-[#64748B] focus:outline-none focus:border-[#D91E49]"
                />
              </div>

              {categories.length > 1 && (
                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                  <button
                    type="button"
                    onClick={() => setSelectedCategory("all")}
                    className={`h-8 px-3 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer border transition-colors ${
                      selectedCategory === "all"
                        ? "bg-[#D91E49] text-white border-[#D91E49]"
                        : "bg-white text-[#475569] border-[#E5E9F0] hover:border-[#FECDD3] hover:text-[#D91E49]"
                    }`}
                  >
                    {isRTL ? "الكل" : "Tous"}
                  </button>
                  {categories.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setSelectedCategory(cat)}
                      className={`h-8 px-3 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer border transition-colors ${
                        selectedCategory === cat
                          ? "bg-[#D91E49] text-white border-[#D91E49]"
                          : "bg-white text-[#475569] border-[#E5E9F0] hover:border-[#FECDD3] hover:text-[#D91E49]"
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {!productsError && products.length === 0 ? (
            <div className="rounded-2xl border border-[#E5E9F0] bg-white px-5 py-10 text-center">
              <Package className="w-8 h-8 text-[#64748B] mx-auto mb-2.5 opacity-60" />
              <h3 className="text-sm font-bold text-[#1F2937]">{d("emptyStore")}</h3>
              <p className="text-xs text-[#64748B] mt-1">{d("emptyDesc")}</p>
            </div>
          ) : !productsError && filteredProducts.length === 0 ? (
            <div className="rounded-2xl border border-[#E5E9F0] bg-white px-5 py-8 text-center">
              <p className="text-xs sm:text-sm font-semibold text-[#475569]">
                {isRTL ? "لا توجد منتجات مطابقة." : "Aucun article ne correspond à votre recherche."}
              </p>
            </div>
          ) : !productsError ? (
            <div
              data-testid="default-seller-products-grid"
              className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5 sm:gap-4"
            >
              {filteredProducts.map((product, index) => (
                <ProductCard key={product.id} product={product} index={index} />
              ))}
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
};
