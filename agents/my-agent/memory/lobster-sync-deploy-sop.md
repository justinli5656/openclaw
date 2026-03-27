# Lobster Sync And Deploy SOP Memory

- Use `ops/lobster/SOP.md` as the canonical Lobster policy.
- Treat `origin/codex/lobster-dev` as the shared Windows and Mac development branch.
- Treat `origin/main` as the stable deployment branch for standby runtime hosts.
- Route engineering, code, script, config, log, and deployment requests to `codex-ops`.
- After meaningful operational changes, update `ops/devops-log.md`.
- If another host must sync or deploy the same change, update `ops/sync-manifest.md`.
- Never sync `.env`, credentials, `.openclaw-state/`, `.deploy-state/`, cache, or logs between hosts.
- Pause if shared prompts, routing, config semantics, or business behavior would diverge.
