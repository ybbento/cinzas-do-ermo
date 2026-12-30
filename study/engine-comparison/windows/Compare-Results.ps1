param([Parameter(Mandatory=$true)][string]$Results)
$ErrorActionPreference='Stop'
$root=Split-Path -Parent $PSScriptRoot
$spec=Get-Content (Join-Path $root 'shared\scenarios.json') -Raw | ConvertFrom-Json
$oracle=(Get-Content (Join-Path $root 'shared\oracle.json') -Raw | ConvertFrom-Json).oracle
$all=@(); $quickMode=$null
foreach($engine in @('godot','unity')) {
  $rows=@(Get-Content (Join-Path $Results "$engine.jsonl") | ForEach-Object { $_ | ConvertFrom-Json })
  $m=$rows[0]
  if ($m.spec -ne $spec.spec -or $m.mode -ne 'integrated' -or $m.type -ne 'metadata' -or $m.engine -ne $engine -or $m.width -ne 1280 -or $m.height -ne 720 -or $m.vsync) { throw "Invalid metadata: $engine" }
  if ($null -eq $quickMode) { $quickMode=$m.quick } elseif ($quickMode -ne $m.quick) { throw "Quick/full mismatch" }
  $seeds=if ($m.quick) { @($spec.seeds[0]) } else { $spec.seeds }
  $warm=if ($m.quick) { 30 } else { $spec.warmup }
  $samples=if ($m.quick) { 120 } else { $spec.samples }
  $expected=@{}; foreach($n in $spec.counts){foreach($fx in $spec.fx){foreach($seed in $seeds){$expected["$n/$fx/$seed"]=1}}}
  foreach($r in $rows | Select-Object -Skip 1) {
    $key="$($r.count)/$($r.fx)/$($r.seed)"
    if (-not $expected.ContainsKey($key)) { throw "Unexpected/duplicate scenario: $key" }
    $expected.Remove($key)
    if ($r.type -ne 'result' -or $r.mode -ne 'integrated' -or $r.engine -ne $engine -or -not $r.valid -or $r.repeat -ne 0 -or $r.warmup -ne $warm -or $r.samples -ne $samples -or $r.steps -ne ($warm+$samples)) { throw "Invalid result: $key" }
    $ref=@($oracle | Where-Object { $_.count -eq $r.count -and $_.seed -eq $r.seed -and $_.steps -eq $r.steps })
    if ($ref.Count -ne 1) { throw "Missing oracle: $key" }
    foreach($f in @('checksum','kills','deaths','hits','winds','casts')) { if ($r.$f -ne $ref[0].$f){throw "Mismatch $engine / $key / $f"} }
    foreach($group in @('frame','simulation')){
      foreach($f in @('mean_ms','p50_ms','p95_ms','p99_ms','max_ms')){if ($null -eq $r.$group.$f -or [double]::IsNaN($r.$group.$f) -or [double]::IsInfinity($r.$group.$f) -or $r.$group.$f -lt 0){throw "Invalid metric $key"}}
      if ($r.$group.p50_ms -gt $r.$group.p95_ms -or $r.$group.p95_ms -gt $r.$group.p99_ms -or $r.$group.p99_ms -gt $r.$group.max_ms){throw "Invalid percentile order $key"}
    }
    $all+=$r
  }
  if ($expected.Count -ne 0) { throw "Incomplete scenario set: $engine" }
}
function Median($items) {
  $a=@($items | Sort-Object);$n=$a.Count
  if($n % 2){ return $a[[int][math]::Floor($n/2)] };return ($a[$n/2-1]+$a[$n/2])/2
}
$summary=@($all | Group-Object engine,count,fx | ForEach-Object {
  $g=$_.Group;$f=$g[0]
  [pscustomobject]@{engine=$f.engine;count=$f.count;fx=$f.fx;cases=$g.Count;median_mean_ms=[math]::Round((Median @($g | ForEach-Object {$_.frame.mean_ms})),4);median_p95_ms=[math]::Round((Median @($g | ForEach-Object {$_.frame.p95_ms})),4);median_p99_ms=[math]::Round((Median @($g | ForEach-Object {$_.frame.p99_ms})),4);Worst_p95_ms=[math]::Round((($g|ForEach-Object{$_.frame.p95_ms}|Measure-Object -Maximum).Maximum),4)}
})
$summary | Export-Csv -NoTypeInformation (Join-Path $Results 'summary.csv')
$summary | Format-Table -AutoSize
Write-Host "PASS: identical deterministic states in both engines. Quick=$quickMode"
if($quickMode){Write-Warning 'Quick run: smoke only, not a migration benchmark.'}
