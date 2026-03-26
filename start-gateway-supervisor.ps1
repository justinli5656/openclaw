param(
    [int]$RestartDelaySeconds = 10,
    [switch]$ForceTakePort,
    [switch]$SkipInstall,
    [switch]$NoVerbose
)

$ErrorActionPreference = "Stop"

$projectRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
$gatewayScript = Join-Path $projectRoot "start-gateway.ps1"
$stateDir = Join-Path $projectRoot ".openclaw-state"
$logDir = Join-Path $stateDir "logs"
$supervisorLog = Join-Path $logDir "gateway-supervisor.log"

New-Item -ItemType Directory -Force -Path $stateDir, $logDir | Out-Null

function Write-SupervisorLog {
    param(
        [Parameter(Mandatory = $true)][string]$Message,
        [ConsoleColor]$Color = [ConsoleColor]::Cyan
    )

    $timestamp = Get-Date -Format "yyyy-MM-dd HH:mm:ss"
    $line = "[$timestamp] [Gateway-Supervisor] $Message"
    Add-Content -Path $supervisorLog -Value $line
    Write-Host $line -ForegroundColor $Color
}

Write-SupervisorLog "Supervisor started."

while ($true) {
    $argList = @(
        "-ExecutionPolicy", "Bypass",
        "-File", "`"$gatewayScript`""
    )
    if ($SkipInstall) {
        $argList += "-SkipInstall"
    }
    if ($ForceTakePort) {
        $argList += "-ForceTakePort"
    }
    if ($NoVerbose) {
        $argList += "-NoVerbose"
    }

    Write-SupervisorLog "Launching start-gateway.ps1"
    $proc = Start-Process -FilePath "powershell.exe" -ArgumentList $argList -WorkingDirectory $projectRoot -PassThru -Wait
    $exitCode = $proc.ExitCode

    if ($exitCode -eq 0) {
        Write-SupervisorLog "Gateway exited cleanly with code 0. Restarting in $RestartDelaySeconds seconds." ([ConsoleColor]::Yellow)
    } else {
        Write-SupervisorLog "Gateway exited with code $exitCode. Restarting in $RestartDelaySeconds seconds." ([ConsoleColor]::Red)
    }

    Start-Sleep -Seconds $RestartDelaySeconds
}
