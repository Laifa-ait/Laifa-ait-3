import { EphemeralVehicleConfig } from "../../types/ephemeralAuto.types";
import { VehiclePublicDetailDto } from "./auto.types";
import { VehicleBodyType } from "./auto.utils";
import { getVehicleGalleryImages, resolveVehiclePhoto } from "./autoAssets";

export function buildVehicleStudioSvgDataUri(
  brand: string,
  model: string,
  year: number,
  accentHex = "#C81E2B"
): string {
  const safeTitle = `${brand} ${model} · ${year}`.replace(/[<>&"']/g, "");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500" width="800" height="500">
    <defs>
      <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#111317"/>
        <stop offset="55%" stop-color="#1D2129"/>
        <stop offset="100%" stop-color="#111317"/>
      </linearGradient>
      <linearGradient id="body" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stop-color="${accentHex}"/>
        <stop offset="100%" stop-color="#E5E7EB"/>
      </linearGradient>
    </defs>
    <rect width="800" height="500" fill="url(#bg)"/>
    <ellipse cx="400" cy="392" rx="290" ry="24" fill="#090A0D" opacity="0.7"/>
    <path d="M155 340 L195 265 C220 225 270 205 345 202 L485 202 C545 205 595 232 630 275 L665 340 Z" fill="url(#body)" opacity="0.92"/>
    <path d="M235 265 L275 218 L470 218 L535 265 Z" fill="#111317" opacity="0.86"/>
    <rect x="140" y="320" width="535" height="40" rx="18" fill="#111317"/>
    <circle cx="250" cy="365" r="44" fill="#090A0D" stroke="#D1D5DB" stroke-width="5"/>
    <circle cx="250" cy="365" r="18" fill="#E5E7EB"/>
    <circle cx="565" cy="365" r="44" fill="#090A0D" stroke="#D1D5DB" stroke-width="5"/>
    <circle cx="565" cy="365" r="18" fill="#E5E7EB"/>
    <text x="48" y="64" fill="#D1D5DB" font-family="sans-serif" font-size="13" font-weight="700" letter-spacing="2">OLMA AUTO · SÉLECTION VÉRIFIÉE</text>
    <text x="48" y="102" fill="#FFFFFF" font-family="sans-serif" font-size="28" font-weight="800">${safeTitle}</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export function inferVehicleBodyType(brand: string, model: string, title = ""): VehicleBodyType {
  const text = `${brand} ${model} ${title}`.toLowerCase();
  if (/(tucson|duster|500x|sportage|tiguan|3008|2008|qashqai|rav4|kodiaq|ateca|suv|4x4|x3|x5|q5|glc)/.test(text)) {
    return "suv";
  }
  if (/(partner|berlingo|doblo|kangoo|caddy|hilux|l200|ranger|master|boxer|sprinter|utilitaire|fourgon|pickup)/.test(text)) {
    return "utilitaire";
  }
  if (/(passat|octavia|corolla|elantra|megane|508|classe c|classe e|serie 3|serie 5|a4|a6|symbol|logan|tipo|accent|berline)/.test(text)) {
    return "berline";
  }
  if (/(break|sw|avant|touring|variant)/.test(text)) {
    return "break";
  }
  if (/(coupe|gt|gti|rs|amg|m4|tt)/.test(text) && !/(clio|208|golf)/.test(text)) {
    return "coupe";
  }
  if (/(cabriolet|roadster|spider)/.test(text)) {
    return "cabriolet";
  }
  return "citadine";
}

export const EPHEMERAL_PRESETS: EphemeralVehicleConfig[] = [
  {
    id: "ephemeral-custom",
    title: "Renault Clio 5 RS Line 1.3 TCe",
    brand: "Renault",
    model: "Clio 5",
    version: "RS Line 1.3 TCe 130ch EDC",
    year: 2023,
    mileage: 34000,
    fuel: "essence",
    transmission: "automatique",
    paperStatus: "safia",
    bodyCondition: "origine",
    price: 3650000,
    priceType: "negociable",
    wilayaId: 16,
    wilayaName: "Alger",
    commune: "Hydra",
    options: ["Caméra 360°", "Cockpit Digital", "Jantes RS 17\"", "Feux Full LED Pure Vision", "Apple CarPlay"],
    description:
      "Première main suivie en concession, carnet d'entretien complet, peinture 100% d'origine contrôlée, carte grise Safia prête pour cession immédiate.",
    accentColor: "#C81E2B",
  },
  {
    id: "ephemeral-tucson-2023",
    title: "Hyundai Tucson N-Line 2.0 CRDi HTRAC",
    brand: "Hyundai",
    model: "Tucson",
    version: "N-Line 2.0 CRDi 4WD BVA",
    year: 2023,
    mileage: 28500,
    fuel: "diesel",
    transmission: "automatique",
    paperStatus: "safia",
    bodyCondition: "origine",
    price: 5850000,
    priceType: "fixe",
    wilayaId: 31,
    wilayaName: "Oran",
    commune: "Bir El Djir",
    options: ["Toit Panoramique Ouvrant", "Sièges Alcantara N-Line", "Audio Bose", "Transmission HTRAC 4x4", "Hayon Électrique"],
    description:
      "SUV familial finition N-Line toutes options, révision des 30 000 km effectuée, pneus récents, aucun frais à prévoir. Disponible pour essai à Oran.",
    accentColor: "#111317",
  },
  {
    id: "ephemeral-golf8-2022",
    title: "Volkswagen Golf 8 R-Line 2.0 TDI DSG7",
    brand: "Volkswagen",
    model: "Golf 8",
    version: "R-Line 2.0 TDI 150ch DSG7",
    year: 2022,
    mileage: 52000,
    fuel: "diesel",
    transmission: "automatique",
    paperStatus: "safia",
    bodyCondition: "origine",
    price: 5250000,
    priceType: "negociable",
    wilayaId: 25,
    wilayaName: "Constantine",
    commune: "El Khroub",
    options: ["IQ.Light Matrix LED", "Digital Cockpit Pro", "Toit Ouvrant", "Pack Extérieur R-Line", "ACC Adaptatif"],
    description:
      "Golf 8 R-Line boîte automatique DSG7 en état irréprochable, zéro retouche carrosserie. Historique limpide et carte grise Safia.",
    accentColor: "#1D2129",
  },
  {
    id: "ephemeral-peugeot208-2023",
    title: "Peugeot 208 GT Line 1.2 PureTech",
    brand: "Peugeot",
    model: "208",
    version: "GT Line 100ch EAT8",
    year: 2023,
    mileage: 21000,
    fuel: "essence",
    transmission: "automatique",
    paperStatus: "safia",
    bodyCondition: "origine",
    price: 3900000,
    priceType: "negociable",
    wilayaId: 9,
    wilayaName: "Blida",
    commune: "Ouled Yaïch",
    options: ["i-Cockpit 3D", "Toit Panoramique", "Feux Full LED", "Caméra Visiopark 180°", "Démarrage Mains-libres"],
    description:
      "Peugeot 208 GT Line boîte automatique EAT8, état proche du neuf, toujours stationnée en garage fermé. Contrôle technique vierge.",
    accentColor: "#111317",
  },
  {
    id: "ephemeral-fiat500x-2024",
    title: "Fiat 500X Cult 1.4 MultiAir",
    brand: "Fiat",
    model: "500X",
    version: "1.4 MultiAir 140ch DDCT",
    year: 2024,
    mileage: 9500,
    fuel: "essence",
    transmission: "automatique",
    paperStatus: "safia",
    bodyCondition: "origine",
    price: 3450000,
    priceType: "fixe",
    wilayaId: 19,
    wilayaName: "Sétif",
    commune: "El Eulma",
    options: ["Écran Uconnect 7\"", "Régulateur de vitesse", "Jantes Alliage 17\"", "Radar de recul", "Climatisation Auto"],
    description:
      "Fiat 500X modèle 2024 quasi neuve, garantie constructeur active, kilométrage réel certifié, double de clés disponible.",
    accentColor: "#C81E2B",
  },
  {
    id: "ephemeral-duster-2022",
    title: "Dacia Duster Extreme 1.5 dCi",
    brand: "Dacia",
    model: "Duster",
    version: "Extreme 1.5 dCi 115ch",
    year: 2022,
    mileage: 64000,
    fuel: "diesel",
    transmission: "manuelle",
    paperStatus: "safia",
    bodyCondition: "origine",
    price: 3350000,
    priceType: "offert",
    wilayaId: 6,
    wilayaName: "Béjaïa",
    commune: "Akbou",
    options: ["Caméra Multi-vues", "Climatisation Auto", "Carte Mains-libres", "Jantes Noires 17\"", "Barres de Toit"],
    description:
      "Dacia Duster série limitée Extreme 1.5 dCi reconnue pour sa sobriété et sa robustesse. Entretien suivi et dossier administratif complet.",
    accentColor: "#1D2129",
  },
];

const SELLER_DIRECTORY = [
  { name: "Karim B. · Particulier Vérifié", type: "particulier" as const },
  { name: "Oran Prestige Motors", type: "professionnel" as const },
  { name: "Showroom El Khroub Auto", type: "professionnel" as const },
  { name: "Yacine M. · Particulier Vérifié", type: "particulier" as const },
  { name: "Sétif Auto Distribution", type: "concessionnaire" as const },
  { name: "Nabil S. · Particulier Vérifié", type: "particulier" as const },
];

export function configToPublicDto(cfg: EphemeralVehicleConfig, idx: number): VehiclePublicDetailDto {
  const primaryPhoto = resolveVehiclePhoto(cfg.brand, cfg.model, cfg.id);
  const gallery = getVehicleGalleryImages(cfg.brand, cfg.model, cfg.id);
  const seller = SELLER_DIRECTORY[idx % SELLER_DIRECTORY.length];

  return {
    id: cfg.id,
    title: cfg.title || `${cfg.brand} ${cfg.model} ${cfg.year}`,
    brand: cfg.brand,
    model: cfg.model,
    year: cfg.year,
    mileage: cfg.mileage,
    fuel: cfg.fuel,
    transmission: cfg.transmission,
    price: cfg.price,
    priceType: cfg.priceType,
    currentOfferPrice: Math.round(cfg.price * 0.96),
    currency: "DZD",
    paperStatus: cfg.paperStatus,
    bodyCondition: cfg.bodyCondition,
    wilayaId: cfg.wilayaId,
    wilayaName: cfg.wilayaName,
    sellerType: seller.type,
    primaryImageUrl: primaryPhoto,
    images: gallery,
    options: cfg.options,
    description: cfg.description,
    commune: cfg.commune,
    sellerId: `seller-auto-${idx + 1}`,
    sellerDisplayName: seller.name,
    isSellerVerified: true,
    isVehicleInspected: idx % 2 === 0 || seller.type !== "particulier",
    isListingModerated: true,
    status: "active",
    viewCount: 164 + idx * 58,
    favoriteCount: 22 + idx * 6,
    createdAt: new Date(Date.now() - idx * 3600 * 1000 * 14).toISOString(),
    publishedAt: new Date(Date.now() - idx * 3600 * 1000 * 14).toISOString(),
  };
}
