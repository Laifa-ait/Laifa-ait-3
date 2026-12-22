import React from "react";
import { Image as ImageIcon, Layers, LayoutGrid, Palette } from "lucide-react";

export type StudioRailPanel = "structure" | "blocks" | "theme" | "media";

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
  { id: "structure", label: "Structure", title: "Structure de la page", Icon: Layers },
  { id: "blocks", label: "Blocs", title: "Bibliothèque de blocs", Icon: LayoutGrid },
  { id: "theme", label: "Thème", title: "Thème et couleurs", Icon: Palette },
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
      className="hidden md:flex flex-col items-center w-12 shrink-0 bg-[#F8FAFC] border-e border-[#E3E5E8] py-2 gap-1.5 select-none z-10"
    >
      {RAIL_ITEMS.map(({ id, label, title, Icon }) => {
        const isActive =
          id === "theme" || id === "media"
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
            className={`group flex flex-col items-center justify-center w-10 min-h-[44px] rounded-lg transition-colors cursor-pointer ${
              isActive
                ? "bg-slate-900 text-white"
                : "text-slate-600 hover:bg-slate-200/70 hover:text-slate-900"
            }`}
          >
            <Icon className="w-4 h-4 shrink-0" />
            <span className="text-[9px] font-medium mt-0.5 leading-none truncate max-w-[38px]">
              {label}
            </span>
          </button>
        );
      })}
    </nav>
  );
};
