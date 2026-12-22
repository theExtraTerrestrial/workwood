// Claude Code's own version against the newest one, and `claude update` to get it; the Agent SDK Workwood is built
// with, against its newest. Workwood runs your own `claude`, so a model Claude Code learns about reaches Workwood's
// menus once that `claude` is updated, which Workwood does by itself unless Claude Code's own updates are off. The SDK comes with Workwood: a newer one arrives with a Workwood update.
import { execFile } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { HOME, cleanEnv, claudeVersion, forgetClaudeVersion } from './sources.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const REGISTRY = (process.env.WORKWOOD_NPM_REGISTRY || 'https://registry.npmjs.org').replace(/\/$/, '');
const EVERY = 3 * 3600e3;
const readJson = f => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } };
const sdkVersion = () => readJson(path.join(ROOT, 'node_modules', '@anthropic-ai', 'claude-agent-sdk', 'package.json'))?.version || null;

/** -1, 0 or 1, comparing two versions such as 2.1.336 and 2.1.355 part by part. */
export function compareVersions(a, b) {
  const pa = String(a).split(/[.-]/).map(Number), pb = String(b).split(/[.-]/).map(Number);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) { const x = pa[i] || 0, y = pb[i] || 0; if (x !== y) return x < y ? -1 : 1; }
  return 0;
}

// Which of its release channels Claude Code follows (settings.json `autoUpdatesChannel`), and whether it updates itself:
// when it does, Workwood updates it too (Claude Code started by the SDK, as Workwood starts it, does not update itself).
// `offBy` says where its updates were turned off, for the window to tell; Workwood leaves that setting to you.
function prefs() {
  const s = readJson(path.join(HOME, '.claude', 'settings.json')) || {}, c = readJson(path.join(HOME, '.claude.json')) || {};
  const offBy = process.env.DISABLE_AUTOUPDATER ? 'DISABLE_AUTOUPDATER is set where Workwood was started'
    : s.env?.DISABLE_AUTOUPDATER ? 'DISABLE_AUTOUPDATER is set in ~/.claude/settings.json'
    // a native install marks an autoUpdates: false it was moved over with as not counting, as Claude Code itself reads it
    : c.autoUpdates === false && !(c.installMethod === 'native' && c.autoUpdatesProtectedForNative === true) ? 'autoUpdates is false in ~/.claude.json' : '';
  return { channel: s.autoUpdatesChannel === 'stable' ? 'stable' : 'latest', auto: !offBy, offBy };
}
async function tags(pkg) {
  const r = await fetch(`${REGISTRY}/-/package/${pkg}/dist-tags`, { signal: AbortSignal.timeout(15000), headers: { accept: 'application/json' } });
  if (!r.ok) throw new Error(`npm answered ${r.status}`);
  return r.json();
}

// What the window shows (Settings, About). state: unknown (not checked, or Claude Code not found), current, ready, updated.
const st = { state: 'unknown', installed: null, latest: null, channel: 'latest', auto: true, offBy: '', byItself: false, sdk: sdkVersion(), sdkLatest: null,
  checking: false, updating: false, error: '', at: 0 };
let changed = () => {}, claudeFile = () => undefined, updated = () => {};
const set = patch => { Object.assign(st, patch); changed(); };
export const status = () => ({ ...st });

let checking = null, failedOn = null, failedWhy = '';   // failedOn: the version Workwood failed to update to by itself; not tried again
export function check() { return checking ||= doCheck().then(autoUpdate).finally(() => { checking = null; }); }
// A newer Claude Code is put in at once when Claude Code's own updates are on; one that failed is left to the Update button.
async function autoUpdate(s) {
  if (s.state !== 'ready' || !s.auto || s.updating || failedOn === s.latest) return s;
  try { return await apply({ byItself: true }); } catch { failedOn = s.latest; failedWhy = st.error; return status(); }
}
async function doCheck() {
  if (st.updating) return status();
  set({ checking: true, ...prefs() });
  try {
    forgetClaudeVersion();
    const [installed, cc, sdk] = await Promise.all([claudeVersion(claudeFile()), tags('@anthropic-ai/claude-code').catch(e => e), tags('@anthropic-ai/claude-agent-sdk').catch(() => null)]);
    const latest = cc instanceof Error ? st.latest : cc[st.channel] || cc.latest || null;
    const state = !installed || !latest ? 'unknown' : compareVersions(latest, installed) > 0 ? 'ready' : 'current';
    set({ installed, latest, sdkLatest: sdk?.latest || st.sdkLatest, state, at: Date.now(),
      error: cc instanceof Error ? 'Could not reach npm to check: ' + cc.message : !installed ? 'Claude Code was not found'
        : state === 'ready' && failedOn === latest ? failedWhy : '' });
  } finally { set({ checking: false }); }
  return status();
}

/** Runs `claude update`, then reads the version again. A session already running keeps the Claude Code it started with. */
export async function apply({ byItself = false } = {}) {
  if (st.updating) throw new Error('Claude Code is already being updated.');
  const file = claudeFile() || 'claude', before = st.installed;
  set({ updating: true, error: '' });
  try {
    const out = await new Promise((resolve, reject) => execFile(file, ['update'], { env: cleanEnv(), timeout: 300000, maxBuffer: 8e6, windowsHide: true },
      (e, so, se) => { const text = (String(so) + '\n' + String(se)).trim(); e ? reject(new Error(text.split('\n').filter(Boolean).pop() || e.message)) : resolve(text); }));
    forgetClaudeVersion();
    const now = await claudeVersion(file);
    if (now && before && compareVersions(now, before) <= 0) {
      set({ updating: false, error: 'Claude Code is still ' + now + ': ' + (out.split('\n').filter(Boolean).pop() || 'claude update changed nothing') });
      if (byItself) { failedOn = st.latest; failedWhy = st.error; }
      return status();
    }
    set({ updating: false, installed: now, state: st.latest && now && compareVersions(st.latest, now) > 0 ? 'ready' : 'updated', at: Date.now(), byItself });
    updated(now);
  } catch (e) { set({ updating: false, error: 'claude update failed: ' + e.message }); throw e; }
  return status();
}

/** Checks soon after start, then every few hours. `file` gives the `claude` Workwood runs; `onUpdated` hears of a new one. */
export function watch({ onChange, file, onUpdated }) {
  changed = onChange; claudeFile = file; updated = onUpdated || updated;
  setTimeout(() => check().catch(() => {}), Number(process.env.WORKWOOD_UPDATE_DELAY ?? 8000)).unref();
  setInterval(() => check().catch(() => {}), EVERY).unref();
}
