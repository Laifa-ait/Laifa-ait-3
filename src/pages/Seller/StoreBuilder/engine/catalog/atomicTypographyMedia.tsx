import React from "react";
import type { ComponentConfig } from "@puckeditor/core";
import { MediaPickerField } from "../fields/MediaPickerField";
import { ThemeColorField } from "../fields/ThemeColorField";
import type { AtomHeadingProps, AtomImageProps, AtomTextProps, AtomVideoProps } from "../puckAtomic.types";
import { AtomHeadingView, AtomImageView, AtomTextView, AtomVideoView } from "./atomicTypographyMediaViews";

export const AtomHeadingConfig: ComponentConfig<AtomHeadingProps> = {
  label: "Titre (Atom)",
  inline: true,
  defaultProps: { text: "Titre de section", tag: "h2", fontSizePx: 28, weight: "700", align: "start", color: "", visibility: {} },
  fields: {
    text: { type: "text", label: "Texte (supporte {{product.name}})" },
    tag: {
      type: "select", label: "Balise sémantique",
      options: [{ label: "H1 (Principal)", value: "h1" }, { label: "H2 (Section)", value: "h2" }, { label: "H3 (Sous-titre)", value: "h3" }, { label: "H4 (Carte)", value: "h4" }],
    },
    fontSizePx: { type: "number", label: "Taille (px)", min: 14, max: 96 },
    weight: {
      type: "select", label: "Graisse",
      options: [{ label: "Normal (400)", value: "400" }, { label: "Semi-gras (600)", value: "600" }, { label: "Gras (700)", value: "700" }, { label: "Extra-gras (800)", value: "800" }],
    },
    align: { type: "radio", label: "Alignement", options: [{ label: "Début", value: "start" }, { label: "Centré", value: "center" }, { label: "Fin", value: "end" }] },
    color: { type: "custom", label: "Couleur", render: ({ value, onChange }) => <ThemeColorField label="Couleur" value={value} onChange={onChange} /> },
  },
  render: (props) => <AtomHeadingView {...props} />,
};

export const AtomTextConfig: ComponentConfig<AtomTextProps> = {
  label: "Paragraphe (Atom)",
  inline: true,
  defaultProps: { text: "Texte libre ou lié via {{product.description}}.", fontSizePx: 15, maxWidthCh: 65, align: "start", color: "", visibility: {} },
  fields: {
    text: { type: "textarea", label: "Texte (supporte {{product.*}} / {{store.*}})" },
    fontSizePx: { type: "number", label: "Taille (px)", min: 11, max: 32 },
    maxWidthCh: { type: "number", label: "Largeur de lecture (ch)", min: 20, max: 120 },
    align: { type: "radio", label: "Alignement", options: [{ label: "Début", value: "start" }, { label: "Centré", value: "center" }, { label: "Fin", value: "end" }] },
    color: { type: "custom", label: "Couleur", render: ({ value, onChange }) => <ThemeColorField label="Couleur" value={value} onChange={onChange} /> },
  },
  render: (props) => <AtomTextView {...props} />,
};

export const AtomImageConfig: ComponentConfig<AtomImageProps> = {
  label: "Image (Atom)",
  inline: true,
  defaultProps: { imageUrl: "", alt: "Visuel boutique", aspectRatio: "4/3", objectFit: "cover", focalPosition: "50% 50%", borderRadiusPx: 12, visibility: {} },
  fields: {
    imageUrl: { type: "custom", label: "Source image (ou {{product.image}})", render: ({ value, onChange }) => <MediaPickerField label="Image" value={value} onChange={onChange} /> },
    alt: { type: "text", label: "Texte alternatif (SEO / a11y)" },
    aspectRatio: {
      type: "select", label: "Ratio",
      options: [{ label: "Auto", value: "auto" }, { label: "1:1 Carré", value: "1/1" }, { label: "4:5 Portrait", value: "4/5" }, { label: "4:3 Standard", value: "4/3" }, { label: "3:2 Photo", value: "3/2" }, { label: "16:9 Large", value: "16/9" }],
    },
    objectFit: { type: "radio", label: "Ajustement", options: [{ label: "Couvrir", value: "cover" }, { label: "Contenir", value: "contain" }] },
    focalPosition: { type: "text", label: "Point focal (ex: 50% 35%)" },
    borderRadiusPx: { type: "number", label: "Arrondi (px)", min: 0, max: 64 },
  },
  render: (props) => <AtomImageView {...props} />,
};

export const AtomVideoConfig: ComponentConfig<AtomVideoProps> = {
  label: "Vidéo (Atom)",
  inline: true,
  defaultProps: { videoUrl: "", posterUrl: "", title: "Vidéo présentation", aspectRatio: "16/9", muted: true, borderRadiusPx: 12, visibility: {} },
  fields: {
    videoUrl: { type: "text", label: "URL YouTube / Vimeo / MP4 (HTTPS)" },
    posterUrl: { type: "text", label: "Image d'aperçu (optionnel)" },
    title: { type: "text", label: "Titre accessible" },
    aspectRatio: { type: "select", label: "Format", options: [{ label: "16:9", value: "16/9" }, { label: "4:5 Vertical", value: "4/5" }, { label: "1:1 Carré", value: "1/1" }] },
    muted: { type: "radio", label: "Son par défaut", options: [{ label: "Muet", value: true }, { label: "Activé", value: false }] },
    borderRadiusPx: { type: "number", label: "Arrondi (px)", min: 0, max: 48 },
  },
  render: (props) => <AtomVideoView {...props} />,
};
