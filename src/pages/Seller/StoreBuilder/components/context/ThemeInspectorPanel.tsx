import React, { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { Check, Flame, LayoutTemplate, Palette, RefreshCw, RotateCcw } from "lucide-react";
import {
  CustomPageSection, CustomPageTheme, MediaGalleryItem, SellerStoreConfig,
} from "../../../../../domains/seller/customPage.types";
import { ThemeStyleUnifiedTab } from "./ThemeStyleUnifiedTab";
import { extractSaveErrorMessage, validateThemeHexColors } from "../../utils/studioConfigSanitizers";
import { lazyWithRetry } from "../../../../../utils/lazyWithRetry";
import {
  DEFAULT_GLOBAL_DESIGN_SYSTEM,
  buildUpdatedHeroPhotoPatch,
  countSectionsWithColorOverrides,
  stripHardcodedSectionColors,
} from "./themeInspectorDefaults";

const ThemeArchetypesTab = lazyWithRetry(() => import("./ThemeArchetypesTab"), "ThemeArchetypesTab");
const ThemeEcommerceWidgetsTab = lazyWithRetry(() => import("./ThemeEcommerceWidgetsTab"), "ThemeEcommerceWidgetsTab");

export type ThemeInspectorTabId = "style" | "architectures" | "widgets" | "atelier" | "colors" | "typography";
type VisibleThemeTabId = "style" | "architectures" | "widgets";

function normalizeTabId(raw?: ThemeInspectorTabId): VisibleThemeTabId {
  if (raw === "architectures" || raw === "widgets") return raw;
  return "style";
}

interface ThemeInspectorPanelProps {
  storeConfig?: SellerStoreConfig | null;
  currentTheme?: CustomPageTheme;
  initialTab?: ThemeInspectorTabId;
  sections?: CustomPageSection[];
  mediaGallery?: MediaGalleryItem[];
  onUploadMedia?: (file: File) => Promise<MediaGalleryItem>;
  onUpdateSection?: (id: string, patch: Partial<CustomPageSection>) => void;
  onReplaceSections?: (sections: CustomPageSection[]) => void;
  onSaveTheme: (theme: CustomPageTheme) => Promise<void>;
  onThemeChangeLive?: (theme: CustomPageTheme) => void;
  onApplyFullArchetype?: (sections: CustomPageSection[], theme: CustomPageTheme) => Promise<void> | void;
}

export { DEFAULT_GLOBAL_DESIGN_SYSTEM, countSectionsWithColorOverrides, stripHardcodedSectionColors };

const THEME_TABS: ReadonlyArray<{ id: VisibleThemeTabId; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: "style", label: "Style", icon: Palette },
  { id: "architectures", label: "Modèles", icon: LayoutTemplate },
  { id: "widgets", label: "Vente", icon: Flame },
];

export const ThemeInspectorPanel: React.FC<ThemeInspectorPanelProps> = ({
  storeConfig, currentTheme, initialTab = "style", sections = [],
  mediaGallery = [], onUploadMedia, onUpdateSection, onReplaceSections,
  onSaveTheme, onThemeChangeLive, onApplyFullArchetype,
}) => {
  const [theme, setTheme] = useState<CustomPageTheme>(() => ({
    ...DEFAULT_GLOBAL_DESIGN_SYSTEM, ...storeConfig?.theme, ...currentTheme,
  }));
  const [activeTab, setActiveTab] = useState<VisibleThemeTabId>(() => normalizeTabId(initialTab));
  const [saving, setSaving] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const savedTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const overrideCount = countSectionsWithColorOverrides(sections);

  useEffect(() => () => { if (savedTimerRef.current) clearTimeout(savedTimerRef.current); }, []);
  const flashSavedSuccess = useCallback(() => {
    setSavedSuccess(true);
    if (savedTimerRef.current) clearTimeout(savedTimerRef.current);
    savedTimerRef.current = setTimeout(() => setSavedSuccess(false), 2500);
  }, []);

  useEffect(() => setActiveTab(normalizeTabId(initialTab)), [initialTab]);
  useEffect(() => {
    if (currentTheme) setTheme((prev) => ({ ...prev, ...currentTheme }));
    else if (storeConfig?.theme) setTheme((prev) => ({ ...prev, ...storeConfig.theme }));
  }, [currentTheme, storeConfig?.theme]);

  const updateTheme = (patch: Partial<CustomPageTheme>) => {
    setSavedSuccess(false); setError(null);
    const next = { ...theme, ...patch };
    setTheme(next);
    onThemeChangeLive?.(next);
  };

  const handleResetGlobalTheme = () => {
    setSavedSuccess(false); setError(null);
    setTheme(DEFAULT_GLOBAL_DESIGN_SYSTEM);
    onThemeChangeLive?.(DEFAULT_GLOBAL_DESIGN_SYSTEM);
  };

  const runThemeMutation = async (fallback: string, action: () => Promise<void>) => {
    setSaving(true); setSavedSuccess(false); setError(null);
    try { await action(); flashSavedSuccess(); }
    catch (err) { setError(extractSaveErrorMessage(err, fallback)); }
    finally { setSaving(false); }
  };

  const handleSave = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const colorErr = validateThemeHexColors(theme);
    if (colorErr) { setError(colorErr); return; }
    await runThemeMutation("Échec de l'enregistrement du thème.", () => onSaveTheme(theme));
  };

  const handleApplyFullArchetype = async (newSections: CustomPageSection[], newTheme: CustomPageTheme) => {
    const mergedTheme: CustomPageTheme = { ...DEFAULT_GLOBAL_DESIGN_SYSTEM, ...newTheme };
    setTheme(mergedTheme); onThemeChangeLive?.(mergedTheme);
    await runThemeMutation("Échec de l'application du modèle.", async () => {
      if (onApplyFullArchetype) await onApplyFullArchetype(newSections, mergedTheme);
      else { onReplaceSections?.(newSections); await onSaveTheme(mergedTheme); }
    });
  };

  const handleApplyThemeOnly = async (newTheme: CustomPageTheme) => {
    const mergedTheme: CustomPageTheme = { ...DEFAULT_GLOBAL_DESIGN_SYSTEM, ...newTheme };
    setTheme(mergedTheme); onThemeChangeLive?.(mergedTheme);
    await runThemeMutation("Échec de l'enregistrement du thème.", () => onSaveTheme(mergedTheme));
  };

  const handleClearSectionOverrides = () => {
    if (sections.length > 0 && onReplaceSections) {
      onReplaceSections(stripHardcodedSectionColors(sections));
      flashSavedSuccess();
    }
  };

  const handleUpdateActiveHeroPhoto = (imageUrl: string) => {
    const heroSec = sections.find((s) => s.type === "hero_banner");
    const patch = buildUpdatedHeroPhotoPatch(heroSec, imageUrl);
    if (heroSec && patch && onUpdateSection) onUpdateSection(heroSec.id, patch);
  };

  const handleTabKeyDown = (e: React.KeyboardEvent, idx: number) => {
    const isRtl = typeof document !== "undefined" && document.documentElement.dir === "rtl";
    const delta = e.key === "ArrowRight" ? (isRtl ? -1 : 1) : e.key === "ArrowLeft" ? (isRtl ? 1 : -1) : 0;
    if (!delta) return;
    e.preventDefault();
    const nextIdx = (idx + delta + THEME_TABS.length) % THEME_TABS.length;
    setActiveTab(THEME_TABS[nextIdx].id);
  };

  return (
    <div className="flex h-full flex-col bg-[var(--studio-white)] select-none" data-testid="theme-inspector-panel">
      <div className="border-b border-[var(--studio-border)] px-4 py-3 flex items-center justify-between gap-2 shrink-0">
        <div className="min-w-0">
          <h2 className="text-[13px] font-semibold text-[var(--studio-text)] truncate">Design System Global</h2>
          <p className="text-[11px] text-[var(--studio-muted)] truncate">Direction artistique, modèles &amp; vente</p>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          {savedSuccess && (
            <span role="status" className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--studio-green-ink)]">
              <Check className="h-3.5 w-3.5" /> Synchronisé
            </span>
          )}
          <button
            type="button"
            title="Réinitialiser le thème global"
            data-testid="reset-global-theme-btn"
            onClick={handleResetGlobalTheme}
            className="min-h-[32px] px-2 rounded-lg border border-[var(--studio-border)] bg-[var(--studio-white)] hover:bg-[var(--studio-surface-hover)] text-[var(--studio-text)] text-[11px] font-medium flex items-center gap-1 cursor-pointer"
          >
            <RotateCcw className="h-3 w-3" /><span>Réinitialiser</span>
          </button>
        </div>
      </div>

      {overrideCount > 0 && onReplaceSections && (
        <div
          data-testid="section-overrides-notice"
          className="border-b border-[var(--studio-amber-ink)]/30 bg-[var(--studio-surface-subtle)] px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 shrink-0"
        >
          <span className="text-[10.5px] font-medium text-[var(--studio-amber-ink)] leading-tight">
            {overrideCount} section{overrideCount > 1 ? "s ont" : " a"} des couleurs locales personnalisées.
          </span>
          <button
            type="button"
            data-testid="clear-section-overrides-btn"
            onClick={handleClearSectionOverrides}
            className="shrink-0 min-h-[28px] px-2 rounded-md border border-[var(--studio-amber-ink)]/40 bg-[var(--studio-white)] hover:bg-[var(--studio-surface-hover)] text-[10px] font-bold text-[var(--studio-amber-ink)] cursor-pointer whitespace-nowrap"
          >
            Harmoniser au thème global
          </button>
        </div>
      )}

      <div role="tablist" aria-label="Onglets Design System" className="grid grid-cols-3 border-b border-[var(--studio-border)] bg-[var(--studio-white)] px-2 shrink-0 gap-1">
        {THEME_TABS.map((tab, idx) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              aria-controls={`theme-tabpanel-${tab.id}`}
              data-testid={`theme-tab-${tab.id}`}
              onClick={() => setActiveTab(tab.id)}
              onKeyDown={(e) => handleTabKeyDown(e, idx)}
              className={`min-h-[38px] flex items-center justify-center gap-1 py-2 px-1.5 border-b-2 text-[11px] transition-colors cursor-pointer min-w-0 ${
                isActive ? "border-[var(--studio-primary)] text-[var(--studio-text)] font-semibold" : "border-transparent text-[var(--studio-muted)] hover:text-[var(--studio-text)] font-medium"
              }`}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{tab.label}</span>
            </button>
          );
        })}
      </div>

      <div id={`theme-tabpanel-${activeTab}`} role="tabpanel" className="flex-1 overflow-y-auto p-4 space-y-4">
        {activeTab === "style" && (
          <ThemeStyleUnifiedTab
            theme={theme}
            sections={sections}
            onUpdateTheme={updateTheme}
            onApplyThemeOnly={(newTheme) => void handleApplyThemeOnly(newTheme)}
            onReplaceSections={onReplaceSections}
            onErrorChange={setError}
          />
        )}
        {activeTab !== "style" && (
          <Suspense fallback={<div className="p-4 text-center text-xs text-[var(--studio-muted)]">Chargement…</div>}>
            {activeTab === "architectures" && (
              <ThemeArchetypesTab
                currentTheme={theme}
                sections={sections}
                mediaGallery={mediaGallery}
                onUploadMedia={onUploadMedia}
                onUpdateActiveHeroPhoto={handleUpdateActiveHeroPhoto}
                onApplyThemeOnly={(newTheme) => void handleApplyThemeOnly(newTheme)}
                onApplyFullArchetype={(newSecs, newTheme) => void handleApplyFullArchetype(newSecs, newTheme)}
              />
            )}
            {activeTab === "widgets" && (
              <ThemeEcommerceWidgetsTab
                sections={sections}
                onUpdateSection={onUpdateSection || (() => undefined)}
                onReplaceSections={onReplaceSections}
              />
            )}
          </Suspense>
        )}
        {error && (
          <p role="alert" className="rounded-lg bg-[var(--studio-surface-subtle)] border border-[var(--studio-red-ink)]/40 p-3 text-[11px] font-medium text-[var(--studio-red-ink)]">
            {error}
          </p>
        )}
      </div>

      <div className="shrink-0 border-t border-[var(--studio-border)] bg-[var(--studio-white)] p-3">
        <button
          type="button"
          data-testid="theme-save-btn"
          onClick={() => void handleSave()}
          disabled={saving}
          className="flex h-9 w-full items-center justify-center gap-2 rounded-lg bg-[var(--studio-primary)] hover:bg-[var(--studio-primary-hover)] text-xs font-medium text-[var(--studio-white)] transition-colors disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
        >
          {saving ? (<><RefreshCw className="h-3.5 w-3.5 animate-spin" /> Enregistrement…</>) : "Enregistrer le thème global"}
        </button>
      </div>
    </div>
  );
};
