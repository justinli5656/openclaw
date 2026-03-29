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

## 2026-03-27 10:03 Asia/Shanghai | windows-openclaw
- Topic: Prepare Mac rule sync pack
- Summary: Created ops/lobster/sync-pack with codex-global-AGENTS.md, repo-root-AGENTS.header.md, and README.md so the Mac Lobster host can mirror the new global Codex policy and repo-level Lobster header via Git instead of manual copy. Mac placement target: ~/.codex/AGENTS.md and repo-root AGENTS.md header merge.

## 2026-03-27 16:11 Asia/Shanghai | windows-openclaw
- Topic: Codex delivery policy upgrade
- Summary: Extended the global Codex AGENTS policy and agents/codex-ops instructions with mandatory pre-code analysis, structured requirement design, staged delivery flow, backend/API planning, frontend UI quality constraints, and continuous simplification rules. Updated the Mac sync-pack copy and codex-ops memory so the behavior is durable across hosts and sessions.

## 2026-03-27 16:13 Asia/Shanghai | windows-openclaw
- Topic: OpenClaw orchestration policy upgrade
- Summary: Updated agents/my-agent/AGENTS.md and MEMORY.md so the main OpenClaw agent acts as project lead and architecture coordinator: goal parsing, task decomposition, phased delivery, UI quality gating, complexity control, and corrective routing before handing execution to codex-ops.

## 2026-03-27 20:10 Asia/Shanghai | windows-openclaw
- Topic: Interaction design policy upgrade
- Summary: Updated Codex global policy, codex-ops agent/memory, and OpenClaw main agent/memory with mandatory interaction-loop, page-state, conversational UX, automation visibility, feedback, first-use guidance, and progressive-disclosure rules. Added explicit rejection criteria so incomplete interaction design is sent back for revision.

## 2026-03-27 20:16 Asia/Shanghai | windows-openclaw
- Topic: Add interaction-quality skill
- Summary: Created repo-local skill .agents/skills/interaction-quality with trigger-focused SKILL.md and agents/openai.yaml, and registered it in tools.md. The skill standardizes interaction-loop completeness, state coverage, AI chat recoverability, automation/task visibility, user feedback, first-use guidance, and progressive disclosure checks for OpenClaw and Codex workflows.

## 2026-03-27 20:19 Asia/Shanghai | windows-openclaw
- Topic: Lightweight quality scoring policy
- Summary: Updated Codex global policy, codex-ops agent/memory, and OpenClaw main agent/memory with a three-level quality scoring system: L1 lightweight checks by default, L2 only at design/page/module checkpoints, and L3 only before delivery. Standardized the five scoring dimensions, compact scoring output, mandatory rejection conditions, and token-efficiency rules.

## 2026-03-27 20:20 Asia/Shanghai | windows-openclaw
- Topic: Auto-trigger quality scoring
- Summary: Refined the quality scoring policy across Codex global rules, codex-ops, and the OpenClaw main agent so scoring is not continuous by default. Added explicit stage triggers, delivery triggers, risk-based L2 auto-triggers, score<=3 rejection, and clearer token-efficiency guidance.

## 2026-03-27 23:51 Asia/Shanghai | windows-openclaw
- Topic: Post-project retrospective memory
- Summary: Added a lightweight post-project retrospective and self-evolution mechanism to agents/my-agent/MEMORY.md and agents/codex-ops/MEMORY.md. Projects must now enter a fixed closeout phase after delivery, using six review dimensions, compact output, experience grading (L1/L2/L3), and rule/template extraction focused on preventing repeated rework.

## 2026-03-27 23:54 Asia/Shanghai | windows-openclaw
- Topic: Interaction-quality skill includes OpenClaw
- Summary: Updated .agents/skills/interaction-quality so it explicitly serves both OpenClaw coordination and Codex implementation workflows, and added matching long-term memory notes to agents/my-agent/MEMORY.md and agents/codex-ops/MEMORY.md so the skill is treated as a shared OpenClaw capability rather than a Codex-only rule set.

## 2026-03-27 23:55 Asia/Shanghai | windows-openclaw
- Topic: Add retrospective skill
- Summary: Created repo-local skill .agents/skills/retrospective with a compact post-project review workflow for OpenClaw and Codex. The skill standardizes six retrospective dimensions, compact output, L1/L2/L3 experience grading, and follow-up extraction into rules, SOPs, templates, scoring updates, or agent-workflow changes.

## 2026-03-28 11:14 Asia/Shanghai | windows-openclaw
- Topic: Long-task control SOP
- Summary: Integrated a staged long-task control SOP into Codex and OpenClaw rules and memory. Added mandatory /plan, /checkpoint, /handoff behavior, 60-minute checkpoint guidance, file-based context externalization, interruption triggers, and reusable templates under ops/lobster/templates for checkpoint, next prompt, handoff, lessons learned, and process improvement.

## 2026-03-28 11:19 Asia/Shanghai | windows-openclaw
- Topic: Control-console process binding
- Summary: Bound apps/control-console to the staged control mechanism by adding a directory-level AGENTS.md and a CLAUDE.md fallback copy. The control frontend now defaults to /plan, /checkpoint, /handoff, interaction-quality review, auto-trigger scoring, and retrospective closeout. Also recorded the binding in both OpenClaw and Codex long-term memory. CLAUDE.md is a same-content fallback because Windows symlink creation was blocked by local privilege policy.
