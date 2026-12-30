import React, { useEffect, useRef, useState } from "react";
import { SellerStoreConfig, CustomPageTheme, StoreThemeSector } from "../../../../../domains/seller/customPage.types";
import { PaletteControls } from "./PaletteControls";
import { TypographySliders } from "./TypographySliders";
import { BrandMediaIdentitySection } from "./BrandMediaIdentitySection";
import { BrandOpenGraphPreviewCard } from "./BrandOpenGraphPreviewCard";
import { Check, AlertCircle } from "lucide-react";
import { DEFAULT_MODERN_SECTOR, DEFAULT_MODERN_THEME } from "../../constants/studioThemeDefaults";
import {
  extractSaveErrorMessage, resolveLiveShopSlugPatch, resolveSubmitShopSlug, sanitizeShopName, validateThemeHexColors,
} from "../../utils/studioConfigSanitizers";

interface StoreIdentityEditorProps {
  storeConfig?: SellerStoreConfig | null;
  onLiveChange?: (patch: Partial<SellerStoreConfig>) => void;
  onThemeChangeLive?: (theme: CustomPageTheme) => void;
  onSave?: (updated: Partial<SellerStoreConfig>) => Promise<void>;
  onSaveConfig?: (updated: Partial<SellerStoreConfig>) => Promise<void>;
}

const ALL_SECTORS: Array<{ id: StoreThemeSector; label: string }> = [
  { id: "mode", label: "Mode & Prêt-à-porter" },
  { id: "beaute", label: "Beauté, Parfums & Cosmétique" },
  { id: "tech", label: "High-Tech, Gaming & Électronique" },
  { id: "maison", label: "Maison, Déco & Mobilier" },
  { id: "artisanat", label: "Design, Objets & Architecture" },
  { id: "alimentation", label: "Gastronomie & Épicerie Fine" },
  { id: "sport", label: "Sport, Fitness & Outdoor" },
  { id: "accessoires", label: "Bijoux, Montres & Maroquinerie" },
  { id: "enfants", label: "Univers Bébé & Enfants" },
];

function hasExplicitCustomOg(cfg?: SellerStoreConfig | null): boolean {
  const og = (cfg?.seo?.ogImage || "").trim();
  if (!og) return false;
  return og !== (cfg?.bannerUrl || "").trim() && og !== (cfg?.logoUrl || "").trim();
}

function buildConfigSig(cfg?: SellerStoreConfig | null): string {
  const t = cfg?.theme;
  return `${cfg?.sellerId || ""}|${cfg?.shopName || ""}|${cfg?.shopSlug || ""}|${cfg?.shopDescription || ""}|${cfg?.wilaya || ""}|${cfg?.commune || ""}|${cfg?.logoUrl || ""}|${cfg?.bannerUrl || ""}|${cfg?.seo?.ogImage || ""}|${t?.primaryColor || ""}|${t?.secondaryColor || ""}|${t?.accentColor || ""}|${t?.canvasColor || ""}|${t?.surfaceColor || ""}|${t?.fontFamily || ""}|${t?.sector || ""}`;
}

export const StoreIdentityEditor: React.FC<StoreIdentityEditorProps> = ({
  storeConfig, onLiveChange, onThemeChangeLive, onSave, onSaveConfig,
}) => {
  const handleSave = onSave || onSaveConfig;
  const callbacksRef = useRef({ onLiveChange, onThemeChangeLive, baseTheme: storeConfig?.theme, baseSeo: storeConfig?.seo, fallbackSlug: storeConfig?.shopSlug });
  callbacksRef.current = { onLiveChange, onThemeChangeLive, baseTheme: storeConfig?.theme, baseSeo: storeConfig?.seo, fallbackSlug: storeConfig?.shopSlug };
  const hasMountedRef = useRef(false);
  const skipNextEmitRef = useRef(false);
  const fontDirtyRef = useRef(false);
  const lastSyncSigRef = useRef(buildConfigSig(storeConfig));

  const [shopName, setShopName] = useState(storeConfig?.shopName || "");
  const [shopSlug, setShopSlug] = useState(storeConfig?.shopSlug || "");
  const [shopDescription, setShopDescription] = useState(storeConfig?.shopDescription || "");
  const [wilaya, setWilaya] = useState(storeConfig?.wilaya || "Alger");
  const [commune, setCommune] = useState(storeConfig?.commune || "");
  const [logoUrl, setLogoUrl] = useState(storeConfig?.logoUrl || "");
  const [bannerUrl, setBannerUrl] = useState(storeConfig?.bannerUrl || "");
  const [ogImage, setOgImage] = useState(storeConfig?.seo?.ogImage || "");
  const [useCustomOgImage, setUseCustomOgImage] = useState(() => hasExplicitCustomOg(storeConfig));
  const [primaryColor, setPrimaryColor] = useState(storeConfig?.theme?.primaryColor || DEFAULT_MODERN_THEME.primaryColor);
  const [secondaryColor, setSecondaryColor] = useState(storeConfig?.theme?.secondaryColor || DEFAULT_MODERN_THEME.secondaryColor);
  const [accentColor, setAccentColor] = useState(storeConfig?.theme?.accentColor || DEFAULT_MODERN_THEME.accentColor);
  const [canvasColor, setCanvasColor] = useState(storeConfig?.theme?.canvasColor || DEFAULT_MODERN_THEME.canvasColor || "#F8FAFC");
  const [surfaceColor, setSurfaceColor] = useState(storeConfig?.theme?.surfaceColor || DEFAULT_MODERN_THEME.surfaceColor || "#FFFFFF");
  const [fontFamily, setFontFamily] = useState(storeConfig?.theme?.fontFamily || DEFAULT_MODERN_THEME.fontFamily || "'DM Sans', sans-serif");
  const [borderRadiusPx, setBorderRadiusPx] = useState(storeConfig?.theme?.borderRadiusPx ?? 10);
  const [spacingYPx, setSpacingYPx] = useState(storeConfig?.theme?.spacingYPx ?? 24);
  const [titleFontSizePx, setTitleFontSizePx] = useState(storeConfig?.theme?.titleFontSizePx ?? 32);
  const [bodyFontSizePx, setBodyFontSizePx] = useState(storeConfig?.theme?.bodyFontSizePx ?? 16);
  const [sector, setSector] = useState<StoreThemeSector>(storeConfig?.theme?.sector || DEFAULT_MODERN_SECTOR);
  const [saving, setSaving] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const effectiveOgImage = useCustomOgImage ? ogImage.trim() : bannerUrl.trim() || logoUrl.trim();
  const handleSelectFont = (next: string) => { fontDirtyRef.current = true; setFontFamily(next); };
  const buildMergedTheme = (base?: CustomPageTheme): CustomPageTheme => ({
    ...(base || {}),
    sector, primaryColor, secondaryColor, accentColor, canvasColor, surfaceColor,
    fontFamily,
    ...(fontDirtyRef.current ? { headingFontFamily: fontFamily, bodyFontFamily: fontFamily } : {}),
    borderRadiusPx, spacingYPx, titleFontSizePx, bodyFontSizePx,
  });

  useEffect(() => {
    const nextSig = buildConfigSig(storeConfig);
    if (!storeConfig || nextSig === lastSyncSigRef.current) return;
    lastSyncSigRef.current = nextSig;
    skipNextEmitRef.current = true;
    fontDirtyRef.current = false;
    setShopName(storeConfig.shopName || ""); setShopSlug(storeConfig.shopSlug || "");
    setShopDescription(storeConfig.shopDescription || ""); setWilaya(storeConfig.wilaya || "Alger");
    setCommune(storeConfig.commune || ""); setLogoUrl(storeConfig.logoUrl || "");
    setBannerUrl(storeConfig.bannerUrl || ""); setOgImage(storeConfig.seo?.ogImage || "");
    setUseCustomOgImage(hasExplicitCustomOg(storeConfig));
    setPrimaryColor(storeConfig.theme?.primaryColor || DEFAULT_MODERN_THEME.primaryColor);
    setSecondaryColor(storeConfig.theme?.secondaryColor || DEFAULT_MODERN_THEME.secondaryColor);
    setAccentColor(storeConfig.theme?.accentColor || DEFAULT_MODERN_THEME.accentColor);
    setCanvasColor(storeConfig.theme?.canvasColor || DEFAULT_MODERN_THEME.canvasColor || "#F8FAFC");
    setSurfaceColor(storeConfig.theme?.surfaceColor || DEFAULT_MODERN_THEME.surfaceColor || "#FFFFFF");
    setFontFamily(storeConfig.theme?.fontFamily || DEFAULT_MODERN_THEME.fontFamily || "'DM Sans', sans-serif");
    setBorderRadiusPx(storeConfig.theme?.borderRadiusPx ?? 10); setSpacingYPx(storeConfig.theme?.spacingYPx ?? 24);
    setTitleFontSizePx(storeConfig.theme?.titleFontSizePx ?? 32); setBodyFontSizePx(storeConfig.theme?.bodyFontSizePx ?? 16);
    setSector(storeConfig.theme?.sector || DEFAULT_MODERN_SECTOR);
  }, [storeConfig]);

  useEffect(() => {
    if (!hasMountedRef.current) { hasMountedRef.current = true; return; }
    if (skipNextEmitRef.current) { skipNextEmitRef.current = false; return; }
    const safeShopName = sanitizeShopName(shopName);
    const updatedTheme = buildMergedTheme(callbacksRef.current.baseTheme);
    const baseSeo = callbacksRef.current.baseSeo;
    callbacksRef.current.onThemeChangeLive?.(updatedTheme);
    callbacksRef.current.onLiveChange?.({
      shopName: safeShopName, ...resolveLiveShopSlugPatch(shopSlug, callbacksRef.current.fallbackSlug),
      shopDescription: shopDescription.trim(), wilaya, commune,
      logoUrl: logoUrl.trim(), bannerUrl: bannerUrl.trim(), theme: updatedTheme,
      seo: {
        metaTitle: baseSeo?.metaTitle || `${safeShopName} | Olmart Algérie`,
        metaDescription: baseSeo?.metaDescription || (shopDescription ? shopDescription.slice(0, 160) : `Découvrez ${safeShopName} sur Olmart`),
        ogImage: effectiveOgImage,
      },
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    shopName, shopSlug, shopDescription, wilaya, commune, logoUrl, bannerUrl, effectiveOgImage, sector,
    primaryColor, secondaryColor, accentColor, canvasColor, surfaceColor,
    fontFamily, borderRadiusPx, spacingYPx, titleFontSizePx, bodyFontSizePx,
  ]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!handleSave) return;
    const updatedTheme = buildMergedTheme(storeConfig?.theme);
    const colorErr = validateThemeHexColors(updatedTheme);
    if (colorErr) { setSaveError(colorErr); return; }
    setSaving(true); setSavedSuccess(false); setSaveError(null);
    try {
      const safeSlug = resolveSubmitShopSlug(shopSlug, storeConfig?.shopSlug);
      const safeShopName = sanitizeShopName(shopName);
      setShopName(safeShopName); setShopSlug(safeSlug);
      await handleSave({
        shopName: safeShopName, shopSlug: safeSlug, shopDescription: shopDescription.trim(),
        wilaya, commune, logoUrl: logoUrl.trim(), bannerUrl: bannerUrl.trim(), theme: updatedTheme,
        seo: {
          metaTitle: storeConfig?.seo?.metaTitle || `${safeShopName} | Olmart Algérie`,
          metaDescription: storeConfig?.seo?.metaDescription || (shopDescription ? shopDescription.slice(0, 160) : `Découvrez ${safeShopName} sur Olmart`),
          ogImage: effectiveOgImage,
        },
      });
      fontDirtyRef.current = false;
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 3000);
    } catch (err: unknown) {
      setSaveError(extractSaveErrorMessage(err, "Impossible d'enregistrer l'identité."));
    } finally {
      setSaving(false);
    }
  };

  const fieldCls = "w-full h-9 px-2.5 bg-[var(--studio-surface)] border border-[var(--studio-border)] rounded-lg text-[var(--studio-text)] focus:outline-none focus:border-[var(--studio-primary)]";

  return (
    <div className="w-full bg-[var(--studio-surface)] text-[var(--studio-text)] flex flex-col h-full select-none">
      <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--studio-border)] shrink-0">
        <div className="min-w-0">
          <h2 className="text-[13px] font-semibold text-[var(--studio-text)] truncate">Identité &amp; Charte</h2>
          <p className="text-[11px] text-[var(--studio-text-muted)] truncate">Logo, bannière, OpenGraph et charte visuelle</p>
        </div>
        {savedSuccess && (
          <span role="status" className="inline-flex items-center gap-1 text-[var(--studio-green-ink,#047857)] text-[11px] font-medium shrink-0">
            <Check className="w-3.5 h-3.5" /><span>Enregistré</span>
          </span>
        )}
      </div>

      <form onSubmit={handleSubmit} noValidate className="flex-1 overflow-y-auto p-4 space-y-4 text-xs">
        <BrandMediaIdentitySection
          logoUrl={logoUrl} bannerUrl={bannerUrl} ogImage={ogImage} useCustomOgImage={useCustomOgImage}
          onChangeLogo={(u) => { setSaveError(null); setLogoUrl(u); }}
          onChangeBanner={(u) => { setSaveError(null); setBannerUrl(u); }}
          onChangeOgImage={(u) => { setSaveError(null); setOgImage(u); }}
          onToggleCustomOgImage={(enabled) => {
            setUseCustomOgImage(enabled);
            if (enabled && !ogImage) setOgImage(bannerUrl || logoUrl);
          }}
        />

        <BrandOpenGraphPreviewCard
          shopName={shopName} shopSlug={shopSlug} shopDescription={shopDescription} wilaya={wilaya} commune={commune}
          logoUrl={logoUrl} bannerUrl={bannerUrl} ogImage={effectiveOgImage}
          metaTitle={storeConfig?.seo?.metaTitle} metaDescription={storeConfig?.seo?.metaDescription}
          primaryColor={primaryColor} secondaryColor={secondaryColor} surfaceColor={surfaceColor}
        />

        <div className="space-y-3 pt-2 border-t border-[var(--studio-border)]">
          <h3 className="font-semibold text-[11px] uppercase tracking-wider text-[var(--studio-text-muted)]">Informations générales</h3>
          <div className="space-y-1">
            <label htmlFor="identity-shop-name" className="font-medium text-[var(--studio-text)] block">Nom commercial</label>
            <input id="identity-shop-name" type="text" value={shopName} onChange={(e) => { setSaveError(null); setShopName(e.target.value); }} placeholder="Ma Boutique" className={fieldCls} />
          </div>
          <div className="space-y-1">
            <label htmlFor="identity-sector" className="font-medium text-[var(--studio-text)] block">Secteur d&apos;activité</label>
            <select id="identity-sector" value={sector} onChange={(e) => { setSaveError(null); setSector(e.target.value as StoreThemeSector); }} className={fieldCls}>
              {ALL_SECTORS.map((s) => (<option key={s.id} value={s.id}>{s.label}</option>))}
            </select>
          </div>
          <div className="space-y-1">
            <label htmlFor="identity-slug" className="font-medium text-[var(--studio-text)] block">Lien boutique (Slug)</label>
            <div className="flex items-center min-w-0">
              <span className="bg-[var(--studio-surface-muted)] h-9 px-2.5 flex items-center border border-e-0 border-[var(--studio-border)] rounded-s-lg text-[var(--studio-text-muted)] font-mono text-[10.5px] shrink-0">/store/</span>
              <input id="identity-slug" type="text" value={shopSlug} onChange={(e) => { setSaveError(null); setShopSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-")); }} placeholder="ma-boutique" className="min-w-0 flex-1 h-9 px-2.5 bg-[var(--studio-surface)] border border-[var(--studio-border)] rounded-e-lg text-[var(--studio-text)] font-mono text-xs focus:outline-none focus:border-[var(--studio-primary)]" />
            </div>
          </div>
          <div className="space-y-1">
            <label htmlFor="identity-desc" className="font-medium text-[var(--studio-text)] block">Description</label>
            <textarea id="identity-desc" value={shopDescription} onChange={(e) => setShopDescription(e.target.value)} rows={2} placeholder="Présentez votre boutique..." className="w-full p-2.5 bg-[var(--studio-surface)] border border-[var(--studio-border)] rounded-lg text-[var(--studio-text)] resize-none focus:outline-none focus:border-[var(--studio-primary)]" />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1">
              <label htmlFor="identity-wilaya" className="font-medium text-[var(--studio-text)] block">Wilaya</label>
              <input id="identity-wilaya" type="text" value={wilaya} onChange={(e) => setWilaya(e.target.value)} placeholder="Ex: Alger" className={fieldCls} />
            </div>
            <div className="space-y-1">
              <label htmlFor="identity-commune" className="font-medium text-[var(--studio-text)] block">Commune</label>
              <input id="identity-commune" type="text" value={commune} onChange={(e) => setCommune(e.target.value)} placeholder="Ex: Hydra" className={fieldCls} />
            </div>
          </div>
        </div>

        <PaletteControls canvasColor={canvasColor} setCanvasColor={setCanvasColor} surfaceColor={surfaceColor} setSurfaceColor={setSurfaceColor} accentColor={accentColor} setAccentColor={setAccentColor} primaryColor={primaryColor} setPrimaryColor={setPrimaryColor} secondaryColor={secondaryColor} setSecondaryColor={setSecondaryColor} />
        <TypographySliders fontFamily={fontFamily} setFontFamily={handleSelectFont} borderRadiusPx={borderRadiusPx} setBorderRadiusPx={setBorderRadiusPx} spacingYPx={spacingYPx} setSpacingYPx={setSpacingYPx} titleFontSizePx={titleFontSizePx} setTitleFontSizePx={setTitleFontSizePx} bodyFontSizePx={bodyFontSizePx} setBodyFontSizePx={setBodyFontSizePx} />

        {saveError && (
          <div role="alert" data-testid="identity-save-error" className="p-2.5 rounded-lg bg-[var(--studio-surface-muted)] border border-[var(--studio-red-ink,#be123c)]/40 text-[var(--studio-red-ink,#be123c)] text-[11px] font-medium flex items-start gap-1.5">
            <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" /><span>{saveError}</span>
          </div>
        )}
        <button type="submit" disabled={saving} data-testid="identity-save-btn" className="w-full h-9 flex items-center justify-center gap-2 bg-[var(--studio-primary)] hover:opacity-90 text-[var(--studio-on-primary,#FFFFFF)] font-medium text-xs rounded-lg transition-opacity cursor-pointer disabled:opacity-50">
          <Check className="w-3.5 h-3.5" /><span>{saving ? "Enregistrement..." : "Enregistrer l'identité"}</span>
        </button>
      </form>
    </div>
  );
};
