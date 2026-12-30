import React, { useRef } from "react";
import { AlertCircle, Check } from "lucide-react";
import { CustomPageTheme, HeroBannerSettings, HeroLayoutModelId, HeroShadowToken } from "../../../../../../domains/seller/customPage.types";
import { Product } from "../../../../../../domains/product/product.types";
import { validateCinematicDestination } from "../../../../../../components/Store/sections/CinematicBanner/cinematicBanner.utils";
import { resolveHeroRenderEngine } from "../../../../../../components/Store/sections/hero/heroLayoutModels";
import { useStudioStore } from "../../../store/useStudioStore";

interface HeroCtaButtonControlsProps {
  activeModel?: HeroLayoutModelId;
  settings: Partial<HeroBannerSettings>;
  theme: CustomPageTheme;
  products: Product[];
  supportsBadgeAndSecondaryCta: boolean;
  inputClass: string;
  onSettingsChange: (fieldOrPatch: string | Record<string, unknown>, value?: unknown) => void;
}

const CTA_STYLE_OPTIONS: Array<{
  id: NonNullable<HeroBannerSettings["ctaStyle"]>;
  label: string;
  radius: number;
  borderW: number;
}> = [
  { id: "solid", label: "Normal", radius: 8, borderW: 0 },
  { id: "sharp", label: "Carré", radius: 0, borderW: 0 },
  { id: "pill", label: "Arrondi", radius: 999, borderW: 0 },
  { id: "outline", label: "Contour", radius: 8, borderW: 2 },
  { id: "minimal", label: "Souligné", radius: 0, borderW: 2 },
];

export const HeroCtaButtonControls: React.FC<HeroCtaButtonControlsProps> = ({
  activeModel,
  settings: s,
  theme,
  products,
  supportsBadgeAndSecondaryCta,
  inputClass,
  onSettingsChange,
}) => {
  const selectedSubElement = useStudioStore((st) => st.selectedSubElement);
  const ctaInputRef = useRef<HTMLInputElement | null>(null);
  const isCtaFocused =
    selectedSubElement === "cta" ||
    selectedSubElement === "ctaPrimary" ||
    selectedSubElement === "ctaSecondary";

  const categories = Array.from(new Set(products.map((p) => p.category).filter(Boolean))) as string[];
  const availableCategories = categories.length > 0 ? categories : ["Nouveautés", "Collections", "Essentiels"];
  const destCheck = validateCinematicDestination(
    {
      targetType: s.ctaTargetType || "catalog",
      targetCategory: s.ctaTargetCategory || "",
      targetProductId: s.ctaTargetProductId || s.spotlightProductId || "",
      href: s.ctaLink || "#catalog",
    },
    products
  );

  const activeStyle = s.ctaStyle || (resolveHeroRenderEngine(activeModel || "") === "full-bleed" ? "pill" : "solid");
  const isMinimalStyle = activeStyle === "minimal";
  const isTransparentBg = activeStyle === "outline" || isMinimalStyle;
  const rawRadius = typeof s.ctaBorderRadiusPx === "number" ? s.ctaBorderRadiusPx : activeStyle === "pill" ? 999 : activeStyle === "sharp" ? 0 : 8;
  const sliderRadius = Math.min(40, Math.max(0, rawRadius >= 40 ? 40 : rawRadius));
  const hasCtaShadow = Boolean(s.ctaShadow && s.ctaShadow !== "none");
  const isSecondaryActive = Boolean(s.showSecondaryCta);

  const handleStylePick = (opt: (typeof CTA_STYLE_OPTIONS)[number]) => {
    onSettingsChange({ ctaStyle: opt.id, ctaBorderRadiusPx: opt.radius, ctaBorderWidthPx: opt.borderW });
  };

  const handlePrimaryTargetTypeChange = (nextType: string) => {
    if (nextType === "catalog") {
      onSettingsChange({ ctaTargetType: "catalog", ctaLink: "#catalog", ctaTargetCategory: undefined, ctaTargetProductId: undefined });
      return;
    }
    onSettingsChange("ctaTargetType", nextType);
  };

  const handleSecondaryDestPreset = (value: string) => {
    if (!value) return;
    onSettingsChange("secondaryCtaLink", value);
  };

  const swatchLabelCls = "h-8 px-2 rounded-lg border border-[var(--studio-border)] bg-[var(--studio-surface-elevated)] flex items-center justify-between text-[11px] font-medium text-[var(--studio-text)]";

  return (
    <div
      data-testid="hero-cta-editor-box"
      data-cta-focused={isCtaFocused ? "true" : "false"}
      className={`space-y-2.5 pt-3 border-t border-[var(--studio-border)] ${
        isCtaFocused ? "p-2.5 rounded-xl bg-[var(--studio-surface-subtle)] ring-2 ring-[var(--studio-primary)]/20" : ""
      }`}
    >
      <div className="flex items-center justify-between">
        <span className="text-[12px] font-semibold text-[var(--studio-black)]">Bouton principal</span>
        <label className="flex items-center gap-1.5 text-[11.5px] font-medium text-[var(--studio-text)] cursor-pointer">
          <input type="checkbox" data-testid="hero-cta-toggle" checked={s.showCta !== false} onChange={(e) => onSettingsChange("showCta", e.target.checked)} className="accent-[var(--studio-primary)]" />
          <span>Afficher</span>
        </label>
      </div>

      {s.showCta !== false && (
        <>
          <input ref={ctaInputRef} data-testid="hero-cta-text-input" value={s.ctaText || ""} onChange={(e) => onSettingsChange({ ctaText: e.target.value, showCta: true })} placeholder="Texte sur le bouton (ex: Découvrir)" className={inputClass} />

          <div className="grid grid-cols-3 sm:grid-cols-5 gap-1.5 sm:gap-1" data-testid="hero-cta-shapes-grid">
            {CTA_STYLE_OPTIONS.map((opt) => (
              <button
                key={opt.id} type="button" data-testid={`hero-cta-shape-${opt.id}`} aria-pressed={activeStyle === opt.id}
                onClick={() => handleStylePick(opt)}
                className={`min-h-[36px] sm:h-7 px-1 rounded-md text-[11px] sm:text-[10.5px] font-medium border cursor-pointer truncate ${
                  activeStyle === opt.id ? "bg-[var(--studio-primary)] text-[var(--studio-white)] border-[var(--studio-primary)]" : "bg-[var(--studio-surface-elevated)] text-[var(--studio-muted)] border-[var(--studio-border)] hover:bg-[var(--studio-surface-hover)]"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className={`grid ${isMinimalStyle ? "grid-cols-1" : "grid-cols-1 sm:grid-cols-2"} gap-1.5`}>
            <select data-testid="hero-cta-size-select" value={s.ctaButtonSize || "md"} onChange={(e) => onSettingsChange("ctaButtonSize", e.target.value)} className={inputClass}>
              <option value="sm">Taille : Petit</option>
              <option value="md">Taille : Moyen</option>
              <option value="lg">Taille : Grand</option>
            </select>
            {!isMinimalStyle && (
              <div className="flex items-center gap-1">
                <select data-testid="hero-cta-shadow-select" value={s.ctaShadow || "none"} onChange={(e) => onSettingsChange("ctaShadow", e.target.value as HeroShadowToken)} className={`${inputClass} flex-1 min-w-0`}>
                  <option value="none">Ombre : Aucune</option>
                  <option value="sm">Ombre légère</option>
                  <option value="md">Ombre moyenne</option>
                  <option value="floating">Flottante</option>
                  <option value="glow">Lumineuse</option>
                  <option value="brutal">Nette</option>
                </select>
                {hasCtaShadow && (
                  <input
                    type="color" data-testid="hero-cta-shadow-color"
                    title="Couleur de l'ombre du bouton"
                    value={s.ctaShadowColor || "#0F172A"}
                    onChange={(e) => onSettingsChange("ctaShadowColor", e.target.value)}
                    className="w-9 h-9 rounded-lg border border-[var(--studio-border)] bg-[var(--studio-surface-elevated)] p-0.5 cursor-pointer shrink-0"
                  />
                )}
              </div>
            )}
          </div>

          <div className={`grid ${isTransparentBg ? "grid-cols-2" : "grid-cols-2 sm:grid-cols-3"} gap-1.5`}>
            {!isTransparentBg && (
              <label className={swatchLabelCls}>
                <span className="truncate">Fond</span>
                <input type="color" data-testid="hero-cta-bg-color" value={s.ctaBgColor || theme.buttonColor || "#0F172A"} onChange={(e) => onSettingsChange("ctaBgColor", e.target.value)} className="w-5 h-5 rounded cursor-pointer shrink-0" />
              </label>
            )}
            <label className={swatchLabelCls}><span className="truncate">Texte</span><input type="color" data-testid="hero-cta-text-color" value={s.ctaTextColor || (isTransparentBg ? (s.titleColor || theme.secondaryColor || "#0F172A") : (theme.buttonTextColor || "#FFFFFF"))} onChange={(e) => onSettingsChange("ctaTextColor", e.target.value)} className="w-5 h-5 rounded cursor-pointer shrink-0" /></label>
            <label className={swatchLabelCls}><span className="truncate">{isMinimalStyle ? "Trait" : "Bord"}</span><input type="color" data-testid="hero-cta-border-color" value={s.ctaBorderColor || (isTransparentBg ? (s.titleColor || theme.primaryColor || "#0F172A") : (theme.primaryColor || "#0F172A"))} onChange={(e) => onSettingsChange("ctaBorderColor", e.target.value)} className="w-5 h-5 rounded cursor-pointer shrink-0" /></label>
          </div>

          {!isMinimalStyle && (
            <div className="grid grid-cols-1 min-[340px]:grid-cols-2 gap-2 text-[11px] font-medium text-[var(--studio-muted)] tabular-nums">
              <label>
                Arrondi ({rawRadius >= 900 ? "Pilule" : `${rawRadius}px`})
                <input type="range" data-testid="hero-cta-radius-slider" min={0} max={40} step={2} value={sliderRadius} onChange={(e) => onSettingsChange("ctaBorderRadiusPx", Number(e.target.value))} className="w-full min-h-[28px] accent-[var(--studio-primary)]" />
              </label>
              <label>
                Épaisseur bord ({s.ctaBorderWidthPx ?? (activeStyle === "outline" ? 2 : 0)}px)
                <input type="range" data-testid="hero-cta-border-width-slider" min={0} max={6} step={1} value={typeof s.ctaBorderWidthPx === "number" ? s.ctaBorderWidthPx : activeStyle === "outline" ? 2 : 0} onChange={(e) => onSettingsChange("ctaBorderWidthPx", Number(e.target.value))} className="w-full min-h-[28px] accent-[var(--studio-primary)]" />
              </label>
            </div>
          )}

          <label className="min-h-[34px] sm:min-h-0 flex items-center gap-1.5 text-[11.5px] font-medium text-[var(--studio-text)] cursor-pointer">
            <input type="checkbox" data-testid="hero-cta-arrow-toggle" checked={s.ctaShowArrow !== false} onChange={(e) => onSettingsChange("ctaShowArrow", e.target.checked)} className="accent-[var(--studio-primary)]" />
            <span>Afficher une flèche sur le bouton</span>
          </label>

          <div className="space-y-1.5 pt-1">
            <span className="block text-[11.5px] font-medium text-[var(--studio-black)]">Lien quand le client clique</span>
            <select data-testid="hero-cta-destination-select" value={s.ctaTargetType || "catalog"} onChange={(e) => handlePrimaryTargetTypeChange(e.target.value)} className={inputClass}>
              <option value="catalog">Voir tout le catalogue</option>
              <option value="category">Ouvrir une catégorie</option>
              <option value="product">Ouvrir un produit précis</option>
            </select>
            {s.ctaTargetType === "category" && (
              <select value={s.ctaTargetCategory || ""} onChange={(e) => onSettingsChange({ ctaTargetCategory: e.target.value, ctaLink: `#category=${encodeURIComponent(e.target.value)}` })} className={inputClass}>
                <option value="">-- Choisir une catégorie --</option>
                {availableCategories.map((cat) => <option key={cat} value={cat}>{cat}</option>)}
              </select>
            )}
            {s.ctaTargetType === "product" && (
              <select value={s.ctaTargetProductId || s.spotlightProductId || ""} onChange={(e) => onSettingsChange({ ctaTargetProductId: e.target.value, spotlightProductId: e.target.value, ctaLink: `#product-${e.target.value}` })} className={inputClass}>
                <option value="">-- Choisir un produit --</option>
                {products.map((p) => <option key={p.id} value={p.id}>{p.name} — {(p.promoPrice || p.price).toLocaleString("fr-DZ")} DA</option>)}
              </select>
            )}
            {!destCheck.isValid && destCheck.warningMessage && (
              <div className="p-2 rounded-lg bg-amber-500/15 border border-amber-500/30 text-[11px] text-[var(--studio-amber-ink)] flex items-start gap-1.5">
                <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" /><span>{destCheck.warningMessage}</span>
              </div>
            )}
            {destCheck.isValid && s.ctaTargetType === "product" && destCheck.matchedProductTitle && (
              <div className="p-2 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-[11px] text-[var(--studio-green-ink)] flex items-center gap-1.5">
                <Check className="w-3.5 h-3.5 shrink-0" /><span className="truncate">Produit relié : {destCheck.matchedProductTitle}</span>
              </div>
            )}
          </div>
        </>
      )}

      {supportsBadgeAndSecondaryCta && (
        <div className="pt-2.5 border-t border-[var(--studio-border)] space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11.5px] font-medium text-[var(--studio-black)]">2e bouton (optionnel)</span>
            <label className="min-h-[34px] sm:min-h-0 flex items-center gap-1.5 text-[11.5px] font-medium text-[var(--studio-text)] cursor-pointer">
              <input type="checkbox" data-testid="hero-secondary-cta-toggle" checked={isSecondaryActive} onChange={(e) => onSettingsChange({ showSecondaryCta: e.target.checked, secondaryCtaText: e.target.checked ? s.secondaryCtaText || "En savoir plus" : "" })} className="accent-[var(--studio-primary)]" />
              <span>Activer</span>
            </label>
          </div>
          {isSecondaryActive && (
            <div className="space-y-1.5" data-testid="hero-secondary-cta-fields">
              <input data-testid="hero-secondary-cta-text-input" value={s.secondaryCtaText || ""} onChange={(e) => onSettingsChange("secondaryCtaText", e.target.value)} placeholder="Texte 2e bouton" className={inputClass} />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                <select aria-label="Destination rapide du 2e bouton" data-testid="hero-secondary-cta-dest-select" value="" onChange={(e) => handleSecondaryDestPreset(e.target.value)} className={inputClass}>
                  <option value="">Raccourci lien…</option>
                  <option value="#catalog">Catalogue complet</option>
                  {availableCategories.map((cat) => <option key={cat} value={`#category=${encodeURIComponent(cat)}`}>Catégorie : {cat}</option>)}
                  {products.slice(0, 12).map((p) => <option key={p.id} value={`#product-${p.id}`}>Produit : {p.name}</option>)}
                </select>
                <input data-testid="hero-secondary-cta-link-input" value={s.secondaryCtaLink || "#catalog"} onChange={(e) => onSettingsChange("secondaryCtaLink", e.target.value)} placeholder="Lien (#catalog)" className={inputClass} />
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <label className={swatchLabelCls}><span>Fond</span><input type="color" value={s.secondaryCtaBgColor || theme.surfaceColor || "#FFFFFF"} onChange={(e) => onSettingsChange("secondaryCtaBgColor", e.target.value)} className="w-5 h-5 rounded cursor-pointer shrink-0" /></label>
                <label className={swatchLabelCls}><span>Texte</span><input type="color" value={s.secondaryCtaTextColor || theme.textColor || "#0F172A"} onChange={(e) => onSettingsChange("secondaryCtaTextColor", e.target.value)} className="w-5 h-5 rounded cursor-pointer shrink-0" /></label>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
