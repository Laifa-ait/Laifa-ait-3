import { Crosshair, LayoutGrid } from "lucide-react";
import type { SectionOption } from "./sectionCatalog";
import { STUDIO_MEDIA_ASSETS } from "./studioThemeDefaults";

export const EDITORIAL_SECTION_OPTIONS: SectionOption[] = [
  {
    type: "lookbook_hotspots",
    title: "Lookbook Interactif",
    category: "Bannières & Vitrine",
    icon: Crosshair,
    description: "Scène éditoriale avec repères cliquables reliés à vos produits et ajout au panier.",
    defaultSettings: {
      kicker: "Lookbook de la saison",
      title: "La silhouette en détail",
      subtitle: "Sélectionnez un repère sur la photo pour consulter la pièce et la commander.",
      imageUrl: STUDIO_MEDIA_ASSETS.fashion,
      imageAlt: "Scène lookbook de la collection",
      layout: "split-side",
      aspectRatio: "16/10",
      imageSide: "start",
      hotspots: [
        { id: "hs_1", x: 38, y: 36, label: "Pièce principale", price: "12 500 DA", link: "#catalog" },
        { id: "hs_2", x: 62, y: 64, label: "Accessoire signature", price: "4 800 DA", link: "#catalog" },
      ],
    },
  },
  {
    type: "editorial_mosaic",
    title: "Mosaïque Éditoriale",
    category: "Marque & Histoire",
    icon: LayoutGrid,
    description: "Grille asymétrique magazine (1 grand visuel + 2 cadres ou triptyque décalé).",
    defaultSettings: {
      kicker: "Sélection éditoriale",
      title: "Univers & matières",
      subtitle: "Composez un récit visuel qui relie vos capsules clés.",
      layout: "hero-left",
      textPlacement: "overlay",
      tiles: [
        {
          id: "tile_1",
          kicker: "Édition phare",
          title: "Lignes architecturales",
          subtitle: "Des pièces conçues pour durer, finitions contrôlées.",
          imageUrl: STUDIO_MEDIA_ASSETS.fashion,
          ctaText: "Explorer",
          link: "#catalog",
        },
        {
          id: "tile_2",
          kicker: "Matières",
          title: "Intérieur & objets",
          imageUrl: STUDIO_MEDIA_ASSETS.interior,
          ctaText: "Découvrir",
          link: "#catalog",
        },
        {
          id: "tile_3",
          kicker: "Soins",
          title: "Essentiels du quotidien",
          imageUrl: STUDIO_MEDIA_ASSETS.beauty,
          ctaText: "Voir la sélection",
          link: "#catalog",
        },
      ],
    },
  },
];
