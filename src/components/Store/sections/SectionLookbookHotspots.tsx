import React, { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import type {
  CustomPageSection,
  CustomPageTheme,
  LookbookHotspotItem,
  LookbookHotspotsSettings,
} from "../../../domains/seller/customPage.types";
import type { Product } from "../../../domains/product/product.types";
import { useOptionalCart } from "../../../context/CartContext";
import {
  buildSectionContainerStyle,
  resolveAnimationClass,
  resolveBorderRadiusClass,
  resolveContainerWidthClass,
  resolveSectionButtonInlineStyle,
  resolveSectionImageFilterCss,
  resolveShadowClass,
  SectionDividerRenderer,
} from "./sectionStyleHelper";
import { ArtisticFrameWrapper } from "../ArtisticFrameWrapper";
import { EditorialHeading } from "../EditorialHeading";
import { handleSmartLinkClick, safeNavigationHref } from "./safeNavigationHref";
import { isDarkColor, readableTextColor } from "./themeColorUtils";
import { STUDIO_MEDIA_ASSETS } from "../../../pages/Seller/StoreBuilder/constants/studioThemeDefaults";
import {
  LookbookActiveCard,
  LookbookPieceList,
  type ResolvedHotspotDetails,
} from "./LookbookActivePanel";

interface SectionLookbookHotspotsProps {
  section: CustomPageSection<"lookbook_hotspots">;
  theme: CustomPageTheme;
  products?: Product[];
  isEditable?: boolean;
  isSelected?: boolean;
  onSelect?: () => void;
  onSubElementClick?: (subElement: string, e: React.MouseEvent) => void;
  activeSubElement?: string | null;
}

const ASPECT_CLASS_MAP: Record<string, string> = {
  "4/5": "aspect-[4/5]",
  "16/10": "aspect-[16/10]",
  "16/9": "aspect-video",
  "1/1": "aspect-square",
};

function clampCoord(val: number): number {
  if (!Number.isFinite(val)) return 50;
  return Math.min(94, Math.max(6, val));
}

function formatDzdPrice(raw: number): string {
  return `${Math.round(raw).toLocaleString("fr-DZ")} DA`;
}

export const SectionLookbookHotspots: React.FC<SectionLookbookHotspotsProps> = ({
  section, theme, products = [], isEditable, isSelected, onSelect, onSubElementClick, activeSubElement,
}) => {
  const navigate = useNavigate();
  const cartContext = useOptionalCart();
  const styles = section.styles || {};
  const settings = (section.settings || { hotspots: [] }) as LookbookHotspotsSettings;
  const rawSettings = settings as unknown as Record<string, unknown>;
  const hotspots = useMemo<LookbookHotspotItem[]>(
    () => (Array.isArray(settings.hotspots) ? settings.hotspots : []),
    [settings.hotspots]
  );

  const [activeIndex, setActiveIndex] = useState(0);
  const [brokenImageUrl, setBrokenImageUrl] = useState<string | null>(null);
  const [addedId, setAddedId] = useState<string | null>(null);
  const addedTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (addedTimerRef.current) clearTimeout(addedTimerRef.current);
  }, []);

  const productById = useMemo(() => {
    const map = new Map<string, Product>();
    for (const p of products) map.set(p.id, p);
    return map;
  }, [products]);

  const resolvedItems = useMemo<ResolvedHotspotDetails[]>(() => {
    return hotspots.map((item) => {
      const product = item.productId ? productById.get(item.productId) : undefined;
      const priceNum = product ? Number(product.promoPrice || product.price || 0) : 0;
      return {
        item,
        product,
        label: product?.name || item.label || "Pièce du lookbook",
        priceLabel: product && priceNum > 0 ? formatDzdPrice(priceNum) : item.price || "",
        href: product ? `/product/${encodeURIComponent(product.id)}` : safeNavigationHref(item.link || "#catalog") || "#catalog",
        thumb: product?.image || product?.images?.[0] || "",
      };
    });
  }, [hotspots, productById]);

  const safeActiveIndex = resolvedItems.length > 0 ? Math.min(activeIndex, resolvedItems.length - 1) : 0;
  const activeDetails = resolvedItems[safeActiveIndex];
  const layout = settings.layout === "overlay-card" ? "overlay-card" : "split-side";
  const imageSide = settings.imageSide === "end" ? "end" : "start";
  const aspectClass = ASPECT_CLASS_MAP[settings.aspectRatio || "16/10"] || "aspect-[16/10]";
  const isDarkCanvas = isDarkColor(styles.backgroundColor || theme.canvasColor);
  const radiusClass = resolveBorderRadiusClass(styles.borderRadius);
  const widthClass = resolveContainerWidthClass(styles.containerWidth);
  const accentColor = styles.iconColor || styles.buttonBgColor || theme.primaryColor || "#111111";
  const headingColor = styles.headingColor || styles.textColor || theme.secondaryColor || "#111111";
  const subtitleColor = styles.subtitleColor || styles.textColor || theme.mutedTextColor;
  const cardBgColor = styles.cardBgColor || theme.surfaceColor || "#FFFFFF";
  const cardBorderColor = styles.cardBorderColor || theme.borderColor || "rgba(15,23,42,0.1)";
  const imgFilterCss = resolveSectionImageFilterCss(styles, rawSettings);
  const btnInlineStyle = resolveSectionButtonInlineStyle(styles, theme, rawSettings);
  const imageUrl = settings.imageUrl || STUDIO_MEDIA_ASSETS.fashion;
  const imgBroken = brokenImageUrl === imageUrl;
  const activePinText = styles.buttonTextColor || readableTextColor(accentColor);

  const handleActionAdd = (e: React.MouseEvent, details: ResolvedHotspotDetails) => {
    e.stopPropagation();
    if (isEditable) {
      onSubElementClick?.(`hotspot-${safeActiveIndex}`, e);
      return;
    }
    if (details.product) {
      if (e.currentTarget.closest('[data-studio-interactive="true"]')) {
        window.dispatchEvent(new CustomEvent("studio:simulate-cart-add", { detail: { product: details.product } }));
      } else if (cartContext?.addToCart) {
        cartContext.addToCart(details.product);
      } else {
        navigate(`/product/${encodeURIComponent(details.product.id)}`);
        return;
      }
      setAddedId(details.item.id);
      if (addedTimerRef.current) clearTimeout(addedTimerRef.current);
      addedTimerRef.current = setTimeout(() => setAddedId(null), 1500);
      return;
    }
    handleSmartLinkClick(details.href, e, details.label);
  };

  const handleImageClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isEditable) return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0 && activeDetails) {
      const x = Math.round(clampCoord(((e.clientX - rect.left) / rect.width) * 100));
      const y = Math.round(clampCoord(((e.clientY - rect.top) / rect.height) * 100));
      window.dispatchEvent(
        new CustomEvent("studio:lookbook-pin-click", {
          detail: { sectionId: section.id, hotspotIndex: safeActiveIndex, x, y },
        })
      );
    }
    onSubElementClick?.("background", e);
  };

  const handleSelectPin = (idx: number, e: React.MouseEvent) => {
    e.stopPropagation();
    setActiveIndex(idx);
    if (isEditable) onSubElementClick?.(`hotspot-${idx}`, e);
  };

  const wrapperClass = `relative select-none transition-[box-shadow,opacity] duration-150 ${radiusClass} ${styles.shadowEnabled === false ? "" : resolveShadowClass(styles.shadow)} ${resolveAnimationClass(styles.animation)} ${
    isEditable && isSelected ? "ring-2 ring-[var(--store-primary,#0F172A)] shadow-lg z-10" : isEditable ? "hover:ring-1 hover:ring-[var(--store-primary,#0F172A)]/50 cursor-pointer" : ""
  }`;

  return (
    <section
      data-testid="section-lookbook-hotspots"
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

        <div className={layout === "split-side" ? "grid grid-cols-1 @3xl/store:grid-cols-12 gap-6 @3xl/store:gap-8 items-stretch" : "relative"}>
          <div className={layout === "split-side" ? `@3xl/store:col-span-7 ${imageSide === "end" ? "@3xl/store:order-2" : ""}` : "w-full"}>
            <ArtisticFrameWrapper shape={styles.frameShape} theme={theme} caption={settings.title || "Lookbook"} fallbackRadiusClass={radiusClass} className="h-full overflow-hidden" style={{ backgroundColor: cardBgColor, borderColor: cardBorderColor }}>
              <div onClick={handleImageClick} className={`relative w-full h-full ${layout === "split-side" ? "@3xl/store:min-h-[340px]" : ""} ${aspectClass} overflow-hidden bg-[var(--store-canvas,#F1F5F9)]`}>
                {!imgBroken ? (
                  <img src={imageUrl} alt={settings.imageAlt || settings.title || "Lookbook éditorial"} referrerPolicy="no-referrer" style={{ filter: imgFilterCss }} onError={() => setBrokenImageUrl(imageUrl)} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center p-6 text-center text-sm opacity-70" style={{ backgroundColor: isDarkCanvas ? "#181C24" : "#F1F5F9", color: headingColor }}>
                    {settings.title || (isEditable ? "Ajoutez une photographie lookbook depuis l'inspecteur" : "Lookbook")}
                  </div>
                )}

                {resolvedItems.map((details, idx) => {
                  const isActive = idx === safeActiveIndex;
                  const pinY = layout === "overlay-card" ? Math.min(72, clampCoord(details.item.y)) : clampCoord(details.item.y);
                  return (
                    <button
                      key={details.item.id || idx}
                      type="button"
                      data-testid={`lookbook-pin-${idx}`}
                      aria-label={`Afficher ${details.label}`}
                      aria-expanded={isActive}
                      onClick={(e) => handleSelectPin(idx, e)}
                      style={{
                        left: `${clampCoord(details.item.x)}%`,
                        top: `${pinY}%`,
                        transform: "translate(-50%, -50%)",
                        backgroundColor: isActive ? accentColor : "rgba(255,255,255,0.94)",
                        color: isActive ? activePinText : "#111111",
                      }}
                      className={`absolute ${isActive ? "z-30 scale-110 border-white ring-4 ring-white/40" : "z-10 border-black/15 hover:scale-105"} w-9 h-9 rounded-full text-xs font-bold tabular-nums flex items-center justify-center cursor-pointer shadow-md border transition-transform duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2`}
                    >
                      {String(idx + 1).padStart(2, "0")}
                    </button>
                  );
                })}

                {layout === "overlay-card" && activeDetails && (
                  <div className="absolute bottom-3 start-3 end-3 @3xl/store:end-auto @3xl/store:w-80 z-20">
                    <LookbookActiveCard details={activeDetails} activeIndex={safeActiveIndex} totalCount={resolvedItems.length} isAdded={addedId === activeDetails.item.id} compact isDarkCanvas={isDarkCanvas} headingColor={headingColor} cardBorderColor={cardBorderColor} btnInlineStyle={btnInlineStyle} theme={theme} onAction={handleActionAdd} />
                  </div>
                )}
              </div>
            </ArtisticFrameWrapper>
          </div>

          {layout === "split-side" && (
            <div className={`@3xl/store:col-span-5 flex flex-col justify-between gap-6 ${imageSide === "end" ? "@3xl/store:order-1" : ""}`}>
              {activeDetails ? (
                <LookbookActiveCard details={activeDetails} activeIndex={safeActiveIndex} totalCount={resolvedItems.length} isAdded={addedId === activeDetails.item.id} isDarkCanvas={isDarkCanvas} headingColor={headingColor} cardBorderColor={cardBorderColor} btnInlineStyle={btnInlineStyle} theme={theme} onAction={handleActionAdd} />
              ) : isEditable ? (
                <div className="text-sm opacity-70" style={{ color: subtitleColor }}>Ajoutez un repère produit dans l&apos;onglet Contenu.</div>
              ) : null}
              {resolvedItems.length > 0 && (
                <LookbookPieceList items={resolvedItems} activeIndex={safeActiveIndex} headingColor={headingColor} subtitleColor={subtitleColor} cardBorderColor={cardBorderColor} priceColor={theme.priceColor} onSelectItem={handleSelectPin} />
              )}
            </div>
          )}
        </div>
      </div>
      <SectionDividerRenderer divider={styles.divider} color={styles.dividerColor} theme={theme} />
    </section>
  );
};
