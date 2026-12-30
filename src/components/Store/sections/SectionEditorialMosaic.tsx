import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import type {
  CustomPageSection,
  CustomPageTheme,
  EditorialMosaicSettings,
  EditorialMosaicTile,
} from "../../../domains/seller/customPage.types";
import type { Product } from "../../../domains/product/product.types";
import {
  buildSectionContainerStyle,
  resolveAnimationClass,
  resolveBorderRadiusClass,
  resolveContainerWidthClass,
  resolveSectionImageFilterCss,
  resolveShadowClass,
  SectionDividerRenderer,
} from "./sectionStyleHelper";
import { EditorialHeading } from "../EditorialHeading";
import { handleSmartLinkClick, safeNavigationHref } from "./safeNavigationHref";
import { isDarkColor } from "./themeColorUtils";
import { STUDIO_MEDIA_ASSETS } from "../../../pages/Seller/StoreBuilder/constants/studioThemeDefaults";

interface SectionEditorialMosaicProps {
  section: CustomPageSection<"editorial_mosaic">;
  theme: CustomPageTheme;
  products?: Product[];
  isEditable?: boolean;
  isSelected?: boolean;
  onSelect?: () => void;
  onSubElementClick?: (subElement: string, e: React.MouseEvent) => void;
  activeSubElement?: string | null;
}

const FALLBACK_IMAGES = [
  STUDIO_MEDIA_ASSETS.fashion,
  STUDIO_MEDIA_ASSETS.interior,
  STUDIO_MEDIA_ASSETS.beauty,
];

export const SectionEditorialMosaic: React.FC<SectionEditorialMosaicProps> = ({
  section,
  theme,
  products = [],
  isEditable,
  isSelected,
  onSelect,
  onSubElementClick,
  activeSubElement,
}) => {
  const navigate = useNavigate();
  const [brokenTiles, setBrokenTiles] = useState<Record<string, boolean>>({});
  const styles = section.styles || {};
  const settings = (section.settings || { tiles: [] }) as EditorialMosaicSettings;
  const rawSettings = settings as unknown as Record<string, unknown>;
  const tiles: EditorialMosaicTile[] = Array.isArray(settings.tiles) ? settings.tiles : [];
  const layout = settings.layout || "hero-left";
  const textPlacement = settings.textPlacement === "below" ? "below" : "overlay";
  const isDarkCanvas = isDarkColor(styles.backgroundColor || theme.canvasColor);
  const radiusClass = resolveBorderRadiusClass(styles.borderRadius);
  const widthClass = resolveContainerWidthClass(styles.containerWidth);
  const accentColor = styles.iconColor || styles.buttonBgColor || theme.primaryColor || "#111111";
  const headingColor = styles.headingColor || styles.textColor || theme.secondaryColor || "#111111";
  const subtitleColor = styles.subtitleColor || styles.textColor || theme.mutedTextColor;
  const cardBgColor = styles.cardBgColor || theme.surfaceColor || "#F4F4F5";
  const imgFilterCss = resolveSectionImageFilterCss(styles, rawSettings);

  const wrapperClass = `relative select-none transition-[box-shadow,opacity] duration-150 ${radiusClass} ${styles.shadowEnabled === false ? "" : resolveShadowClass(styles.shadow)} ${resolveAnimationClass(styles.animation)} ${
    isEditable && isSelected ? "ring-2 ring-[var(--store-primary,#0F172A)] shadow-lg z-10" : isEditable ? "hover:ring-1 hover:ring-[var(--store-primary,#0F172A)]/50 cursor-pointer" : ""
  }`;

  const handleTileClick = (tile: EditorialMosaicTile, idx: number, e: React.MouseEvent) => {
    if (isEditable) {
      e.stopPropagation();
      onSubElementClick?.(`tile-${idx}`, e);
      return;
    }
    e.stopPropagation();
    if (tile.productId) {
      navigate(`/product/${encodeURIComponent(tile.productId)}`);
      return;
    }
    const safeHref = safeNavigationHref(tile.link || "#catalog") || "#catalog";
    handleSmartLinkClick(safeHref, e, tile.title);
  };

  const handleTileKeyDown = (tile: EditorialMosaicTile, e: React.KeyboardEvent) => {
    if (e.target !== e.currentTarget || (e.key !== "Enter" && e.key !== " ")) return;
    if (isEditable) return;
    e.preventDefault();
    if (tile.productId) {
      navigate(`/product/${encodeURIComponent(tile.productId)}`);
    }
  };

  const getTileSpanClass = (idx: number): string => {
    if (layout === "staggered-3") {
      if (idx === 0) return "@3xl/store:col-span-5";
      if (idx === 1) return "@3xl/store:col-span-4";
      return "@3xl/store:col-span-3";
    }
    if (idx === 0) {
      return layout === "hero-right"
        ? "@3xl/store:col-span-7 @3xl/store:row-span-2 @3xl/store:order-2"
        : "@3xl/store:col-span-7 @3xl/store:row-span-2";
    }
    return layout === "hero-right" ? "@3xl/store:col-span-5 @3xl/store:order-1" : "@3xl/store:col-span-5";
  };

  const getTileMediaHeightClass = (idx: number): string => {
    if (layout === "staggered-3") {
      if (idx === 0) return "aspect-[4/5]";
      if (idx === 1) return "aspect-square";
      return "aspect-[3/4]";
    }
    if (idx === 0) return textPlacement === "overlay" ? "min-h-[340px] @3xl/store:min-h-[520px] h-full" : "aspect-[4/5] @3xl/store:aspect-[4/3]";
    return textPlacement === "overlay" ? "min-h-[220px] @3xl/store:min-h-[248px] h-full" : "aspect-[16/10]";
  };

  if (!isEditable && tiles.length === 0) return null;

  return (
    <section
      data-testid="section-editorial-mosaic"
      onClick={isEditable ? onSelect : undefined}
      className={wrapperClass}
      style={buildSectionContainerStyle(styles, "transparent", headingColor, theme)}
    >
      <div className={widthClass}>
        {(settings.kicker || settings.title || settings.subtitle) && (
          <header className="mb-6 @3xl/store:mb-8 max-w-2xl space-y-1.5">
            {settings.kicker && <p className="text-xs font-medium tracking-wide opacity-70" style={{ color: subtitleColor }}>{settings.kicker}</p>}
            {settings.title && (
              <EditorialHeading
                as="h2" text={settings.title} theme={theme} sectionStyles={styles} accentColorOverride={accentColor}
                isEditable={isEditable} editConfig={{ sectionId: section.id, settingKey: "title", alsoUpdateSectionTitle: true }}
                onClick={(e) => onSubElementClick?.("title", e)} style={{ color: headingColor }}
                className={`text-2xl @3xl/store:text-3xl font-bold [text-wrap:balance] ${activeSubElement === "title" ? "ring-2 ring-[#2563EB] rounded px-1" : ""}`}
              />
            )}
            {settings.subtitle && <p className="text-sm leading-relaxed opacity-80" style={{ color: subtitleColor }}>{settings.subtitle}</p>}
          </header>
        )}

        {tiles.length === 0 ? (
          <div className="p-8 text-center rounded-lg border border-dashed border-[var(--store-border,#CBD5E1)] text-xs text-[var(--store-muted-text,#64748B)]">
            Ajoutez des visuels à votre mosaïque depuis l&apos;onglet Contenu.
          </div>
        ) : (
          <div
            className={`grid grid-cols-1 @3xl/store:grid-cols-12 gap-4 @3xl/store:gap-5 ${
              layout === "staggered-3" ? "items-end" : "items-stretch"
            }`}
          >
            {tiles.map((tile, idx) => {
              const linkedProduct = tile.productId ? products.find((p) => p.id === tile.productId) : undefined;
              const tileImage = tile.imageUrl || linkedProduct?.image || linkedProduct?.images?.[0] || FALLBACK_IMAGES[idx % FALLBACK_IMAGES.length];
              const tileKey = tile.id || `tile-${idx}`;
              const brokenKey = `${tileKey}:${tileImage}`;
              const isBroken = Boolean(brokenTiles[brokenKey]);
              const isTileSelected = activeSubElement === `tile-${idx}`;

              return (
                <article
                  key={tileKey}
                  role="link"
                  tabIndex={0}
                  data-testid={`mosaic-tile-${idx}`}
                  onClick={(e) => handleTileClick(tile, idx, e)}
                  onKeyDown={(e) => handleTileKeyDown(tile, e)}
                  className={`group cursor-pointer flex flex-col focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--store-primary,#0F172A)] rounded-lg ${getTileSpanClass(idx)} ${
                    isTileSelected ? "ring-2 ring-[#2563EB] rounded-lg" : ""
                  }`}
                >
                  <div
                    className={`relative w-full overflow-hidden ${radiusClass} ${getTileMediaHeightClass(idx)}`}
                    style={{ backgroundColor: isDarkCanvas ? "#181C24" : cardBgColor }}
                  >
                    {!isBroken ? (
                      <img
                        src={tileImage}
                        alt={tile.title}
                        referrerPolicy="no-referrer"
                        style={{ filter: imgFilterCss }}
                        onError={() => setBrokenTiles((prev) => ({ ...prev, [brokenKey]: true }))}
                        className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center p-6 text-center text-sm font-medium opacity-70" style={{ color: headingColor }}>
                        {tile.title}
                      </div>
                    )}

                    {textPlacement === "overlay" && (
                      <>
                        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent pointer-events-none" />
                        <div className="absolute inset-x-0 bottom-0 p-5 @3xl/store:p-6 text-white space-y-1.5">
                          {tile.kicker && <p className="text-[11px] font-medium tracking-wide text-white/80">{tile.kicker}</p>}
                          <h3 className={`font-semibold leading-tight [text-wrap:balance] ${idx === 0 && layout !== "staggered-3" ? "text-xl @3xl/store:text-2xl" : "text-base @3xl/store:text-lg"}`}>
                            {tile.title}
                          </h3>
                          {tile.subtitle && idx === 0 && layout !== "staggered-3" && (
                            <p className="text-xs @3xl/store:text-sm text-white/85 max-w-md line-clamp-2">{tile.subtitle}</p>
                          )}
                          <span className="pt-1 inline-flex items-center gap-1 text-xs font-medium text-white underline-offset-4 group-hover:underline">
                            <span>{tile.ctaText || "Découvrir"}</span>
                            <ArrowUpRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5 group-hover:-translate-y-0.5 rtl:-scale-x-100" />
                          </span>
                        </div>
                      </>
                    )}
                  </div>

                  {textPlacement === "below" && (
                    <div className="pt-3 space-y-1">
                      {tile.kicker && <p className="text-[11px] font-medium opacity-65" style={{ color: subtitleColor }}>{tile.kicker}</p>}
                      <div className="flex items-baseline justify-between gap-3">
                        <h3 className="text-base font-semibold leading-snug" style={{ color: headingColor }}>{tile.title}</h3>
                        <span className="inline-flex items-center gap-1 text-xs font-medium shrink-0 whitespace-nowrap" style={{ color: accentColor }}>
                          <span>{tile.ctaText || "Découvrir"}</span>
                          <ArrowUpRight className="w-3.5 h-3.5 rtl:-scale-x-100" />
                        </span>
                      </div>
                      {tile.subtitle && <p className="text-xs opacity-75 line-clamp-2" style={{ color: subtitleColor }}>{tile.subtitle}</p>}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </div>
      <SectionDividerRenderer divider={styles.divider} color={styles.dividerColor} theme={theme} />
    </section>
  );
};
