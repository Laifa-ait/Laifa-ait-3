import React, { useEffect, useState } from "react";
import { Command } from "cmdk";
import {
  Search, Plus, Monitor, Tablet, Smartphone, Sparkles, Layers,
  Home, QrCode, Play, Edit3, UploadCloud, Undo2, Redo2, Palette,
  Settings, FileText, LayoutTemplate, ClipboardList, Moon, Sun,
  Hand, RotateCcw, Copy, Paintbrush, Languages, Columns2,
} from "lucide-react";
import { CustomPageSectionType } from "../../../../../domains/seller/customPage.types";
import { SECTION_CATALOG } from "../../constants/sectionCatalog";
import { useStudioStore } from "../../store/useStudioStore";
import { StudioNavMode } from "./studio.types";

interface StudioCommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  onAddSection: (
    type: CustomPageSectionType,
    defaultSettings: Record<string, unknown>,
    defaultTitle?: string
  ) => void;
  onSetViewport: (vp: "desktop" | "tablet" | "mobile") => void;
  onNavigatePage: (viewMode: "home" | "collection" | "category", slug?: string) => void;
  onToggleInteractiveMode: () => void;
  isInteractiveMode: boolean;
  onOpenAuditModal: () => void;
  onOpenQrModal: () => void;
  onPublish?: () => void;
  onUndo?: () => void;
  onRedo?: () => void;
  canUndo?: boolean;
  canRedo?: boolean;
  onSelectNavMode?: (mode: StudioNavMode) => void;
  onDuplicateSelected?: () => void;
  onCopySelectedStyle?: () => void;
  onPasteSelectedStyle?: () => void;
}

export const StudioCommandPalette: React.FC<StudioCommandPaletteProps> = ({
  isOpen, onClose, onAddSection, onSetViewport, onNavigatePage,
  onToggleInteractiveMode, isInteractiveMode, onOpenAuditModal, onOpenQrModal,
  onPublish, onUndo, onRedo, canUndo, canRedo, onSelectNavMode,
  onDuplicateSelected, onCopySelectedStyle, onPasteSelectedStyle,
}) => {
  const [query, setQuery] = useState("");
  const studioTheme = useStudioStore((s) => s.studioTheme);
  const toggleStudioTheme = useStudioStore((s) => s.toggleStudioTheme);
  const previewDir = useStudioStore((s) => s.previewDir);
  const togglePreviewDir = useStudioStore((s) => s.togglePreviewDir);
  const canvasPanEnabled = useStudioStore((s) => s.canvasPanEnabled);
  const setCanvasPanEnabled = useStudioStore((s) => s.setCanvasPanEnabled);
  const toggleSideBySideMobile = useStudioStore((s) => s.toggleSideBySideMobile);
  const setZoom = useStudioStore((s) => s.setZoom);
  const selectedSectionId = useStudioStore((s) => s.selectedSectionId);
  const hasCopiedStyles = useStudioStore((s) => Boolean(s.copiedSectionStyles));

  useEffect(() => {
    if (!isOpen) return;
    setQuery("");
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const run = (fn?: () => void) => {
    fn?.();
    onClose();
  };

  const itemCls =
    "w-full px-2.5 py-2 rounded-lg text-start text-[12px] font-medium text-[var(--studio-text)] flex items-center justify-between gap-2 cursor-pointer transition-colors data-[disabled=true]:opacity-40 data-[disabled=true]:cursor-not-allowed";

  return (
    <div
      className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-start justify-center pt-14 sm:pt-20 p-4 select-none"
      data-testid="studio-command-palette"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Palette de commandes Olmart Studio"
        className="w-full max-w-xl studio-chrome-popover studio-cmdk-root rounded-2xl overflow-hidden flex flex-col max-h-[80vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <Command label="Palette de commandes Olmart Studio" loop className="flex flex-col flex-1 min-h-0">
          <div className="px-4 py-3 border-b border-[var(--studio-border)] flex items-center gap-2.5">
            <Search className="w-4 h-4 text-[var(--studio-muted)] shrink-0" />
            <Command.Input
              data-testid="command-palette-search-input"
              value={query}
              onValueChange={setQuery}
              placeholder="Rechercher une action, un bloc ou un réglage..."
              autoFocus
              className="w-full bg-transparent text-[13px] font-medium text-[var(--studio-black)] placeholder:text-[var(--studio-muted)] focus:outline-none"
            />
            <button
              type="button"
              onClick={onClose}
              className="px-1.5 py-0.5 text-[10px] font-mono text-[var(--studio-muted)] hover:text-[var(--studio-black)] bg-[var(--studio-surface-subtle)] border border-[var(--studio-border)] rounded shrink-0 cursor-pointer"
            >
              ESC
            </button>
          </div>

          <Command.List className="flex-1 overflow-y-auto p-2 space-y-2">
            <Command.Empty className="py-8 text-center text-[12px] text-[var(--studio-muted)]">
              Aucune commande trouvée pour « {query} ».
            </Command.Empty>

            <Command.Group heading="Actions rapides">
              <Command.Item value="Publier la vitrine mettre en ligne" onSelect={() => run(onPublish)} className={itemCls}>
                <span className="flex items-center gap-2"><UploadCloud className="w-3.5 h-3.5 text-[var(--studio-focus)]" />Publier la vitrine</span>
              </Command.Item>
              <Command.Item value="Annuler undo" disabled={!canUndo} onSelect={() => run(onUndo)} className={itemCls}>
                <span className="flex items-center gap-2"><Undo2 className="w-3.5 h-3.5" />Annuler</span>
                <kbd className="text-[10px] font-mono text-[var(--studio-muted)]">Ctrl+Z</kbd>
              </Command.Item>
              <Command.Item value="Rétablir redo" disabled={!canRedo} onSelect={() => run(onRedo)} className={itemCls}>
                <span className="flex items-center gap-2"><Redo2 className="w-3.5 h-3.5" />Rétablir</span>
                <kbd className="text-[10px] font-mono text-[var(--studio-muted)]">Ctrl+Y</kbd>
              </Command.Item>
              <Command.Item value="Thème studio clair sombre dark light mode" onSelect={() => run(toggleStudioTheme)} className={itemCls}>
                <span className="flex items-center gap-2">
                  {studioTheme === "dark" ? <Sun className="w-3.5 h-3.5 text-amber-400" /> : <Moon className="w-3.5 h-3.5" />}
                  {studioTheme === "dark" ? "Passer le Studio en thème Clair" : "Passer le Studio en thème Sombre"}
                </span>
                <kbd className="text-[10px] font-mono text-[var(--studio-muted)]">Ctrl+Shift+L</kbd>
              </Command.Item>
              <Command.Item value="Direction arabe rtl francais ltr miroir" onSelect={() => run(togglePreviewDir)} className={itemCls}>
                <span className="flex items-center gap-2"><Languages className="w-3.5 h-3.5" />Basculer aperçu {previewDir === "rtl" ? "FR (LTR)" : "AR (RTL)"}</span>
              </Command.Item>
              <Command.Item value="Audit qualité contraste seo" onSelect={() => run(onOpenAuditModal)} className={itemCls}>
                <span className="flex items-center gap-2"><Sparkles className="w-3.5 h-3.5" />Audit qualité &amp; SEO</span>
              </Command.Item>
            </Command.Group>

            {selectedSectionId && (
              <Command.Group heading="Section sélectionnée">
                {onDuplicateSelected && (
                  <Command.Item value="Dupliquer section sélectionnée" onSelect={() => run(onDuplicateSelected)} className={itemCls}>
                    <span className="flex items-center gap-2"><Copy className="w-3.5 h-3.5" />Dupliquer la section</span>
                    <kbd className="text-[10px] font-mono text-[var(--studio-muted)]">Ctrl+D</kbd>
                  </Command.Item>
                )}
                {onCopySelectedStyle && (
                  <Command.Item value="Copier style section" onSelect={() => run(onCopySelectedStyle)} className={itemCls}>
                    <span className="flex items-center gap-2"><Paintbrush className="w-3.5 h-3.5" />Copier le style</span>
                    <kbd className="text-[10px] font-mono text-[var(--studio-muted)]">Ctrl+Alt+C</kbd>
                  </Command.Item>
                )}
                {onPasteSelectedStyle && (
                  <Command.Item value="Coller style section" disabled={!hasCopiedStyles} onSelect={() => run(onPasteSelectedStyle)} className={itemCls}>
                    <span className="flex items-center gap-2"><Paintbrush className="w-3.5 h-3.5" />Coller le style</span>
                    <kbd className="text-[10px] font-mono text-[var(--studio-muted)]">Ctrl+Alt+V</kbd>
                  </Command.Item>
                )}
              </Command.Group>
            )}

            <Command.Group heading="Canvas & Aperçu">
              <Command.Item value="Bureau desktop 1280" onSelect={() => run(() => onSetViewport("desktop"))} className={itemCls}>
                <span className="flex items-center gap-2"><Monitor className="w-3.5 h-3.5" />Aperçu Bureau (1280px)</span>
              </Command.Item>
              <Command.Item value="Tablette tablet 768" onSelect={() => run(() => onSetViewport("tablet"))} className={itemCls}>
                <span className="flex items-center gap-2"><Tablet className="w-3.5 h-3.5" />Aperçu Tablette (768px)</span>
              </Command.Item>
              <Command.Item value="Mobile telephone 390" onSelect={() => run(() => onSetViewport("mobile"))} className={itemCls}>
                <span className="flex items-center gap-2"><Smartphone className="w-3.5 h-3.5" />Aperçu Mobile (390×844)</span>
              </Command.Item>
              <Command.Item value="Double vue desktop mobile cote a cote" onSelect={() => run(toggleSideBySideMobile)} className={itemCls}>
                <span className="flex items-center gap-2"><Columns2 className="w-3.5 h-3.5" />Double vue Desktop + Mobile</span>
              </Command.Item>
              <Command.Item value="Mode main pan déplacer canvas" onSelect={() => run(() => setCanvasPanEnabled(!canvasPanEnabled))} className={itemCls}>
                <span className="flex items-center gap-2"><Hand className="w-3.5 h-3.5" />{canvasPanEnabled ? "Désactiver" : "Activer"} le mode Main (Pan)</span>
              </Command.Item>
              <Command.Item value="Zoom reset 100%" onSelect={() => run(() => setZoom(1))} className={itemCls}>
                <span className="flex items-center gap-2"><RotateCcw className="w-3.5 h-3.5" />Réinitialiser le zoom à 100 %</span>
                <kbd className="text-[10px] font-mono text-[var(--studio-muted)]">Ctrl+0</kbd>
              </Command.Item>
              <Command.Item value="Mode interactif tester aperçu client edition" onSelect={() => run(onToggleInteractiveMode)} className={itemCls}>
                <span className="flex items-center gap-2">{isInteractiveMode ? <Edit3 className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}{isInteractiveMode ? "Revenir en édition" : "Aperçu client"}</span>
                <kbd className="text-[10px] font-mono text-[var(--studio-muted)]">Ctrl+I</kbd>
              </Command.Item>
              <Command.Item value="QR mobile tester telephone" onSelect={() => run(onOpenQrModal)} className={itemCls}>
                <span className="flex items-center gap-2"><QrCode className="w-3.5 h-3.5" />QR Code mobile</span>
              </Command.Item>
            </Command.Group>

            <Command.Group heading="Navigation Studio">
              {([
                { id: "sections" as const, label: "Structure & Calques", icon: Layers },
                { id: "theme" as const, label: "Thème, couleurs & polices", icon: Palette },
                { id: "identity" as const, label: "Identité & Charte de marque", icon: Sparkles },
                { id: "header" as const, label: "En-tête & navigation", icon: LayoutTemplate },
                { id: "pages" as const, label: "Pages personnalisées", icon: FileText },
                { id: "media" as const, label: "Médiathèque", icon: LayoutTemplate },
                { id: "catalog" as const, label: "Catalogue produits", icon: Layers },
                { id: "orders" as const, label: "Commandes & Suivi", icon: ClipboardList },
                { id: "settings" as const, label: "Livraison, SEO & pixels", icon: Settings },
              ]).map((nav) => {
                const Icon = nav.icon;
                return (
                  <Command.Item key={nav.id} value={`${nav.label} ${nav.id}`} onSelect={() => run(() => onSelectNavMode?.(nav.id))} className={itemCls}>
                    <span className="flex items-center gap-2"><Icon className="w-3.5 h-3.5" />{nav.label}</span>
                  </Command.Item>
                );
              })}
              <Command.Item value="Aller page accueil home" onSelect={() => run(() => onNavigatePage("home"))} className={itemCls}>
                <span className="flex items-center gap-2"><Home className="w-3.5 h-3.5" />Voir page d&apos;accueil</span>
              </Command.Item>
            </Command.Group>

            <Command.Group heading={`Ajouter une section (${SECTION_CATALOG.length})`}>
              {SECTION_CATALOG.map((sec) => {
                const Icon = sec.icon;
                return (
                  <Command.Item
                    key={sec.type}
                    value={`Ajouter ${sec.title} ${sec.category} ${sec.description}`}
                    onSelect={() => run(() => onAddSection(sec.type, sec.defaultSettings, sec.title))}
                    className={itemCls}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <span className="w-6 h-6 rounded-md border border-[var(--studio-border)] bg-[var(--studio-surface-subtle)] flex items-center justify-center shrink-0">
                        <Icon className="w-3.5 h-3.5" />
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate text-[var(--studio-black)]">{sec.title}</span>
                        <span className="block truncate text-[10.5px] text-[var(--studio-muted)]">{sec.category} · {sec.description}</span>
                      </span>
                    </span>
                    <Plus className="w-3.5 h-3.5 text-[var(--studio-muted)] shrink-0" />
                  </Command.Item>
                );
              })}
            </Command.Group>
          </Command.List>
        </Command>
      </div>
    </div>
  );
};
