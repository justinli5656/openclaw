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

$stateDir = Join-Path $RuntimeRoot ".deploy-state"
$lockPath = Join-Path $stateDir "deploy.lock"
$lastSuccessPath = Join-Path $stateDir "last-success.txt"
$deployLogPath = Join-Path $stateDir "deploy.log"
$ecosystemFile = "ops/lobster/pm2/ecosystem.windows.cjs"

function Write-DeployLog {
    param([Parameter(Mandatory = $true)][string]$Message)

    $timestamp = Get-Date -Format "yyyy-MM-dd HH:mm:ss"
    Add-Content -Path $deployLogPath -Value "[$timestamp] $Message"
    Write-Host $Message
}

function Invoke-Rollback {
    if (-not (Test-Path $lastSuccessPath)) {
        Write-DeployLog "No last-success snapshot found. Rollback skipped."
        return
    }

    $targetRevision = (Get-Content $lastSuccessPath -Raw).Trim()
    if ([string]::IsNullOrWhiteSpace($targetRevision)) {
        Write-DeployLog "Last-success snapshot is empty. Rollback skipped."
        return
    }

    Write-DeployLog "Rolling back to $targetRevision"
    & git -C $RuntimeRoot reset --hard $targetRevision
    if ($LASTEXITCODE -ne 0) {
        throw "Rollback git reset failed."
    }

    Push-Location $RuntimeRoot
    try {
        & pnpm install --frozen-lockfile
        if ($LASTEXITCODE -ne 0) {
            throw "Rollback install failed."
        }

        & pm2 startOrReload $ecosystemFile --update-env
        if ($LASTEXITCODE -ne 0) {
            throw "Rollback PM2 reload failed."
        }

        & powershell -NoLogo -NoProfile -ExecutionPolicy Bypass -File (Join-Path $RuntimeRoot "scripts\windows\healthcheck-lobster.ps1") -RuntimeRoot $RuntimeRoot
        if ($LASTEXITCODE -ne 0) {
            throw "Rollback health check failed."
        }
    }
    finally {
        Pop-Location
    }
}

New-Item -ItemType Directory -Force -Path $stateDir, (Join-Path $RuntimeRoot "logs") | Out-Null

if (Test-Path $lockPath) {
    throw "Deploy lock already exists at $lockPath"
}

Set-Content -Path $lockPath -Value (Get-Date -Format "o")
Write-DeployLog "Deploy started for $RuntimeRoot"

try {
    foreach ($cmd in @("git", "pnpm", "pm2", "node")) {
        if (-not (Get-Command $cmd -ErrorAction SilentlyContinue)) {
            throw "Required command missing: $cmd"
        }
    }

    & powershell -NoLogo -NoProfile -ExecutionPolicy Bypass -File (Join-Path $RepoRoot "scripts\windows\sync-lobster-runtime.ps1") -RepoRoot $RepoRoot -RuntimeRoot $RuntimeRoot -Branch $Branch
    if ($LASTEXITCODE -ne 0) {
        throw "Runtime sync failed."
    }

    if (Test-Path (Join-Path $RuntimeRoot ".git")) {
        (& git -C $RuntimeRoot rev-parse HEAD).Trim() | Set-Content -Path (Join-Path $stateDir "current-revision.txt")
    }

    Push-Location $RuntimeRoot
    try {
        & pnpm install --frozen-lockfile
        if ($LASTEXITCODE -ne 0) {
            throw "Dependency install failed."
        }

        & pnpm lobster:verify
        if ($LASTEXITCODE -ne 0) {
            throw "Verification failed."
        }

        & pm2 startOrReload $ecosystemFile --update-env
        if ($LASTEXITCODE -ne 0) {
            throw "PM2 reload failed."
        }

        & powershell -NoLogo -NoProfile -ExecutionPolicy Bypass -File (Join-Path $RuntimeRoot "scripts\windows\healthcheck-lobster.ps1") -RuntimeRoot $RuntimeRoot
        if ($LASTEXITCODE -ne 0) {
            throw "Health check failed."
        }
    }
    finally {
        Pop-Location
    }

    (& git -C $RuntimeRoot rev-parse HEAD).Trim() | Set-Content -Path $lastSuccessPath
    Write-DeployLog "Deploy succeeded."
}
catch {
    Write-DeployLog "Deploy failed: $($_.Exception.Message)"
    Invoke-Rollback
    throw
}
finally {
    Remove-Item -Path $lockPath -Force -ErrorAction SilentlyContinue
}
