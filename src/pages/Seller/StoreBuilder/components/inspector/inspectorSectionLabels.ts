export const SECTION_TYPE_LABELS: Record<string, string> = {
  hero_banner: "Bannière principale",
  promo_carousel: "Diaporama promo",
  kinetic_marquee: "Bandeau défilant",
  featured_categories: "Catégories",
  curated_collections: "Collections",
  new_arrivals: "Nouveautés",
  featured_products: "Sélection de produits",
  best_sellers: "Meilleures ventes",
  product_grid: "Catalogue produits",
  brand_story: "Notre histoire",
  showcase_video: "Vidéo de présentation",
  lookbook_hotspots: "Lookbook interactif",
  editorial_mosaic: "Mosaïque éditoriale",
  verified_reviews: "Avis clients",
  delivery_info: "Livraison",
  return_policy: "Retours",
  faq_accordion: "Questions fréquentes",
  contact_footer: "Pied de page & contact",
};

const SUB_ELEMENT_LABELS: Record<string, string> = {
  background: "Photo & fond",
  badge: "Badge",
  title: "Titre",
  subtitle: "Sous-titre",
  cta: "Bouton principal",
  ctaPrimary: "Bouton principal",
  ctaSecondary: "Bouton secondaire",
  "category-style": "Style & grille",
  "category-presets": "Modèles",
  "product-layout": "Disposition grille",
  "product-card-design": "Cartes produit",
  "countdown-card": "Compte à rebours",
  countdown: "Compte à rebours",
  selection: "Sélection produits",
  cascade: "Disposition & grille",
};

export function formatSubElementLabel(sub: string): string {
  if (SUB_ELEMENT_LABELS[sub]) return SUB_ELEMENT_LABELS[sub];
  if (sub.startsWith("slide-")) return `Image ${parseInt(sub.replace("slide-", ""), 10) + 1}`;
  if (sub.startsWith("cat-") || sub.startsWith("category-items:")) {
    const raw = sub.includes(":") ? sub.split(":")[1] : sub.replace("cat-", "");
    return `Catégorie #${parseInt(raw, 10) + 1}`;
  }
  if (sub.startsWith("faq-")) return `Question #${parseInt(sub.replace("faq-", ""), 10) + 1}`;
  if (sub.startsWith("review-")) return `Avis #${parseInt(sub.replace("review-", ""), 10) + 1}`;
  if (sub.startsWith("hotspot-")) return `Repère #${parseInt(sub.replace("hotspot-", ""), 10) + 1}`;
  if (sub.startsWith("tile-")) return `Cadre #${parseInt(sub.replace("tile-", ""), 10) + 1}`;
  return sub;
}

export {
  mergeHeroSettingsPatch,
  syncHeroStylesFromSettingsPatch,
  syncHeroSettingsFromStylesPatch,
} from "./heroStyleSyncHelper";
