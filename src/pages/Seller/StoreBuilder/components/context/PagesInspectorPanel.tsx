import React, { useEffect, useState } from "react";
import {
  CollectionPageDesignConfig, CustomPageSection, SellerStoreConfig, StoreCustomPageItem,
} from "../../../../../domains/seller/customPage.types";
import { PageEditorDrawer, slugifyPagePath } from "./PageEditorDrawer";
import { extractSaveErrorMessage } from "../../utils/studioConfigSanitizers";
import { useStudioStore } from "../../store/useStudioStore";
import {
  AlertCircle, AlertTriangle, Copy, Edit3, Eye, EyeOff, FileText, FolderKanban, HelpCircle,
  Home, Info, Layers, PhoneCall, Plus, RotateCcw, SlidersHorizontal, Trash2, Truck,
} from "lucide-react";

interface PagesInspectorPanelProps {
  storeConfig?: SellerStoreConfig | null;
  sections?: CustomPageSection[];
  onSaveConfig?: (updatedConfig: Partial<SellerStoreConfig>) => Promise<void>;
}

const DEFAULT_COLLECTION_CONFIG: CollectionPageDesignConfig = {
  headerStyle: "hero-image", headerHeight: "md", headerOverlayOpacity: 40,
  showSearch: true, showSortDropdown: true, showCategoryPills: true,
  columnsDesktop: 4, cardStyle: "modern", cardAspectRatio: "4/5",
  showStockBadge: true, showCtaButton: false, ctaLabel: "Voir le produit",
};

const COLLECTION_HEADER_STYLES: Array<{ id: CollectionPageDesignConfig["headerStyle"]; label: string }> = [
  { id: "hero-image", label: "Image bannière" },
  { id: "split-banner", label: "Bannière scindée" },
  { id: "minimal", label: "Minimal" },
];

function navigateCanvasTo(detail: { viewMode: "home" | "category" | "collection" | "custom-page"; customPage?: StoreCustomPageItem }) {
  if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent("studio:navigate-page", { detail }));
}

export const PagesInspectorPanel: React.FC<PagesInspectorPanelProps> = ({
  storeConfig, sections = [], onSaveConfig,
}) => {
  const shopSlug = storeConfig?.shopSlug || "ma-boutique";
  const customPages = storeConfig?.customPages || [];
  const activeCustomPageId = useStudioStore((s) => s.activeCustomPageId);
  const [collectionConfig, setCollectionConfig] = useState<CollectionPageDesignConfig>(
    storeConfig?.collectionPageConfig || DEFAULT_COLLECTION_CONFIG
  );
  const [showEditor, setShowEditor] = useState(false);
  const [editingPage, setEditingPage] = useState<StoreCustomPageItem | null>(null);
  const [pendingDeletePageId, setPendingDeletePageId] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => {
    if (storeConfig?.collectionPageConfig) setCollectionConfig(storeConfig.collectionPageConfig);
  }, [storeConfig?.collectionPageConfig]);

  const visibleCount = sections.filter((s) => s.isVisible).length;
  const systemPages = [
    { id: "home", title: "Accueil", path: `/store/${shopSlug}`, status: `${visibleCount} sections`, icon: Home, view: "home" as const },
    { id: "catalogue", title: "Catalogue", path: `/store/${shopSlug}#catalog`, status: "Actif", icon: FolderKanban, view: "collection" as const },
    { id: "collections", title: "Collections", path: `/store/${shopSlug}/collections`, status: "Rayons", icon: Layers, view: "collection" as const },
    { id: "about", title: "À propos", path: `/store/${shopSlug}#story`, status: "Actif", icon: Info, view: "home" as const },
    { id: "contact", title: "Contact", path: `/store/${shopSlug}#contact`, status: storeConfig?.wilaya || "Actif", icon: PhoneCall, view: "home" as const },
    { id: "faq", title: "FAQ", path: `/store/${shopSlug}#faq`, status: "Actif", icon: HelpCircle, view: "home" as const },
    { id: "delivery", title: "Livraison", path: `/store/${shopSlug}#delivery`, status: "69 Wilayas", icon: Truck, view: "home" as const },
    { id: "returns", title: "Retours", path: `/store/${shopSlug}#returns`, status: "Actif", icon: RotateCcw, view: "home" as const },
  ];

  const persistPages = async (nextPages: StoreCustomPageItem[]): Promise<boolean> => {
    if (!onSaveConfig) return true;
    setIsSaving(true);
    setSaveError(null);
    try {
      await onSaveConfig({ customPages: nextPages });
      return true;
    } catch (err: unknown) {
      setSaveError(extractSaveErrorMessage(err, "Impossible d'enregistrer les pages."));
      return false;
    } finally {
      setIsSaving(false);
    }
  };

  const makeUniqueSlug = (raw: string, excludeId?: string): string => {
    const base = slugifyPagePath(raw) || "page";
    const used = new Set(customPages.filter((p) => p.id !== excludeId).map((p) => p.slug));
    if (!used.has(base)) return base;
    let i = 2;
    while (used.has(`${base}-${i}`)) i += 1;
    return `${base}-${i}`;
  };

  const handleSavePage = async (page: StoreCustomPageItem) => {
    const uniquePage = { ...page, slug: makeUniqueSlug(page.slug || page.title, page.id) };
    const exists = customPages.some((p) => p.id === uniquePage.id);
    const ok = await persistPages(exists ? customPages.map((p) => (p.id === uniquePage.id ? { ...p, ...uniquePage } : p)) : [...customPages, uniquePage]);
    if (!ok) return;
    setShowEditor(false); setEditingPage(null);
    navigateCanvasTo({ viewMode: "custom-page", customPage: uniquePage });
  };

  const handleDuplicatePage = async (page: StoreCustomPageItem) => {
    await persistPages([
      ...customPages,
      { ...page, id: `page_${Date.now()}`, title: `${page.title} (Copie)`, slug: makeUniqueSlug(`${page.slug}-copie`), updatedAt: new Date().toISOString() },
    ]);
  };

  const handleTogglePublish = async (pageId: string) => {
    await persistPages(customPages.map((p) => (p.id === pageId ? { ...p, isPublished: !(p.isPublished ?? true), updatedAt: new Date().toISOString() } : p)));
  };

  const handleConfirmDelete = async (pageId: string) => {
    const ok = await persistPages(customPages.filter((p) => p.id !== pageId));
    if (!ok) return;
    setPendingDeletePageId(null);
    navigateCanvasTo({ viewMode: "home" });
  };

  const updateCollectionField = async <K extends keyof CollectionPageDesignConfig>(key: K, val: CollectionPageDesignConfig[K]) => {
    const prev = collectionConfig;
    const next = { ...collectionConfig, [key]: val };
    setCollectionConfig(next);
    setSaveError(null);
    if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent("studio:collection-config-updated", { detail: { collectionPageConfig: next } }));
    if (onSaveConfig) {
      try {
        await onSaveConfig({ collectionPageConfig: next });
      } catch (err: unknown) {
        setCollectionConfig(prev);
        if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent("studio:collection-config-updated", { detail: { collectionPageConfig: prev } }));
        setSaveError(extractSaveErrorMessage(err, "Impossible d'enregistrer le style d'en-tête."));
      }
    }
  };

  return (
    <div className="p-4 space-y-4 select-none" data-testid="pages-inspector-panel">
      <div className="pb-3 border-b border-[var(--studio-border)]">
        <h3 className="text-[13px] font-semibold text-[var(--studio-black)]">Pages &amp; Architecture</h3>
        <p className="text-[11px] text-[var(--studio-muted)] mt-0.5">8 pages système, pages personnalisées et SEO</p>
      </div>

      {saveError && (
        <div role="alert" data-testid="pages-save-error" className="p-2.5 rounded-lg bg-[var(--studio-surface-subtle)] border border-[var(--studio-red-ink)]/40 text-[var(--studio-red-ink)] text-[11px] font-medium flex items-start gap-1.5">
          <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" /><span>{saveError}</span>
        </div>
      )}

      <div className="space-y-1.5">
        <span className="text-[10.5px] font-semibold uppercase tracking-wider text-[var(--studio-muted)]">
          Pages système ({systemPages.length})
        </span>
        <div className="grid grid-cols-2 gap-1.5" data-testid="system-pages-grid">
          {systemPages.map((page) => {
            const Icon = page.icon;
            return (
              <button key={page.id} type="button" onClick={() => navigateCanvasTo({ viewMode: page.view })} className="p-2 rounded-lg border border-[var(--studio-border)] hover:border-[var(--studio-border-strong)] bg-[var(--studio-white)] flex items-center gap-2 text-start transition-colors cursor-pointer">
                <Icon className="w-3.5 h-3.5 text-[var(--studio-muted)] shrink-0" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[11.5px] font-semibold text-[var(--studio-black)] truncate">{page.title}</span>
                    <span className="text-[10px] font-medium text-[var(--studio-green-ink)] shrink-0 tabular-nums">{page.status}</span>
                  </div>
                  <p className="text-[9.5px] font-mono text-[var(--studio-muted)] truncate">{page.path}</p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <div className="pt-3 border-t border-[var(--studio-border)] space-y-2.5">
        <div className="flex items-center justify-between">
          <h4 className="text-[12px] font-semibold text-[var(--studio-black)]">Pages personnalisées ({customPages.length})</h4>
          <button type="button" data-testid="open-create-page-btn" onClick={() => { setEditingPage(null); setShowEditor(true); }} className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[var(--studio-primary)] hover:bg-[var(--studio-primary-hover)] text-[var(--studio-on-primary)] text-[11px] font-medium cursor-pointer">
            <Plus className="w-3.5 h-3.5" /><span>Nouvelle page</span>
          </button>
        </div>

        {showEditor && (
          <PageEditorDrawer initialPage={editingPage} shopSlug={shopSlug} sections={sections} isSaving={isSaving} onSave={handleSavePage} onCancel={() => { setShowEditor(false); setEditingPage(null); }} />
        )}

        <div className="divide-y divide-[var(--studio-border)] border border-[var(--studio-border)] rounded-xl overflow-hidden bg-[var(--studio-white)]" data-testid="custom-pages-list">
          {customPages.length === 0 ? (
            <p className="p-4 text-center text-[11.5px] text-[var(--studio-muted)]">Aucune page personnalisée</p>
          ) : (
            customPages.map((cp) => {
              const isPublished = cp.isPublished ?? true;
              const isPendingDelete = pendingDeletePageId === cp.id;
              const isActiveOnCanvas = activeCustomPageId === cp.id;
              return (
                <div key={cp.id} className={`p-2.5 space-y-2 ${isActiveOnCanvas ? "bg-[var(--studio-highlight-soft)]" : "bg-[var(--studio-white)]"}`}>
                  <div className="flex items-center justify-between gap-2">
                    <button type="button" onClick={() => navigateCanvasTo({ viewMode: "custom-page", customPage: cp })} className="flex items-center gap-2 min-w-0 flex-1 text-start cursor-pointer">
                      <FileText className={`w-3.5 h-3.5 shrink-0 ${isActiveOnCanvas ? "text-[var(--studio-accent-ink)]" : "text-[var(--studio-muted)]"}`} />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-[12px] font-semibold text-[var(--studio-black)] truncate">{cp.title}</span>
                          <span className={`text-[10px] font-medium shrink-0 ${isActiveOnCanvas ? "text-[var(--studio-accent-ink)]" : isPublished ? "text-[var(--studio-green-ink)]" : "text-[var(--studio-muted)]"}`}>
                            · {isActiveOnCanvas ? "Ouverte" : isPublished ? "Publiée" : "Masquée"}
                          </span>
                        </div>
                        <p className="text-[10px] font-mono text-[var(--studio-muted)] truncate">/p/{cp.slug} · {cp.templateId || "default"}</p>
                      </div>
                    </button>
                    <div className="flex items-center gap-0.5 shrink-0">
                      <button type="button" disabled={isSaving} onClick={() => void handleTogglePublish(cp.id)} data-testid={`toggle-page-visibility-${cp.id}`} title={isPublished ? "Masquer la page" : "Publier la page"} aria-label={isPublished ? "Masquer la page" : "Publier la page"} className="p-1.5 rounded-md text-[var(--studio-muted)] hover:text-[var(--studio-black)] hover:bg-[var(--studio-surface-hover)] disabled:opacity-40 cursor-pointer">{isPublished ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}</button>
                      <button type="button" disabled={isSaving} onClick={() => { setEditingPage(cp); setShowEditor(true); }} data-testid={`edit-page-${cp.id}`} title="Modifier les paramètres de la page" aria-label="Modifier les paramètres de la page" className="p-1.5 rounded-md text-[var(--studio-muted)] hover:text-[var(--studio-black)] hover:bg-[var(--studio-surface-hover)] disabled:opacity-40 cursor-pointer"><Edit3 className="w-3.5 h-3.5" /></button>
                      <button type="button" disabled={isSaving} onClick={() => void handleDuplicatePage(cp)} data-testid={`duplicate-page-${cp.id}`} title="Dupliquer la page" aria-label="Dupliquer la page" className="p-1.5 rounded-md text-[var(--studio-muted)] hover:text-[var(--studio-black)] hover:bg-[var(--studio-surface-hover)] disabled:opacity-40 cursor-pointer"><Copy className="w-3.5 h-3.5" /></button>
                      <button type="button" disabled={isSaving} onClick={() => setPendingDeletePageId(cp.id)} data-testid={`request-delete-page-${cp.id}`} title="Supprimer la page" aria-label="Supprimer la page" className="p-1.5 rounded-md text-[var(--studio-muted)] hover:text-[var(--studio-red-ink)] hover:bg-[var(--studio-surface-hover)] disabled:opacity-40 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                    </div>
                  </div>

                  {isPendingDelete && (
                    <div role="alertdialog" aria-label="Confirmer la suppression de la page" className="p-2.5 rounded-lg bg-[var(--studio-surface-subtle)] border border-[var(--studio-red-ink)]/40 space-y-2" data-testid={`confirm-delete-page-banner-${cp.id}`}>
                      <div className="flex items-start gap-2 text-[var(--studio-black)]">
                        <AlertTriangle className="w-4 h-4 shrink-0 text-[var(--studio-red-ink)] mt-0.5" />
                        <p className="text-[11px] font-medium">
                          {isPublished ? `La page « ${cp.title} » est actuellement publiée. Sa suppression désactivera son URL publique.` : `Confirmer la suppression de « ${cp.title} » ?`}
                        </p>
                      </div>
                      <div className="flex justify-end gap-2">
                        <button type="button" disabled={isSaving} onClick={() => setPendingDeletePageId(null)} className="px-2.5 py-1 rounded bg-[var(--studio-white)] border border-[var(--studio-border-strong)] text-[11px] font-medium text-[var(--studio-text)] cursor-pointer disabled:opacity-40">Annuler</button>
                        <button type="button" disabled={isSaving} data-testid={`confirm-delete-page-btn-${cp.id}`} onClick={() => void handleConfirmDelete(cp.id)} className="px-2.5 py-1 rounded bg-rose-600 text-white text-[11px] font-semibold cursor-pointer disabled:opacity-40">Supprimer</button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>

      <div className="pt-3 border-t border-slate-200 space-y-2">
        <div className="flex items-center gap-1.5">
          <SlidersHorizontal className="w-3.5 h-3.5 text-slate-500" />
          <h4 className="text-[12px] font-semibold text-slate-900">En-tête des pages collections</h4>
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          {COLLECTION_HEADER_STYLES.map((style) => (
            <button key={style.id} type="button" onClick={() => void updateCollectionField("headerStyle", style.id)} className={`py-1.5 px-2 rounded-lg text-[10.5px] font-medium border cursor-pointer ${collectionConfig.headerStyle === style.id ? "bg-slate-900 text-white border-slate-900" : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"}`}>{style.label}</button>
          ))}
        </div>
      </div>
    </div>
  );
};
