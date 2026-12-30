import React from "react";

interface TypographySlidersProps {
  fontFamily: string;
  setFontFamily: (v: string) => void;
  borderRadiusPx: number;
  setBorderRadiusPx: (v: number) => void;
  spacingYPx: number;
  setSpacingYPx: (v: number) => void;
  titleFontSizePx: number;
  setTitleFontSizePx: (v: number) => void;
  bodyFontSizePx: number;
  setBodyFontSizePx: (v: number) => void;
}

export const TypographySliders: React.FC<TypographySlidersProps> = ({
  fontFamily,
  setFontFamily,
  borderRadiusPx,
  setBorderRadiusPx,
  spacingYPx,
  setSpacingYPx,
  titleFontSizePx,
  setTitleFontSizePx,
  bodyFontSizePx,
  setBodyFontSizePx,
}) => {
  return (
    <div className="space-y-3 pt-3 border-t border-[var(--studio-border)]">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold text-[11px] uppercase tracking-wider text-[var(--studio-text-muted)]">
          Typographie &amp; Métriques
        </h3>
      </div>

      <div className="space-y-1">
        <label htmlFor="identity-font-family" className="font-medium text-[var(--studio-text)] text-[11px] block">Police principale</label>
        <select
          id="identity-font-family"
          value={fontFamily}
          onChange={(e) => setFontFamily(e.target.value)}
          className="w-full h-9 px-2.5 bg-[var(--studio-surface)] border border-[var(--studio-border)] rounded-lg text-[var(--studio-text)] text-xs focus:outline-none focus:border-[var(--studio-primary)]"
        >
          <option value="'Plus Jakarta Sans', sans-serif">Plus Jakarta Sans — Moderne</option>
          <option value="'Playfair Display', serif">Playfair Display — Éditorial</option>
          <option value="'Outfit', sans-serif">Outfit — Contemporain</option>
          <option value="'DM Sans', sans-serif">DM Sans — Minimaliste</option>
          <option value="'Cairo', sans-serif">Cairo — Franco-Arabe</option>
          <option value="'Noto Sans Arabic', sans-serif">Noto Sans Arabic — Arabe moderne</option>
        </select>
      </div>

      <div className="grid grid-cols-2 gap-3 pt-1">
        <div className="space-y-1">
          <div className="flex justify-between items-center text-[11px] tabular-nums">
            <label htmlFor="identity-radius" className="text-[var(--studio-text-secondary)]">Arrondi</label>
            <span className="font-mono text-[var(--studio-text)] font-semibold">{borderRadiusPx}px</span>
          </div>
          <input
            id="identity-radius"
            type="range"
            min={0}
            max={32}
            step={2}
            value={borderRadiusPx}
            onChange={(e) => setBorderRadiusPx(parseInt(e.target.value, 10))}
            className="w-full accent-[var(--studio-primary)] cursor-pointer"
          />
        </div>

        <div className="space-y-1">
          <div className="flex justify-between items-center text-[11px] tabular-nums">
            <span className="text-slate-600">Espacement</span>
            <span className="font-mono text-slate-900 font-semibold">{spacingYPx}px</span>
          </div>
          <input
            type="range"
            min={8}
            max={64}
            step={4}
            value={spacingYPx}
            onChange={(e) => setSpacingYPx(parseInt(e.target.value, 10))}
            className="w-full accent-slate-900 cursor-pointer"
          />
        </div>

        <div className="space-y-1">
          <div className="flex justify-between items-center text-[11px] tabular-nums">
            <span className="text-slate-600">Taille titres</span>
            <span className="font-mono text-slate-900 font-semibold">{titleFontSizePx}px</span>
          </div>
          <input
            type="range"
            min={20}
            max={48}
            step={2}
            value={titleFontSizePx}
            onChange={(e) => setTitleFontSizePx(parseInt(e.target.value, 10))}
            className="w-full accent-slate-900 cursor-pointer"
          />
        </div>

        <div className="space-y-1">
          <div className="flex justify-between items-center text-[11px] tabular-nums">
            <span className="text-slate-600">Texte courant</span>
            <span className="font-mono text-slate-900 font-semibold">{bodyFontSizePx}px</span>
          </div>
          <input
            type="range"
            min={12}
            max={18}
            step={1}
            value={bodyFontSizePx}
            onChange={(e) => setBodyFontSizePx(parseInt(e.target.value, 10))}
            className="w-full accent-slate-900 cursor-pointer"
          />
        </div>
      </div>
    </div>
  );
};
