# Protocole de première exécution en production (`cloudbuild.yaml`)

Ce runbook encadre la première exécution en production après la fusion de la pile PR1 → PR6 et **après validation du test sur staging** (`.cloudbuild/staging.yaml` sur `olmart-staging-e2e`).

> **Règle de sécurité sur l'affichage des variables d'environnement :** **ne jamais afficher ni coller la valeur d'une autre variable** en dehors de la liste blanche non secrète (`FIREBASE_DATABASE_ID`, `DEPLOYED_COMMIT_SHA`, `NODE_ENV`, `APP_CHECK_ENFORCE`, `APP_CHECK_MONITOR`, `ENFORCE_CANONICAL_DOMAIN`, `CANONICAL_DOMAIN`). En particulier, ne jamais exécuter `--format="yaml(...containers[0].env)"` sans filtre (risque d'exposer `FIREBASE_SERVICE_ACCOUNT_KEY` ou d'autres secrets en clair).
>
> **Test préalable de syntaxe `gcloud` :** les commandes `--flatten` / `--filter` / `--format` ci-dessous doivent être **testées en lecture seule sur le service `olmart-staging`** (projet `olmart-staging-e2e`, région `europe-west2`) avant le premier run prod pour valider leur comportement avec votre version de `gcloud`.

---

## 1. Prérequis : relever l'état servi AVANT déploiement (baseline)

Exécuter avant de lancer le trigger (aucun `exit` dans les blocs collables afin de ne jamais fermer un shell interactif) :

```bash
export PROD_PROJECT="original-micron-7sjh2"
export PROD_REGION="europe-west1"
export PROD_SERVICE="laifa-ait-git"
export PROD_TRIGGER_ID="7e88a7ea-0187-4d4f-b521-0f2bbaca0da6"

# 1a. Relever la révision actuellement servie, la répartition du trafic et l'image (sans env brut)
gcloud run services describe "${PROD_SERVICE}" \
  --project="${PROD_PROJECT}" \
  --region="${PROD_REGION}" \
  --format="yaml(status.latestReadyRevisionName,status.traffic,spec.template.spec.containers[0].image)"

# 1b. Lister les NOMS seuls des variables d'environnement de la révision actuelle
PREVIOUS_ENV_NAMES="$(gcloud run services describe "${PROD_SERVICE}" \
  --project="${PROD_PROJECT}" \
  --region="${PROD_REGION}" \
  --flatten="spec.template.spec.containers[0].env" \
  --format='value(spec.template.spec.containers[0].env.name)')"
echo "=== Baseline : NOMS des variables d'environnement (révision actuelle) ==="
printf '%s\n' "${PREVIOUS_ENV_NAMES}"

# 1c. Extraire UNIQUEMENT la liste blanche non secrète (à tester en lecture seule sur olmart-staging avant le premier run prod)
gcloud run services describe "${PROD_SERVICE}" \
  --project="${PROD_PROJECT}" \
  --region="${PROD_REGION}" \
  --flatten="spec.template.spec.containers[0].env" \
  --filter="spec.template.spec.containers[0].env.name:(FIREBASE_DATABASE_ID OR DEPLOYED_COMMIT_SHA OR NODE_ENV OR APP_CHECK_ENFORCE OR APP_CHECK_MONITOR OR ENFORCE_CANONICAL_DOMAIN OR CANONICAL_DOMAIN)" \
  --format='table(spec.template.spec.containers[0].env.name,spec.template.spec.containers[0].env.value)'

# 2. Enregistrer explicitement la révision de retour arrière et sa valeur de FIREBASE_DATABASE_ID (ou son absence)
export PREVIOUS_REVISION="$(gcloud run services describe "${PROD_SERVICE}" \
  --project="${PROD_PROJECT}" \
  --region="${PROD_REGION}" \
  --format='value(status.traffic[0].revisionName)')"
export PREVIOUS_FIREBASE_DATABASE_ID="$(gcloud run services describe "${PROD_SERVICE}" \
  --project="${PROD_PROJECT}" \
  --region="${PROD_REGION}" \
  --flatten="spec.template.spec.containers[0].env" \
  --filter="spec.template.spec.containers[0].env.name=FIREBASE_DATABASE_ID" \
  --format='value(spec.template.spec.containers[0].env.value)')"
echo "PREVIOUS_REVISION=${PREVIOUS_REVISION:-<ABSENTE>}"
echo "PREVIOUS_FIREBASE_DATABASE_ID=${PREVIOUS_FIREBASE_DATABASE_ID:-<ABSENTE>}"

# 3. Garde mécanique de pré-contrôle du trafic Cloud Run (drapeau PREFLIGHT_OK, sans exit dans le shell interactif)
if ./scripts/preflight-prod-traffic.sh \
  --project="${PROD_PROJECT}" \
  --region="${PROD_REGION}" \
  --service="${PROD_SERVICE}" && [[ -n "${PREVIOUS_REVISION}" ]]; then
  export PREFLIGHT_OK="true"
  echo "PREFLIGHT_OK=${PREFLIGHT_OK}"
else
  export PREFLIGHT_OK="false"
  echo "STOP — PREFLIGHT_OK=false : ne pas lancer le déploiement tant que le routage n'est pas rétabli." >&2
fi
```

Vérifier que `${PREVIOUS_REVISION}` est non vide, noter `${PREVIOUS_FIREBASE_DATABASE_ID}` (ou son absence) pour un éventuel rollback, et confirmer `PREFLIGHT_OK=true` (`100 %` sur une seule entrée `latestRevision=True`) avant de continuer. Ne jamais afficher ni coller la valeur d'une autre variable d'environnement.

---

## 2. Exécution hors heures de pointe et état du trigger

- Fenêtre recommandée : **hors heures de pointe** (ex. 02:00–05:00 heure d'Alger, UTC+1).
- **État unique retenu pour le trigger prod pendant toute la procédure : `désactivé` (`disabled=True`)**, afin qu'aucun push sur `main` ne déclenche de déploiement automatique tant que toutes les vérifications ne sont pas validées.
- Contrôler l'état du trigger avant le lancement :
  ```bash
  gcloud builds triggers describe "${PROD_TRIGGER_ID}" \
    --project="${PROD_PROJECT}" \
    --region="${PROD_REGION}" \
    --format='value(disabled)'
  ```
  Valeur attendue : `True`.
- Relever le SHA exact de `main` attendu :
  ```bash
  git fetch origin main
  export TARGET_SHA="$(git rev-parse origin/main)"
  echo "TARGET_SHA=${TARGET_SHA}"
  ```
- Lancer le build sur `main` (conditionné mécaniquement par `PREFLIGHT_OK=true`, sans `exit`) :
  ```bash
  if [[ "${PREFLIGHT_OK:-false}" != "true" ]]; then
    echo "STOP — PREFLIGHT_OK=${PREFLIGHT_OK:-<vide>} (attendu: true). Lancement du trigger bloqué." >&2
  else
    gcloud builds triggers run "${PROD_TRIGGER_ID}" \
      --project="${PROD_PROJECT}" \
      --region="${PROD_REGION}" \
      --branch="main"
  fi
  ```
  > **À vérifier avant le premier run :** vérifier sur votre projet GCP si `gcloud builds triggers run` est accepté lorsque le trigger est à `disabled=True` (selon la politique Cloud Build, cet appel peut être rejeté par `FAILED_PRECONDITION`). Si GCP refuse d'exécuter un trigger `disabled=True`, ne pas laisser le trigger actif sur push : soit activer le trigger uniquement le temps de lancer l'exécution manuelle puis le repasser immédiatement à `disabled=True`, soit basculer sa configuration en invocation manuelle sans événement push.
- Suivre les logs du build et vérifier dans les 3 étapes clés :
  1. `Resolve production build args` : `Resolved production Docker build config: projectId=original-micron-7sjh2 databaseId=ai-studio-217f6d79-c758-4e14-845d-737228cd3915 buildArgsCount=11`
  2. `Build` : `Building production image with project=original-micron-7sjh2, database=ai-studio-217f6d79-c758-4e14-845d-737228cd3915`
  3. `Deploy` : `Deploying production Cloud Run service laifa-ait-git with FIREBASE_DATABASE_ID=ai-studio-217f6d79-c758-4e14-845d-737228cd3915`

---

## 3. Vérifications immédiates sur la nouvelle révision

### Étape 1 — Révision, noms des variables d'environnement et liste blanche non secrète

Ne jamais afficher ni coller la valeur d'une autre variable d'environnement. Les commandes `--flatten` / `--filter` / `--format` ci-dessous doivent être testées en lecture seule sur le service `olmart-staging` avant le premier run prod.

```bash
# 1a. Révision et répartition du trafic (sans afficher containers[0].env complet)
gcloud run services describe "${PROD_SERVICE}" \
  --project="${PROD_PROJECT}" \
  --region="${PROD_REGION}" \
  --format="yaml(status.latestReadyRevisionName,status.traffic,spec.template.spec.containers[0].image)"

# 1b. Lister les NOMS seuls de toutes les variables d'environnement de la révision
ENV_NAMES="$(gcloud run services describe "${PROD_SERVICE}" \
  --project="${PROD_PROJECT}" \
  --region="${PROD_REGION}" \
  --flatten="spec.template.spec.containers[0].env" \
  --format='value(spec.template.spec.containers[0].env.name)')"
echo "=== NOMS des variables d'environnement déclarées sur la révision ==="
printf '%s\n' "${ENV_NAMES}"

# 1c. Extraire UNIQUEMENT les valeurs de la liste blanche non secrète
gcloud run services describe "${PROD_SERVICE}" \
  --project="${PROD_PROJECT}" \
  --region="${PROD_REGION}" \
  --flatten="spec.template.spec.containers[0].env" \
  --filter="spec.template.spec.containers[0].env.name:(FIREBASE_DATABASE_ID OR DEPLOYED_COMMIT_SHA OR NODE_ENV OR APP_CHECK_ENFORCE OR APP_CHECK_MONITOR OR ENFORCE_CANONICAL_DOMAIN OR CANONICAL_DOMAIN)" \
  --format='table(spec.template.spec.containers[0].env.name,spec.template.spec.containers[0].env.value)'

# 1d. Noter si FIREBASE_SERVICE_ACCOUNT_KEY est présente (condition du ping Firestore dans /api/v1/health/ready)
if printf '%s\n' "${ENV_NAMES}" | grep -qx 'FIREBASE_SERVICE_ACCOUNT_KEY'; then
  echo "INFO: FIREBASE_SERVICE_ACCOUNT_KEY présente -> /api/v1/health/ready pingue réellement Firestore."
else
  echo "ATTENTION: FIREBASE_SERVICE_ACCOUNT_KEY absente (mode ADC) -> /api/v1/health/ready renvoie \"firebase\":\"ok\" SANS lire Firestore."
fi
```

Valeurs attendues sur la nouvelle révision :
- `FIREBASE_DATABASE_ID`: `ai-studio-217f6d79-c758-4e14-845d-737228cd3915`
- `DEPLOYED_COMMIT_SHA`: identique à `${TARGET_SHA}`
- `CSRF_SECRET`: présente dans `ENV_NAMES` (mappée depuis Secret Manager `CSRF_SECRET:latest` — ne jamais afficher sa valeur)
- Relever également dans la table `1c` les valeurs de `NODE_ENV`, `APP_CHECK_ENFORCE`, `APP_CHECK_MONITOR`, `ENFORCE_CANONICAL_DOMAIN` et `CANONICAL_DOMAIN`.

> **Limite critique de `/api/v1/health/ready` (`src/domains/health/health.routes.ts`, lignes 51–56) :** le ping `db.collection("_health").doc("probe").get()` n'est exécuté **que** si `FIREBASE_SERVICE_ACCOUNT_KEY` ou `FIRESTORE_EMULATOR_HOST` est définie. En mode ADC sur Cloud Run sans `FIREBASE_SERVICE_ACCOUNT_KEY`, `"firebase": "ok"` **ne prouve pas** que la base Firestore a été lue ; il ne vaut preuve de lecture Firestore **que si `FIREBASE_SERVICE_ACCOUNT_KEY` est présente**. La garde de chemin de données de l'étape 3 ci-dessous est donc **obligatoire dans tous les cas**.

### Étape 2 — Sondes `/api/v1/health/live` et `/api/v1/health/ready`

```bash
PROD_URL="$(gcloud run services describe "${PROD_SERVICE}" \
  --project="${PROD_PROJECT}" \
  --region="${PROD_REGION}" \
  --format='value(status.url)')"

curl -fsS "${PROD_URL}/api/v1/health/live"
echo ""

READY_JSON="$(curl -fsS "${PROD_URL}/api/v1/health/ready")"
echo "${READY_JSON}"
echo "${READY_JSON}" | jq -e --arg sha "${TARGET_SHA}" \
  '.status == "ready" and .firebase == "ok" and .frontend == "ok" and .commit == $sha' >/dev/null \
  && echo "PASS: /api/v1/health/ready cohérent avec TARGET_SHA=${TARGET_SHA}"
```

### Étape 3 — Garde bloquante de chemin de données Firestore (`GET /api/v1/products?limit=1`)

Route vérifiée dans le code : `GET /api/v1/products` (`src/domains/product/controllers/productCatalog.controller.ts`, lignes 121–363).
- Route publique en lecture seule (`GET` exempté de `csrfProtection`, pas de `authenticateToken`).
- Lit réellement Firestore (`db.collection("products").where("status", "==", "active")...`) et renvoie HTTP `500` en cas d'erreur Firestore.
- Forme exacte de la réponse JSON (lignes 355–357) : `{"products": [ { "id": "...", ... } ]}` (objet racine contenant le tableau `products`, sans enveloppe `data`).
- Middlewares globaux à prendre en compte (`app.ts`, lignes 107 et 131) :
  - `preventDirectCloudRunAccess` (`src/middlewares/security.ts`, lignes 87–122) : si `ENFORCE_CANONICAL_DOMAIN=true` et `CANONICAL_DOMAIN` est définie, l'URL brute `*.run.app` renvoie HTTP `403` sur `/api/v1/products`. Utiliser `https://${CANONICAL_DOMAIN}` comme `DATA_BASE_URL`.
  - `appCheckMiddleware` (`src/middlewares/appCheck.ts`, lignes 30–64) : monté sur tout `/api/v1` ; aucun endpoint de lecture Firestore n'est dans `APP_CHECK_BYPASS_PATHS` (et `/sitemap.xml` hors `/api/v1` capture les erreurs Firestore en renvoyant tout de même HTTP `200`). Si `APP_CHECK_ENFORCE=true`, un `curl` sans en-tête `X-Firebase-AppCheck` reçoit HTTP `401`.

**Cas A — `APP_CHECK_ENFORCE` absente ou différente de `"true"` (garde `curl` bloquante) :**

> **Note sur le cache mémoire (600 s) :** `/api/v1/products?limit=1` est mis en cache en mémoire **600 s** par instance (`src/domains/product/controllers/productCatalog.controller.ts`, lignes 178–181 et 356 : `cache.set(cacheKey, responseData, 600)`). **Seule la première exécution sur une instance neuve prouve une lecture Firestore.** Ne pas relancer cette garde sur une instance déjà chaude en comptant dessus pour prouver une nouvelle lecture Firestore.

```bash
# Utiliser https://<CANONICAL_DOMAIN> (ex. https://olmart.dz) si ENFORCE_CANONICAL_DOMAIN=true, sinon ${PROD_URL}
export DATA_BASE_URL="${PROD_URL}"
# Si ENFORCE_CANONICAL_DOMAIN=true, décommenter et adapter :
# export DATA_BASE_URL="https://olmart.dz"

PRODUCTS_JSON="$(curl -fsS "${DATA_BASE_URL}/api/v1/products?limit=1")"
echo "${PRODUCTS_JSON}" | jq -e \
  '(.products | type == "array") and (.products | length >= 1) and (.products[0].id | type == "string" and length > 0)' >/dev/null \
  && echo "PASS: garde chemin de données Firestore OK sur GET /api/v1/products?limit=1"
```

**Cas B — `APP_CHECK_ENFORCE=true` sur la révision (vérification navigateur obligatoire et bloquante) :**
Aucun endpoint public de lecture Firestore ne peut être sondé en fail-closed par simple `curl` sans jeton App Check valide. La garde devient une **vérification navigateur obligatoire** :
1. Ouvrir `https://<CANONICAL_DOMAIN>/` dans un navigateur en navigation privée avec DevTools → onglet Réseau ouvert.
2. Vérifier que la requête `GET /api/v1/products` (ou `/api/v1/products?...`) retourne HTTP `200` avec une réponse JSON `{"products": [...]}` non vide (au moins un produit réel avec un `id` non vide) et zéro erreur `401` / `500`.
3. Vérifier visuellement le chargement effectif du catalogue sur `/` et l'absence d'erreurs Firestore `NOT_FOUND` / `PERMISSION_DENIED` dans Cloud Logging pendant 10 minutes.

---

## 4. Critères précis de retour arrière (rollback) et procédure exacte

Déclencher **immédiatement** le rollback si l'un des critères suivants est observé :
1. `FIREBASE_DATABASE_ID` sur la nouvelle révision est vide ou différent de `ai-studio-217f6d79-c758-4e14-845d-737228cd3915`.
2. `DEPLOYED_COMMIT_SHA` est absent ou différent de `${TARGET_SHA}`.
3. `/api/v1/health/ready` ne retourne pas HTTP `200` avec `"status":"ready"`, `"firebase":"ok"`, `"frontend":"ok"` et `"commit":"<TARGET_SHA>"` dans les **60 secondes** suivant la bascule (rappel : `"firebase":"ok"` ne vaut preuve de lecture Firestore que si `FIREBASE_SERVICE_ACCOUNT_KEY` est présente).
4. **Échec de la garde de chemin de données Firestore (section 3, étape 3)** : `curl -fsS "${DATA_BASE_URL}/api/v1/products?limit=1" | jq -e '(.products | type == "array") and (.products | length >= 1) and (.products[0].id | type == "string" and length > 0)'` échoue (code HTTP ≠ 200, erreur 500, ou tableau `products` vide), **ou**, si `APP_CHECK_ENFORCE=true`, échec de la vérification navigateur obligatoire (`GET /api/v1/products` ≠ HTTP `200` ou `products` vide).
5. Apparition d'erreurs HTTP `5xx` sur `/` ou `/api/v1/products`, ou d'erreurs Firestore `NOT_FOUND` / `PERMISSION_DENIED` dans Cloud Logging dans les **10 minutes** suivant le déploiement.

### Vérification préalable au rollback : `FIREBASE_DATABASE_ID` de `PREVIOUS_REVISION`

**Avant** de rebasculer le trafic sur `${PREVIOUS_REVISION}`, comparer `${PREVIOUS_FIREBASE_DATABASE_ID}` (relevée en section 1, étape 2) à `ai-studio-217f6d79-c758-4e14-845d-737228cd3915` :
- **Si `PREVIOUS_FIREBASE_DATABASE_ID` vaut `ai-studio-217f6d79-c758-4e14-845d-737228cd3915` :** le rollback direct vers `${PREVIOUS_REVISION}` est sûr.
- **Si `PREVIOUS_FIREBASE_DATABASE_ID` est absente (vide) :** ne pas supposer automatiquement que la révision pointait sur la bonne base. Vérifier dans les logs Cloud Logging de `${PREVIOUS_REVISION}` avant le déploiement qu'elle se connectait bien à la base nommée `ai-studio-217f6d79-c758-4e14-845d-737228cd3915` (par ex. via défaut embarqué avant PR1) et **non** à `(default)` ; si confirmé, exécuter le rollback puis vérifier immédiatement la garde de lecture catalogue (`/api/v1/products?limit=1` ou navigateur si `APP_CHECK_ENFORCE=true`). Si la révision précédente n'a pas de preuve de connexion à `ai-studio-217f6d79-c758-4e14-845d-737228cd3915`, ne pas rebasculer dessus sans corriger sa configuration (voir cas suivant).
- **Si `PREVIOUS_FIREBASE_DATABASE_ID` diffère de `ai-studio-217f6d79-c758-4e14-845d-737228cd3915` (ex. `(default)` ou autre identifiant) :** **STOP — ne pas rebasculer le trafic sur `${PREVIOUS_REVISION}`** (risque d'écritures/commandes sur la mauvaise base). À la place :
  1. Lister les révisions récentes (`gcloud run revisions list --service="${PROD_SERVICE}" --project="${PROD_PROJECT}" --region="${PROD_REGION}"`) pour retrouver la dernière révision connue pointant sur `ai-studio-217f6d79-c758-4e14-845d-737228cd3915`, **ou**
  2. Déployer une révision corrective explicite portant `FIREBASE_DATABASE_ID=ai-studio-217f6d79-c758-4e14-845d-737228cd3915` (via `gcloud run services update "${PROD_SERVICE}" --project="${PROD_PROJECT}" --region="${PROD_REGION}" --update-env-vars="FIREBASE_DATABASE_ID=ai-studio-217f6d79-c758-4e14-845d-737228cd3915"` sur l'image saine connue) et vérifier la garde de chemin de données avant de laisser le service ouvert.

### Commande exacte de rollback (rebasculer 100 % du trafic sur `${PREVIOUS_REVISION}`)
```bash
echo "Vérification baseline avant rollback : PREVIOUS_REVISION=${PREVIOUS_REVISION:-<ABSENTE>}, PREVIOUS_FIREBASE_DATABASE_ID=${PREVIOUS_FIREBASE_DATABASE_ID:-<ABSENTE>}"

gcloud run services update-traffic "${PROD_SERVICE}" \
  --project="${PROD_PROJECT}" \
  --region="${PROD_REGION}" \
  --to-revisions="${PREVIOUS_REVISION}=100"

# Vérifier que 100 % du trafic pointe à nouveau sur PREVIOUS_REVISION
gcloud run services describe "${PROD_SERVICE}" \
  --project="${PROD_PROJECT}" \
  --region="${PROD_REGION}" \
  --format="yaml(status.traffic)"

curl -fsS "${PROD_URL}/api/v1/health/ready"
```

### Piège Cloud Run après un rollback (`--to-revisions` fige le trafic)

**ATTENTION :** `gcloud run services update-traffic --to-revisions="${PREVIOUS_REVISION}=100"` bascule le routage en mode `latestRevision: false` et **fige 100 % du trafic sur `${PREVIOUS_REVISION}`**.

Conséquence critique : tous les déploiements suivants créeront bien de nouvelles révisions dans Cloud Run et afficheront un build **vert** dans Cloud Build, mais **aucune de ces nouvelles révisions ne recevra de trafic** (0 %) tant que le routage reste figé sur `${PREVIOUS_REVISION}`.

### Règle de blocage et de réactivation du trigger prod après rollback

**Le trigger Cloud Build de production (`7e88a7ea-0187-4d4f-b521-0f2bbaca0da6`) DOIT rester `désactivé` (`disabled=True`)** — vérifiable par `gcloud builds triggers describe "${PROD_TRIGGER_ID}" --project="${PROD_PROJECT}" --region="${PROD_REGION}" --format='value(disabled)'` → `True` — tant que les 4 conditions suivantes ne sont pas toutes vérifiées :
1. le correctif a été déployé sur une nouvelle révision prête,
2. le routage a été explicitement rétabli vers la dernière révision (`--to-latest`, avec `latestRevision: true` et `percent: 100`),
3. `/api/v1/health/ready` renvoie HTTP `200` avec `"status":"ready"`, `"firebase":"ok"`, `"frontend":"ok"` **et** `"commit":"<FIX_COMMIT_SHA>"` égal au SHA exact attendu (en rappelant que `"firebase":"ok"` ne prouve la lecture Firestore que si `FIREBASE_SERVICE_ACCOUNT_KEY` est présente), **et**
4. **la garde de chemin de données Firestore a réussi** : `curl -fsS "${DATA_BASE_URL}/api/v1/products?limit=1" | jq -e '(.products | type == "array") and (.products | length >= 1) and (.products[0].id | type == "string" and length > 0)'` passe (ou, si `APP_CHECK_ENFORCE=true`, la vérification navigateur obligatoire sur `GET /api/v1/products` → HTTP `200` + `products` non vide est confirmée).

### Procédure exacte pour rétablir le routage vers la dernière révision après un rollback

Une fois le correctif fusionné sur `main` et déployé sur une nouvelle révision prête (ne jamais afficher ni coller la valeur d'une autre variable d'environnement ; tester les options `--flatten` / `--filter` / `--format` en lecture seule sur `olmart-staging` avant le premier run prod) :

```bash
# 0. Synchroniser origin/main et relever le SHA exact du correctif attendu
git fetch origin main
export FIX_COMMIT_SHA="$(git rev-parse origin/main)"
echo "FIX_COMMIT_SHA=${FIX_COMMIT_SHA}"

# 1a. Confirmer la nouvelle révision prête et la répartition du trafic (sans afficher containers[0].env complet)
gcloud run services describe "${PROD_SERVICE}" \
  --project="${PROD_PROJECT}" \
  --region="${PROD_REGION}" \
  --format="yaml(status.latestReadyRevisionName,status.traffic,spec.template.spec.containers[0].image)"

# 1b. Lister les NOMS seuls des variables d'environnement de la nouvelle révision
FIX_ENV_NAMES="$(gcloud run services describe "${PROD_SERVICE}" \
  --project="${PROD_PROJECT}" \
  --region="${PROD_REGION}" \
  --flatten="spec.template.spec.containers[0].env" \
  --format='value(spec.template.spec.containers[0].env.name)')"
echo "=== NOMS des variables d'environnement (nouvelle révision) ==="
printf '%s\n' "${FIX_ENV_NAMES}"

# 1c. Extraire UNIQUEMENT les valeurs de la liste blanche non secrète
gcloud run services describe "${PROD_SERVICE}" \
  --project="${PROD_PROJECT}" \
  --region="${PROD_REGION}" \
  --flatten="spec.template.spec.containers[0].env" \
  --filter="spec.template.spec.containers[0].env.name:(FIREBASE_DATABASE_ID OR DEPLOYED_COMMIT_SHA OR NODE_ENV OR APP_CHECK_ENFORCE OR APP_CHECK_MONITOR OR ENFORCE_CANONICAL_DOMAIN OR CANONICAL_DOMAIN)" \
  --format='table(spec.template.spec.containers[0].env.name,spec.template.spec.containers[0].env.value)'

# 2. Rétablir le routage automatique à 100 % vers la dernière révision (latestRevision: true)
gcloud run services update-traffic "${PROD_SERVICE}" \
  --project="${PROD_PROJECT}" \
  --region="${PROD_REGION}" \
  --to-latest

# 3. Vérifier que status.traffic indique bien latestRevision: true et percent: 100
./scripts/preflight-prod-traffic.sh \
  --project="${PROD_PROJECT}" \
  --region="${PROD_REGION}" \
  --service="${PROD_SERVICE}"

# 4a. Vérifier /api/v1/health/ready (commit == FIX_COMMIT_SHA)
PROD_URL="$(gcloud run services describe "${PROD_SERVICE}" \
  --project="${PROD_PROJECT}" \
  --region="${PROD_REGION}" \
  --format='value(status.url)')"
READY_JSON="$(curl -fsS "${PROD_URL}/api/v1/health/ready")"
echo "${READY_JSON}"
echo "${READY_JSON}" | jq -e --arg sha "${FIX_COMMIT_SHA}" \
  '.status == "ready" and .firebase == "ok" and .frontend == "ok" and .commit == $sha' >/dev/null \
  && echo "PASS: /api/v1/health/ready cohérent avec FIX_COMMIT_SHA=${FIX_COMMIT_SHA}"

# 4b. Garde bloquante de chemin de données Firestore (si APP_CHECK_ENFORCE != true)
# Adapter DATA_BASE_URL="https://olmart.dz" si ENFORCE_CANONICAL_DOMAIN=true
export DATA_BASE_URL="${DATA_BASE_URL:-${PROD_URL}}"
curl -fsS "${DATA_BASE_URL}/api/v1/products?limit=1" \
  | jq -e '(.products | type == "array") and (.products | length >= 1) and (.products[0].id | type == "string" and length > 0)' >/dev/null \
  && echo "PASS: lecture Firestore confirmée sur GET /api/v1/products?limit=1"
```

Si `APP_CHECK_ENFORCE=true`, exécuter en complément la vérification navigateur obligatoire décrite en section 3, étape 3 (Cas B).

Ne réactiver le trigger prod (`disabled=False`) qu'après confirmation conjointe de `scripts/preflight-prod-traffic.sh` (`PASS`), de l'étape `4a` (`/api/v1/health/ready` avec `commit == FIX_COMMIT_SHA`) **et** de l'étape `4b` (garde de chemin de données Firestore sur `/api/v1/products`).

---

## 5. Ce que le test staging (`.cloudbuild/staging.yaml`) ne couvre PAS du `cloudbuild.yaml` de production

Le test staging valide le mécanisme `resolve-docker-build-args.mjs` + échappement `$$` + `mapfile` + `docker build` + démarrage Cloud Run, mais **ne couvre pas** :
1. **`substitutionOption: ALLOW_LOOSE` et les substitutions injectées par le trigger prod** (`_AR_HOSTNAME`, `_AR_PROJECT_ID`, `_AR_REPOSITORY`, `_SERVICE_NAME`, `_DEPLOY_REGION`, `_TRIGGER_ID`, `REPO_NAME`, `$LOCATION`, `$BUILD_ID`).
2. **`options.requestedVerifyOption: VERIFIED`** (attestation de provenance SLSA absente de `.cloudbuild/staging.yaml`).
3. **`gcloud run services update`** (utilisé en prod, qui conserve les autres env vars / réglages déjà présents sur `laifa-ait-git`) vs **`gcloud run deploy`** (utilisé en staging).
4. **Les labels de déploiement prod** (`managed-by=gcp-cloud-build-deploy-cloud-run`, `gcb-trigger-id`, `gcb-trigger-region`, `commit-sha`, `gcb-build-id`).
5. **L'environnement GCP de production** : permissions IAM du compte de service Cloud Build dans `original-micron-7sjh2`, dépôt Artifact Registry `europe-west1`, secret `CSRF_SECRET:latest` de prod, et connexion réelle à la base Firestore nommée `ai-studio-217f6d79-c758-4e14-845d-737228cd3915` (vs `(default)` en staging).
