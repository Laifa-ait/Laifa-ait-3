import {
  AtomHeadingConfig,
  AtomImageConfig,
  AtomTextConfig,
  AtomVideoConfig,
} from "./atomicTypographyMedia";
import {
  AtomBadgeConfig,
  AtomButtonConfig,
  AtomIconConfig,
  AtomShapeConfig,
} from "./atomicActionsAndShapes";
import {
  AtomAccordionConfig,
  AtomCardConfig,
  AtomCarouselConfig,
  AtomTabsConfig,
} from "./atomicCardAndDisclosure";
import {
  AtomCountdownConfig,
  AtomLeadFormConfig,
  AtomSocialEmbedConfig,
  AtomWilayaFinderConfig,
} from "./atomicCommerceWidgets";

export {
  OLMART_ATOMIC_COMPONENT_TYPES,
  OLMART_ATOMIC_LABELS,
} from "./atomicComponentTypes";

export const OLMART_ATOMIC_COMPONENTS = {
  AtomHeading: AtomHeadingConfig,
  AtomText: AtomTextConfig,
  AtomImage: AtomImageConfig,
  AtomVideo: AtomVideoConfig,
  AtomButton: AtomButtonConfig,
  AtomBadge: AtomBadgeConfig,
  AtomIcon: AtomIconConfig,
  AtomShape: AtomShapeConfig,
  AtomCard: AtomCardConfig,
  AtomTabs: AtomTabsConfig,
  AtomAccordion: AtomAccordionConfig,
  AtomCarousel: AtomCarouselConfig,
  AtomCountdown: AtomCountdownConfig,
  AtomLeadForm: AtomLeadFormConfig,
  AtomWilayaFinder: AtomWilayaFinderConfig,
  AtomSocialEmbed: AtomSocialEmbedConfig,
};
