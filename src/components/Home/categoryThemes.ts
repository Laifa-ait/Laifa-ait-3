import React from "react";
import {
  Armchair,
  Smartphone,
  Shirt,
  ShoppingBasket,
  Sparkles,
  Refrigerator,
  CarFront,
  Hammer,
  Dumbbell,
  Baby,
  Palette,
  Gamepad2,
  GraduationCap,
  LucideProps,
} from "lucide-react";
import { resolveCanonicalCategoryKey } from "../../utils/categoryCanonical";

export interface CategoryCardData {
  key: string;
  title: string;
  subtitle?: string;
  image?: string;
  subcategoriesPreview?: string[];
}

export interface CategoryTheme {
  accentHex: string;
  editionTag: string;
  editionTagKey: string;
  titleKey: string;
  icon: React.ComponentType<LucideProps>;
  defaultTitle: string;
  defaultSubtitle: string;
  defaultImage: string;
  defaultSubcategories: string[];
}

export const THEMES_BY_KEY: Record<string, CategoryTheme> = {
  "Maison & Déco": {
    accentHex: "#D91E49",
    editionTag: "INTÉRIEUR & DESIGN",
    editionTagKey: "cat_tag.maison",
    titleKey: "cat_maison_deco",
    icon: Armchair,
    defaultTitle: "Maison & Déco",
    defaultSubtitle: "Salons d'architecte, Mobilier & Luminaires",
    defaultImage:
      "/images/placeholders/category.svg",
    defaultSubcategories: ["Mobilier de Salon", "Luminaires", "Linge de Maison"],
  },
  Électronique: {
    accentHex: "#D91E49",
    editionTag: "HIGH-TECH & PRO",
    editionTagKey: "cat_tag.tech",
    titleKey: "cat_electronic_title",
    icon: Smartphone,
    defaultTitle: "Électronique",
    defaultSubtitle: "Smartphones, PC Pro, Audio & Domotique",
    defaultImage:
      "/images/placeholders/category.svg",
    defaultSubcategories: ["Smartphones", "Ordinateurs & PC", "Audio & Casques"],
  },
  Électroménager: {
    accentHex: "#B8163B",
    editionTag: "ÉQUIPEMENT MAISON",
    editionTagKey: "cat_tag.electromenager",
    titleKey: "cat_appliance_title",
    icon: Refrigerator,
    defaultTitle: "Électroménager",
    defaultSubtitle: "Froid, Cuisson encastrable & Caféterie",
    defaultImage:
      "/images/placeholders/category.svg",
    defaultSubcategories: ["TV & Home Cinéma", "Froid & Lavage", "Cuisson"],
  },
  Mode: {
    accentHex: "#D91E49",
    editionTag: "VESTIAIRE & STYLE",
    editionTagKey: "cat_tag.mode",
    titleKey: "cat_fashion_title",
    icon: Shirt,
    defaultTitle: "Mode",
    defaultSubtitle: "Prêt-à-porter, Maroquinerie & Horlogerie",
    defaultImage:
      "/images/placeholders/category.svg",
    defaultSubcategories: ["Mode Femme", "Mode Homme", "Accessoires & Bijoux"],
  },
  "Artisanat & Tradition": {
    accentHex: "#D91E49",
    editionTag: "PATRIMOINE D'ALGÉRIE",
    editionTagKey: "cat_tag.artisanat",
    titleKey: "cat_craft_title",
    icon: Palette,
    defaultTitle: "Artisanat & Tradition",
    defaultSubtitle: "Haute couture algérienne, Dinanderie & Tapis",
    defaultImage:
      "/images/placeholders/category.svg",
    defaultSubcategories: ["Tenues Traditionnelles", "Poterie", "Tapis Berbères"],
  },
  "Beauté & Santé": {
    accentHex: "#B8163B",
    editionTag: "SOINS & PARFUMERIE",
    editionTagKey: "cat_tag.beaute",
    titleKey: "cat_beauty_title",
    icon: Sparkles,
    defaultTitle: "Beauté & Santé",
    defaultSubtitle: "Haute Parfumerie, Dermo-cosmétique & Soins",
    defaultImage:
      "/images/placeholders/category.svg",
    defaultSubcategories: ["Soins du visage", "Parfums", "Maquillage"],
  },
  "Auto & Moto": {
    accentHex: "#D91E49",
    editionTag: "MÉCANIQUE & ÉQUIPEMENT",
    editionTagKey: "cat_tag.auto",
    titleKey: "cat_auto",
    icon: CarFront,
    defaultTitle: "Auto & Moto",
    defaultSubtitle: "Pièces OEM, Pneumatiques & Équipement",
    defaultImage:
      "/images/placeholders/category.svg",
    defaultSubcategories: ["Pièces & Entretien", "Pneumatiques", "Moto & Scooter"],
  },
  "Sport & Loisirs": {
    accentHex: "#D91E49",
    editionTag: "PERFORMANCE & OUTDOOR",
    editionTagKey: "cat_tag.sport",
    titleKey: "cat_sport",
    icon: Dumbbell,
    defaultTitle: "Sport & Loisirs",
    defaultSubtitle: "Musculation, Running, Cyclisme & Outdoor",
    defaultImage:
      "/images/placeholders/category.svg",
    defaultSubcategories: ["Fitness & Musculation", "Sports Collectifs", "Randonnée"],
  },
  "Bébé & Puériculture": {
    accentHex: "#B8163B",
    editionTag: "UNIVERS PREMIER ÂGE",
    editionTagKey: "cat_tag.bebe",
    titleKey: "cat_bebe",
    icon: Baby,
    defaultTitle: "Bébé & Puériculture",
    defaultSubtitle: "Poussettes Trio, Chambre & Premier Âge",
    defaultImage:
      "/images/placeholders/category.svg",
    defaultSubcategories: ["Poussettes & Voyage", "Chambre & Sommeil", "Éveil"],
  },
  "Bricolage & Outillage": {
    accentHex: "#D91E49",
    editionTag: "ATELIER & CHANTIER",
    editionTagKey: "cat_tag.bricolage",
    titleKey: "cat_bricolage",
    icon: Hammer,
    defaultTitle: "Bricolage & Outillage",
    defaultSubtitle: "Électroportatif Pro, Plomberie & Chantier",
    defaultImage:
      "/images/placeholders/category.svg",
    defaultSubcategories: ["Électroportatif", "Outillage à Main", "Plomberie"],
  },
  "Jeux & Jouets": {
    accentHex: "#B8163B",
    editionTag: "ÉVEIL & PASSIONS",
    editionTagKey: "cat_tag.jouets",
    titleKey: "cat_jeux",
    icon: Gamepad2,
    defaultTitle: "Jeux & Jouets",
    defaultSubtitle: "Jeux éducatifs, Figurines & Plein air",
    defaultImage:
      "/images/placeholders/category.svg",
    defaultSubcategories: ["Jeux éducatifs", "Jeux de société", "Plein air"],
  },
  Supermarché: {
    accentHex: "#D91E49",
    editionTag: "ÉPICERIE & TERROIR",
    editionTagKey: "cat_tag.supermarche",
    titleKey: "cat_supermarche",
    icon: ShoppingBasket,
    defaultTitle: "Supermarché",
    defaultSubtitle: "Épicerie fine, Huile de Kabylie & Quotidien",
    defaultImage:
      "/images/placeholders/category.svg",
    defaultSubcategories: ["Épicerie & Terroir", "Boissons & Cafés", "Entretien"],
  },
  "Scolaire & Bureau": {
    accentHex: "#B8163B",
    editionTag: "SAVOIR & PAPETERIE",
    editionTagKey: "cat_tag.scolaire",
    titleKey: "cat_scolaire_title",
    icon: GraduationCap,
    defaultTitle: "Scolaire & Bureau",
    defaultSubtitle: "Papeterie, Livres, Manuels & Maroquinerie",
    defaultImage:
      "/images/placeholders/category.svg",
    defaultSubcategories: ["Rentrée Scolaire", "Papeterie & Bureau", "Livres"],
  },
};

export const getCategoryTheme = (rawKey: string, indexFallback = 0): CategoryTheme => {
  const canonical = resolveCanonicalCategoryKey(rawKey);
  if (THEMES_BY_KEY[canonical]) return THEMES_BY_KEY[canonical];

  const themeList = Object.values(THEMES_BY_KEY);
  return themeList[indexFallback % themeList.length];
};
