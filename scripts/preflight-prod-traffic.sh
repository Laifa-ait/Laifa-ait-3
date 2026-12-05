#!/usr/bin/env bash
# Pre-deployment traffic check for Cloud Run production service.
# Verifies that 100% of traffic is routed to latestRevision=True (single entry)
# and prints PREVIOUS_REVISION without ever closing an interactive parent shell.

set -euo pipefail

PROD_PROJECT="${PROD_PROJECT:-original-micron-7sjh2}"
PROD_REGION="${PROD_REGION:-europe-west1}"
PROD_SERVICE="${PROD_SERVICE:-laifa-ait-git}"

PREVIOUS_REVISION="$(gcloud run services describe "${PROD_SERVICE}" \
  --project="${PROD_PROJECT}" \
  --region="${PROD_REGION}" \
  --format='value(status.traffic[0].revisionName)')"

TRAFFIC_ROWS="$(gcloud run services describe "${PROD_SERVICE}" \
  --project="${PROD_PROJECT}" \
  --region="${PROD_REGION}" \
  --flatten="status.traffic" \
  --format='csv[no-heading](status.traffic.latestRevision,status.traffic.percent,status.traffic.revisionName)')"

TRAFFIC_USES_LATEST="$(gcloud run services describe "${PROD_SERVICE}" \
  --project="${PROD_PROJECT}" \
  --region="${PROD_REGION}" \
  --format='value(status.traffic[0].latestRevision)')"

TRAFFIC_ENTRY_COUNT="$(printf '%s\n' "${TRAFFIC_ROWS}" | grep -c . || true)"

echo "PREVIOUS_REVISION=${PREVIOUS_REVISION:-<vide>}"
echo "TRAFFIC_ROWS=${TRAFFIC_ROWS:-<vide>}"
echo "TRAFFIC_USES_LATEST=${TRAFFIC_USES_LATEST:-<vide>}"
echo "TRAFFIC_ENTRY_COUNT=${TRAFFIC_ENTRY_COUNT}"

if [[ -z "${PREVIOUS_REVISION}" || "${TRAFFIC_ENTRY_COUNT}" -ne 1 || "${TRAFFIC_USES_LATEST}" != "True" ]]; then
  echo "STOP — ALERTE: Le trafic Cloud Run est figé, fractionné ou introuvable (latestRevision=${TRAFFIC_USES_LATEST:-<vide>}, entrées=${TRAFFIC_ENTRY_COUNT}, révision=${PREVIOUS_REVISION:-<vide>})." >&2
  echo "Un déploiement créera une nouvelle révision qui ne recevra aucun trafic (0 %) même si Cloud Build est vert." >&2
  echo "Rétablir le routage (voir section 4 : --to-latest) avant tout déploiement." >&2
  exit 1
fi

echo "PREFLIGHT_OK=true (100 % du trafic sur latestRevision=True, révision active=${PREVIOUS_REVISION})"
