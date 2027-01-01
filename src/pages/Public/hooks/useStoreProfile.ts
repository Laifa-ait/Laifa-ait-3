import { useState, useEffect, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { db } from "../../../lib/firebase";
import { collection, query, where, getDocs } from "firebase/firestore";
import { Product } from "../../../domains/product/product.types";
import { useAuth } from "../../../context/AuthContext";
import { toast } from "react-hot-toast";
import { apiGet, apiPatch, ApiError } from "../../../lib/api";
import { checkStoreFollowStatus, toggleStoreFollow } from "../../../services/storeRepository";
import { PublicStoreInfo } from "../StoreProfile";
import { PublicShopResponse } from "../../../domains/seller/shop.types";
import { StoreLayoutVersion } from "../../../domains/seller/customPage.types";
import { buildFiveActsHomeLayout } from "../../Seller/StoreBuilder/constants/fiveActsLayoutPreset";
import { getStoredVipToken, verifyAndStoreVipAccess } from "./storeProfileVipHelper";
import { safeLogger } from "../../../utils/logger";

export function useStoreProfile() {
  const { sellerId } = useParams();
  const navigate = useNavigate();
  const navigateRef = useRef(navigate);
  navigateRef.current = navigate;
  const { t, i18n } = useTranslation();
  const currentLang = i18n.language || "fr";
  const isRTL = currentLang === "ar";

  const d = (key: string) => {
    const dict: Record<string, Record<string, string>> = {
      fr: {
        legalStatus: "Statut Légal",
        prepTime: "Préparation Moyenne",
        returnPolicy: "Politiques & Retours",
        notExist: "Boutique Introuvable",
        notExistDesc: "Ce vendeur n'existe pas ou la boutique a été fermée.",
        backToCatalog: "Retour au Catalogue",
        articles: "Articles",
        newSeller: "Nouveau Vendeur",
        welcome: "Bienvenue dans ma boutique sur Olma.",
        featured: "Mis en avant",
        allArticles: "Tous les articles",
        loadMore: "Voir plus d'articles",
        loading: "Chargement...",
        loadError: "Erreur de chargement",
        loadErrorDesc: "Impossible de charger les informations de cette boutique pour le moment. Veuillez réessayer ultérieurement.",
        retry: "Réessayer",
        productsError: "Impossible de charger les articles",
        productsErrorDesc: "Une erreur est survenue lors de la récupération des produits de cette boutique.",
        emptyStore: "Boutique Vide",
        emptyDesc: "Ce vendeur n'a pas encore ajouté d'articles actifs.",
        subscribers: "Abonnés",
        editCover: "Modifier la couverture",
        uploadingCover: "Mise en ligne de la couverture...",
        editProfile: "Modifier la photo",
        uploadingProfile: "Mise en ligne du profil..."
      },
      en: {
        legalStatus: "Legal Status",
        prepTime: "Average Prep Time",
        returnPolicy: "Policies & Returns",
        notExist: "Store Not Found",
        notExistDesc: "This seller does not exist or the store has been closed.",
        backToCatalog: "Back to Catalog",
        articles: "Items",
        newSeller: "New Seller",
        welcome: "Welcome to my store on Olma.",
        featured: "Featured",
        allArticles: "All items",
        loadMore: "Load more items",
        loading: "Loading...",
        loadError: "Loading Error",
        loadErrorDesc: "Unable to load store information at this moment. Please try again later.",
        retry: "Retry",
        productsError: "Unable to load items",
        productsErrorDesc: "An error occurred while fetching items for this store.",
        emptyStore: "Empty Store",
        emptyDesc: "This seller hasn't added any active items yet.",
        subscribers: "Subscribers",
        editCover: "Edit Cover",
        uploadingCover: "Uploading cover...",
        editProfile: "Edit Profile Info",
        uploadingProfile: "Uploading profile..."
      },
      ar: {
        legalStatus: "الوضع القانوني",
        prepTime: "متوسط وقت التحضير",
        returnPolicy: "السياسات والإرجاع",
        notExist: "المتجر غير موجود",
        notExistDesc: "هذا البائع غير موجود أو تم إغلاق المتجر.",
        backToCatalog: "العودة إلى الكتالوج",
        articles: "منتجات",
        newSeller: "بائع جديد",
        welcome: "مرحبا بكم في متجري على Olma.",
        featured: "مميز",
        allArticles: "جميع المنتجات",
        loadMore: "عرض المزيد من المنتجات",
        loading: "جاري التحميل...",
        loadError: "خطأ في التحميل",
        loadErrorDesc: "تعذر تحميل معلومات هذا المتجر حالياً. يرجى المحاولة مرة أخرى لاحقاً.",
        retry: "إعادة المحاولة",
        productsError: "تعذر تحميل المنتجات",
        productsErrorDesc: "حدث خطأ أثناء تحميل منتجات هذا المتجر.",
        emptyStore: "متجر فارغ",
        emptyDesc: "لم يضف هذا البائع أي منتجات نشطة بعد.",
        subscribers: "متابعون",
        editCover: "تعديل الغلاف",
        uploadingCover: "جاري رفع الغلاف...",
        editProfile: "تعديل الصورة",
        uploadingProfile: "جاري رفع الصورة..."
      }
    };
    return dict[currentLang]?.[key] || dict["fr"][key];
  };

  const [storeInfo, setStoreInfo] = useState<PublicStoreInfo | null>(null);
  const [publishedLayout, setPublishedLayout] = useState<StoreLayoutVersion | null>(null);
  const [activeCoupons, setActiveCoupons] = useState<unknown[]>([]);
  const [trustMetrics, setTrustMetrics] = useState<unknown | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [isVipLocked, setIsVipLocked] = useState(false);
  const [vipError, setVipError] = useState<string | null>(null);
  const [vipSubmitting, setVipSubmitting] = useState(false);
  const [errorType, setErrorType] = useState<"notFound" | "serverError" | null>(null);
  const [productsError, setProductsError] = useState(false);
  const [reloadTrigger, setReloadTrigger] = useState(0);

  const reloadStore = () => {
    setReloadTrigger(prev => prev + 1);
  };

  const { currentUser } = useAuth();
  const [isFollowing, setIsFollowing] = useState(false);
  const [followLoading, setFollowLoading] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const INITIAL_LIMIT = typeof window !== "undefined" ? (window.innerWidth >= 1024 ? 10 : window.innerWidth >= 768 ? 8 : 6) : 6;
  const LOAD_MORE_LIMIT = 6;
  const [displayLimit, setDisplayLimit] = useState(INITIAL_LIMIT);
  const [totalCount, setTotalCount] = useState<number | null>(null);

  const [isEditingAbout, setIsEditingAbout] = useState(false);
  const [savingAbout, setSavingAbout] = useState(false);
  const [editForm, setEditForm] = useState({
    shopName: "",
    shopDescription: "",
    wilaya: "",
    legalStatus: "",
    avgPreparationTime: "",
    returnPolicy: ""
  });

  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [uploadingBanner, setUploadingBanner] = useState(false);

  const isOwner = Boolean(
    currentUser?.uid && (
      currentUser.uid === sellerId ||
      (storeInfo && (
        currentUser.uid === storeInfo.id ||
        currentUser.uid === storeInfo.sellerId ||
        currentUser.uid === storeInfo.uid ||
        currentUser.uid === storeInfo.userUid
      ))
    )
  );

  const [adjustingImage, setAdjustingImage] = useState<{ file: File; type: "logo" | "banner"; src: string } | null>(null);
  const [activeTab, setActiveTab] = useState<"home" | "products" | "collections" | "reviews" | "about">("home");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  const handleLogoFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      toast.error(isRTL ? "الحجم الأقصى للملف هو 5 ميجابايت" : "Taille maximale 5 Mo.");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      setAdjustingImage({
        file,
        type: "logo",
        src: reader.result as string,
      });
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const handleBannerFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      toast.error(isRTL ? "الحجم الأقصى لغلاف الصفحة هو 5 ميجابايت" : "Taille de couverture maximale 5 Mo.");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      setAdjustingImage({
        file,
        type: "banner",
        src: reader.result as string,
      });
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const handleSaveAdjustedImage = async (blob: Blob) => {
    if (!adjustingImage || !sellerId) return;
    const { type } = adjustingImage;
    setAdjustingImage(null);

    const isLogo = type === "logo";
    if (isLogo) {
      setUploadingLogo(true);
    } else {
      setUploadingBanner(true);
    }

    const toastId = toast.loading(isRTL ? "جاري رفع الصورة المعدلة..." : "Envoi de l'image ajustée...");

    try {
      const { ref: storageRef, uploadBytes, getDownloadURL } = await import("firebase/storage");
      const { storage } = await import("../../../lib/firebase");

      const fileExtension = "jpg";
      const fileRef = storageRef(storage, `shops/${sellerId}/${type}_${Date.now()}.${fileExtension}`);
      
      try {
        await uploadBytes(fileRef, blob, { contentType: "image/jpeg" });
      } catch (err) {
        const errorMsg = err instanceof Error ? err.message : String(err);
        toast.error("Firebase Storage Error: " + errorMsg, { id: toastId });
        return;
      }
      
      const url = await getDownloadURL(fileRef);

      const updateData: Record<string, string> = {};
      if (isLogo) {
        updateData.logoUrl = url;
        updateData.photoURL = url;
        updateData.avatarUrl = url;
      } else {
        updateData.bannerUrl = url;
        updateData.coverUrl = url;
        updateData.coverImage = url;
      }

      await apiPatch("/api/v1/seller/store/profile", updateData);

      setStoreInfo(prev => prev ? ({ ...prev, ...updateData }) : null);
      toast.success(isRTL ? "تم تحديث الصورة بنجاح !" : "Photo mise à jour avec succès !", { id: toastId });
    } catch (err) {
      safeLogger.error("[Olmart]", { err: err });
      toast.error(isRTL ? "حدث خطأ أثناء الرفع." : "Échec du chargement.", { id: toastId });
    } finally {
      if (isLogo) {
        setUploadingLogo(false);
      } else {
        setUploadingBanner(false);
      }
    }
  };

  useEffect(() => {
    let isSubscribed = true;

    // Reset store, products, and errors immediately when sellerId changes
    setStoreInfo(null);
    setProducts([]);
    setTotalCount(null);
    setErrorType(null);
    setProductsError(false);

    async function loadStore() {
      if (!sellerId) {
        setLoading(false);
        return;
      }
      setLoading(true);

      let fetchedShop: PublicStoreInfo | null = null;

      try {
        let initialProductsFromShop: Product[] | null = null;

        try {
          const storedToken = getStoredVipToken(sellerId);
          const urlParams = new URLSearchParams(window.location.search);
          const isPreviewDraft = urlParams.get("preview") === "draft";
          const queryParts: string[] = [];
          if (storedToken) queryParts.push(`vipToken=${encodeURIComponent(storedToken)}`);
          if (isPreviewDraft) queryParts.push("preview=draft");
          const querySuffix = queryParts.length > 0 ? `?${queryParts.join("&")}` : "";
          const res = await apiGet<PublicShopResponse & { products?: Product[]; isVipLocked?: boolean }>(
            `/api/v1/public/shops/${encodeURIComponent(sellerId)}${querySuffix}`
          );
          
          if (!isSubscribed) return;

          if (res && res.success && res.shop) {
            const shop = res.shop as PublicStoreInfo & {
              canonicalSlug?: string;
              redirectToSlug?: string;
              hasPaidStudioSubscription?: boolean;
              isVipLocked?: boolean;
              publishedLayout?: StoreLayoutVersion | null;
              activeCoupons?: unknown[];
              trustMetrics?: unknown;
            };

            const currentPathPrefix = window.location.pathname.startsWith("/shop/") ? "/shop" : "/store";
            if (shop.redirectToSlug) {
              navigateRef.current(`${currentPathPrefix}/${shop.redirectToSlug}${window.location.search}`, { replace: true });
              return;
            }

            fetchedShop = shop;
            setStoreInfo(shop);
            const locked = Boolean(res.isVipLocked || shop.isVipLocked);
            setIsVipLocked(locked);

            if (locked) {
              setPublishedLayout(null);
              setProducts([]);
              setTotalCount(0);
              return;
            }

            const hasPaidStudio = Boolean(shop.hasPaidStudioSubscription);
            const pubPuckContent = (shop.publishedLayout?.puckData as { content?: unknown[] } | undefined)?.content;
            const hasStudioContent = Boolean(
              shop.publishedLayout &&
              ((Array.isArray(shop.publishedLayout.sections) && shop.publishedLayout.sections.length > 0) ||
                (Array.isArray(pubPuckContent) && pubPuckContent.length > 0))
            );
            const validStudioLayout: StoreLayoutVersion | null =
              hasStudioContent && (isPreviewDraft || hasPaidStudio)
                ? shop.publishedLayout!
                : isPreviewDraft
                ? {
                    versionNumber: 1,
                    status: "draft",
                    updatedAt: new Date().toISOString(),
                    sections: buildFiveActsHomeLayout(
                      shop.shopName || "Notre Maison",
                      shop.shopDescription || "Créations authentiques livrées sur les 69 wilayas.",
                      shop.bannerUrl,
                      Array.isArray(res.products) ? res.products.map((p) => p.id) : []
                    ),
                  }
                : null;

            setPublishedLayout(validStudioLayout);
            setActiveTab("home");
            setActiveCoupons(shop.activeCoupons || []);
            setTrustMetrics(shop.trustMetrics || null);
            setErrorType(null);
            setEditForm({
              shopName: shop.shopName || '',
              shopDescription: shop.shopDescription || '',
              wilaya: shop.wilaya || '',
              legalStatus: shop.legalStatus || '',
              avgPreparationTime: shop.avgPreparationTime || '',
              returnPolicy: shop.returnPolicy || ''
            });

            if (Array.isArray(res.products)) {
              initialProductsFromShop = res.products;
            }
          } else {
            setStoreInfo(null);
            setProducts([]);
            setTotalCount(0);
            setErrorType("serverError");
            return;
          }
        } catch (error: unknown) {
          if (!isSubscribed) return;
          setStoreInfo(null);
          setProducts([]);
          setTotalCount(0);

          const apiErr = error as ApiError;
          if (apiErr && apiErr.status === 404) {
            setErrorType("notFound");
            safeLogger.info(`[StoreProfile] Boutique indisponible (404) pour le vendeur: ${sellerId}`);
          } else {
            setErrorType("serverError");
            safeLogger.error("Error loading store profile:", { err: error });
            toast.error(isRTL ? "تعذر تحميل المتجر حالياً" : "Impossible de charger la boutique actuellement.");
          }
          return;
        }

        // Load seller products using the resolved seller UID (never the slug)
        if (fetchedShop && isSubscribed) {
          const resolvedSellerId = fetchedShop.sellerId || fetchedShop.id || sellerId;
          const storedToken = getStoredVipToken(sellerId) || getStoredVipToken(resolvedSellerId);
          const vipQuery = storedToken ? `?vipToken=${encodeURIComponent(storedToken)}` : "";

          if (initialProductsFromShop && initialProductsFromShop.length > 0) {
            setProducts(initialProductsFromShop);
            setTotalCount(initialProductsFromShop.length);
            setProductsError(false);
          } else {
            try {
              const prodRes = await apiGet<{ success: boolean; products: Product[]; count?: number }>(
                `/api/v1/public/shops/${encodeURIComponent(resolvedSellerId)}/products${vipQuery}`
              );
              if (isSubscribed && prodRes && Array.isArray(prodRes.products)) {
                setProducts(prodRes.products);
                setTotalCount(typeof prodRes.count === "number" ? prodRes.count : prodRes.products.length);
                setProductsError(false);
              } else {
                throw new Error("Invalid products response");
              }
            } catch {
              try {
                const productsQuery = query(
                  collection(db, 'products'),
                  where('sellerId', '==', resolvedSellerId)
                );
                const productsSnap = await getDocs(productsQuery);

                if (isSubscribed) {
                  const publishableStatuses = new Set(['active', 'approved', 'published']);
                  const prods = productsSnap.docs
                    .map(docSnap => ({
                      id: docSnap.id,
                      ...docSnap.data()
                    }) as Product)
                    .filter(p => publishableStatuses.has(String(p.status || '').toLowerCase().trim()));
                  
                  setProducts(prods);
                  setTotalCount(prods.length);
                  setProductsError(false);
                }
              } catch (prodErr) {
                if (isSubscribed) {
                  safeLogger.error("Error loading store products:", { err: prodErr });
                  setProducts([]);
                  setTotalCount(0);
                  setProductsError(true);
                }
              }
            }
          }
        }
      } finally {
        if (isSubscribed) setLoading(false);
      }
    }

    loadStore();

    return () => {
      isSubscribed = false;
    };
  }, [sellerId, reloadTrigger, isRTL]);

  const resolvedTargetSellerId = storeInfo?.sellerId || storeInfo?.id || sellerId;

  useEffect(() => {
    async function checkFollow() {
      if (!currentUser || !resolvedTargetSellerId) return;
      try {
        const following = await checkStoreFollowStatus(resolvedTargetSellerId, currentUser.uid);
        setIsFollowing(following);
      } catch (err) {
        safeLogger.error("Follow status check error:", { err: err });
      }
    }
    checkFollow();
  }, [currentUser, resolvedTargetSellerId]);

  const handleFollowToggle = async () => {
    if (!currentUser) {
      toast.error(isRTL ? "يرجى تسجيل الدخول لمتابعة هذا البائع." : "Veuillez vous connecter pour suivre ce vendeur.");
      navigate('/login');
      return;
    }

    if (!resolvedTargetSellerId) return;

    if (isFollowing) {
      setShowConfirm(true);
      return;
    }

    await executeFollowAction(true);
  };

  const executeFollowAction = async (followState: boolean) => {
    if (!currentUser || !resolvedTargetSellerId) return;

    setFollowLoading(true);
    const toastId = toast.loading(
      followState 
        ? (isRTL ? "جاري المتابعة..." : "Abonnement en cours...") 
        : (isRTL ? "جاري إلغاء المتابعة..." : "Désabonnement en cours...")
    );

    try {
      await toggleStoreFollow(resolvedTargetSellerId, currentUser.uid, followState, {
        name: storeInfo?.shopName || storeInfo?.displayName || "Boutique",
        logo: storeInfo?.logoUrl || null,
        location: storeInfo?.wilaya || "Algérie"
      });

      setIsFollowing(followState);
      setStoreInfo(prev => {
        if (!prev) return null;
        const currentCount = prev.followersCount || 0;
        return {
          ...prev,
          followersCount: followState ? currentCount + 1 : Math.max(0, currentCount - 1)
        };
      });

      toast.success(
        followState 
          ? (isRTL ? "أنت الآن تتابع هذا البائع !" : "Vous suivez maintenant ce vendeur !") 
          : (isRTL ? "تم إلغاء المتابعة بنجاح." : "Désabonné avec succès."),
        { id: toastId }
      );
    } catch (err) {
      safeLogger.error("Toggle follow error:", { err: err });
      toast.error(isRTL ? "حدث خطأ أثناء تنفيذ العملية." : "Échec de l'action de suivi.", { id: toastId });
    } finally {
      setFollowLoading(false);
      setShowConfirm(false);
    }
  };

  const handleSaveAbout = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!sellerId) return;

    setSavingAbout(true);
    const toastId = toast.loading(isRTL ? "جاري حفظ التغييرات..." : "Enregistrement...");

    try {
      const updates = {
        shopName: editForm.shopName,
        shopDescription: editForm.shopDescription,
        wilaya: editForm.wilaya,
        legalStatus: editForm.legalStatus,
        avgPreparationTime: editForm.avgPreparationTime,
        returnPolicy: editForm.returnPolicy,
        displayName: editForm.shopName,
        description: editForm.shopDescription
      };

      await apiPatch("/api/v1/seller/store/profile", updates);

      setStoreInfo(prev => prev ? ({ ...prev, ...updates }) : null);
      setIsEditingAbout(false);
      toast.success(isRTL ? "تم تحديث معلومات المتجر بنجاح !" : "Informations de la boutique mises à jour !", { id: toastId });
    } catch (err) {
      safeLogger.error("[Olmart]", { err: err });
      toast.error(isRTL ? "حدث خطأ أثناء الحفظ." : "Erreur d'enregistrement.", { id: toastId });
    } finally {
      setSavingAbout(false);
    }
  };

  const submitVipPassword = async (password: string) => {
    if (!sellerId || !password.trim()) return;
    setVipSubmitting(true);
    setVipError(null);
    const res = await verifyAndStoreVipAccess(sellerId, password, [storeInfo?.sellerId, storeInfo?.shopSlug]);
    setVipSubmitting(false);
    if (res.granted) {
      setIsVipLocked(false);
      reloadStore();
    } else {
      setVipError(res.error || "Code d'accès VIP invalide.");
    }
  };

  return {
    sellerId,
    navigate,
    t,
    isRTL,
    d,
    storeInfo,
    publishedLayout,
    activeCoupons,
    trustMetrics,
    products,
    loading,
    isVipLocked,
    vipError,
    vipSubmitting,
    submitVipPassword,
    errorType,
    productsError,
    reloadStore,
    currentUser,
    isFollowing,
    followLoading,
    showConfirm,
    setShowConfirm,
    displayLimit,
    setDisplayLimit,
    totalCount,
    LOAD_MORE_LIMIT,
    isEditingAbout,
    setIsEditingAbout,
    savingAbout,
    editForm,
    setEditForm,
    uploadingLogo,
    uploadingBanner,
    isOwner,
    adjustingImage,
    setAdjustingImage,
    activeTab,
    setActiveTab,
    searchQuery,
    setSearchQuery,
    selectedCategory,
    setSelectedCategory,
    handleLogoFileSelect,
    handleBannerFileSelect,
    handleSaveAdjustedImage,
    handleFollowToggle,
    executeFollowAction,
    handleSaveAbout
  };
}
