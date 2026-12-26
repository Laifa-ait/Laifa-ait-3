import React from "react";
import type { ComponentConfig } from "@puckeditor/core";
import { ThemeColorField } from "../fields/ThemeColorField";
import type { AtomCountdownProps, AtomLeadFormProps, AtomSocialEmbedProps, AtomWilayaFinderProps } from "../puckAtomic.types";
import { AtomCountdownView, AtomLeadFormView, AtomSocialEmbedView, AtomWilayaFinderView } from "./atomicCommerceWidgetsViews";

export const AtomCountdownConfig: ComponentConfig<AtomCountdownProps> = {
  label: "Compte à rebours (Atom)",
  inline: true,
  defaultProps: { label: "OFFRE LIMITÉE", subtitle: "Stocks limités dans les 69 wilayas", endDate: "", countdownStyle: "dark-pro", accentColor: "", visibility: {} },
  fields: {
    label: { type: "text", label: "Titre" },
    subtitle: { type: "text", label: "Sous-titre" },
    endDate: { type: "text", label: "Date de fin ISO (ex: 2027-01-31T23:59:00Z)" },
    countdownStyle: {
      type: "select", label: "Thème visuel",
      options: [
        { label: "Dark Pro", value: "dark-pro" }, { label: "Minimal", value: "minimal-pill" },
        { label: "Sunset", value: "warm-sunset" }, { label: "Nordic", value: "nordic-fresh" },
        { label: "Y2K", value: "y2k-pink" }, { label: "Thème boutique", value: "theme-match" },
      ],
    },
    accentColor: { type: "custom", label: "Accent", render: ({ value, onChange }) => <ThemeColorField label="Accent" value={value} onChange={onChange} /> },
  },
  render: (props) => <AtomCountdownView {...props} />,
};

export const AtomLeadFormConfig: ComponentConfig<AtomLeadFormProps> = {
  label: "Formulaire / Newsletter (Atom)",
  inline: true,
  defaultProps: { title: "Restez informé de nos arrivages", subtitle: "Recevez nos nouvelles collections et ventes privées.", inputPlaceholder: "Votre e-mail ou téléphone", ctaLabel: "S'inscrire", visibility: {} },
  fields: {
    title: { type: "text", label: "Titre" },
    subtitle: { type: "text", label: "Sous-titre" },
    inputPlaceholder: { type: "text", label: "Placeholder" },
    ctaLabel: { type: "text", label: "Bouton" },
  },
  render: (props) => <AtomLeadFormView {...props} />,
};

export const AtomWilayaFinderConfig: ComponentConfig<AtomWilayaFinderProps> = {
  label: "Recherche Wilaya (Atom)",
  inline: true,
  defaultProps: { title: "Livraison dans les 69 wilayas", defaultDeliveryNote: "Expédition 24h–72h selon la destination", codLabel: "COD disponible", visibility: {} },
  fields: {
    title: { type: "text", label: "Titre" },
    defaultDeliveryNote: { type: "text", label: "Note délai livraison" },
    codLabel: { type: "text", label: "Badge paiement" },
  },
  render: (props) => <AtomWilayaFinderView {...props} />,
};

export const AtomSocialEmbedConfig: ComponentConfig<AtomSocialEmbedProps> = {
  label: "Lien Social Vérifié (Atom)",
  inline: true,
  defaultProps: { url: "https://www.instagram.com/", title: "Suivez l'atelier", description: "Nouveautés, coulisses et drops exclusifs.", ctaLabel: "Ouvrir", visibility: {} },
  fields: {
    url: { type: "text", label: "URL HTTPS autorisée (Instagram/TikTok/YouTube/Maps)" },
    title: { type: "text", label: "Titre" },
    description: { type: "text", label: "Description" },
    ctaLabel: { type: "text", label: "Bouton" },
  },
  render: (props) => <AtomSocialEmbedView {...props} />,
};
