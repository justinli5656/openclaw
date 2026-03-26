param(
    [switch]$ForceTakePort,
    [switch]$SkipInstall
)

$ErrorActionPreference = "Stop"

$repoRoot = (Resolve-Path (Join-Path $PSScriptRoot "..\..")).Path
Set-Location $repoRoot

& powershell -NoLogo -NoProfile -ExecutionPolicy Bypass -File (Join-Path $repoRoot "start-gateway.ps1") -ForceTakePort:$ForceTakePort -SkipInstall:$SkipInstall
exit $LASTEXITCODE
