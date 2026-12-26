import type { Slot } from "@puckeditor/core";
import type { CountdownBannerStyle } from "../../../../components/Store/sections/LiveCountdownBanner";
import type { NodeResponsiveStyleMap } from "../../../../types/studioStyleAst";
import type { ResponsiveVisibilityValue } from "./puck.types";

export type OlmartAtomicComponentType =
  | "AtomHeading" | "AtomText" | "AtomImage" | "AtomVideo"
  | "AtomButton" | "AtomBadge" | "AtomIcon" | "AtomShape"
  | "AtomCard" | "AtomTabs" | "AtomAccordion" | "AtomCarousel"
  | "AtomCountdown" | "AtomLeadForm" | "AtomWilayaFinder" | "AtomSocialEmbed";

export interface AtomHeadingProps {
  text: string;
  tag: "h1" | "h2" | "h3" | "h4";
  fontSizePx: number;
  weight: "400" | "600" | "700" | "800";
  align: "start" | "center" | "end";
  color?: string;
  visibility?: ResponsiveVisibilityValue;
  styleAst?: NodeResponsiveStyleMap;
}

export interface AtomTextProps {
  text: string;
  fontSizePx: number;
  maxWidthCh: number;
  align: "start" | "center" | "end";
  color?: string;
  visibility?: ResponsiveVisibilityValue;
  styleAst?: NodeResponsiveStyleMap;
}

export interface AtomImageProps {
  imageUrl: string;
  alt: string;
  aspectRatio: "auto" | "1/1" | "4/5" | "4/3" | "16/9" | "3/2";
  objectFit: "cover" | "contain";
  focalPosition: string;
  borderRadiusPx: number;
  visibility?: ResponsiveVisibilityValue;
  styleAst?: NodeResponsiveStyleMap;
}

export interface AtomVideoProps {
  videoUrl: string;
  posterUrl?: string;
  title: string;
  aspectRatio: "16/9" | "4/5" | "1/1";
  muted: boolean;
  borderRadiusPx: number;
  visibility?: ResponsiveVisibilityValue;
}

export interface AtomButtonProps {
  label: string;
  href: string;
  variant: "primary" | "secondary" | "outline" | "ghost";
  size: "sm" | "md" | "lg";
  borderRadiusPx: number;
  fullWidth: boolean;
  color?: string;
  visibility?: ResponsiveVisibilityValue;
}

export interface AtomBadgeProps {
  text: string;
  variant: "solid" | "soft" | "outline";
  color?: string;
  visibility?: ResponsiveVisibilityValue;
}

export type AtomIconName =
  | "sparkles" | "truck" | "shield" | "star" | "heart" | "flame"
  | "clock" | "mapPin" | "phone" | "bag" | "award" | "check"
  | "zap" | "gift" | "leaf" | "tag";

export interface AtomIconProps {
  iconName: AtomIconName;
  sizePx: number;
  color?: string;
  frameStyle: "none" | "soft-circle" | "soft-square";
  label?: string;
  visibility?: ResponsiveVisibilityValue;
}

export interface AtomShapeProps {
  shape: "wave" | "arch" | "blob" | "curve" | "diagonal";
  heightPx: number;
  fillColor?: string;
  flipY: boolean;
  visibility?: ResponsiveVisibilityValue;
}

export interface AtomCardProps {
  boundProductId?: string;
  backgroundColor?: string;
  borderRadiusPx: number;
  paddingPx: number;
  bordered: boolean;
  shadow: "none" | "sm" | "md" | "lg";
  visibility?: ResponsiveVisibilityValue;
  styleAst?: NodeResponsiveStyleMap;
  children: Slot;
}

export interface AtomTabItem { label: string; body: string; }
export interface AtomTabsProps {
  items: AtomTabItem[];
  accentColor?: string;
  visibility?: ResponsiveVisibilityValue;
}

export interface AtomAccordionItem { title: string; body: string; }
export interface AtomAccordionProps {
  items: AtomAccordionItem[];
  visibility?: ResponsiveVisibilityValue;
}

export interface AtomCarouselSlide { imageUrl: string; caption?: string; }
export interface AtomCarouselProps {
  slides: AtomCarouselSlide[];
  aspectRatio: "16/9" | "4/3" | "1/1";
  borderRadiusPx: number;
  visibility?: ResponsiveVisibilityValue;
}

export interface AtomCountdownProps {
  label: string;
  subtitle: string;
  endDate: string;
  countdownStyle: CountdownBannerStyle;
  accentColor?: string;
  visibility?: ResponsiveVisibilityValue;
}

export interface AtomLeadFormProps {
  title: string;
  subtitle: string;
  inputPlaceholder: string;
  ctaLabel: string;
  visibility?: ResponsiveVisibilityValue;
}

export interface AtomWilayaFinderProps {
  title: string;
  defaultDeliveryNote: string;
  codLabel: string;
  visibility?: ResponsiveVisibilityValue;
}

export interface AtomSocialEmbedProps {
  url: string;
  title: string;
  description: string;
  ctaLabel: string;
  visibility?: ResponsiveVisibilityValue;
}

export type OlmartAtomicComponentPropsMap = {
  AtomHeading: AtomHeadingProps;
  AtomText: AtomTextProps;
  AtomImage: AtomImageProps;
  AtomVideo: AtomVideoProps;
  AtomButton: AtomButtonProps;
  AtomBadge: AtomBadgeProps;
  AtomIcon: AtomIconProps;
  AtomShape: AtomShapeProps;
  AtomCard: AtomCardProps;
  AtomTabs: AtomTabsProps;
  AtomAccordion: AtomAccordionProps;
  AtomCarousel: AtomCarouselProps;
  AtomCountdown: AtomCountdownProps;
  AtomLeadForm: AtomLeadFormProps;
  AtomWilayaFinder: AtomWilayaFinderProps;
  AtomSocialEmbed: AtomSocialEmbedProps;
};
