import React, { useState, useMemo } from "react";
import {
  Link2,
  FolderOpen,
  ShoppingBag,
  Layers,
  Globe,
  CheckCircle2,
  AlertTriangle,
  ChevronDown,
} from "lucide-react";
import { CategoryItem, CustomPageSection } from "../../../../../../domains/seller/customPage.types";
import { Product } from "../../../../../../domains/product/product.types";
import {
  parseSmartLinkProductIds,
  safeNavigationHref,
} from "../../../../../../components/Store/sections/safeNavigationHref";
import { useStudioStore } from "../../../store/useStudioStore";
import { SmartLinkProductMultiPicker } from "./SmartLinkProductMultiPicker";

interface SmartLinkPickerProps {
  label?: string;
  value: string;
  onChange: (newHref: string) => void;
  products?: Product[];
  categories?: CategoryItem[];
  sections?: CustomPageSection[];
  collapsible?: boolean;
  defaultExpanded?: boolean;
}

type LinkTabMode = "category" | "product" | "section" | "custom";

const DEFAULT_SECTION_ANCHORS = [
  { id: "#catalog", label: "Catalogue Complet (Tous les produits)" },
  { id: "#new-arrivals", label: "Section Nouveautés" },
  { id: "#livraison", label: "Tarifs de Livraison 69 Wilayas" },
  { id: "#faq", label: "Questions Fréquentes (FAQ)" },
  { id: "#contact", label: "Pied de Boutique & Contact" },
];

export const SmartLinkPicker: React.FC<SmartLinkPickerProps> = ({
  label = "Destination du bouton (Lien intelligent)",
  value,
  onChange,
  products = [],
  categories = [],
  sections = [],
  collapsible = false,
  defaultExpanded = false,
}) => {
  const selectedSectionId = useStudioStore((s) => s.selectedSectionId);
  const [isExpanded, setIsExpanded] = useState(!collapsible || defaultExpanded);

  const initialTab: LinkTabMode = useMemo(() => {
    if (value.startsWith("#rayon:")) return "category";
    if (value.startsWith("/product/") || value.startsWith("#product:") || value.startsWith("#products:")) {
      return "product";
    }
    if (value.startsWith("#")) return "section";
    return "custom";
  }, [value]);

  const [activeTab, setActiveTab] = useState<LinkTabMode>(initialTab);
  const [customDraft, setCustomDraft] = useState<string>(value);
  React.useEffect(() => {
    setActiveTab(initialTab);
    setCustomDraft(value);
  }, [initialTab, value]);

  const resolvedCategories = useMemo(() => {
    const map = new Map<string, { slug: string; name: string }>();
    for (const c of categories) {
      if (c.slug && c.name) map.set(c.slug, { slug: c.slug, name: c.name });
    }
    for (const sec of sections) {
      if (sec.type === "featured_categories") {
        const cats = (sec.settings as { categories?: CategoryItem[] })?.categories;
        if (Array.isArray(cats)) {
          for (const c of cats) {
            if (c.slug && c.name) map.set(c.slug, { slug: c.slug, name: c.name });
          }
        }
      }
    }
    for (const p of products) {
      if (p.category) {
        const slug = p.category.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-");
        if (!map.has(slug)) map.set(slug, { slug, name: p.category });
      }
    }
    return Array.from(map.values());
  }, [categories, sections, products]);

  const resolvedSections = useMemo(() => {
    const filtered = sections.filter((s) => s.id !== selectedSectionId);
    if (filtered.length === 0) return DEFAULT_SECTION_ANCHORS;
    return [
      { id: "#catalog", label: "Catalogue Complet de la boutique" },
      ...filtered.map((s, idx) => ({
        id: `#studio-section-${s.id}`,
        label: `${idx + 1}. ${s.title || s.type.replace(/_/g, " ")}`,
      })),
    ];
  }, [sections, selectedSectionId]);

  const humanReadableTarget = useMemo(() => {
    if (!value || value === "#catalog") return "Catalogue Complet";
    if (value.startsWith("#rayon:")) {
      const slug = value.replace("#rayon:", "");
      const found = resolvedCategories.find((c) => c.slug === slug);
      return found ? `Rayon : ${found.name}` : `Rayon : ${slug}`;
    }
    const prodIds = parseSmartLinkProductIds(value);
    if (prodIds.length === 1) {
      const found = products.find((p) => p.id === prodIds[0]);
      return found ? `Produit : ${found.name}` : "1 produit choisi";
    }
    if (prodIds.length > 1) {
      return products.length > 0 && prodIds.length === products.length
        ? `Tous les produits (${prodIds.length})`
        : `${prodIds.length} produits choisis`;
    }
    return resolvedSections.find((s) => s.id === value)?.label || value;
  }, [value, resolvedCategories, products, resolvedSections]);

  const isCustomValid = !customDraft.trim() || Boolean(safeNavigationHref(customDraft));

  return (
    <div className="p-2.5 rounded-xl bg-[var(--studio-surface-muted)] border border-[var(--studio-border)] space-y-2 select-none">
      <button
        type="button"
        aria-expanded={collapsible ? isExpanded : undefined}
        onClick={() => collapsible && setIsExpanded((prev) => !prev)}
        className={`w-full flex items-center justify-between gap-2 text-start ${collapsible ? "cursor-pointer" : "cursor-default"}`}
      >
        <span className="text-[11px] font-bold text-[var(--studio-text)] flex items-center gap-1.5 min-w-0">
          <Link2 className="w-3.5 h-3.5 text-[var(--studio-primary)] shrink-0" />
          <span className="truncate">{label}</span>
        </span>
        <span className="flex items-center gap-1 shrink-0">
          <span className="text-[10px] font-bold text-[var(--studio-primary)] bg-[var(--studio-highlight-soft)] px-2 py-0.5 rounded-md border border-[var(--studio-border-strong)] max-w-[140px] truncate">
            {humanReadableTarget}
          </span>
          {collapsible && <ChevronDown className={`w-3.5 h-3.5 text-[var(--studio-text-muted)] transition-transform ${isExpanded ? "rotate-180" : ""}`} />}
        </span>
      </button>

      {isExpanded && (
        <div className="space-y-2 pt-1">
          <div role="tablist" aria-label="Type de destination" className="grid grid-cols-2 sm:grid-cols-4 gap-1 p-1 bg-[var(--studio-surface)] rounded-lg border border-[var(--studio-border)] text-[10px] font-bold">
            {[
              { id: "category" as const, label: "Rayon", icon: FolderOpen },
              { id: "product" as const, label: "Produits", icon: ShoppingBag },
              { id: "section" as const, label: "Section", icon: Layers },
              { id: "custom" as const, label: "Lien libre", icon: Globe },
            ].map((tab) => {
              const Icon = tab.icon;
              const isAct = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isAct}
                  onClick={() => setActiveTab(tab.id)}
                  className={`min-h-[32px] py-1 px-1.5 rounded-md flex items-center justify-center gap-1 cursor-pointer transition-colors ${
                    isAct ? "bg-[var(--studio-primary)] text-[var(--studio-on-primary,#FFFFFF)] shadow-2xs" : "text-[var(--studio-text-secondary)] hover:bg-[var(--studio-hover)]"
                  }`}
                >
                  <Icon className="w-3 h-3 shrink-0" />
                  <span className="truncate">{tab.label}</span>
                </button>
              );
            })}
          </div>

          {activeTab === "category" && (
            <div className="max-h-32 overflow-y-auto space-y-1 pe-0.5">
              {resolvedCategories.length === 0 ? (
                <p className="text-[11px] text-[var(--studio-text-muted)] p-2 bg-[var(--studio-surface)] rounded-lg border border-[var(--studio-border)]">
                  Aucun rayon détecté. Créez des rayons ou choisissez l&apos;onglet Produits.
                </p>
              ) : (
                resolvedCategories.map((cat) => {
                  const targetHref = `#rayon:${cat.slug}`;
                  const isSel = value === targetHref;
                  return (
                    <button
                      key={cat.slug} type="button" onClick={() => onChange(targetHref)}
                      className={`w-full min-h-[34px] flex items-center justify-between px-2.5 py-1.5 rounded-lg border text-start text-[11px] font-semibold cursor-pointer ${
                        isSel ? "border-[var(--studio-primary)] bg-[var(--studio-highlight-soft)] text-[var(--studio-text)] font-bold" : "border-[var(--studio-border)] bg-[var(--studio-surface)] text-[var(--studio-text-secondary)]"
                      }`}
                    >
                      <span className="truncate">Rayon : {cat.name}</span>
                      {isSel && <CheckCircle2 className="w-3.5 h-3.5 text-[var(--studio-primary)] shrink-0" />}
                    </button>
                  );
                })
              )}
            </div>
          )}

          {activeTab === "product" && <SmartLinkProductMultiPicker products={products} value={value} onChange={onChange} />}

          {activeTab === "section" && (
            <div className="max-h-32 overflow-y-auto space-y-1 pe-0.5">
              {resolvedSections.map((sec) => {
                const isSel = value === sec.id;
                return (
                  <button
                    key={sec.id} type="button" onClick={() => onChange(sec.id)}
                    className={`w-full min-h-[34px] flex items-center justify-between px-2.5 py-1.5 rounded-lg border text-start text-[11px] font-semibold cursor-pointer ${
                      isSel ? "border-[var(--studio-primary)] bg-[var(--studio-highlight-soft)] text-[var(--studio-text)] font-bold" : "border-[var(--studio-border)] bg-[var(--studio-surface)] text-[var(--studio-text-secondary)]"
                    }`}
                  >
                    <span className="truncate">{sec.label}</span>
                    {isSel && <CheckCircle2 className="w-3.5 h-3.5 text-[var(--studio-primary)] shrink-0" />}
                  </button>
                );
              })}
            </div>
          )}

          {activeTab === "custom" && (
            <div className="space-y-1">
              <div className="relative">
                <input
                  type="text"
                  aria-label="URL ou ancre personnalisée"
                  aria-invalid={!isCustomValid}
                  value={customDraft}
                  onChange={(e) => {
                    const raw = e.target.value;
                    setCustomDraft(raw);
                    if (!raw.trim()) { onChange(""); return; }
                    const safe = safeNavigationHref(raw);
                    if (safe) onChange(safe);
                  }}
                  placeholder="Ex: #catalog, /shop/promo ou https://..."
                  className="h-9 w-full rounded-lg border border-[var(--studio-border)] bg-[var(--studio-surface)] ps-2.5 pe-7 text-[11px] font-mono text-[var(--studio-text)] focus:border-[var(--studio-primary)] focus:outline-none"
                />
                <span className="absolute end-2 top-1/2 -translate-y-1/2">
                  {isCustomValid ? <CheckCircle2 className="w-3.5 h-3.5 text-[var(--studio-green-ink,#047857)]" /> : <AlertTriangle className="w-3.5 h-3.5 text-[var(--studio-amber-ink,#b45309)]" />}
                </span>
              </div>
              {!isCustomValid && <p role="alert" className="text-[10px] text-[var(--studio-amber-ink,#b45309)]">URL ignorée : seuls les ancres (#), chemins relatifs (/...) ou liens HTTPS sont enregistrés.</p>}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
