# Protocole de première exécution en production (`cloudbuild.yaml`)

Ce runbook encadre la première exécution en production après la fusion de la pile PR1 → PR6 et **après validation du test sur staging** (`.cloudbuild/staging.yaml` sur `olmart-staging-e2e`).

---

## 1. Prérequis : relever l'état servi AVANT déploiement

Exécuter avant de lancer le trigger :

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
```

Vérifier que `${PREVIOUS_REVISION}` est non vide avant de continuer.

---

## 2. Exécution manuelle hors heures de pointe

- Fenêtre recommandée : **hors heures de pointe** (ex. 02:00–05:00 heure d'Alger, UTC+1).
- Relever le SHA exact de `main` attendu :
  ```bash
  git fetch origin main
  export TARGET_SHA="$(git rev-parse origin/main)"
  echo "TARGET_SHA=${TARGET_SHA}"
  ```
- Déclencher le trigger **à la main** (le trigger reste en mode manuel / désactivé sur push automatique tant que la bascule n'est pas validée) :
  ```bash
  gcloud builds triggers run "${PROD_TRIGGER_ID}" \
    --project="${PROD_PROJECT}" \
    --region="${PROD_REGION}" \
    --branch="main"
  ```
- Suivre les logs du build et vérifier dans les 3 étapes clés :
  1. `Resolve production build args` : `Resolved production Docker build config: projectId=original-micron-7sjh2 databaseId=ai-studio-217f6d79-c758-4e14-845d-737228cd3915 buildArgsCount=11`
  2. `Build` : `Building production image with project=original-micron-7sjh2, database=ai-studio-217f6d79-c758-4e14-845d-737228cd3915`
  3. `Deploy` : `Deploying production Cloud Run service laifa-ait-git with FIREBASE_DATABASE_ID=ai-studio-217f6d79-c758-4e14-845d-737228cd3915`

---

## 3. Vérifications immédiates sur la nouvelle révision

```bash
# 1. Vérifier la nouvelle révision et ses variables d'environnement
gcloud run services describe "${PROD_SERVICE}" \
  --project="${PROD_PROJECT}" \
  --region="${PROD_REGION}" \
  --format="yaml(status.latestReadyRevisionName,status.traffic,spec.template.spec.containers[0].env)"
```

Valeurs attendues sur la nouvelle révision :
- `FIREBASE_DATABASE_ID`: `ai-studio-217f6d79-c758-4e14-845d-737228cd3915`
- `DEPLOYED_COMMIT_SHA`: identique à `${TARGET_SHA}`
- `CSRF_SECRET`: mappé depuis Secret Manager (`CSRF_SECRET:latest`)

```bash
# 2. Vérifier les sondes HTTP live et ready
PROD_URL="$(gcloud run services describe "${PROD_SERVICE}" \
  --project="${PROD_PROJECT}" \
  --region="${PROD_REGION}" \
  --format='value(status.url)')"

curl -sS -i "${PROD_URL}/api/v1/health/live"
echo ""
curl -sS -i "${PROD_URL}/api/v1/health/ready"
echo ""
```

Réponse attendue sur `/api/v1/health/ready` :
- Code HTTP `200`
- JSON : `"status": "ready"`, `"firebase": "ok"`, `"frontend": "ok"`, `"commit": "<TARGET_SHA>"`.

Vérifier également pendant 10 minutes dans Cloud Logging l'absence d'erreurs 5xx, `NOT_FOUND` ou `PERMISSION_DENIED` Firestore, et le chargement réel de `/` et `/api/v1/products`.

---

## 4. Critères précis de retour arrière (rollback) et procédure exacte

Déclencher **immédiatement** le rollback si l'un des critères suivants est observé :
1. `FIREBASE_DATABASE_ID` sur la nouvelle révision est vide ou différent de `ai-studio-217f6d79-c758-4e14-845d-737228cd3915`.
2. `DEPLOYED_COMMIT_SHA` est absent ou différent de `${TARGET_SHA}`.
3. `/api/v1/health/ready` ne retourne pas HTTP `200` avec `"status":"ready"`, `"firebase":"ok"` et `"frontend":"ok"` dans les **60 secondes** suivant la bascule.
4. Apparition d'erreurs HTTP `5xx` sur `/` ou `/api/v1/products`, ou d'erreurs Firestore `NOT_FOUND` / `PERMISSION_DENIED` dans les **10 minutes** suivant le déploiement.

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

---

## 5. Ce que le test staging (`.cloudbuild/staging.yaml`) ne couvre PAS du `cloudbuild.yaml` de production

Le test staging valide le mécanisme `resolve-docker-build-args.mjs` + échappement `$$` + `mapfile` + `docker build` + démarrage Cloud Run, mais **ne couvre pas** :
1. **`substitutionOption: ALLOW_LOOSE` et les substitutions injectées par le trigger prod** (`_AR_HOSTNAME`, `_AR_PROJECT_ID`, `_AR_REPOSITORY`, `_SERVICE_NAME`, `_DEPLOY_REGION`, `_TRIGGER_ID`, `REPO_NAME`, `$LOCATION`, `$BUILD_ID`).
2. **`options.requestedVerifyOption: VERIFIED`** (attestation de provenance SLSA absente de `.cloudbuild/staging.yaml`).
3. **`gcloud run services update`** (utilisé en prod, qui conserve les autres env vars / réglages déjà présents sur `laifa-ait-git`) vs **`gcloud run deploy`** (utilisé en staging).
4. **Les labels de déploiement prod** (`managed-by=gcp-cloud-build-deploy-cloud-run`, `gcb-trigger-id`, `gcb-trigger-region`, `commit-sha`, `gcb-build-id`).
5. **L'environnement GCP de production** : permissions IAM du compte de service Cloud Build dans `original-micron-7sjh2`, dépôt Artifact Registry `europe-west1`, secret `CSRF_SECRET:latest` de prod, et connexion réelle à la base Firestore nommée `ai-studio-217f6d79-c758-4e14-845d-737228cd3915` (vs `(default)` en staging).
