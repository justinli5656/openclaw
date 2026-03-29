---
name: lobster-sync-deploy
description: Standard workflow for Lobster cross-host development sync, stable deployment, Mac and Windows branch roles, and pause conditions.
---

# Lobster Sync And Deploy

Use this skill when the task involves Lobster cross-host development sync, stable deployment, Mac and Windows compatibility, runtime rollback, or handoff between the two hosts.

## Core policy

- Treat `ops/lobster/SOP.md` as the canonical source of truth.
- Use `origin/codex/lobster-dev` for development sync between Windows and Mac.
- Use `origin/main` for stable runtime deployment.
- Keep runtime state, `.env`, credentials, `.openclaw-state/`, and `.deploy-state/` local to each host.

## Required files

- `ops/lobster/SOP.md`
- `ops/lobster/RUNBOOK.md`
- `ops/sync-manifest.md`
- `ops/devops-log.md`
- `scripts/mac/deploy-lobster-runtime.sh`
- `scripts/windows/deploy-lobster-runtime.ps1`
- `scripts/lobster/check-dual-platform-layout.mjs`

## Execution flow

1. Identify the business goal, scope, core-logic risk, smallest files, and smallest verification.
2. Change shared files first, then platform-specific files.
3. Run `pnpm lobster:verify` plus the smallest direct test for the touched behavior.
4. Run `pnpm lobster:sync-curate -- --files <changed-file> ...` or let the script auto-detect the current change set when Git is available.
5. Append `ops/devops-log.md`.
6. If another host must follow up, review the refreshed `ops/sync-manifest.md` and `ops/lobster/sync-pack/auto-sync-pack.md`.
7. Promote approved revisions from `origin/codex/lobster-dev` to `origin/main`.
8. Trigger deployment from the runtime checkout so the deploy tooling matches the target `origin/main` revision.

## Auto-fix boundary

- Auto-fix path, dependency, scheduler, port, process, and runtime directory issues.
- Do not auto-edit shared prompts, routing, config semantics, or other core behavior when the correct resolution is unclear.

## Validation rule

- Always run `pnpm lobster:verify` before stable deployment.
- Prefer the narrowest additional behavior check that proves the change.
- If verification fails, do not deploy.
