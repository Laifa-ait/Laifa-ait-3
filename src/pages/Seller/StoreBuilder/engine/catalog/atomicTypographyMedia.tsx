import React from "react";
import type { ComponentConfig } from "@puckeditor/core";
import { MediaPickerField } from "../fields/MediaPickerField";
import { ThemeColorField } from "../fields/ThemeColorField";
import { ResponsiveVisibilityField } from "../fields/ResponsiveVisibilityField";
import type { AtomHeadingProps, AtomImageProps, AtomTextProps, AtomVideoProps } from "../puckAtomic.types";
import { OLMART_ATOMIC_LABELS } from "./atomicComponentTypes";
import { AtomHeadingView, AtomImageView, AtomTextView, AtomVideoView } from "./atomicTypographyMediaViews";

const VISIBILITY_FIELD = {
  type: "custom" as const,
  label: "Visibilité",
  render: ({ value, onChange }: { value: AtomHeadingProps["visibility"]; onChange: (v: AtomHeadingProps["visibility"]) => void }) => (
    <ResponsiveVisibilityField value={value} onChange={onChange} showAlignment={false} />
  ),
};

export const AtomHeadingConfig: ComponentConfig<AtomHeadingProps> = {
  label: OLMART_ATOMIC_LABELS.AtomHeading,
  inline: true,
  defaultProps: { text: "Titre de section", tag: "h2", fontSizePx: 28, weight: "700", align: "start", color: "", visibility: {} },
  fields: {
    text: { type: "text", label: "Texte (libre ou nom du produit)" },
    tag: {
      type: "select", label: "Niveau de titre",
      options: [{ label: "Principal (H1)", value: "h1" }, { label: "Section (H2)", value: "h2" }, { label: "Sous-titre (H3)", value: "h3" }, { label: "Carte (H4)", value: "h4" }],
    },
    fontSizePx: { type: "number", label: "Taille (px)", min: 14, max: 96 },
    weight: {
      type: "select", label: "Épaisseur",
      options: [{ label: "Normal", value: "400" }, { label: "Semi-gras", value: "600" }, { label: "Gras", value: "700" }, { label: "Extra-gras", value: "800" }],
    },
    align: { type: "radio", label: "Alignement", options: [{ label: "Début", value: "start" }, { label: "Centré", value: "center" }, { label: "Fin", value: "end" }] },
    color: { type: "custom", label: "Couleur", render: ({ value, onChange }) => <ThemeColorField label="Couleur" value={value} onChange={onChange} /> },
    visibility: VISIBILITY_FIELD,
  },
  render: (props) => <AtomHeadingView {...props} />,
};

export const AtomTextConfig: ComponentConfig<AtomTextProps> = {
  label: OLMART_ATOMIC_LABELS.AtomText,
  inline: true,
  defaultProps: { text: "Texte libre ou lié à la fiche produit.", fontSizePx: 15, maxWidthCh: 65, align: "start", color: "", visibility: {} },
  fields: {
    text: { type: "textarea", label: "Texte (supporte les champs produit/boutique)" },
    fontSizePx: { type: "number", label: "Taille (px)", min: 11, max: 32 },
    maxWidthCh: { type: "number", label: "Largeur de lecture (caractères)", min: 20, max: 120 },
    align: { type: "radio", label: "Alignement", options: [{ label: "Début", value: "start" }, { label: "Centré", value: "center" }, { label: "Fin", value: "end" }] },
    color: { type: "custom", label: "Couleur", render: ({ value, onChange }) => <ThemeColorField label="Couleur" value={value} onChange={onChange} /> },
    visibility: VISIBILITY_FIELD,
  },
  render: (props) => <AtomTextView {...props} />,
};

export const AtomImageConfig: ComponentConfig<AtomImageProps> = {
  label: OLMART_ATOMIC_LABELS.AtomImage,
  inline: true,
  defaultProps: { imageUrl: "", alt: "Visuel boutique", aspectRatio: "4/3", objectFit: "cover", focalPosition: "50% 50%", borderRadiusPx: 12, visibility: {} },
  fields: {
    imageUrl: { type: "custom", label: "Image", render: ({ value, onChange }) => <MediaPickerField label="Image" value={value} onChange={onChange} /> },
    alt: { type: "text", label: "Description de l'image" },
    aspectRatio: {
      type: "select", label: "Format",
      options: [{ label: "Auto", value: "auto" }, { label: "1:1 Carré", value: "1/1" }, { label: "4:5 Portrait", value: "4/5" }, { label: "4:3 Standard", value: "4/3" }, { label: "3:2 Photo", value: "3/2" }, { label: "16:9 Large", value: "16/9" }],
    },
    objectFit: { type: "radio", label: "Ajustement", options: [{ label: "Couvrir", value: "cover" }, { label: "Contenir", value: "contain" }] },
    focalPosition: { type: "text", label: "Point focal (ex: 50% 35%)" },
    borderRadiusPx: { type: "number", label: "Arrondi (px)", min: 0, max: 64 },
    visibility: VISIBILITY_FIELD,
  },
  render: (props) => <AtomImageView {...props} />,
};

export const AtomVideoConfig: ComponentConfig<AtomVideoProps> = {
  label: OLMART_ATOMIC_LABELS.AtomVideo,
  inline: true,
  defaultProps: { videoUrl: "", posterUrl: "", title: "Vidéo présentation", aspectRatio: "16/9", muted: true, borderRadiusPx: 12, visibility: {} },
  fields: {
    videoUrl: { type: "text", label: "Lien YouTube, Vimeo ou vidéo MP4 (HTTPS)" },
    posterUrl: { type: "text", label: "Image d'aperçu (optionnel)" },
    title: { type: "text", label: "Titre de la vidéo" },
    aspectRatio: { type: "select", label: "Format", options: [{ label: "16:9", value: "16/9" }, { label: "4:5 Vertical", value: "4/5" }, { label: "1:1 Carré", value: "1/1" }] },
    muted: { type: "radio", label: "Son par défaut", options: [{ label: "Muet", value: true }, { label: "Activé", value: false }] },
    borderRadiusPx: { type: "number", label: "Arrondi (px)", min: 0, max: 48 },
    visibility: VISIBILITY_FIELD,
  },
  render: (props) => <AtomVideoView {...props} />,
};
