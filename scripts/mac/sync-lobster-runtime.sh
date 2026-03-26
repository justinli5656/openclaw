#!/usr/bin/env bash
set -euo pipefail

REPO_ROOT="${LOBSTER_DEV_ROOT:-$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)}"
RUNTIME_ROOT="${LOBSTER_RUNTIME_ROOT:-${HOME}/services/lobster-runtime}"
TARGET_BRANCH="${LOBSTER_GIT_BRANCH:-main}"

if ! command -v git >/dev/null 2>&1; then
  echo "git is required for runtime sync." >&2
  exit 1
fi

ORIGIN_URL="$(git -C "${REPO_ROOT}" remote get-url origin)"
mkdir -p "$(dirname "${RUNTIME_ROOT}")"

if [[ ! -d "${RUNTIME_ROOT}/.git" ]]; then
  git clone "${ORIGIN_URL}" "${RUNTIME_ROOT}"
fi

git -C "${RUNTIME_ROOT}" fetch origin
git -C "${RUNTIME_ROOT}" reset --hard "origin/${TARGET_BRANCH}"
