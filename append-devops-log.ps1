param(
    [Parameter(Mandatory = $true)][string]$Topic,
    [Parameter(Mandatory = $true)][string]$Summary,
    [string]$HostName = "windows-main",
    [string]$Files = "",
    [string]$Verification = "",
    [string]$FollowUp = ""
)

$ErrorActionPreference = "Stop"

$projectRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
$logPath = Join-Path $projectRoot "ops\devops-log.md"
$timestamp = Get-Date -Format "yyyy-MM-dd HH:mm"
$timezone = "Asia/Shanghai"

if (!(Test-Path $logPath)) {
    throw "Missing log file: $logPath"
}

$entry = @()
$entry += ""
$entry += "## $timestamp $timezone | $HostName"
$entry += "- Topic: $Topic"
$entry += "- Summary: $Summary"
if ($Files) {
    $entry += "- Files: $Files"
}
if ($Verification) {
    $entry += "- Verification: $Verification"
}
if ($FollowUp) {
    $entry += "- Follow-up: $FollowUp"
}

Add-Content -Path $logPath -Value $entry
Write-Host "Appended DevOps log entry to $logPath" -ForegroundColor Green
