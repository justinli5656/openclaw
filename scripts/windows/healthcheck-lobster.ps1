param(
    [string]$RuntimeRoot = $env:LOBSTER_RUNTIME_ROOT,
    [int]$Port = $(if ($env:LOBSTER_GATEWAY_PORT) { [int]$env:LOBSTER_GATEWAY_PORT } else { 4000 }),
    [string]$HealthcheckUrl = $env:LOBSTER_HEALTHCHECK_URL
)

$ErrorActionPreference = "Stop"

if ([string]::IsNullOrWhiteSpace($RuntimeRoot)) {
    $RuntimeRoot = Join-Path $HOME "services\lobster-runtime"
}

Set-Location $RuntimeRoot

& powershell -NoLogo -NoProfile -ExecutionPolicy Bypass -File (Join-Path $RuntimeRoot "check-gateway-port.ps1") -Port $Port

& pnpm openclaw channels status --probe
if ($LASTEXITCODE -ne 0) {
    throw "OpenClaw probe failed."
}

if (-not [string]::IsNullOrWhiteSpace($HealthcheckUrl)) {
    Invoke-WebRequest -Uri $HealthcheckUrl -UseBasicParsing | Out-Null
}

Write-Host "Windows Lobster health check passed." -ForegroundColor Green
