// What the end-to-end tests share. Everything runs in a throwaway HOME (see sandbox.mjs): the real Workwood service, with
// a scripted stand-in for `claude`. No real account is used and nothing is sent to Anthropic.
// Each *.test.mjs file is its own process with its own home, service, ports and browser page, so the files run side by
// side and in any order. Inside a file the tests share these and run from top to bottom.
import { test as nodeTest, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { makeSandbox, startService, readLog, assertContained, removeSandbox } from './sandbox.mjs';

export let sb, svc, browser, page;
export const sleep = ms => new Promise(r => setTimeout(r, ms));
export async function until(fn, what, ms = 20000) {   // long: it only costs time when the test fails, and a busy computer is slow
  const end = performance.now() + ms; let last;
  while (performance.now() < end) { try { last = await fn(); if (last) return last; } catch (e) { last = e; } await sleep(60); }
  throw new Error('timed out waiting for ' + what + (last instanceof Error ? ': ' + last.message : ''));
}
export const state = async () => new Promise((resolve, reject) => {
  fetch(new URL('/api/events?token=test-token', svc.address)).then(async r => {
    const reader = r.body.getReader(); let buf = '';
    for (;;) { const { value } = await reader.read(); buf += new TextDecoder().decode(value); const m = buf.match(/event: state\ndata: (.*)\n\n/); if (m) { reader.cancel(); return resolve(JSON.parse(m[1])); } }
  }, reject);
});
export const session = id => svc.call('sessions/' + id).then(r => r.body);
export const idle = id => until(async () => { const s = await session(id); return s.run && (s.run.status === 'idle' || s.run.status === 'stopped') && s; }, 'the turn to end');
export const pending = id => until(async () => (await session(id)).run?.pending, 'a card');
export const lastText = s => s.items.filter(i => i.kind === 'assistant').pop()?.text;
export async function newSession(text, profile = 'live', extra = {}) {
  const r = await svc.call('sessions', { cwd: sb.projects.alpha, profile, text, ...extra });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  return r.body.sessionId;
}
// The news a phone gets also goes to the window on this PC, as a 'notify' event, for the kinds turned on for the PC,
// with no phone paired at all.
export function notes() {
  const ctl = new AbortController(), got = [];
  fetch(new URL('/api/events?token=test-token', svc.address), { signal: ctl.signal }).then(async r => {
    const reader = r.body.getReader(), dec = new TextDecoder(); let buf = '';
    for (;;) { const { value, done } = await reader.read(); if (done) return; buf += dec.decode(value, { stream: true });
      const frames = buf.split('\n\n'); buf = frames.pop();
      for (const f of frames) if (f.startsWith('event: notify\n')) got.push(JSON.parse(f.slice(f.indexOf('data: ') + 6))); }
  }).catch(() => {});
  return { got, stop: () => ctl.abort() };
}
export const fileOf = id => path.join(sb.home, '.claude', 'projects', sb.projects.alpha.replace(/[^A-Za-z0-9]/g, '-'), id + '.jsonl');
export const listed = async id => (await state()).sessions.find(x => x.id === id);
export const type = (id, data) => svc.call(`sessions/${id}/term/input`, { data });
export const PNG = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';
/* ---------- the window, driven by real clicks ---------- */
function findChrome() {
  if (process.env.WORKWOOD_CHROME) return process.env.WORKWOOD_CHROME;
  // Where Playwright keeps its browsers: ~/.cache on Linux, ~/Library/Caches on macOS.
  const root = path.join(os.homedir(), ...(process.platform === 'darwin' ? ['Library', 'Caches'] : ['.cache']), 'ms-playwright');
  const rels = ['chrome-headless-shell-linux64/chrome-headless-shell', 'chrome-linux/chrome', 'chrome-linux64/chrome',
    'chrome-headless-shell-mac-arm64/chrome-headless-shell', 'chrome-headless-shell-mac-x64/chrome-headless-shell'];
  try { for (const d of fs.readdirSync(root).sort().reverse()) for (const rel of rels) { const p = path.join(root, d, rel); if (fs.existsSync(p)) return p; } } catch {}
  return null;
}
export const chrome = findChrome();
/* ---------- evidence: what a failing window test leaves behind ---------- */
// In <tmp>/workwood-test-failures/<run>/<test>/, from that test alone: trace.zip (npx playwright show-trace trace.zip: the
// page, its requests and console, step by step), screenshot.png, what the fake agent logged, the service's events and
// stderr, and any step of this computer's clock. Each run has its own folder, named for when it started; the newest 5 stay.
const EVIDENCE = path.join(os.tmpdir(), 'workwood-test-failures');
// The files of one run share its folder: they have the same parent, `node --test`, and its number ends the name.
const RUN = (d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}_${d.toTimeString().slice(0, 8).replace(/:/g, '-')}_${process.ppid}`)(new Date());
function runDir() {
  const made = fs.existsSync(EVIDENCE) ? fs.readdirSync(EVIDENCE).find(n => n.startsWith(RUN.slice(0, 10)) && n.endsWith('_' + process.ppid)) : null;
  const dir = path.join(EVIDENCE, made || RUN);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
    const runs = fs.readdirSync(EVIDENCE).filter(n => /^\d{4}-/.test(n)).sort();
    for (const n of runs.slice(0, -5)) fs.rmSync(path.join(EVIDENCE, n), { recursive: true, force: true });
  }
  return dir;
}
export const ev = { events: [], jumps: [], on: false };
function watch() {
  if (ev.on) return; ev.on = true;
  const t0 = Date.now(), m0 = performance.now(); let last = 0;
  setInterval(() => { const d = (Date.now() - t0) - (performance.now() - m0); if (Math.abs(d - last) > 50) { ev.jumps.push({ at: Date.now(), ms: Math.round(d - last) }); last = d; } }, 20).unref();
  http.get(new URL('/api/events?token=test-token', svc.address), res => {
    let buf = ''; res.setEncoding('utf8');
    res.on('data', c => { buf += c; for (let i; (i = buf.indexOf('\n\n')) >= 0; buf = buf.slice(i + 2)) ev.events.push({ at: Date.now(), text: buf.slice(0, i) }); });
  }).on('socket', so => so.unref()).on('error', () => {});
}
const hms = at => new Date(at).toISOString().slice(11, 23);
async function keepEvidence(name, from, logFrom, errFrom) {
  const base = path.join(runDir(), name.replace(/^window: /, '').replace(/[^\w.-]+/g, '-').slice(0, 80));
  let dir = base; for (let k = 2; fs.existsSync(dir); k++) dir = `${base}-${k}`;   // the same test failing again, in a later run
  fs.mkdirSync(dir, { recursive: true });
  if (page) {   // a window test
    await page.screenshot({ path: path.join(dir, 'screenshot.png') }).catch(() => {});
    await page.context().tracing.stopChunk({ path: path.join(dir, 'trace.zip') }).catch(() => {});
  }
  const lines = (list, f) => list.filter(x => x.at >= from).map(f).join('\n') + '\n';
  fs.writeFileSync(path.join(dir, 'fake-agent.log'), readLog(sb).slice(logFrom).join('\n') + '\n');
  fs.writeFileSync(path.join(dir, 'events.txt'), lines(ev.events, x => hms(x.at) + '  ' + x.text.replace(/\n/g, '  ')));
  fs.writeFileSync(path.join(dir, 'service-stderr.txt'), svc.stderr().slice(errFrom));
  fs.writeFileSync(path.join(dir, 'clock.txt'), `test ran ${hms(from)} to ${hms(Date.now())}\n` + lines(ev.jumps, x => `${hms(x.at)}  clock stepped ${x.ms > 0 ? '+' : ''}${x.ms} ms`));
  return dir;
}
// A service test leaves the same, without the page: the fake agent's log, the service's events and stderr, the clock.
export function test(name, fn) {
  return nodeTest(name, async t => {
    if (!svc) return fn(t);   // before the service is up (a test of the files alone)
    watch();
    const from = Date.now(), logFrom = readLog(sb).length, errFrom = svc.stderr().length;
    try { await fn(t); }
    catch (e) { const p = page; page = null; try { e.message += '\n  evidence: ' + await keepEvidence(name, from - 2000, logFrom, errFrom); } finally { page = p; } throw e; }
  });
}
export const ui = (name, fn) => nodeTest(name, { skip: chrome ? false : 'no Chromium found; set WORKWOOD_CHROME or run: npx playwright install chromium-headless-shell' }, async () => {
  if (!page) {
    const { chromium } = await import('playwright-core');
    browser = await chromium.launch({ executablePath: chrome, args: ['--no-sandbox', '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--autoplay-policy=no-user-gesture-required'] });
    page = await browser.newPage({ viewport: { width: 1400, height: 880 } });
    page.setDefaultTimeout(20000);
    await page.addInitScript(more => { if (!localStorage.getItem('ww.more')) localStorage.setItem('ww.more', more); }, JSON.stringify(Object.fromEntries([sb.projects.alpha, sb.projects.beta].map(k => [k, 1]))));   // every session in the list, not a project's newest three
    await page.addInitScript(() => { if (!localStorage.getItem('ww.day')) localStorage.setItem('ww.day', '2026-08-01'); });   // a day without a seasonal theme, whenever the tests run
    await page.context().tracing.start({ screenshots: true, snapshots: true });
    await page.goto(svc.address + '#' + sb.sessions.alphaLive);
  }
  watch();
  const from = Date.now(), logFrom = readLog(sb).length, errFrom = svc.stderr().length;
  ev.events = ev.events.filter(x => x.at >= from - 2000);   // a little before, for what led up to it
  await page.context().tracing.startChunk({ title: name });
  try { const busy = await busyNow(); await fn(); await settle(busy); }
  catch (e) {
    e.message += '\n  evidence: ' + await keepEvidence(name, from - 2000, logFrom, errFrom);
    await page.goto('about:blank').then(() => page.goto(svc.address + '#' + sb.sessions.alphaLive)).catch(() => {});   // what it left open would fail the tests after it
    throw e;
  }
  await page.context().tracing.stopChunk();
});
// A test is over when the sessions it started are: one still working (or waiting for an answer) would go on changing
// things in the tests after it, as when a turn that ends mid-test pushes a new state over what that test set up.
// Sessions busy before it began, and those running outside Workwood or in a terminal, are not its own.
const busyNow = async () => new Set((await state()).sessions.filter(s => s.status !== 'idle').map(s => s.id));
async function settle(before) {
  // one stopped by a limit or a sign-in runs nothing, unless it is set to continue on another profile by itself
  const left = async () => { const out = [];
    for (const s of (await state()).sessions) if (s.status !== 'idle' && !before.has(s.id) && !s.outside && !s.term)
      if (s.auto || s.status === 'work' || (await session(s.id)).run?.status !== 'stopped') out.push(s);
    return out; };
  let still = await left();
  for (const end = performance.now() + 20000; still.length && performance.now() < end; still = await left()) await sleep(150);
  if (still.length) throw new Error('left running: ' + still.map(s => `"${s.title}" (${s.status === 'wait' ? 'waiting for you' : 'working'}, ${s.id})`).join(', ')
    + '. End what the test started (answer it, stop it, or wait for its turn to end) before the test does.');
}
export const send = async text => { await page.fill('#input', text); await page.press('#input', 'Enter'); };
export const more = async k => { await page.click('#bMore'); if (['copyid', 'report', 'delete'].includes(k)) await page.click('#hmenu [data-h=more]'); await page.click(`#hmenu [data-h="${k}"]`); };   // one of the header's actions in ⋮
export const startNew = async (text, pick = {}) => {
  await page.click('#newSess');
  if (pick.project) { await page.click('#pProject'); await page.click(`#mProject .item:has-text("${pick.project}")`); }
  if (pick.profile) { await page.click('#pProfile'); await page.click(`#mProfile [data-prof="${pick.profile}"]`); }
  await send(text);
};
export const toWall = async () => { if (!await page.locator('#wall').isVisible()) { await page.click('#wallBtn'); } await page.waitForSelector('#wall:not([hidden])'); await page.waitForFunction(() => window.Scenes?.kind); };
export const offWall = async () => { await page.evaluate(() => { for (const p of [...WL.panes]) wallDrop(p.id); }); await page.click('#wlTop [data-whome]'); await page.waitForSelector('#wall', { state: 'hidden' });
  await page.evaluate(() => { for (const k of ['ww.look', 'ww.home', 'ww.wallOpen', 'ww.wallclock', 'ww.stars', 'ww.chart', 'ww.neb', 'ww.games', 'ww.gamesSeen', 'ww.pond', 'ww.pondDeeds']) localStorage.removeItem(k); window.Stars?.read(); }); };
export const open = () => page.evaluate(() => WL.panes.map(p => p.id));
export const pane = async id => { await page.waitForFunction(id => WL.panes.find(p => p.id === id)?.ready, id); return page.frames()[(await Promise.all(page.frames().map(f => f.evaluate(id => window !== top && (id === 'new' ? V.isNew && !V.plan : V.sel === id || V.plan === id), id).catch(() => false)))).indexOf(true)]; };
export const wide = async f => { const size = page.viewportSize(); await page.setViewportSize({ width: 1440, height: 900 }); try { await f(); } finally { await page.setViewportSize(size); } };

before(async () => {
  sb = makeSandbox();
  svc = await startService(sb);
  await until(async () => (await state()).fresh, 'the first full load');
});
after(async () => {
  await browser?.close(); svc?.stop();
  try { if (sb) assert.deepEqual(assertContained(sb), []); } finally { if (sb && !process.env.KEEP_SANDBOX) removeSandbox(sb); }
});
