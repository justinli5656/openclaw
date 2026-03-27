# Cross-Host Sync Manifest

## Canonical policy

- `ops/lobster/SOP.md` is the source of truth for Lobster cross-host sync and deployment.
- `.agents/skills/lobster-sync-deploy/SKILL.md` is the reusable agent workflow for the same policy.
- `agents/my-agent/memory/lobster-sync-deploy-sop.md` and `agents/codex-ops/memory/lobster-sync-deploy-sop.md` keep the policy in long-term agent memory.

## Branch model

- `origin` points to the operator-owned fork used by both hosts.
- `upstream` points to `https://github.com/openclaw/openclaw.git`.
- `origin/codex/lobster-dev` is the shared development branch for Windows and Mac.
- `origin/main` is the stable deployment branch for runtime hosts.
- Development sync uses `origin/codex/lobster-dev`.
- Stable deployment uses `origin/main`.

## Sync sources

- `ops/devops-log.md`
- `ops/lobster/*`
- `.agents/skills/lobster-sync-deploy/SKILL.md`
- `agents/my-agent/memory/lobster-sync-deploy-sop.md`
- `agents/codex-ops/memory/lobster-sync-deploy-sop.md`
- `ops/hosts/windows-openclaw.md`
- `ops/hosts/mac-lobster-sync.md`
- `config/openclaw.json`
- `start-gateway.ps1`
- `start-gateway-supervisor.ps1`
- `install-gateway-task.ps1`
- `check-gateway-port.ps1`
- `scripts/lobster/*`
- `scripts/mac/*`
- `scripts/windows/*`
- `agents/my-agent/*`
- `agents/codex-ops/*`

## Standard handoff rules

- Append every meaningful OpenClaw or Codex iteration to `ops/devops-log.md`.
- If a change is Windows-specific or Mac-specific, record why it stays platform-local.
- If another host must continue development, sync `origin/codex/lobster-dev`.
- If another host must self-deploy, wait until the approved revision is promoted to `origin/main`.
- Prefer Git-based sync for repo files. Do not hand-copy repo code between hosts.
- Keep `.env`, credentials, `.openclaw-state/`, `.deploy-state/`, cache, and logs machine-local.

## Standing cross-host checks

- Keep `main` mapped to `agents/my-agent`.
- Keep `codex-ops` mapped to `agents/codex-ops`.
- Validate `scripts/lobster/render-runtime-config.mjs` on each host after path or startup changes.
- Verify the target host can resolve `node`, `pnpm`, `pm2`, and `codex` before stable deployment.
- Trigger steady-state deployment from the runtime checkout so deploy tooling matches the target `origin/main` revision.

## Current follow-up queue

- Keep the Lobster SOP files and skill in sync on both hosts.
- Before each future cross-host release, run `pnpm lobster:verify` and the smallest direct behavior test for the changed surface.
- Pause when a platform workaround would force a shared prompt, routing, or config semantic change.

## Last updated

- 2026-03-27 15:35 Asia/Shanghai by windows-openclaw
