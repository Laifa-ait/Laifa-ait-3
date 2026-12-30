import type { Slot } from "@puckeditor/core";
import type { CountdownBannerStyle } from "../../../../components/Store/sections/LiveCountdownBanner";
import type { NodeResponsiveStyleMap } from "../../../../types/studioStyleAst";
import type { ResponsiveVisibilityValue } from "./puck.types";

export type OlmartAtomicComponentType =
  | "AtomHeading" | "AtomText" | "AtomImage" | "AtomVideo"
  | "AtomButton" | "AtomBadge" | "AtomIcon" | "AtomShape"
  | "AtomCard" | "AtomTabs" | "AtomAccordion" | "AtomCarousel"
  | "AtomCountdown" | "AtomLeadForm" | "AtomWilayaFinder" | "AtomSocialEmbed";

export interface AtomicCommonProps {
  isLocked?: boolean;
  visibility?: ResponsiveVisibilityValue;
  styleAst?: NodeResponsiveStyleMap;
}

export interface AtomHeadingProps extends AtomicCommonProps {
  text: string;
  tag: "h1" | "h2" | "h3" | "h4";
  fontSizePx: number;
  weight: "400" | "600" | "700" | "800";
  align: "start" | "center" | "end";
  color?: string;
}

export interface AtomTextProps extends AtomicCommonProps {
  text: string;
  fontSizePx: number;
  maxWidthCh: number;
  align: "start" | "center" | "end";
  color?: string;
}

export interface AtomImageProps extends AtomicCommonProps {
  imageUrl: string;
  alt: string;
  aspectRatio: "auto" | "1/1" | "4/5" | "4/3" | "16/9" | "3/2";
  objectFit: "cover" | "contain";
  focalPosition: string;
  borderRadiusPx: number;
}

export interface AtomVideoProps extends AtomicCommonProps {
  videoUrl: string;
  posterUrl?: string;
  title: string;
  aspectRatio: "16/9" | "4/5" | "1/1";
  muted: boolean;
  borderRadiusPx: number;
}

export interface AtomButtonProps extends AtomicCommonProps {
  label: string;
  href: string;
  variant: "primary" | "secondary" | "outline" | "ghost";
  size: "sm" | "md" | "lg";
  borderRadiusPx: number;
  fullWidth: boolean;
  color?: string;
}

export interface AtomBadgeProps extends AtomicCommonProps {
  text: string;
  variant: "solid" | "soft" | "outline";
  color?: string;
}

export type AtomIconName =
  | "sparkles" | "truck" | "shield" | "star" | "heart" | "flame"
  | "clock" | "mapPin" | "phone" | "bag" | "award" | "check"
  | "zap" | "gift" | "leaf" | "tag";

export interface AtomIconProps extends AtomicCommonProps {
  iconName: AtomIconName;
  sizePx: number;
  color?: string;
  frameStyle: "none" | "soft-circle" | "soft-square";
  label?: string;
}

export interface AtomShapeProps extends AtomicCommonProps {
  shape: "wave" | "arch" | "blob" | "curve" | "diagonal";
  heightPx: number;
  fillColor?: string;
  flipY: boolean;
}

export interface AtomCardProps extends AtomicCommonProps {
  boundProductId?: string;
  backgroundColor?: string;
  borderRadiusPx: number;
  paddingPx: number;
  bordered: boolean;
  shadow: "none" | "sm" | "md" | "lg";
  children: Slot;
}

export interface AtomTabItem { label: string; body: string; }
export interface AtomTabsProps extends AtomicCommonProps {
  items: AtomTabItem[];
  accentColor?: string;
}

export interface AtomAccordionItem { title: string; body: string; }
export interface AtomAccordionProps extends AtomicCommonProps {
  items: AtomAccordionItem[];
}

export interface AtomCarouselSlide { imageUrl: string; caption?: string; }
export interface AtomCarouselProps extends AtomicCommonProps {
  slides: AtomCarouselSlide[];
  aspectRatio: "16/9" | "4/3" | "1/1";
  borderRadiusPx: number;
}

export interface AtomCountdownProps extends AtomicCommonProps {
  label: string;
  subtitle: string;
  endDate: string;
  countdownStyle: CountdownBannerStyle;
  accentColor?: string;
}

export interface AtomLeadFormProps extends AtomicCommonProps {
  title: string;
  subtitle: string;
  inputPlaceholder: string;
  ctaLabel: string;
}

export interface AtomWilayaFinderProps extends AtomicCommonProps {
  title: string;
  defaultDeliveryNote: string;
  codLabel: string;
}

export interface AtomSocialEmbedProps extends AtomicCommonProps {
  url: string;
  title: string;
  description: string;
  ctaLabel: string;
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
