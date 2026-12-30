[CmdletBinding()]
param([string]$UnityEditor,
      [ValidateSet('GodotFirst','UnityFirst')][string]$Order = 'GodotFirst',
      [switch]$Quick)
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$godot = Join-Path $root 'bin\ErmoBench_Godot.exe'
$project = Join-Path $root 'unity'
$pin = Get-Content (Join-Path $project 'ProjectSettings\ProjectVersion.txt') | Select-String '^m_EditorVersion:\s*(\S+)' | Select-Object -First 1
if ($null -eq $pin) { throw 'Missing pinned Unity editor version in ProjectVersion.txt' }
$expectedUnity = $pin.Matches[0].Groups[1].Value
if ([string]::IsNullOrWhiteSpace($UnityEditor)) { $UnityEditor = Join-Path $env:ProgramFiles "Unity\Hub\Editor\$expectedUnity\Editor\Unity.exe" }

if (-not (Test-Path $godot)) { throw "Godot executable not found: $godot" }
if (-not (Test-Path $UnityEditor)) { throw "Unity $expectedUnity not found at $UnityEditor. Install it through Unity Hub, activate a valid license, or pass -UnityEditor with its actual path." }
$dest = Join-Path $root ('results\' + (Get-Date -Format 'yyyyMMdd-HHmmss-fff'))
New-Item -Path $dest -ItemType Directory -Force | Out-Null
$hardware = [ordered]@{
  cpu = @(Get-CimInstance Win32_Processor | Select-Object Name,NumberOfCores,NumberOfLogicalProcessors)
  gpu = @(Get-CimInstance Win32_VideoController | Select-Object Name,DriverVersion,AdapterRAM)
  memory_bytes = (Get-CimInstance Win32_ComputerSystem).TotalPhysicalMemory
  os = Get-CimInstance Win32_OperatingSystem | Select-Object Caption,Version,OSArchitecture
  order = $Order; quick = [bool]$Quick; unity_expected_version = $expectedUnity
}
$hardware | ConvertTo-Json -Depth 5 | Set-Content -Encoding UTF8 (Join-Path $dest 'hardware.json')
function Quote([string]$v) { '"' + $v + '"' }
function Run-Process([string]$exe,[string[]]$arguments,[string]$name,[int]$timeout,[bool]$sample) {
  $p = Start-Process -FilePath $exe -ArgumentList ($arguments -join ' ') -PassThru
  $watch = [Diagnostics.Stopwatch]::StartNew()
  $lastTime=0; $lastCpu=0; $rows=@(); $gpuAvailable=$true
  while (-not $p.WaitForExit(1000)) {
    if ($watch.Elapsed.TotalSeconds -gt $timeout) { $p.Kill(); throw "$name timed out" }
    if ($sample) {
      try {
        $p.Refresh(); $t=$watch.Elapsed.TotalSeconds; $cpu=$p.TotalProcessorTime.TotalSeconds
        $gpu = $null
        if ($gpuAvailable) {
          try {
            $counter = Get-Counter '\GPU Engine(*)\Utilization Percentage' -ErrorAction Stop
            $active = @($counter.CounterSamples | Where-Object { $_.InstanceName -like ("pid_"+$p.Id+"_*") })
            if ($active.Count -gt 0) { $gpu = ($active | Measure-Object CookedValue -Maximum).Maximum }
          } catch { $gpuAvailable=$false }
        }
        $rows += [pscustomobject]@{seconds=$t; cpu_pct=[math]::Round(100*($cpu-$lastCpu)/([math]::Max(.01,$t-$lastTime)*[Environment]::ProcessorCount),2); working_set_bytes=$p.WorkingSet64; peak_working_set_bytes=$p.PeakWorkingSet64; gpu_max_engine_pct=$gpu}
        $lastTime=$t; $lastCpu=$cpu
      } catch { if (-not $p.HasExited) { Write-Warning "Sampling unavailable: $($_.Exception.Message)" } }
    }
  }
  if ($sample -and $rows.Count -gt 0) { $rows | Export-Csv -NoTypeInformation (Join-Path $dest "$name-process.csv") }
  if ($p.ExitCode -ne 0) { throw "$name failed: exit $($p.ExitCode). See logs in $dest." }
}
$unity = Join-Path $dest 'unity-build\ErmoBench_Unity.exe'
$buildLog = Join-Path $dest 'unity-build.log'
Write-Host "Building the isolated Unity $expectedUnity prototype. Close its Editor window first; Unity Hub license must already be activated."

Run-Process $UnityEditor @('-batchmode','-nographics','-quit','-projectPath',(Quote $project),'-buildTarget','Win64','-executeMethod','ErmoBench.EditorBuilder.BuildWindows',(Quote "--build-out=$unity"),'-logFile',(Quote $buildLog)) 'unity-build' 2700 $false
if (-not (Test-Path $unity) -or -not (Test-Path $buildLog) -or -not (Select-String -Path $buildLog -SimpleMatch "UNITY BUILD PASS version=$expectedUnity" -Quiet)) { throw "Unity build was not verified. See $buildLog" }
$engines = if ($Order -eq 'GodotFirst') { @('godot','unity') } else { @('unity','godot') }
foreach ($engine in $engines) {
  $output = Join-Path $dest "$engine.jsonl"; $captures = Join-Path $dest "$engine-captures"; $log = Join-Path $dest "$engine.log"
  New-Item -ItemType Directory -Force $captures | Out-Null
  Write-Host "Running $engine. Keep the window visible, do not interact or switch applications."
  $common = @('--bench',(Quote "--out=$output"),(Quote "--captures=$captures"))
  if ($Quick) { $common += '--quick' }
  if ($engine -eq 'godot') {
    Run-Process $godot (@('--resolution','1280x720','--disable-vsync','--log-file',(Quote $log),'--')+$common) 'godot' 1200 $true
  } else {
    Run-Process $unity (@('-screen-width','1280','-screen-height','720','-screen-fullscreen','0','-logFile',(Quote $log))+$common) 'unity' 1200 $true
  }
  if (-not (Test-Path $output)) { throw "Missing results for $engine" }
  if ($engine -eq 'unity') {
    $meta = Get-Content $output -TotalCount 1 | ConvertFrom-Json
    if ($meta.version -ne $expectedUnity) { throw "Unity player version mismatch: expected $expectedUnity, got $($meta.version)" }
  }
  Start-Sleep -Seconds 10
}
& (Join-Path $PSScriptRoot 'Compare-Results.ps1') -Results $dest
Write-Host "Finished. Results only on this PC: $dest"
