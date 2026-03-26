#!/usr/bin/env bash
set -euo pipefail

REPO_ROOT="${LOBSTER_DEV_ROOT:-$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)}"
RUNTIME_ROOT="${LOBSTER_RUNTIME_ROOT:-${HOME}/services/lobster-runtime}"
STATE_DIR="${RUNTIME_ROOT}/.deploy-state"
LOCK_DIR="${STATE_DIR}/deploy.lock"
LAST_SUCCESS_FILE="${STATE_DIR}/last-success.txt"
DEPLOY_LOG="${STATE_DIR}/deploy.log"
ECOSYSTEM_FILE="ops/lobster/pm2/ecosystem.mac.cjs"

mkdir -p "${STATE_DIR}" "${RUNTIME_ROOT}/logs"

log() {
  local message="$1"
  printf '[%s] %s\n' "$(date '+%Y-%m-%d %H:%M:%S')" "${message}" | tee -a "${DEPLOY_LOG}"
}

rollback() {
  if [[ ! -f "${LAST_SUCCESS_FILE}" ]]; then
    log "No last-success snapshot found. Rollback skipped."
    return 1
  fi

  local target_revision
  target_revision="$(tr -d '\r\n' < "${LAST_SUCCESS_FILE}")"
  if [[ -z "${target_revision}" ]]; then
    log "Last-success snapshot is empty. Rollback skipped."
    return 1
  fi

  log "Rolling back to ${target_revision}"
  git -C "${RUNTIME_ROOT}" reset --hard "${target_revision}"
  (cd "${RUNTIME_ROOT}" && pnpm install --frozen-lockfile)
  (cd "${RUNTIME_ROOT}" && pm2 startOrReload "${ECOSYSTEM_FILE}" --update-env)
  (cd "${RUNTIME_ROOT}" && bash scripts/mac/healthcheck-lobster.sh)
}

cleanup() {
  rm -rf "${LOCK_DIR}"
}

trap cleanup EXIT

if [[ -d "${LOCK_DIR}" ]]; then
  echo "Deploy lock already exists at ${LOCK_DIR}. Another deploy may still be running." >&2
  exit 1
fi

mkdir "${LOCK_DIR}"
log "Deploy started for ${RUNTIME_ROOT}"

if ! command -v git >/dev/null 2>&1; then
  log "git is required."
  exit 1
fi

if ! command -v pnpm >/dev/null 2>&1; then
  log "pnpm is required."
  exit 1
fi

if ! command -v pm2 >/dev/null 2>&1; then
  log "pm2 is required."
  exit 1
fi

if ! command -v node >/dev/null 2>&1; then
  log "node is required."
  exit 1
fi

set +e
bash "${REPO_ROOT}/scripts/mac/sync-lobster-runtime.sh"
sync_status=$?
set -e
if [[ ${sync_status} -ne 0 ]]; then
  log "Runtime sync failed."
  exit "${sync_status}"
fi

if [[ -d "${RUNTIME_ROOT}/.git" ]]; then
  git -C "${RUNTIME_ROOT}" rev-parse HEAD > "${STATE_DIR}/current-revision.txt"
fi

set +e
(
  cd "${RUNTIME_ROOT}"
  pnpm install --frozen-lockfile
  pnpm lobster:verify
  pm2 startOrReload "${ECOSYSTEM_FILE}" --update-env
  bash scripts/mac/healthcheck-lobster.sh
)
deploy_status=$?
set -e

if [[ ${deploy_status} -ne 0 ]]; then
  log "Deploy failed with exit code ${deploy_status}."
  rollback || true
  exit "${deploy_status}"
fi

git -C "${RUNTIME_ROOT}" rev-parse HEAD > "${LAST_SUCCESS_FILE}"
log "Deploy succeeded."
