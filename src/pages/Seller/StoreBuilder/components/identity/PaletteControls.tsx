import React from "react";

interface PaletteControlsProps {
  canvasColor: string;
  setCanvasColor: (v: string) => void;
  surfaceColor: string;
  setSurfaceColor: (v: string) => void;
  accentColor: string;
  setAccentColor: (v: string) => void;
  primaryColor: string;
  setPrimaryColor: (v: string) => void;
  secondaryColor: string;
  setSecondaryColor: (v: string) => void;
}

const PRESET_PALETTES = [
  { name: "Obsidian Studio", canvas: "#F8FAFC", surface: "#FFFFFF", accent: "#0F172A", primary: "#1E293B", secondary: "#334155" },
  { name: "Nordic Paper", canvas: "#FAFAFA", surface: "#FFFFFF", accent: "#18181B", primary: "#27272A", secondary: "#3F3F46" },
  { name: "Cobalt Brutalist", canvas: "#F8FAFC", surface: "#FFFFFF", accent: "#2563EB", primary: "#1D4ED8", secondary: "#0F172A" },
  { name: "Emerald Lab", canvas: "#F6FBF7", surface: "#FFFFFF", accent: "#047857", primary: "#047857", secondary: "#064E3B" },
];

const HEX_RE = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;

export const PaletteControls: React.FC<PaletteControlsProps> = ({
  canvasColor,
  setCanvasColor,
  surfaceColor,
  setSurfaceColor,
  accentColor,
  setAccentColor,
  primaryColor,
  setPrimaryColor,
  secondaryColor,
  setSecondaryColor,
}) => {
  const [drafts, setDrafts] = React.useState<Record<string, string>>({});
  const tokens = [
    { id: "canvas", label: "60% Fond Canvas", value: canvasColor, setter: setCanvasColor, fallback: "#F8FAFC" },
    { id: "surface", label: "30% Surface Cartes", value: surfaceColor, setter: setSurfaceColor, fallback: "#FFFFFF" },
    { id: "accent", label: "10% Accent CTA", value: accentColor, setter: setAccentColor, fallback: "#0F172A" },
    { id: "primary", label: "Couleur Principale", value: primaryColor, setter: setPrimaryColor, fallback: "#1E293B" },
    { id: "secondary", label: "Couleur Secondaire", value: secondaryColor, setter: setSecondaryColor, fallback: "#334155" },
  ];

  return (
    <div className="space-y-3 pt-3 border-t border-[var(--studio-border)]">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold text-[11px] uppercase tracking-wider text-[var(--studio-text-muted)]">
          Palette 60-30-10
        </h3>
        <span className="text-[10.5px] text-[var(--studio-text-muted)]">Harmonie de base</span>
      </div>

      <div className="grid grid-cols-2 gap-1.5">
        {PRESET_PALETTES.map((preset) => (
          <button
            key={preset.name}
            type="button"
            onClick={() => {
              setDrafts({});
              setCanvasColor(preset.canvas);
              setSurfaceColor(preset.surface);
              setAccentColor(preset.accent);
              setPrimaryColor(preset.primary);
              setSecondaryColor(preset.secondary);
            }}
            className="p-2 bg-[var(--studio-surface)] border border-[var(--studio-border)] hover:border-[var(--studio-primary)] rounded-lg text-start transition-colors cursor-pointer flex flex-col gap-1.5"
          >
            <div className="flex h-2.5 w-full rounded overflow-hidden border border-[var(--studio-border)]">
              <div style={{ backgroundColor: preset.canvas }} className="w-1/2" />
              <div style={{ backgroundColor: preset.surface }} className="w-1/4" />
              <div style={{ backgroundColor: preset.accent }} className="w-1/4" />
            </div>
            <span className="text-[10.5px] font-medium text-[var(--studio-text)] truncate">{preset.name}</span>
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-2 pt-1">
        {tokens.map((tok) => {
          const safePickerVal = HEX_RE.test(tok.value) ? tok.value : tok.fallback;
          const displayed = drafts[tok.id] !== undefined ? drafts[tok.id] : tok.value;
          return (
            <div key={tok.id} className="space-y-1">
              <label htmlFor={`palette-hex-${tok.id}`} className="font-medium text-[var(--studio-text-secondary)] text-[10.5px] block">{tok.label}</label>
              <div className="flex items-center gap-1.5">
                <input
                  type="color"
                  aria-label={tok.label}
                  value={safePickerVal}
                  onChange={(e) => {
                    setDrafts((p) => { const n = { ...p }; delete n[tok.id]; return n; });
                    tok.setter(e.target.value);
                  }}
                  className="w-7 h-7 rounded cursor-pointer bg-transparent border border-[var(--studio-border)] shrink-0"
                />
                <input
                  id={`palette-hex-${tok.id}`}
                  type="text"
                  value={displayed}
                  onChange={(e) => {
                    const v = e.target.value.trim();
                    setDrafts((p) => ({ ...p, [tok.id]: v }));
                    if (HEX_RE.test(v)) tok.setter(v);
                  }}
                  onBlur={() => setDrafts((p) => { const n = { ...p }; delete n[tok.id]; return n; })}
                  className="w-full h-7 px-2 bg-[var(--studio-surface)] border border-[var(--studio-border)] rounded-md font-mono text-[10.5px] text-[var(--studio-text)] focus:outline-none focus:border-[var(--studio-primary)]"
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
