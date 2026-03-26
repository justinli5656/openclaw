import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import process from "node:process";

function parseArgs(argv) {
  const result = {};
  for (let index = 0; index < argv.length; index += 1) {
    const token = argv[index];
    if (!token.startsWith("--")) {
      continue;
    }

    const key = token.slice(2);
    const value = argv[index + 1];
    if (value === undefined || value.startsWith("--")) {
      result[key] = true;
      continue;
    }

    result[key] = value;
    index += 1;
  }
  return result;
}

function normalizePath(value) {
  return String(value).replace(/\\/g, "/");
}

function resolveRepoRootInput(rawValue, platformName) {
  const value = String(rawValue || "");
  if (platformName === "darwin" && value.startsWith("/")) {
    return normalizePath(value);
  }
  if (/^[A-Za-z]:[\\/]/.test(value)) {
    return normalizePath(value);
  }
  return normalizePath(path.resolve(value));
}

function repoRelativePath(baseRepoRoot, workspacePath) {
  if (typeof workspacePath !== "string" || workspacePath.length === 0) {
    return null;
  }

  const normalizedWorkspace = normalizePath(workspacePath);
  const normalizedBaseRepoRoot = normalizePath(baseRepoRoot).replace(/\/+$/, "");
  if (
    normalizedWorkspace === normalizedBaseRepoRoot ||
    normalizedWorkspace.startsWith(`${normalizedBaseRepoRoot}/`)
  ) {
    return normalizedWorkspace.slice(normalizedBaseRepoRoot.length + 1);
  }

  const agentsIndex = normalizedWorkspace.indexOf("/agents/");
  if (agentsIndex >= 0) {
    return normalizedWorkspace.slice(agentsIndex + 1);
  }

  return null;
}

function rewriteWorkspace(baseRepoRoot, targetRepoRoot, workspacePath) {
  const relativePath = repoRelativePath(baseRepoRoot, workspacePath);
  if (!relativePath) {
    return workspacePath;
  }

  return normalizePath(path.posix.join(normalizePath(targetRepoRoot), relativePath));
}

function ensureObject(parent, key) {
  if (
    parent[key] === null ||
    parent[key] === undefined ||
    typeof parent[key] !== "object" ||
    Array.isArray(parent[key])
  ) {
    parent[key] = {};
  }
  return parent[key];
}

function getDefaultCodexCommand(platformName) {
  const homeDir = normalizePath(os.homedir());
  if (platformName === "windows") {
    return `${homeDir}/.codex/.sandbox-bin/codex.exe`;
  }
  return `${homeDir}/.codex/.sandbox-bin/codex`;
}

function resolvePlatform(inputPlatform) {
  const value = String(inputPlatform || process.platform).toLowerCase();
  if (value === "win32" || value === "windows") {
    return "windows";
  }
  if (value === "darwin" || value === "mac" || value === "macos") {
    return "darwin";
  }
  return value;
}

const args = parseArgs(process.argv.slice(2));
const inputPath = path.resolve(String(args.input || "config/openclaw.json"));
const outputPath = path.resolve(
  String(args.output || "config/.runtime.openclaw.json"),
);
const platformName = resolvePlatform(
  args.platform || process.env.LOBSTER_RUNTIME_PLATFORM,
);
const targetRepoRoot = resolveRepoRootInput(
  args["repo-root"] || process.cwd(),
  platformName,
);
const port = Number.parseInt(
  String(process.env.LOBSTER_GATEWAY_PORT || args.port || ""),
  10,
);

const rawConfig = fs.readFileSync(inputPath, "utf8");
const runtimeConfig = JSON.parse(rawConfig);
const baseRepoRoot = normalizePath(
  runtimeConfig?.agents?.defaults?.repoRoot || targetRepoRoot,
);

if (runtimeConfig.agents?.defaults) {
  runtimeConfig.agents.defaults.repoRoot = targetRepoRoot;
  runtimeConfig.agents.defaults.workspace = rewriteWorkspace(
    baseRepoRoot,
    targetRepoRoot,
    runtimeConfig.agents.defaults.workspace,
  );
}

if (Array.isArray(runtimeConfig.agents?.list)) {
  for (const agent of runtimeConfig.agents.list) {
    agent.workspace = rewriteWorkspace(
      baseRepoRoot,
      targetRepoRoot,
      agent.workspace,
    );
  }
}

const cliBackends = ensureObject(runtimeConfig.agents.defaults, "cliBackends");
const codexBackend = ensureObject(cliBackends, "codex-cli");
codexBackend.command =
  process.env.LOBSTER_CODEX_COMMAND || getDefaultCodexCommand(platformName);

if (Number.isFinite(port)) {
  const gateway = ensureObject(runtimeConfig, "gateway");
  gateway.port = port;
}

const feishuAppId = process.env.FEISHU_APP_ID;
const feishuAppSecret = process.env.FEISHU_APP_SECRET;
const feishuDomain = process.env.FEISHU_DOMAIN || "feishu";
const channels = ensureObject(runtimeConfig, "channels");
const feishu = ensureObject(channels, "feishu");
const accounts = ensureObject(feishu, "accounts");
const defaultAccount = ensureObject(accounts, "default");

feishu.connectionMode = "websocket";
feishu.domain = feishuDomain;
defaultAccount.connectionMode = "websocket";
defaultAccount.domain = feishuDomain;

delete feishu.webhookPath;
delete feishu.webhookHost;
delete feishu.webhookPort;
delete feishu.verificationToken;
delete feishu.encryptKey;
delete defaultAccount.webhookPath;
delete defaultAccount.verificationToken;
delete defaultAccount.encryptKey;

if (feishuAppId && feishuAppSecret) {
  feishu.enabled = true;
  feishu.appId = feishuAppId;
  feishu.appSecret = feishuAppSecret;
  defaultAccount.appId = feishuAppId;
  defaultAccount.appSecret = feishuAppSecret;
} else {
  feishu.enabled = false;
  delete feishu.appId;
  delete feishu.appSecret;
  delete defaultAccount.appId;
  delete defaultAccount.appSecret;
}

fs.mkdirSync(path.dirname(outputPath), { recursive: true });
fs.writeFileSync(outputPath, `${JSON.stringify(runtimeConfig, null, 2)}\n`);

const mainWorkspace =
  runtimeConfig?.agents?.list?.find((agent) => agent.id === "main")?.workspace ||
  runtimeConfig?.agents?.defaults?.workspace ||
  "";

console.log(
  [
    "Rendered Lobster runtime config",
    `platform=${platformName}`,
    `repoRoot=${targetRepoRoot}`,
    `mainWorkspace=${mainWorkspace}`,
    `codexCommand=${codexBackend.command}`,
    `feishuEnabled=${String(feishu.enabled)}`,
  ].join(" | "),
);
