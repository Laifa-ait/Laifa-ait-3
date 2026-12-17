# Note d'Incident — HTTP 400 sur `POST /api/v1/analytics/track`

* **Statut :** Documenté uniquement (**non corrigé** dans le cadre de l'intégration Google Gemini DemoLab, conformément à la consigne de ne modifier aucune logique métier ni API).
* **Date d'audit :** 2026-12-06
* **Sévérité :** Moyenne (bruit réseau HTTP 400 systématique côté client ; aucun crash applicatif car le serveur répond proprement et le client intercepte l'erreur).

---

## Cause racine identifiée (lecture seule du code source)

Dans `src/domains/marketing/analytics.routes.ts` (lignes 13–34 et 93–96), la route `POST /api/v1/analytics/track` valide chaque événement avec `AnalyticsEventSchema.strict()`.

**Clés autorisées par `AnalyticsEventSchema.strict()` :**
`name`, `type`, `eventName`, `path`, `page`, `category`, `productId`, `sellerId`, `campaignId`, `sessionId`, `userId`, `clientTimestamp`, `metadata` (valeurs primitives uniquement : `string | number | boolean | null`).

Or **les deux appelants client actuels envoient des champs absents du schéma**, ce qui déclenche systématiquement le rejet `.strict()` et retourne `HTTP 400 { success: false, error: "Format d'événement analytics invalide." }` :

1. **`src/utils/performance.ts` (lignes 17–29)** envoie :
   * `{ type, name, url, data, timestamp }`
   * Champs rejetés par `.strict()` : `url` (le schéma attend `path` ou `page`), `data` (le schéma attend `metadata` à valeurs primitives), `timestamp` (le schéma attend `clientTimestamp`).
2. **`src/utils/analyticsEngine.ts` (lignes 31–37 et 67–74)** envoie :
   * `{ id, name, timestamp, metadata, userEmail }`
   * Champs rejetés par `.strict()` : `id`, `timestamp` (attendu `clientTimestamp`), `userEmail` (à noter : envoi d'un email utilisateur côté analytics, sujet PII à ne pas exposer inutilement), ainsi que d'éventuelles valeurs non primitives dans `metadata`.

---

## Piste de correction ultérieure (hors périmètre de cette tâche)

Lors d'une tâche dédiée, aligner les deux émetteurs client (`src/utils/performance.ts` et `src/utils/analyticsEngine.ts`) sur le contrat strict de `AnalyticsEventSchema` :
* Mapper `url` -> `path`, `timestamp` -> `clientTimestamp`, `data` -> `metadata` (valeurs numériques/primitives uniquement).
* Retirer `id` et `userEmail` du payload réseau envoyé à `/api/v1/analytics/track` (éviter toute fuite PII).
* Ajouter un test unitaire Vitest couvrant les deux payloads client contre `AnalyticsEventSchema`.
