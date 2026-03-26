# Cross-Host Sync Manifest

## Purpose
- Share Windows-side OpenClaw engineering changes with the Mac Lobster deployment.
- Give other agents a stable place to look for reusable DevOps context.

## Sync sources
- `ops/devops-log.md`
- `ops/lobster/*`
- `ops/hosts/windows-openclaw.md`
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

## Sync rules
- Append every meaningful OpenClaw or Codex iteration to `ops/devops-log.md`.
- If a change is Windows-specific, record why it is Windows-only.
- If a change should be mirrored on the Mac Lobster host, add a task in the `Pending Mac Sync` section.
- Prefer git-based sync for repo files; avoid one-off manual copy when possible.

## Pending Mac Sync
- Recreate the dual-agent pattern on Mac:
  - primary chat agent
  - coding / DevOps execution agent
- Mirror the hardened routing policy:
  - lightweight dialogue stays on the chat agent
  - any code, script, deployment, config, log, command-execution, or troubleshooting request must route to the Codex execution agent first
  - persist the routing rule in both `agents/<chat-agent>/AGENTS.md` and `agents/<chat-agent>/MEMORY.md`
- Port the DevOps logging convention to the Mac host.
- Review startup scripts and translate Windows-specific port-handling logic into macOS equivalents.
- Verify the Mac host's gateway port strategy and conflict diagnosis flow.
- Bootstrap the new dual-platform PM2 and deploy flow on the Mac host.
- Keep runtime `.env`, credentials, and `.deploy-state/` machine-local on both hosts.
- Validate the rendered runtime config on Mac so `main` and `codex-ops` use the Mac runtime checkout and Mac-local Codex binary.

## Last updated
- 2026-03-26 14:42 Asia/Shanghai by windows-openclaw
