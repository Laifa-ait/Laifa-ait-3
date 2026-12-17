import React, { createContext, useContext, useState, useEffect, useCallback, useMemo, useRef } from "react";
import { useShop } from "./ShopContext";
import { apiGet, apiPost } from "../lib/api";
import toast from "react-hot-toast";
import { safeLogger } from "../utils/logger";
import { PRODUCT_HIERARCHY } from "../constants";
import { fetchWithClientCache, invalidateClientReadCache } from "../utils/clientReadCache";

const MEGAMENU_CACHE_KEY = "settings:megamenu:v1";
const MEGAMENU_CLIENT_TTL_MS = 15 * 60 * 1000;

const CAT_ID_MAP: Record<string, string> = {
  "Maison & Déco": "maison", Électronique: "electronique", Électroménager: "electromenager",
  Mode: "mode", "Beauté & Santé": "beaute", "Auto & Moto": "auto",
  "Sport & Loisirs": "sport", "Bébé & Puériculture": "bebe", "Bricolage & Outillage": "bricolage",
  "Jeux & Jouets": "jouets", Supermarché: "supermarche",
};

function isNonMarketplaceVertical(): boolean {
  if (typeof window === "undefined") return false;
  const p = window.location.pathname || "/";
  return (
    p.startsWith("/immo") || p.startsWith("/olma-immo") ||
    p.startsWith("/auto") || p.startsWith("/artisans") ||
    p.startsWith("/bricolage") || p.startsWith("/services/bricolage") ||
    p === "/auth" || p === "/forgot-password" || p === "/verify-email"
  );
}

const DEFAULT_CATEGORIES: MegaMenuCategory[] = Object.entries(PRODUCT_HIERARCHY).map(([catName, subcats]) => ({
  id: CAT_ID_MAP[catName] || catName.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
  name: catName,
  sections: Object.entries(subcats).map(([subcatName, links]) => ({
    name: subcatName,
    links: links.map((linkName) => ({ name: linkName })),
  })),
}));

export interface MegaMenuLink {
  name: string;
  featuredProduct?: FeaturedProduct;
}
export interface MegaMenuSubcategory {
  name: string;
  image?: string;
  links: MegaMenuLink[];
}
export interface FeaturedProduct {
  productId: string;
}
export interface MegaMenuCategory {
  id: string;
  name: string;
  featuredProduct?: FeaturedProduct;
  sections: MegaMenuSubcategory[];
  iconUrl?: string;
}

interface MegaMenuContextType {
  categoriesData: MegaMenuCategory[];
  isLoading: boolean;
  setCategoriesData: React.Dispatch<React.SetStateAction<MegaMenuCategory[]>>;
  updateFeaturedProduct: (categoryId: string, product: FeaturedProduct) => void;
  updateLinkFeaturedProduct: (
    categoryId: string,
    sectionName: string,
    linkName: string,
    product: FeaturedProduct | undefined
  ) => void;
  saveMegaMenuToFirestore: (customData?: MegaMenuCategory[]) => Promise<void>;
}

const MegaMenuContext = createContext<MegaMenuContextType | undefined>(undefined);

export const MegaMenuProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { categoryHierarchy, refreshHierarchy } = useShop();
  const [categoriesData, setCategoriesData] = useState<MegaMenuCategory[]>(DEFAULT_CATEGORIES);
  const [isLoading, setIsLoading] = useState(false);
  const skipPersistRef = useRef(true);

  useEffect(() => {
    if (isNonMarketplaceVertical()) return;
    const saved = localStorage.getItem("olma_megamenu_data_v6");
    let existingData: MegaMenuCategory[] = [];
    if (saved) {
      try {
        existingData = JSON.parse(saved) as MegaMenuCategory[];
      } catch (e) {
        safeLogger.warn("Failed to parse saved megamenu", { err: e instanceof Error ? e.message : String(e) });
      }
    }

    const localMergedData: MegaMenuCategory[] = Object.entries(categoryHierarchy).map(([catName, subcats]) => {
      const existingCat = existingData.find((c) => c.name === catName);
      return {
        id: existingCat?.id || CAT_ID_MAP[catName] || catName.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
        name: catName,
        iconUrl: existingCat?.iconUrl,
        featuredProduct: existingCat?.featuredProduct,
        sections: Object.entries(subcats).map(([subcatName, links]) => {
          const existingSection = existingCat?.sections?.find((s) => s.name === subcatName);
          return {
            name: subcatName,
            image: existingSection?.image,
            links: links.map((linkName) => ({
              name: linkName,
              featuredProduct: existingSection?.links?.find((l) => l.name === linkName)?.featuredProduct,
            })),
          };
        }),
      };
    });

    skipPersistRef.current = false;
    setCategoriesData(localMergedData);
  }, [categoryHierarchy]);

  useEffect(() => {
    if (isNonMarketplaceVertical()) return;
    let isCancelled = false;
    const timer = setTimeout(async () => {
      if (isCancelled) return;
      setIsLoading(true);
      try {
        const data = await fetchWithClientCache<{ categoriesData?: MegaMenuCategory[] }>(
          MEGAMENU_CACHE_KEY,
          () => apiGet<{ categoriesData?: MegaMenuCategory[] }>("/api/v1/settings/megamenu"),
          MEGAMENU_CLIENT_TTL_MS
        );
        if (data && data.categoriesData && !isCancelled) {
          skipPersistRef.current = false;
          setCategoriesData(data.categoriesData);
        }
      } catch (err) {
        safeLogger.warn("[Olmart Core] Using local megamenu fallback due to settings notice", {
          err: err instanceof Error ? err.message : String(err),
        });
      } finally {
        if (!isCancelled) setIsLoading(false);
      }
    }, 900);

    return () => {
      isCancelled = true;
      clearTimeout(timer);
    };
  }, []);

  useEffect(() => {
    if (skipPersistRef.current || categoriesData.length === 0) return;
    try {
      localStorage.setItem("olma_megamenu_data_v6", JSON.stringify(categoriesData));
    } catch {
      // Ignore quota errors
    }
  }, [categoriesData]);

  const saveMegaMenuToFirestore = useCallback(async (customData?: MegaMenuCategory[]) => {
    const dataToSave = customData || categoriesData;
    try {
      toast.loading("Enregistrement du Mega Menu...", { id: "save-megamenu" });
      await apiPost("/api/v1/settings/megamenu", {
        categoriesData: dataToSave,
        updatedAt: new Date().toISOString(),
      });
      const newHierarchy: Record<string, Record<string, string[]>> = {};
      const sortOrder: string[] = [];
      dataToSave.forEach((cat) => {
        sortOrder.push(cat.name);
        const subMap: Record<string, string[]> = {};
        cat.sections.forEach((sec) => {
          subMap[sec.name] = sec.links.map((link) => link.name);
        });
        newHierarchy[cat.name] = subMap;
      });
      await apiPost("/api/v1/settings/categories", {
        hierarchy: newHierarchy,
        sortOrder,
        updatedAt: new Date().toISOString(),
      });
      invalidateClientReadCache(MEGAMENU_CACHE_KEY);
      invalidateClientReadCache("settings:categories:v1");
      await refreshHierarchy();
      toast.success("Mega Menu enregistré avec succès ! ✨🚀", { id: "save-megamenu" });
    } catch (err) {
      safeLogger.error("Error saving megamenu to backend", { err: err instanceof Error ? err.message : String(err) });
      toast.error("Erreur lors de la sauvegarde du Mega Menu", { id: "save-megamenu" });
    }
  }, [categoriesData, refreshHierarchy]);

  const updateFeaturedProduct = useCallback((categoryId: string, product: FeaturedProduct) => {
    skipPersistRef.current = false;
    setCategoriesData((current) =>
      current.map((cat) => (cat.id === categoryId ? { ...cat, featuredProduct: product } : cat))
    );
  }, []);

  const updateLinkFeaturedProduct = useCallback(
    (categoryId: string, sectionName: string, linkName: string, product: FeaturedProduct | undefined) => {
      skipPersistRef.current = false;
      setCategoriesData((current) =>
        current.map((cat) => {
          if (cat.id !== categoryId) return cat;
          return {
            ...cat,
            sections: cat.sections.map((sec) => {
              if (sec.name !== sectionName) return sec;
              return {
                ...sec,
                links: sec.links.map((link) =>
                  link.name === linkName ? { ...link, featuredProduct: product } : link
                ),
              };
            }),
          };
        })
      );
    },
    []
  );

  const value = useMemo<MegaMenuContextType>(
    () => ({
      categoriesData,
      isLoading,
      setCategoriesData,
      updateFeaturedProduct,
      updateLinkFeaturedProduct,
      saveMegaMenuToFirestore,
    }),
    [categoriesData, isLoading, updateFeaturedProduct, updateLinkFeaturedProduct, saveMegaMenuToFirestore]
  );

  return <MegaMenuContext.Provider value={value}>{children}</MegaMenuContext.Provider>;
};

export const useMegaMenu = () => {
  const context = useContext(MegaMenuContext);
  if (context === undefined) {
    throw new Error("useMegaMenu must be used within a MegaMenuProvider");
  }
  return context;
};
