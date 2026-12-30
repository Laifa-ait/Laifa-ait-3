import React, { useEffect, useMemo, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  AlertCircle, ClipboardList, RefreshCw, ExternalLink, CheckCircle2, Truck, Clock, ShieldCheck,
} from "lucide-react";
import { apiGet, apiPatch } from "../../../../../lib/api";
import { toast } from "react-hot-toast";

interface StudioOrderItem {
  id: string;
  status?: string;
  totalAmount?: number;
  total?: number;
  createdAt?: string | number | { _seconds?: number };
  shippingAddress?: { fullName?: string; wilaya?: string; city?: string };
  customerName?: string;
}

type OrderStatusFilter = "all" | "pending" | "delivered";

const EXCLUDED_FROM_REVENUE = new Set([
  "cancelled", "canceled", "returned", "refunded", "return_approved",
]);

function getOrderStatusMeta(rawStatus: string): { label: string; textClass: string; dotClass: string } {
  switch (rawStatus) {
    case "pending":
      return { label: "En attente", textClass: "text-[var(--studio-amber-ink)]", dotClass: "bg-[var(--studio-amber)]" };
    case "confirmed":
    case "processing":
      return { label: "En préparation", textClass: "text-[var(--studio-amber-ink)]", dotClass: "bg-[var(--studio-amber)]" };
    case "shipped":
      return { label: "Expédiée", textClass: "text-[var(--studio-accent-ink)]", dotClass: "bg-[var(--studio-accent-teal)]" };
    case "delivered":
      return { label: "Livrée", textClass: "text-[var(--studio-green-ink)]", dotClass: "bg-[var(--studio-green)]" };
    case "cancelled":
    case "canceled":
      return { label: "Annulée", textClass: "text-[var(--studio-red-ink)]", dotClass: "bg-[var(--studio-red)]" };
    case "return_requested":
      return { label: "Retour demandé", textClass: "text-[var(--studio-amber-ink)]", dotClass: "bg-[var(--studio-amber)]" };
    case "return_approved":
      return { label: "Retour approuvé", textClass: "text-[var(--studio-red-ink)]", dotClass: "bg-[var(--studio-red)]" };
    case "returned":
      return { label: "Retournée", textClass: "text-[var(--studio-red-ink)]", dotClass: "bg-[var(--studio-red)]" };
    case "refunded":
      return { label: "Remboursée", textClass: "text-[var(--studio-red-ink)]", dotClass: "bg-[var(--studio-red)]" };
    case "disputed":
      return { label: "Litige", textClass: "text-[var(--studio-red-ink)]", dotClass: "bg-[var(--studio-red)]" };
    default:
      return { label: rawStatus || "Inconnu", textClass: "text-[var(--studio-muted)]", dotClass: "bg-[var(--studio-muted)]" };
  }
}

export const OrdersInspectorPanel: React.FC = () => {
  const navigate = useNavigate();
  const [orders, setOrders] = useState<StudioOrderItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<OrderStatusFilter>("all");
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const fetchOrders = useCallback(async () => {
    try {
      setLoading(true);
      setFetchError(null);
      const res = await apiGet<{ orders?: StudioOrderItem[] }>("/api/v1/seller/orders");
      setOrders(Array.isArray(res?.orders) ? res.orders : []);
    } catch (err: unknown) {
      setFetchError(err instanceof Error ? err.message : "Impossible de charger vos commandes.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchOrders();
  }, [fetchOrders]);

  const handleQuickStatusUpdate = async (orderId: string, nextStatus: string) => {
    try {
      setUpdatingId(orderId);
      await apiPatch(`/api/v1/seller/orders/${orderId}/status`, { status: nextStatus });
      toast.success("Statut de la commande mis à jour");
      await fetchOrders();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Impossible de mettre à jour la commande");
    } finally {
      setUpdatingId(null);
    }
  };

  const pendingCount = orders.filter((o) =>
    ["pending", "confirmed", "processing"].includes((o.status || "pending").toLowerCase())
  ).length;
  const deliveredCount = orders.filter((o) => (o.status || "").toLowerCase() === "delivered").length;
  const totalRevenueDZD = orders
    .filter((o) => !EXCLUDED_FROM_REVENUE.has((o.status || "").toLowerCase()))
    .reduce((sum, o) => sum + Number(o.totalAmount ?? o.total ?? 0), 0);

  const filteredOrders = useMemo(() => {
    if (statusFilter === "pending") {
      return orders.filter((o) => ["pending", "confirmed", "processing"].includes((o.status || "pending").toLowerCase()));
    }
    if (statusFilter === "delivered") {
      return orders.filter((o) => (o.status || "").toLowerCase() === "delivered");
    }
    return orders;
  }, [orders, statusFilter]);

  return (
    <div className="flex flex-col h-full bg-[var(--studio-white)] text-[var(--studio-black)] select-none" data-testid="orders-inspector-panel">
      <div className="px-4 py-3.5 border-b border-[var(--studio-border)] space-y-2.5 shrink-0">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-[13px] font-semibold text-[var(--studio-black)]">Commandes ({orders.length})</h2>
            <p className="text-[11px] text-[var(--studio-muted)]">0% de commission Olmart sur vos ventes</p>
          </div>
          <button
            type="button" onClick={() => void fetchOrders()} title="Actualiser les commandes" aria-label="Actualiser les commandes"
            className="w-8 h-8 rounded-lg border border-[var(--studio-border-strong)] bg-[var(--studio-white)] hover:bg-[var(--studio-surface-hover)] flex items-center justify-center text-[var(--studio-text)] cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin text-[var(--studio-black)]" : ""}`} />
          </button>
        </div>

        <div className="px-2.5 py-2 rounded-lg bg-[var(--studio-green)]/10 border border-[var(--studio-green)]/30 flex items-center gap-2 text-[11px] text-[var(--studio-green-ink)]">
          <ShieldCheck className="w-3.5 h-3.5 text-[var(--studio-green-ink)] shrink-0" />
          <span>100% de vos ventes nettes vous reviennent.</span>
        </div>

        <div className="grid grid-cols-3 gap-px border border-[var(--studio-border)] rounded-lg overflow-hidden bg-[var(--studio-border)] text-center tabular-nums">
          <div className="p-2 bg-[var(--studio-surface-subtle)]">
            <span className="block text-[13px] font-semibold text-[var(--studio-black)]">{pendingCount}</span>
            <span className="block text-[10px] text-[var(--studio-muted)]">À traiter</span>
          </div>
          <div className="p-2 bg-[var(--studio-surface-subtle)]">
            <span className="block text-[13px] font-semibold text-[var(--studio-green-ink)]">{deliveredCount}</span>
            <span className="block text-[10px] text-[var(--studio-muted)]">Livrées</span>
          </div>
          <div className="p-2 bg-[var(--studio-surface-subtle)]">
            <span className="block text-[11.5px] font-semibold text-[var(--studio-black)] font-mono truncate">
              {totalRevenueDZD.toLocaleString("fr-DZ")} DA
            </span>
            <span className="block text-[10px] text-[var(--studio-muted)]">Ventes brutes</span>
          </div>
        </div>

        {orders.length > 0 && (
          <div className="flex items-center gap-1" role="group" aria-label="Filtrer les commandes par statut">
            {([
              { id: "all" as const, label: `Toutes (${orders.length})` },
              { id: "pending" as const, label: `À traiter (${pendingCount})` },
              { id: "delivered" as const, label: `Livrées (${deliveredCount})` },
            ]).map((tab) => (
              <button
                key={tab.id} type="button" aria-pressed={statusFilter === tab.id} onClick={() => setStatusFilter(tab.id)}
                className={`flex-1 py-1.5 px-1.5 rounded-md text-[10.5px] font-medium cursor-pointer transition-colors whitespace-nowrap ${
                  statusFilter === tab.id
                    ? "bg-[var(--studio-primary)] text-[var(--studio-on-primary)]"
                    : "bg-[var(--studio-white)] border border-[var(--studio-border-strong)] text-[var(--studio-text)] hover:bg-[var(--studio-surface-hover)]"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="flex-1 overflow-y-auto p-3.5 space-y-2">
        {loading ? (
          <div className="p-8 text-center text-[12px] text-[var(--studio-muted)]">Chargement de vos commandes...</div>
        ) : fetchError ? (
          <div role="alert" data-testid="orders-load-error" className="p-4 rounded-xl bg-[var(--studio-red)]/10 border border-[var(--studio-red)]/30 text-center space-y-2.5 my-2">
            <AlertCircle className="w-5 h-5 text-[var(--studio-red-ink)] mx-auto" />
            <p className="text-xs font-semibold text-[var(--studio-red-ink)]">{fetchError}</p>
            <button
              type="button" onClick={() => void fetchOrders()}
              className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-rose-700 hover:bg-rose-800 text-white text-[11.5px] font-medium cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" /><span>Réessayer</span>
            </button>
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="p-6 text-center bg-[var(--studio-surface-subtle)] rounded-xl border border-[var(--studio-border)] space-y-1.5 my-2">
            <ClipboardList className="w-6 h-6 text-[var(--studio-muted)] mx-auto" />
            <p className="text-[12.5px] font-semibold text-[var(--studio-black)]">
              {orders.length === 0 ? "Aucune commande reçue" : "Aucune commande dans ce filtre"}
            </p>
            <p className="text-[11px] text-[var(--studio-muted)]">
              {orders.length === 0
                ? "Publiez votre boutique pour recevoir vos premières commandes clients."
                : "Essayez un autre filtre de statut ci-dessus."}
            </p>
          </div>
        ) : (
          <>
            {filteredOrders.slice(0, 12).map((order) => {
              const status = (order.status || "pending").toLowerCase();
              const amount = Number(order.totalAmount ?? order.total ?? 0);
              const customer = order.shippingAddress?.fullName || order.customerName || "Client Olmart";
              const wilaya = order.shippingAddress?.wilaya || order.shippingAddress?.city || "Algérie";
              const meta = getOrderStatusMeta(status);

              return (
                <div key={order.id} className="p-3 rounded-xl border border-[var(--studio-border)] bg-[var(--studio-surface-elevated)] hover:border-[var(--studio-border-strong)] transition-colors space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] font-semibold text-[var(--studio-black)] tabular-nums">
                      #{order.id.slice(0, 8).toUpperCase()}
                    </span>
                    <span className={`inline-flex items-center gap-1.5 text-[10.5px] font-medium ${meta.textClass}`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${meta.dotClass}`} />
                      {meta.label}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 text-[12px]">
                    <span className="text-[var(--studio-muted)] truncate">
                      {customer} · <strong className="font-medium text-[var(--studio-black)]">{wilaya}</strong>
                    </span>
                    <span className="font-mono font-semibold text-[var(--studio-black)] shrink-0 tabular-nums">
                      {amount.toLocaleString("fr-DZ")} DA
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 pt-1">
                    {status === "pending" && (
                      <button type="button" disabled={updatingId === order.id} onClick={() => void handleQuickStatusUpdate(order.id, "confirmed")} className="flex-1 h-7 rounded-lg bg-[var(--studio-primary)] hover:bg-[var(--studio-primary-hover)] text-[var(--studio-on-primary)] text-[11px] font-medium flex items-center justify-center gap-1 cursor-pointer disabled:opacity-50">
                        <CheckCircle2 className="w-3 h-3" /><span>Confirmer</span>
                      </button>
                    )}
                    {(status === "confirmed" || status === "processing") && (
                      <button type="button" disabled={updatingId === order.id} onClick={() => void handleQuickStatusUpdate(order.id, "shipped")} className="flex-1 h-7 rounded-lg bg-[var(--studio-primary)] hover:bg-[var(--studio-primary-hover)] text-[var(--studio-on-primary)] text-[11px] font-medium flex items-center justify-center gap-1 cursor-pointer disabled:opacity-50">
                        <Truck className="w-3 h-3" /><span>Marquer expédiée</span>
                      </button>
                    )}
                    {status !== "pending" && status !== "confirmed" && status !== "processing" && (
                      <span className="text-[11px] text-[var(--studio-muted)] flex items-center gap-1">
                        <Clock className="w-3 h-3" /> Suivi actif dans le gestionnaire
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
            {filteredOrders.length > 12 && (
              <p className="text-center text-[10.5px] text-[var(--studio-muted)] pt-1">
                Affichage des 12 dernières sur {filteredOrders.length} commandes.
              </p>
            )}
          </>
        )}
      </div>

      <div className="p-3 border-t border-[var(--studio-border)] bg-[var(--studio-white)] shrink-0">
        <button
          type="button" onClick={() => navigate("/dashboard/seller/orders")}
          className="w-full h-9 px-3 rounded-lg bg-[var(--studio-primary)] hover:bg-[var(--studio-primary-hover)] text-[var(--studio-on-primary)] text-[12px] font-medium flex items-center justify-between transition-colors cursor-pointer"
        >
          <span>Ouvrir le gestionnaire de commandes</span>
          <ExternalLink className="w-3.5 h-3.5 rtl:rotate-180" />
        </button>
      </div>
    </div>
  );
};
