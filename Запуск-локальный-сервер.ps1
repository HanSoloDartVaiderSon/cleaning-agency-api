$ErrorActionPreference = 'SilentlyContinue'
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$frontend = Join-Path $root 'frontend'
$port = 8090

# Проверяем, не поднят ли уже сервер
$already = $false
try {
  $resp = Invoke-WebRequest -UseBasicParsing -Uri "http://localhost:$port/" -TimeoutSec 1
  if ($resp.StatusCode -ge 200) { $already = $true }
} catch {}

if (-not $already) {
  # Запуск локального сервера (Python)
  $py = Get-Command python -ErrorAction SilentlyContinue
  if (-not $py) { $py = Get-Command py -ErrorAction SilentlyContinue }
  if ($py) {
    Start-Process $py.Source -ArgumentList @('-m','http.server',"$port") -WorkingDirectory $frontend -WindowStyle Minimized
    Start-Sleep -Seconds 1
  } else {
    # fallback: открыть файл напрямую
    Start-Process (Join-Path $frontend 'index.html')
    exit 0
  }
}

$uri = "http://localhost:$port/"

# Открываем как отдельное окно приложения
$edgeCandidates = @(
  (Join-Path ${env:ProgramFiles(x86)} 'Microsoft\Edge\Application\msedge.exe'),
  (Join-Path $env:ProgramFiles 'Microsoft\Edge\Application\msedge.exe'),
  (Join-Path $env:LOCALAPPDATA 'Microsoft\Edge\Application\msedge.exe')
)
$edge = $edgeCandidates | Where-Object { Test-Path $_ } | Select-Object -First 1
if (-not $edge) { $cmd = Get-Command msedge.exe -ErrorAction SilentlyContinue; if ($cmd) { $edge = $cmd.Source } }

$chromeCandidates = @(
  (Join-Path ${env:ProgramFiles(x86)} 'Google\Chrome\Application\chrome.exe'),
  (Join-Path $env:ProgramFiles 'Google\Chrome\Application\chrome.exe'),
  (Join-Path $env:LOCALAPPDATA 'Google\Chrome\Application\chrome.exe')
)
$chrome = $chromeCandidates | Where-Object { Test-Path $_ } | Select-Object -First 1
if (-not $chrome) { $cmd = Get-Command chrome.exe -ErrorAction SilentlyContinue; if ($cmd) { $chrome = $cmd.Source } }

if ($edge) {
  Start-Process $edge "--app=$uri --window-size=430,860 --window-position=200,40 --app-name=`"Клининг Сервис`""
} elseif ($chrome) {
  Start-Process $chrome "--app=$uri --window-size=430,860 --window-position=200,40 --app-name=`"Клининг Сервис`""
} else {
  Start-Process $uri
}
