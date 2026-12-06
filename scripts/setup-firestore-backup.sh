#!/usr/bin/env bash
set -euo pipefail

# Setup Firestore Scheduled Backup (production by default, source of truth: config/firestore-databases.json)
# Requiert gcloud CLI et Node.js configurés

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "${SCRIPT_DIR}/.." && pwd)"
CONFIG_FILE="${ROOT_DIR}/config/firestore-databases.json"
TARGET_ENV="${FIRESTORE_ENV:-production}"

if [[ "${TARGET_ENV}" != "production" && "${TARGET_ENV}" != "staging" ]]; then
  echo "Erreur: FIRESTORE_ENV doit être 'production' ou 'staging' (reçu: ${TARGET_ENV})" >&2
  exit 1
fi

PROJECT_ID="${FIREBASE_PROJECT_ID:-$(node -p "require('${CONFIG_FILE}')['${TARGET_ENV}'].projectId")}"
DATABASE_ID="${FIREBASE_DATABASE_ID:-$(node -p "require('${CONFIG_FILE}')['${TARGET_ENV}'].databaseId")}"
SERVICE_ACCOUNT_EMAIL="${BACKUP_SERVICE_ACCOUNT_EMAIL:-}"

if [[ -z "${SERVICE_ACCOUNT_EMAIL}" ]]; then
  echo "Erreur: définissez BACKUP_SERVICE_ACCOUNT_EMAIL avant d'exécuter ce script." >&2
  exit 1
fi

BUCKET_NAME="${PROJECT_ID}-firestore-backups"

# 1. Créer le bucket (Nearline, rétention 30 jours)
gcloud storage buckets create "gs://${BUCKET_NAME}" \
  --project="${PROJECT_ID}" \
  --default-storage-class=NEARLINE \
  --location=europe-west1
gcloud storage buckets update "gs://${BUCKET_NAME}" --lifecycle-file=lifecycle-30-days.json

# 2. Configurer Cloud Scheduler (tous les jours à 2h du matin)
gcloud scheduler jobs create http "firestore-backup-${TARGET_ENV}" \
  --schedule="0 2 * * *" \
  --uri="https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/${DATABASE_ID}:exportDocuments" \
  --message-body="{\"outputUriPrefix\": \"gs://${BUCKET_NAME}\"}" \
  --oauth-service-account-email="${SERVICE_ACCOUNT_EMAIL}" \
  --headers="Content-Type=application/json" \
  --project="${PROJECT_ID}"
