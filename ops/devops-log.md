# OpenClaw DevOps Log

This file is the shared engineering and operations log for Windows and Mac Lobster agents.
Append new entries; do not rewrite older entries unless correcting facts.

## 2026-03-25 21:48 Asia/Shanghai | windows-main
- Topic: Gateway startup hardening and port conflict recovery
- Scope:
  - `start-gateway.ps1`
  - `start-gateway-supervisor.ps1`
  - `install-gateway-task.ps1`
  - `check-gateway-port.ps1`
- Problem:
  - Old OpenClaw gateway processes could hold port `4000` for a long time.
  - New startup attempts could hang or fail silently.
  - Memory warmup could block the gateway before the listener came up.
- Actions:
  - Added startup-time port inspection and cleanup for known OpenClaw processes.
  - Added `-ForceTakePort` flow for supervisor and autorun startup.
  - Added `check-gateway-port.ps1` to inspect PID, process name, and command line for the current port owner.
  - Added timeout protection for memory warmup in `start-gateway.ps1`.
  - Re-launched the gateway and verified Feishu channel health.
- Verification:
  - Port `4000` listener restored on `127.0.0.1` and `::1`.
  - `openclaw channels status --probe` returned `Feishu default: enabled, configured, running, works`.
- Reuse notes:
  - On other hosts, prefer a guarded startup wrapper over direct `node openclaw.mjs gateway`.
  - Always keep a port-inspection helper for the gateway port.

## 2026-03-25 21:20 Asia/Shanghai | windows-main
- Topic: Codex + DeepSeek dual-agent deployment
- Scope:
  - `config/openclaw.json`
  - `agents/my-agent/*`
  - `agents/codex-ops/*`
- Problem:
  - A single DeepSeek agent handled both normal chat and engineering execution.
  - Complex coding and DevOps tasks needed a stronger execution path.
- Actions:
  - Kept `main` / Mi-Jiang on `deepseek/deepseek-chat`.
  - Added `codex-ops` workspace and configured `codex-cli/gpt-5.4`.
  - Wired `main` to delegate engineering tasks to `codex-ops`.
- Verification:
  - `openclaw agent --agent codex-ops --message "Reply with exactly: Codex OK" --json` returned `Codex OK`.
- Reuse notes:
  - Keep chat and execution responsibilities separated.
  - Reuse the same Codex CLI path on other Windows hosts only if local auth already exists.

## 2026-03-25 14:45 Asia/Shanghai | windows-main
- Topic: Memory system baseline for Mi-Jiang
- Scope:
  - `config/openclaw.json`
  - `agents/my-agent/MEMORY.md`
  - `agents/my-agent/memory/2026-03-25.md`
- Problem:
  - No persistent memory structure existed for deployment facts or operator preferences.
- Actions:
  - Added long-term memory file and daily memory log.
  - Enabled compaction memory flush and session-aware memory settings.
  - Added `ops/` as a future memory search path for engineering reuse.
- Verification:
  - Memory roots now exist and are readable in the workspace.
- Reuse notes:
  - Stable host facts belong in `MEMORY.md`.
  - Daily operational events belong in date-scoped log files or this DevOps log.

## 2026-03-25 22:17 Asia/Shanghai | windows-main
- Topic: DevOps logging baseline
- Summary: Added shared DevOps log, sync manifest, host notes, and reusable logging helper for Windows/Mac Lobster reuse.
- Files: ops/devops-log.md; ops/sync-manifest.md; ops/hosts/windows-openclaw.md; ops/hosts/mac-lobster-sync.md; append-devops-log.ps1
- Verification: Helper script executed successfully and appended this record.

## 2026-03-26 09:08 Asia/Shanghai | windows-openclaw
- Topic: DeepSeek billing fallback to Codex
- Summary: Converted agents.defaults.model and per-agent model entries to explicit primary/fallback objects, set main fallback to codex-cli/gpt-5.4, pinned codex-ops to codex-cli only, restarted gateway/supervisor, and verified gateway-mode fallback from DeepSeek billing error to Codex with Feishu channel healthy.

## 2026-03-26 10:03 Asia/Shanghai | windows-openclaw
- Topic: Harden Mi-Jiang to Codex routing
- Summary: Updated agents/my-agent/AGENTS.md to make codex-ops delegation mandatory for engineering tasks, added explicit trigger categories and default execution-task routing, and persisted the rule into agents/my-agent/MEMORY.md so DeepSeek stays focused on lightweight dialogue and intent triage.

## 2026-03-26 14:10 Asia/Shanghai | windows-openclaw
- Topic: Dual-platform Lobster dev and runtime baseline
- Summary: Added a lightweight Mac and Windows Lobster kit under ops and scripts, including PM2 ecosystem files, deploy and health-check scripts, scheduled sync examples, verification entrypoints, and a business-facing runbook so both hosts can share Git-managed behavior while keeping platform runtime logic separate.
- Files: ops/lobster/README.md; ops/lobster/RUNBOOK.md; ops/lobster/pm2/ecosystem.mac.cjs; ops/lobster/pm2/ecosystem.windows.cjs; ops/lobster/cron/mac.crontab.example; ops/lobster/cron/windows-wsl.crontab.example; scripts/lobster/check-dual-platform-layout.mjs; scripts/lobster/smoke-runtime.mjs; scripts/mac/check-gateway-port.sh; scripts/mac/start-lobster-runtime.sh; scripts/mac/healthcheck-lobster.sh; scripts/mac/sync-lobster-runtime.sh; scripts/mac/deploy-lobster-runtime.sh; scripts/windows/start-lobster-runtime.ps1; scripts/windows/healthcheck-lobster.ps1; scripts/windows/sync-lobster-runtime.ps1; scripts/windows/deploy-lobster-runtime.ps1; scripts/windows/register-lobster-runtime-task.ps1; .env.example; .gitignore; package.json; ops/sync-manifest.md
- Verification: `node scripts/lobster/check-dual-platform-layout.mjs` and `node scripts/lobster/smoke-runtime.mjs`
- Follow-up: Apply the same runtime baseline on the Mac host, then validate PM2 and scheduled sync with Mac-local credentials and path settings.

## 2026-03-26 14:42 Asia/Shanghai | windows-openclaw
- Topic: Wire dual-platform kit into the real Lobster agent config
- Summary: Added a shared runtime-config renderer that rewrites the current `main` and `codex-ops` workspaces, repo root, gateway port, Feishu websocket settings, and `codex-cli` command for the active host; then connected both Windows and Mac startup paths to that renderer so runtime checkouts no longer point back at the Windows dev repo.
- Files: scripts/lobster/render-runtime-config.mjs; scripts/lobster/test-render-runtime-config.mjs; scripts/lobster/check-dual-platform-layout.mjs; scripts/lobster/smoke-runtime.mjs; start-gateway.ps1; scripts/mac/start-lobster-runtime.sh; .env.example; package.json; ops/lobster/README.md; ops/lobster/RUNBOOK.md; ops/hosts/windows-openclaw.md; ops/hosts/mac-lobster-sync.md; ops/sync-manifest.md
- Verification: `node scripts/lobster/test-render-runtime-config.mjs` and `pnpm lobster:verify`
- Follow-up: On the Mac host, set `LOBSTER_CODEX_COMMAND` if needed and confirm the rendered config points `main` to `agents/my-agent` and `codex-ops` to `agents/codex-ops` under the Mac runtime checkout.

## 2026-03-26 15:02 Asia/Shanghai | windows-openclaw
- Topic: Prepare Mac-first sync and deploy instruction pack
- Summary: Added a plain-text command pack for the Mac OpenClaw agent so the host can execute first-time sync, local env setup, deploy, verification, and rollback in a fixed order without manual reformatting.
- Files: ops/lobster/mac-first-sync-and-deploy.txt
- Verification: Instruction pack written under `ops/lobster/` for direct forwarding to the Mac host.

## 2026-03-27 15:35 Asia/Shanghai | windows-openclaw
- Topic: Standardize Lobster cross-host SOP, memory, and agent workflow
- Summary: Added a canonical Lobster cross-host SOP, a repo-local Lobster sync/deploy skill, agent long-term memory pointers, and updated the README, runbook, sync manifest, and Mac command pack to separate `origin/codex/lobster-dev` development sync from `origin/main` stable deployment. The steady-state deploy rule now points hosts at the runtime checkout so deploy tooling matches the stable branch being executed.
- Files: ops/lobster/SOP.md; .agents/skills/lobster-sync-deploy/SKILL.md; agents/my-agent/memory/lobster-sync-deploy-sop.md; agents/codex-ops/memory/lobster-sync-deploy-sop.md; agents/my-agent/TOOLS.md; agents/codex-ops/TOOLS.md; tools.md; ops/lobster/README.md; ops/lobster/RUNBOOK.md; ops/sync-manifest.md; ops/lobster/mac-first-sync-and-deploy.txt; scripts/lobster/check-dual-platform-layout.mjs
- Verification: `node scripts/lobster/check-dual-platform-layout.mjs` and `node scripts/lobster/smoke-runtime.mjs`
