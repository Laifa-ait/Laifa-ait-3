import React from "react";
import type { ComponentConfig } from "@puckeditor/core";
import { ThemeColorField } from "../fields/ThemeColorField";
import type { AtomAccordionProps, AtomCardProps, AtomCarouselProps, AtomTabsProps } from "../puckAtomic.types";
import { AtomAccordionView, AtomCardView, AtomCarouselView, AtomTabsView } from "./atomicCardAndDisclosureViews";

export const AtomCardConfig: ComponentConfig<AtomCardProps> = {
  label: "Carte Liée Produit (Atom)",
  inline: true,
  defaultProps: { boundProductId: "", backgroundColor: "#FFFFFF", borderRadiusPx: 16, paddingPx: 16, bordered: true, shadow: "sm", visibility: {}, children: [] },
  fields: {
    boundProductId: { type: "text", label: "ID Produit lié (Data Binding)" },
    backgroundColor: { type: "custom", label: "Couleur de fond", render: ({ value, onChange }) => <ThemeColorField label="Couleur de fond" value={value} onChange={onChange} /> },
    borderRadiusPx: { type: "number", label: "Arrondi (px)", min: 0, max: 48 },
    paddingPx: { type: "number", label: "Marge interne (px)", min: 0, max: 64 },
    bordered: { type: "radio", label: "Bordure fine", options: [{ label: "Oui", value: true }, { label: "Non", value: false }] },
    shadow: { type: "select", label: "Ombre", options: [{ label: "Aucune", value: "none" }, { label: "Légère", value: "sm" }, { label: "Moyenne", value: "md" }, { label: "Forte", value: "lg" }] },
    children: { type: "slot", disallow: ["ContactFooterBlock"] },
  },
  render: (props) => <AtomCardView {...props} />,
};

export const AtomTabsConfig: ComponentConfig<AtomTabsProps> = {
  label: "Onglets (Atom)",
  inline: true,
  defaultProps: {
    items: [
      { label: "Description", body: "Détails matières, coupe et entretien." },
      { label: "Livraison", body: "Expédition vers les 69 wilayas sous 24h à 72h." },
    ],
    accentColor: "",
    visibility: {},
  },
  fields: {
    items: {
      type: "array", label: "Onglets",
      arrayFields: { label: { type: "text", label: "Titre" }, body: { type: "textarea", label: "Contenu" } },
      defaultItemProps: { label: "Nouvel onglet", body: "Contenu de l'onglet." },
    },
    accentColor: { type: "custom", label: "Couleur active", render: ({ value, onChange }) => <ThemeColorField label="Couleur active" value={value} onChange={onChange} /> },
  },
  render: (props) => <AtomTabsView {...props} />,
};

export const AtomAccordionConfig: ComponentConfig<AtomAccordionProps> = {
  label: "Accordéon (Atom)",
  inline: true,
  defaultProps: {
    items: [
      { title: "Comment se passe le paiement ?", body: "Paiement à la livraison (COD) dans les 69 wilayas." },
      { title: "Puis-je échanger ma commande ?", body: "Oui, échange garanti sous 14 jours." },
    ],
    visibility: {},
  },
  fields: {
    items: {
      type: "array", label: "Sections",
      arrayFields: { title: { type: "text", label: "Question / Titre" }, body: { type: "textarea", label: "Réponse" } },
      defaultItemProps: { title: "Nouvelle question", body: "Votre réponse claire." },
    },
  },
  render: (props) => <AtomAccordionView {...props} />,
};

export const AtomCarouselConfig: ComponentConfig<AtomCarouselProps> = {
  label: "Carrousel (Atom)",
  inline: true,
  defaultProps: { slides: [], aspectRatio: "16/9", borderRadiusPx: 12, visibility: {} },
  fields: {
    slides: {
      type: "array", label: "Diapositives",
      arrayFields: { imageUrl: { type: "text", label: "URL image HTTPS" }, caption: { type: "text", label: "Légende" } },
      defaultItemProps: { imageUrl: "", caption: "Visuel" },
    },
    aspectRatio: { type: "select", label: "Ratio", options: [{ label: "16:9", value: "16/9" }, { label: "4:3", value: "4/3" }, { label: "1:1", value: "1/1" }] },
    borderRadiusPx: { type: "number", label: "Arrondi (px)", min: 0, max: 48 },
  },
  render: (props) => <AtomCarouselView {...props} />,
};
