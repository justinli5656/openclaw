# Mac Lobster Sync Notes

## Purpose
- Track which Windows-side changes should be mirrored to the Mac Lobster deployment.

## Suggested baseline
- Mirror the shared DevOps log structure under the same repo path if both hosts use git sync.
- Keep persona and execution-agent separation consistent across hosts.
- Mirror the actual agent IDs and workspaces:
  - `main` -> `agents/my-agent`
  - `codex-ops` -> `agents/codex-ops`
- Translate host-specific startup scripts:
  - Windows: PowerShell + process cleanup by PID and command line
  - macOS: shell / launchd + `lsof` based port ownership checks
- Set `LOBSTER_CODEX_COMMAND` to the Mac-local Codex binary if the default path is wrong.

## Next actions
- Confirm the Mac Lobster repo path and gateway port.
- Confirm whether the Mac host already has Codex CLI or another execution backend.
- Validate `scripts/lobster/render-runtime-config.mjs` on the Mac host against the real runtime path.
- Mirror only repo-scoped files first; avoid copying `.openclaw-state` across hosts.
