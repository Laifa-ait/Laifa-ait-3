import React from "react";
import {
  Smartphone, Tablet, RotateCw, ZoomIn, ZoomOut, Maximize2, QrCode,
  ShieldCheck, Eye, Edit3, Grid, PanelLeftClose, PanelLeftOpen,
  PanelRightClose, PanelRightOpen, Monitor, Moon, Sun, Hand, Columns2,
} from "lucide-react";

export type PreviewDevice = "mobile" | "tablet" | "desktop";
export type PreviewOrientation = "portrait" | "landscape";

interface PreviewControlToolbarProps {
  device: PreviewDevice;
  setDevice: (device: PreviewDevice) => void;
  orientation: PreviewOrientation;
  toggleOrientation: () => void;
  zoom: number;
  setZoom: React.Dispatch<React.SetStateAction<number>>;
  isInteractiveMode: boolean;
  setIsInteractiveMode: (val: boolean) => void;
  isDarkMode: boolean;
  setIsDarkMode: (val: boolean) => void;
  previewDir?: "ltr" | "rtl";
  onTogglePreviewDir?: () => void;
  showGrid: boolean;
  setShowGrid: (val: boolean) => void;
  isFullscreen: boolean;
  toggleFullscreen: () => void;
  onOpenQrModal: () => void;
  onOpenAuditModal: () => void;
  showLeftSidebar?: boolean;
  onToggleLeftSidebar?: () => void;
  showRightSidebar?: boolean;
  onToggleRightSidebar?: () => void;
  canvasPanEnabled?: boolean;
  onToggleCanvasPan?: () => void;
  isSideBySideMobile?: boolean;
  onToggleSideBySideMobile?: () => void;
  canvasWidthPx?: number | null;
  scrollContainerRef?: React.RefObject<HTMLDivElement | null>;
  pageSwitcherSlot?: React.ReactNode;
}

const ZOOM_PRESETS = [
  { label: "50 %", value: 0.5 },
  { label: "75 %", value: 0.75 },
  { label: "100 %", value: 1 },
  { label: "125 %", value: 1.25 },
  { label: "150 %", value: 1.5 },
];

function computeFitZoom(
  device: PreviewDevice,
  orientation: PreviewOrientation,
  canvasWidthPx: number | null,
  containerWidth?: number
): number {
  const targetW =
    canvasWidthPx ??
    (device === "mobile"
      ? orientation === "landscape" ? 844 : 390
      : device === "tablet"
      ? orientation === "landscape" ? 960 : 768
      : 1280);
  const availW = Math.max(320, (containerWidth || (typeof window !== "undefined" ? window.innerWidth : 1280)) - 64);
  if (availW >= targetW) return 1;
  return Math.max(0.4, Number((availW / targetW).toFixed(2)));
}

export const PreviewControlToolbar: React.FC<PreviewControlToolbarProps> = ({
  device, setDevice, orientation, toggleOrientation, zoom, setZoom,
  isInteractiveMode, setIsInteractiveMode, isDarkMode, setIsDarkMode,
  previewDir = "ltr", onTogglePreviewDir, showGrid, setShowGrid,
  isFullscreen, toggleFullscreen, onOpenQrModal, onOpenAuditModal,
  showLeftSidebar = true, onToggleLeftSidebar, showRightSidebar = true, onToggleRightSidebar,
  canvasPanEnabled = false, onToggleCanvasPan, isSideBySideMobile = false, onToggleSideBySideMobile,
  canvasWidthPx = null, scrollContainerRef, pageSwitcherSlot,
}) => {
  const handleZoomIn = () => setZoom((prev) => Math.min(Number((prev + 0.1).toFixed(2)), 2));
  const handleZoomOut = () => setZoom((prev) => Math.max(Number((prev - 0.1).toFixed(2)), 0.4));
  const handleFitToWindow = () => setZoom(computeFitZoom(device, orientation, canvasWidthPx, scrollContainerRef?.current?.clientWidth));
  const btnBase = "h-7 rounded-md text-[11px] font-medium flex items-center justify-center transition-colors cursor-pointer whitespace-nowrap shrink-0";
  const btnIdle = "text-[var(--studio-muted)] hover:bg-[var(--studio-surface-hover)] hover:text-[var(--studio-black)]";
  const btnActive = "bg-[var(--studio-primary)] text-[var(--studio-white)]";

  return (
    <div
      role="toolbar"
      aria-label="Contrôles du canvas"
      data-testid="studio-canvas-chrome-bar"
      className="w-full h-10 min-h-[40px] bg-[var(--studio-white)] border-b border-[var(--studio-border)] px-2 sm:px-2.5 z-20 select-none overflow-x-auto no-scrollbar"
    >
      <div className="flex items-center justify-between gap-2 h-full w-max min-w-full">
        <div className="flex items-center gap-1 shrink-0" role="group" aria-label="Panneaux et orientation">
          {onToggleLeftSidebar && (
            <button type="button" onClick={onToggleLeftSidebar} aria-label={showLeftSidebar ? "Masquer le panneau gauche" : "Afficher les calques"} title={showLeftSidebar ? "Masquer le panneau gauche" : "Afficher les calques"} className={`hidden md:inline-flex px-2 gap-1 ${btnBase} ${!showLeftSidebar ? btnActive : btnIdle}`}>
              {showLeftSidebar ? <PanelLeftClose className="w-3.5 h-3.5" /> : <PanelLeftOpen className="w-3.5 h-3.5" />}
              <span className="hidden xl:inline">Calques</span>
            </button>
          )}
          <div data-testid="canvas-toolbar-vp-switcher" className={`${isFullscreen ? "flex" : "flex md:hidden"} items-center gap-0.5 bg-[var(--studio-surface-subtle)] p-0.5 rounded-md border border-[var(--studio-border)]`}>
            {([{ id: "desktop" as const, icon: Monitor, title: "Bureau" }, { id: "tablet" as const, icon: Tablet, title: "Tablette" }, { id: "mobile" as const, icon: Smartphone, title: "Mobile" }]).map((vp) => {
              const Icon = vp.icon;
              return (
                <button key={vp.id} type="button" onClick={() => setDevice(vp.id)} aria-label={vp.title} aria-pressed={device === vp.id} title={vp.title} className={`w-7 h-7 md:w-6 md:h-6 rounded flex items-center justify-center cursor-pointer ${device === vp.id ? "bg-[var(--studio-surface-elevated)] text-[var(--studio-black)] shadow-2xs" : "text-[var(--studio-muted)] hover:text-[var(--studio-black)]"}`}>
                  <Icon className="w-3.5 h-3.5" />
                </button>
              );
            })}
          </div>
          {device !== "desktop" && (
            <button type="button" onClick={toggleOrientation} aria-label="Pivoter Portrait / Paysage" title="Pivoter Portrait / Paysage" className={`hidden sm:flex px-2 gap-1 ${btnBase} ${btnIdle}`}>
              <RotateCw className="w-3 h-3" /><span>{orientation === "landscape" ? "Paysage" : "Portrait"}</span>
            </button>
          )}
          {canvasWidthPx !== null && (
            <span data-testid="canvas-live-width-pill" className="hidden md:inline-flex px-2 h-6 items-center rounded-md bg-[var(--studio-highlight-soft)] text-[var(--studio-focus)] text-[10.5px] font-mono font-semibold tabular-nums">
              {canvasWidthPx}px
            </span>
          )}
          <button type="button" onClick={() => setIsInteractiveMode(!isInteractiveMode)} title={isInteractiveMode ? "Revenir en mode édition" : "Tester en mode interactif"} aria-label={isInteractiveMode ? "Revenir en mode édition" : "Tester la boutique en mode interactif"} className={`md:hidden ${btnBase} ${isInteractiveMode ? `px-2 gap-1 ${btnActive}` : "w-7 bg-[var(--studio-surface-subtle)] text-[var(--studio-text)]"}`}>
            {isInteractiveMode ? <Edit3 className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            {isInteractiveMode && <span>Éditer</span>}
          </button>
        </div>

        {pageSwitcherSlot && <div className="flex items-center justify-center shrink-0">{pageSwitcherSlot}</div>}

        <div className="flex items-center gap-1 shrink-0" role="group" aria-label="Zoom et affichage">
          {onToggleCanvasPan && (
            <button type="button" data-testid="canvas-pan-toggle" aria-pressed={canvasPanEnabled} onClick={onToggleCanvasPan} title="Mode Main / Pan du canvas (ou maintenez Espace)" aria-label="Activer le déplacement du canvas" className={`hidden md:flex w-7 ${btnBase} ${canvasPanEnabled ? btnActive : btnIdle}`}>
              <Hand className="w-3.5 h-3.5" />
            </button>
          )}
          {onToggleSideBySideMobile && device === "desktop" && (
            <button type="button" data-testid="canvas-side-by-side-toggle" aria-pressed={isSideBySideMobile} onClick={onToggleSideBySideMobile} title="Double vue Desktop + Mobile 390px" aria-label="Afficher l'aperçu mobile côte à côte" className={`hidden xl:flex w-7 ${btnBase} ${isSideBySideMobile ? btnActive : btnIdle}`}>
              <Columns2 className="w-3.5 h-3.5" />
            </button>
          )}
          <div className="hidden md:flex items-center bg-[var(--studio-surface-subtle)] border border-[var(--studio-border)] px-0.5 py-0.5 rounded-md">
            <button type="button" onClick={handleZoomOut} aria-label="Zoom arrière" title="Zoom arrière" className="w-7 h-6 flex items-center justify-center text-[var(--studio-muted)] hover:text-[var(--studio-black)] cursor-pointer rounded hover:bg-[var(--studio-surface-hover)]">
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <select
              aria-label="Niveau de zoom du canvas" data-testid="canvas-zoom-select"
              value={ZOOM_PRESETS.some((p) => p.value === zoom) ? String(zoom) : "custom"}
              onChange={(e) => {
                const v = e.target.value;
                if (v === "fit") handleFitToWindow();
                else if (v !== "custom") setZoom(Number(v));
              }}
              className="px-1 text-[11px] font-mono font-medium text-[var(--studio-black)] bg-transparent outline-none cursor-pointer tabular-nums"
            >
              {ZOOM_PRESETS.map((preset) => (<option key={preset.value} value={String(preset.value)} className="bg-[var(--studio-surface-elevated)] text-[var(--studio-black)]">{preset.label}</option>))}
              <option value="fit" className="bg-[var(--studio-surface-elevated)] text-[var(--studio-black)]">Ajuster</option>
              {!ZOOM_PRESETS.some((p) => p.value === zoom) && (<option value="custom" className="bg-[var(--studio-surface-elevated)] text-[var(--studio-black)]">{Math.round(zoom * 100)} %</option>)}
            </select>
            <button type="button" onClick={handleZoomIn} aria-label="Zoom avant" title="Zoom avant" className="w-7 h-6 flex items-center justify-center text-[var(--studio-muted)] hover:text-[var(--studio-black)] cursor-pointer rounded hover:bg-[var(--studio-surface-hover)]">
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
          </div>
          {onTogglePreviewDir && (
            <button type="button" data-testid="canvas-dir-toggle" aria-pressed={previewDir === "rtl"} onClick={onTogglePreviewDir} title={previewDir === "rtl" ? "Aperçu AR (RTL)" : "Aperçu FR (LTR)"} aria-label={previewDir === "rtl" ? "Basculer vers FR (LTR)" : "Basculer vers AR (RTL)"} className={`px-1.5 text-[10.5px] font-semibold tracking-wide ${btnBase} ${previewDir === "rtl" ? btnActive : btnIdle}`}>
              {previewDir === "rtl" ? "AR · RTL" : "FR · LTR"}
            </button>
          )}
          <button type="button" data-testid="canvas-dark-mode-toggle" aria-pressed={isDarkMode} onClick={() => setIsDarkMode(!isDarkMode)} title={isDarkMode ? "Simuler la boutique en clair" : "Simuler la boutique en sombre"} aria-label={isDarkMode ? "Revenir au rendu boutique clair" : "Simuler le rendu boutique sombre"} className={`w-7 ${btnBase} ${isDarkMode ? btnActive : btnIdle}`}>
            {isDarkMode ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
          </button>
          <button type="button" onClick={() => setShowGrid(!showGrid)} aria-pressed={showGrid} aria-label="Grille d'alignement" title="Grille d'alignement" className={`hidden sm:flex w-7 ${btnBase} ${showGrid ? btnActive : btnIdle}`}>
            <Grid className="w-3.5 h-3.5" />
          </button>
          <button type="button" onClick={onOpenQrModal} aria-label="Tester sur téléphone via QR Code" title="Tester sur téléphone via QR Code" className={`hidden md:flex w-7 ${btnBase} ${btnIdle}`}>
            <QrCode className="w-3.5 h-3.5" />
          </button>
          <button type="button" onClick={onOpenAuditModal} title="Audit Qualité" aria-label="Audit Qualité" className={`md:hidden w-7 ${btnBase} ${btnIdle}`}>
            <ShieldCheck className="w-3.5 h-3.5" />
          </button>
          <button type="button" onClick={toggleFullscreen} title={isFullscreen ? "Quitter Plein Écran" : "Aperçu Plein Écran"} aria-label={isFullscreen ? "Quitter Plein Écran" : "Aperçu Plein Écran"} className={`w-7 ${btnBase} ${isFullscreen ? btnActive : btnIdle}`}>
            <Maximize2 className="w-3.5 h-3.5" />
          </button>
          {onToggleRightSidebar && (
            <>
              <span className="h-4 w-px bg-[var(--studio-border)] hidden md:block mx-0.5" aria-hidden="true" />
              <button type="button" onClick={onToggleRightSidebar} aria-label={showRightSidebar ? "Masquer l'inspecteur" : "Afficher l'inspecteur"} title={showRightSidebar ? "Masquer l'inspecteur" : "Afficher l'inspecteur"} className={`hidden md:inline-flex px-2 gap-1 ${btnBase} ${!showRightSidebar ? btnActive : btnIdle}`}>
                <span className="hidden xl:inline">Inspecteur</span>
                {showRightSidebar ? <PanelRightClose className="w-3.5 h-3.5" /> : <PanelRightOpen className="w-3.5 h-3.5" />}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
