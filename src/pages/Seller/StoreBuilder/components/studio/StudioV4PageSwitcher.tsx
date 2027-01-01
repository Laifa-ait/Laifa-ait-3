import React, { useEffect, useRef, useState } from "react";
import { ChevronDown, FileText, Home, Plus } from "lucide-react";
import type { OlmartPageMeta } from "../../../../../domains/seller/studioPageV4.types";
import type { StoreCustomPageItem } from "../../../../../domains/seller/customPage.types";

export interface StudioV4PageSwitcherProps {
  canonicalEnabled?: boolean;
  pages?: OlmartPageMeta[];
  legacyCustomPages?: StoreCustomPageItem[];
  activePageId?: string;
  onSelectPage?: (pageId: string) => void | Promise<void>;
  onCreatePage?: (title: string, slug: string) => Promise<OlmartPageMeta | null>;
  onOpenLegacyPages?: () => void;
}

function slugifyTitle(raw: string): string {
  return raw
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64);
}

export const StudioV4PageSwitcher: React.FC<StudioV4PageSwitcherProps> = ({
  canonicalEnabled = false,
  pages = [],
  legacyCustomPages = [],
  activePageId = "home",
  onSelectPage,
  onCreatePage,
  onOpenLegacyPages,
}) => {
  const [open, setOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    const onClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClickOutside);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClickOutside);
    };
  }, [open]);

  const activeLabel = canonicalEnabled
    ? pages.find((p) => p.id === activePageId)?.title || (activePageId === "home" ? "Accueil" : "Page")
    : legacyCustomPages.find((p) => p.id === activePageId)?.title || "Accueil";

  const handleSubmitCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    const cleanSlug = slugifyTitle(slug || cleanTitle);
    if (!cleanTitle || !cleanSlug || !onCreatePage) return;
    setSubmitting(true);
    try {
      const created = await onCreatePage(cleanTitle, cleanSlug);
      if (created) {
        setTitle("");
        setSlug("");
        setCreating(false);
        setOpen(false);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div ref={containerRef} className="relative shrink-0">
      <button
        type="button"
        data-testid="studio-v4-page-switcher"
        aria-expanded={open}
        aria-haspopup="dialog"
        onClick={() => setOpen((prev) => !prev)}
        className="h-7 px-2 rounded-md border border-[var(--studio-border)] bg-[var(--studio-surface-subtle)] hover:bg-[var(--studio-surface-hover)] text-[var(--studio-black)] flex items-center gap-1.5 text-[11.5px] font-medium transition-colors duration-150 cursor-pointer whitespace-nowrap"
      >
        {activePageId === "home" ? (
          <Home className="w-3.5 h-3.5 text-[var(--studio-muted)] shrink-0" />
        ) : (
          <FileText className="w-3.5 h-3.5 text-[var(--studio-muted)] shrink-0" />
        )}
        <span className="max-w-[96px] truncate">{activeLabel}</span>
        <ChevronDown className="w-3 h-3 text-[var(--studio-muted)] shrink-0" />
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Sélecteur de pages de la boutique"
          data-testid="studio-v4-page-menu"
          className="absolute start-0 top-9 w-72 rounded-xl border border-[var(--studio-border)] bg-[var(--studio-surface-elevated)] text-[var(--studio-black)] shadow-xl z-50 overflow-hidden"
        >
          <div className="px-3 py-2 border-b border-[var(--studio-border)] flex items-center justify-between">
            <span className="text-[12px] font-semibold">Pages de la boutique</span>
            <span className="text-[11px] text-[var(--studio-muted)] tabular-nums">
              {canonicalEnabled ? `${pages.length} V4` : `${legacyCustomPages.length + 1}`}
            </span>
          </div>

          <div className="max-h-60 overflow-y-auto divide-y divide-[var(--studio-border)]">
            {canonicalEnabled ? (
              pages.map((p) => {
                const isActive = p.id === activePageId;
                return (
                  <button
                    key={p.id}
                    type="button"
                    data-testid={`studio-v4-page-item-${p.slug}`}
                    onClick={() => {
                      void onSelectPage?.(p.id);
                      setOpen(false);
                    }}
                    className={`w-full px-3 py-2 text-start flex items-center justify-between gap-2 text-[12px] transition-colors duration-150 cursor-pointer ${
                      isActive
                        ? "bg-[var(--studio-surface-subtle)] font-semibold"
                        : "hover:bg-[var(--studio-surface-hover)]"
                    }`}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      {p.kind === "home" ? <Home className="w-3.5 h-3.5 shrink-0" /> : <FileText className="w-3.5 h-3.5 shrink-0" />}
                      <span className="truncate">{p.title}</span>
                    </span>
                    <span className={`text-[11px] shrink-0 tabular-nums ${p.status === "published" ? "text-[var(--studio-green)]" : "text-[var(--studio-muted)]"}`}>
                      {p.status === "published" ? `v${p.publishedVersion}` : "Brouillon"}
                    </span>
                  </button>
                );
              })
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => {
                    void onSelectPage?.("home");
                    setOpen(false);
                  }}
                  className="w-full px-3 py-2 text-start flex items-center justify-between gap-2 text-[12px] hover:bg-[var(--studio-surface-hover)] cursor-pointer"
                >
                  <span className="flex items-center gap-2">
                    <Home className="w-3.5 h-3.5" />
                    <span>Accueil</span>
                  </span>
                </button>
                {legacyCustomPages.map((cp) => (
                  <button
                    key={cp.id}
                    type="button"
                    onClick={() => {
                      void onSelectPage?.(cp.id);
                      setOpen(false);
                    }}
                    className="w-full px-3 py-2 text-start flex items-center justify-between gap-2 text-[12px] hover:bg-[var(--studio-surface-hover)] cursor-pointer"
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <FileText className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{cp.title}</span>
                    </span>
                    <span className="text-[11px] text-[var(--studio-muted)]">
                      {cp.isPublished ? "Publié" : "Brouillon"}
                    </span>
                  </button>
                ))}
              </>
            )}
          </div>

          <div className="p-2 border-t border-[var(--studio-border)]">
            {canonicalEnabled && creating ? (
              <form onSubmit={handleSubmitCreate} className="space-y-2">
                <input
                  type="text"
                  value={title}
                  onChange={(e) => {
                    setTitle(e.target.value);
                    if (!slug) setSlug(slugifyTitle(e.target.value));
                  }}
                  placeholder="Titre de la page"
                  className="w-full h-8 px-2.5 rounded-md border border-[var(--studio-border)] bg-[var(--studio-white)] text-[12px] text-[var(--studio-black)]"
                  autoFocus
                />
                <input
                  type="text"
                  value={slug}
                  onChange={(e) => setSlug(slugifyTitle(e.target.value))}
                  placeholder="lien-page"
                  className="w-full h-8 px-2.5 rounded-md border border-[var(--studio-border)] bg-[var(--studio-white)] text-[12px] text-[var(--studio-muted)]"
                />
                <div className="flex items-center justify-end gap-1.5">
                  <button
                    type="button"
                    onClick={() => setCreating(false)}
                    className="h-7 px-2.5 rounded-md text-[11.5px] text-[var(--studio-muted)] hover:bg-[var(--studio-surface-hover)] cursor-pointer"
                  >
                    Annuler
                  </button>
                  <button
                    type="submit"
                    disabled={submitting || !title.trim()}
                    className="h-7 px-3 rounded-md bg-[var(--studio-primary)] text-[var(--studio-white)] text-[11.5px] font-medium disabled:opacity-50 cursor-pointer"
                  >
                    {submitting ? "Création..." : "Créer"}
                  </button>
                </div>
              </form>
            ) : (
              <button
                type="button"
                data-testid="studio-v4-create-page-btn"
                onClick={() => {
                  if (canonicalEnabled) setCreating(true);
                  else {
                    onOpenLegacyPages?.();
                    setOpen(false);
                  }
                }}
                className="w-full h-8 px-2.5 rounded-md bg-[var(--studio-surface-subtle)] hover:bg-[var(--studio-surface-hover)] text-[12px] font-medium flex items-center justify-center gap-1.5 transition-colors duration-150 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Nouvelle page</span>
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
