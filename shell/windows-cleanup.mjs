// What Windows keeps for Workwood outside %LOCALAPPDATA%\Workwood, for taking the app away: shortcuts and pins that
// point into it (Start menu, desktop, taskbar, pinned to Start), the "open at login" entry, the workwood:// link the
// window registers for its notifications, and the notification settings Windows keeps under its app ID. Only what
// points into that folder is touched. Prints how many it took away. Used from WSL (windows-shortcut.mjs) and from
// Windows (install-app.mjs); shell/windows/package/install.ps1 has the same lines for the downloaded package.
const q = s => `'${s.replace(/'/g, "''")}'`;

export const cleanupScript = home => String.raw`$ww=${q(home.replace(/[\\/]+$/, ''))}; $n=0; $sh=New-Object -ComObject WScript.Shell
$in={ param($s) ([string]$s).ToLower().Contains(($ww + '\').ToLower()) }
$pins=Join-Path $env:APPDATA 'Microsoft\Internet Explorer\Quick Launch\User Pinned'
foreach ($d in @([Environment]::GetFolderPath('Programs'), [Environment]::GetFolderPath('Desktop'), (Join-Path $pins 'TaskBar'), (Join-Path $pins 'StartMenu'))) {
  if (Test-Path -LiteralPath $d) { Get-ChildItem -LiteralPath $d -Filter *.lnk | ForEach-Object {
    if (& $in ($sh.CreateShortcut($_.FullName).TargetPath)) { Remove-Item -LiteralPath $_.FullName -Force; $n++ } } } }
$run='HKCU:\Software\Microsoft\Windows\CurrentVersion\Run'; $ok='HKCU:\Software\Microsoft\Windows\CurrentVersion\Explorer\StartupApproved\Run'
if (Test-Path -LiteralPath $run) { $k=Get-Item -LiteralPath $run; foreach ($v in $k.GetValueNames()) { if (& $in ($k.GetValue($v))) {
  Remove-ItemProperty -LiteralPath $run -Name $v; Remove-ItemProperty -LiteralPath $ok -Name $v -ErrorAction SilentlyContinue; $n++ } } }
$cls='HKCU:\Software\Classes\workwood'
if (Test-Path -LiteralPath $cls) { $c=(Get-ItemProperty -LiteralPath "$cls\shell\open\command" -ErrorAction SilentlyContinue).'(default)'
  if (& $in $c) { Remove-Item -LiteralPath $cls -Recurse -Force; $n++ } }
$nt='HKCU:\Software\Microsoft\Windows\CurrentVersion\Notifications\Settings\Workwood'
if (Test-Path -LiteralPath $nt) { Remove-Item -LiteralPath $nt -Recurse -Force; $n++ }
$n`;
