param(
    [string]$RepoRoot = $env:LOBSTER_DEV_ROOT,
    [string]$RuntimeRoot = $env:LOBSTER_RUNTIME_ROOT,
    [string]$Branch = $env:LOBSTER_GIT_BRANCH
)

$ErrorActionPreference = "Stop"

if ([string]::IsNullOrWhiteSpace($RepoRoot)) {
    $RepoRoot = (Resolve-Path (Join-Path $PSScriptRoot "..\..")).Path
}

if ([string]::IsNullOrWhiteSpace($RuntimeRoot)) {
    $RuntimeRoot = Join-Path $HOME "services\lobster-runtime"
}

if ([string]::IsNullOrWhiteSpace($Branch)) {
    $Branch = "main"
}

if (-not (Get-Command git -ErrorAction SilentlyContinue)) {
    throw "git is required for runtime sync."
}

$originUrl = (& git -C $RepoRoot remote get-url origin).Trim()
if ($LASTEXITCODE -ne 0) {
    throw "Failed to resolve origin URL from $RepoRoot"
}

$runtimeParent = Split-Path -Parent $RuntimeRoot
if (-not (Test-Path $runtimeParent)) {
    New-Item -ItemType Directory -Force -Path $runtimeParent | Out-Null
}

if (-not (Test-Path (Join-Path $RuntimeRoot ".git"))) {
    & git clone $originUrl $RuntimeRoot
    if ($LASTEXITCODE -ne 0) {
        throw "Failed to clone runtime repository."
    }
}

& git -C $RuntimeRoot fetch origin
if ($LASTEXITCODE -ne 0) {
    throw "Failed to fetch runtime repository."
}

& git -C $RuntimeRoot reset --hard ("origin/" + $Branch)
if ($LASTEXITCODE -ne 0) {
    throw "Failed to reset runtime repository."
}
