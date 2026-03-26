param(
    [string]$TaskName = "LobsterRuntimeSync",
    [string]$RepoRoot = $env:LOBSTER_DEV_ROOT,
    [string]$RuntimeRoot = $env:LOBSTER_RUNTIME_ROOT,
    [string]$Branch = $env:LOBSTER_GIT_BRANCH,
    [int]$IntervalMinutes = 15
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

$deployScript = Join-Path $RepoRoot "scripts\windows\deploy-lobster-runtime.ps1"
$action = New-ScheduledTaskAction -Execute "powershell.exe" -Argument "-NoLogo -NoProfile -ExecutionPolicy Bypass -File `"$deployScript`" -RepoRoot `"$RepoRoot`" -RuntimeRoot `"$RuntimeRoot`" -Branch `"$Branch`""
$trigger = New-ScheduledTaskTrigger -Once -At (Get-Date).AddMinutes(1)
$trigger.Repetition = New-ScheduledTaskRepetitionSettingsSet -Interval (New-TimeSpan -Minutes $IntervalMinutes) -Duration ([TimeSpan]::MaxValue)
$principal = New-ScheduledTaskPrincipal -UserId $env:USERNAME -LogonType Interactive -RunLevel Limited

Register-ScheduledTask -TaskName $TaskName -Action $action -Trigger $trigger -Principal $principal -Force | Out-Null
Write-Host "Registered scheduled task $TaskName" -ForegroundColor Green
