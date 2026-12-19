import { useState, useEffect, useCallback, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "react-hot-toast";
import { Order, OrderStatus } from "../../../../domains/order/order.types";
import { useAuth } from "../../../../context/AuthContext";
import { apiGet, apiPost } from "../../../../lib/api";
import { AppTimestamp, normalizeTimestamp } from "../../../../utils/date";
import { useOrdersFilters } from "./useOrdersFilters";
import { useOrdersCommissions, CalculatedOrder } from "./useOrdersCommissions";
import { safeLogger } from "../../../../utils/logger";

export type { CalculatedOrder };

export const useOrdersAdmin = (showConfirmModal: (msg: string) => Promise<boolean>) => {
  const { t } = useTranslation();
  const { currentUser, userProfile } = useAuth();

  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [selectedOrderIds, setSelectedOrderIds] = useState<string[]>([]);
  const [hasMore, setHasMore] = useState(true);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);

  const isAuthorizedAdmin = userProfile?.role === "admin" || userProfile?.role === "superadmin";

  const statusLabels: Record<string, string> = useMemo(() => ({
    new: t("Nouveau") || "Nouveau",
    processing: t("En Préparation") || "En Préparation",
    shipped: t("Expédié") || "Expédié",
    delivered: t("Livré") || "Livré",
    canceled: t("Annulé") || "Annulé",
    cancelled_by_client: t("Annulé Par Client") || "Annulé Par Client",
    return_requested: t("Retour Demandé") || "Retour Demandé",
    return_approved: t("Retour Approuvé") || "Retour Approuvé",
    return_rejected: t("Retour Refusé") || "Retour Refusé",
    returning: t("En cours de retour") || "En cours de retour",
    returned: t("Retourné") || "Retourné",
    refunded: t("Remboursé") || "Remboursé",
    dispute_open: t("Litige Ouvert") || "Litige Ouvert",
    dispute_resolved: t("Litige Résolu") || "Litige Résolu",
  }), [t]);

  const statusColors: Record<string, string> = useMemo(() => ({
    new: "bg-blue-50 text-blue-700 border-blue-100",
    processing: "bg-amber-50 text-amber-700 border-amber-100",
    shipped: "bg-purple-50 text-purple-700 border-purple-100",
    delivered: "bg-emerald-50 text-emerald-700 border-emerald-100",
    canceled: "bg-rose-50 text-rose-700 border-rose-100",
    cancelled_by_client: "bg-red-50 text-red-700 border-red-100",
    returned: "bg-zinc-100 text-zinc-700 border-zinc-200",
    dispute_open: "bg-amber-50 text-amber-800 border-amber-200",
  }), []);

  const getOrderDate = useCallback((createdAt?: unknown): Date | null => {
    if (!createdAt) return null;
    const date = normalizeTimestamp(createdAt as AppTimestamp).toDate();
    return isNaN(date.getTime()) ? null : date;
  }, []);

  const filters = useOrdersFilters(orders, getOrderDate);

  const {
    totalVolume,
    sellersNetPayout,
    calculatedOrdersMap,
  } = useOrdersCommissions(filters.filteredOrders);

  const { extractWilayas } = filters;

  const fetchOrders = useCallback(async (_isLoadMore = false) => {
    if (!currentUser) return;
    setLoading(true);
    try {
      const data = await apiGet<{ orders?: Order[]; data?: { orders?: Order[] } }>("/api/v1/admin/workspace/orders");
      const fetched: Order[] = data.orders || data.data?.orders || [];

      setOrders(fetched);
      extractWilayas(fetched);
      setHasMore(false);
    } catch (error) {
      safeLogger.error("Error fetching admin orders:", { err: error });
      toast.error(t("Erreur de chargement des commandes."));
    } finally {
      setLoading(false);
    }
  }, [currentUser, extractWilayas, t]);

  useEffect(() => {
    setHasMore(true);
    void fetchOrders(false);
  }, [refreshTrigger, filters.startDate, filters.endDate, fetchOrders]);

  const handleSelectAll = useCallback((checked: boolean) => {
    setSelectedOrderIds(checked ? filters.filteredOrders.map((o) => o.id) : []);
  }, [filters.filteredOrders]);

  const handleSelectOrder = useCallback((orderId: string, checked: boolean) => {
    setSelectedOrderIds((prev) => (checked ? [...prev, orderId] : prev.filter((id) => id !== orderId)));
  }, []);

  const handleUpdateOrderStatus = useCallback(async (orderId: string, newStatus: OrderStatus) => {
    if (!currentUser || !isAuthorizedAdmin) {
      toast.error(t("Veuillez vous authentifier avec un compte administrateur."));
      return;
    }
    const confirmed = await showConfirmModal(`Modifier le statut de la commande en "${statusLabels[newStatus]}" ?`);
    if (!confirmed) return;
    setIsUpdatingStatus(true);
    const progressToast = toast.loading(t("Mise à jour du statut..."));
    try {
      await apiPost("/api/v1/seller/orders/status", { orderIds: [orderId], status: newStatus });
      setOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, status: newStatus } : o)));
      setSelectedOrder((prev) => (prev?.id === orderId ? { ...prev, status: newStatus } : prev));
      toast.success(t("Statut mis à jour et validé côté serveur avec commission et historique."), { id: progressToast });
    } catch (err: unknown) {
      safeLogger.error("[Olmart]", { err: err });
      toast.error(`${t("Erreur de mise à jour :")} ${err instanceof Error ? err.message : t("Erreur interne")}`, { id: progressToast });
    } finally {
      setIsUpdatingStatus(false);
    }
  }, [currentUser, isAuthorizedAdmin, showConfirmModal, statusLabels, t]);

  const handleBulkStatusChange = useCallback(async (newStatus: OrderStatus) => {
    if (selectedOrderIds.length === 0) return;
    if (!currentUser || !isAuthorizedAdmin) {
      toast.error(t("Veuillez vous authentifier avec un compte administrateur."));
      return;
    }
    const confirmed = await showConfirmModal(`Modifier le statut de ${selectedOrderIds.length} commandes en "${statusLabels[newStatus]}" ?`);
    if (!confirmed) return;

    const progressToast = toast.loading(`${t("Mise à jour en masse de")} ${selectedOrderIds.length} ${t("commandes...")}`);
    try {
      await apiPost("/api/v1/seller/orders/status", { orderIds: selectedOrderIds, status: newStatus });
      toast.success(`${selectedOrderIds.length} ${t("commandes mises à jour avec succès via le serveur !")}`, { id: progressToast });
      setSelectedOrderIds([]);
      setRefreshTrigger((prev) => prev + 1);
    } catch (err: unknown) {
      safeLogger.error("[Olmart]", { err: err });
      toast.error(`${t("Erreur de mise à jour groupée :")} ${err instanceof Error ? err.message : t("Erreur interne")}`, { id: progressToast });
    }
  }, [selectedOrderIds, currentUser, isAuthorizedAdmin, showConfirmModal, statusLabels, t]);

  const onResetFilters = useCallback(() => {
    filters.handleResetFilters();
    setSelectedOrderIds([]);
  }, [filters]);

  return {
    orders,
    loading,
    refreshTrigger,
    setRefreshTrigger,
    filters,
    totalVolume,
    sellersNetPayout,
    calculatedOrdersMap,
    selectedOrderIds,
    setSelectedOrderIds,
    hasMore,
    selectedOrder,
    setSelectedOrder,
    isUpdatingStatus,
    statusLabels,
    statusColors,
    getOrderDate,
    fetchOrders,
    handleSelectAll,
    handleSelectOrder,
    handleUpdateOrderStatus,
    handleBulkStatusChange,
    onResetFilters,
  };
};
