import React from "react";
import type { ComponentConfig } from "@puckeditor/core";
import { ThemeColorField } from "../fields/ThemeColorField";
import { ResponsiveVisibilityField } from "../fields/ResponsiveVisibilityField";
import type { AtomCountdownProps, AtomLeadFormProps, AtomSocialEmbedProps, AtomWilayaFinderProps } from "../puckAtomic.types";
import { OLMART_ATOMIC_LABELS } from "./atomicComponentTypes";
import { AtomCountdownView, AtomLeadFormView, AtomSocialEmbedView, AtomWilayaFinderView } from "./atomicCommerceWidgetsViews";

const VISIBILITY_FIELD = {
  type: "custom" as const,
  label: "Visibilité",
  render: ({ value, onChange }: { value: AtomCountdownProps["visibility"]; onChange: (v: AtomCountdownProps["visibility"]) => void }) => (
    <ResponsiveVisibilityField value={value} onChange={onChange} showAlignment={false} />
  ),
};

export const AtomCountdownConfig: ComponentConfig<AtomCountdownProps> = {
  label: OLMART_ATOMIC_LABELS.AtomCountdown,
  inline: true,
  defaultProps: { label: "OFFRE LIMITÉE", subtitle: "Stocks limités dans les 69 wilayas", endDate: "", countdownStyle: "dark-pro", accentColor: "", visibility: {} },
  fields: {
    label: { type: "text", label: "Titre" },
    subtitle: { type: "text", label: "Sous-titre" },
    endDate: { type: "text", label: "Date de fin (ex: 2027-01-31T23:59:00Z)" },
    countdownStyle: {
      type: "select", label: "Thème visuel",
      options: [
        { label: "Sombre élégant", value: "dark-pro" }, { label: "Minimaliste", value: "minimal-pill" },
        { label: "Chaleureux", value: "warm-sunset" }, { label: "Épuré", value: "nordic-fresh" },
        { label: "Dynamique", value: "y2k-pink" }, { label: "Thème boutique", value: "theme-match" },
      ],
    },
    accentColor: { type: "custom", label: "Accent", render: ({ value, onChange }) => <ThemeColorField label="Accent" value={value} onChange={onChange} /> },
    visibility: VISIBILITY_FIELD,
  },
  render: (props) => <AtomCountdownView {...props} />,
};

export const AtomLeadFormConfig: ComponentConfig<AtomLeadFormProps> = {
  label: OLMART_ATOMIC_LABELS.AtomLeadForm,
  inline: true,
  defaultProps: { title: "Restez informé de nos arrivages", subtitle: "Recevez nos nouvelles collections et ventes privées.", inputPlaceholder: "Votre e-mail ou téléphone", ctaLabel: "S'inscrire", visibility: {} },
  fields: {
    title: { type: "text", label: "Titre" },
    subtitle: { type: "text", label: "Sous-titre" },
    inputPlaceholder: { type: "text", label: "Texte indicatif du champ" },
    ctaLabel: { type: "text", label: "Texte du bouton" },
    visibility: VISIBILITY_FIELD,
  },
  render: (props) => <AtomLeadFormView {...props} />,
};

export const AtomWilayaFinderConfig: ComponentConfig<AtomWilayaFinderProps> = {
  label: OLMART_ATOMIC_LABELS.AtomWilayaFinder,
  inline: true,
  defaultProps: { title: "Livraison dans les 69 wilayas", defaultDeliveryNote: "Expédition 24h–72h selon la destination", codLabel: "Paiement à la livraison", visibility: {} },
  fields: {
    title: { type: "text", label: "Titre" },
    defaultDeliveryNote: { type: "text", label: "Note délai livraison" },
    codLabel: { type: "text", label: "Badge paiement" },
    visibility: VISIBILITY_FIELD,
  },
  render: (props) => <AtomWilayaFinderView {...props} />,
};

export const AtomSocialEmbedConfig: ComponentConfig<AtomSocialEmbedProps> = {
  label: OLMART_ATOMIC_LABELS.AtomSocialEmbed,
  inline: true,
  defaultProps: { url: "https://www.instagram.com/", title: "Suivez l'atelier", description: "Nouveautés, coulisses et drops exclusifs.", ctaLabel: "Ouvrir", visibility: {} },
  fields: {
    url: { type: "text", label: "Lien autorisé (Instagram, TikTok, YouTube, Maps)" },
    title: { type: "text", label: "Titre" },
    description: { type: "text", label: "Description" },
    ctaLabel: { type: "text", label: "Texte du bouton" },
    visibility: VISIBILITY_FIELD,
  },
  render: (props) => <AtomSocialEmbedView {...props} />,
};
