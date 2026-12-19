export interface CategoryPhotoConfig {
  key: string;
  title: string;
  subtitle: string;
  image: string;
  gradient?: string;
}

export interface CategoryKeyDefinition {
  key: string;
  defaultTitle: string;
  defaultSubtitle: string;
  defaultImage: string;
}

export const CATEGORY_KEYS: CategoryKeyDefinition[] = [
  { key: "Maison & Déco", defaultTitle: "Maison & Décoration", defaultSubtitle: "Salons, Mobilier, Linge de maison...", defaultImage: "/images/placeholders/category.svg" },
  { key: "Électronique", defaultTitle: "Tech & Performance", defaultSubtitle: "Gadgets connectés, Audio & PC...", defaultImage: "/images/placeholders/category.svg" },
  { key: "Électroménager", defaultTitle: "Électroménager", defaultSubtitle: "Froid, Cuisson & Petit déjeuner...", defaultImage: "/images/placeholders/category.svg" },
  { key: "Mode", defaultTitle: "Mode & Élégance", defaultSubtitle: "Prêt-à-porter, Chaussures & Sacs...", defaultImage: "/images/placeholders/category.svg" },
  { key: "Artisanat & Tradition", defaultTitle: "Artisanat & Tradition", defaultSubtitle: "Céramique, Tissage, Cuir & Terroir...", defaultImage: "/images/placeholders/category.svg" },
  { key: "Beauté & Santé", defaultTitle: "Beauté & Soins", defaultSubtitle: "Parfums, Cosmétiques & Bien-être...", defaultImage: "/images/placeholders/category.svg" },
  { key: "Auto & Moto", defaultTitle: "Auto & Moto", defaultSubtitle: "Pièces détachées, Huiles & Entretien...", defaultImage: "/images/placeholders/category.svg" },
  { key: "Sport & Loisirs", defaultTitle: "Sport & Fitness", defaultSubtitle: "Musculation, Running & Plein air...", defaultImage: "/images/placeholders/category.svg" },
  { key: "Bébé & Puériculture", defaultTitle: "Bébé & Puériculture", defaultSubtitle: "Poussettes, Sommeil, Éveil & Jeux...", defaultImage: "/images/placeholders/category.svg" },
  { key: "Bricolage & Outillage", defaultTitle: "Outillage & Travaux", defaultSubtitle: "Outillage pro, Jardin & Maison...", defaultImage: "/images/placeholders/category.svg" },
  { key: "Jeux & Jouets", defaultTitle: "Jeux & Jouets", defaultSubtitle: "Découvrez notre collection", defaultImage: "/images/placeholders/category.svg" },
  { key: "Supermarché", defaultTitle: "Supermarché", defaultSubtitle: "Produits frais & quotidien", defaultImage: "/images/placeholders/category.svg" },
  { key: "Scolaire & Bureau", defaultTitle: "Scolaire & Bureau", defaultSubtitle: "Livres, fournitures & rentrée", defaultImage: "/images/placeholders/category.svg" },
];

export const PRESET_LIBRARY: Record<string, string[]> = {
  Électronique: [
    "/images/placeholders/category.svg",
    "/images/placeholders/category.svg",
    "/images/placeholders/category.svg",
    "/images/placeholders/category.svg",
  ],
  "Maison & Déco": [
    "/images/placeholders/category.svg",
    "/images/placeholders/category.svg",
    "/images/placeholders/category.svg",
    "/images/placeholders/category.svg",
  ],
  Mode: [
    "/images/placeholders/category.svg",
    "/images/placeholders/category.svg",
    "/images/placeholders/category.svg",
    "/images/placeholders/category.svg",
  ],
  Électroménager: [
    "/images/placeholders/category.svg",
    "/images/placeholders/category.svg",
    "/images/placeholders/category.svg",
  ],
  "Auto & Moto": [
    "/images/placeholders/category.svg",
    "/images/placeholders/category.svg",
    "/images/placeholders/category.svg",
  ],
  "Artisanat & Tradition": [
    "/images/placeholders/category.svg",
    "/images/placeholders/category.svg",
  ],
  "Beauté & Santé": [
    "/images/placeholders/category.svg",
    "/images/placeholders/category.svg",
  ],
  "Sport & Loisirs": [
    "/images/placeholders/category.svg",
    "/images/placeholders/category.svg",
  ],
  "Bébé & Puériculture": [
    "/images/placeholders/category.svg",
    "/images/placeholders/category.svg",
  ],
  "Bricolage & Outillage": [
    "/images/placeholders/category.svg",
    "/images/placeholders/category.svg",
  ],
  "Jeux & Jouets": [
    "/images/placeholders/category.svg",
    "/images/placeholders/category.svg",
  ],
  Supermarché: [
    "/images/placeholders/category.svg",
    "/images/placeholders/category.svg",
  ],
  "Scolaire & Bureau": [
    "/images/placeholders/category.svg",
    "/images/placeholders/category.svg",
  ],
};
