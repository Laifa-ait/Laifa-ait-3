import React, { useEffect, useState } from "react";
import { Menu, Search, ShoppingBag, Truck, ShieldCheck, MessageCircle, AlertTriangle, Store, Clock, X } from "lucide-react";
import { CustomPageTheme, SellerStoreConfig, StoreNavMenuLink } from "../../domains/seller/customPage.types";
import { useOptionalCart } from "../../context/CartContext";
import { useOptionalUI } from "../../context/UIContext";
import { readableTextColor } from "./sections/themeColorUtils";
import { safeNavigationHref } from "./sections/safeNavigationHref";
import { buildSafeWhatsAppHref } from "./sections/contactLinkUtils";
import { resolveThemeSchemeTokens } from "../../pages/Seller/StoreBuilder/constants/lockedThemePresets";

interface StoreCustomHeaderBarProps {
  storeConfig?: SellerStoreConfig | null;
  theme: CustomPageTheme;
  shopName?: string;
  isEditable?: boolean;
  disableSticky?: boolean;
  transparentOverHero?: boolean;
  hasMarqueeBelow?: boolean;
  activeView?: string;
  onSelectHeader?: () => void;
  onNavigateView?: (mode: "home" | "collection") => void;
}

const SECTION_ANCHOR_BY_TARGET: Record<string, string> = {
  contact: "contact_footer", faq: "faq_accordion", delivery: "delivery_info", returns: "return_policy",
};

export const StoreCustomHeaderBar: React.FC<StoreCustomHeaderBarProps> = ({
  storeConfig, theme, shopName = "Ma Boutique", isEditable = false,
  disableSticky = false, transparentOverHero = false, hasMarqueeBelow = false,
  activeView = "home", onSelectHeader, onNavigateView,
}) => {
  const cartContext = useOptionalCart();
  const uiContext = useOptionalUI();
  const [announcementDismissed, setAnnouncementDismissed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [logoFailed, setLogoFailed] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  useEffect(() => { setLogoFailed(false); }, [storeConfig?.logoUrl]);

  useEffect(() => {
    if (!transparentOverHero || isEditable || typeof window === "undefined") {
      setIsScrolled(false);
      return;
    }
    const handleScroll = () => setIsScrolled(window.scrollY > 40);
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, [transparentOverHero, isEditable]);

  const announcement = storeConfig?.announcementBar;
  const headerCfg = storeConfig?.headerConfig;
  const commerce = storeConfig?.commerceConfig;
  const storeStatus = storeConfig?.storeStatus;
  const displayShopName = storeConfig?.shopName || shopName;
  const layout = headerCfg?.layout || "left";
  const isSticky = !disableSticky && (headerCfg?.sticky ?? true);
  const isTransparentTop = Boolean(transparentOverHero && !isEditable && !isScrolled);
  const showSearch = headerCfg?.showSearch ?? true;
  const showTrustBar =
    headerCfg?.showTrustBar === true
      ? true
      : headerCfg?.showTrustBar === false
      ? false
      : !hasMarqueeBelow && !isTransparentTop;

  const primaryColor = theme.primaryColor || "var(--store-primary, #141414)";
  const secondaryColor = theme.secondaryColor || "var(--store-secondary, #141414)";
  const surfaceColor = theme.surfaceColor || "var(--store-surface, #FFFFFF)";
  const canvasColor = theme.canvasColor || "var(--store-canvas, #FAF9F6)";
  const darkScheme = resolveThemeSchemeTokens(theme, "dark");
  const sandScheme = resolveThemeSchemeTokens(theme, "sand");
  const isCustomSand =
    Boolean(announcement?.bgColor) &&
    (announcement!.bgColor!.toLowerCase() === sandScheme.bg.toLowerCase() ||
      announcement!.bgColor!.toLowerCase() === "#efeae1");
  const announcementBg = isCustomSand ? sandScheme.bg : darkScheme.bg;
  const announcementText = isCustomSand ? sandScheme.ink : readableTextColor(announcementBg);
  const effectiveTextColor = isTransparentTop ? "#FFFFFF" : secondaryColor;

  const itemCount = cartContext?.cart ? cartContext.cart.reduce((acc, item) => acc + (item.quantity || 1), 0) : 0;
  const publishedCustomPages = (storeConfig?.customPages || []).filter((cp) => cp.isPublished !== false && !cp.isHome);
  const unpublishedPageSlugs = new Set(
    (storeConfig?.customPages || []).filter((cp) => cp.isPublished === false).map((cp) => cp.slug)
  );
  const baseNavLinks: StoreNavMenuLink[] =
    headerCfg?.navLinks && headerCfg.navLinks.length > 0
      ? headerCfg.navLinks.filter((l) => l.target !== "page" || !l.pageSlug || !unpublishedPageSlugs.has(l.pageSlug))
      : [
          { id: "nav-home", label: "Accueil", target: "home" },
          { id: "nav-cat", label: "Catalogue", target: "collection" },
          { id: "nav-about", label: "À propos", target: "about" },
        ];
  const existingPageSlugs = new Set(baseNavLinks.filter((l) => l.target === "page" && l.pageSlug).map((l) => l.pageSlug));
  const navLinks: StoreNavMenuLink[] = [
    ...baseNavLinks,
    ...publishedCustomPages
      .filter((cp) => !existingPageSlugs.has(cp.slug))
      .map((cp) => ({ id: `nav-cp-${cp.id}`, label: cp.title, target: "page" as const, pageSlug: cp.slug })),
  ];
  const safeLogoUrl = safeNavigationHref(storeConfig?.logoUrl);
  const rawPrepTime = commerce?.preparationTimeHours;
  const prepTimeLabel =
    rawPrepTime !== undefined && rawPrepTime !== null && String(rawPrepTime).trim() !== ""
      ? String(rawPrepTime).trim().toLowerCase().endsWith("h")
        ? String(rawPrepTime).trim()
        : `${String(rawPrepTime).trim()}h`
      : "";

  const isNavLinkActive = (link: StoreNavMenuLink): boolean => {
    if (link.target === "home") return activeView === "home";
    if (link.target === "collection") return activeView === "collection" || activeView === "products";
    if (link.target === "about") return activeView === "about";
    if (link.target === "page" && link.pageSlug) return activeView === `page:${link.pageSlug}`;
    return false;
  };

  const handleNavClick = (link: StoreNavMenuLink, e: React.MouseEvent) => {
    e.stopPropagation();
    setMobileMenuOpen(false);
    if (link.target === "collection") {
      onNavigateView?.("collection");
      window.dispatchEvent(new CustomEvent("studio:navigate-page", { detail: { viewMode: "collection" } }));
      return;
    }
    if (link.target === "about") {
      window.dispatchEvent(new CustomEvent("studio:navigate-page", { detail: { viewMode: "about" } }));
      return;
    }
    if (link.target === "page" && link.pageSlug) {
      const targetPage = (storeConfig?.customPages || []).find((cp) => cp.slug === link.pageSlug);
      if (targetPage) {
        window.dispatchEvent(new CustomEvent("studio:navigate-page", { detail: { viewMode: "custom-page", customPage: targetPage } }));
        return;
      }
    }
    if (link.target === "url" && link.url && !isEditable) {
      const safeUrl = safeNavigationHref(link.url);
      if (safeUrl) window.location.assign(safeUrl);
      return;
    }
    onNavigateView?.("home");
    window.dispatchEvent(new CustomEvent("studio:navigate-page", {
      detail: { viewMode: "home", scrollToSectionType: SECTION_ANCHOR_BY_TARGET[link.target] },
    }));
  };

  const handleHeaderSurfaceClick = () => {
    if (!isEditable) return;
    if (onSelectHeader) onSelectHeader();
    else window.dispatchEvent(new CustomEvent("studio:select-nav-mode", { detail: { mode: "header" } }));
  };

  const headerPositionClass = transparentOverHero && !isEditable
    ? isScrolled
      ? "fixed top-0 inset-x-0 z-40 backdrop-blur-md border-b border-black/10 shadow-xs"
      : "absolute top-0 inset-x-0 z-30 border-b border-transparent bg-gradient-to-b from-black/50 via-black/20 to-transparent"
    : `border-b border-black/10 ${isSticky ? "sticky top-0 z-30 backdrop-blur-md" : ""}`;

  return (
    <header
      onClick={handleHeaderSurfaceClick}
      onKeyDown={isEditable ? (e) => { if (e.target === e.currentTarget && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); handleHeaderSurfaceClick(); } } : undefined}
      tabIndex={isEditable ? 0 : undefined}
      aria-label={isEditable ? "Éditer l'en-tête de la boutique" : undefined}
      data-testid="store-custom-header-bar"
      style={{
        backgroundColor: isTransparentTop ? "transparent" : surfaceColor,
        color: effectiveTextColor,
        fontFamily: theme.bodyFontFamily || theme.fontFamily || "var(--store-font-body, inherit)",
      }}
      className={`w-full select-none transition-[background-color,color,border-color,box-shadow] duration-200 ${headerPositionClass} ${isEditable ? "cursor-pointer hover:ring-1 hover:ring-slate-900/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--studio-focus,#2563EB)]" : ""}`}
    >
      {storeStatus && storeStatus.mode !== "open" && (
        <div className="px-4 py-1.5 bg-amber-50 border-b border-amber-200 text-amber-900 text-[11px] font-semibold flex items-center justify-center gap-2 text-center">
          <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
          <span className="truncate">
            {storeStatus.mode === "vacation" ? "Mode Vacances actif : " : "Mode Pré-lancement : "}
            {storeStatus.vacationMessage || "Commandes temporairement suspendues."}
          </span>
        </div>
      )}

      {(announcement?.enabled ?? true) && !announcementDismissed && (
        <div
          data-testid="header-announcement-bar"
          className="h-8 px-4 text-[11px] font-medium text-center tracking-wide flex items-center justify-center gap-2 relative"
          style={{ backgroundColor: announcementBg, color: announcementText }}
        >
          <span className="truncate max-w-[85%]">
            {announcement?.text || "Livraison rapide 69 Wilayas • Paiement à la livraison (COD)"}
          </span>
          {announcement?.dismissible && !isEditable && (
            <button
              type="button" onClick={(e) => { e.stopPropagation(); setAnnouncementDismissed(true); }}
              className="absolute end-2 min-w-[32px] min-h-[32px] flex items-center justify-center rounded-full hover:bg-white/10 transition-colors cursor-pointer" aria-label="Fermer l'annonce"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      )}

      <div className={`max-w-7xl mx-auto h-14 @3xl/store:h-16 px-2 @3xl/store:px-6 flex items-center justify-between gap-2 ${layout === "center" ? "@3xl/store:grid @3xl/store:grid-cols-3" : ""}`}>
        <div className={`flex items-center gap-1 min-w-0 ${layout === "center" ? "@3xl/store:order-2 @3xl/store:justify-center" : ""}`}>
          {layout !== "minimal" && (
            <button
              type="button"
              data-testid="header-mobile-menu-btn"
              aria-label="Ouvrir le menu"
              aria-expanded={mobileMenuOpen}
              onClick={(e) => { e.stopPropagation(); setMobileMenuOpen((prev) => !prev); }}
              className="@3xl/store:hidden min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg cursor-pointer hover:bg-black/5 shrink-0"
              style={{ color: effectiveTextColor }}
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          )}

          <button
            type="button" onClick={(e) => handleNavClick({ id: "logo-home", label: "Accueil", target: "home" }, e)}
            className="flex items-center gap-2 text-start cursor-pointer min-h-[44px] min-w-0 pe-2"
          >
            {safeLogoUrl && !logoFailed ? (
              <img src={safeLogoUrl} alt={displayShopName} referrerPolicy="no-referrer" onError={() => setLogoFailed(true)} className="w-8 h-8 rounded-sm object-cover border border-black/10 shrink-0 bg-neutral-100" />
            ) : (
              <div className="w-8 h-8 rounded-sm flex items-center justify-center font-semibold text-[12px] tracking-tight shrink-0" style={{ backgroundColor: isTransparentTop ? "rgba(255,255,255,0.18)" : primaryColor, color: isTransparentTop ? "#FFFFFF" : readableTextColor(primaryColor) }}>
                {displayShopName.trim() ? displayShopName.trim().split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase() || "").join("") : <Store className="w-4 h-4" />}
              </div>
            )}
            <span
              style={{ color: effectiveTextColor, fontFamily: theme.headingFontFamily || theme.fontFamily || "var(--store-font-heading, inherit)" }}
              className="text-[16px] @3xl/store:text-[19px] font-medium tracking-tight rtl:tracking-normal leading-none truncate"
            >
              {displayShopName}
            </span>
          </button>
        </div>

        {layout !== "minimal" && (
          <nav aria-label="Navigation de la boutique" className={`hidden @3xl/store:flex items-center gap-6 text-[13px] font-medium shrink-0 ${layout === "center" ? "@3xl/store:order-1 @3xl/store:justify-start" : ""}`}>
            {navLinks.map((link) => {
              const isActive = !isEditable && isNavLinkActive(link);
              return (
                <button
                  key={link.id}
                  type="button"
                  data-testid={link.target === "page" && link.pageSlug ? `header-nav-page-${link.pageSlug}` : `header-nav-${link.target}`}
                  aria-current={isActive ? "page" : undefined}
                  onClick={(e) => handleNavClick(link, e)}
                  style={{ color: effectiveTextColor, borderBottomColor: isActive ? (isTransparentTop ? "#FFFFFF" : primaryColor) : "transparent" }}
                  className={`py-1.5 border-b transition-opacity cursor-pointer whitespace-nowrap ${isActive ? "opacity-100" : "opacity-75 hover:opacity-100"}`}
                >{link.label}</button>
              );
            })}
          </nav>
        )}

        <div className={`flex items-center gap-0.5 @3xl/store:gap-1.5 shrink-0 ${layout === "center" ? "@3xl/store:order-3 @3xl/store:justify-end" : ""}`}>
          {showSearch && (
            <button
              type="button"
              aria-label="Rechercher dans le catalogue"
              onClick={(e) => handleNavClick({ id: "search-cat", label: "Catalogue", target: "collection" }, e)}
              className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg cursor-pointer hover:bg-black/5 transition-opacity"
              style={{ color: effectiveTextColor }}
            >
              <Search className="w-5 h-5" />
            </button>
          )}
          {commerce?.whatsappOrderEnabled && (() => {
            const waHref = buildSafeWhatsAppHref(commerce.whatsappNumber);
            if (!waHref) return null;
            return (
              <a
                href={waHref}
                target="_blank"
                rel="noopener noreferrer"
                data-testid="header-whatsapp-link"
                aria-label="Commander sur WhatsApp"
                title={commerce.whatsappNumber || "Commande directe WhatsApp"}
                onClick={(e) => { if (isEditable) e.preventDefault(); e.stopPropagation(); }}
                style={{ color: effectiveTextColor }}
                className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] rounded-lg hover:bg-black/5 opacity-85 hover:opacity-100 transition-opacity"
              >
                <MessageCircle className="w-5 h-5" />
              </a>
            );
          })()}
          <button
            type="button" data-testid="header-cart-btn"
            aria-label="Panier d'achat"
            onClick={(e) => { if (!isEditable) { e.stopPropagation(); uiContext?.setIsCartOpen(true); } }}
            className="relative min-w-[44px] min-h-[44px] @3xl/store:px-3 flex items-center justify-center gap-1.5 cursor-pointer transition-opacity hover:opacity-80"
            style={{ color: effectiveTextColor }}
          >
            <ShoppingBag className="w-5 h-5" />
            <span className="hidden @3xl/store:inline text-[13px] font-medium">Panier</span>
            {itemCount > 0 && (
              <span
                className="min-w-[18px] h-[18px] px-1 text-[10px] font-semibold rounded-full flex items-center justify-center tabular-nums"
                style={{
                  backgroundColor: isTransparentTop ? "#FFFFFF" : primaryColor,
                  color: isTransparentTop ? "#141414" : readableTextColor(primaryColor),
                }}
              >
                {itemCount > 99 ? "99+" : itemCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {mobileMenuOpen && layout !== "minimal" && (
        <nav
          aria-label="Menu mobile"
          data-testid="header-mobile-drawer"
          className="@3xl/store:hidden border-t border-black/10 px-4 py-2 flex flex-col"
          style={{ backgroundColor: surfaceColor, color: secondaryColor }}
        >
          {navLinks.map((link) => (
            <button
              key={link.id}
              type="button"
              onClick={(e) => handleNavClick(link, e)}
              className="min-h-[44px] text-start text-[14px] font-medium border-b border-black/[0.06] last:border-b-0 cursor-pointer"
            >
              {link.label}
            </button>
          ))}
        </nav>
      )}

      {showTrustBar && (
        <div style={{ backgroundColor: canvasColor, color: secondaryColor }} className="hidden @3xl/store:flex px-4 py-1.5 border-t border-black/[0.06] flex-wrap items-center justify-center gap-x-5 gap-y-1 text-[11px] font-normal opacity-80">
          {(commerce?.codEnabled ?? true) && (
            <span className="inline-flex items-center gap-1.5"><ShieldCheck className="w-3.5 h-3.5 opacity-75" />Paiement à la livraison</span>
          )}
          {typeof commerce?.freeShippingThresholdDZD === "number" && commerce.freeShippingThresholdDZD > 0 && (
            <span className="inline-flex items-center gap-1.5 tabular-nums"><Truck className="w-3.5 h-3.5 opacity-75" />Livraison offerte dès {commerce.freeShippingThresholdDZD.toLocaleString("fr-DZ")} DA</span>
          )}
          {prepTimeLabel && (
            <span className="inline-flex items-center gap-1.5 tabular-nums"><Clock className="w-3.5 h-3.5 opacity-75" />Préparation {prepTimeLabel}</span>
          )}
        </div>
      )}
    </header>
  );
};
