#!/usr/bin/env bash
# Pre-deploy Cloud Run traffic guard for production (docs/PROD_FIRST_DEPLOY_RUNBOOK.md).
# Fails closed (exit 1) if traffic is pinned to a fixed revision (latestRevision != True),
# split across multiple revisions, not 100%, or if gcloud returns empty output.
# Runs in its own process so failures never close an operator's interactive shell.

set -euo pipefail

PROD_PROJECT="${PROD_PROJECT:-original-micron-7sjh2}"
PROD_REGION="${PROD_REGION:-europe-west1}"
PROD_SERVICE="${PROD_SERVICE:-laifa-ait-git}"
GCLOUD_BIN="${GCLOUD_BIN:-gcloud}"

while [[ $# -gt 0 ]]; do
  case "$1" in
    --project=*) PROD_PROJECT="${1#*=}" ;;
    --region=*) PROD_REGION="${1#*=}" ;;
    --service=*) PROD_SERVICE="${1#*=}" ;;
    *)
      echo "ERREUR: argument inconnu: $1" >&2
      echo "Usage: $0 [--project=<id>] [--region=<region>] [--service=<name>]" >&2
      exit 2
      ;;
  esac
  shift
done

raw_rows="$("${GCLOUD_BIN}" run services describe "${PROD_SERVICE}" \
  --project="${PROD_PROJECT}" \
  --region="${PROD_REGION}" \
  --flatten="status.traffic" \
  --format='csv[no-heading](status.traffic.latestRevision,status.traffic.percent,status.traffic.revisionName)')"

# Strip trailing CR and empty lines
rows="$(printf '%s\n' "${raw_rows}" | tr -d '\r' | sed '/^[[:space:]]*$/d')"

if [[ -z "${rows}" ]]; then
  echo "STOP: aucune entrée status.traffic retournée par gcloud pour ${PROD_SERVICE} (${PROD_PROJECT}/${PROD_REGION})." >&2
  echo "Vérifier le nom du service, le projet, la région et l'authentification gcloud avant tout déploiement." >&2
  exit 1
fi

entry_count="$(printf '%s\n' "${rows}" | wc -l | tr -d '[:space:]')"
if [[ "${entry_count}" -ne 1 ]]; then
  echo "STOP: trafic Cloud Run fractionné sur ${entry_count} entrées :" >&2
  while IFS= read -r line; do
    printf '  %s\n' "${line}" >&2
  done <<< "${rows}"
  echo "Un déploiement ne basculera pas 100 % du trafic automatiquement. Corriger le routage avant de continuer." >&2
  exit 1
fi

IFS=',' read -r latest_rev percent rev_name <<< "${rows}"
latest_norm="$(printf '%s' "${latest_rev}" | tr '[:upper:]' '[:lower:]' | tr -d '[:space:]')"
percent_norm="$(printf '%s' "${percent}" | tr -d '[:space:]')"
rev_norm="$(printf '%s' "${rev_name}" | tr -d '[:space:]')"

if [[ "${latest_norm}" != "true" || "${percent_norm}" != "100" || -z "${rev_norm}" ]]; then
  echo "STOP: le trafic Cloud Run est figé ou non conforme (latestRevision=${latest_rev:-<vide>}, percent=${percent:-<vide>}, revision=${rev_name:-<vide>})." >&2
  echo "Un déploiement créera une nouvelle révision qui ne recevra aucun trafic (0 %) même si Cloud Build est vert." >&2
  echo "Rétablir le routage via --to-latest (section 4 du runbook) avant de poursuivre." >&2
  exit 1
fi

echo "PASS: trafic Cloud Run sain — 100 % sur la dernière révision active (latestRevision=${latest_rev}, revision=${rev_norm})."
