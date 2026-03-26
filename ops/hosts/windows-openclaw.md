# Windows Host Notes

## Host role
- Primary Windows OpenClaw development host
- Repo root: `C:\Users\m1312\openclaw-auto`

## Runtime facts
- Gateway port: `4000`
- Feishu mode: `websocket`
- Main chat agent: `main` / Mi-Jiang
- Execution agent: `codex-ops`
- Runtime config renderer: `scripts/lobster/render-runtime-config.mjs`

## Operations notes
- Do not start the gateway with a raw `node openclaw.mjs gateway` command unless debugging.
- Preferred startup path:
  - `start-gateway.ps1`
  - or `start-gateway-supervisor.ps1 -ForceTakePort`
- Use `check-gateway-port.ps1` before manual process cleanup.
- `start-gateway.ps1` now renders a runtime-local config before launch so runtime clones do not keep pointing at `C:/Users/m1312/openclaw-auto`.

## Cross-host notes
- This host contains the most up-to-date Windows-specific startup and recovery scripts.
- Port cleanup logic here should be adapted, not copied verbatim, for macOS.
