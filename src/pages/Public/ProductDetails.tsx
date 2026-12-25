import React, { useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { ShoppingBag } from "lucide-react";
import { useTranslation } from "react-i18next";
import toast from "react-hot-toast";
import { useCart } from "../../context/CartContext";
import { ProductGallery } from "../../components/Product/Details/ProductGallery";
import { ProductInfo } from "../../components/Product/Details/ProductInfo";
import { ProductBuyBox } from "../../components/Product/Details/ProductBuyBox";
import { ProductReviews } from "../../components/Product/Details/ProductReviews";
import { ProductLightbox } from "../../components/Product/ProductLightbox";
import { ProductSeoHelmet } from "../../components/Product/Details/ProductSeoHelmet";
import { ProductRecommendationsSection } from "../../components/Product/Details/ProductRecommendationsSection";
import { useProductLogic } from "../../hooks/useProductLogic";
import { useProductVariantsStock } from "../../hooks/useProductVariantsStock";
import { useProductRecommendations } from "../../hooks/useProductRecommendations";
import { useProductBreadcrumbs } from "../../hooks/useProductBreadcrumbs";
import { Breadcrumbs } from "../../components/Layout/Breadcrumbs";
import { safeLogger } from "../../utils/logger";

export const ProductDetails: React.FC = () => {
  const navigate = useNavigate();
  const { t, i18n } = useTranslation();
  const { addToCart, wishlist, toggleWishlist } = useCart();

  const {
    product,
    shop,
    loading,
    selectedImageIndex,
    setSelectedImageIndex,
    selectedColor,
    setSelectedColor,
    selectedSize,
    setSelectedSize,
    showVideo,
    setShowVideo,
    isLightboxOpen,
    setIsLightboxOpen,
    showStickyBuyBar,
    setShowStickyBuyBar,
    images,
    currentPrice,
    reviews,
  } = useProductLogic();

  const buyBoxRef = useRef<HTMLDivElement>(null);
  const breadcrumbItems = useProductBreadcrumbs(product);
  const { recommendedProducts, loadingRecom } = useProductRecommendations(product);

  const {
    isCurrentSelectionOutOfStock,
    displayedPrice,
    isColorOutOfStock,
    isSizeOutOfStock,
  } = useProductVariantsStock(product, selectedColor, selectedSize, currentPrice ?? null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => setShowStickyBuyBar(!entry.isIntersecting),
      { threshold: 0 }
    );
    const current = buyBoxRef.current;
    if (current) observer.observe(current);
    return () => {
      if (current) observer.unobserve(current);
      observer.disconnect();
    };
  }, [setShowStickyBuyBar, product?.id]);

  const currentLang = (i18n.language || "fr").split("-")[0].toLowerCase();
  const translatedTitle =
    currentLang === "fr"
      ? product?.name || product?.translations?.["fr"]?.name || ""
      : product?.translations?.[currentLang]?.name || product?.name || "";
  const translatedDescription =
    currentLang === "fr"
      ? product?.description || product?.translations?.["fr"]?.description || ""
      : product?.translations?.[currentLang]?.description || product?.description || "";

  const originalPrice =
    product?.price && product.price > displayedPrice ? product.price : null;
  const discountPercent = originalPrice
    ? Math.round(((originalPrice - displayedPrice) / originalPrice) * 100)
    : null;

  const validateAndAdd = async (qty = 1): Promise<boolean> => {
    if (!product) return false;
    if (product.colors?.length && !selectedColor) {
      toast.error(
        t("product.details.select_color", {
          defaultValue: "Veuillez sélectionner une couleur",
        })
      );
      return false;
    }
    if (product.sizes?.length && !selectedSize) {
      toast.error(
        t("product.details.select_size", {
          defaultValue: "Veuillez sélectionner une taille",
        })
      );
      return false;
    }
    if (isCurrentSelectionOutOfStock) {
      toast.error(
        t("product.details.out_of_stock", {
          defaultValue: "Ce produit est actuellement en rupture de stock",
        })
      );
      return false;
    }

    const selectedVariantString = [selectedColor, selectedSize].filter(Boolean).join(" - ");
    await addToCart(product, {
      variant: selectedVariantString || undefined,
      quantity: qty,
      color: selectedColor || undefined,
      size: selectedSize || undefined,
    });
    return true;
  };

  const handleAddToCart = async (qty = 1) => {
    try {
      const added = await validateAndAdd(qty);
      if (added) {
        toast.success(
          t("product.added_to_cart", { defaultValue: "Produit ajouté au panier" })
        );
      }
    } catch (err) {
      safeLogger.error("[Olmart]", { err: err });
    }
  };

  const handleBuyNow = async (qty = 1) => {
    try {
      const added = await validateAndAdd(qty);
      if (added) {
        navigate("/checkout");
      }
    } catch (err) {
      safeLogger.error("[Olmart]", { err: err });
    }
  };

  const handleShare = async () => {
    try {
      if (product) await navigator.share({ title: product.name, url: window.location.href });
    } catch {
      navigator.clipboard.writeText(window.location.href);
      toast.success(
        t("product.link_copied", { defaultValue: "Lien copié dans le presse-papiers" })
      );
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F6F8FB] py-3 sm:py-6 px-2.5 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-3 sm:gap-6 lg:gap-8 animate-pulse">
          <div className="lg:col-span-6 aspect-square sm:aspect-[4/5] bg-white rounded-xl sm:rounded-2xl border border-[#E5E9F0]" />
          <div className="lg:col-span-6 bg-white rounded-xl sm:rounded-2xl p-3.5 sm:p-6 border border-[#E5E9F0] space-y-3 h-fit">
            <div className="h-2.5 w-24 bg-[#E8ECF2] rounded" />
            <div className="h-5 w-4/5 bg-[#E8ECF2] rounded" />
            <div className="h-7 w-32 bg-[#E8ECF2] rounded" />
            <div className="h-10 w-full bg-[#E8ECF2] rounded-xl" />
            <div className="h-9 w-full bg-[#F0F2F6] rounded-lg" />
          </div>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-[70vh] bg-[#F6F8FB] flex flex-col items-center justify-center text-center px-6">
        <div className="w-14 h-14 rounded-2xl bg-white border border-[#E5E9F0] flex items-center justify-center mb-3.5">
          <ShoppingBag className="w-6 h-6 text-[#64748B]" />
        </div>
        <h1 className="text-lg sm:text-2xl font-display font-bold tracking-tight text-[#1F2937] mb-3.5">
          {t("common.not_found", { defaultValue: "Produit introuvable" })}
        </h1>
        <button
          type="button"
          onClick={() => navigate("/shop")}
          className="px-6 py-2.5 bg-[#D91E49] hover:bg-[#B8163B] text-white font-semibold text-xs rounded-xl transition-colors cursor-pointer"
        >
          {t("common.back_to_shop", { defaultValue: "Retour à la boutique" })}
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F6F8FB] selection:bg-[#D91E49] selection:text-white relative overflow-x-clip pb-24 sm:pb-14">
      <ProductSeoHelmet
        product={product}
        translatedTitle={translatedTitle}
        translatedDescription={translatedDescription}
        displayedPrice={displayedPrice}
        isCurrentSelectionOutOfStock={isCurrentSelectionOutOfStock}
        images={images}
      />

      <div className="hidden sm:block pt-2">
        <Breadcrumbs items={breadcrumbItems} />
      </div>

      <div className="w-full max-w-7xl mx-auto px-2.5 sm:px-6 lg:px-8 pt-2 pb-6 sm:pb-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 sm:gap-5 lg:gap-8">
          {/* Gallery Column */}
          <div className="lg:col-span-6 h-max lg:sticky lg:top-24">
            <ProductGallery
              images={images}
              selectedIndex={selectedImageIndex}
              productName={translatedTitle || product.name}
              onSelectImage={setSelectedImageIndex}
              showVideo={showVideo}
              setShowVideo={setShowVideo}
              productVideoUrl={product.video}
              onOpenLightbox={() => setIsLightboxOpen(true)}
              isWishlisted={wishlist.includes(product.id)}
              onToggleWishlist={() => toggleWishlist(product.id)}
              onShare={handleShare}
              discountPercent={discountPercent}
            />
          </div>

          {/* Sales & Conversion Column */}
          <div className="lg:col-span-6 space-y-3 sm:space-y-4 relative z-10">
            <div className="bg-white rounded-xl sm:rounded-2xl p-3.5 sm:p-5 lg:p-6 border border-[#E5E9F0] shadow-[0_1px_3px_rgba(31,41,55,0.05)]">
              <ProductInfo
                product={product}
                shop={shop}
                currentPrice={displayedPrice}
                selectedColor={selectedColor}
                selectedSize={selectedSize}
                onSelectColor={setSelectedColor}
                onSelectSize={setSelectedSize}
                isColorOutOfStock={isColorOutOfStock}
                isSizeOutOfStock={isSizeOutOfStock}
                isOutOfStock={isCurrentSelectionOutOfStock}
                buyBoxNode={
                  <div ref={buyBoxRef}>
                    <ProductBuyBox
                      product={product}
                      currentPrice={displayedPrice}
                      isCurrentSelectionOutOfStock={isCurrentSelectionOutOfStock}
                      onAddToCart={handleAddToCart}
                      onBuyNow={handleBuyNow}
                      onToggleWishlist={() => toggleWishlist(product.id)}
                      wishlist={wishlist}
                      onShare={handleShare}
                      isSticky={showStickyBuyBar}
                    />
                  </div>
                }
              />
            </div>

            <div className="bg-white rounded-xl sm:rounded-2xl p-3.5 sm:p-5 border border-[#E5E9F0] shadow-[0_1px_3px_rgba(31,41,55,0.05)]">
              <ProductReviews
                comments={reviews.map((r) => ({
                  id: r.id,
                  name: r.userName,
                  stars: r.rating,
                  text: r.comment,
                  createdAt: r.createdAt,
                }))}
                stats={product.stats}
              />
            </div>
          </div>
        </div>

        <ProductLightbox
          isOpen={isLightboxOpen}
          onClose={() => setIsLightboxOpen(false)}
          imageUrl={images[selectedImageIndex] || ""}
          title={translatedTitle || product.name}
        />

        <ProductRecommendationsSection
          products={recommendedProducts}
          loading={loadingRecom}
          currentLang={currentLang}
        />
      </div>
    </div>
  );
};

export default ProductDetails;
