# Configuration GCP Workload Identity Federation (WIF) — Déploiement Production CI-Gated

Ce guide configure le déploiement de production **strictement conditionné par une CI verte** (`.github/workflows/deploy-production.yml`) via **Workload Identity Federation (OIDC)**, **sans aucune clé JSON statique** stockée dans GitHub.

---

## 1. Architecture de sécurité

- **Aucun secret JSON GCP dans GitHub :** GitHub Actions échange un jeton OIDC éphémère signé par `https://token.actions.githubusercontent.com` contre un jeton d'accès GCP court-terme.
- **Restriction stricte au dépôt et à `main` :** le fournisseur OIDC n'autorise que le dépôt `Laifa-ait/Laifa-ait-3` et la branche `refs/heads/main`. Les Pull Requests, forks et autres branches sont rejetés par Google IAM avant même d'obtenir un jeton.
- **Garde CI obligatoire :**
  - En mode automatique (`workflow_run`), le workflow ne démarre que si `Olmart CI` (`ci.yml`) s'est terminé avec `conclusion == 'success'` sur un événement `push` sur `main`.
  - En mode manuel (`workflow_dispatch`), l'opérateur doit saisir `DEPLOY_PRODUCTION`, exécuter le workflow sur `refs/heads/main`, et le workflow vérifie via l'API GitHub qu'un run `Olmart CI` vert existe pour le SHA exact avant de déployer.
- **Zéro fuite de secret dans les logs :** l'inspection post-déploiement n'affiche que les **noms** des variables d'environnement et les valeurs d'une liste blanche non secrète (`FIREBASE_DATABASE_ID`, `DEPLOYED_COMMIT_SHA`, `NODE_ENV`, `APP_CHECK_ENFORCE`, `APP_CHECK_MONITOR`, `ENFORCE_CANONICAL_DOMAIN`, `CANONICAL_DOMAIN`).

---

## 2. Provisioning GCP à moindre privilège (à exécuter une seule fois)

Exécuter avec un compte disposant des droits d'administration IAM sur le projet `original-micron-7sjh2` :

```bash
export PROD_PROJECT="original-micron-7sjh2"
export PROD_REGION="europe-west1"
export PROD_SERVICE="laifa-ait-git"
export AR_REPOSITORY="cloud-run-source-deploy"
export GITHUB_REPO="Laifa-ait/Laifa-ait-3"

export WIF_POOL_ID="github-actions-pool"
export WIF_PROVIDER_ID="github-oidc-provider"
export DEPLOY_SA_NAME="github-prod-deployer"
export DEPLOY_SA_EMAIL="${DEPLOY_SA_NAME}@${PROD_PROJECT}.iam.gserviceaccount.com"

PROJECT_NUMBER="$(gcloud projects describe "${PROD_PROJECT}" --format='value(projectNumber)')"
echo "PROJECT_NUMBER=${PROJECT_NUMBER}"

# 1. Activer les APIs requises (idempotent)
gcloud services enable \
  iamcredentials.googleapis.com \
  sts.googleapis.com \
  run.googleapis.com \
  artifactregistry.googleapis.com \
  --project="${PROD_PROJECT}"

# 2. Créer le compte de service dédié au déploiement production
gcloud iam service-accounts create "${DEPLOY_SA_NAME}" \
  --project="${PROD_PROJECT}" \
  --display-name="GitHub Actions Production Deployer (CI-Gated)"

# 3. Attribuer les rôles IAM strictement nécessaires (moindre privilège)
# 3a. Push d'images vers le dépôt Artifact Registry de production uniquement
gcloud artifacts repositories add-iam-policy-binding "${AR_REPOSITORY}" \
  --project="${PROD_PROJECT}" \
  --location="${PROD_REGION}" \
  --member="serviceAccount:${DEPLOY_SA_EMAIL}" \
  --role="roles/artifactregistry.writer"

# 3b. Mise à jour du service Cloud Run de production uniquement
gcloud run services add-iam-policy-binding "${PROD_SERVICE}" \
  --project="${PROD_PROJECT}" \
  --region="${PROD_REGION}" \
  --member="serviceAccount:${DEPLOY_SA_EMAIL}" \
  --role="roles/run.developer"

# 3c. Autoriser le déploiement à attacher le compte de service runtime du service Cloud Run
RUNTIME_SA_EMAIL="$(gcloud run services describe "${PROD_SERVICE}" \
  --project="${PROD_PROJECT}" \
  --region="${PROD_REGION}" \
  --format='value(spec.template.spec.serviceAccountName)')"
if [[ -z "${RUNTIME_SA_EMAIL}" ]]; then
  RUNTIME_SA_EMAIL="${PROJECT_NUMBER}-compute@developer.gserviceaccount.com"
fi
echo "RUNTIME_SA_EMAIL=${RUNTIME_SA_EMAIL}"

gcloud iam service-accounts add-iam-policy-binding "${RUNTIME_SA_EMAIL}" \
  --project="${PROD_PROJECT}" \
  --member="serviceAccount:${DEPLOY_SA_EMAIL}" \
  --role="roles/iam.serviceAccountUser"

# 4. Créer le Workload Identity Pool
gcloud iam workload-identity-pools create "${WIF_POOL_ID}" \
  --project="${PROD_PROJECT}" \
  --location="global" \
  --display-name="GitHub Actions Pool"

# 5. Créer le fournisseur OIDC restreint au dépôt ET à refs/heads/main
gcloud iam workload-identity-pools providers create-oidc "${WIF_PROVIDER_ID}" \
  --project="${PROD_PROJECT}" \
  --location="global" \
  --workload-identity-pool="${WIF_POOL_ID}" \
  --display-name="GitHub Actions OIDC (main only)" \
  --issuer-uri="https://token.actions.githubusercontent.com" \
  --attribute-mapping="google.subject=assertion.sub,attribute.repository=assertion.repository,attribute.ref=assertion.ref,attribute.actor=assertion.actor" \
  --attribute-condition="assertion.repository == '${GITHUB_REPO}' && assertion.ref == 'refs/heads/main'"

# 6. Autoriser l'impersonation du compte de service uniquement pour ce dépôt
gcloud iam service-accounts add-iam-policy-binding "${DEPLOY_SA_EMAIL}" \
  --project="${PROD_PROJECT}" \
  --role="roles/iam.workloadIdentityUser" \
  --member="principalSet://iam.googleapis.com/projects/${PROJECT_NUMBER}/locations/global/workloadIdentityPools/${WIF_POOL_ID}/attribute.repository/${GITHUB_REPO}"

# 7. Afficher les deux valeurs NON SECRÈTES à renseigner dans GitHub Variables
WIF_PROVIDER_RESOURCE="$(gcloud iam workload-identity-pools providers describe "${WIF_PROVIDER_ID}" \
  --project="${PROD_PROJECT}" \
  --location="global" \
  --workload-identity-pool="${WIF_POOL_ID}" \
  --format='value(name)')"

echo "=== Valeurs à enregistrer dans GitHub (Settings -> Environments -> production -> Variables) ==="
echo "GCP_WORKLOAD_IDENTITY_PROVIDER=${WIF_PROVIDER_RESOURCE}"
echo "GCP_DEPLOY_SERVICE_ACCOUNT=${DEPLOY_SA_EMAIL}"
```

> **Note sur Secret Manager (`CSRF_SECRET:latest`) :** `gcloud run services update --update-secrets=CSRF_SECRET=CSRF_SECRET:latest` utilise le compte de service **runtime** de Cloud Run (`${RUNTIME_SA_EMAIL}`) pour lire le secret au démarrage du conteneur ; le compte `github-prod-deployer` n'a donc **pas** besoin d'accès en lecture aux valeurs des secrets.

---

## 3. Configuration GitHub (Environment `production`)

Dans GitHub → **Settings** → **Environments** → créer l'environnement **`production`** :
1. **(Recommandé)** Activer **Required reviewers** (vous-même) et restreindre les **Deployment branches** à `main` uniquement.
2. Ajouter les **2 variables d'environnement** (onglet **Variables**, pas Secrets — ce sont des identifiants de ressources, pas des clés) :
   - `GCP_WORKLOAD_IDENTITY_PROVIDER` = valeur affichée par l'étape 7 (`projects/<PROJECT_NUMBER>/locations/global/workloadIdentityPools/github-actions-pool/providers/github-oidc-provider`)
   - `GCP_DEPLOY_SERVICE_ACCOUNT` = `github-prod-deployer@original-micron-7sjh2.iam.gserviceaccount.com`

Tant que ces deux variables ne sont pas renseignées, le workflow échoue proprement en **fail-closed** à l'étape `Verify WIF Configuration Variables (Fail-Closed)`.

---

## 4. Bascule finale et désactivation définitive de l'ancien trigger Cloud Build

1. Vérifier que le trigger Cloud Build historique (`7e88a7ea-0187-4d4f-b521-0f2bbaca0da6`) est **désactivé** (`disabled=True`) afin qu'il ne déploie jamais en parallèle ou sur un commit dont la CI est rouge :
   ```bash
   gcloud builds triggers describe "7e88a7ea-0187-4d4f-b521-0f2bbaca0da6" \
     --project="original-micron-7sjh2" \
     --region="europe-west1" \
     --format='value(disabled)'
   ```
   Valeur attendue : `True`. Si `False` ou vide, le désactiver immédiatement via la console Cloud Build ou `gcloud alpha/beta builds triggers update` avant la bascule.
2. Déclencher un premier déploiement contrôlé hors heures de pointe via GitHub Actions → **Olmart Production Deploy (CI-Gated)** → **Run workflow** sur `main` avec `confirm_production_deploy = DEPLOY_PRODUCTION`.
3. Vérifier le statut vert de toutes les étapes (`Pre-Deploy Guard`, `Verify Production Client Bundle & Container ENV Before Push`, `Deploy`, `Post-Deploy Verification`).
4. Conserver `cloudbuild.yaml` uniquement comme plan de secours manuel (trigger `disabled=True`) ou le retirer ultérieurement une fois 2–3 déploiements WIF validés en production.
5. En cas d'anomalie après déploiement, appliquer immédiatement la procédure de rollback et de rétablissement `--to-latest` décrite en section 4 de `docs/PROD_FIRST_DEPLOY_RUNBOOK.md`.
