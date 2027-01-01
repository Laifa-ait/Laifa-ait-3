import {
  CustomPageSection,
  CustomPageTheme,
  SellerStoreConfig,
} from "../../../../domains/seller/customPage.types";
import { Product } from "../../../../domains/product/product.types";
import {
  isCatalogProductPubliclyActive,
  resolveProductFeedItems,
} from "../../../../domains/seller/studioCatalogResolver";
import { getContrastRatio } from "../../../../components/Store/sections/themeColorUtils";
import { StudioNavMode } from "../components/studio/studio.types";
import { CatalogLoadStatus } from "../hooks/studioCatalogLoader";
import { DEFAULT_MODERN_THEME } from "../constants/studioThemeDefaults";
import {
  auditLocalSectionOverrides,
  auditPuckBlocksContrast,
  collectPuckNodeTypes,
  countDistinctLatinFontFamilies,
  hasFlatConsecutiveBackgrounds,
} from "./storeContrastAuditor";

export type AuditCheckStatus = "pass" | "warn" | "fail";
export type AuditAutoFixType =
  | "add-hero"
  | "add-categories"
  | "add-products"
  | "add-trust"
  | "fix-contrast"
  | "harmonize-theme"
  | "open-seo";

export interface StoreQualityCheckResult {
  id: string;
  title: string;
  status: AuditCheckStatus;
  badgeText: string;
  summary: string;
  targetNav?: StudioNavMode;
  targetLabel?: string;
  targetSectionId?: string;
  autoFixActions?: Array<{ label: string; fixType: AuditAutoFixType }>;
}

export interface StoreQualityReport {
  overallScore: number;
  checks: StoreQualityCheckResult[];
}

export function getWcagContrastRatio(hex1: string, hex2: string): number {
  return getContrastRatio(hex1, hex2);
}

export function buildStoreQualityReport(params: {
  sections: CustomPageSection[];
  theme: CustomPageTheme;
  products: Product[];
  catalogStatus?: CatalogLoadStatus;
  storeConfig?: SellerStoreConfig | null;
  puckData?: Record<string, unknown> | null;
  shopName?: string;
  shopSlug?: string;
}): StoreQualityReport {
  const { sections, theme, products, catalogStatus = "loaded", storeConfig, puckData, shopName, shopSlug } = params;
  const visibleSections = sections.filter((s) => s.isVisible);
  let score = 0;

  // 1. Contraste WCAG 2.1 (Global + Overrides locaux + Blocs Puck)
  const canvasHex = theme.canvasColor || DEFAULT_MODERN_THEME.canvasColor;
  const textHex = theme.secondaryColor || DEFAULT_MODERN_THEME.secondaryColor;
  const primaryHex = theme.primaryColor || DEFAULT_MODERN_THEME.primaryColor;
  const textContrast = getWcagContrastRatio(canvasHex, textHex);
  const primaryContrast = getWcagContrastRatio(canvasHex, primaryHex);
  const localViolations = auditLocalSectionOverrides(visibleSections, theme);
  const puckViolations = auditPuckBlocksContrast(puckData, theme);
  const allLocalViolations = [...localViolations, ...puckViolations];
  const minContrast = Math.min(
    textContrast,
    primaryContrast,
    ...allLocalViolations.map((v) => v.ratio)
  );
  const firstBadContrastSecId = localViolations[0]?.targetId || puckViolations[0]?.targetId;
  const isPuckContrastTarget = !localViolations[0]?.targetId && Boolean(puckViolations[0]?.targetId);
  const hasGlobalContrastIssue = textContrast < 4.5 || primaryContrast < 3.0;

  let contrastStatus: AuditCheckStatus = "pass";
  let contrastBadge = `${textContrast.toFixed(1)}:1 (Conforme AA)`;
  if (hasGlobalContrastIssue || allLocalViolations.length > 0) {
    const isSevere = textContrast < 3.0 || primaryContrast < 2.2 || allLocalViolations.some((v) => v.ratio < 3.0);
    contrastStatus = isSevere ? "fail" : "warn";
    contrastBadge = isSevere
      ? `${minContrast.toFixed(1)}:1 (Échec WCAG)`
      : `${allLocalViolations.length > 0 ? `${allLocalViolations.length} surcharge(s)` : `${minContrast.toFixed(1)}:1`} (AA)`;
  } else score += 20;
  if (contrastStatus === "warn") score += 10;

  // 2. Textes Alternatifs (Alt), Liens Cassés & Médias
  let totalImages = 0, missingAltCount = 0, brokenMediaOrLinksCount = 0;
  let firstBrokenMediaSecId: string | undefined;
  const flagBroken = (id: string) => { brokenMediaOrLinksCount += 1; if (!firstBrokenMediaSecId) firstBrokenMediaSecId = id; };
  visibleSections.forEach((sec) => {
    const s = (sec.settings || {}) as Record<string, unknown>;
    if (sec.type === "hero_banner") {
      totalImages += 1;
      const cin = s.cinematicConfig as { image?: { src?: string }; button?: { targetType?: string } } | undefined;
      if (!String(s.imageUrl || s.backgroundImage || cin?.image?.src || "").trim()) flagBroken(sec.id);
      if (String(s.imageAlt || s.title || sec.title || "").trim().length < 3) missingAltCount += 1;
      const ctaLink = String(s.ctaLink || "").trim();
      const targetType = String(s.ctaTargetType || cin?.button?.targetType || "");
      const hasValidTarget = targetType === "catalog" || targetType === "category" || targetType === "product" || Boolean(ctaLink);
      if (s.showCta !== false && (!hasValidTarget || /^(javascript|vbscript):/i.test(ctaLink))) flagBroken(sec.id);
    } else if (sec.type === "promo_carousel" && Array.isArray(s.slides)) {
      (s.slides as Array<Record<string, unknown>>).forEach((slide) => {
        totalImages += 1;
        if (!String(slide.imageUrl || "").trim()) flagBroken(sec.id);
        if (!String(slide.title || slide.badge || "").trim()) missingAltCount += 1;
      });
    } else if (sec.type === "featured_categories" && Array.isArray(s.categories)) {
      (s.categories as Array<Record<string, unknown>>).forEach((cat) => { totalImages += 1; if (!String(cat.name || "").trim()) missingAltCount += 1; });
    }
  });
  const altStatus: AuditCheckStatus = brokenMediaOrLinksCount > 0 ? "fail" : missingAltCount > 0 ? "warn" : "pass";
  score += altStatus === "pass" ? 15 : altStatus === "warn" ? 8 : 0;

  // 3. Poids des Images & Médias Base64
  let inlineBase64Kb = 0;
  const walkBase64 = (val: unknown): void => {
    if (typeof val === "string") { if (val.startsWith("data:image/") && !val.startsWith("data:image/svg+xml") && val.includes(";base64,")) inlineBase64Kb += Math.round((val.length * 0.75) / 1024); return; }
    if (Array.isArray(val)) { val.forEach(walkBase64); return; }
    if (val && typeof val === "object") Object.values(val as Record<string, unknown>).forEach(walkBase64);
  };
  walkBase64(visibleSections); walkBase64(puckData); walkBase64(storeConfig?.logoUrl); walkBase64(storeConfig?.bannerUrl);
  const weightStatus: AuditCheckStatus = inlineBase64Kb > 500 ? "fail" : inlineBase64Kb > 150 ? "warn" : "pass";
  score += weightStatus === "pass" ? 15 : weightStatus === "warn" ? 8 : 0;

  // 4. Adaptation Mobile, Sections Vides, Discipline Typographique & Rythme
  const hiddenCriticalOnMobile = visibleSections.filter((sec) => ["hero_banner", "featured_products", "product_grid"].includes(sec.type) && Boolean((sec.settings as Record<string, unknown>)?.hideOnMobile)).length;
  let firstEmptySectionId: string | undefined;
  const emptySectionsCount = visibleSections.filter((sec) => {
    const s = (sec.settings || {}) as Record<string, unknown>;
    let isEmpty = false;
    if (sec.type === "featured_categories") isEmpty = !Array.isArray(s.categories) || s.categories.length === 0;
    else if (sec.type === "faq_accordion") isEmpty = !Array.isArray(s.items) || s.items.length === 0;
    else if (sec.type === "brand_story") isEmpty = !String(s.bodyText || "").trim();
    else if (catalogStatus === "loaded" && (sec.type === "featured_products" || sec.type === "new_arrivals" || sec.type === "best_sellers" || sec.type === "product_grid")) {
      const res = resolveProductFeedItems(sec.type, { selectionMode: s.selectionMode === "manual" || s.selectionMode === "auto" ? s.selectionMode : undefined, productIds: Array.isArray(s.productIds) ? (s.productIds as string[]) : undefined, filterCategoryId: typeof s.filterCategoryId === "string" ? s.filterCategoryId : undefined, maxItems: typeof s.maxItems === "number" ? s.maxItems : undefined }, products);
      isEmpty = res.items.length === 0 || res.obsoleteCategoryFilter;
    }
    if (isEmpty && !firstEmptySectionId) firstEmptySectionId = sec.id;
    return isEmpty;
  }).length;
  const emptyCustomPagesCount = (storeConfig?.customPages || []).filter((cp) => {
    const hasIds = Array.isArray(cp.sectionIds) && cp.sectionIds.length > 0;
    const cpPuck = (cp.puckData as { content?: unknown[] } | undefined)?.content;
    return (cp.isPublished ?? true) && !hasIds && !(Array.isArray(cpPuck) && cpPuck.length > 0);
  }).length;
  const bodySize = theme.bodyFontSizePx ?? 15;
  const latinFontCount = countDistinctLatinFontFamilies(theme);
  const isFlatRhythm = hasFlatConsecutiveBackgrounds(visibleSections, theme);
  const mobileStatus: AuditCheckStatus = hiddenCriticalOnMobile > 0 || emptyCustomPagesCount > 0 ? "fail" : bodySize < 13 || emptySectionsCount > 0 || latinFontCount > 2 || isFlatRhythm ? "warn" : "pass";
  score += mobileStatus === "pass" ? 15 : mobileStatus === "warn" ? 8 : 0;

  // 5. SEO & Identité
  const metaTitle = (storeConfig?.seo?.metaTitle || "").trim();
  const metaDesc = (storeConfig?.seo?.metaDescription || storeConfig?.shopDescription || "").trim();
  const effectiveSlug = (storeConfig?.shopSlug || shopSlug || "").trim();
  const pagesMissingSeo = (storeConfig?.customPages || []).filter((cp) => (cp.isPublished ?? true) && !String(cp.seoTitle || cp.title || "").trim()).length;
  const seoStatus: AuditCheckStatus = !effectiveSlug || (!metaTitle && metaDesc.length < 20) ? "fail" : metaTitle.length < 10 || metaDesc.length < 40 || pagesMissingSeo > 0 ? "warn" : "pass";
  score += seoStatus === "pass" ? 15 : seoStatus === "warn" ? 8 : 0;

  // 6. Structure E-Commerce, Catalogue, Stocks & Livraison 69 Wilayas (inclut blocs Puck purs)
  const puckNodeTypes = collectPuckNodeTypes(puckData);
  const hasHero = visibleSections.some((s) => s.type === "hero_banner" || s.type === "promo_carousel") || puckNodeTypes.has("HeroBannerBlock") || puckNodeTypes.has("PromoCarouselBlock") || (puckNodeTypes.has("AtomHeading") && puckNodeTypes.has("AtomImage"));
  const hasCategories = visibleSections.some((s) => s.type === "featured_categories") || puckNodeTypes.has("FeaturedCategoriesBlock");
  const hasProducts = visibleSections.some((s) => ["featured_products", "product_grid", "best_sellers", "new_arrivals"].includes(s.type)) || ["FeaturedProductsBlock", "ProductGridBlock", "BestSellersBlock", "NewArrivalsBlock"].some((t) => puckNodeTypes.has(t));
  const hasTrust = visibleSections.some((s) => ["delivery_info", "verified_reviews", "faq_accordion", "return_policy", "contact_footer"].includes(s.type)) || ["DeliveryInfoBlock", "VerifiedReviewsBlock", "FaqAccordionBlock", "ReturnPolicyBlock", "ContactFooterBlock", "AtomWilayaFinder"].some((t) => puckNodeTypes.has(t));
  const activeCatalogProducts = products.filter(isCatalogProductPubliclyActive);
  const inStockCount = activeCatalogProducts.filter((p) => (p.stock ?? 0) > 0).length;
  const outOfStockCount = activeCatalogProducts.filter((p) => (p.stock ?? 0) <= 0).length;
  const missingArchFixes: Array<{ label: string; fixType: AuditAutoFixType }> = [];
  if (!hasHero) missingArchFixes.push({ label: "Ajouter Bannière Hero", fixType: "add-hero" });
  if (!hasCategories) missingArchFixes.push({ label: "Ajouter Rayons", fixType: "add-categories" });
  if (!hasProducts) missingArchFixes.push({ label: "Ajouter Grille Produits", fixType: "add-products" });
  if (!hasTrust) missingArchFixes.push({ label: "Ajouter Livraison 69 Wilayas", fixType: "add-trust" });
  const isCatalogUnverified = catalogStatus === "error";
  const archStatus: AuditCheckStatus = !hasProducts || !hasHero ? "fail" : isCatalogUnverified || missingArchFixes.length > 0 || (activeCatalogProducts.length > 0 && inStockCount === 0) ? "warn" : "pass";
  score += archStatus === "pass" ? 20 : archStatus === "warn" ? 12 : hasHero || hasProducts ? 6 : 0;

  return {
    overallScore: Math.min(100, Math.max(0, score)),
    checks: [
      {
        id: "contrast", title: "Contraste Visuel WCAG 2.1 (Global, Sections & Blocs)", status: contrastStatus, badgeText: contrastBadge,
        summary: contrastStatus === "pass"
          ? `Texte (${textHex}) sur fond (${canvasHex}) : ${textContrast.toFixed(1)}:1 • Primaire (${primaryHex}) : ${primaryContrast.toFixed(1)}:1.`
          : allLocalViolations.length > 0
            ? `Surcharge illisible détectée : ${allLocalViolations[0].pairLabel} (${allLocalViolations[0].ratio.toFixed(1)}:1).`
            : `Échec de lisibilité : ratio texte ${textContrast.toFixed(1)}:1 (seuil AA 4.5:1) / primaire ${primaryContrast.toFixed(1)}:1.`,
        targetNav: firstBadContrastSecId ? "sections" : "theme",
        targetLabel: isPuckContrastTarget ? "Inspecter le bloc" : firstBadContrastSecId ? "Inspecter la section" : "Ouvrir Thème & Couleurs",
        targetSectionId: firstBadContrastSecId,
        autoFixActions: contrastStatus !== "pass"
          ? [
              ...(allLocalViolations.length > 0 ? [{ label: "Harmoniser au thème", fixType: "harmonize-theme" as const }] : []),
              ...(hasGlobalContrastIssue ? [{ label: "Ouvrir Thème & Contraste WCAG", fixType: "fix-contrast" as const }] : []),
            ]
          : undefined,
      },
      {
        id: "alt-media", title: "Accessibilité Images (Alt) & Intégrité des Liens", status: altStatus,
        badgeText: altStatus === "pass" ? `${totalImages} médias & liens conformes` : altStatus === "fail" ? `Échec (${brokenMediaOrLinksCount} média/lien cassé)` : `${missingAltCount} alt manquant(s)`,
        summary: altStatus === "pass" ? "Toutes les bannières, rayons et boutons disposent d'un texte alternatif et d'un lien valide." : "Renseignez un texte alternatif (imageAlt) et vérifiez les images ou liens de vos sections.",
        targetNav: "sections", targetLabel: "Inspecter la section", targetSectionId: firstBrokenMediaSecId,
      },
      {
        id: "image-weight", title: "Poids des Images & Charge Réseau Mobile", status: weightStatus,
        badgeText: inlineBase64Kb === 0 ? "URLs CDN optimisées" : weightStatus === "fail" ? `Échec (${inlineBase64Kb} Ko Base64)` : `${inlineBase64Kb} Ko intégrés`,
        summary: weightStatus === "pass" ? "Aucune image Base64 lourde détectée dans le document de mise en page." : "Des images Base64 lourdes ralentissent le chargement 4G. Remplacez-les depuis la médiathèque.",
        targetNav: "media", targetLabel: "Ouvrir la Médiathèque",
      },
      {
        id: "mobile", title: "Mobile, Discipline Typographique & Rythme", status: mobileStatus,
        badgeText: mobileStatus === "pass" ? "Mobile-First (Conforme)" : mobileStatus === "fail" ? `Échec (${hiddenCriticalOnMobile + emptyCustomPagesCount} blocage)` : `${latinFontCount > 2 ? `${latinFontCount} polices latines` : isFlatRhythm ? "Fond uniforme" : `${emptySectionsCount} vide / ${bodySize}px`}`,
        summary: mobileStatus === "pass"
          ? `Sections clés visibles sur smartphone, ${latinFontCount} famille(s) latine(s) et texte (${bodySize}px) lisible.`
          : "Vérifiez la taille de texte (>= 13px), la limite de 2 polices latines et l'alternance Clair / Sable / Sombre (alerte dès 4 sections consécutives identiques).",
        targetNav: emptyCustomPagesCount > 0 ? "pages" : latinFontCount > 2 || isFlatRhythm ? "theme" : "sections",
        targetLabel: emptyCustomPagesCount > 0 ? "Ouvrir les Pages" : latinFontCount > 2 || isFlatRhythm ? "Ouvrir Design System" : "Vérifier les Sections",
        targetSectionId: firstEmptySectionId,
      },
      {
        id: "seo", title: "SEO, Balises Meta & Pages Personnalisées", status: seoStatus,
        badgeText: seoStatus === "pass" ? "Indexation prête" : seoStatus === "fail" ? "Échec SEO (Incomplet)" : "Meta à enrichir",
        summary: seoStatus === "pass" ? `Titre SEO (${metaTitle.length || (shopName || "").length} car.) et description configurés sur /store/${effectiveSlug}.` : "Renseignez un titre SEO (30-65 car.) et une méta-description (50-160 car.) pour la boutique et vos pages.",
        targetNav: !effectiveSlug ? "identity" : "settings", targetLabel: !effectiveSlug ? "Ouvrir Identité" : "Ouvrir Réglages SEO",
        autoFixActions: seoStatus !== "pass" ? [{ label: "Ouvrir Réglages SEO", fixType: "open-seo" }] : undefined,
      },
      {
        id: "architecture", title: "Architecture Conversion, Catalogue & 69 Wilayas", status: archStatus,
        badgeText: isCatalogUnverified ? "Catalogue non vérifié" : archStatus === "pass" ? `${visibleSections.length} sections • ${inStockCount} en stock` : archStatus === "fail" ? "Échec (Sections clés absentes)" : `${outOfStockCount} hors stock / À compléter`,
        summary: isCatalogUnverified ? "Le catalogue de produits n'a pas pu être vérifié (erreur de chargement serveur). Rechargez le catalogue avant de publier." : archStatus === "pass" ? "Bannière Hero, Rayons, Produits en stock et Réassurance Livraison 69 Wilayas actifs." : "Complétez votre vitrine avec les sections indispensables et vérifiez la disponibilité de vos produits.",
        targetNav: isCatalogUnverified ? "catalog" : "sections", targetLabel: isCatalogUnverified ? "Vérifier le Catalogue" : "Gérer les Sections",
        autoFixActions: missingArchFixes.length > 0 ? missingArchFixes : undefined,
      },
    ],
  };
}
