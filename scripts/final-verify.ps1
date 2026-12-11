# Final regression for Sprint 3 issue #76 (and the release check in #77).
# Run from the repository root in PowerShell with Docker Desktop running:
#   powershell -ExecutionPolicy Bypass -File scripts\final-verify.ps1
# Writes every log to docs\evidence\sprint-3\final\<short sha>\ and a summary.md with the counts.
# It never pushes, deploys or changes Git history.
param([switch]$SkipPerf)

$ErrorActionPreference = 'Continue'
$env:NO_COLOR = '1'
$env:FORCE_COLOR = '0'
$env:PW_CHANNEL = 'chromium'

$sha = (git rev-parse --short HEAD).Trim()
$full = (git rev-parse HEAD).Trim()
$branch = (git rev-parse --abbrev-ref HEAD).Trim()
$dirty = git status --porcelain -- server client e2e package.json package-lock.json
$out = "docs\evidence\sprint-3\final\$sha"
New-Item -ItemType Directory -Force $out | Out-Null

function Step($name, [scriptblock]$command) {
  Write-Host "== $name"
  $log = Join-Path $out "$name.txt"
  $start = Get-Date
  & $command 2>&1 | ForEach-Object { "$_" } | Out-File -Encoding utf8 $log
  $code = $LASTEXITCODE
  $seconds = [math]::Round(((Get-Date) - $start).TotalSeconds)
  $text = Get-Content $log -Raw
  $counts = ([regex]::Matches($text, '(?m)^\s*(Tests\s+.*|\d+ passed.*|\d+ failed.*|\d+ skipped.*|\d+ flaky.*)$') | ForEach-Object { $_.Value.Trim() }) -join '; '
  [pscustomobject]@{ Step = $name; Exit = $code; Seconds = $seconds; Counts = $counts }
}

$results = @()
$results += Step 'test-db' { docker compose --profile test up -d --wait }
$results += Step 'build' { npm run build }
$results += Step 'server' { npm test --workspace server }
$results += Step 'client' { npm test --workspace client }
$results += Step 'e2e' { npm run test:e2e }
if (-not $SkipPerf) {
  $saved = $env:DATABASE_URL; Remove-Item Env:DATABASE_URL -ErrorAction SilentlyContinue
  $results += Step 'perf-db' { docker compose -p se-gprj3-perf -f compose.perf.yaml up -d --wait }
  $results += Step 'perf' { node --env-file=.env server/perf/run.mjs }
  $results += Step 'perf-db-stop' { docker compose -p se-gprj3-perf -f compose.perf.yaml stop }
  if ($saved) { $env:DATABASE_URL = $saved }
}

$lines = @(
  "# Final regression $sha",
  '',
  "Commit: $full ($branch)",
  "Date: $((Get-Date).ToString('yyyy-MM-dd HH:mm')) Asia/Bangkok",
  "Machine: $((Get-CimInstance Win32_Processor | Select-Object -First 1).Name), Node $(node --version)",
  "Working tree (server, client, e2e, lockfile): $(if ($dirty) { 'MODIFIED, results do not count for the commit' } else { 'clean' })",
  '',
  '| Step | Exit code | Time (s) | Counts |',
  '|---|---|---|---|'
)
$lines += $results | ForEach-Object { "| $($_.Step) | $($_.Exit) | $($_.Seconds) | $($_.Counts) |" }
$lines += ''
$lines += 'Perf report: docs/evidence/sprint-3/perf-' + $sha + '*.json (written by server/perf/run.mjs).'
$lines | Out-File -Encoding utf8 (Join-Path $out 'summary.md')
Get-Content (Join-Path $out 'summary.md')
if ($results | Where-Object { $_.Exit -ne 0 }) { exit 1 }
