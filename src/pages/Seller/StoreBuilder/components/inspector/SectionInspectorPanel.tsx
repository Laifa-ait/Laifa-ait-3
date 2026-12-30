import React, { useEffect, useRef, useState } from "react";
import { Sliders, Type, Palette, ChevronRight, X, Layout, ChevronDown, Settings } from "lucide-react";
import { CustomPageSection, CustomPageSectionStyles, CustomPageTheme, SellerStoreConfig } from "../../../../../domains/seller/customPage.types";
import { Product } from "../../../../../domains/product/product.types";
import { SectionContentTab } from "./SectionContentTab";
import { SectionStyleTab } from "./SectionStyleTab";
import { SectionLayoutTab } from "./SectionLayoutTab";
import { SectionResponsiveTab } from "./SectionResponsiveTab";
import { SectionAdvancedTab } from "./SectionAdvancedTab";
import { useStudioStore, StudioInspectorTab } from "../../store/useStudioStore";
import {
  SECTION_TYPE_LABELS, formatSubElementLabel, mergeHeroSettingsPatch,
  syncHeroStylesFromSettingsPatch, syncHeroSettingsFromStylesPatch,
} from "./inspectorSectionLabels";

interface SectionInspectorPanelProps {
  section: CustomPageSection | null;
  sections?: CustomPageSection[];
  products: Product[];
  storeConfig?: SellerStoreConfig | null;
  currentTheme?: CustomPageTheme;
  onUpdateSection: (sectionId: string, updates: Partial<CustomPageSection>) => void;
  onSelectSection?: (sectionId: string) => void;
  onSaveStep?: () => unknown | Promise<unknown>;
}

type UnifiedTab = "content" | "style";

function resolveUnifiedTab(tab: StudioInspectorTab): UnifiedTab {
  return tab === "content" ? "content" : "style";
}

export const SectionInspectorPanel: React.FC<SectionInspectorPanelProps> = ({
  section, sections = [], products, storeConfig, currentTheme, onUpdateSection, onSelectSection, onSaveStep,
}) => {
  const activeTab = useStudioStore((s) => s.activeInspectorTab);
  const setActiveTab = useStudioStore((s) => s.setActiveInspectorTab);
  const selectedSubElement = useStudioStore((s) => s.selectedSubElement);
  const selectSection = useStudioStore((s) => s.selectSection);
  const latestSectionRef = useRef<CustomPageSection | null>(section);
  latestSectionRef.current = section;
  const prevSubElementRef = useRef<string | null>(selectedSubElement);

  const unifiedTab = resolveUnifiedTab(activeTab);
  const [showResponsiveGroup, setShowResponsiveGroup] = useState(activeTab === "responsive");
  const [showAdvancedGroup, setShowAdvancedGroup] = useState(activeTab === "advanced");

  useEffect(() => {
    if (activeTab === "responsive") setShowResponsiveGroup(true);
    if (activeTab === "advanced") setShowAdvancedGroup(true);
  }, [activeTab]);

  useEffect(() => {
    const prev = prevSubElementRef.current;
    prevSubElementRef.current = selectedSubElement;
    if (selectedSubElement && selectedSubElement !== prev) setActiveTab("content");
  }, [selectedSubElement, setActiveTab]);

  const handleTabKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    const nextTab: UnifiedTab = unifiedTab === "content" ? "style" : "content";
    setActiveTab(nextTab);
    document.getElementById(`inspector-tab-btn-${nextTab}`)?.focus();
  };

  if (!section) {
    const firstSection = sections[0];
    return (
      <div className="w-full bg-[var(--studio-white)] p-6 text-center text-[13px] flex flex-col items-center justify-center h-full space-y-3 min-w-0 min-h-0" data-testid="inspector-empty-state">
        <div className="w-10 h-10 rounded-lg bg-[var(--studio-surface-subtle)] text-[var(--studio-muted)] border border-[var(--studio-border)] flex items-center justify-center">
          <Sliders className="w-4 h-4" />
        </div>
        <p className="font-semibold text-[13.5px] text-[var(--studio-black)]">Aucune section sélectionnée</p>
        <p className="text-[12px] text-[var(--studio-muted)] leading-relaxed max-w-xs">
          Cliquez directement sur une section dans l&apos;aperçu pour modifier son contenu ou son style.
        </p>
        <div className="flex flex-col gap-2 w-full max-w-[230px] pt-1">
          {firstSection && (
            <button
              type="button" data-testid="inspector-select-first-section-btn"
              onClick={() => { selectSection(firstSection.id, null); onSelectSection?.(firstSection.id); }}
              className="w-full py-2 px-3 rounded-lg bg-[var(--studio-primary)] hover:opacity-90 text-[var(--studio-white)] text-[12px] font-medium transition-opacity cursor-pointer"
            >
              Modifier la 1re section
            </button>
          )}
          <button
            type="button" data-testid="inspector-empty-add-section-btn"
            onClick={() => window.dispatchEvent(new CustomEvent("studio:open-add-section-modal"))}
            className="w-full py-2 px-3 rounded-lg border border-[var(--studio-border)] bg-[var(--studio-surface-elevated)] hover:bg-[var(--studio-surface-hover)] text-[var(--studio-text)] text-[12px] font-medium transition-colors cursor-pointer"
          >
            + Ajouter une section
          </button>
        </div>
      </div>
    );
  }

  const handleSettingsChange = (fieldOrPatch: string | Record<string, unknown>, value?: unknown) => {
    const cur = latestSectionRef.current || section;
    const patch = typeof fieldOrPatch === "string" ? { [fieldOrPatch]: value } : fieldOrPatch;
    const nextSettings = { ...(cur.settings || {}), ...patch };
    if (cur.type === "hero_banner") {
      const mergedSettings = mergeHeroSettingsPatch((cur.settings || {}) as Record<string, unknown>, patch);
      const nextStyles = syncHeroStylesFromSettingsPatch(cur.styles, patch);
      latestSectionRef.current = { ...cur, settings: mergedSettings, styles: nextStyles };
      onUpdateSection(cur.id, { settings: mergedSettings, styles: nextStyles });
      return;
    }
    latestSectionRef.current = { ...cur, settings: nextSettings };
    onUpdateSection(cur.id, { settings: nextSettings });
  };

  const handleStylesChange = (
    fieldOrPatch: keyof CustomPageSectionStyles | Partial<CustomPageSectionStyles>,
    value?: unknown
  ) => {
    const cur = latestSectionRef.current || section;
    const patch: Partial<CustomPageSectionStyles> =
      typeof fieldOrPatch === "string" ? { [fieldOrPatch]: value } : fieldOrPatch;
    const nextStyles: CustomPageSectionStyles = { ...(cur.styles || {}), ...patch };
    if (cur.type === "hero_banner") {
      const nextSettings = syncHeroSettingsFromStylesPatch((cur.settings || {}) as Record<string, unknown>, patch);
      latestSectionRef.current = { ...cur, styles: nextStyles, settings: nextSettings };
      onUpdateSection(cur.id, { styles: nextStyles, settings: nextSettings });
      return;
    }
    latestSectionRef.current = { ...cur, styles: nextStyles };
    onUpdateSection(cur.id, { styles: nextStyles });
  };

  const settings = (section.settings || {}) as Record<string, unknown>;
  const styles = section.styles || {};
  const sectionTypeLabel = SECTION_TYPE_LABELS[section.type] || section.type.replace(/_/g, " ");
  const sectionDisplayName = section.title || sectionTypeLabel;

  return (
    <div className="w-full bg-[var(--studio-white)] flex flex-col h-full shrink-0 min-w-0 min-h-0" data-testid="section-inspector-panel">
      <div className="px-3.5 pt-3 pb-2.5 border-b border-[var(--studio-border)] bg-[var(--studio-white)] space-y-1.5">
        <div className="min-w-0">
          <input
            type="text" value={section.title || ""}
            aria-label="Nom de la section"
            onChange={(e) => onUpdateSection(section.id, { title: e.target.value })}
            placeholder={sectionTypeLabel}
            className="font-semibold text-[13.5px] text-[var(--studio-black)] w-full bg-transparent hover:bg-[var(--studio-surface-hover)] focus:bg-[var(--studio-surface-elevated)] focus:border-[var(--studio-border-strong)] border border-transparent rounded px-1.5 py-0.5 focus:outline-none truncate"
          />
          <span className="text-[11px] text-[var(--studio-muted)] px-1.5 block">{sectionTypeLabel}</span>
        </div>

        {selectedSubElement && (
          <div className="flex items-center justify-between gap-1.5 px-2 py-1 rounded-md bg-[var(--studio-surface-subtle)] border border-[var(--studio-border)] text-[11px]">
            <div className="flex items-center gap-1 min-w-0">
              <button type="button" onClick={() => selectSection(section.id, null)} className="font-medium text-[var(--studio-muted)] hover:text-[var(--studio-black)] truncate max-w-[115px] cursor-pointer">
                {sectionDisplayName}
              </button>
              <ChevronRight className="w-3 h-3 text-[var(--studio-muted)] shrink-0 rtl:rotate-180" />
              <span className="font-semibold text-[var(--studio-black)] truncate">{formatSubElementLabel(selectedSubElement)}</span>
            </div>
            <button type="button" aria-label="Revenir à la section" onClick={() => selectSection(section.id, null)} className="p-0.5 rounded hover:bg-[var(--studio-surface-hover)] text-[var(--studio-muted)] cursor-pointer shrink-0">
              <X className="w-3 h-3" />
            </button>
          </div>
        )}
      </div>

      {/* 2 onglets unifiés : Contenu | Style */}
      <div className="px-3 py-2 border-b border-[var(--studio-border)] bg-[var(--studio-white)] shrink-0">
        <div role="tablist" aria-label="Onglets de la section" className="grid grid-cols-2 gap-1 p-0.5 rounded-lg bg-[var(--studio-surface-subtle)] border border-[var(--studio-border)]" data-testid="inspector-unified-2-tabs">
          {[
            { id: "content" as const, testId: "inspector-tab-content", label: "Contenu", icon: Type },
            { id: "style" as const, testId: "inspector-tab-style", label: "Style", icon: Palette },
          ].map((tab) => {
            const Icon = tab.icon;
            const isAct = unifiedTab === tab.id;
            return (
              <button
                key={tab.id} id={`inspector-tab-btn-${tab.id}`} type="button" role="tab"
                aria-selected={isAct} aria-controls={`inspector-tabpanel-${tab.id}`}
                data-testid={tab.testId} onClick={() => setActiveTab(tab.id)} onKeyDown={handleTabKeyDown}
                className={`h-8 px-2 rounded-md text-[12px] transition-colors cursor-pointer flex items-center justify-center gap-1.5 whitespace-nowrap ${
                  isAct
                    ? "bg-[var(--studio-surface-elevated)] text-[var(--studio-black)] font-semibold shadow-2xs border border-[var(--studio-border)]"
                    : "text-[var(--studio-muted)] hover:text-[var(--studio-black)] font-medium border border-transparent"
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div id={`inspector-tabpanel-${unifiedTab}`} role="tabpanel" aria-labelledby={`inspector-tab-btn-${unifiedTab}`} className="flex-1 overflow-y-auto p-3.5 space-y-4 text-[13px]">
        {unifiedTab === "content" ? (
          <SectionContentTab
            sectionId={section.id} sectionType={section.type} settings={settings} sections={sections}
            products={products} storeConfig={storeConfig} theme={currentTheme}
            onSettingsChange={handleSettingsChange} onSaveStep={onSaveStep}
          />
        ) : (
          <div className="space-y-4" data-testid="unified-style-tab-panel">
            <SectionStyleTab
              sectionId={section.id} sectionType={section.type} styles={styles} settings={settings}
              theme={currentTheme} onStylesChange={handleStylesChange}
              onSettingsChange={handleSettingsChange} onSaveStep={onSaveStep}
            />

            <div className="pt-3 border-t border-[var(--studio-border)] space-y-3">
              <span className="text-[12px] font-semibold text-[var(--studio-black)] flex items-center gap-1.5">
                <Layout className="w-3.5 h-3.5 text-[var(--studio-muted)]" />
                <span>Mise en page &amp; espacements</span>
              </span>
              <SectionLayoutTab sectionType={section.type} styles={styles} settings={settings} onStylesChange={handleStylesChange} onSettingsChange={handleSettingsChange} />
            </div>

            <div className="pt-3 border-t border-[var(--studio-border)] space-y-2">
              <button
                type="button" data-testid="inspector-group-responsive" aria-expanded={showResponsiveGroup}
                onClick={() => setShowResponsiveGroup((prev) => !prev)}
                className="w-full flex items-center justify-between py-2 px-2.5 rounded-lg bg-[var(--studio-surface-subtle)] hover:bg-[var(--studio-surface-hover)] border border-[var(--studio-border)] text-[11.5px] font-semibold text-[var(--studio-black)] cursor-pointer"
              >
                <span>Adaptation mobile &amp; tablette</span>
                <ChevronDown className={`w-3.5 h-3.5 text-[var(--studio-muted)] transition-transform ${showResponsiveGroup ? "rotate-180" : ""}`} />
              </button>
              {showResponsiveGroup && (
                <SectionResponsiveTab section={section} settings={settings} styles={styles} theme={currentTheme} onSettingsChange={handleSettingsChange} onStylesChange={handleStylesChange} />
              )}
            </div>

            <div className="space-y-2">
              <button
                type="button" data-testid="inspector-group-advanced" aria-expanded={showAdvancedGroup}
                onClick={() => setShowAdvancedGroup((prev) => !prev)}
                className="w-full flex items-center justify-between py-2 px-2.5 rounded-lg bg-[var(--studio-surface-subtle)] hover:bg-[var(--studio-surface-hover)] border border-[var(--studio-border)] text-[11.5px] font-semibold text-[var(--studio-black)] cursor-pointer"
              >
                <span className="flex items-center gap-1.5"><Settings className="w-3.5 h-3.5 text-[var(--studio-muted)]" /><span>Options avancées</span></span>
                <ChevronDown className={`w-3.5 h-3.5 text-[var(--studio-muted)] transition-transform ${showAdvancedGroup ? "rotate-180" : ""}`} />
              </button>
              {showAdvancedGroup && (
                <SectionAdvancedTab sectionId={section.id} settings={settings} styles={styles} onSettingsChange={handleSettingsChange} onStylesChange={handleStylesChange} />
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
