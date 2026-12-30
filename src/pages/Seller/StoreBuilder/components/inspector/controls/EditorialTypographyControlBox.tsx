import React from "react";
import { Type } from "lucide-react";
import type {
  EditorialHeadingAccentStyle,
  EditorialUnderlineStyle,
} from "../../../../../../types/studio.types";
import { EditorialHeading } from "../../../../../../components/Store/EditorialHeading";

interface EditorialTypographyControlBoxProps {
  letterSpacing?: number;
  lineHeight?: number;
  headingAccentStyle?: EditorialHeadingAccentStyle;
  headingUnderlineStyle?: EditorialUnderlineStyle;
  accentColor?: string;
  isAr?: boolean;
  onChange: (patch: {
    letterSpacing?: number;
    lineHeight?: number;
    headingAccentStyle?: EditorialHeadingAccentStyle;
    headingUnderlineStyle?: EditorialUnderlineStyle;
  }) => void;
}

export const EditorialTypographyControlBox: React.FC<
  EditorialTypographyControlBoxProps
> = ({
  letterSpacing = 0,
  lineHeight = 1.15,
  isAr = false,
  onChange,
}) => {
  return (
    <div className="space-y-3 p-3 rounded-xl bg-[var(--studio-background)] border border-[var(--studio-border)] select-none">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-extrabold text-[var(--studio-black)] uppercase tracking-wider flex items-center gap-1.5">
          <Type className="w-3.5 h-3.5 text-[var(--studio-primary)]" />
          <span>
            {isAr
              ? "5. الطباعة الفنية والخطوط"
              : "Compositeur Typographique Éditorial"}
          </span>
        </span>
        <span className="px-1.5 py-0.5 rounded bg-[var(--studio-highlight-soft)] text-[var(--studio-focus)] text-[9px] font-extrabold">
          *Italique Serif*
        </span>
      </div>

      {/* Live Mini Preview of *...* monochrome serif italic */}
      <div className="p-3 rounded-lg bg-[#141414] text-[#FAF9F6] text-center">
        <EditorialHeading
          as="h4"
          text={isAr ? "تصميم *معاصر* وأنيق" : "Silhouettes *architecturées* & essentiels"}
          sectionStyles={{ letterSpacing, lineHeight }}
          className="text-base font-normal"
        />
        <p className="text-[10px] text-white/75 mt-1.5">
          {isAr
            ? "استخدم *نجمة* للخط المائل الكلاسيكي بنفس لون الحبر."
            : "Entourez un mot de *...* pour un italique Serif de la même couleur d'encre."}
        </p>
      </div>

      {/* Tracking / Letter Spacing (-0.04em to +0.25em) */}
      <div className="space-y-1">
        <div className="flex items-center justify-between text-[11px] tabular-nums">
          <span className="font-semibold text-[var(--studio-text)]">
            {isAr ? "تباعد الحروف (Tracking)" : "Approche / Tracking"}
          </span>
          <span className="font-mono font-bold text-[var(--studio-primary)]">
            {letterSpacing > 0 ? `+${letterSpacing.toFixed(2)}em` : `${letterSpacing.toFixed(2)}em`}
          </span>
        </div>
        <input
          type="range"
          aria-label={isAr ? "تباعد الحروف" : "Approche des lettres"}
          min={-0.04}
          max={0.25}
          step={0.01}
          value={letterSpacing}
          onChange={(e) => onChange({ letterSpacing: parseFloat(e.target.value) })}
          className="w-full accent-[var(--studio-primary)] cursor-pointer"
        />
        <div className="flex justify-between text-[9px] text-[var(--studio-text-muted)] font-medium">
          <span>{isAr ? "مضغوط (-0.04em)" : "Resserré (-0.04em)"}</span>
          <span>{isAr ? "متوازن (0em)" : "Standard (0em)"}</span>
          <span>{isAr ? "فاخر (+0.25em)" : "Spacieux (+0.25em)"}</span>
        </div>
      </div>

      {/* Line Height (0.95 to 1.6) */}
      <div className="space-y-1">
        <div className="flex items-center justify-between text-[11px] tabular-nums">
          <span className="font-semibold text-[var(--studio-text)]">
            {isAr ? "ارتفاع السطر (Line Height)" : "Interlignage"}
          </span>
          <span className="font-mono font-bold text-[var(--studio-primary)]">{lineHeight.toFixed(2)}</span>
        </div>
        <input
          type="range"
          aria-label={isAr ? "ارتفاع السطر" : "Interlignage"}
          min={0.95}
          max={1.6}
          step={0.05}
          value={lineHeight}
          onChange={(e) => onChange({ lineHeight: parseFloat(e.target.value) })}
          className="w-full accent-[var(--studio-primary)] cursor-pointer"
        />
        <div className="flex justify-between text-[9px] text-[var(--studio-text-muted)] font-medium">
          <span>{isAr ? "ملصق (0.95)" : "Affiche (0.95)"}</span>
          <span>{isAr ? "متوازن (1.20)" : "Éditorial (1.20)"}</span>
          <span>{isAr ? "مريح (1.60)" : "Aéré (1.60)"}</span>
        </div>
      </div>

      <p className="text-[10.5px] text-[var(--studio-text-muted)] leading-snug border-t border-[var(--studio-border)] pt-2">
        {isAr
          ? "الخطوط والألوان موحدة حسب السمة المختارة دون ألوان متفرقة."
          : "Direction monochrome : les mots entre *astérisques* héritent toujours de la couleur d'encre du thème actif (aucune coloration isolée)."}
      </p>
    </div>
  );
};
