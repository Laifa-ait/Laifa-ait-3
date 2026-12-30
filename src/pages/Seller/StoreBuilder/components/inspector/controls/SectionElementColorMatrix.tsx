import React from "react";
import { RotateCcw } from "lucide-react";
import {
  CustomPageSectionStyles,
  CustomPageTheme,
} from "../../../../../../domains/seller/customPage.types";
import {
  buildSectionColorGroups,
  ColorSlotItem,
  PRICE_SECTIONS,
} from "./sectionColorSlotsConfig";

interface SectionElementColorMatrixProps {
  sectionType?: string;
  styles: CustomPageSectionStyles;
  settings?: Record<string, unknown>;
  theme?: CustomPageTheme;
  onStylesChange: (
    fieldOrPatch: keyof CustomPageSectionStyles | Partial<CustomPageSectionStyles>,
    value?: unknown
  ) => void;
  onSettingsChange?: (
    fieldOrPatch: string | Record<string, unknown>,
    value?: unknown
  ) => void;
}

export const SectionElementColorMatrix: React.FC<SectionElementColorMatrixProps> = ({
  sectionType,
  styles,
  settings,
  theme,
  onStylesChange,
  onSettingsChange,
}) => {
  const groups = buildSectionColorGroups(sectionType, theme, settings);

  const applyColorChange = (item: ColorSlotItem, nextValue: string | undefined) => {
    onStylesChange({ colorScheme: "custom", [item.key]: nextValue });
    if (onSettingsChange && item.heroSyncKey) {
      if (sectionType === "hero_banner") {
        onSettingsChange(item.heroSyncKey, nextValue);
      } else if (
        (item.key === "headingColor" || item.key === "subtitleColor") &&
        sectionType === "featured_categories"
      ) {
        onSettingsChange(item.heroSyncKey, nextValue);
      } else if (item.key === "iconColor" && PRICE_SECTIONS.has(sectionType || "")) {
        onSettingsChange("cardAccentColor", nextValue);
      }
    }
  };

  const HEX_RE = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;
  const [hexDrafts, setHexDrafts] = React.useState<Record<string, string>>({});

  return (
    <div
      className="border border-[var(--studio-border)] rounded-xl bg-[var(--studio-surface)] divide-y divide-[var(--studio-border)] select-none overflow-hidden"
      data-testid="section-element-color-matrix"
    >
      <div className="px-3 py-2 bg-[var(--studio-surface-muted)] flex items-center justify-between">
        <span className="text-[11px] font-semibold text-[var(--studio-text)]">
          Couleurs par élément
        </span>
        <span className="text-[10px] text-[var(--studio-text-muted)]">Contrôle individuel</span>
      </div>

      {groups.map((group) => (
        <div key={group.id} className="p-2.5 space-y-1.5">
          <span className="block text-[10px] font-semibold uppercase tracking-wider text-[var(--studio-text-muted)]">
            {group.title}
          </span>
          <div className="space-y-1">
            {group.items.map((item) => {
              const heroMirrorVal =
                sectionType === "hero_banner" && item.heroSyncKey && typeof settings?.[item.heroSyncKey] === "string"
                  ? (settings[item.heroSyncKey] as string)
                  : "";
              const rawVal = styles[item.key] || heroMirrorVal || "";
              const validHex = HEX_RE.test(rawVal) ? rawVal : item.fallback;
              const displayedText = hexDrafts[item.key] !== undefined ? hexDrafts[item.key] : rawVal;
              return (
                <div
                  key={item.key}
                  className="flex items-center justify-between gap-2 py-0.5 px-1 rounded-md hover:bg-[var(--studio-hover)]"
                >
                  <label
                    htmlFor={`color-${item.key}`}
                    className="text-[11px] font-medium text-[var(--studio-text)] truncate flex-1 cursor-pointer"
                  >
                    {item.label}
                  </label>
                  <div className="flex items-center gap-1 shrink-0">
                    <input
                      id={`color-${item.key}`}
                      type="color"
                      data-testid={`section-color-${item.key}`}
                      value={validHex}
                      onChange={(e) => {
                        setHexDrafts((p) => { const n = { ...p }; delete n[item.key]; return n; });
                        applyColorChange(item, e.target.value);
                      }}
                      className="w-7 h-7 rounded border border-[var(--studio-border)] bg-[var(--studio-surface)] p-0.5 cursor-pointer"
                    />
                    <input
                      type="text"
                      aria-label={`Code hexadécimal ${item.label}`}
                      data-testid={`section-hex-${item.key}`}
                      value={displayedText}
                      placeholder={item.fallback.toUpperCase()}
                      onChange={(e) => {
                        const v = e.target.value.trim();
                        setHexDrafts((p) => ({ ...p, [item.key]: v }));
                        if (!v) applyColorChange(item, undefined);
                        else if (HEX_RE.test(v)) applyColorChange(item, v);
                      }}
                      onBlur={() => setHexDrafts((p) => { const n = { ...p }; delete n[item.key]; return n; })}
                      className="w-20 h-7 px-1.5 rounded border border-[var(--studio-border)] font-mono text-[10px] text-[var(--studio-text)] bg-[var(--studio-surface)] focus:border-[var(--studio-primary)] focus:outline-none"
                    />
                    {rawVal && (
                      <button
                        type="button"
                        aria-label={`Réinitialiser ${item.label}`}
                        title="Réinitialiser cet élément"
                        data-testid={`section-reset-${item.key}`}
                        onClick={() => {
                          setHexDrafts((p) => { const n = { ...p }; delete n[item.key]; return n; });
                          applyColorChange(item, undefined);
                        }}
                        className="p-1.5 text-[var(--studio-text-muted)] hover:text-[var(--studio-red-ink,#be123c)] cursor-pointer"
                      >
                        <RotateCcw className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
};
