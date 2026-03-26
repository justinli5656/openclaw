param(
    [string]$TaskName = "OpenClawGatewayAuto",
    [int]$RestartDelaySeconds = 10
)

$ErrorActionPreference = "Stop"

$projectRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
$supervisorScript = Join-Path $projectRoot "start-gateway-supervisor.ps1"

if (!(Test-Path $supervisorScript)) {
    throw "Missing supervisor script: $supervisorScript"
}

$taskArgs = '-ExecutionPolicy Bypass -WindowStyle Hidden -File "{0}" -RestartDelaySeconds {1} -ForceTakePort' -f $supervisorScript, $RestartDelaySeconds

Write-Host "Registering scheduled task: $TaskName" -ForegroundColor Cyan

try {
    Unregister-ScheduledTask -TaskName $TaskName -Confirm:$false -ErrorAction Stop | Out-Null
}
catch {
}

$action = New-ScheduledTaskAction -Execute "powershell.exe" -Argument $taskArgs -WorkingDirectory $projectRoot
$settings = New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -MultipleInstances IgnoreNew -RestartCount 999 -RestartInterval (New-TimeSpan -Minutes 1) -StartWhenAvailable
$registeredMode = $null
$autorunName = $TaskName
$autorunCommand = 'powershell.exe -ExecutionPolicy Bypass -WindowStyle Hidden -File "{0}" -RestartDelaySeconds {1} -ForceTakePort' -f $supervisorScript, $RestartDelaySeconds

try {
    $startupTrigger = New-ScheduledTaskTrigger -AtStartup
    $systemPrincipal = New-ScheduledTaskPrincipal -UserId "SYSTEM" -LogonType ServiceAccount -RunLevel Highest
    Register-ScheduledTask -TaskName $TaskName -Action $action -Trigger $startupTrigger -Principal $systemPrincipal -Settings $settings -Description "Auto-start and supervise OpenClaw gateway on Windows startup." -Force | Out-Null
    $registeredMode = "startup"
}
catch {
    try {
        $currentUser = [System.Security.Principal.WindowsIdentity]::GetCurrent().Name
        $logonTrigger = New-ScheduledTaskTrigger -AtLogOn -User $currentUser
        $userPrincipal = New-ScheduledTaskPrincipal -UserId $currentUser -LogonType Interactive -RunLevel Highest
        Register-ScheduledTask -TaskName $TaskName -Action $action -Trigger $logonTrigger -Principal $userPrincipal -Settings $settings -Description "Auto-start and supervise OpenClaw gateway when the current user signs in." -Force | Out-Null
        $registeredMode = "logon"
    }
    catch {
        New-Item -Path "HKCU:\Software\Microsoft\Windows\CurrentVersion\Run" -Force | Out-Null
        Set-ItemProperty -Path "HKCU:\Software\Microsoft\Windows\CurrentVersion\Run" -Name $autorunName -Value $autorunCommand
        $registeredMode = "autorun"
    }
}

Write-Host "Scheduled task registered." -ForegroundColor Green
if ($registeredMode -eq "startup") {
    Write-Host "Trigger: system startup" -ForegroundColor Green
} elseif ($registeredMode -eq "logon") {
    Write-Host "Trigger: current user logon (fallback, no admin rights for system startup)" -ForegroundColor Yellow
} else {
    Write-Host "Trigger: HKCU Run autorun at user sign-in (fallback, task registration blocked by local policy)" -ForegroundColor Yellow
}
Write-Host "Action: restart OpenClaw gateway supervisor if gateway exits" -ForegroundColor Green
