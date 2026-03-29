# Lobster Dual-Platform Kit

This kit keeps Mac and Windows Lobster agents aligned at the feature level while letting each host keep its own runtime implementation.

## Canonical policy

Use `ops/lobster/SOP.md` as the source of truth for branch roles, sync boundaries, pause conditions, and deployment rules.

## Recommended layout

Keep one Git-backed development repo per host and one runtime checkout per host:

```text
~/projects/lobster-dev
  agents/
  config/
  ops/
    lobster/
  scripts/
    lobster/
    mac/
    windows/

~/services/lobster-runtime
  .env
  .deploy-state/
  logs/
  ...git checkout of the same repo...
```

Mapping for this repo:

- Shared logic: `agents/`, `config/`, `ops/`, `scripts/lobster/`
- Mac-only ops: `scripts/mac/`, `ops/lobster/pm2/ecosystem.mac.cjs`, `ops/lobster/cron/mac.crontab.example`
- Windows-only ops: `start-gateway*.ps1`, `check-gateway-port.ps1`, `scripts/windows/`, `ops/lobster/pm2/ecosystem.windows.cjs`

## Standard branch model

- `origin` points to the operator-owned fork that both hosts can push.
- `upstream` points to `https://github.com/openclaw/openclaw.git`.
- `origin/codex/lobster-dev` is the shared development branch for Windows and Mac.
- `origin/main` is the stable deployment branch for runtime hosts.
- Development checkouts may work on `origin/codex/lobster-dev`.
- Runtime checkouts must deploy only `origin/main`.

## Current live agent wiring

The current Lobster setup in `config/openclaw.json` is:

- Main chat agent: `main`
- Main workspace: `agents/my-agent`
- Execution agent: `codex-ops`
- Execution workspace: `agents/codex-ops`
- Gateway port: `4000`

Do not hardcode the dev checkout path into runtime. Use `scripts/lobster/render-runtime-config.mjs` to rewrite `repoRoot`, agent workspaces, gateway port, and the `codex-cli` binary path for the current host before startup.

## Shared vs platform-specific

Keep these aligned through Git:

- Agent prompts and rules
- Config shape
- Input and output contracts
- Ops documents and sync manifests
- Minimal verification scripts

Keep these split by platform:

- Startup entrypoints
- Port inspection
- Scheduler registration
- Service supervision
- Path defaults
- Local auth and credentials

## `.gitignore` example

Use this baseline for local-only runtime state:

```gitignore
.env
.openclaw-state/
logs/runtime/
ops/lobster/.local/
ops/lobster/.deploy-state/
```

The repo root already ignores `.env` and `.openclaw-state/`; keep runtime-only state out of Git on both hosts.

## `.env.example` example

Add these deployment helpers on top of the normal OpenClaw secrets:

```dotenv
LOBSTER_DEV_ROOT=~/projects/lobster-dev
LOBSTER_RUNTIME_ROOT=~/services/lobster-runtime
LOBSTER_GIT_BRANCH=main
LOBSTER_GATEWAY_PORT=4000
LOBSTER_PM2_APP_NAME=lobster-runtime
# Optional HTTP probe if your local gateway exposes one.
# LOBSTER_HEALTHCHECK_URL=http://127.0.0.1:4000/health
# Set to 1 only when you want startup to kill the current port owner.
LOBSTER_FORCE_TAKE_PORT=0
```

Mac and Windows should each keep their own real `.env`; do not sync it.

## Script map

- `scripts/lobster/check-dual-platform-layout.mjs`
  - Verifies the expected cross-platform kit files, SOP, memory pointers, and package entrypoints exist.
- `scripts/lobster/curate-sync-plan.mjs`
  - Classifies changed files into shared Git sync, platform-specific sync, sync-pack review items, and local-only exclusions.
  - Refreshes `ops/sync-manifest.md` and `ops/lobster/sync-pack/auto-sync-pack.md`.
- `scripts/lobster/smoke-runtime.mjs`
  - Verifies deploy scripts still contain lock, sync, test, restart, health-check, and rollback stages.
- `scripts/lobster/render-runtime-config.mjs`
  - Rewrites the real OpenClaw config so `main` and `codex-ops` point at the current host checkout instead of the Windows dev path stored in source control.
- `scripts/lobster/test-render-runtime-config.mjs`
  - Verifies config rendering for both Windows and Mac style runtime roots.
- `scripts/mac/sync-lobster-runtime.sh`
  - Hard-syncs the runtime checkout to `origin/main` or another target branch.
- `scripts/mac/deploy-lobster-runtime.sh`
  - Locks, snapshots, syncs, installs, verifies, reloads PM2, runs health checks, and rolls back on failure.
- `scripts/mac/start-lobster-runtime.sh`
  - PM2 entrypoint for the Mac runtime process.
- `scripts/mac/check-gateway-port.sh`
  - Uses `lsof -i :PORT` to inspect the listener.
- `scripts/mac/healthcheck-lobster.sh`
  - Runs port and OpenClaw probe checks after deploy.
- `scripts/windows/sync-lobster-runtime.ps1`
  - Hard-syncs the Windows runtime checkout to `origin/main` or another target branch.
- `scripts/windows/deploy-lobster-runtime.ps1`
  - Locks, snapshots, syncs, installs, verifies, reloads PM2, runs health checks, and rolls back on failure.
- `scripts/windows/start-lobster-runtime.ps1`
  - PM2 entrypoint for the Windows runtime process.
- `scripts/windows/healthcheck-lobster.ps1`
  - Runs port and OpenClaw probe checks after deploy.
- `scripts/windows/register-lobster-runtime-task.ps1`
  - Registers a Windows Scheduled Task for periodic runtime sync and deploy.

After meaningful Lobster or cross-host changes, run `pnpm lobster:sync-curate -- --files <changed-file> ...` or let the script auto-detect the current Git change set when available.

## PM2 hosting

Mac:

```bash
pm2 start ops/lobster/pm2/ecosystem.mac.cjs --only lobster-runtime-mac
pm2 save
pm2 startup
```

Windows:

```powershell
pm2 start ops/lobster/pm2/ecosystem.windows.cjs --only lobster-runtime-windows
pm2 save
pm2 startup
```

The ecosystem files read `LOBSTER_RUNTIME_ROOT`, `LOBSTER_GATEWAY_PORT`, and `LOBSTER_PM2_APP_NAME` from the environment.

## Scheduled sync

Mac or WSL cron:

```bash
crontab ops/lobster/cron/mac.crontab.example
```

Native Windows scheduled task:

```powershell
powershell -ExecutionPolicy Bypass -File scripts/windows/register-lobster-runtime-task.ps1
```

## Deploy flow

Standard deploy order on both hosts:

1. Acquire deploy lock
2. Read last successful revision
3. Hard-sync runtime checkout
4. Install dependencies
5. Run `pnpm lobster:verify`
6. Reload PM2
7. Run health checks
8. Persist new successful revision
9. Roll back automatically if any step fails

Steady-state deploys should be triggered from the runtime checkout so the deploy tooling matches the same `origin/main` revision that the runtime will execute.

Mac:

```bash
cd "$LOBSTER_RUNTIME_ROOT"
bash scripts/mac/deploy-lobster-runtime.sh
```

Windows:

```powershell
Set-Location $env:LOBSTER_RUNTIME_ROOT
powershell -ExecutionPolicy Bypass -File scripts/windows/deploy-lobster-runtime.ps1
```

## Rollback

Automatic rollback is built into both deploy scripts. Manual recovery stays simple:

Mac:

```bash
cd "$LOBSTER_RUNTIME_ROOT"
git reset --hard "$(cat .deploy-state/last-success.txt)"
pnpm install --frozen-lockfile
pm2 startOrReload ops/lobster/pm2/ecosystem.mac.cjs --update-env
bash scripts/mac/healthcheck-lobster.sh
```

Windows:

```powershell
Set-Location $env:LOBSTER_RUNTIME_ROOT
git reset --hard (Get-Content .deploy-state/last-success.txt -Raw).Trim()
pnpm install --frozen-lockfile
pm2 startOrReload ops/lobster/pm2/ecosystem.windows.cjs --update-env
powershell -ExecutionPolicy Bypass -File scripts/windows/healthcheck-lobster.ps1
```

## README draft

Use this short draft for the Lobster runtime repo or host notes:

```md
# Lobster Runtime

This repo keeps the Mac and Windows Lobster agents on the same feature version while allowing platform-specific startup and deployment code.

## Rules

- Develop only in the Git-backed dev checkout.
- Treat the runtime checkout as disposable and hard-sync it from Git.
- Keep `.env`, credentials, logs, and runtime state local to each machine.
- Use `origin/codex/lobster-dev` for cross-host development sync.
- Use `origin/main` for stable runtime deployment.
- Add every meaningful ops change to `ops/devops-log.md`.
- If the other host must follow up, add the task to `ops/sync-manifest.md`.
- Run `pnpm lobster:verify` before deploy.
- If a change touches shared business behavior and the correct resolution is unclear, stop and confirm before deploy.
```
