import React from "react";
import { ArrowLeftRight, RotateCcw } from "lucide-react";
import { CustomPageTheme, HeroBannerSettings, HeroLayoutModelId } from "../../../../../../domains/seller/customPage.types";
import { resolveHeroRenderEngine } from "../../../../../../components/Store/sections/hero/heroLayoutModels";

interface HeroColorElementPickersProps {
  activeModel: HeroLayoutModelId;
  settings: Partial<HeroBannerSettings>;
  theme: CustomPageTheme;
  supportsBadgeAndSecondaryCta: boolean;
  onSettingsChange: (fieldOrPatch: string | Record<string, unknown>, value?: unknown) => void;
}

function safeHex(val: string | undefined, fallback: string): string {
  return val && /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(val.trim()) ? val.trim() : fallback;
}

function hexLuminance(hex: string): number {
  const clean = hex.replace("#", "");
  const full = clean.length === 3 ? clean.split("").map((c) => c + c).join("") : clean;
  const r = parseInt(full.slice(0, 2), 16) / 255;
  const g = parseInt(full.slice(2, 4), 16) / 255;
  const b = parseInt(full.slice(4, 6), 16) / 255;
  const lin = (v: number) => (v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

function contrastRatio(hexA: string, hexB: string): number {
  const l1 = hexLuminance(safeHex(hexA, "#FFFFFF"));
  const l2 = hexLuminance(safeHex(hexB, "#0F172A"));
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

export const HeroColorElementPickers: React.FC<HeroColorElementPickersProps> = ({
  activeModel,
  settings: s,
  theme,
  supportsBadgeAndSecondaryCta,
  onSettingsChange,
}) => {
  const isFullBleedEngine = resolveHeroRenderEngine(activeModel) === "full-bleed";
  const themeSurface = safeHex(theme.surfaceColor, "#FFFFFF");
  const themeCanvas = safeHex(theme.canvasColor, "#F8FAFC");
  const themeAccent = safeHex(theme.accentColor || theme.primaryColor, "#0F172A");

  const resolvedBg = safeHex(s.bannerBgColor, isFullBleedEngine ? "#1E293B" : themeSurface);
  const resolvedTitle = safeHex(s.titleColor, isFullBleedEngine ? "#FFFFFF" : safeHex(theme.secondaryColor, "#0F172A"));
  const resolvedSub = safeHex(s.subtitleColor, isFullBleedEngine ? "#F4F4F5" : safeHex(theme.mutedTextColor, "#475569"));
  const resolvedCtaBg = safeHex(s.ctaBgColor, safeHex(theme.buttonColor, "#0F172A"));
  const resolvedCtaText = safeHex(s.ctaTextColor, safeHex(theme.buttonTextColor, "#FFFFFF"));
  const resolvedBadgeBg = safeHex(s.badgeBgColor, themeAccent);
  const resolvedBadgeText = safeHex(s.badgeTextColor, safeHex(theme.badgeTextColor, "#FFFFFF"));
  const resolvedBorder = safeHex(s.bannerBorderColor, safeHex(theme.borderColor, "#E2E8F0"));
  const resolvedShadowColor = safeHex(s.bannerShadowColor, "#0F172A");

  const effectiveContrastBg = isFullBleedEngine ? safeHex(s.overlayColor, "#0A0C10") : resolvedBg;
  const titleRatio = contrastRatio(resolvedTitle, effectiveContrastBg);
  const wcagLabel = titleRatio >= 4.5 ? `${titleRatio.toFixed(1)}:1 AA` : titleRatio >= 3 ? `${titleRatio.toFixed(1)}:1` : `${titleRatio.toFixed(1)}:1 Faible`;
  const wcagCls = titleRatio >= 4.5
    ? "bg-emerald-500/15 text-[var(--studio-green-ink)] border-emerald-500/30"
    : titleRatio >= 3
      ? "bg-amber-500/15 text-[var(--studio-amber-ink)] border-amber-500/30"
      : "bg-rose-500/15 text-[var(--studio-red-ink)] border-rose-500/30";

  const isTextHidden = Boolean(s.hideAllText);
  const isCtaVisible = !isTextHidden && s.showCta !== false;
  const isTransparentCta = s.ctaStyle === "outline" || s.ctaStyle === "minimal";
  const isFullEdge =
    s.containerMode === "full" ||
    (Boolean(s.fullTopWidth) && s.containerMode !== "contained") ||
    (isFullBleedEngine && s.containerMode !== "contained");
  const hasBorderEnabled =
    typeof s.bannerBorderWidthPx === "number"
      ? s.bannerBorderWidthPx > 0
      : Boolean(s.bannerBorderColor) || !isFullEdge;
  const isShadowActive =
    s.bannerShadowEnabled !== false &&
    Boolean(s.bannerShadow && s.bannerShadow !== "none");

  const previewBackground = s.useCornerColors
    ? `radial-gradient(at 0% 0%, ${s.cornerColorTl || themeCanvas} 0px, transparent 55%), radial-gradient(at 100% 0%, ${s.cornerColorTr || themeSurface} 0px, transparent 55%), radial-gradient(at 100% 100%, ${s.cornerColorBr || themeCanvas} 0px, transparent 55%), radial-gradient(at 0% 100%, ${s.cornerColorBl || themeSurface} 0px, transparent 55%), ${resolvedBg}`
    : s.bannerBgGradient || resolvedBg;

  const handleInvertColors = (): void => {
    if (isFullBleedEngine) {
      const isLightTitle = hexLuminance(resolvedTitle) > 0.65;
      onSettingsChange({
        paletteId: "custom",
        titleColor: isLightTitle ? "#0F172A" : "#FFFFFF",
        subtitleColor: isLightTitle ? "#334155" : "#E2E8F0",
        overlayColor: isLightTitle ? "#FFFFFF" : "#0A0C10",
        overlayOpacity: Math.max(45, s.overlayOpacity ?? 45),
        overlayEnabled: true,
        ctaBgColor: resolvedCtaText,
        ctaTextColor: resolvedCtaBg,
      });
      return;
    }
    const nextBgIsLight = hexLuminance(resolvedTitle) > 0.5;
    onSettingsChange({
      paletteId: "custom",
      bannerBgColor: resolvedTitle,
      bannerBgGradient: "",
      titleColor: resolvedBg,
      subtitleColor: nextBgIsLight ? "#475569" : "#CBD5E1",
      ctaBgColor: resolvedCtaText,
      ctaTextColor: resolvedCtaBg,
      ...(s.textFrame ? { textFrame: { ...s.textFrame, bgColor: resolvedTitle } } : {}),
    });
  };

  const cellCls = "h-9 px-2.5 rounded-lg border border-[var(--studio-border)] bg-[var(--studio-surface-elevated)] flex items-center justify-between text-[11.5px] font-medium text-[var(--studio-text)] cursor-pointer";
  const colorInputCls = "w-6 h-5 rounded cursor-pointer";
  const cornerCls = "h-8 px-2 rounded-lg border border-[var(--studio-border)] bg-[var(--studio-surface-elevated)] flex items-center justify-between text-[11px] text-[var(--studio-muted)]";

  return (
    <>
      <div className="space-y-2 pt-3 border-t border-[var(--studio-border)]">
        {!isTextHidden && (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[12px] font-semibold text-[var(--studio-black)]">Aperçu en direct</span>
              <div className="flex items-center gap-1.5 shrink-0">
                <span data-testid="hero-wcag-ratio-badge" className={`px-1.5 py-0.5 rounded border text-[10px] font-mono font-bold tabular-nums whitespace-nowrap ${wcagCls}`}>
                  {wcagLabel}
                </span>
                <button
                  type="button" data-testid="hero-invert-colors-btn"
                  onClick={handleInvertColors}
                  className="min-h-[30px] sm:h-6 px-2 rounded-md border border-[var(--studio-border)] bg-[var(--studio-surface-elevated)] hover:bg-[var(--studio-surface-hover)] text-[10.5px] font-medium text-[var(--studio-text)] inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                >
                  <ArrowLeftRight className="w-3 h-3 shrink-0" /><span>Inverser</span>
                </button>
              </div>
            </div>

            <div
              data-testid="hero-color-live-mini-preview"
              style={{ background: previewBackground, borderColor: hasBorderEnabled ? resolvedBorder : "transparent" }}
              className="rounded-xl border p-3 flex items-center justify-between gap-2.5 shadow-2xs transition-colors"
            >
              <div className="min-w-0 space-y-0.5">
                {supportsBadgeAndSecondaryCta && Boolean((s.badgeText || "").trim()) && (
                  <span style={{ backgroundColor: resolvedBadgeBg, color: resolvedBadgeText }} className="inline-block px-1.5 py-0.5 rounded text-[8.5px] font-bold uppercase tracking-wider">
                    {s.badgeText}
                  </span>
                )}
                <p style={{ color: resolvedTitle }} className="text-[12px] font-bold leading-tight truncate">
                  {s.title || "Titre de votre bannière"}
                </p>
                <p style={{ color: resolvedSub }} className="text-[10px] font-medium leading-tight truncate opacity-90">
                  {s.subtitle || "Sous-titre descriptif"}
                </p>
              </div>
              {isCtaVisible && (
                <span
                  style={{
                    backgroundColor: isTransparentCta ? "transparent" : resolvedCtaBg,
                    color: isTransparentCta ? (s.ctaTextColor || resolvedTitle) : resolvedCtaText,
                    border: s.ctaStyle === "outline" ? `1.5px solid ${s.ctaBorderColor || resolvedTitle}` : undefined,
                    borderBottom: s.ctaStyle === "minimal" ? `2px solid ${s.ctaBorderColor || s.ctaTextColor || resolvedTitle}` : undefined,
                  }}
                  className="px-2.5 py-1.5 rounded-lg text-[10px] font-bold shrink-0 shadow-2xs"
                >
                  {s.ctaText || "Découvrir"}
                </span>
              )}
            </div>
          </>
        )}

        <span className="block text-[12px] font-semibold text-[var(--studio-black)] pt-1">Couleurs par élément</span>
        {isTextHidden && (
          <p className="text-[11px] text-[var(--studio-muted)]">Mode photo seule actif à l&apos;étape 4 : les couleurs de texte et bouton sont masquées.</p>
        )}
        <div className="grid grid-cols-2 gap-1.5">
          {!isTextHidden && (
            <>
              <label className={cellCls}><span>Titre</span><input type="color" data-testid="hero-title-color" value={resolvedTitle} onChange={(e) => onSettingsChange({ titleColor: e.target.value, paletteId: "custom" })} className={colorInputCls} /></label>
              <label className={cellCls}><span>Sous-titre</span><input type="color" data-testid="hero-subtitle-color" value={resolvedSub} onChange={(e) => onSettingsChange({ subtitleColor: e.target.value, paletteId: "custom" })} className={colorInputCls} /></label>
            </>
          )}
          {isCtaVisible && (
            <>
              {!isTransparentCta ? (
                <label className={cellCls}><span>Fond du bouton</span><input type="color" data-testid="hero-step2-cta-bg-color" value={resolvedCtaBg} onChange={(e) => onSettingsChange("ctaBgColor", e.target.value)} className={colorInputCls} /></label>
              ) : (
                <label className={cellCls}><span>{s.ctaStyle === "minimal" ? "Trait bouton" : "Bord bouton"}</span><input type="color" data-testid="hero-step2-cta-border-color" value={safeHex(s.ctaBorderColor, resolvedTitle)} onChange={(e) => onSettingsChange("ctaBorderColor", e.target.value)} className={colorInputCls} /></label>
              )}
              <label className={cellCls}><span>Texte bouton</span><input type="color" data-testid="hero-step2-cta-text-color" value={isTransparentCta ? safeHex(s.ctaTextColor, resolvedTitle) : resolvedCtaText} onChange={(e) => onSettingsChange("ctaTextColor", e.target.value)} className={colorInputCls} /></label>
            </>
          )}
          {!isTextHidden && supportsBadgeAndSecondaryCta && (
            <>
              <label className={cellCls}><span>Fond du badge</span><input type="color" data-testid="hero-badge-bg-color" value={resolvedBadgeBg} onChange={(e) => onSettingsChange("badgeBgColor", e.target.value)} className={colorInputCls} /></label>
              <label className={cellCls}><span>Texte badge</span><input type="color" data-testid="hero-badge-text-color" value={resolvedBadgeText} onChange={(e) => onSettingsChange("badgeTextColor", e.target.value)} className={colorInputCls} /></label>
            </>
          )}
          <label className={cellCls}>
            <span>{isFullBleedEngine && s.imageFit !== "contain" ? "Fond de secours" : "Fond bannière"}</span>
            <input type="color" data-testid="hero-bg-color" value={resolvedBg} onChange={(e) => onSettingsChange({ bannerBgColor: e.target.value, bannerBgGradient: "", paletteId: "custom" })} className={colorInputCls} />
          </label>
          <div className="h-9 px-2.5 rounded-lg border border-[var(--studio-border)] bg-[var(--studio-surface-elevated)] flex items-center justify-between text-[11.5px] font-medium text-[var(--studio-text)]">
            <button
              type="button" data-testid="hero-border-toggle"
              onClick={() => onSettingsChange({ bannerBorderWidthPx: hasBorderEnabled ? 0 : 1 })}
              className="text-start truncate cursor-pointer hover:text-[var(--studio-black)]"
              title="Cliquer pour activer ou désactiver la bordure"
            >
              {hasBorderEnabled ? "Bordure" : "Sans bord"}
            </button>
            {hasBorderEnabled && (
              <input type="color" data-testid="hero-banner-border-color" value={resolvedBorder} onChange={(e) => onSettingsChange({ bannerBorderColor: e.target.value, bannerBorderWidthPx: s.bannerBorderWidthPx || 1 })} className={colorInputCls} />
            )}
          </div>
          {isShadowActive && (
            <div className="col-span-2 h-9 px-2.5 rounded-lg border border-[var(--studio-border)] bg-[var(--studio-surface-elevated)] flex items-center justify-between text-[11.5px] font-medium text-[var(--studio-text)]">
              <span>Couleur de l&apos;ombre</span>
              <div className="flex items-center gap-1.5">
                <input type="color" data-testid="hero-step2-shadow-color" value={resolvedShadowColor} onChange={(e) => onSettingsChange({ bannerShadowColor: e.target.value, bannerShadowEnabled: true })} className={colorInputCls} />
                {s.bannerShadowColor && (
                  <button type="button" aria-label="Réinitialiser la couleur de l'ombre" onClick={() => onSettingsChange("bannerShadowColor", undefined)} title="Réinitialiser" className="p-0.5 text-[var(--studio-muted)] hover:text-[var(--studio-black)] cursor-pointer">
                    <RotateCcw className="w-3 h-3" />
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {!isFullBleedEngine && (
        <div className="space-y-2 pt-3 border-t border-[var(--studio-border)]">
          <div className="flex items-center justify-between">
            <span className="text-[11.5px] font-medium text-[var(--studio-black)]">Dégradé doux dans les 4 coins</span>
            <button
              type="button" data-testid="hero-toggle-corner-colors" aria-pressed={Boolean(s.useCornerColors)}
              onClick={() => {
                const next = !s.useCornerColors;
                onSettingsChange(
                  next
                    ? { useCornerColors: true, cornerColorTl: s.cornerColorTl || s.bannerBgColor || themeCanvas, cornerColorTr: s.cornerColorTr || themeSurface, cornerColorBr: s.cornerColorBr || themeCanvas, cornerColorBl: s.cornerColorBl || themeSurface }
                    : { useCornerColors: false }
                );
              }}
              className={`h-6 px-2 rounded-md text-[11px] font-medium border cursor-pointer ${s.useCornerColors ? "bg-[var(--studio-primary)] text-[var(--studio-white)] border-[var(--studio-primary)]" : "bg-[var(--studio-surface-elevated)] text-[var(--studio-muted)] border-[var(--studio-border)]"}`}
            >
              {s.useCornerColors ? "Activé" : "Désactivé"}
            </button>
          </div>
          {s.useCornerColors && (
            <div className="grid grid-cols-2 gap-1.5" data-testid="hero-corner-colors-grid">
              <label className={cornerCls}><span>Haut début</span><input type="color" data-testid="hero-corner-color-tl" value={safeHex(s.cornerColorTl, themeCanvas)} onChange={(e) => onSettingsChange("cornerColorTl", e.target.value)} className="w-5 h-5 rounded cursor-pointer" /></label>
              <label className={cornerCls}><span>Haut fin</span><input type="color" data-testid="hero-corner-color-tr" value={safeHex(s.cornerColorTr, themeSurface)} onChange={(e) => onSettingsChange("cornerColorTr", e.target.value)} className="w-5 h-5 rounded cursor-pointer" /></label>
              <label className={cornerCls}><span>Bas début</span><input type="color" data-testid="hero-corner-color-bl" value={safeHex(s.cornerColorBl, themeSurface)} onChange={(e) => onSettingsChange("cornerColorBl", e.target.value)} className="w-5 h-5 rounded cursor-pointer" /></label>
              <label className={cornerCls}><span>Bas fin</span><input type="color" data-testid="hero-corner-color-br" value={safeHex(s.cornerColorBr, themeCanvas)} onChange={(e) => onSettingsChange("cornerColorBr", e.target.value)} className="w-5 h-5 rounded cursor-pointer" /></label>
            </div>
          )}
        </div>
      )}
    </>
  );
};
