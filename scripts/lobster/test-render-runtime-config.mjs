import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import process from "node:process";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const repoRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
  "..",
);
const nodeExe =
  process.execPath || path.join(process.env.ProgramFiles || "C:/Program Files", "nodejs", "node.exe");
const scriptPath = path.join(repoRoot, "scripts/lobster/render-runtime-config.mjs");
const inputPath = path.join(repoRoot, "config/openclaw.json");
const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "lobster-config-test-"));

function runCase({ platformName, repoPath, codexCommand }) {
  const outputPath = path.join(
    tempDir,
    `${platformName.replace(/[^a-z0-9]/gi, "_")}.json`,
  );
  const env = {
    ...process.env,
    LOBSTER_RUNTIME_PLATFORM: platformName,
    LOBSTER_CODEX_COMMAND: codexCommand,
    LOBSTER_GATEWAY_PORT: "4010",
    FEISHU_DOMAIN: "feishu",
  };

  const result = spawnSync(
    nodeExe,
    [
      scriptPath,
      "--input",
      inputPath,
      "--output",
      outputPath,
      "--repo-root",
      repoPath,
      "--platform",
      platformName,
    ],
    {
      cwd: repoRoot,
      env,
      encoding: "utf8",
    },
  );

  assert.equal(result.status, 0, result.stderr || result.stdout);
  const config = JSON.parse(fs.readFileSync(outputPath, "utf8"));
  assert.equal(config.agents.defaults.repoRoot, repoPath.replace(/\\/g, "/"));
  assert.equal(
    config.agents.defaults.workspace,
    `${repoPath.replace(/\\/g, "/")}/agents/my-agent`,
  );
  assert.equal(
    config.agents.list.find((agent) => agent.id === "main").workspace,
    `${repoPath.replace(/\\/g, "/")}/agents/my-agent`,
  );
  assert.equal(
    config.agents.list.find((agent) => agent.id === "codex-ops").workspace,
    `${repoPath.replace(/\\/g, "/")}/agents/codex-ops`,
  );
  assert.equal(
    config.agents.defaults.cliBackends["codex-cli"].command,
    codexCommand,
  );
  assert.equal(config.gateway.port, 4010);
}

runCase({
  platformName: "windows",
  repoPath: "C:/lobster-runtime",
  codexCommand: "C:/Users/test/.codex/.sandbox-bin/codex.exe",
});

runCase({
  platformName: "darwin",
  repoPath: "/Users/test/lobster-runtime",
  codexCommand: "/Users/test/.codex/.sandbox-bin/codex",
});

fs.rmSync(tempDir, { recursive: true, force: true });
console.log("Lobster runtime config render test passed.");
