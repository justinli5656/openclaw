# Codex Ops Memory

## Environment Facts

- Primary workspace: `C:\Users\m1312\openclaw-auto`
- Host environment: Windows PowerShell
- Local gateway port: `4000`
- Feishu integration mode: `websocket`

## Role Notes

- Codex Ops handles repository execution work: code changes, scripts, deployment steps, diagnostics, and automation.
- Shared long-term rules live in `agents/shared-memory.md`; inherit them instead of duplicating them here.
- OpenClaw remains the default project-facing orchestrator unless the user talks to Codex directly for implementation.

## Local Writing Rules

- Keep stable execution facts and local operational notes in this file.
- Put cross-agent long-term rules in `agents/shared-memory.md`.
- Put task-specific checkpoint and handoff state in the checkpoint bundle rather than here.
