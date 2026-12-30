import React from "react";
import {
  Type,
  AlignLeft,
  MousePointerClick,
  Image as ImageIcon,
  Sparkles,
  Grid,
  ShoppingBag,
  Clock,
  Star,
  Truck,
  RotateCcw,
  Phone,
  Play,
  Award,
} from "lucide-react";
import { CustomPageSection } from "../../../../../domains/seller/customPage.types";

interface SubBlockItemDef {
  key: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

const STATIC_SUB_BLOCKS_BY_TYPE: Record<string, SubBlockItemDef[]> = {
  hero_banner: [
    { key: "title", label: "En-tête & Titre", icon: Type },
    { key: "subtitle", label: "Sous-titre", icon: AlignLeft },
    { key: "badge", label: "Badge d'annonce", icon: Sparkles },
    { key: "ctaPrimary", label: "Bouton Principal", icon: MousePointerClick },
    { key: "ctaSecondary", label: "Bouton Secondaire", icon: MousePointerClick },
    { key: "background", label: "Image de fond & Cadrage", icon: ImageIcon },
  ],
  featured_products: [
    { key: "title", label: "Titre de section", icon: Type },
    { key: "selection", label: "Grille & Sélection produits", icon: Grid },
    { key: "card-model", label: "Carte produit (Image, Nom, Prix, Achat)", icon: ShoppingBag },
    { key: "countdown", label: "Bandeau Chrono Offre", icon: Clock },
  ],
  new_arrivals: [
    { key: "title", label: "Titre de section", icon: Type },
    { key: "selection", label: "Grille & Sélection produits", icon: Grid },
    { key: "card-model", label: "Carte produit (Image, Nom, Prix, Achat)", icon: ShoppingBag },
    { key: "countdown", label: "Bandeau Chrono Offre", icon: Clock },
  ],
  best_sellers: [
    { key: "title", label: "Titre de section", icon: Type },
    { key: "selection", label: "Grille & Sélection produits", icon: Grid },
    { key: "card-model", label: "Carte produit (Image, Nom, Prix, Achat)", icon: ShoppingBag },
    { key: "countdown", label: "Bandeau Chrono Offre", icon: Clock },
  ],
  product_grid: [
    { key: "title", label: "Titre du catalogue", icon: Type },
    { key: "selection", label: "Grille & Filtres produits", icon: Grid },
    { key: "card-model", label: "Carte produit (Image, Nom, Prix, Achat)", icon: ShoppingBag },
  ],
  brand_story: [
    { key: "title", label: "Titre de l'histoire", icon: Type },
    { key: "subtitle", label: "Récit & Paragraphe", icon: AlignLeft },
    { key: "background", label: "Photo de marque", icon: ImageIcon },
    { key: "badge", label: "Années d'expérience & Signature", icon: Award },
  ],
  showcase_video: [
    { key: "title", label: "Titre de la vidéo", icon: Type },
    { key: "background", label: "Vidéo MP4 & Miniature Poster", icon: Play },
  ],
  lookbook_hotspots: [
    { key: "title", label: "Titre du lookbook", icon: Type },
    { key: "background", label: "Photo & cadrage", icon: ImageIcon },
    { key: "hotspot-0", label: "Repères produit", icon: MousePointerClick },
  ],
  editorial_mosaic: [
    { key: "title", label: "Titre de la mosaïque", icon: Type },
    { key: "tile-0", label: "Cadres visuels", icon: Grid },
  ],
  verified_reviews: [
    { key: "title", label: "Titre des avis", icon: Type },
    { key: "review-0", label: "Avis client #1", icon: Star },
    { key: "review-1", label: "Avis client #2", icon: Star },
    { key: "review-2", label: "Avis client #3", icon: Star },
  ],
  delivery_info: [
    { key: "title", label: "Titre Livraison", icon: Type },
    { key: "tarifs", label: "Tarifs 69 Wilayas & Stop-Desk", icon: Truck },
  ],
  return_policy: [
    { key: "title", label: "Titre Retours & Échanges", icon: Type },
    { key: "conditions", label: "Délai & Conditions de retour", icon: RotateCcw },
  ],
  contact_footer: [
    { key: "title", label: "Titre Contact & Horaires", icon: Type },
    { key: "coordonnees", label: "Téléphone, Email & Wilaya", icon: Phone },
  ],
  kinetic_marquee: [
    { key: "title", label: "Texte défilant & Vitesse", icon: Sparkles },
  ],
};

interface SectionStaticSubBlocksProps {
  sec: CustomPageSection;
  selectedSectionId: string | null;
  selectedSubElement: string | null;
  onHoverSubBlock: (subKey: string | null) => void;
  onFocusSubBlock: (subKey: string, e: React.MouseEvent) => void;
}

function resolveStaticSubBlocks(sec: CustomPageSection): SubBlockItemDef[] {
  const settings = (sec.settings || {}) as Record<string, unknown>;
  if (sec.type === "lookbook_hotspots") {
    const spots = Array.isArray(settings.hotspots) ? settings.hotspots : [];
    const items: SubBlockItemDef[] = [
      { key: "title", label: "Titre du lookbook", icon: Type },
      { key: "background", label: "Photo & cadrage", icon: ImageIcon },
    ];
    if (spots.length === 0) items.push({ key: "hotspot-0", label: "Repères produit", icon: MousePointerClick });
    else spots.forEach((_, idx) => items.push({ key: `hotspot-${idx}`, label: `Repère produit #${idx + 1}`, icon: MousePointerClick }));
    return items;
  }
  if (sec.type === "editorial_mosaic") {
    const tiles = Array.isArray(settings.tiles) ? settings.tiles : [];
    const items: SubBlockItemDef[] = [{ key: "title", label: "Titre de la mosaïque", icon: Type }];
    if (tiles.length === 0) items.push({ key: "tile-0", label: "Cadres visuels", icon: Grid });
    else tiles.forEach((_, idx) => items.push({ key: `tile-${idx}`, label: `Cadre visuel #${idx + 1}`, icon: Grid }));
    return items;
  }
  if (sec.type === "verified_reviews") {
    const revs = Array.isArray(settings.customReviews) ? settings.customReviews : [];
    const items: SubBlockItemDef[] = [{ key: "title", label: "Titre des avis", icon: Type }];
    const count = revs.length > 0 ? Math.min(revs.length, 6) : 3;
    for (let idx = 0; idx < count; idx += 1) {
      items.push({ key: `review-${idx}`, label: `Avis client #${idx + 1}`, icon: Star });
    }
    return items;
  }
  return STATIC_SUB_BLOCKS_BY_TYPE[sec.type] || [];
}

export const SectionStaticSubBlocks: React.FC<SectionStaticSubBlocksProps> = ({
  sec,
  selectedSectionId,
  selectedSubElement,
  onHoverSubBlock,
  onFocusSubBlock,
}) => {
  const items = resolveStaticSubBlocks(sec);
  if (items.length === 0) return null;

  return (
    <div
      className="mt-1.5 ms-3 ps-2.5 border-s border-[var(--studio-border-strong)] space-y-0.5"
      onClick={(e) => e.stopPropagation()}
      data-testid={`subblocks-tree-${sec.type}`}
    >
      {items.map((item) => {
        const Icon = item.icon;
        const isAct =
          selectedSectionId === sec.id &&
          (selectedSubElement === item.key ||
            (item.key === "ctaPrimary" && selectedSubElement === "cta"));
        return (
          <button
            key={item.key}
            type="button"
            onMouseEnter={() => onHoverSubBlock(item.key)}
            onMouseLeave={() => onHoverSubBlock(null)}
            onClick={(e) => onFocusSubBlock(item.key, e)}
            className={`w-full flex items-center gap-2 px-2 py-1 rounded-md text-start text-[11.5px] cursor-pointer transition-colors ${
              isAct
                ? "bg-[var(--studio-primary)] text-[var(--studio-white)] font-medium"
                : "text-[var(--studio-text)] hover:bg-[var(--studio-surface-hover)] font-normal"
            }`}
          >
            <Icon className="w-3 h-3 shrink-0 opacity-75" />
            <span className="truncate">{item.label}</span>
          </button>
        );
      })}
    </div>
  );
};
