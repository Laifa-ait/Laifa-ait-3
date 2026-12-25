import React, { ReactNode, Suspense, useState, useEffect, useCallback } from "react";
import { useTranslation } from "react-i18next";
import { useLocation } from "react-router-dom";
import { Navbar } from "../Navbar";
import { Footer } from "../Footer";
import { MobileBottomNav } from "../MobileBottomNav";
import { useUI } from "../../context/UIContext";
import { useAuth } from "../../context/AuthContext";
import { useComparatorStore } from "../../store/useComparatorStore";
import { apiPost } from "../../lib/api";
import { WifiOff } from "lucide-react";
import { useOnlineStatus } from "../../hooks/useOnlineStatus";
import { lazyWithRetry } from "../../utils/lazyWithRetry";
import { safeLogger } from "../../utils/logger";

const ArtisanMobileBottomNav = lazyWithRetry(() => import("../artisans/ArtisanMobileBottomNav"), "ArtisanMobileBottomNav", { fallbackToNull: true });
const OlmaAutoNavbar = lazyWithRetry(() => import("../Auto/OlmaAutoNavbar"), "OlmaAutoNavbar", { fallbackToNull: true });
const OlmaAutoBottomNav = lazyWithRetry(() => import("../Auto/OlmaAutoBottomNav"), "OlmaAutoBottomNav", { fallbackToNull: true });
const CartDrawer = lazyWithRetry(() => import("../Cart/CartDrawer"), "CartDrawer", { fallbackToNull: true });
const WishlistDrawer = lazyWithRetry(() => import("../Wishlist/WishlistDrawer"), "WishlistDrawer", { fallbackToNull: true });
const ComparatorDrawer = lazyWithRetry(() => import("../Comparator/ComparatorDrawer"), "ComparatorDrawer", { fallbackToNull: true });
const MobileMenu = lazyWithRetry(() => import("./MobileMenu"), "MobileMenu", { fallbackToNull: true });
const RecentlyViewedDrawer = lazyWithRetry(() => import("../RecentlyViewed/RecentlyViewedDrawer"), "RecentlyViewedDrawer", { fallbackToNull: true });
const VerificationModal = lazyWithRetry(() => import("../Auth/VerificationModal"), "VerificationModal", { fallbackToNull: true });
const AuthModal = lazyWithRetry(() => import("../Auth/AuthModal"), "AuthModal", { fallbackToNull: true });
const GoogleAccountMenu = lazyWithRetry(() => import("../Buyer/GoogleAccountMenu"), "GoogleAccountMenu", { fallbackToNull: true });

interface LayoutProps {
  children: ReactNode;
}

const BOTTOM_NAV_HIDDEN_ROUTES = [
  "/checkout", "/bricolage", "/artisans", "/services/bricolage", "/immo",
  "/olma-immo", "/store", "/boutique", "/shop/", "/shops", "/auto", "/dashboard/seller/auto",
];

export const Layout: React.FC<LayoutProps> = ({ children }) => {
  const { i18n } = useTranslation();
  const location = useLocation();
  const isOnline = useOnlineStatus();
  const {
    isCartOpen,
    setIsCartOpen,
    isWishlistOpen,
    setIsWishlistOpen,
    isMobileMenuOpen,
    isRecentlyViewedOpen,
    isAccountMenuOpen,
    setIsAccountMenuOpen,
  } = useUI();
  const hasComparatorItems = useComparatorStore((state) => state.products.length > 0);
  const { currentUser } = useAuth();
  const [isVerificationModalOpen, setIsVerificationModalOpen] = useState(false);
  const [verificationMethod, setVerificationMethod] = useState<"email" | "sms">("email");
  const [isAuthModalMounted, setIsAuthModalMounted] = useState(false);
  const [isMobileMenuMounted, setIsMobileMenuMounted] = useState(false);

  // Mount AuthModal chunk strictly on demand when auth:openModal is fired
  useEffect(() => {
    const handleOpenAuth = () => setIsAuthModalMounted(true);
    window.addEventListener("auth:openModal", handleOpenAuth);
    return () => window.removeEventListener("auth:openModal", handleOpenAuth);
  }, []);

  // Once mobile menu is opened at least once, keep it mounted for smooth close animations
  useEffect(() => {
    if (isMobileMenuOpen && !isMobileMenuMounted) {
      setIsMobileMenuMounted(true);
    }
  }, [isMobileMenuOpen, isMobileMenuMounted]);

  const openVerification = useCallback(async () => {
    if (!currentUser) return;
    try {
      const data = await apiPost<{ method?: "email" | "sms" }>("/api/v1/auth/2fa/send-code", {});
      setVerificationMethod(data?.method || "email");
      setIsVerificationModalOpen(true);
    } catch (e) {
      safeLogger.error("Failed to start verification", { err: e });
    }
  }, [currentUser]);

  useEffect(() => {
    const handleOpen2FA = () => {
      openVerification();
    };
    window.addEventListener("open-2fa-modal", handleOpen2FA);
    return () => window.removeEventListener("open-2fa-modal", handleOpen2FA);
  }, [openVerification]);

  const path = location.pathname;
  const isDashboard = path.startsWith("/dashboard/admin") || path.startsWith("/dashboard/seller");
  const isAuthPage =
    path === "/auth" ||
    path === "/forgot-password" ||
    path === "/verify-email" ||
    path === "/onboarding";
  const isHomepage = path === "/";
  const isPremiumCollection = path.includes("/collection/");
  const isCheckoutPage = path === "/checkout";
  const isBricolagePage =
    path.startsWith("/bricolage") ||
    path.startsWith("/artisans") ||
    path.startsWith("/services/bricolage");
  const isImmoPage = path.startsWith("/immo") || path.startsWith("/olma-immo");
  const isShopStorePage = path.startsWith("/shop/") && path !== "/shop";
  const isShopsDirectoryPage = path === "/shops" || path.startsWith("/shops/");
  const isStorePage =
    path.startsWith("/store") || path.startsWith("/boutique") || isShopStorePage;
  const isAutoPage = path.startsWith("/auto") || path.startsWith("/dashboard/seller/auto");
  const isProductPage = path.startsWith("/product/");
  const isSettingsPage = path.startsWith("/dashboard/buyer") || path.startsWith("/settings");
  const hideNavigation = isDashboard || isAuthPage || isSettingsPage;
  const showStandardChrome =
    !isPremiumCollection &&
    !isCheckoutPage &&
    !isBricolagePage &&
    !isImmoPage &&
    !isStorePage &&
    !isAutoPage &&
    !isShopsDirectoryPage;
  const dir = i18n.language === "ar" ? "rtl" : "ltr";

  if (hideNavigation) {
    return (
      <div
        className={`min-h-screen w-full font-sans selection:bg-[#D91E49]/15 selection:text-[#1F2937] text-[#1F2937] ${dir}`}
        dir={dir}
      >
        {children}
        <Suspense fallback={null}>
          {isAuthModalMounted && <AuthModal initialOpen />}
          {isAccountMenuOpen && (
            <GoogleAccountMenu
              isOpen={isAccountMenuOpen}
              onClose={() => setIsAccountMenuOpen(false)}
            />
          )}
          {isVerificationModalOpen && (
            <VerificationModal
              isOpen={isVerificationModalOpen}
              onClose={() => setIsVerificationModalOpen(false)}
              method={verificationMethod}
            />
          )}
        </Suspense>
      </div>
    );
  }

  return (
    <div
      className={`min-h-screen overflow-x-clip w-full max-w-full bg-[#F6F8FB] text-[#1F2937] font-sans selection:bg-[#D91E49]/15 selection:text-[#1F2937] ${dir}`}
      dir={dir}
    >
      {!isImmoPage && !isAutoPage && (
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:start-4 z-[9999] bg-white text-[#1F2937] px-4 py-2 font-medium rounded-lg shadow-[0_8px_20px_rgba(31,41,55,0.08)] border border-[#E5E9F0] outline-none focus:ring-2 focus:ring-[#D91E49]"
        >
          Aller au contenu principal
        </a>
      )}

      {showStandardChrome && <Navbar />}
      {isAutoPage && (
        <Suspense fallback={null}>
          <OlmaAutoNavbar />
        </Suspense>
      )}

      {isImmoPage || isStorePage || isAutoPage || isShopsDirectoryPage ? (
        <div
          id="main-content"
          className={`min-h-screen relative ${isAutoPage ? "pb-20 md:pb-0" : ""}`}
        >
          {children}
        </div>
      ) : (
        <main
          id="main-content"
          className={`min-h-[calc(100vh-200px)] relative ${isBricolagePage ? "pb-16 md:pb-0" : isProductPage ? "pb-20 md:pb-8" : ""}`}
        >
          {children}
        </main>
      )}

      {isBricolagePage && (
        <Suspense fallback={null}>
          <ArtisanMobileBottomNav />
        </Suspense>
      )}
      {isAutoPage && (
        <Suspense fallback={null}>
          <OlmaAutoBottomNav />
        </Suspense>
      )}
      {showStandardChrome && !isProductPage && <Footer isHomepage={isHomepage} />}
      {showStandardChrome && <MobileBottomNav hideOnRoutes={BOTTOM_NAV_HIDDEN_ROUTES} />}

      {!isOnline && (
        <div className="fixed bottom-20 left-1/2 -translate-x-1/2 bg-[#1F2937] text-white px-5 py-2.5 rounded-xl z-50 flex items-center gap-2 shadow-[0_8px_20px_rgba(31,41,55,0.16)]">
          <WifiOff className="w-4 h-4" />
          <span className="text-xs sm:text-sm font-medium">Mode hors ligne</span>
        </div>
      )}

      <Suspense fallback={null}>
        {isCartOpen && <CartDrawer isOpen={isCartOpen} onClose={() => setIsCartOpen(false)} />}
        {isWishlistOpen && (
          <WishlistDrawer isOpen={isWishlistOpen} onClose={() => setIsWishlistOpen(false)} />
        )}
        {isAccountMenuOpen && (
          <GoogleAccountMenu
            isOpen={isAccountMenuOpen}
            onClose={() => setIsAccountMenuOpen(false)}
          />
        )}
        {isVerificationModalOpen && (
          <VerificationModal
            isOpen={isVerificationModalOpen}
            onClose={() => setIsVerificationModalOpen(false)}
            method={verificationMethod}
          />
        )}
        {isRecentlyViewedOpen && <RecentlyViewedDrawer />}
        {hasComparatorItems && <ComparatorDrawer />}
        {(isMobileMenuOpen || isMobileMenuMounted) && <MobileMenu />}
        {isAuthModalMounted && <AuthModal initialOpen />}
      </Suspense>
    </div>
  );
};
