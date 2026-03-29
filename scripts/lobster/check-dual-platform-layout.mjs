import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

const repoRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
  "..",
);

const requiredFiles = [
  ".agents/skills/lobster-sync-curator/SKILL.md",
  ".agents/skills/lobster-sync-deploy/SKILL.md",
  "agents/my-agent/memory/lobster-sync-deploy-sop.md",
  "agents/codex-ops/memory/lobster-sync-deploy-sop.md",
  "ops/lobster/SOP.md",
  "ops/lobster/README.md",
  "ops/lobster/RUNBOOK.md",
  "ops/lobster/sync-pack/auto-sync-pack.md",
  "ops/lobster/mac-first-sync-and-deploy.txt",
  "ops/lobster/pm2/ecosystem.mac.cjs",
  "ops/lobster/pm2/ecosystem.windows.cjs",
  "ops/lobster/cron/mac.crontab.example",
  "ops/lobster/cron/windows-wsl.crontab.example",
  "scripts/mac/check-gateway-port.sh",
  "scripts/mac/start-lobster-runtime.sh",
  "scripts/mac/healthcheck-lobster.sh",
  "scripts/mac/sync-lobster-runtime.sh",
  "scripts/mac/deploy-lobster-runtime.sh",
  "scripts/windows/start-lobster-runtime.ps1",
  "scripts/windows/healthcheck-lobster.ps1",
  "scripts/windows/sync-lobster-runtime.ps1",
  "scripts/windows/deploy-lobster-runtime.ps1",
  "scripts/windows/register-lobster-runtime-task.ps1",
  "scripts/lobster/render-runtime-config.mjs",
  "scripts/lobster/test-render-runtime-config.mjs",
  "scripts/lobster/check-dual-platform-layout.mjs",
  "scripts/lobster/curate-sync-plan.mjs",
  "scripts/lobster/smoke-runtime.mjs",
];

const requiredEnvTokens = [
  "LOBSTER_DEV_ROOT",
  "LOBSTER_RUNTIME_ROOT",
  "LOBSTER_GIT_BRANCH",
  "LOBSTER_GATEWAY_PORT",
  "LOBSTER_PM2_APP_NAME",
  "LOBSTER_CODEX_COMMAND",
  "LOBSTER_FORCE_TAKE_PORT",
];

const requiredPackageScripts = [
  "lobster:check",
  "lobster:smoke",
  "lobster:test-config",
  "lobster:verify",
];

const missingFiles = requiredFiles.filter(
  (file) => !fs.existsSync(path.join(repoRoot, file)),
);
if (missingFiles.length > 0) {
  console.error("Missing required Lobster files:");
  for (const file of missingFiles) {
    console.error(`- ${file}`);
  }
  process.exit(1);
}

const envExample = fs.readFileSync(path.join(repoRoot, ".env.example"), "utf8");
const missingEnvTokens = requiredEnvTokens.filter(
  (token) => !envExample.includes(token),
);
if (missingEnvTokens.length > 0) {
  console.error("Missing Lobster env example tokens:");
  for (const token of missingEnvTokens) {
    console.error(`- ${token}`);
  }
  process.exit(1);
}

const packageJson = JSON.parse(
  fs.readFileSync(path.join(repoRoot, "package.json"), "utf8"),
);
const scripts = packageJson.scripts ?? {};
const missingScripts = requiredPackageScripts.filter(
  (scriptName) => !(scriptName in scripts),
);
if (missingScripts.length > 0) {
  console.error("Missing package.json scripts:");
  for (const scriptName of missingScripts) {
    console.error(`- ${scriptName}`);
  }
  process.exit(1);
}

console.log("Lobster dual-platform layout check passed.");
