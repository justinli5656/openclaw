import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

const repoRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
  "..",
);

function readFile(relativePath) {
  return fs.readFileSync(path.join(repoRoot, relativePath), "utf8");
}

function expectTokens(relativePath, tokens) {
  const content = readFile(relativePath);
  const missing = tokens.filter((token) => !content.includes(token));
  if (missing.length === 0) {
    return;
  }

  console.error(`Smoke check failed for ${relativePath}. Missing:`);
  for (const token of missing) {
    console.error(`- ${token}`);
  }
  process.exit(1);
}

expectTokens("scripts/mac/deploy-lobster-runtime.sh", [
  ".deploy-state",
  "deploy.lock",
  "last-success.txt",
  "sync-lobster-runtime.sh",
  "pnpm install --frozen-lockfile",
  "pnpm lobster:verify",
  "pm2 startOrReload",
  "healthcheck-lobster.sh",
  "rollback",
]);

expectTokens("scripts/windows/deploy-lobster-runtime.ps1", [
  ".deploy-state",
  "deploy.lock",
  "last-success.txt",
  "sync-lobster-runtime.ps1",
  "pnpm install --frozen-lockfile",
  "pnpm lobster:verify",
  "pm2 startOrReload",
  "healthcheck-lobster.ps1",
  "Invoke-Rollback",
]);

expectTokens("scripts/mac/check-gateway-port.sh", [
  "lsof",
  "-i :",
]);

expectTokens("scripts/mac/start-lobster-runtime.sh", [
  "render-runtime-config.mjs",
  "OPENCLAW_CONFIG_PATH",
  "OPENCLAW_STATE_DIR",
]);

expectTokens("start-gateway.ps1", [
  "render-runtime-config.mjs",
  "OPENCLAW_CONFIG_PATH",
  "LOBSTER_RUNTIME_PLATFORM",
]);

expectTokens("ops/lobster/README.md", [
  "~/projects/lobster-dev",
  "~/services/lobster-runtime",
  "pm2",
  "crontab",
  "Roll back automatically",
]);

console.log("Lobster runtime smoke check passed.");
