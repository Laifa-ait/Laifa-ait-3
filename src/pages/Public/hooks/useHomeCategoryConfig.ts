import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { resolveCanonicalCategoryKey } from "../../../utils/categoryCanonical";

export interface CategoryCardConfig {
  key: string;
  title: string;
  subtitle: string;
  image: string;
  subcategoriesPreview?: string[];
  featuredProductIds?: string[];
  withExploreButton?: boolean;
}

interface CustomCategoryItem {
  id: string;
  title?: string;
  subtitle?: string;
  image?: string;
  featuredProductIds?: string[];
}

export const useHomeCategoryConfig = (
  customCategories: CustomCategoryItem[] = [],
  categoryHierarchy: Record<string, unknown> | Record<string, Record<string, string[]>> = {},
  categoriesVisiteesCount?: Record<string, number>,
  favoriteCategory?: string | null
) => {
  const { t } = useTranslation();

  const defaultCategoryMapping = useMemo<CategoryCardConfig[]>(
    () => [
      {
        key: "Maison & Déco",
        title: t("cat_maison_deco"),
        subtitle: t("cat_home_desc"),
        image:
          "/images/placeholders/category.svg",
      },
      {
        key: "Électronique",
        title: t("cat_electronic_title"),
        subtitle: t("cat_electronic_desc"),
        image:
          "/images/placeholders/category.svg",
      },
      {
        key: "Électroménager",
        title: t("cat_appliance_title"),
        subtitle: t("cat_appliance_desc"),
        image:
          "/images/placeholders/category.svg",
      },
      {
        key: "Mode",
        title: t("cat_fashion_title"),
        subtitle: t("cat_fashion_desc"),
        image:
          "/images/placeholders/category.svg",
      },
      {
        key: "Artisanat & Tradition",
        title: t("cat_craft_title"),
        subtitle: t("cat_craft_desc"),
        image:
          "/images/placeholders/category.svg",
      },
      {
        key: "Beauté & Santé",
        title: t("cat_beauty_title"),
        subtitle: t("cat_beauty_desc"),
        image:
          "/images/placeholders/category.svg",
      },
      {
        key: "Auto & Moto",
        title: t("cat_auto"),
        subtitle: t("cat_auto_desc"),
        image:
          "/images/placeholders/category.svg",
      },
      {
        key: "Sport & Loisirs",
        title: t("cat_sport"),
        subtitle: t("cat_sport_desc"),
        image:
          "/images/placeholders/category.svg",
      },
      {
        key: "Bébé & Puériculture",
        title: t("cat_bebe"),
        subtitle: t("cat_bebe_desc"),
        image:
          "/images/placeholders/category.svg",
      },
      {
        key: "Bricolage & Outillage",
        title: t("cat_bricolage"),
        subtitle: t("cat_bricolage_desc"),
        image:
          "/images/placeholders/category.svg",
      },
      {
        key: "Jeux & Jouets",
        title: t("cat_jeux"),
        subtitle: t("cat_jouets_desc"),
        image:
          "/images/placeholders/category.svg",
      },
      {
        key: "Supermarché",
        title: t("cat_supermarche"),
        subtitle: t("cat_supermarche_desc"),
        image:
          "/images/placeholders/category.svg",
        withExploreButton: true,
      },
      {
        key: "Scolaire & Bureau",
        title: t("cat_scolaire_title"),
        subtitle: t("cat_scolaire_desc"),
        image:
          "/images/placeholders/category.svg",
      },
    ],
    [t]
  );

  const activeCategoriesConfig = useMemo<CategoryCardConfig[]>(() => {
    const safeHierarchy = (categoryHierarchy || {}) as Record<string, Record<string, string[]>>;
    const seenCanonicalKeys = new Set<string>();
    const deduplicatedItems: CategoryCardConfig[] = [];

    const pushCanonicalCategory = (rawKey: string) => {
      const canonicalKey = resolveCanonicalCategoryKey(rawKey);
      if (!canonicalKey || seenCanonicalKeys.has(canonicalKey)) return;
      seenCanonicalKeys.add(canonicalKey);

      const defaultMapping = defaultCategoryMapping.find((dm) => dm.key === canonicalKey);
      const subMap = safeHierarchy[canonicalKey] || safeHierarchy[rawKey] || {};
      const subcategoriesPreview = Object.keys(subMap).slice(0, 3);

      const baseCard: CategoryCardConfig = defaultMapping
        ? { ...defaultMapping, subcategoriesPreview }
        : {
            key: canonicalKey,
            title: t(`categories.${canonicalKey}`, canonicalKey),
            subtitle:
              subcategoriesPreview.length > 0
                ? subcategoriesPreview.join(" · ")
                : t("home.discover_category_articles", { category: canonicalKey }),
            image:
              "/images/placeholders/category.svg",
            subcategoriesPreview,
          };

      const custom = customCategories.find(
        (cc) => resolveCanonicalCategoryKey(cc.id) === canonicalKey
      );
      if (custom) {
        const hasValidImage =
          custom.image && !custom.image.includes("placeholder") && custom.image.trim().length > 0;

        deduplicatedItems.push({
          ...baseCard,
          title: custom.title ? t(custom.title, custom.title) : baseCard.title,
          subtitle: custom.subtitle ? t(custom.subtitle, custom.subtitle) : baseCard.subtitle,
          image: hasValidImage ? (custom.image as string) : baseCard.image,
          featuredProductIds: custom.featuredProductIds || [],
        });
      } else {
        deduplicatedItems.push({
          ...baseCard,
          featuredProductIds: [],
        });
      }
    };

    Object.keys(safeHierarchy).forEach(pushCanonicalCategory);
    // Keep canonical departments (including Supermarché) consistent with the lateral menu
    defaultCategoryMapping.forEach((dm) => pushCanonicalCategory(dm.key));

    return deduplicatedItems;
  }, [customCategories, defaultCategoryMapping, categoryHierarchy, t]);

  const sortedCategoryCards = useMemo<CategoryCardConfig[]>(() => {
    const canonicalOrder = [
      ...Object.keys(categoryHierarchy || {}).map((k) => resolveCanonicalCategoryKey(k)),
      ...defaultCategoryMapping.map((d) => d.key),
    ];
    return [...activeCategoriesConfig].sort((a, b) => {
      const aCount = categoriesVisiteesCount?.[a.key] || 0;
      const bCount = categoriesVisiteesCount?.[b.key] || 0;
      if (bCount !== aCount) return bCount - aCount;
      if (favoriteCategory === a.key) return -1;
      if (favoriteCategory === b.key) return 1;
      return canonicalOrder.indexOf(a.key) - canonicalOrder.indexOf(b.key);
    });
  }, [
    activeCategoriesConfig,
    categoriesVisiteesCount,
    favoriteCategory,
    categoryHierarchy,
    defaultCategoryMapping,
  ]);

  return { sortedCategoryCards };
};
