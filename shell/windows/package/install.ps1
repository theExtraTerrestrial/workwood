# Puts Workwood on this PC: copies it to %LOCALAPPDATA%\Workwood and adds it to the Start menu.
# Run it through "Install Workwood.cmd". -To and -NoShortcut exist for trying it out somewhere else.
param([string]$To = (Join-Path $env:LOCALAPPDATA 'Workwood'), [switch]$NoShortcut, [switch]$Remove, [switch]$All)
$ErrorActionPreference = 'Stop'
$src = Split-Path -Parent $MyInvocation.MyCommand.Path
$link = Join-Path ([Environment]::GetFolderPath('Programs')) 'Workwood.lnk'

if (Get-Process electron -ErrorAction SilentlyContinue | Where-Object { $_.Path -like "$To\*" }) {
  Write-Host 'Workwood is open. Close it, then run this again.'; exit 1
}
if ($Remove) {
  # As shell/windows-cleanup.mjs: pins, shortcuts, the login entry, the workwood:// link and the notification settings
  # that point into $To. -All also deletes Workwood's own data; profiles and Claude Code's history stay.
  $ww = $To.TrimEnd('\'); $sh = New-Object -ComObject WScript.Shell
  $in = { param($s) ([string]$s).ToLower().Contains(($ww + '\').ToLower()) }
  $pins = Join-Path $env:APPDATA 'Microsoft\Internet Explorer\Quick Launch\User Pinned'
  if (-not $NoShortcut) {
    foreach ($d in @([Environment]::GetFolderPath('Programs'), [Environment]::GetFolderPath('Desktop'), (Join-Path $pins 'TaskBar'), (Join-Path $pins 'StartMenu'))) {
      if (Test-Path -LiteralPath $d) { Get-ChildItem -LiteralPath $d -Filter *.lnk | ForEach-Object {
        if (& $in ($sh.CreateShortcut($_.FullName).TargetPath)) { Remove-Item -LiteralPath $_.FullName -Force } } } }
    if (Test-Path $link) { Remove-Item -Force $link }
  }
  $run = 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Run'; $ok = 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Explorer\StartupApproved\Run'
  if (Test-Path -LiteralPath $run) { $k = Get-Item -LiteralPath $run; foreach ($v in $k.GetValueNames()) { if (& $in ($k.GetValue($v))) {
    Remove-ItemProperty -LiteralPath $run -Name $v; Remove-ItemProperty -LiteralPath $ok -Name $v -ErrorAction SilentlyContinue } } }
  $cls = 'HKCU:\Software\Classes\workwood'
  if (Test-Path -LiteralPath $cls) { $c = (Get-ItemProperty -LiteralPath "$cls\shell\open\command" -ErrorAction SilentlyContinue).'(default)'
    if (& $in $c) { Remove-Item -LiteralPath $cls -Recurse -Force } }
  $nt = 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Notifications\Settings\Workwood'
  if (Test-Path -LiteralPath $nt) { Remove-Item -LiteralPath $nt -Recurse -Force }
  if (Test-Path $To) { Remove-Item -Recurse -Force $To }
  $data = @((Join-Path $env:USERPROFILE '.cache\workwood'), (Join-Path $env:USERPROFILE '.config\workwood'), (Join-Path $env:APPDATA 'Workwood')) | Where-Object { Test-Path -LiteralPath $_ }
  if ($data) {
    Write-Host 'Workwood was removed. Its own data is still here:'; $data | ForEach-Object { Write-Host "  $_" }
    $yes = $All -or ((Read-Host 'Delete it too? Your profiles and Claude Code history stay. [y/N]') -match '^(y|yes)$')
    if ($yes) { $data | ForEach-Object { Remove-Item -LiteralPath $_ -Recurse -Force }; Write-Host 'Deleted.' } else { Write-Host 'Kept.' }
  } else { Write-Host 'Workwood was removed.' }
  Write-Host 'Your profiles (.claude-profiles) and Claude Code (.claude) were not touched.'; exit 0
}
if (-not (Test-Path (Join-Path $src 'app\main.cjs'))) { Write-Host 'Unzip the whole folder first, then run this again.'; exit 1 }

New-Item -ItemType Directory -Force $To | Out-Null
# A PC that also has the WSL side set up keeps knowing where it is.
$cfg = Join-Path $To 'app\config.json'
$kept = if (Test-Path $cfg) { Get-Content -Raw $cfg } else { $null }
Get-ChildItem $To -Directory | Where-Object { $_.Name -like 'electron*' -or $_.Name -eq 'app' -or $_.Name -eq 'native' } | Remove-Item -Recurse -Force
Write-Host 'Copying Workwood...'
robocopy $src $To /E /MT:16 /NFL /NDL /NJH /NJS /NP /XF install.ps1 | Out-Null
if ($LASTEXITCODE -ge 8) { Write-Host "Copying failed (robocopy $LASTEXITCODE)."; exit 1 }
if ($kept) { Set-Content -Path $cfg -Value $kept -NoNewline }

# The window program is always at the same path. Before 0.10.4 its folder carried Electron's version (electron-45.3.4):
# pins, the Start-menu shortcut and the login entry made for one are pointed at the lasting path. Saving drops a pin's
# app ID; the window gives it back on starting, so the pin still groups with it.
$exe = Join-Path $To 'electron\electron.exe'
$old = Join-Path $To 'electron-*\electron.exe'; $sh = New-Object -ComObject WScript.Shell
$pins = Join-Path $env:APPDATA 'Microsoft\Internet Explorer\Quick Launch\User Pinned'
foreach ($d in @([Environment]::GetFolderPath('Programs'), (Join-Path $pins 'TaskBar'), (Join-Path $pins 'StartMenu'))) {
  if (Test-Path -LiteralPath $d) { Get-ChildItem -LiteralPath $d -Filter *.lnk | ForEach-Object {
    $l = $sh.CreateShortcut($_.FullName); if ($l.TargetPath -like $old) { $l.TargetPath = $exe; $l.Save() } } } }
$run = 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Run'; $k = Get-Item -LiteralPath $run
$pat = [regex]::Escape((Join-Path $To 'electron-')) + '[^\\]+\\electron\.exe'
foreach ($v in $k.GetValueNames()) { $x = [string]$k.GetValue($v); if ($x -match $pat) { Set-ItemProperty -LiteralPath $run -Name $v -Value ($x -replace $pat, $exe.Replace('$', '$$')) } }
if (-not $NoShortcut) {
  $s = $sh.CreateShortcut($link)
  $s.TargetPath = $exe; $s.Arguments = '"' + (Join-Path $To 'app') + '"'
  $s.IconLocation = Join-Path $To 'app\workwood.ico'; $s.Description = 'Workwood'; $s.WorkingDirectory = $To; $s.Save()
}
Write-Host ''
Write-Host 'Workwood is installed. Open it from the Start menu.'
$claude = Join-Path $env:USERPROFILE '.local\bin\claude.exe'
if (-not (Test-Path $claude) -and -not (Get-Command claude -ErrorAction SilentlyContinue)) {
  Write-Host 'Claude Code was not found on this PC. Install it and sign in before starting a session:'
  Write-Host '  https://claude.com/claude-code'
}
exit 0
