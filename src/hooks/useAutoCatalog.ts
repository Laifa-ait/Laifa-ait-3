import { useState, useEffect, useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { VehicleCatalogItemDto, VehicleFilterParams } from "../domains/auto/auto.types";
import { VehicleBodyType } from "../domains/auto/auto.utils";
import { autoClient } from "../domains/auto/auto.client";
import { inferVehicleBodyType } from "../domains/auto/ephemeralAutoPresets";
import { useEphemeralAutoStudio } from "./useEphemeralAutoStudio";

export function useAutoCatalog() {
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const { ephemeralVehicles } = useEphemeralAutoStudio();

  const [apiVehicles, setApiVehicles] = useState<VehicleCatalogItemDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState(searchParams.get("q") || "");
  const [bodyType, setBodyType] = useState<VehicleBodyType | undefined>(
    (searchParams.get("bodyType") as VehicleBodyType) || undefined
  );
  const [budgetId, setBudgetId] = useState<string | undefined>(undefined);

  const [filters, setFilters] = useState<VehicleFilterParams>({
    brand: searchParams.get("brand") || undefined,
    wilayaId: searchParams.get("wilayaId") ? Number(searchParams.get("wilayaId")) : undefined,
    fuel: (searchParams.get("fuel") as VehicleFilterParams["fuel"]) || undefined,
    transmission: (searchParams.get("transmission") as VehicleFilterParams["transmission"]) || undefined,
    paperStatus: (searchParams.get("paperStatus") as VehicleFilterParams["paperStatus"]) || undefined,
    bodyCondition: (searchParams.get("bodyCondition") as VehicleFilterParams["bodyCondition"]) || undefined,
    minPrice: searchParams.get("minPrice") ? Number(searchParams.get("minPrice")) : undefined,
    maxPrice: searchParams.get("maxPrice") ? Number(searchParams.get("maxPrice")) : undefined,
    sort: (searchParams.get("sort") as VehicleFilterParams["sort"]) || "date_desc",
    limit: 24,
  });

  useEffect(() => {
    let cancelled = false;
    const loadListings = async () => {
      setLoading(true);
      try {
        const res = await queryClient.fetchQuery({
          queryKey: ["auto-public-listings", filters],
          queryFn: () => autoClient.getPublicListings(filters),
          staleTime: 2 * 60 * 1000,
        });
        if (!cancelled) {
          setApiVehicles(res.items || []);
        }
      } catch {
        if (!cancelled) {
          setApiVehicles([]);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };
    void loadListings();
    return () => {
      cancelled = true;
    };
  }, [filters, queryClient]);

  const allSourceVehicles = useMemo(() => {
    const existingIds = new Set(apiVehicles.map((v) => v.id));
    return [...apiVehicles, ...ephemeralVehicles.filter((v) => !existingIds.has(v.id))];
  }, [apiVehicles, ephemeralVehicles]);

  const displayedVehicles = useMemo(() => {
    let list = [...allSourceVehicles];

    if (query.trim()) {
      const q = query.trim().toLowerCase();
      list = list.filter((v) =>
        `${v.title} ${v.brand} ${v.model} ${v.wilayaName} ${v.year}`.toLowerCase().includes(q)
      );
    }
    if (filters.brand) {
      const b = filters.brand.toLowerCase();
      list = list.filter((v) => v.brand.toLowerCase() === b);
    }
    if (bodyType) {
      list = list.filter((v) => inferVehicleBodyType(v.brand, v.model, v.title) === bodyType);
    }
    if (filters.wilayaId) list = list.filter((v) => v.wilayaId === filters.wilayaId);
    if (filters.fuel) list = list.filter((v) => v.fuel === filters.fuel);
    if (filters.transmission) list = list.filter((v) => v.transmission === filters.transmission);
    if (filters.paperStatus) list = list.filter((v) => v.paperStatus === filters.paperStatus);
    if (filters.bodyCondition) list = list.filter((v) => v.bodyCondition === filters.bodyCondition);
    if (filters.sellerType) list = list.filter((v) => v.sellerType === filters.sellerType);
    if (filters.minPrice) list = list.filter((v) => v.price >= filters.minPrice!);
    if (filters.maxPrice) list = list.filter((v) => v.price <= filters.maxPrice!);
    if (filters.minYear) list = list.filter((v) => v.year >= filters.minYear!);
    if (filters.maxMileage) list = list.filter((v) => v.mileage <= filters.maxMileage!);

    if (filters.sort === "price_asc") list.sort((a, b) => a.price - b.price);
    else if (filters.sort === "price_desc") list.sort((a, b) => b.price - a.price);
    else if (filters.sort === "mileage_asc") list.sort((a, b) => a.mileage - b.mileage);
    else if (filters.sort === "year_desc") list.sort((a, b) => b.year - a.year);

    return list;
  }, [allSourceVehicles, query, bodyType, filters]);

  const activeFilterCount = useMemo(() => {
    const activeFlags = [
      Boolean(filters.brand),
      Boolean(filters.wilayaId),
      Boolean(filters.fuel),
      Boolean(filters.transmission),
      Boolean(filters.paperStatus),
      Boolean(filters.bodyCondition),
      Boolean(filters.minPrice || filters.maxPrice),
      Boolean(filters.minYear || filters.maxMileage),
      Boolean(bodyType),
    ];
    return activeFlags.filter(Boolean).length;
  }, [filters, bodyType]);

  const handleSelectBudget = (nextId?: string) => {
    setBudgetId(nextId);
    if (!nextId) setFilters((p) => ({ ...p, minPrice: undefined, maxPrice: undefined }));
    else if (nextId === "sub_350m") setFilters((p) => ({ ...p, minPrice: undefined, maxPrice: 3500000 }));
    else if (nextId === "350m_500m") setFilters((p) => ({ ...p, minPrice: 3500000, maxPrice: 5000000 }));
    else if (nextId === "plus_500m") setFilters((p) => ({ ...p, minPrice: 5000000, maxPrice: undefined }));
  };

  const handleResetAll = () => {
    setQuery("");
    setBodyType(undefined);
    setBudgetId(undefined);
    setFilters({ sort: "date_desc", limit: 24 });
    setSearchParams({});
  };

  return {
    loading,
    query,
    setQuery,
    bodyType,
    setBodyType,
    budgetId,
    setBudgetId,
    filters,
    setFilters,
    allSourceVehicles,
    displayedVehicles,
    activeFilterCount,
    handleSelectBudget,
    handleResetAll,
  };
}
