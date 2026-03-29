# Lobster Cross-Host SOP

This is the canonical policy for Lobster cross-host development sync and stable deployment.

## Goals

- Keep Windows and Mac aligned at the feature level.
- Separate development sync from stable deployment.
- Reduce compatibility drift by checking branch, environment, and binary assumptions before deploy.
- Preserve service availability with lock, health check, and rollback steps.

## Canonical Git model

- `origin` must point to the operator-owned fork that both hosts can push.
- `upstream` must point to `https://github.com/openclaw/openclaw.git`.
- `origin/codex/lobster-dev` is the shared Windows and Mac development branch.
- `origin/main` is the stable deployment branch.
- Development checkouts may work on `origin/codex/lobster-dev`.
- Runtime checkouts must deploy only `origin/main`.

## Host roles

- Each host may act as a development host, a standby deployment host, or both at different times.
- Each host keeps two repo roots:
  - a Git-backed development checkout
  - a disposable runtime checkout
- Runtime checkouts are never hand-edited.
- `.env`, credentials, `.openclaw-state/`, `.deploy-state/`, cache, and logs stay machine-local.

## Standard workflow

1. Start work from `origin/codex/lobster-dev`.
2. Record the task in this order:
   - business goal
   - scope: shared, Mac, Windows
   - whether core logic is involved
   - smallest files to touch
   - smallest verification required
3. Change shared logic first, then platform adapters.
4. Run `pnpm lobster:verify` plus the smallest direct behavior test for the touched surface.
5. Run `pnpm lobster:sync-curate -- --files <changed-file> ...` or let it auto-detect the active Git change set when available.
6. Append `ops/devops-log.md`.
7. If another host must follow up, review the refreshed `ops/sync-manifest.md` and `ops/lobster/sync-pack/auto-sync-pack.md`.
8. Promote deployable commits from `origin/codex/lobster-dev` to `origin/main`.
9. Standby hosts deploy only after `origin/main` has the approved revision.

## Compatibility guardrails

- Shared files stay in `agents/`, `config/`, `ops/`, and `scripts/lobster/`.
- Mac-only operational files stay in `scripts/mac/`.
- Windows-only operational files stay in `scripts/windows/`, `start-gateway*.ps1`, and `check-gateway-port.ps1`.
- Do not copy platform-specific startup files, credential files, or runtime state across hosts.
- If a platform fix appears to require a shared behavior change, stop and confirm before editing shared prompts, rules, or routing.

## Deploy preflight

Before a stable deployment, confirm:

- the target host can resolve `node`, `pnpm`, `pm2`, and `codex`
- local `.env` exists on the target host
- the target runtime is configured to deploy `origin/main`
- `pnpm lobster:verify` passes

## Deployment rule

- First-time bootstrap may start from the development checkout.
- Steady-state deployments should be triggered from the runtime checkout:
  - Mac: `bash scripts/mac/deploy-lobster-runtime.sh`
  - Windows: `powershell -ExecutionPolicy Bypass -File scripts/windows/deploy-lobster-runtime.ps1`
- This keeps the deploy tooling aligned with the same `origin/main` revision that the runtime is about to run.

## Rollback rule

- If deployment fails, keep the last known good runtime revision.
- Runtime deploy scripts must roll back automatically and rerun health checks.
- Manual rollback uses `.deploy-state/last-success.txt`.

## Pause conditions

Pause and wait for confirmation if any of these are true:

- shared business logic conflicts with another change
- prompt, rule, or config semantics would change
- Mac and Windows appear to need different shared behavior
- tests suggest a shared capability regressed
- a platform workaround only works by mutating core shared logic

## Mac execution rule

- Mac follows the same branch model as Windows.
- Daily development sync uses `origin/codex/lobster-dev`.
- Stable deployment uses `origin/main`.
- The first-time Mac bootstrap guide lives in `ops/lobster/mac-first-sync-and-deploy.txt`.

## Canonical references

- `ops/lobster/SOP.md`
- `.agents/skills/lobster-sync-deploy/SKILL.md`
- `agents/my-agent/memory/lobster-sync-deploy-sop.md`
- `agents/codex-ops/memory/lobster-sync-deploy-sop.md`
