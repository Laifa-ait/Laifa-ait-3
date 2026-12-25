import { db } from "../../../config/firebase-admin";
import { SubscriptionPlan } from "../../seller/subscription.types";

export const PLANS_COLLECTION = "subscription_plans";
export const AUDIT_LOGS_COLLECTION = "audit_logs";

export const DEFAULT_PLANS: Omit<SubscriptionPlan, "createdAt" | "updatedAt">[] = [
  {
    id: "plan_studio_mensuel",
    name: "Studio Mensuel",
    description: "Personnalisez votre boutique avec le Studio et publiez-la pendant 30 jours.",
    price: 2900,
    currency: "DZD",
    durationDays: 30,
    features: [
      "studio_publish",
      "custom_pages",
      "custom_sections",
      "analytics_advanced"
    ],
    limits: {
      maxPages: 10,
      maxCustomSections: 30,
      customDomainAllowed: false,
      tiktokAdsAllowed: true,
      analyticsAdvanced: true
    },
    isPopular: false,
    isActive: true
  },
  {
    id: "plan_studio_annuel",
    name: "Studio Annuel",
    description: "Accès complet au Studio Olmart et publication illimitée de votre boutique pendant 12 mois.",
    price: 24900,
    currency: "DZD",
    durationDays: 365,
    features: [
      "studio_publish",
      "custom_pages",
      "custom_sections",
      "custom_domain",
      "tiktok_ads",
      "analytics_advanced"
    ],
    limits: {
      maxPages: 25,
      maxCustomSections: 60,
      customDomainAllowed: true,
      tiktokAdsAllowed: true,
      analyticsAdvanced: true
    },
    badge: "Économisez 28%",
    isPopular: true,
    isActive: true
  }
];

export async function listAllPlans(): Promise<SubscriptionPlan[]> {
  const snapshot = await db.collection(PLANS_COLLECTION).limit(50).get();
  if (snapshot.empty) {
    const now = new Date().toISOString();
    const batch = db.batch();
    for (const p of DEFAULT_PLANS) {
      const ref = db.collection(PLANS_COLLECTION).doc(p.id);
      batch.set(ref, { ...p, createdAt: now, updatedAt: now });
    }
    await batch.commit();
    return DEFAULT_PLANS.map((p) => ({ ...p, createdAt: now, updatedAt: now }));
  }
  return snapshot.docs.map((d) => ({ ...(d.data() as SubscriptionPlan), id: d.id }));
}

export async function upsertPlan(
  planId: string,
  data: Partial<SubscriptionPlan>,
  adminId: string
): Promise<SubscriptionPlan> {
  const now = new Date().toISOString();
  const ref = db.collection(PLANS_COLLECTION).doc(planId);
  const existing = await ref.get();
  const payload = {
    ...data,
    id: planId,
    updatedAt: now,
    ...(existing.exists ? {} : { createdAt: now })
  };
  await ref.set(payload, { merge: true });
  await db.collection(AUDIT_LOGS_COLLECTION).add({
    action: existing.exists ? "subscription_plan_updated" : "subscription_plan_created",
    adminId,
    targetId: planId,
    timestamp: now
  });
  const updated = await ref.get();
  return { ...(updated.data() as SubscriptionPlan), id: updated.id };
}
