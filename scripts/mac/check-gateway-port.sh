#!/usr/bin/env bash
set -euo pipefail

PORT="${1:-${LOBSTER_GATEWAY_PORT:-4000}}"

if lsof -nP -i :"${PORT}" -sTCP:LISTEN >/dev/null 2>&1; then
  echo "Port ${PORT} is occupied:"
  lsof -nP -i :"${PORT}" -sTCP:LISTEN
  exit 0
fi

echo "Port ${PORT} is free."
