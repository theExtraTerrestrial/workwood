// "npm run uninstall-app" in a throwaway home: it takes the app and, when told, Workwood's own data, and never the
// profiles, Claude Code's own folder or this folder. Windows and WSL need PowerShell, so this runs on macOS and Linux.
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const wsl = process.platform === 'linux' && /microsoft|wsl/i.test((() => { try { return fs.readFileSync('/proc/sys/kernel/osrelease', 'utf8'); } catch { return ''; } })());
const skip = process.platform === 'win32' || wsl || !['darwin', 'linux'].includes(process.platform) ? 'needs macOS or Linux' : false;
const homes = [];
after(() => { for (const h of homes) fs.rmSync(h, { recursive: true, force: true }); });

function setUp() {
  const home = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'workwood-uninstall-'))); homes.push(home);
  const put = (p, text = 'x') => { const f = path.join(home, p); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, text); return f; };
  const app = process.platform === 'darwin' ? put('Applications/Workwood.app/Contents/Info.plist') : put('.local/share/applications/workwood.desktop');
  const data = [put('.cache/workwood/workwood.log'), put('.config/workwood/state.json'), put('.config/workwood/phone/devices.json')];
  if (process.platform === 'darwin') data.push(put('Library/Application Support/Workwood/workwood-window.json'), put('Library/Preferences/io.github.theextraterrestrial.workwood.plist'));
  const kept = [put('.claude-profiles/work/.claude.json'), put('.claude/projects/x/s.jsonl'), put('.cache/other-app/keep')];
  return { home, app, data, kept };
}
const run = (home, ...args) => spawnSync(process.execPath, [path.join(dir, 'shell', 'uninstall.mjs'), ...args], {
  encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'],
  env: { PATH: process.env.PATH, HOME: home, XDG_DATA_HOME: path.join(home, '.local', 'share'), XDG_CONFIG_HOME: path.join(home, '.config') },
});
const gone = f => !fs.existsSync(f);

test('--all takes the app and Workwood\'s data, and leaves profiles, Claude Code and this folder', { skip }, () => {
  const s = setUp(), r = run(s.home, '--all');
  assert.equal(r.status, 0, r.stderr + r.stdout);
  assert.ok(gone(s.app), 'the app');
  for (const f of s.data) assert.ok(gone(f), f);
  for (const f of s.kept) assert.ok(fs.existsSync(f), 'kept: ' + f);
  assert.ok(gone(path.join(s.home, '.cache', 'workwood')) && gone(path.join(s.home, '.config', 'workwood')));
  assert.ok(fs.existsSync(path.join(dir, 'package.json')), 'this folder');
  assert.match(r.stdout, /Deleted\./);
  assert.match(r.stdout, /rm -rf /);
});

test('without a terminal to ask in, or with --keep-data, the data stays and only the app goes', { skip }, () => {
  for (const args of [[], ['--keep-data']]) {
    const s = setUp(), r = run(s.home, ...args);
    assert.equal(r.status, 0, r.stderr + r.stdout);
    assert.ok(gone(s.app), 'the app');
    for (const f of [...s.data, ...s.kept]) assert.ok(fs.existsSync(f), 'kept: ' + f);
    assert.match(r.stdout, /Kept\./);
    assert.match(r.stdout, /\.config\/workwood/);
  }
});
