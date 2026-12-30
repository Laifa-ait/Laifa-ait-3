import React from "react";
import { Play } from "lucide-react";
import type { CustomPageSection, CustomPageTheme } from "../../../domains/seller/customPage.types";
import { ArtisticFrameWrapper } from "../ArtisticFrameWrapper";
import { EditorialHeading } from "../EditorialHeading";
import { ELEGANT_HERO_FALLBACK_IMG } from "./hero/HeroMinimalTextAndGuides";
import { safeNavigationHref } from "./safeNavigationHref";
import { buildSectionContainerStyle, SectionDividerRenderer } from "./sectionStyleHelper";

interface SectionShowcaseVideoProps {
  section: CustomPageSection;
  theme: CustomPageTheme;
  wrapperClass: string;
  widthClass: string;
  alignClass: string;
  radiusClass: string;
  cardShadowClass: string;
  accentColor: string;
  headingColor: string;
  subtitleColor?: string;
  cardBgColor: string;
  cardBorderColor: string;
  badgeBgColor: string;
  badgeTextColor: string;
  imgFilterCss?: string;
  btnInlineStyle: React.CSSProperties;
  isEditable?: boolean;
  onSelect?: () => void;
  isSubActive: (subElement: string) => boolean;
  handleSubElementClick: (subElement: string, e: React.MouseEvent) => void;
  onImgFallback: (e: React.SyntheticEvent<HTMLImageElement>) => void;
}

export const SectionShowcaseVideo: React.FC<SectionShowcaseVideoProps> = ({
  section,
  theme,
  wrapperClass,
  widthClass,
  alignClass,
  radiusClass,
  cardShadowClass,
  accentColor,
  headingColor,
  subtitleColor,
  cardBgColor,
  cardBorderColor,
  badgeBgColor,
  badgeTextColor,
  imgFilterCss,
  btnInlineStyle,
  isEditable,
  onSelect,
  isSubActive,
  handleSubElementClick,
  onImgFallback,
}) => {
  const [failedVideoUrl, setFailedVideoUrl] = React.useState<string | null>(null);
  const styles = section.styles || {};
  const rawSettings = (section.settings || {}) as Record<string, unknown>;
  const rawVideo = String(rawSettings.videoUrl || "").trim();
  const videoUrl = safeNavigationHref(rawVideo) || "";
  const isVideoBroken = Boolean(videoUrl && failedVideoUrl === videoUrl);
  if (!isEditable && !videoUrl) return null;

  const posterUrl =
    safeNavigationHref(String(rawSettings.coverImageUrl || rawSettings.posterUrl || "")) ||
    ELEGANT_HERO_FALLBACK_IMG;
  const isAutoplay = Boolean(rawSettings.autoplay);

  return (
    <div
      onClick={isEditable ? onSelect : undefined}
      className={wrapperClass}
      style={buildSectionContainerStyle(styles, "transparent", "var(--store-secondary, #17191C)", theme)}
    >
      <div className={widthClass}>
        {Boolean(rawSettings.title) && (
          <EditorialHeading
            as="h2"
            text={String(rawSettings.title)}
            theme={theme}
            sectionStyles={styles}
            accentColorOverride={styles.kickerColor || accentColor}
            isEditable={isEditable}
            editConfig={{ sectionId: section.id, settingKey: "title", alsoUpdateSectionTitle: true }}
            onClick={(e) => handleSubElementClick("title", e)}
            style={{ color: headingColor }}
            className={`text-xl @3xl/store:text-2xl font-extrabold ${rawSettings.subtitle ? "mb-1.5" : "mb-4"} break-words ${alignClass} ${isSubActive("title") ? "ring-2 ring-[#2563EB] rounded" : ""}`}
          />
        )}
        {Boolean(rawSettings.subtitle) && (
          <p
            data-testid="showcase-video-subtitle"
            onClick={(e) => handleSubElementClick("subtitle", e)}
            style={{ color: subtitleColor }}
            className={`text-sm opacity-80 mb-4 break-words ${alignClass} ${isSubActive("subtitle") ? "ring-2 ring-[#2563EB] rounded" : ""}`}
          >
            {String(rawSettings.subtitle)}
          </p>
        )}
        <ArtisticFrameWrapper
          shape={styles.frameShape}
          theme={theme}
          caption={String(rawSettings.title || "En Coulisses")}
          fallbackRadiusClass={radiusClass}
          className={cardShadowClass}
          style={{ backgroundColor: cardBgColor, borderColor: cardBorderColor }}
        >
          <div
            className="relative aspect-video bg-slate-900 overflow-hidden"
            style={{ backgroundColor: styles.overlayColor || "#090D16" }}
            onClick={(e) => handleSubElementClick("background", e)}
          >
            {videoUrl && !isVideoBroken ? (
              <video
                src={videoUrl}
                poster={posterUrl}
                controls
                playsInline
                autoPlay={isAutoplay}
                aria-label={String(rawSettings.title || "Vidéo de présentation")}
                loop={Boolean(rawSettings.loop)}
                muted={isAutoplay || rawSettings.muted !== false}
                onError={() => setFailedVideoUrl(videoUrl)}
                style={{ filter: imgFilterCss }}
                className="w-full h-full object-cover"
              />
            ) : (
              <div data-testid="showcase-video-fallback" className="relative w-full h-full flex items-center justify-center">
                <img
                  src={posterUrl}
                  alt="Aperçu vidéo"
                  style={{ filter: imgFilterCss }}
                  onError={onImgFallback}
                  className="w-full h-full object-cover opacity-60"
                />
                <div className="absolute inset-0 flex flex-col items-center justify-center text-white p-4 text-center">
                  <div className="w-14 h-14 rounded-full flex items-center justify-center shadow-xl mb-2" style={btnInlineStyle}>
                    <Play className="w-6 h-6 fill-current ms-0.5" />
                  </div>
                  <span className="text-xs font-bold px-3 py-1 rounded-full" style={{ backgroundColor: badgeBgColor, color: badgeTextColor }}>
                    {isEditable
                      ? isVideoBroken
                        ? "Impossible de charger la vidéo — vérifiez l'adresse MP4/WebM dans l'inspecteur"
                        : "Ajoutez l'adresse MP4/WebM de votre vidéo dans l'onglet Contenu"
                      : "Vidéo momentanément indisponible"}
                  </span>
                </div>
              </div>
            )}
          </div>
        </ArtisticFrameWrapper>
      </div>
      <SectionDividerRenderer divider={styles.divider} color={styles.dividerColor} theme={theme} />
    </div>
  );
};
