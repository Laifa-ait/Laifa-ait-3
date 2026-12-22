import heroFashionImg from "../../../../assets/images/studio_hero_fashion_1797848360354.jpg";
import prodTrenchImg from "../../../../assets/images/studio_prod_trench_1797848364670.jpg";
import prodBlazerImg from "../../../../assets/images/studio_prod_blazer_1797848361783.jpg";
import prodKnitImg from "../../../../assets/images/studio_prod_knit_1797848362859.jpg";
import prodBagImg from "../../../../assets/images/studio_prod_bag_1797848361051.jpg";
import type { Product } from "../../../../domains/product/product.types";

/**
 * Kit de démarrage éditorial Mode / Prêt-à-porter (Lot 1 — zéro placeholder vide).
 * Tous les visuels sont bundlés localement : Hero 16:9 net, produits en ratio 3:4 homogène.
 */
export const FASHION_STARTER_ASSETS = {
  hero: heroFashionImg,
  trench: prodTrenchImg,
  blazer: prodBlazerImg,
  knit: prodKnitImg,
  bag: prodBagImg,
} as const;

export const FASHION_STARTER_PRODUCT_IMAGES: readonly string[] = [
  prodTrenchImg,
  prodBlazerImg,
  prodKnitImg,
  prodBagImg,
];

/**
 * Sélectionne de manière déterministe un visuel Mode 3:4 net lorsqu'un produit
 * n'a pas encore de photo téléversée ou que son URL est invalide.
 */
export function getFashionStarterFallbackImage(seed?: string | number): string {
  const pool = FASHION_STARTER_PRODUCT_IMAGES;
  if (typeof seed === "number" && Number.isFinite(seed)) {
    return pool[Math.abs(Math.trunc(seed)) % pool.length];
  }
  const text = String(seed || "");
  let hash = 0;
  for (let i = 0; i < text.length; i++) {
    hash = (hash * 31 + text.charCodeAt(i)) >>> 0;
  }
  return pool[hash % pool.length];
}

export const FASHION_STARTER_PRODUCTS: Product[] = [
  {
    id: "starter-trench-sable",
    name: "Trench Gabardine Sable",
    description: "Coupe droite structurée, boutons corne et ceinture ton sur ton.",
    price: 18900,
    originalPrice: 22000,
    category: "Manteaux",
    brand: "Atelier",
    image: prodTrenchImg,
    images: [prodTrenchImg],
    stock: 12,
    rating: 4.9,
    colors: ["Sable", "Noir"],
    status: "active",
    sellerId: "studio-starter",
    sellerName: "Atelier Couture",
    wilaya: "Alger",
    tags: ["Nouveau"],
  },
  {
    id: "starter-blazer-anthracite",
    name: "Blazer Laine Anthracite",
    description: "Épaule architecturale en drap de laine peignée, doublure viscose.",
    price: 14500,
    category: "Vestes",
    brand: "Atelier",
    image: prodBlazerImg,
    images: [prodBlazerImg],
    stock: 8,
    rating: 4.8,
    colors: ["Gris", "Noir"],
    status: "active",
    sellerId: "studio-starter",
    sellerName: "Atelier Couture",
    wilaya: "Alger",
    tags: ["Essentiel"],
  },
  {
    id: "starter-pull-merinos-foret",
    name: "Col Roulé Mérinos Forêt",
    description: "Maille côtelée fine en laine mérinos douce, silhouette ajustée.",
    price: 7800,
    category: "Mailles",
    brand: "Atelier",
    image: prodKnitImg,
    images: [prodKnitImg],
    stock: 18,
    rating: 4.9,
    colors: ["Vert", "Ivoire"],
    status: "active",
    sellerId: "studio-starter",
    sellerName: "Atelier Couture",
    wilaya: "Alger",
  },
  {
    id: "starter-sac-cuir-bronze",
    name: "Sac Structuré Cuir Lisse",
    description: "Cuir de veau lisse pleine fleur et fermoir bronze brossé.",
    price: 16200,
    category: "Maroquinerie",
    brand: "Atelier",
    image: prodBagImg,
    images: [prodBagImg],
    stock: 5,
    rating: 5.0,
    colors: ["Noir", "Sable"],
    status: "active",
    sellerId: "studio-starter",
    sellerName: "Atelier Couture",
    wilaya: "Alger",
    tags: ["Édition limitée"],
  },
];
