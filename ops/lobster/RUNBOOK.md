# Lobster Daily Runbook

This runbook is for routine business-side engineering work. It assumes shared behavior must stay aligned across Mac and Windows, while startup and deployment stay platform-specific.

## 1. Start a new optimization

Always write the task down in this format first:

1. Optimization goal
2. Scope: shared, Mac, Windows
3. Whether core logic is involved
4. Smallest files to touch
5. Smallest verification needed
6. Whether deployment is allowed or must pause

If the task changes prompts, routing rules, shared config meaning, or shared workflow semantics and the right answer is not obvious, stop and switch into confirmation mode.

## 2. Make the smallest safe change

- Update shared files first.
- Add Mac or Windows adapters only where needed.
- Do not mix unrelated cleanups into the same change.
- Do not hand-edit the runtime checkout.

## 3. Run the minimum verification

From the dev repo:

```bash
pnpm lobster:verify
```

This kit-level verification checks:

- Required files exist
- Deploy scripts still include lock, sync, test, restart, health-check, and rollback stages
- PM2 and scheduling examples remain present
- The real `main` and `codex-ops` config rewrites correctly for Windows and Mac runtime roots

If you also changed real agent logic, run the smallest repo test that covers the touched behavior before deploy.

## 4. Deploy

Mac:

```bash
bash scripts/mac/deploy-lobster-runtime.sh
```

Windows:

```powershell
powershell -ExecutionPolicy Bypass -File scripts/windows/deploy-lobster-runtime.ps1
```

Both deploy scripts:

- Take a deploy lock
- Sync the runtime checkout from Git
- Install dependencies
- Run `pnpm lobster:verify`
- Reload PM2
- Run health checks
- Update the last-success snapshot
- Roll back automatically if something breaks

## 5. After every meaningful change

- Append an entry to `ops/devops-log.md`
- If the other host must mirror part of the change, add it to `ops/sync-manifest.md`
- Keep local credentials and `.env` out of Git

## 6. Pause conditions

Pause and ask for confirmation if any of these happen:

- Shared business logic conflicts with an earlier change
- Prompt or rule changes may alter behavior semantics
- The same feature appears to need different shared behavior on Mac and Windows
- Tests suggest a shared capability regressed
- A platform-specific fix only works by changing shared core logic

When paused, report:

1. What conflicts
2. Which files are involved
3. Whether it is an engineering issue or a business-logic issue
4. One to three candidate resolutions

## 7. First-time host setup

Mac:

```bash
cp .env.example .env
pnpm install
pm2 start ops/lobster/pm2/ecosystem.mac.cjs --only lobster-runtime-mac
pm2 save
crontab ops/lobster/cron/mac.crontab.example
```

Windows:

```powershell
Copy-Item .env.example .env
pnpm install
pm2 start ops/lobster/pm2/ecosystem.windows.cjs --only lobster-runtime-windows
pm2 save
powershell -ExecutionPolicy Bypass -File scripts/windows/register-lobster-runtime-task.ps1
```

## 8. Manual rollback

Use the last good revision if the host did not self-recover:

Mac:

```bash
cd "$LOBSTER_RUNTIME_ROOT"
git reset --hard "$(cat .deploy-state/last-success.txt)"
pnpm install --frozen-lockfile
pm2 startOrReload ops/lobster/pm2/ecosystem.mac.cjs --update-env
bash scripts/mac/healthcheck-lobster.sh
```

Windows:

```powershell
Set-Location $env:LOBSTER_RUNTIME_ROOT
git reset --hard (Get-Content .deploy-state/last-success.txt -Raw).Trim()
pnpm install --frozen-lockfile
pm2 startOrReload ops/lobster/pm2/ecosystem.windows.cjs --update-env
powershell -ExecutionPolicy Bypass -File scripts/windows/healthcheck-lobster.ps1
```
