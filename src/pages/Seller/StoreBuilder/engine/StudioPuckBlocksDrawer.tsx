import React, { useMemo, useState } from "react";
import { Puck } from "@puckeditor/core";
import { Plus, Search, Sparkles, X } from "lucide-react";
import { toast } from "react-hot-toast";
import { useIsInsidePuckEditor } from "./PuckEditorAdapter";
import { useOlmartPuck } from "./puck.config";
import { usePuckStoreRuntime } from "./puck.runtimeContext";
import { OLMART_PUCK_PRESETS_31, type OlmartMultiColumnPreset } from "./catalog/puckPresets31";
import { PUCK_BLOCK_MINIATURES } from "./puckBlockMiniatures";
import { matchesBlockSearch, PuckBlockFilterProvider } from "./puckBlockFilterContext";
import { resolvePresetInsertIndex } from "./puckDrawerInsertHelper";
import { useStudioStore } from "../store/useStudioStore";
import "./puck-drawer.css";

type DrawerFilterTab = "all" | "blocks" | "presets";

const FILTER_TABS: ReadonlyArray<{ id: DrawerFilterTab; label: string }> = [
  { id: "all", label: "Tout" },
  { id: "blocks", label: "Blocs" },
  { id: "presets", label: "Modèles" },
];

const PRESET_LAYOUT_RECTS: Record<"2" | "3" | "2-1" | "1-2", ReadonlyArray<{ x: number; w: number; primary?: boolean }>> = {
  "2": [{ x: 2, w: 19, primary: true }, { x: 23, w: 19 }],
  "3": [{ x: 2, w: 12, primary: true }, { x: 16, w: 12 }, { x: 30, w: 12 }],
  "2-1": [{ x: 2, w: 25, primary: true }, { x: 29, w: 13 }],
  "1-2": [{ x: 2, w: 13 }, { x: 17, w: 25, primary: true }],
};

const renderPresetMiniSvg = (layoutHint: OlmartMultiColumnPreset["layoutHint"] = "2") => (
  <svg viewBox="0 0 44 28" className="w-10 h-6.5 shrink-0" aria-hidden="true">
    {PRESET_LAYOUT_RECTS[layoutHint].map((r) => (
      <rect
        key={r.x}
        x={r.x}
        y="3"
        width={r.w}
        height="22"
        rx="2"
        fill="var(--studio-highlight-soft, #EFF6FF)"
        stroke={r.primary ? "var(--studio-focus, #005BD3)" : "var(--studio-border-strong, #CBD5E1)"}
        strokeWidth="1.2"
      />
    ))}
  </svg>
);

const PuckBlocksDrawerInner: React.FC = () => {
  const contentLength = useOlmartPuck((s) => (Array.isArray(s.appState.data.content) ? s.appState.data.content.length : 0));
  const itemSelector = useOlmartPuck((s) => s.appState.ui.itemSelector);
  const dispatch = useOlmartPuck((s) => s.dispatch);
  const { theme } = usePuckStoreRuntime();
  const [query, setQuery] = useState("");
  const [activeTab, setActiveTab] = useState<DrawerFilterTab>("all");

  const filteredPresets = useMemo(
    () =>
      OLMART_PUCK_PRESETS_31.filter((preset) =>
        matchesBlockSearch([preset.label, preset.sector, preset.description, preset.id], query)
      ),
    [query]
  );

  const matchingBlockCount = useMemo(() => {
    if (!query.trim()) return Object.keys(PUCK_BLOCK_MINIATURES).length;
    return Object.entries(PUCK_BLOCK_MINIATURES).filter(([name, meta]) =>
      matchesBlockSearch([name, meta.title, meta.subtitle], query)
    ).length;
  }, [query]);

  const isSearchActive = query.trim().length > 0;
  const showPresets = activeTab !== "blocks" && filteredPresets.length > 0;
  const showBlocks = activeTab !== "presets" && matchingBlockCount > 0;
  const hasNoResults = !showPresets && !showBlocks;

  const emptyMessage =
    activeTab === "presets"
      ? `Aucun modèle trouvé pour « ${query} »`
      : activeTab === "blocks"
      ? `Aucun bloc trouvé pour « ${query} »`
      : `Aucun bloc ni modèle trouvé pour « ${query} »`;

  const handleTabKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, currentIdx: number) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    const isRtl = typeof document !== "undefined" && document.documentElement.dir === "rtl";
    const step = (e.key === "ArrowRight") === !isRtl ? 1 : -1;
    const nextIdx = (currentIdx + step + FILTER_TABS.length) % FILTER_TABS.length;
    setActiveTab(FILTER_TABS[nextIdx].id);
  };

  const handleInsertPreset = (preset: OlmartMultiColumnPreset) => {
    const seed = `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`;
    const nextBlock = preset.buildBlock(seed, theme?.sector);
    const nextIndex = resolvePresetInsertIndex(contentLength, itemSelector);
    const nextBlockId = typeof nextBlock.props?.id === "string" ? nextBlock.props.id : "";
    const targetUi = { itemSelector: { zone: "root:default-zone", index: nextIndex } };

    if (nextBlockId) {
      dispatch({
        type: "insert",
        componentType: nextBlock.type,
        destinationZone: "root:default-zone",
        destinationIndex: nextIndex,
        id: nextBlockId,
        recordHistory: false,
      });
      dispatch({
        type: "replace",
        data: nextBlock,
        destinationZone: "root:default-zone",
        destinationIndex: nextIndex,
        ui: targetUi,
        recordHistory: true,
      });
    } else {
      dispatch({
        type: "insert",
        componentType: nextBlock.type,
        destinationZone: "root:default-zone",
        destinationIndex: nextIndex,
      });
      dispatch({ type: "setUi", ui: targetUi });
    }
    useStudioStore.getState().requestOpenInspector({ navMode: "sections", tab: "content" });
    toast.success(`Modèle « ${preset.label} » ajouté`);
  };

  return (
    <PuckBlockFilterProvider query={query}>
      <div
        className="olmart-puck-blocks-drawer space-y-3"
        data-search-active={isSearchActive ? "true" : "false"}
        data-testid="studio-puck-blocks-drawer"
      >
        <div className="space-y-2 sticky top-0 z-10 pb-2 bg-[var(--studio-white)] border-b border-[var(--studio-border)]">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[var(--studio-muted)] absolute start-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              data-testid="puck-blocks-search-input"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Rechercher un bloc ou modèle…"
              aria-label="Rechercher un bloc ou modèle"
              className="w-full h-8 ps-8 pe-7 rounded-lg border border-[var(--studio-border)] bg-[var(--studio-surface-subtle)] text-[11.5px] text-[var(--studio-black)] placeholder:text-[var(--studio-muted)] focus:outline-none focus:border-[var(--studio-focus)]"
            />
            {query && (
              <button
                type="button"
                data-testid="puck-blocks-search-clear"
                onClick={() => setQuery("")}
                aria-label="Effacer la recherche"
                className="absolute end-1.5 top-1/2 -translate-y-1/2 p-0.5 rounded text-[var(--studio-muted)] hover:text-[var(--studio-black)] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div
            className="grid grid-cols-3 gap-1 p-0.5 rounded-lg bg-[var(--studio-surface-subtle)] border border-[var(--studio-border)]"
            role="tablist"
            aria-label="Filtrer la bibliothèque"
          >
            {FILTER_TABS.map((tab, idx) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  aria-controls={`puck-drawer-panel-${tab.id}`}
                  data-testid={`puck-blocks-filter-${tab.id}`}
                  onClick={() => setActiveTab(tab.id)}
                  onKeyDown={(e) => handleTabKeyDown(e, idx)}
                  className={`py-1 rounded-md text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? "bg-[var(--studio-surface-elevated)] text-[var(--studio-black)] font-semibold shadow-2xs"
                      : "text-[var(--studio-muted)] hover:text-[var(--studio-black)]"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        <div id={`puck-drawer-panel-${activeTab}`} role="tabpanel" className="space-y-3">
          {showPresets && (
            <div className="space-y-1.5" data-testid="puck-presets-31-section">
              <span className="flex items-center justify-between gap-1 text-[10.5px] font-semibold text-[var(--studio-text)] px-0.5">
                <span className="flex items-center gap-1">
                  <Sparkles className="w-3 h-3 text-[var(--studio-focus)]" />
                  <span>Modèles prêts</span>
                </span>
                <span className="text-[10px] font-medium text-[var(--studio-muted)] tabular-nums">
                  {filteredPresets.length}
                </span>
              </span>
              <div className="space-y-1.5">
                {filteredPresets.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    data-testid={`puck-preset-insert-${preset.id}`}
                    onClick={() => handleInsertPreset(preset)}
                    className="w-full text-start p-2 rounded-lg border border-[var(--studio-border)] bg-[var(--studio-surface-elevated)] hover:border-[var(--studio-focus)] hover:bg-[var(--studio-surface-hover)] transition-colors cursor-pointer flex items-center gap-2"
                  >
                    <div className="rounded border border-[var(--studio-border)] bg-[var(--studio-surface-subtle)] p-0.5 shrink-0">
                      {renderPresetMiniSvg(preset.layoutHint)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1.5">
                        <span className="text-[11.5px] font-semibold text-[var(--studio-black)] truncate">{preset.label}</span>
                        <span className="text-[10px] font-medium text-[var(--studio-focus)] shrink-0">{preset.sector}</span>
                      </div>
                      <p className="text-[10px] text-[var(--studio-muted)] mt-0.5 line-clamp-1">{preset.description}</p>
                    </div>
                    <span className="w-8 h-8 rounded-md border border-[var(--studio-border)] bg-[var(--studio-surface-subtle)] text-[var(--studio-text)] inline-flex items-center justify-center shrink-0">
                      <Plus className="w-3.5 h-3.5" />
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {activeTab !== "presets" && (
            <div className={`${showPresets ? "pt-2 border-t border-[var(--studio-border)]" : ""} space-y-1.5 ${showBlocks ? "" : "hidden"}`}>
              <span className="block text-[10.5px] font-medium text-[var(--studio-muted)] px-0.5">Cliquez sur + ou glissez sur la page</span>
              <Puck.Components />
            </div>
          )}

          {hasNoResults && (
            <div data-testid="puck-blocks-empty-state" className="py-6 px-3 text-center rounded-lg border border-dashed border-[var(--studio-border)] bg-[var(--studio-surface-subtle)]">
              <p className="text-[11.5px] font-medium text-[var(--studio-text)]">{emptyMessage}</p>
              <button type="button" onClick={() => { setQuery(""); setActiveTab("all"); }} className="mt-2 text-[11px] font-semibold text-[var(--studio-focus)] hover:underline cursor-pointer">
                Réinitialiser le filtre
              </button>
            </div>
          )}
        </div>
      </div>
    </PuckBlockFilterProvider>
  );
};

export const StudioPuckBlocksDrawer: React.FC = () => {
  const isInsidePuckEditor = useIsInsidePuckEditor();
  if (!isInsidePuckEditor) {
    return (
      <div className="p-3 rounded-lg border border-dashed border-[var(--studio-border)] text-center text-[11.5px] text-[var(--studio-muted)]">
        Ouvrez le Studio complet pour utiliser la bibliothèque visuelle.
      </div>
    );
  }
  return <PuckBlocksDrawerInner />;
};
