param(
    [switch]$ForceTakePort,
    [switch]$SkipInstall,
    [switch]$NoVerbose
)

$ErrorActionPreference = "Stop"

$projectRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
$nodeDir = "C:\Program Files\nodejs"
$gitDir = "C:\Program Files\Git\cmd"
$pnpmCmd = Join-Path $env:LOCALAPPDATA "pnpm-global\pnpm.cmd"
$configPath = Join-Path $projectRoot "config\openclaw.json"
$runtimeConfigPath = Join-Path $projectRoot "config\.runtime.openclaw.json"
$runtimeConfigScript = Join-Path $projectRoot "scripts\lobster\render-runtime-config.mjs"
$stateDir = Join-Path $projectRoot ".openclaw-state"
$agentRuntimeDir = Join-Path $stateDir "agents\default\agent"
$envPath = Join-Path $projectRoot ".env"
$logDir = Join-Path $stateDir "logs"
$gatewayBootstrapLog = Join-Path $logDir "gateway-bootstrap.log"

if (!(Test-Path (Join-Path $nodeDir "node.exe"))) {
    throw "Node.js not found at $nodeDir. Install Node.js 22.16+ or 24.x first."
}

if (!(Test-Path $pnpmCmd)) {
    & (Join-Path $nodeDir "npm.cmd") install -g pnpm@10.32.1 --prefix (Join-Path $env:LOCALAPPDATA "pnpm-global")
}

$env:PATH = "$nodeDir;$gitDir;$(Split-Path $pnpmCmd -Parent);$env:PATH"
$env:OPENCLAW_STATE_DIR = $stateDir
$env:OPENCLAW_AGENT_DIR = $agentRuntimeDir
$env:PI_CODING_AGENT_DIR = $agentRuntimeDir

if (Test-Path $envPath) {
    foreach ($line in Get-Content $envPath) {
        if ([string]::IsNullOrWhiteSpace($line)) { continue }
        if ($line.TrimStart().StartsWith("#")) { continue }
        $parts = $line -split "=", 2
        if ($parts.Count -ne 2) { continue }
        $key = $parts[0].Trim()
        $value = $parts[1]
        if ($key) {
            [System.Environment]::SetEnvironmentVariable($key, $value, "Process")
        }
    }
}

New-Item -ItemType Directory -Force -Path $stateDir, $agentRuntimeDir, $logDir | Out-Null

function Write-BootstrapLog {
    param(
        [Parameter(Mandatory = $true)][string]$Message
    )

    $timestamp = Get-Date -Format "yyyy-MM-dd HH:mm:ss"
    Add-Content -Path $gatewayBootstrapLog -Value "[$timestamp] $Message"
}

function Get-GatewayPortOccupants {
    param(
        [int]$Port = 4000
    )

    try {
        $listeners = Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction Stop
    }
    catch {
        return @()
    }

    $items = @()
    foreach ($listener in $listeners) {
        $proc = Get-CimInstance Win32_Process -Filter "ProcessId = $($listener.OwningProcess)" -ErrorAction SilentlyContinue
        $items += [pscustomobject]@{
            Port = $Port
            ProcessId = $listener.OwningProcess
            LocalAddress = $listener.LocalAddress
            Name = if ($proc) { $proc.Name } else { $null }
            CommandLine = if ($proc) { $proc.CommandLine } else { $null }
        }
    }
    return $items
}

function Test-IsManagedGatewayProcess {
    param(
        [Parameter(Mandatory = $true)]$ProcessInfo
    )

    $cmd = "$($ProcessInfo.CommandLine)"
    if ([string]::IsNullOrWhiteSpace($cmd)) {
        return $false
    }

    return $cmd -match 'openclaw\.mjs gateway' -or
        $cmd -match 'start-gateway\.ps1' -or
        $cmd -match 'start-gateway-supervisor\.ps1'
}

function Ensure-GatewayPortAvailable {
    param(
        [int]$Port = 4000,
        [switch]$Force
    )

    $occupants = @(Get-GatewayPortOccupants -Port $Port)
    if ($occupants.Count -eq 0) {
        return
    }

    Write-Host "[Gateway] Port $Port is currently occupied." -ForegroundColor Yellow
    Write-BootstrapLog "Port $Port occupied by $($occupants.Count) process(es)."

    $managed = @($occupants | Where-Object { Test-IsManagedGatewayProcess -ProcessInfo $_ })
    $foreign = @($occupants | Where-Object { -not (Test-IsManagedGatewayProcess -ProcessInfo $_) })

    foreach ($item in $occupants) {
        $summary = "PID=$($item.ProcessId) Name=$($item.Name) Address=$($item.LocalAddress) Command=$($item.CommandLine)"
        Write-Host "[Gateway] $summary" -ForegroundColor DarkYellow
        Write-BootstrapLog $summary
    }

    if ($foreign.Count -gt 0 -and -not $Force) {
        throw "Port $Port is occupied by a non-OpenClaw process. Run check-gateway-port.ps1 to inspect it, or rerun start-gateway.ps1 with -ForceTakePort if you intentionally want to kill it."
    }

    foreach ($item in $occupants) {
        try {
            Stop-Process -Id $item.ProcessId -Force -ErrorAction Stop
            Write-Host "[Gateway] Stopped PID $($item.ProcessId) to free port $Port." -ForegroundColor Yellow
            Write-BootstrapLog "Stopped PID $($item.ProcessId) to free port $Port."
        }
        catch {
            Write-BootstrapLog "Failed to stop PID $($item.ProcessId): $($_.Exception.Message)"
            throw
        }
    }

    Start-Sleep -Seconds 2
    $remaining = @(Get-GatewayPortOccupants -Port $Port)
    if ($remaining.Count -gt 0) {
        throw "Port $Port is still occupied after cleanup."
    }
}

if (!(Test-Path $envPath)) {
    Copy-Item (Join-Path $projectRoot ".env.example") $envPath
}

if (-not $SkipInstall -and !(Test-Path (Join-Path $projectRoot "node_modules"))) {
    & $pnpmCmd install
}

$env:LOBSTER_RUNTIME_PLATFORM = "windows"
& (Join-Path $nodeDir "node.exe") $runtimeConfigScript --input $configPath --output $runtimeConfigPath --repo-root $projectRoot --platform "windows"
if ($LASTEXITCODE -ne 0) {
    throw "Failed to render runtime config."
}

if (![string]::IsNullOrWhiteSpace([System.Environment]::GetEnvironmentVariable("FEISHU_APP_ID", "Process")) -and ![string]::IsNullOrWhiteSpace([System.Environment]::GetEnvironmentVariable("FEISHU_APP_SECRET", "Process"))) {
    Write-Host "[Lark-WS] Credentials detected. WebSocket mode enabled." -ForegroundColor Cyan
} else {
    Write-Host "[Lark-WS] FEISHU_APP_ID / FEISHU_APP_SECRET not set. Gateway will start without Feishu long connection." -ForegroundColor Yellow
}

$env:OPENCLAW_CONFIG_PATH = $runtimeConfigPath

function Invoke-MemoryWarmup {
    $nodeExe = Join-Path $nodeDir "node.exe"
    $memoryArgs = @("openclaw.mjs", "memory", "status", "--agent", "main", "--deep", "--index", "--json")
    $memoryOutput = $null
    $memoryTimeoutSeconds = 20
    $psi = New-Object System.Diagnostics.ProcessStartInfo
    $psi.FileName = $nodeExe
    $psi.WorkingDirectory = $projectRoot
    $psi.UseShellExecute = $false
    $psi.RedirectStandardOutput = $true
    $psi.RedirectStandardError = $true
    $psi.Arguments = ($memoryArgs | ForEach-Object {
        if ($_ -match '\s') { '"' + $_ + '"' } else { $_ }
    }) -join " "

    $proc = New-Object System.Diagnostics.Process
    $proc.StartInfo = $psi

    try {
        [void]$proc.Start()
        if (-not $proc.WaitForExit($memoryTimeoutSeconds * 1000)) {
            try {
                $proc.Kill()
            }
            catch {
            }
            Write-Host "[Memory] Warmup skipped: exceeded ${memoryTimeoutSeconds}s timeout." -ForegroundColor Yellow
            return
        }

        $memoryOutput = @(
            $proc.StandardOutput.ReadToEnd(),
            $proc.StandardError.ReadToEnd()
        ) | Where-Object { -not [string]::IsNullOrWhiteSpace($_) }

        $memoryText = ($memoryOutput | Out-String).Trim()
        if ([string]::IsNullOrWhiteSpace($memoryText)) {
            Write-Host "[Memory] Warmup finished." -ForegroundColor DarkCyan
            return
        }

        try {
            $parsed = $memoryText | ConvertFrom-Json
            $entry = @($parsed)[0]
            $status = $entry.status
            $scan = $entry.scan
            $files = if ($status) { $status.files } else { 0 }
            $chunks = if ($status) { $status.chunks } else { 0 }
            $provider = if ($status) { $status.provider } else { "unknown" }
            $sources = if ($status -and $status.sources) { ($status.sources -join ", ") } else { "memory" }
            Write-Host "[Memory] Warmed: files=$files chunks=$chunks provider=$provider sources=$sources" -ForegroundColor DarkCyan
            if ($scan -and $scan.issues -and $scan.issues.Count -gt 0) {
                foreach ($issue in $scan.issues) {
                    Write-Host "[Memory] Note: $issue" -ForegroundColor Yellow
                }
            }
        }
        catch {
            Write-Host "[Memory] Warmup output:" -ForegroundColor DarkCyan
            Write-Host $memoryText -ForegroundColor DarkGray
        }
    }
    catch {
        Write-Host "[Memory] Warmup skipped: $($_.Exception.Message)" -ForegroundColor Yellow
    }
    finally {
        if ($proc) {
            $proc.Dispose()
        }
    }
}

Invoke-MemoryWarmup
Ensure-GatewayPortAvailable -Port 4000 -Force:$ForceTakePort

$gatewayArgs = @("openclaw.mjs", "gateway", "run", "--port", "4000")
if (-not $NoVerbose) {
    $gatewayArgs += "--verbose"
}

$psi = New-Object System.Diagnostics.ProcessStartInfo
$psi.FileName = (Join-Path $nodeDir "node.exe")
$psi.WorkingDirectory = $projectRoot
$psi.UseShellExecute = $false
$psi.RedirectStandardOutput = $true
$psi.RedirectStandardError = $true
$psi.Arguments = ($gatewayArgs | ForEach-Object {
    if ($_ -match '\s') { '"' + $_ + '"' } else { $_ }
}) -join " "

$proc = New-Object System.Diagnostics.Process
$proc.StartInfo = $psi
$proc.EnableRaisingEvents = $true

$script:larkWsConnected = $false
$script:larkHeartbeatTimer = $null

$emitLine = {
    param([string]$line, [ConsoleColor]$color = [ConsoleColor]::Gray)
    if ([string]::IsNullOrWhiteSpace($line)) {
        return
    }
    Write-Host $line -ForegroundColor $color

    if ($line -match 'feishu\[.+\]: WebSocket client started') {
        $script:larkWsConnected = $true
        Write-Host "[Lark-WS] Connected" -ForegroundColor Green
        if (-not $script:larkHeartbeatTimer) {
            $script:larkHeartbeatTimer = New-Object System.Timers.Timer
            $script:larkHeartbeatTimer.Interval = 30000
            $script:larkHeartbeatTimer.AutoReset = $true
            Register-ObjectEvent -InputObject $script:larkHeartbeatTimer -EventName Elapsed -SourceIdentifier "LarkWsHeartbeat" -Action {
                Write-Host "[Lark-WS] Heartbeat OK" -ForegroundColor DarkGreen
            } | Out-Null
            $script:larkHeartbeatTimer.Start()
        }
    }
}

$stdoutHandler = [System.Diagnostics.DataReceivedEventHandler]{
    param($sender, $eventArgs)
    & $emitLine $eventArgs.Data ([ConsoleColor]::Gray)
}
$stderrHandler = [System.Diagnostics.DataReceivedEventHandler]{
    param($sender, $eventArgs)
    $color = [ConsoleColor]::Yellow
    if ($eventArgs.Data -match 'error|failed|exception') {
        $color = [ConsoleColor]::Red
    }
    & $emitLine $eventArgs.Data $color
}

$proc.add_OutputDataReceived($stdoutHandler)
$proc.add_ErrorDataReceived($stderrHandler)

[void]$proc.Start()
$proc.BeginOutputReadLine()
$proc.BeginErrorReadLine()

try {
    $proc.WaitForExit()
}
finally {
    if ($script:larkHeartbeatTimer) {
        $script:larkHeartbeatTimer.Stop()
        $script:larkHeartbeatTimer.Dispose()
        $script:larkHeartbeatTimer = $null
    }
    Unregister-Event -SourceIdentifier "LarkWsHeartbeat" -ErrorAction SilentlyContinue
}

exit $proc.ExitCode
