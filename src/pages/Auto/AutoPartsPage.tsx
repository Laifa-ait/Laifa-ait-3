import React, { useState, useEffect, useCallback, useMemo } from "react";
import { Search, Wrench, MapPin, RotateCcw } from "lucide-react";
import { AutoPartCategory, AutoPartDto } from "../../domains/auto/autoParts.types";
import { WILAYAS_69 } from "../../domains/auto/auto.wilayas";
import { useEphemeralAutoStudio } from "../../hooks/useEphemeralAutoStudio";
import { OlmaAutoFooter } from "../../components/Auto/OlmaAutoFooter";
import { AutoPartCard } from "../../components/Auto/Parts/AutoPartCard";
import { AutoPartCategoriesBar } from "../../components/Auto/Parts/AutoPartCategoriesBar";

export const AutoPartsPage: React.FC = () => {
  const { ephemeralParts } = useEphemeralAutoStudio();
  const [apiParts, setApiParts] = useState<AutoPartDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<AutoPartCategory | undefined>(undefined);
  const [selectedWilayaId, setSelectedWilayaId] = useState<number | undefined>(undefined);
  const [isJunkYardOnly, setIsJunkYardOnly] = useState(false);

  const loadParts = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (selectedCategory) params.set("category", selectedCategory);
      if (selectedWilayaId) params.set("wilayaId", String(selectedWilayaId));
      if (isJunkYardOnly) params.set("isJunkYard", "true");
      if (searchQuery.trim()) params.set("search", searchQuery.trim());

      const res = await fetch(`/api/v1/auto/parts?${params.toString()}`);
      if (res.ok) {
        const json = (await res.json()) as { success?: boolean; data?: { items?: AutoPartDto[] } };
        setApiParts(json?.data?.items || []);
      } else {
        setApiParts([]);
      }
    } catch {
      setApiParts([]);
    } finally {
      setLoading(false);
    }
  }, [selectedCategory, selectedWilayaId, isJunkYardOnly, searchQuery]);

  useEffect(() => {
    void loadParts();
  }, [loadParts]);

  const displayedParts = useMemo(() => {
    const existingIds = new Set(apiParts.map((p) => p.id));
    const combined = [...apiParts, ...ephemeralParts.filter((p) => !existingIds.has(p.id))];

    return combined.filter((p) => {
      if (selectedCategory && p.category !== selectedCategory) return false;
      if (selectedWilayaId && p.wilayaId !== selectedWilayaId) return false;
      if (isJunkYardOnly && !p.isJunkYard) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        const hay = `${p.title} ${p.description} ${p.sellerName} ${p.compatibilities
          .map((c) => `${c.brand} ${c.model}`)
          .join(" ")}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [apiParts, ephemeralParts, selectedCategory, selectedWilayaId, isJunkYardOnly, searchQuery]);

  const handleReset = () => {
    setSearchQuery("");
    setSelectedCategory(undefined);
    setSelectedWilayaId(undefined);
    setIsJunkYardOnly(false);
  };

  return (
    <div className="min-h-screen bg-[#F6F7F9] text-[#111317] flex flex-col">
      {/* Dark Obsidian Editorial Header */}
      <section className="bg-[#111317] text-white border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-5">
          <div className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-[0.14em] text-[#F87171]">
            <Wrench className="w-4 h-4" />
            <span>Pièces Détachées OEM &amp; Casse Auto Algérie</span>
          </div>

          <div className="space-y-2">
            <h1 className="text-2xl sm:text-4xl font-black tracking-tight text-white">
              Pièces d&apos;origine et dépeçage certifié.
            </h1>
            <p className="text-sm text-neutral-300 max-w-2xl">
              Recherchez instantanément par pièce, marque ou modèle compatible avec expédition vers 69 wilayas.
            </p>
          </div>

          {/* Search & Wilaya Bar */}
          <div className="max-w-3xl bg-white p-2 rounded-2xl flex flex-col sm:flex-row gap-2 shadow-xl">
            <div className="relative flex-1 flex items-center">
              <Search className="w-4.5 h-4.5 text-[#5B6270] absolute start-3.5" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Ex: Optique Clio 5, kit distribution, disques Golf 8..."
                className="w-full h-11 ps-10 pe-3 bg-transparent text-sm font-semibold text-[#111317] placeholder:text-[#7A8291] focus:outline-none"
              />
            </div>

            <div className="relative sm:w-48">
              <MapPin className="w-4 h-4 text-[#5B6270] absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <select
                value={selectedWilayaId || ""}
                onChange={(e) => setSelectedWilayaId(e.target.value ? Number(e.target.value) : undefined)}
                className="w-full h-11 ps-9 pe-7 rounded-xl bg-[#F6F7F9] text-xs font-bold text-[#111317] focus:outline-none cursor-pointer"
              >
                <option value="">69 Wilayas</option>
                {WILAYAS_69.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.code} — {w.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </section>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <AutoPartCategoriesBar
          selectedCategory={selectedCategory}
          isJunkYardOnly={isJunkYardOnly}
          onSelectCategory={setSelectedCategory}
          onToggleJunkYard={setIsJunkYardOnly}
        />

        <div className="flex items-center justify-between">
          <h2 className="text-base sm:text-lg font-black text-[#111317] tabular-nums">
            {displayedParts.length} pièce{displayedParts.length > 1 ? "s" : ""} disponible{displayedParts.length > 1 ? "s" : ""}
          </h2>
          {(searchQuery || selectedCategory || selectedWilayaId || isJunkYardOnly) && (
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#C81E2B] hover:underline bg-transparent border-none cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Réinitialiser</span>
            </button>
          )}
        </div>

        {loading && displayedParts.length === 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((n) => (
              <div key={n} className="bg-white rounded-2xl border border-[#E2E5EB] h-72 animate-pulse" />
            ))}
          </div>
        ) : displayedParts.length === 0 ? (
          <div className="bg-white rounded-2xl border border-[#E2E5EB] py-16 px-6 text-center space-y-3">
            <Wrench className="w-10 h-10 text-[#5B6270] mx-auto" />
            <h3 className="text-base font-black text-[#111317]">Aucune pièce trouvée</h3>
            <p className="text-sm text-[#5B6270]">Essayez d&apos;élargir votre recherche ou réinitialisez les filtres.</p>
            <button
              type="button"
              onClick={handleReset}
              className="px-5 h-10 rounded-xl bg-[#111317] hover:bg-[#C81E2B] text-white text-xs font-extrabold transition-colors cursor-pointer border-none"
            >
              Afficher toutes les pièces
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {displayedParts.map((part) => (
              <AutoPartCard key={part.id} part={part} />
            ))}
          </div>
        )}
      </main>

      <OlmaAutoFooter />
    </div>
  );
};

export default AutoPartsPage;
