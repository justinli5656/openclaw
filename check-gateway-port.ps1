param(
    [int]$Port = 4000
)

$ErrorActionPreference = "Stop"

function Get-PortListeners {
    param(
        [int]$PortNumber
    )

    try {
        $listeners = Get-NetTCPConnection -LocalPort $PortNumber -State Listen -ErrorAction Stop
    }
    catch {
        return @()
    }

    $rows = @()
    foreach ($listener in $listeners) {
        $proc = Get-CimInstance Win32_Process -Filter "ProcessId = $($listener.OwningProcess)" -ErrorAction SilentlyContinue
        $rows += [pscustomobject]@{
            Port = $PortNumber
            Address = $listener.LocalAddress
            ProcessId = $listener.OwningProcess
            Name = if ($proc) { $proc.Name } else { "" }
            CommandLine = if ($proc) { $proc.CommandLine } else { "" }
        }
    }
    return $rows
}

$results = @(Get-PortListeners -PortNumber $Port)
if ($results.Count -eq 0) {
    Write-Host "Port $Port is free." -ForegroundColor Green
    exit 0
}

Write-Host "Port $Port is occupied by the following process(es):" -ForegroundColor Yellow
$results | Format-Table Port,Address,ProcessId,Name,CommandLine -Wrap -AutoSize
