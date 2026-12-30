import React, { useId } from "react";
import type {
  ArtisticAmbientLighting,
  ArtisticCardMaterial,
  ArtisticSurfaceTexture,
  CustomPageSectionStyles,
  CustomPageTheme,
} from "../../domains/seller/customPage.types";
import { DEFAULT_MODERN_THEME } from "../../pages/Seller/StoreBuilder/constants/studioThemeDefaults";

interface ArtisticAtmosphereLayerProps {
  theme?: CustomPageTheme | null;
  sectionStyles?: CustomPageSectionStyles;
  isDarkMode?: boolean;
  className?: string;
}

export function resolveCardMaterialClasses(
  themeMaterial?: ArtisticCardMaterial,
  sectionMaterial?: ArtisticCardMaterial,
  isDarkSection = false
): string {
  const active = sectionMaterial || themeMaterial || "solid-matte";
  if (active === "frosted-crystal") {
    return isDarkSection
      ? "backdrop-blur-xl bg-black/25 border border-white/20 shadow-[0_12px_32px_rgba(0,0,0,0.20)]"
      : "backdrop-blur-xl bg-white/80 border border-white/60 shadow-[0_8px_28px_rgba(15,23,42,0.05)]";
  }
  if (active === "velvet-shadow") {
    return isDarkSection
      ? "backdrop-blur-md bg-slate-900/60 border border-white/15 shadow-[0_16px_42px_-6px_rgba(0,0,0,0.35)]"
      : "bg-[var(--store-surface,#FFFFFF)] border border-slate-200/80 shadow-[0_14px_38px_-8px_rgba(15,23,42,0.10)]";
  }
  return "";
}

const FILM_GRAIN_PRIMARY_URI =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='113' height='113' viewBox='0 0 113 113'%3E%3Cg fill='%23141414' fill-opacity='0.09'%3E%3Ccircle cx='7' cy='11' r='0.7'/%3E%3Ccircle cx='29' cy='5' r='0.5'/%3E%3Ccircle cx='53' cy='19' r='0.6'/%3E%3Ccircle cx='79' cy='9' r='0.7'/%3E%3Ccircle cx='103' cy='23' r='0.5'/%3E%3Ccircle cx='17' cy='37' r='0.6'/%3E%3Ccircle cx='43' cy='41' r='0.5'/%3E%3Ccircle cx='67' cy='33' r='0.7'/%3E%3Ccircle cx='91' cy='47' r='0.6'/%3E%3Ccircle cx='13' cy='61' r='0.5'/%3E%3Ccircle cx='37' cy='67' r='0.7'/%3E%3Ccircle cx='61' cy='59' r='0.5'/%3E%3Ccircle cx='83' cy='73' r='0.6'/%3E%3Ccircle cx='107' cy='63' r='0.7'/%3E%3Ccircle cx='23' cy='89' r='0.5'/%3E%3Ccircle cx='49' cy='83' r='0.6'/%3E%3Ccircle cx='73' cy='97' r='0.7'/%3E%3Ccircle cx='97' cy='87' r='0.5'/%3E%3Ccircle cx='9' cy='107' r='0.6'/%3E%3Ccircle cx='39' cy='109' r='0.5'/%3E%3Ccircle cx='65' cy='103' r='0.6'/%3E%3Ccircle cx='89' cy='111' r='0.7'/%3E%3C/g%3E%3C/svg%3E\")";

const FILM_GRAIN_SECONDARY_URI =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='167' height='167' viewBox='0 0 167 167'%3E%3Cg fill='%2357534E' fill-opacity='0.07'%3E%3Crect x='14' y='19' width='1.2' height='1.2'/%3E%3Crect x='61' y='11' width='1' height='1'/%3E%3Crect x='118' y='27' width='1.2' height='1.2'/%3E%3Crect x='151' y='43' width='1' height='1'/%3E%3Crect x='33' y='58' width='1.1' height='1.1'/%3E%3Crect x='89' y='52' width='1' height='1'/%3E%3Crect x='139' y='79' width='1.2' height='1.2'/%3E%3Crect x='19' y='96' width='1' height='1'/%3E%3Crect x='74' y='108' width='1.1' height='1.1'/%3E%3Crect x='127' y='119' width='1' height='1'/%3E%3Crect x='47' y='138' width='1.2' height='1.2'/%3E%3Crect x='101' y='149' width='1' height='1'/%3E%3Crect x='158' y='142' width='1.1' height='1.1'/%3E%3C/g%3E%3C/svg%3E\")";

const COTTON_PAPER_WEAVE_URI =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='97' height='97' viewBox='0 0 97 97'%3E%3Cg stroke='%2378716C' stroke-opacity='0.06' stroke-width='0.6' fill='none'%3E%3Cpath d='M0 17h31M43 17h54M12 41h42M68 41h29M0 67h53M64 67h33M21 89h49'/%3E%3Cpath d='M19 0v28M19 42v55M57 0v49M57 62v35M83 11v39M83 61v36'/%3E%3C/g%3E%3C/svg%3E\")";

export const ArtisticAtmosphereLayer: React.FC<ArtisticAtmosphereLayerProps> = React.memo(({
  theme,
  sectionStyles,
  isDarkMode = false,
  className = "",
}) => {
  const uid = useId().replace(/:/g, "");
  const rawTexture: ArtisticSurfaceTexture =
    sectionStyles?.surfaceTexture || theme?.surfaceTexture || "none";
  // Map legacy zellige-watermark cleanly to architectural-grid
  const surfaceTexture: ArtisticSurfaceTexture =
    rawTexture === "zellige-watermark" ? "architectural-grid" : rawTexture;
  const ambientLighting: ArtisticAmbientLighting =
    sectionStyles?.ambientLighting || theme?.ambientLighting || "natural";

  if (surfaceTexture === "none" && ambientLighting === "natural") {
    return null;
  }

  const accentColor =
    theme?.accentColor || theme?.primaryColor || DEFAULT_MODERN_THEME.accentColor || "#2563EB";
  const primaryColor =
    theme?.primaryColor || DEFAULT_MODERN_THEME.primaryColor || "#0F172A";

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 overflow-hidden z-0 select-none ${className}`}
    >
      {ambientLighting === "golden-hour" && (
        <div
          className="absolute -top-24 inset-x-0 h-[460px] opacity-30 transition-opacity duration-700"
          style={{
            background:
              "radial-gradient(ellipse 85% 65% at 50% 0%, rgba(217, 119, 6, 0.16) 0%, rgba(251, 191, 36, 0.08) 45%, transparent 100%)",
          }}
        />
      )}

      {ambientLighting === "spotlight-atelier" && (
        <div
          className="absolute inset-0"
          style={{
            background: isDarkMode
              ? "radial-gradient(circle at 50% 30%, rgba(255,255,255,0.08) 0%, transparent 56%, rgba(2,6,23,0.42) 100%)"
              : "radial-gradient(circle at 50% 30%, rgba(255,255,255,0.82) 0%, rgba(255,255,255,0) 58%, rgba(20,20,20,0.045) 100%)",
          }}
        />
      )}

      {ambientLighting === "neon-aura" && (
        <>
          <div
            className="absolute top-10 start-1/5 w-96 h-96 rounded-full blur-3xl opacity-[0.14]"
            style={{ backgroundColor: accentColor }}
          />
          <div
            className="absolute bottom-14 end-1/5 w-[26rem] h-[26rem] rounded-full blur-3xl opacity-[0.09]"
            style={{ backgroundColor: primaryColor }}
          />
        </>
      )}

      {surfaceTexture === "film-grain" && (
        <div
          className={`absolute inset-0 ${isDarkMode ? "opacity-55 mix-blend-screen invert" : "opacity-60"}`}
          style={{
            backgroundImage: `${FILM_GRAIN_PRIMARY_URI}, ${FILM_GRAIN_SECONDARY_URI}`,
            backgroundSize: "113px 113px, 167px 167px",
            backgroundPosition: "0 0, 29px 43px",
          }}
        />
      )}

      {surfaceTexture === "cotton-paper" && (
        <div
          className="absolute inset-0 opacity-75"
          style={{
            backgroundImage: `${COTTON_PAPER_WEAVE_URI}, ${FILM_GRAIN_PRIMARY_URI}`,
            backgroundSize: "97px 97px, 113px 113px",
            backgroundPosition: "0 0, 17px 23px",
          }}
        />
      )}

      {surfaceTexture === "silk-mesh" && (
        <div
          className="absolute inset-0 opacity-35"
          style={{
            backgroundImage: `
              radial-gradient(ellipse 60% 50% at 12% 12%, color-mix(in srgb, ${accentColor} 13%, transparent) 0px, transparent 60%),
              radial-gradient(ellipse 55% 45% at 88% 22%, color-mix(in srgb, ${primaryColor} 10%, transparent) 0px, transparent 60%),
              radial-gradient(ellipse 70% 45% at 50% 95%, color-mix(in srgb, ${accentColor} 7%, transparent) 0px, transparent 65%)
            `,
          }}
        />
      )}

      {surfaceTexture === "architectural-grid" && (
        <svg className="absolute inset-0 w-full h-full opacity-[0.06]">
          <defs>
            <pattern id={`arch-grid-${uid}`} width="48" height="48" patternUnits="userSpaceOnUse">
              <path d="M 48 0 L 0 0 0 48" fill="none" stroke={primaryColor} strokeWidth="0.75" strokeOpacity="0.4" />
              <path d="M -3 0 L 3 0 M 0 -3 L 0 3" stroke={accentColor} strokeWidth="1" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill={`url(#arch-grid-${uid})`} />
        </svg>
      )}
    </div>
  );
});
