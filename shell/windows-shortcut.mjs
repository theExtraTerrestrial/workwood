// Puts Workwood in the Windows Start menu as a native Windows window (or, with --remove, takes it away).
// The window program is Electron for Windows, downloaded once into %LOCALAPPDATA%\Workwood; the service that
// runs your sessions stays here in WSL and is started and stopped by the window.
//   npm run shortcut            npm run shortcut -- --remove
// --after-update is how the window restarts after an update: it waits for the window to close, makes the copy
// again (only the service and page when the dependencies are unchanged), then opens the window again.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { cleanupScript } from './windows-cleanup.mjs';
import { electronVersion as version, electronZip, stageNative, writeApp, wslDistro } from './windows-parts.mjs';

const distro = wslDistro();
if (!distro) { console.error('This is for Windows with WSL, run inside your WSL distribution. On Linux or macOS, "npm run install-app" adds Workwood to your apps.'); process.exit(1); }
const win = (file, args) => execFileSync(file, args, { cwd: '/mnt/c', encoding: 'utf8' }).replace(/\r/g, '').trim();
const ps = script => win('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', script]);
const dir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const home = path.join(ps('[Environment]::GetFolderPath("LocalApplicationData")'), 'Workwood').replace(/\//g, '\\');
const link = path.join(ps('[Environment]::GetFolderPath("Programs")'), 'Workwood.lnk').replace(/\//g, '\\');
const q = s => `'${s.replace(/'/g, "''")}'`;
const here = p => execFileSync('wslpath', ['-u', p], { encoding: 'utf8' }).trim();
const H = here(home);

const afterUpdate = process.argv.includes('--after-update');
const running = `Get-Process electron -ErrorAction SilentlyContinue | Where-Object { $_.Path -like '${home.replace(/'/g, "''")}\\*' }`;   // this window's processes
const linuxEntry = path.join(process.env.XDG_DATA_HOME || path.join(os.homedir(), '.local', 'share'), 'applications', 'workwood.desktop');

if (process.argv.includes('--remove')) {
  if (ps(`@(${running}).Count`) !== '0') { console.error('The Workwood window is open, and Windows keeps its files while it runs. Close it, then run this again.'); process.exit(1); }
  const n = ps(cleanupScript(home));
  fs.rmSync(here(link), { force: true }); fs.rmSync(H, { recursive: true, force: true }); fs.rmSync(linuxEntry, { force: true });
  console.log(`Removed Workwood from the Start menu and from ${home}${n !== '0' ? `, with ${n} pin(s), login and link entries pointing at it` : ''}. Your sessions and settings were not touched.`);
  process.exit(0);
}
// The window program always sits at the same path, whatever Electron version is in it: pins on the taskbar, the
// Start-menu shortcut and "open at login" all point at it, and must not break when Electron is updated.
const exe = `${home}\\electron\\electron.exe`;
// After an update, the terminal Windows opens for this run is all you see while the window is closed: it says what is
// being done, step by step, while the details go to the log as before. It clears what your shell's start printed.
let tty = null, last = '', failed = '';
const show = text => { if (tty !== null) try { fs.writeSync(tty, text); } catch {} };
const step = text => {   // the step before is done
  if (last) show(' \x1b[32mdone\x1b[0m\n');
  last = text; show(`  ${text}…`); console.log(text + '…');
};
if (afterUpdate) {
  try { tty = fs.openSync('/dev/tty', 'w'); } catch {}
  show('\x1b]0;Updating Workwood\x07\x1b[2J\x1b[3J\x1b[H\n  \x1b[1mUpdating Workwood\x1b[0m\n  It opens again by itself when this is done.\n\n');
  console.log(`${new Date().toISOString()} Updating the Windows copy in ${home}`);
  step('Waiting for the window to close');
  // The closing window still holds its files (and the service's native parts) for a moment.
  for (let i = 0; i < 30 && ps(`@(${running}).Count`) !== '0'; i++) await new Promise(r => setTimeout(r, 1000));
  process.on('uncaughtException', e => { console.error(e.stack || e.message); failed = e.message; process.exit(1); });
  process.on('exit', code => {   // open the window again, updated or not; the log says what went wrong
    step('Opening Workwood');
    try { ps(`Start-Process -FilePath '${exe.replace(/'/g, "''")}' -ArgumentList '"${home.replace(/'/g, "''")}\\app"' -WorkingDirectory '${home.replace(/'/g, "''")}'`); } catch (e) { console.error(e.message); }
    if (!code) return show(' \x1b[32mdone\x1b[0m\n');
    console.error('The Windows copy was not fully updated. Run "npm run shortcut" in WSL to make it again.');
    // Kept open so the reason can be read; the window opens meanwhile, as it was before the update.
    show(`\n\n  \x1b[31mThe update did not finish\x1b[0m${failed ? ': ' + failed.split('\n')[0] : ''}\n  Workwood opens as it was. To finish, run "npm run shortcut" in WSL.\n  Details: ~/.cache/workwood/workwood.log\n\n  Press Enter to close this window.`);
    if (tty !== null) try { execFileSync('bash', ['-c', 'read -r -t 600 < /dev/tty'], { stdio: 'ignore' }); } catch {}
  });
}
// Windows keeps the files of a running program: with the window open, the copy cannot be made again.
if (!afterUpdate && ps(`@(${running}).Count`) !== '0') {
  console.error('The Workwood window is open, and Windows keeps its files while it runs. Close it, then run "npm run shortcut" again.');
  process.exit(1);
}
const runtime = path.join(H, 'electron'), stamp = path.join(runtime, '.electron-version');
if (!fs.existsSync(path.join(runtime, 'electron.exe')) || !fs.existsSync(stamp) || fs.readFileSync(stamp, 'utf8') !== version) {
  if (afterUpdate) step(`Getting the new window program (Electron ${version})`);
  // Unpacked beside it, then swapped in: if Windows still holds the old one, it stays whole and a later run swaps.
  const zip = electronZip(), next = runtime + '.new', prev = runtime + '.old';
  for (const d of [next, prev]) fs.rmSync(d, { recursive: true, force: true });
  fs.mkdirSync(next, { recursive: true });
  execFileSync('unzip', ['-q', '-o', zip, '-d', next]);
  fs.writeFileSync(path.join(next, '.electron-version'), version);
  try {
    if (fs.existsSync(runtime)) fs.renameSync(runtime, prev);
    fs.renameSync(next, runtime);
  } catch (e) {
    if (!fs.existsSync(runtime) && fs.existsSync(prev)) fs.renameSync(prev, runtime);
    console.error(`Electron ${version} is unpacked but not in place yet (${e.code || e.message}); the next "npm run shortcut" puts it there.`);
  }
}
try { fs.rmSync(runtime + '.old', { recursive: true, force: true }); } catch {}   // an older one still held goes on a later run
// Before 0.10.4 each Electron version had its own folder (electron-45.3.4): point what was made for one at the
// lasting path, then take the old folders away (one still held by Windows goes on a later run). WScript.Shell drops a
// shortcut's app ID when it saves; the window gives it back on starting, so a pin still groups with it.
const moved = ps(String.raw`$ww=${q(home)}; $exe=${q(exe)}; $old=Join-Path $ww 'electron-*\electron.exe'; $sh=New-Object -ComObject WScript.Shell; $n=0
$pins=Join-Path $env:APPDATA 'Microsoft\Internet Explorer\Quick Launch\User Pinned'
foreach ($d in @([Environment]::GetFolderPath('Programs'), (Join-Path $pins 'TaskBar'), (Join-Path $pins 'StartMenu'))) {
  if (Test-Path -LiteralPath $d) { Get-ChildItem -LiteralPath $d -Filter *.lnk | ForEach-Object {
    $s=$sh.CreateShortcut($_.FullName); if ($s.TargetPath -like $old) { $s.TargetPath=$exe; $s.Save(); $n++ } } } }
$run='HKCU:\Software\Microsoft\Windows\CurrentVersion\Run'; $k=Get-Item -LiteralPath $run
$pat=[regex]::Escape((Join-Path $ww 'electron-')) + '[^\\]+\\electron\.exe'
foreach ($v in $k.GetValueNames()) { $x=[string]$k.GetValue($v); if ($x -match $pat) { Set-ItemProperty -LiteralPath $run -Name $v -Value ($x -replace $pat, $exe.Replace('$','$$')); $n++ } }
$n`);
if (moved !== '0') console.log(`Pointed ${moved} shortcut(s) and login entries at ${exe}.`);
for (const old of fs.readdirSync(H).filter(n => /^electron-/.test(n))) {
  try { fs.rmSync(path.join(H, old), { recursive: true, force: true }); } catch { console.log(`Could not remove ${old} yet (still in use); a later run takes it away.`); }
}
// Pinned to the taskbar, Windows may start electron.exe with nothing after it, which shows Electron's own start
// page. Electron opens resources\app before that page, so a small app there starts Workwood all the same.
const stub = path.join(runtime, 'resources', 'app');
fs.mkdirSync(stub, { recursive: true });
fs.writeFileSync(path.join(stub, 'package.json'), JSON.stringify({ name: 'workwood', productName: 'Workwood', main: 'main.cjs' }));
fs.writeFileSync(path.join(stub, 'main.cjs'), "// Written by \"npm run shortcut\": starts Workwood when electron.exe is opened on its own.\nrequire(require('node:path').join(__dirname, '..', '..', '..', 'app', 'main.cjs'));\n");
// The Windows copy of the service: this project's service and page, with the Windows builds of what they need.
// Built here, then unpacked on the Windows side in one go (copying thousands of small files across is slow).
const lockSum = createHash('sha256').update(fs.readFileSync(path.join(dir, 'package-lock.json'))).digest('hex');
const lockFile = path.join(H, 'native', '.package-lock.sha256');
const sameDeps = fs.existsSync(path.join(H, 'native', 'node_modules')) && fs.existsSync(lockFile) && fs.readFileSync(lockFile, 'utf8') === lockSum;
if (!process.argv.includes('--window-only') && sameDeps) {
  // The dependencies are as before: only the service and the page change, a few files.
  if (afterUpdate) step('Copying the new service and page');
  for (const d of ['service', 'ui']) { fs.rmSync(path.join(H, 'native', d), { recursive: true, force: true }); fs.cpSync(path.join(dir, d), path.join(H, 'native', d), { recursive: true }); }
  fs.copyFileSync(path.join(dir, 'package.json'), path.join(H, 'native', 'package.json'));
} else if (!process.argv.includes('--window-only')) {
  if (afterUpdate) step('Preparing the Windows copy of the service (a minute or two)');
  else console.log('Preparing the Windows copy of the service…');
  const stage = stageNative(dir);
  const tar = path.join(H, 'native.tar');
  fs.mkdirSync(H, { recursive: true });
  execFileSync('tar', ['-cf', tar, '-C', stage, '.']);
  fs.rmSync(path.join(H, 'native'), { recursive: true, force: true }); fs.mkdirSync(path.join(H, 'native'));
  win("tar.exe", ["-xf", home + "\\native.tar", "-C", home + "\\native"]);
  fs.rmSync(tar, { force: true }); fs.rmSync(stage, { recursive: true, force: true });
  fs.writeFileSync(lockFile, lockSum);
  // The speech model, if it is already here, so Windows does not download it again.
  const model = path.join(os.homedir(), '.cache', 'workwood', 'models'), winHome = here(ps('[Environment]::GetFolderPath("UserProfile")'));
  if (fs.existsSync(model) && !fs.existsSync(path.join(winHome, '.cache', 'workwood', 'models'))) fs.cpSync(model, path.join(winHome, '.cache', 'workwood', 'models'), { recursive: true });
}
if (afterUpdate) step('Updating the window');
const appDir = path.join(H, 'app');
fs.rmSync(path.join(H, 'Workwood.vbs'), { force: true });
fs.mkdirSync(path.join(os.homedir(), '.cache', 'workwood'), { recursive: true });
writeApp(appDir, dir, { distro, dir });
// An earlier install that missed WSL left a Linux launcher entry, which WSLg shows in the Start menu too.
if (fs.existsSync(linuxEntry)) { fs.rmSync(linuxEntry, { force: true }); console.log('Removed the Linux launcher entry, so the Start menu has only the Windows window.'); }
// Written only when it is missing or points elsewhere, so that it does not change on every update.
ps(`$s=(New-Object -ComObject WScript.Shell).CreateShortcut(${q(link)});if((Test-Path -LiteralPath ${q(link)}) -and $s.TargetPath -eq ${q(exe)} -and $s.Arguments -eq ${q(`"${home}\\app"`)}){return};$s.TargetPath=${q(exe)};$s.Arguments=${q(`"${home}\\app"`)};$s.IconLocation=${q(`${home}\\app\\workwood.ico`)};$s.Description='Workwood';$s.WorkingDirectory=${q(home)};$s.Save()`);
console.log(`Workwood is in the Start menu.\n  shortcut: ${link}\n  window:   ${home}\n  log:      ~/.cache/workwood/workwood.log (in WSL)`);
