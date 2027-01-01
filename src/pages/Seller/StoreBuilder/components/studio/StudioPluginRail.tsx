import React from "react";
import { Files, Image as ImageIcon, Layers, LayoutGrid, Palette } from "lucide-react";

export type StudioRailPanel = "pages" | "structure" | "blocks" | "theme" | "media";

interface StudioPluginRailProps {
  activePanel: StudioRailPanel;
  isLeftOpen: boolean;
  onSelectPanel: (panel: StudioRailPanel) => void;
}

const RAIL_ITEMS: ReadonlyArray<{
  id: StudioRailPanel;
  label: string;
  title: string;
  Icon: React.ElementType;
}> = [
  { id: "pages", label: "Pages", title: "Pages de la boutique", Icon: Files },
  { id: "structure", label: "Structure", title: "Calques et structure de la page", Icon: Layers },
  { id: "blocks", label: "Blocs", title: "Bibliothèque de blocs", Icon: LayoutGrid },
  { id: "theme", label: "Thème", title: "Thème, couleurs et typographie", Icon: Palette },
  { id: "media", label: "Médias", title: "Médias & Catalogue", Icon: ImageIcon },
];

export const StudioPluginRail: React.FC<StudioPluginRailProps> = ({
  activePanel,
  isLeftOpen,
  onSelectPanel,
}) => {
  return (
    <nav
      aria-label="Outils du studio"
      data-testid="studio-plugin-rail"
      className="hidden md:flex flex-col items-center w-[58px] shrink-0 bg-[var(--studio-white)] border-e border-[var(--studio-border)] py-2.5 gap-1 select-none z-10"
    >
      {RAIL_ITEMS.map(({ id, label, title, Icon }) => {
        const isActive =
          id === "pages" || id === "theme" || id === "media"
            ? activePanel === id
            : isLeftOpen && activePanel === id;
        return (
          <button
            key={id}
            type="button"
            data-testid={`studio-rail-${id}`}
            aria-label={title}
            aria-pressed={isActive}
            title={title}
            onClick={() => onSelectPanel(id)}
            className={`group flex flex-col items-center justify-center w-[48px] min-h-[42px] rounded-lg transition-colors cursor-pointer ${
              isActive
                ? "bg-[var(--studio-primary)] text-[var(--studio-white)]"
                : "text-[var(--studio-muted)] hover:bg-[var(--studio-surface-hover)] hover:text-[var(--studio-black)]"
            }`}
          >
            <Icon className="w-4 h-4 shrink-0" />
            <span className="text-[9.5px] font-medium mt-0.5 leading-none whitespace-nowrap">
              {label}
            </span>
          </button>
        );
      })}
    </nav>
  );
};
