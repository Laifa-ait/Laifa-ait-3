# Note d'Incident — HTTP 400 sur `POST /api/v1/analytics/track`

* **Statut :** **Résolu** (`2026-12-18`) — les deux émetteurs client ont été alignés sur `AnalyticsEventSchema.strict()` sans relâcher la validation serveur ni fuiter de PII (`userEmail`, `id`).
* **Date d'audit :** 2026-12-06
* **Date de résolution :** 2026-12-18
* **Sévérité :** Moyenne (bruit réseau HTTP 400 systématique côté client et exposition `userEmail` éliminés).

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

## Correction appliquée (`2026-12-18`)

* **`src/domains/marketing/analytics.routes.ts` :** Export de `AnalyticsEventSchema` (validation `.strict()` inchangée côté serveur).
* **`src/utils/performance.ts` :** Extraction de `buildPerformanceAnalyticsEvent()` envoyant uniquement `{ type, name, path, clientTimestamp, metadata }` (métriques entières finies uniquement, header `X-Requested-With: XMLHttpRequest`).
* **`src/utils/analyticsEngine.ts` :** Extraction de `sanitizeAnalyticsMetadata()` et `toServerAnalyticsPayload()` — `userEmail` et `id` restent strictement locaux (`localStorage` pour le tableau admin existant) et ne sont **jamais** transmis sur le réseau.
* **`src/tests/analyticsTrackContract.test.ts` :** Tests unitaires + HTTP (`supertest`) vérifiant les deux payloads contre `AnalyticsEventSchema` et confirmant que tout ancien payload contenant `userEmail` / `id` / `timestamp` continue d'être rejeté en `HTTP 400`.
