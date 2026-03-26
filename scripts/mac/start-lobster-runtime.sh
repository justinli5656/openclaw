#!/usr/bin/env bash
set -euo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
PORT="${LOBSTER_GATEWAY_PORT:-4000}"
LOG_DIR="${REPO_ROOT}/logs/runtime"
STATE_DIR="${REPO_ROOT}/.openclaw-state"
AGENT_RUNTIME_DIR="${STATE_DIR}/agents/default/agent"
ENV_PATH="${REPO_ROOT}/.env"
RUNTIME_CONFIG_PATH="${REPO_ROOT}/config/.runtime.openclaw.json"

mkdir -p "${LOG_DIR}"

if [[ -f "${ENV_PATH}" ]]; then
  while IFS= read -r line; do
    [[ -z "${line}" || "${line}" =~ ^[[:space:]]*# ]] && continue
    export "${line}"
  done < "${ENV_PATH}"
fi

mkdir -p "${STATE_DIR}" "${AGENT_RUNTIME_DIR}"
export OPENCLAW_STATE_DIR="${STATE_DIR}"
export OPENCLAW_AGENT_DIR="${AGENT_RUNTIME_DIR}"
export PI_CODING_AGENT_DIR="${AGENT_RUNTIME_DIR}"
export LOBSTER_RUNTIME_PLATFORM="darwin"

node "${REPO_ROOT}/scripts/lobster/render-runtime-config.mjs" \
  --input "${REPO_ROOT}/config/openclaw.json" \
  --output "${RUNTIME_CONFIG_PATH}" \
  --repo-root "${REPO_ROOT}" \
  --platform "darwin"
export OPENCLAW_CONFIG_PATH="${RUNTIME_CONFIG_PATH}"

if lsof -nP -i :"${PORT}" -sTCP:LISTEN >/dev/null 2>&1; then
  if [[ "${LOBSTER_FORCE_TAKE_PORT:-0}" != "1" ]]; then
    echo "Port ${PORT} is already occupied. Set LOBSTER_FORCE_TAKE_PORT=1 to replace it."
    bash "${REPO_ROOT}/scripts/mac/check-gateway-port.sh" "${PORT}"
    exit 1
  fi

  lsof -ti tcp:"${PORT}" -sTCP:LISTEN | xargs kill -9
fi

cd "${REPO_ROOT}"
exec pnpm openclaw gateway run --port "${PORT}" --verbose
