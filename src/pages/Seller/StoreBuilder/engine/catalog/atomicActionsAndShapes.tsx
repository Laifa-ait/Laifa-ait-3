import React from "react";
import type { ComponentConfig } from "@puckeditor/core";
import { ThemeColorField } from "../fields/ThemeColorField";
import { ResponsiveVisibilityField } from "../fields/ResponsiveVisibilityField";
import type { AtomBadgeProps, AtomButtonProps, AtomIconName, AtomIconProps, AtomShapeProps } from "../puckAtomic.types";
import { OLMART_ATOMIC_LABELS } from "./atomicComponentTypes";
import { AtomBadgeView, AtomButtonView, AtomIconView, AtomShapeView } from "./atomicActionsAndShapesViews";

const VISIBILITY_FIELD = {
  type: "custom" as const,
  label: "Visibilité",
  render: ({ value, onChange }: { value: AtomButtonProps["visibility"]; onChange: (v: AtomButtonProps["visibility"]) => void }) => (
    <ResponsiveVisibilityField value={value} onChange={onChange} showAlignment={false} />
  ),
};

const ICON_LABELS: Array<{ label: string; value: AtomIconName }> = [
  { label: "Éclat", value: "sparkles" }, { label: "Livraison", value: "truck" },
  { label: "Bouclier", value: "shield" }, { label: "Étoile", value: "star" },
  { label: "Cœur", value: "heart" }, { label: "Promo (Flamme)", value: "flame" },
  { label: "Horloge", value: "clock" }, { label: "Localisation", value: "mapPin" },
  { label: "Téléphone", value: "phone" }, { label: "Panier", value: "bag" },
  { label: "Qualité", value: "award" }, { label: "Validé", value: "check" },
  { label: "Rapide", value: "zap" }, { label: "Cadeau", value: "gift" },
  { label: "Naturel", value: "leaf" }, { label: "Étiquette", value: "tag" },
];

export const AtomButtonConfig: ComponentConfig<AtomButtonProps> = {
  label: OLMART_ATOMIC_LABELS.AtomButton,
  inline: true,
  defaultProps: { label: "Découvrir", href: "#catalogue", variant: "primary", size: "md", borderRadiusPx: 10, fullWidth: false, color: "", visibility: {} },
  fields: {
    label: { type: "text", label: "Texte du bouton" },
    href: { type: "text", label: "Lien de destination" },
    variant: { type: "select", label: "Style", options: [{ label: "Principal", value: "primary" }, { label: "Secondaire", value: "secondary" }, { label: "Contour", value: "outline" }, { label: "Discret", value: "ghost" }] },
    size: { type: "radio", label: "Taille", options: [{ label: "S", value: "sm" }, { label: "M", value: "md" }, { label: "L", value: "lg" }] },
    borderRadiusPx: { type: "number", label: "Arrondi (px)", min: 0, max: 99 },
    fullWidth: { type: "radio", label: "Largeur", options: [{ label: "Auto", value: false }, { label: "100%", value: true }] },
    color: { type: "custom", label: "Couleur", render: ({ value, onChange }) => <ThemeColorField label="Couleur" value={value} onChange={onChange} /> },
    visibility: VISIBILITY_FIELD,
  },
  render: (props) => <AtomButtonView {...props} />,
};

export const AtomBadgeConfig: ComponentConfig<AtomBadgeProps> = {
  label: OLMART_ATOMIC_LABELS.AtomBadge,
  inline: true,
  defaultProps: { text: "Nouveau", variant: "soft", color: "", visibility: {} },
  fields: {
    text: { type: "text", label: "Texte du badge" },
    variant: { type: "radio", label: "Style", options: [{ label: "Plein", value: "solid" }, { label: "Doux", value: "soft" }, { label: "Contour", value: "outline" }] },
    color: { type: "custom", label: "Couleur", render: ({ value, onChange }) => <ThemeColorField label="Couleur" value={value} onChange={onChange} /> },
    visibility: VISIBILITY_FIELD,
  },
  render: (props) => <AtomBadgeView {...props} />,
};

export const AtomIconConfig: ComponentConfig<AtomIconProps> = {
  label: OLMART_ATOMIC_LABELS.AtomIcon,
  inline: true,
  defaultProps: { iconName: "sparkles", sizePx: 28, color: "", frameStyle: "soft-circle", label: "", visibility: {} },
  fields: {
    iconName: { type: "select", label: "Icône", options: ICON_LABELS },
    sizePx: { type: "number", label: "Taille (px)", min: 16, max: 96 },
    frameStyle: { type: "radio", label: "Cadre", options: [{ label: "Aucun", value: "none" }, { label: "Cercle", value: "soft-circle" }, { label: "Carré", value: "soft-square" }] },
    label: { type: "text", label: "Description (optionnel)" },
    color: { type: "custom", label: "Couleur", render: ({ value, onChange }) => <ThemeColorField label="Couleur" value={value} onChange={onChange} /> },
    visibility: VISIBILITY_FIELD,
  },
  render: (props) => <AtomIconView {...props} />,
};

export const AtomShapeConfig: ComponentConfig<AtomShapeProps> = {
  label: OLMART_ATOMIC_LABELS.AtomShape,
  inline: true,
  defaultProps: { shape: "wave", heightPx: 64, fillColor: "", flipY: false, visibility: {} },
  fields: {
    shape: { type: "select", label: "Forme", options: [{ label: "Vague", value: "wave" }, { label: "Arche", value: "arch" }, { label: "Forme organique", value: "blob" }, { label: "Courbe douce", value: "curve" }, { label: "Diagonale", value: "diagonal" }] },
    heightPx: { type: "number", label: "Hauteur (px)", min: 24, max: 240 },
    flipY: { type: "radio", label: "Orientation", options: [{ label: "Normale", value: false }, { label: "Inversée", value: true }] },
    fillColor: { type: "custom", label: "Couleur", render: ({ value, onChange }) => <ThemeColorField label="Couleur" value={value} onChange={onChange} /> },
    visibility: VISIBILITY_FIELD,
  },
  render: (props) => <AtomShapeView {...props} />,
};
