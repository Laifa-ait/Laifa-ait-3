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
      <div className="min-h-screen bg-[#FAF8F5] py-6 px-3 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 animate-pulse">
          <div className="lg:col-span-6 aspect-square sm:aspect-[4/5] bg-white rounded-3xl border border-[#E7E3DC]" />
          <div className="lg:col-span-6 bg-white rounded-3xl p-6 border border-[#E7E3DC] space-y-5 h-fit">
            <div className="h-3 w-24 bg-[#ECE8E0] rounded" />
            <div className="h-7 w-4/5 bg-[#ECE8E0] rounded" />
            <div className="h-10 w-44 bg-[#ECE8E0] rounded" />
            <div className="h-14 w-full bg-[#ECE8E0] rounded-2xl" />
            <div className="h-12 w-full bg-[#F4F1EC] rounded-xl" />
          </div>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-[70vh] bg-[#FAF8F5] flex flex-col items-center justify-center text-center px-6">
        <div className="w-16 h-16 rounded-2xl bg-white border border-[#E7E3DC] flex items-center justify-center mb-4">
          <ShoppingBag className="w-7 h-7 text-[#63605B]" />
        </div>
        <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#141414] mb-4">
          {t("common.not_found", { defaultValue: "Produit introuvable" })}
        </h1>
        <button
          type="button"
          onClick={() => navigate("/shop")}
          className="px-7 py-3 bg-[#141414] hover:bg-[#262626] text-white font-bold text-xs uppercase tracking-widest rounded-xl transition-all cursor-pointer"
        >
          {t("common.back_to_shop", { defaultValue: "Retour à la boutique" })}
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF8F5] selection:bg-[#9F1239] selection:text-white relative overflow-x-clip pb-28 sm:pb-16">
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

      <div className="w-full max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 pt-3 sm:pt-2 pb-8 sm:pb-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6 lg:gap-10 xl:gap-12">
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
          <div className="lg:col-span-6 space-y-5 relative z-10">
            <div className="bg-white rounded-2xl sm:rounded-3xl p-5 sm:p-7 border border-[#E7E3DC] shadow-[0_8px_30px_rgba(20,20,20,0.03)]">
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

            <div className="bg-white rounded-2xl sm:rounded-3xl p-5 sm:p-7 border border-[#E7E3DC] shadow-[0_8px_30px_rgba(20,20,20,0.03)]">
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
