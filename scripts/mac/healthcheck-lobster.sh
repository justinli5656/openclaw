#!/usr/bin/env bash
set -euo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
PORT="${LOBSTER_GATEWAY_PORT:-4000}"
HEALTHCHECK_URL="${LOBSTER_HEALTHCHECK_URL:-}"

cd "${REPO_ROOT}"
bash "${REPO_ROOT}/scripts/mac/check-gateway-port.sh" "${PORT}"
pnpm openclaw channels status --probe

if [[ -n "${HEALTHCHECK_URL}" ]]; then
  curl --fail --silent --show-error "${HEALTHCHECK_URL}" >/dev/null
fi

echo "Mac Lobster health check passed."
