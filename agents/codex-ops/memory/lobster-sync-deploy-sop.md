# Lobster Sync And Deploy SOP Memory

- Use `ops/lobster/SOP.md` and `.agents/skills/lobster-sync-deploy/SKILL.md` for all Lobster cross-host work.
- Development sync happens on `origin/codex/lobster-dev`.
- Stable runtime deployment happens on `origin/main`.
- Shared files change first; Mac and Windows adapters follow only where needed.
- Run `pnpm lobster:verify` plus the smallest direct behavior test before promotion or deployment.
- Deploy from the runtime checkout when possible so deploy tooling matches the target stable revision.
- Auto-fix environment, path, dependency, scheduler, process, port, and runtime directory problems.
- Pause on shared prompt, routing, config semantic, or business-logic conflicts.
- Append `ops/devops-log.md` and update `ops/sync-manifest.md` for cross-host follow-up.
