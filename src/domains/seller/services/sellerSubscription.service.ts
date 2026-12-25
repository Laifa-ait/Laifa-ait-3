import { db } from "../../../config/firebase-admin";
import { safeLogger } from "../../../utils/logger";
import {
  SubscriptionPlan,
  SubscriptionRequest,
  SellerSubscription,
  SubscriptionStatusSummary,
} from "../subscription.types";
import { listAllPlans } from "../../admin/services/adminSubscription.service";

const REQUESTS_COLLECTION = "subscription_requests";
const SUBSCRIPTIONS_COLLECTION = "seller_subscriptions";
const AUDIT_LOGS_COLLECTION = "audit_logs";

const OPEN_REQUEST_STATUSES = new Set([
  "pending",
  "payment_requested",
  "payment_declared",
  "payment_confirmed",
]);

function isPaidActiveSubscription(data: SellerSubscription, nowMs: number): boolean {
  if (data.status !== "active") return false;
  if (data.planId === "plan_decouverte" || data.grantedByAdminId === "system") return false;
  const endMs = new Date(data.endDate).getTime();
  return Number.isFinite(endMs) && endMs > nowMs;
}

export async function getSellerSubscriptionStatus(sellerId: string): Promise<SubscriptionStatusSummary> {
  const nowMs = Date.now();
  const [subSnap, reqSnap] = await Promise.all([
    db.collection(SUBSCRIPTIONS_COLLECTION).where("sellerId", "==", sellerId).where("status", "==", "active").limit(10).get(),
    db.collection(REQUESTS_COLLECTION).where("sellerId", "==", sellerId).orderBy("createdAt", "desc").limit(10).get().catch(() => ({ empty: true, docs: [] })),
  ]);

  let activeSub: SellerSubscription | null = null;
  let daysRemaining = 0;

  for (const doc of subSnap.docs) {
    const data = doc.data() as SellerSubscription;
    if (isPaidActiveSubscription(data, nowMs)) {
      const endMs = new Date(data.endDate).getTime();
      if (!activeSub || endMs > new Date(activeSub.endDate).getTime()) {
        activeSub = { ...data, id: doc.id };
        daysRemaining = Math.max(0, Math.ceil((endMs - nowMs) / (1000 * 60 * 60 * 24)));
      }
    }
  }

  let pendingRequest: SubscriptionRequest | null = null;
  for (const doc of reqSnap.docs) {
    const reqData = doc.data() as SubscriptionRequest;
    if (OPEN_REQUEST_STATUSES.has(reqData.status) && Number(reqData.planSnapshot?.price ?? 0) > 0) {
      pendingRequest = { ...reqData, id: doc.id };
      break;
    }
  }

  return {
    hasActiveSubscription: Boolean(activeSub),
    subscription: activeSub,
    daysRemaining,
    permissions: activeSub ? activeSub.permissions : ["standard_store"],
    limits: activeSub ? activeSub.limits : null,
    pendingRequest,
  };
}

export async function getPublicPlans(): Promise<SubscriptionPlan[]> {
  const all = await listAllPlans();
  return all
    .filter((p) => p.isActive && Number(p.price) > 0)
    .sort((a, b) => Number(a.durationDays) - Number(b.durationDays));
}

export async function createSubscriptionRequest(
  sellerId: string,
  planId: string,
  shopName: string,
  sellerEmail: string
): Promise<SubscriptionRequest> {
  const plans = await listAllPlans();
  const selectedPlan = plans.find((p) => p.id === planId && p.isActive && Number(p.price) > 0);
  if (!selectedPlan) {
    throw new Error("Forfait Studio introuvable ou inactif.");
  }

  const existingSnap = await db.collection(REQUESTS_COLLECTION).where("sellerId", "==", sellerId).limit(20).get();
  const existingOpen = existingSnap.docs
    .map((d) => ({ ...(d.data() as SubscriptionRequest), id: d.id }))
    .find((r) => r.sellerId === sellerId && OPEN_REQUEST_STATUSES.has(r.status) && Number(r.planSnapshot?.price ?? 0) > 0);
  if (existingOpen) {
    throw new Error("Une demande d'abonnement Studio est déjà en cours pour votre boutique.");
  }

  const now = new Date().toISOString();
  const requestRef = db.collection(REQUESTS_COLLECTION).doc();
  const newRequest: SubscriptionRequest = {
    id: requestRef.id,
    sellerId,
    shopName: shopName || "Boutique Olmart",
    sellerEmail: sellerEmail || "",
    planId: selectedPlan.id,
    planSnapshot: {
      name: selectedPlan.name,
      price: Number(selectedPlan.price),
      currency: selectedPlan.currency,
      durationDays: Number(selectedPlan.durationDays),
      features: selectedPlan.features || [],
      limits: selectedPlan.limits,
    },
    status: "pending",
    createdAt: now,
    updatedAt: now,
  };

  await requestRef.set(newRequest);
  await db.collection(AUDIT_LOGS_COLLECTION).add({
    action: "subscription_request_created",
    sellerId,
    planId: selectedPlan.id,
    targetId: requestRef.id,
    amount: Number(selectedPlan.price),
    timestamp: now,
  });
  safeLogger.info(`[SellerSubscriptions] Request [${requestRef.id}] created for seller [${sellerId}] (${selectedPlan.id})`);
  return newRequest;
}

export interface DeclarePaymentInput {
  requestId: string;
  transactionReference: string;
  paymentDate: string;
  proofFileUrl?: string;
  receiptNote?: string;
}

export async function declarePayment(
  sellerId: string,
  payload: DeclarePaymentInput
): Promise<SubscriptionRequest> {
  const reqRef = db.collection(REQUESTS_COLLECTION).doc(payload.requestId);
  const reqSnap = await reqRef.get();
  if (!reqSnap.exists) {
    throw new Error("Demande d'abonnement introuvable.");
  }

  const reqData = reqSnap.data() as SubscriptionRequest;
  if (reqData.sellerId !== sellerId) {
    throw new Error("Accès refusé : vous ne pouvez pas modifier la demande d'un autre vendeur.");
  }
  if (reqData.status !== "pending" && reqData.status !== "payment_requested") {
    throw new Error(`Impossible de déclarer un paiement pour une demande au statut '${reqData.status}'.`);
  }

  const now = new Date().toISOString();
  const paymentProof = {
    transactionReference: payload.transactionReference.trim(),
    paymentDate: payload.paymentDate.trim(),
    ...(payload.proofFileUrl?.trim() ? { proofFileUrl: payload.proofFileUrl.trim() } : {}),
    ...(payload.receiptNote?.trim() ? { receiptNote: payload.receiptNote.trim().slice(0, 500) } : {}),
    submittedAt: now,
  };

  await reqRef.update({
    status: "payment_declared",
    paymentProof,
    updatedAt: now,
  });

  await db.collection(AUDIT_LOGS_COLLECTION).add({
    action: "subscription_payment_declared",
    sellerId,
    targetId: payload.requestId,
    transactionReference: paymentProof.transactionReference,
    timestamp: now,
  });

  safeLogger.info(`[SellerSubscriptions] Payment declared for request [${payload.requestId}] by seller [${sellerId}]`);
  return { ...reqData, id: reqSnap.id, status: "payment_declared", paymentProof, updatedAt: now };
}

export async function getSellerRequestHistory(sellerId: string): Promise<SubscriptionRequest[]> {
  const snap = await db
    .collection(REQUESTS_COLLECTION)
    .where("sellerId", "==", sellerId)
    .orderBy("createdAt", "desc")
    .limit(20)
    .get();

  return snap.docs.map((doc) => ({ ...(doc.data() as SubscriptionRequest), id: doc.id }));
}
