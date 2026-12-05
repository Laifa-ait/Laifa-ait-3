# Protocole de première exécution en production (`cloudbuild.yaml`)

Ce runbook encadre la première exécution en production après la fusion de la pile PR1 → PR6 et **après validation du test sur staging** (`.cloudbuild/staging.yaml` sur `olmart-staging-e2e`).

---

## 1. Prérequis : relever l'état servi AVANT déploiement

Exécuter avant de lancer le trigger (aucun `exit` direct dans les blocs collables afin de ne jamais fermer un shell interactif) :

```bash
export PROD_PROJECT="original-micron-7sjh2"
export PROD_REGION="europe-west1"
export PROD_SERVICE="laifa-ait-git"
export PROD_TRIGGER_ID="7e88a7ea-0187-4d4f-b521-0f2bbaca0da6"

# 1. Relever la révision actuellement servie et la répartition du trafic
gcloud run services describe "${PROD_SERVICE}" \
  --project="${PROD_PROJECT}" \
  --region="${PROD_REGION}" \
  --format="yaml(status.latestReadyRevisionName,status.traffic,spec.template.spec.containers[0].image,spec.template.spec.containers[0].env)"

# 2. Enregistrer explicitement la révision de retour arrière
export PREVIOUS_REVISION="$(gcloud run services describe "${PROD_SERVICE}" \
  --project="${PROD_PROJECT}" \
  --region="${PROD_REGION}" \
  --format='value(status.traffic[0].revisionName)')"
echo "PREVIOUS_REVISION=${PREVIOUS_REVISION}"

# 3. Exécuter le pré-contrôle de routage via scripts/preflight-prod-traffic.sh (sous-processus : ne ferme pas le shell)
if bash scripts/preflight-prod-traffic.sh && [[ -n "${PREVIOUS_REVISION}" ]]; then
  export PREFLIGHT_OK="true"
  echo "PREFLIGHT_OK=${PREFLIGHT_OK}"
else
  export PREFLIGHT_OK="false"
  echo "STOP — PREFLIGHT_OK=false : NE PAS CONTINUER vers l'étape 2 tant que le routage n'est pas rétabli." >&2
fi
```

Vérifier que `${PREVIOUS_REVISION}` est non vide **et** que `PREFLIGHT_OK=true` (`100 %` du trafic sur une seule entrée `latestRevision=True`) avant de continuer.

---

## 2. Exécution manuelle hors heures de pointe

- Fenêtre recommandée : **hors heures de pointe** (ex. 02:00–05:00 heure d'Alger, UTC+1).
- **État choisi pour le trigger Cloud Build de production (`7e88a7ea-0187-4d4f-b521-0f2bbaca0da6`) : `disabled: true` (trigger désactivé)** pendant toute la fusion de la pile et la validation initiale, afin qu'aucun push sur `main` ne déclenche de déploiement automatique.
  - Commande de contrôle de l'état du trigger :
    ```bash
    gcloud builds triggers describe "${PROD_TRIGGER_ID}" \
      --project="${PROD_PROJECT}" \
      --region="${PROD_REGION}" \
      --format='value(disabled)'
    ```
    Valeur attendue avant le premier run : `True` (trigger désactivé).
  - **Cohérence avec `gcloud builds triggers run` (à vérifier avant le premier run) :** selon le comportement de l'API Cloud Build sur un trigger avec `disabled=True`, vérifier avant la fenêtre de déploiement si `gcloud builds triggers run` accepte l'exécution manuelle d'un trigger désactivé ou s'il faut l'activer temporairement le temps d'exécuter `gcloud builds triggers run` (ou basculer le trigger sur invocation manuelle sans filtre push) puis le remettre immédiatement à `disabled=True` (`gcloud builds triggers describe ... --format='value(disabled)'` → `True`).
- Relever le SHA exact de `main` attendu et lancer le build uniquement si `PREFLIGHT_OK=true` :
  ```bash
  git fetch origin main
  export TARGET_SHA="$(git rev-parse origin/main)"
  echo "TARGET_SHA=${TARGET_SHA}"

  if [[ "${PREFLIGHT_OK:-false}" != "true" ]]; then
    echo "STOP — PREFLIGHT_OK n'est pas 'true' (actuel: ${PREFLIGHT_OK:-<vide>}). Déploiement annulé." >&2
  else
    gcloud builds triggers run "${PROD_TRIGGER_ID}" \
      --project="${PROD_PROJECT}" \
      --region="${PROD_REGION}" \
      --branch="main"
  fi
  ```
- Suivre les logs du build et vérifier dans les 3 étapes clés :
  1. `Resolve production build args` : `Resolved production Docker build config: projectId=original-micron-7sjh2 databaseId=ai-studio-217f6d79-c758-4e14-845d-737228cd3915 buildArgsCount=11`
  2. `Build` : `Building production image with project=original-micron-7sjh2, database=ai-studio-217f6d79-c758-4e14-845d-737228cd3915`
  3. `Deploy` : `Deploying production Cloud Run service laifa-ait-git with FIREBASE_DATABASE_ID=ai-studio-217f6d79-c758-4e14-845d-737228cd3915`

---

## 3. Vérifications immédiates sur la nouvelle révision

```bash
# 1. Vérifier la nouvelle révision, ses variables d'environnement et lister explicitement les NOMS des variables
gcloud run services describe "${PROD_SERVICE}" \
  --project="${PROD_PROJECT}" \
  --region="${PROD_REGION}" \
  --format="yaml(status.latestReadyRevisionName,status.traffic,spec.template.spec.containers[0].env)"

ENV_NAMES="$(gcloud run services describe "${PROD_SERVICE}" \
  --project="${PROD_PROJECT}" \
  --region="${PROD_REGION}" \
  --flatten="spec.template.spec.containers[0].env" \
  --format='value(spec.template.spec.containers[0].env.name)')"
echo "Variables d'environnement configurées sur la révision :"
echo "${ENV_NAMES}"

if printf '%s\n' "${ENV_NAMES}" | grep -qx "FIREBASE_SERVICE_ACCOUNT_KEY"; then
  echo "INFO: FIREBASE_SERVICE_ACCOUNT_KEY est présente -> /api/v1/health/ready exécute réellement le ping Firestore."
else
  echo "ATTENTION: FIREBASE_SERVICE_ACCOUNT_KEY est ABSENTE (mode ADC Cloud Run) -> /api/v1/health/ready renvoie 'firebase':'ok' SANS lire Firestore."
fi
```

Valeurs attendues sur la nouvelle révision :
- `FIREBASE_DATABASE_ID`: `ai-studio-217f6d79-c758-4e14-845d-737228cd3915`
- `DEPLOYED_COMMIT_SHA`: identique à `${TARGET_SHA}`
- `CSRF_SECRET`: mappé depuis Secret Manager (`CSRF_SECRET:latest`)

> **Important — Portée réelle de `"firebase": "ok"` sur `/api/v1/health/ready` (`src/domains/health/health.routes.ts`, `checkReadiness`, lignes 51–56) :**
> Le ping Firestore (`db.collection("_health").doc("probe").get()`) ne s'exécute que si `FIREBASE_SERVICE_ACCOUNT_KEY` ou `FIRESTORE_EMULATOR_HOST` est défini. Sur Cloud Run utilisant ADC (Application Default Credentials) sans `FIREBASE_SERVICE_ACCOUNT_KEY`, `/api/v1/health/ready` renvoie `"firebase": "ok"` dès que le SDK Admin est initialisé en mémoire, **sans avoir effectué aucune lecture Firestore**. `"firebase": "ok"` ne vaut donc preuve de connexion Firestore **que si `FIREBASE_SERVICE_ACCOUNT_KEY` est présente** dans `ENV_NAMES`. Dans tous les cas, la **garde de chemin de données** ci-dessous (étape 3) est obligatoire.

```bash
# 2. Vérifier les sondes HTTP live et ready
PROD_URL="$(gcloud run services describe "${PROD_SERVICE}" \
  --project="${PROD_PROJECT}" \
  --region="${PROD_REGION}" \
  --format='value(status.url)')"

curl -sS -i "${PROD_URL}/api/v1/health/live"
echo ""
READY_JSON="$(curl -fsS "${PROD_URL}/api/v1/health/ready")"
echo "${READY_JSON}"
echo "${READY_JSON}" | jq -e --arg sha "${TARGET_SHA}" \
  '.status == "ready" and .firebase == "ok" and .frontend == "ok" and .commit == $sha'
```

### 3. Garde bloquante de chemin de données (lecture réelle Firestore sur `/api/v1/products?limit=1`)

Vérification dans le code (`app.ts` lignes 107–134, `src/middlewares/appCheck.ts` ligne 32, `src/domains/product/controllers/productCatalog.controller.ts` ligne 121) :
- Route publique `GET /api/v1/products?limit=1` : lit la collection Firestore `products` (`where("status", "==", "active")`) et renvoie le schéma JSON exact `{"products": [...]}` (ou HTTP `500` `{"error": "Une erreur interne est survenue."}` si la lecture Firestore échoue).
- Absence de blocage `curl` par défaut : `csrfProtection` laisse passer `GET` ; `optionalAuthenticateToken` n'exige aucun jeton ; `appCheckMiddleware` ne bloque que si `APP_CHECK_ENFORCE=true`.
- Cas `ENFORCE_CANONICAL_DOMAIN=true` : `preventDirectCloudRunAccess` exige l'hôte canonique (`https://olmart.dz`) sur `/api/v1/*` hors `/api/v1/health*` ; interroger alors `DATA_BASE_URL="https://olmart.dz"` (ou passer `-H "Host: olmart.dz"`).
- Cas `APP_CHECK_ENFORCE=true` : `appCheckMiddleware` renvoie HTTP `401` aux appels `curl` sans en-tête `X-Firebase-AppCheck` ; dans ce cas uniquement, la vérification par navigateur réel sur `https://olmart.dz` (ouverture de `/` + inspection DevTools Network confirmant `GET /api/v1/products` HTTP `200` avec `products.length > 0`) est **obligatoire** en complément.

```bash
# 3. Garde bloquante de lecture réelle Firestore (collection products dans ai-studio-217f6d79-...)
if printf '%s\n' "${ENV_NAMES}" | grep -qx "ENFORCE_CANONICAL_DOMAIN"; then
  DATA_BASE_URL="https://olmart.dz"
else
  DATA_BASE_URL="${PROD_URL}"
fi

PRODUCTS_JSON="$(curl -fsS "${DATA_BASE_URL}/api/v1/products?limit=1")"
echo "${PRODUCTS_JSON}" | jq -e '(.products | type == "array") and ((.products | length) > 0) and (.products[0].id | type == "string")'
```

Vérifier également pendant 10 minutes dans Cloud Logging l'absence d'erreurs 5xx, `NOT_FOUND` ou `PERMISSION_DENIED` Firestore, et le chargement réel de `/` et `/api/v1/products`.

---

## 4. Critères précis de retour arrière (rollback) et procédure exacte

Déclencher **immédiatement** le rollback si l'un des critères suivants est observé :
1. `FIREBASE_DATABASE_ID` sur la nouvelle révision est vide ou différent de `ai-studio-217f6d79-c758-4e14-845d-737228cd3915`.
2. `DEPLOYED_COMMIT_SHA` est absent ou différent de `${TARGET_SHA}`.
3. `/api/v1/health/ready` ne retourne pas HTTP `200` avec `"status":"ready"`, `"firebase":"ok"`, `"frontend":"ok"` et `"commit":"<TARGET_SHA>"` dans les **60 secondes** suivant la bascule (rappel : `"firebase":"ok"` ne prouve la lecture Firestore que si `FIREBASE_SERVICE_ACCOUNT_KEY` est présente sur la révision).
4. **Échec de la garde de chemin de données Firestore :** `curl -fsS "${DATA_BASE_URL}/api/v1/products?limit=1" | jq -e '(.products | type == "array") and ((.products | length) > 0) and (.products[0].id | type == "string")'` échoue (HTTP non-200, tableau `products` vide alors que la base prod `ai-studio-217f6d79-c758-4e14-845d-737228cd3915` contient le catalogue, ou erreur JSON), ou — si `APP_CHECK_ENFORCE=true` est actif — échec de la vérification obligatoire dans le navigateur sur `https://olmart.dz` (`GET /api/v1/products` HTTP `200` avec `products.length > 0`).
5. Apparition d'erreurs HTTP `5xx` sur `/` ou `/api/v1/products`, ou d'erreurs Firestore `NOT_FOUND` / `PERMISSION_DENIED` dans les **10 minutes** suivant le déploiement.

### Commande exacte de rollback (rebasculer 100 % du trafic sur `${PREVIOUS_REVISION}`)
```bash
gcloud run services update-traffic "${PROD_SERVICE}" \
  --project="${PROD_PROJECT}" \
  --region="${PROD_REGION}" \
  --to-revisions="${PREVIOUS_REVISION}=100"

# Vérifier que 100 % du trafic pointe à nouveau sur PREVIOUS_REVISION
gcloud run services describe "${PROD_SERVICE}" \
  --project="${PROD_PROJECT}" \
  --region="${PROD_REGION}" \
  --format="yaml(status.traffic)"

curl -sS "${PROD_URL}/api/v1/health/ready"
```

### Piège Cloud Run après un rollback (`--to-revisions` fige le trafic)

**ATTENTION :** `gcloud run services update-traffic --to-revisions="${PREVIOUS_REVISION}=100"` bascule le routage en mode `latestRevision: false` et **fige 100 % du trafic sur `${PREVIOUS_REVISION}`**.

Conséquence critique : tous les déploiements suivants créeront bien de nouvelles révisions dans Cloud Run et afficheront un build **vert** dans Cloud Build, mais **aucune de ces nouvelles révisions ne recevra de trafic** (0 %) tant que le routage reste figé sur `${PREVIOUS_REVISION}`.

### Règle de blocage du trigger prod après rollback

**Le trigger Cloud Build de production (`7e88a7ea-0187-4d4f-b521-0f2bbaca0da6`) DOIT rester à l'état désactivé (`disabled: true`, vérifié par `gcloud builds triggers describe "${PROD_TRIGGER_ID}" --project="${PROD_PROJECT}" --region="${PROD_REGION}" --format='value(disabled)'` → `True`)** tant que :
1. le correctif n'a pas été déployé sur une nouvelle révision prête,
2. le routage n'a pas été explicitement rétabli vers la dernière révision (`--to-latest`),
3. `/api/v1/health/ready` n'a pas été vérifié avec `"status":"ready"`, `"firebase":"ok"`, `"frontend":"ok"` **et** `"commit":"<FIX_COMMIT_SHA>"` égal au SHA exact attendu, **et**
4. la garde bloquante de lecture réelle Firestore sur `/api/v1/products?limit=1` (`jq -e '(.products | type == "array") and ((.products | length) > 0) and (.products[0].id | type == "string")'`, complétée par la vérification navigateur si `APP_CHECK_ENFORCE=true`) n'a pas réussi sur la nouvelle révision servie.

### Procédure exacte pour rétablir le routage vers la dernière révision après un rollback

Une fois le correctif fusionné sur `main` et déployé manuellement (nouvelle révision prête) :

```bash
# 0. Synchroniser origin/main et relever le SHA exact du correctif
git fetch origin main
export FIX_COMMIT_SHA="$(git rev-parse origin/main)"
echo "FIX_COMMIT_SHA=${FIX_COMMIT_SHA}"

# 1. Confirmer que la nouvelle révision prête porte bien le bon commit et FIREBASE_DATABASE_ID
gcloud run services describe "${PROD_SERVICE}" \
  --project="${PROD_PROJECT}" \
  --region="${PROD_REGION}" \
  --format="yaml(status.latestReadyRevisionName,status.traffic,spec.template.spec.containers[0].env)"

# 2. Rétablir le routage automatique à 100 % vers la dernière révision (latestRevision: true)
gcloud run services update-traffic "${PROD_SERVICE}" \
  --project="${PROD_PROJECT}" \
  --region="${PROD_REGION}" \
  --to-latest

# 3. Vérifier que status.traffic indique bien latestRevision: true et percent: 100
gcloud run services describe "${PROD_SERVICE}" \
  --project="${PROD_PROJECT}" \
  --region="${PROD_REGION}" \
  --format="yaml(status.latestReadyRevisionName,status.traffic)"

# 4. Vérifier /api/v1/health/ready (commit == FIX_COMMIT_SHA) ET la garde de lecture réelle Firestore (/api/v1/products?limit=1)
PROD_URL="$(gcloud run services describe "${PROD_SERVICE}" \
  --project="${PROD_PROJECT}" \
  --region="${PROD_REGION}" \
  --format='value(status.url)')"
READY_JSON="$(curl -fsS "${PROD_URL}/api/v1/health/ready")"
echo "${READY_JSON}"
echo "${READY_JSON}" | jq -e --arg sha "${FIX_COMMIT_SHA}" \
  '.status == "ready" and .firebase == "ok" and .frontend == "ok" and .commit == $sha'

ENV_NAMES="$(gcloud run services describe "${PROD_SERVICE}" \
  --project="${PROD_PROJECT}" \
  --region="${PROD_REGION}" \
  --flatten="spec.template.spec.containers[0].env" \
  --format='value(spec.template.spec.containers[0].env.name)')"
if printf '%s\n' "${ENV_NAMES}" | grep -qx "ENFORCE_CANONICAL_DOMAIN"; then
  DATA_BASE_URL="https://olmart.dz"
else
  DATA_BASE_URL="${PROD_URL}"
fi
PRODUCTS_JSON="$(curl -fsS "${DATA_BASE_URL}/api/v1/products?limit=1")"
echo "${PRODUCTS_JSON}" | jq -e '(.products | type == "array") and ((.products | length) > 0) and (.products[0].id | type == "string")'
```

Ne réactiver le trigger prod (`disabled` remis à `false`) qu'après confirmation que :
1. `status.traffic` affiche `latestRevision: true` (`percent: 100`),
2. `/api/v1/health/ready` renvoie exactement `"commit": "${FIX_COMMIT_SHA}"` (sachant que `"firebase": "ok"` n'atteste un ping Firestore que si `FIREBASE_SERVICE_ACCOUNT_KEY` figure dans `ENV_NAMES`), **et**
3. la garde de chemin de données `curl -fsS "${DATA_BASE_URL}/api/v1/products?limit=1" | jq -e '(.products | type == "array") and ((.products | length) > 0) and (.products[0].id | type == "string")'` (ainsi que la vérification navigateur sur `https://olmart.dz` si `APP_CHECK_ENFORCE=true`) est verte.

---

## 5. Ce que le test staging (`.cloudbuild/staging.yaml`) ne couvre PAS du `cloudbuild.yaml` de production

Le test staging valide le mécanisme `resolve-docker-build-args.mjs` + échappement `$$` + `mapfile` + `docker build` + démarrage Cloud Run, mais **ne couvre pas** :
1. **`substitutionOption: ALLOW_LOOSE` et les substitutions injectées par le trigger prod** (`_AR_HOSTNAME`, `_AR_PROJECT_ID`, `_AR_REPOSITORY`, `_SERVICE_NAME`, `_DEPLOY_REGION`, `_TRIGGER_ID`, `REPO_NAME`, `$LOCATION`, `$BUILD_ID`).
2. **`options.requestedVerifyOption: VERIFIED`** (attestation de provenance SLSA absente de `.cloudbuild/staging.yaml`).
3. **`gcloud run services update`** (utilisé en prod, qui conserve les autres env vars / réglages déjà présents sur `laifa-ait-git`) vs **`gcloud run deploy`** (utilisé en staging).
4. **Les labels de déploiement prod** (`managed-by=gcp-cloud-build-deploy-cloud-run`, `gcb-trigger-id`, `gcb-trigger-region`, `commit-sha`, `gcb-build-id`).
5. **L'environnement GCP de production** : permissions IAM du compte de service Cloud Build dans `original-micron-7sjh2`, dépôt Artifact Registry `europe-west1`, secret `CSRF_SECRET:latest` de prod, et connexion réelle à la base Firestore nommée `ai-studio-217f6d79-c758-4e14-845d-737228cd3915` (vs `(default)` en staging).
