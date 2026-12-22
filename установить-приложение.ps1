$ErrorActionPreference = 'SilentlyContinue'
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$frontend = Join-Path $root 'frontend'
$url = 'http://localhost:8090/'

$browserCandidates = @(
  "${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe",
  "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe",
  "$env:LOCALAPPDATA\Microsoft\Edge\Application\msedge.exe",
  "${env:ProgramFiles(x86)}\Google\Chrome\Application\chrome.exe",
  "$env:ProgramFiles\Google\Chrome\Application\chrome.exe",
  "$env:LOCALAPPDATA\Google\Chrome\Application\chrome.exe",
  "${env:ProgramFiles(x86)}\Yandex\YandexBrowser\Application\browser.exe",
  "$env:ProgramFiles\Yandex\YandexBrowser\Application\browser.exe"
)
$browser = $browserCandidates | Where-Object { Test-Path $_ } | Select-Object -First 1
if (-not $browser) { $cmd = Get-Command msedge.exe, chrome.exe, browser.exe -ErrorAction SilentlyContinue; if ($cmd) { $browser = $cmd.Source } }

$icon = Join-Path $frontend 'icons\icon.ico'
if (-not (Test-Path $icon)) { $icon = Join-Path $frontend 'icons\icon-512.png' }

$wsh = New-Object -ComObject WScript.Shell
$desktop = [Environment]::GetFolderPath('Desktop')
$startMenu = [Environment]::GetFolderPath('Programs')
$targets = @(
  (Join-Path $desktop 'Клининг Сервис.lnk'),
  (Join-Path $startMenu 'Клининг Сервис.lnk')
)

foreach ($t in $targets) {
  $lnk = $wsh.CreateShortcut($t)
  $lnk.TargetPath = $browser
  $lnk.Arguments = "--app=$url --window-size=430,860 --window-position=300,80 --app-name=Клининг Сервис"
  $lnk.WorkingDirectory = $frontend
  $lnk.IconLocation = "$icon,0"
  $lnk.Description = "Клининг Сервис — мобильное приложение (PWA)"
  $lnk.Save()
}

# Проверяем, что сервер поднят
$ok = $false
try { $r = Invoke-WebRequest -UseBasicParsing -Uri $url -TimeoutSec 2; if ($r.StatusCode -ge 200) { $ok = $true } } catch {}
if (-not $ok) {
  $py = Get-Command python -ErrorAction SilentlyContinue
  if (-not $py) { $py = Get-Command py -ErrorAction SilentlyContinue }
  if ($py) { Start-Process $py.Source -ArgumentList @('-m','http.server','8090') -WorkingDirectory $frontend -WindowStyle Minimized; Start-Sleep -Seconds 2 }
}

Write-Host "Ярлыки созданы: Рабочий стол и Меню Пуск"
Start-Process (Join-Path $desktop 'Клининг Сервис.lnk')
