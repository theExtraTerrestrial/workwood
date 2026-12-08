// Takes Workwood off this machine: the app (as "npm run install-app -- --remove", with the pins, login entry and
// link Windows keeps for it), then, if you say so, Workwood's own data. Never touched: your profiles
// (~/.claude-profiles), Claude Code and its history (~/.claude), and this folder, whose removal it prints.
//   npm run uninstall-app              asks before deleting the data
//   npm run uninstall-app -- --all     deletes the data without asking
//   npm run uninstall-app -- --keep-data
// Works the same on macOS, Linux, Windows, and inside WSL (where the Windows window and its data go too).
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import readline from 'node:readline/promises';
import { fileURLToPath } from 'node:url';

const dir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const all = process.argv.includes('--all'), keep = process.argv.includes('--keep-data');
const home = os.homedir();
const inWsl = process.platform === 'linux' && (!!process.env.WSL_DISTRO_NAME || (() => { try { return /microsoft|wsl/i.test(fs.readFileSync('/proc/sys/kernel/osrelease', 'utf8')); } catch { return false; } })());
const tilde = p => p.startsWith(home + path.sep) ? '~' + p.slice(home.length) : p;

// A window started from this folder (npm start, the Linux launcher) or the macOS app would write its files again.
if (process.platform !== 'win32') {
  let ps = '';
  try { ps = execFileSync('ps', ['-Ao', 'args='], { encoding: 'utf8' }); } catch {}
  const mine = ps.split('\n').some(l => l.includes(path.join(dir, 'node_modules', 'electron') + path.sep) || l.includes(path.join(home, 'Applications', 'Workwood.app', 'Contents', 'MacOS') + path.sep));
  if (mine) { console.error('Workwood is open. Quit it, then run this again.'); process.exit(1); }
}

// 1. The app, as install-app takes it away (it stops by itself while the Windows window is open).
const r = spawnSync(process.execPath, [path.join(dir, 'shell', 'install-app.mjs'), '--remove'], { stdio: 'inherit' });
if (r.status !== 0) process.exit(r.status || 1);

// 2. Workwood's own data: what the service keeps, and what the window keeps beside Electron's own files.
const data = [path.join(home, '.cache', 'workwood'), path.join(home, '.config', 'workwood')];
if (process.platform === 'darwin') {
  const lib = path.join(home, 'Library');
  data.push(path.join(lib, 'Application Support', 'Workwood'), path.join(lib, 'Application Support', 'workwood'),
    path.join(lib, 'Preferences', 'io.github.theextraterrestrial.workwood.plist'),
    path.join(lib, 'Saved Application State', 'io.github.theextraterrestrial.workwood.savedState'),
    path.join(lib, 'Caches', 'io.github.theextraterrestrial.workwood'));
} else if (process.platform === 'linux') {
  data.push(path.join(process.env.XDG_CONFIG_HOME || path.join(home, '.config'), 'workwood'));
} else if (process.platform === 'win32') {
  data.push(path.join(process.env.APPDATA || path.join(home, 'AppData', 'Roaming'), 'Workwood'));
}
if (inWsl) {   // the Windows side: its window's settings, and the data of the service it runs on Windows
  try {
    const win = name => execFileSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', `[Environment]::GetFolderPath("${name}")`], { cwd: '/mnt/c', encoding: 'utf8' }).replace(/\r/g, '').trim();
    const here = p => execFileSync('wslpath', ['-u', p], { encoding: 'utf8' }).trim();
    const user = here(win('UserProfile')), roaming = here(win('ApplicationData'));
    data.push(path.join(user, '.cache', 'workwood'), path.join(user, '.config', 'workwood'), path.join(roaming, 'Workwood'));
  } catch (e) { console.log(`The Windows side's data could not be found (${String(e.message).split('\n')[0]}); it is left as it is.`); }
}
// One place once, whatever its name (macOS and Windows do not tell Workwood from workwood).
const seen = new Set(), found = [];
for (const p of data) {
  let real; try { real = fs.realpathSync.native(p); } catch { continue; }
  if (!seen.has(real.toLowerCase())) { seen.add(real.toLowerCase()); found.push(p); }
}

if (found.length) {
  console.log(`\nWorkwood's own data (settings, paired phones, the log, pictures, attachments, handoffs, dictation models):\n${found.map(p => '  ' + tilde(p)).join('\n')}`);
  let yes = all;
  if (!all && !keep) {
    if (process.stdin.isTTY) {
      const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
      yes = /^\s*y(es)?\s*$/i.test(await rl.question('Delete it too? Your profiles and Claude Code history stay. [y/N] '));
      rl.close();
    } else console.log('Not asked here (no terminal): add -- --all to delete it.');
  }
  if (yes) {
    const failed = [];
    for (const p of found) { try { fs.rmSync(p, { recursive: true, force: true }); } catch (e) { failed.push(`${tilde(p)} (${e.code || e.message})`); } }
    console.log(failed.length ? `Could not delete:\n  ${failed.join('\n  ')}` : 'Deleted.');
  } else console.log('Kept. "npm run uninstall-app -- --all" deletes it later.');
}

console.log(`\nNot touched: your profiles (~/.claude-profiles) and Claude Code with its history (~/.claude).
Workwood's folder is still here. To delete it as well:\n  ${process.platform === 'win32' ? `Remove-Item -Recurse -Force ${JSON.stringify(dir)}` : `rm -rf ${JSON.stringify(dir)}`}`);
