// A throwaway HOME for tests, in the same spirit as Claudius's own test suite:
// a plausible ~/.claude pool, profiles with made-up tokens, a fake `claude` that
// plays a scripted agent, and a `claudius` that only records being called (Workwood
// has its own implementation and must never run it). Nothing here touches the real home; `assertContained` checks that at the end.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, execFileSync } from 'node:child_process';
import http from 'node:http';
import net from 'node:net';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REAL_HOME = os.homedir();
const NODE = process.execPath;
const w = (file, text, mode) => { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, text, mode ? { mode } : undefined); };
const now = () => Math.floor(Date.now() / 1000);

export const ACCOUNTS = { live: '11111111-1111-4111-8111-111111111111', other: '22222222-2222-4222-8222-222222222222', full: '33333333-3333-4333-8333-333333333333' };

export function findChrome() {
  if (process.env.WORKWOOD_CHROME) return process.env.WORKWOOD_CHROME;
  // Where Playwright keeps its browsers: ~/.cache on Linux, ~/Library/Caches on macOS.
  const root = path.join(os.homedir(), ...(process.platform === 'darwin' ? ['Library', 'Caches'] : ['.cache']), 'ms-playwright');
  const rels = ['chrome-headless-shell-linux64/chrome-headless-shell', 'chrome-linux/chrome', 'chrome-linux64/chrome',
    'chrome-headless-shell-mac-arm64/chrome-headless-shell', 'chrome-headless-shell-mac-x64/chrome-headless-shell'];
  try { for (const d of fs.readdirSync(root).sort().reverse()) for (const rel of rels) { const p = path.join(root, d, rel); if (fs.existsSync(p)) return p; } } catch {}
  return null;
}

export function makeSandbox() {
  // The real path: on macOS the temp folder is behind a link (/var -> /private/var), and Claude Code and the
  // service see the resolved one.
  const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'workwood-test.')));
  const home = path.join(root, 'home'), bin = path.join(root, 'bin');
  const creds = name => JSON.stringify({ claudeAiOauth: { accessToken: 'tok-' + name, refreshToken: 'rt-' + name, expiresAt: (now() + 3600) * 1000, subscriptionType: 'pro' } });
  const ident = name => JSON.stringify({ oauthAccount: { emailAddress: `${name}@example.com`, accountUuid: ACCOUNTS[name], organizationName: 'Test' }, hasCompletedOnboarding: true, projects: {} });

  // the global pool: ~/.claude is the live account
  for (const d of ['agents', 'commands', 'skills', 'plans', 'tasks', 'sessions', 'file-history', 'plugins']) fs.mkdirSync(path.join(home, '.claude', d), { recursive: true });
  w(path.join(home, '.claude', 'CLAUDE.md'), '');
  w(path.join(home, '.claude', 'history.jsonl'), '');
  w(path.join(home, '.claude', 'settings.json'), JSON.stringify({ model: 'sonnet', effortLevel: 'high' }));
  w(path.join(home, '.claude', '.credentials.json'), creds('live'), 0o600);
  w(path.join(home, '.claude.json'), ident('live'));

  // three profiles: the live one, a second account, and one at its 5-hour limit
  const usage = { live: [34, 41], other: [12, 20], full: [100, 72] };
  for (const name of Object.keys(ACCOUNTS)) {
    const d = path.join(home, '.claude-profiles', name);
    w(path.join(d, '.credentials.json'), creds(name), 0o600);
    w(path.join(d, '.claude.json'), ident(name));
    w(path.join(d, '.usage'), `${usage[name][0]} ${usage[name][1]} ${now()} ${now() + 1700} ${now() + 400000}\n`, 0o600);
  }
  w(path.join(home, '.claude-profiles', '.active_profile'), 'live');

  // two projects with past sessions
  const projects = {};
  for (const p of ['alpha', 'beta']) { projects[p] = path.join(home, 'workspace', p); fs.mkdirSync(projects[p], { recursive: true }); }
  w(path.join(projects.alpha, '.claude', 'skills', 'mockup', 'SKILL.md'), '---\nname: mockup\ndescription: Build standalone mockups\n---\n');
  // beta is a git repository with a commit, and then some changes on top of it
  const g = (...args) => execFileSync('git', ['-C', projects.beta, '-c', 'user.name=Test', '-c', 'user.email=test@example.invalid', '-c', 'commit.gpgsign=false', ...args],
    { env: { ...process.env, HOME: home, GIT_CONFIG_NOSYSTEM: '1' }, stdio: 'ignore' });
  w(path.join(projects.beta, 'notes.txt'), 'one\ntwo\nthree\n'); w(path.join(projects.beta, 'old.txt'), 'gone soon\n');
  g('init', '-q', '-b', 'main'); g('add', '-A'); g('commit', '-q', '-m', 'start');
  w(path.join(projects.beta, 'notes.txt'), 'one\n2\nthree\nfour\n'); fs.rmSync(path.join(projects.beta, 'old.txt'));
  w(path.join(projects.beta, 'fresh.md'), '# Fresh\nA new file.\n'); fs.writeFileSync(path.join(projects.beta, 'pic.bin'), Buffer.from([1, 0, 2, 0, 3]));
  // the folder Workwood "runs from", for updates: a clone of a bare repository standing in for GitHub
  const origin = path.join(root, 'origin.git'), app = path.join(root, 'app');
  execFileSync('git', ['init', '-q', '--bare', '-b', 'main', origin], { stdio: 'ignore' });
  const ag = (...args) => execFileSync('git', ['-C', app, '-c', 'user.name=Test', '-c', 'user.email=test@example.invalid', '-c', 'commit.gpgsign=false', ...args], { env: { ...process.env, HOME: home, GIT_CONFIG_NOSYSTEM: '1' }, stdio: 'ignore' });
  fs.mkdirSync(app); w(path.join(app, 'README.md'), '# app\n'); w(path.join(app, 'package.json'), '{}\n'); w(path.join(app, 'package-lock.json'), '{}\n');
  ag('init', '-q', '-b', 'main'); ag('add', '-A'); ag('commit', '-q', '-m', 'first'); ag('remote', 'add', 'origin', origin); ag('push', '-q', '-u', 'origin', 'main');
  const sb = { root, home, bin, projects, app, origin, log: path.join(root, 'claude.log'), agents: path.join(root, 'agents.json'), sessions: {},
    usage: Object.fromEntries(Object.entries(usage).map(([k, v]) => [k, [...v]])), usageReads: [], usageMost: 0, renewals: [] };
  sb.sessions.alphaLive = addSession(sb, 'alpha', 'live', 'Tidy the alpha readme', 'The readme is tidied.', 300);
  sb.sessions.betaOther = addSession(sb, 'beta', 'other', 'Add a beta changelog', 'The changelog is added.', 7200);
  sb.sessions.betaFable = addSession(sb, 'beta', 'other', 'Plan the beta launch', 'Planned.', 9000, { model: 'claude-fable-5-2', effort: 'xhigh' });
  sb.sessions.alphaOld = addSession(sb, 'alpha', 'live', 'Alpha notes from last week', 'Noted.', 8 * 86400);
  sb.sessions.alphaOutside = addSession(sb, 'alpha', 'live', 'Refactor the alpha parser', 'Working on it.', 60);
  w(sb.agents, JSON.stringify([{ pid: 1, cwd: projects.alpha, kind: 'interactive', sessionId: sb.sessions.alphaOutside, name: 'outside', status: 'busy' }]));
  w(sb.log, '');

  // fake commands, first on PATH
  w(path.join(bin, 'claude'), `#!${NODE}\nimport(${JSON.stringify(path.join(HERE, 'fake-claude.mjs'))});\n`, 0o755);
  // Workwood never runs claudius: any call is recorded (the tests check the log) and fails.
  w(path.join(bin, 'claudius'), `#!/usr/bin/env bash\necho "claudius $*" >> ${JSON.stringify(sb.log)}\nexit 1\n`, 0o755);

  // Opening an editor or a terminal is only recorded.
  for (const name of ['code', 'terminal']) w(path.join(bin, name), `#!/usr/bin/env bash\necho "${name} $*" >> ${JSON.stringify(sb.log)}\n`, 0o755);
  // GitHub's state of a pull request or issue: #7 is merged, #8 a draft, #9 closed, any other open; the title names it.
  // One is merged once a file merged-<n> is in the sandbox's folder.
  w(path.join(bin, 'gh'), `#!/usr/bin/env bash
echo "gh $*" >> ${JSON.stringify(sb.log)}
n="\${2##*/}"
if [ -f ${JSON.stringify(root)}/merged-$n ]; then echo "{\\"state\\":\\"closed\\",\\"merged_at\\":\\"2026-01-01T00:00:00Z\\",\\"title\\":\\"Number $n\\"}"; exit; fi
case "$n" in 7) echo '{"state":"closed","merged_at":"2026-01-01T00:00:00Z","title":"Merged one"}';; 8) echo '{"state":"open","draft":true,"title":"Draft one"}';;
  9) echo '{"state":"closed","state_reason":"not_planned","title":"Closed one"}';; *) echo "{\\"state\\":\\"open\\",\\"title\\":\\"Number $n\\"}";; esac
`, 0o755);

  sb.env = { ...Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^CLAUDE|^ANTHROPIC|^WORKWOOD|^NODE_|^npm_/.test(k))),
    HOME: home, PATH: `${bin}:${process.env.PATH}`, ASDF_DATA_DIR: process.env.ASDF_DATA_DIR || path.join(REAL_HOME, '.asdf'),
    FAKE_CLAUDE_LOG: sb.log, FAKE_CLAUDE_AGENTS: sb.agents, WORKWOOD_TOKEN: 'test-token', WORKWOOD_BG_GRACE: '400', WORKWOOD_STUCK_AFTER: '1000', WORKWOOD_STT: path.join(HERE, 'fake-stt.mjs'), WORKWOOD_TTS: path.join(HERE, 'fake-tts.mjs'), WORKWOOD_GPU: 'Test GPU', WORKWOOD_TERMINAL: path.join(bin, 'terminal'),
    WORKWOOD_UPDATE_DIR: app, WORKWOOD_UPDATE_DELAY: '100', WORKWOOD_AUTO_WAIT: '2500', WORKWOOD_SERVERS_EVERY: '500', WORKWOOD_GH_FRESH: '1',
    // the agent's browser: the Chromium the window tests use, never downloaded, with every *.test name on this computer
    WORKWOOD_BROWSER: findChrome() || '/nonexistent/chrome', WORKWOOD_BROWSER_SANDBOX: '0', WORKWOOD_BROWSER_ARGS: '--host-resolver-rules=MAP *.test 127.0.0.1' };
  return sb;
}

/** A new commit on the stand-in for GitHub, made from a clone of its own; returns its hash. */
export function upstreamCommit(sb, message, file = 'README.md') {
  const work = path.join(sb.root, 'upstream-work'), env = { ...process.env, HOME: sb.home, GIT_CONFIG_NOSYSTEM: '1' };
  const g = (...args) => execFileSync('git', ['-C', work, '-c', 'user.name=Test', '-c', 'user.email=test@example.invalid', '-c', 'commit.gpgsign=false', ...args], { env, encoding: 'utf8' }).trim();
  if (!fs.existsSync(work)) execFileSync('git', ['clone', '-q', sb.origin, work], { env, stdio: 'ignore' }); else g('pull', '-q');
  fs.appendFileSync(path.join(work, file), message + '\n'); g('add', '-A'); g('commit', '-q', '-m', message); g('push', '-q');
  return g('rev-parse', 'HEAD');
}

let counter = 0;
/** Writes a small finished session into the pool, owned by one of the accounts. */
export function addSession(sb, project, owner, prompt, reply, ageSeconds = 0, ran = {}) {
  const id = `00000000-0000-4000-8000-${String(++counter).padStart(12, '0')}`;
  const cwd = sb.projects[project], dir = path.join(sb.home, '.claude', 'projects', cwd.replace(/[^A-Za-z0-9]/g, '-'));
  const ts = new Date(Date.now() - ageSeconds * 1000).toISOString();
  const base = { cwd, sessionId: id, timestamp: ts, version: '2.1.322', gitBranch: 'main', isSidechain: false, userType: 'external' };
  const lines = [
    { type: 'session-owner', accountUuid: ACCOUNTS[owner], sessionId: id },
    { ...base, type: 'user', uuid: id + '-u', parentUuid: null, message: { role: 'user', content: prompt } },
    { ...base, type: 'assistant', uuid: id + '-a', parentUuid: id + '-u', ...(ran.effort ? { effort: ran.effort } : {}), message: { role: 'assistant', model: ran.model || 'claude-test', content: [{ type: 'tool_use', id: 't1', name: 'Read', input: { file_path: path.join(cwd, 'README.md') } }, { type: 'text', text: reply }], usage: { input_tokens: 40000, output_tokens: 2000 } } },
    { ...base, type: 'system', subtype: 'turn_duration', durationMs: 192000, uuid: id + '-s' },
  ];
  // a later message Claude Code could not run, saved the way it saves one: an answer of its own that names the error
  if (ran.stop) lines.push({ ...base, type: 'user', uuid: id + '-u2', parentUuid: id + '-s', message: { role: 'user', content: 'show me the preview again' } },
    { ...base, type: 'assistant', uuid: id + '-a2', parentUuid: id + '-u2', error: ran.stop, isApiErrorMessage: true, message: { role: 'assistant', model: '<synthetic>', content: [{ type: 'text', text: 'Failed to authenticate: OAuth session expired and could not be refreshed' }] } });
  const file = path.join(dir, id + '.jsonl');
  w(file, lines.map(l => JSON.stringify(l)).join('\n') + '\n');
  const t = new Date(Date.now() - ageSeconds * 1000); fs.utimesSync(file, t, t);
  return id;
}

/**
 * A stand-in for Claude's usage endpoint, so no test talks to Anthropic. It answers from `sb.usage` by the
 * profile the token belongs to, a little slowly, and remembers each reading and how many ever overlapped.
 */
async function fakeUsage(sb) {
  let open = 0;
  const srv = http.createServer(async (req, res) => {
    // a Workwood running on this computer asks every new local server for its front page, to list it: not a reading
    if (!req.url.startsWith('/api/oauth/usage')) { res.writeHead(404); return res.end(); }
    const name = String(req.headers.authorization || '').replace(/^Bearer tok-/, '');
    sb.usageReads.push(name); sb.usageMost = Math.max(sb.usageMost, ++open);
    await new Promise(r => setTimeout(r, 120)); open--;
    const u = sb.usage[name];
    if (!u) { res.writeHead(401); return res.end('{}'); }
    const at = s => new Date(Date.now() + s * 1000).toISOString();
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ five_hour: { utilization: u[0], resets_at: at(1700) }, seven_day: { utilization: u[1], resets_at: at(400000) }, extra_usage: null }));
  });
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  return { url: `http://127.0.0.1:${srv.address().port}/api/oauth/usage`, close: () => srv.close() };
}

/**
 * A stand-in for Claude's sign-in server. A refresh token `rt-<name>…` is good once: it answers with a new access
 * token for that account and a new refresh token, and the old one stops working, as the real server does.
 */
async function fakeTokens(sb) {
  const used = new Set();
  const srv = http.createServer((req, res) => {
    if (req.method !== 'POST') { res.writeHead(404); return res.end(); }   // a Workwood running on this computer looking at a new local server, as above: not a renewal
    let body = ''; req.on('data', d => { body += d; });
    req.on('end', async () => {
      let b = {}; try { b = JSON.parse(body); } catch {}
      const rt = String(b.refresh_token || ''), name = /^rt-([a-z]+)/.exec(rt)?.[1];
      sb.renewals.push(rt);
      await new Promise(r => setTimeout(r, 150));
      if (!name || used.has(rt) || b.grant_type !== 'refresh_token') { res.writeHead(400, { 'content-type': 'application/json' }); return res.end('{"error":"invalid_grant"}'); }
      used.add(rt);
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(JSON.stringify({ access_token: 'tok-' + name, refresh_token: `${rt}+`, expires_in: 3600, scope: 'user:inference user:profile' }));
    });
  });
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  return { url: `http://127.0.0.1:${srv.address().port}/v1/oauth/token`, close: () => srv.close() };
}

/**
 * npm's dist-tags, where Workwood looks for the newest Claude Code and Agent SDK. Claude Code's newest is `sb.ccLatest`
 * (a test sets it), else the version the stand-in `claude` says it is, so nothing waits to be updated.
 */
async function fakeRegistry(sb) {
  const srv = http.createServer((req, res) => {
    const tags = req.url.includes('claude-code') ? { latest: sb.ccLatest || '2.1.322', stable: '2.1.322' }
      : req.url.includes('claude-agent-sdk') ? { latest: sb.sdkLatest || '0.0.1' } : null;
    res.writeHead(tags ? 200 : 404, { 'content-type': 'application/json' }); res.end(JSON.stringify(tags || {}));
  });
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  return { url: `http://127.0.0.1:${srv.address().port}`, close: () => srv.close() };
}

// A hundred ports for this test file alone, whatever else runs its tests on this computer: the last of them is held for as
// long as the process lives, which tells the others that the hundred is taken. Above 7000 there are none a browser
// refuses, and below 9900 Workwood gives them to servers.
const listen = port => new Promise(r => { const s = net.createServer(); s.unref(); s.once('error', () => r(null)); s.listen(port, '127.0.0.1', () => r(s)); });
let claimed = null;
export const claimPorts = () => claimed ||= (async () => {
  const first = Math.floor(Math.random() * 28);
  for (let i = 0; i < 28; i++) {
    const from = 7000 + (first + i) % 28 * 100;
    if (!await listen(from + 99)) continue;
    const got = await Promise.all(Array.from({ length: 99 }, (_, k) => listen(from + k)));
    await Promise.all(got.map(s => s && new Promise(r => s.close(r))));
    if (got.every(Boolean)) return from;
  }
  throw new Error('no hundred free ports in a row between 7000 and 9800');
})();

/** Starts the Workwood service inside the sandbox. */
export async function startService(sb, extra = {}) {
  const fake = await fakeUsage(sb), tokens = await fakeTokens(sb), npm = await fakeRegistry(sb);
  sb.ports = await claimPorts();
  const child = spawn(NODE, [path.join(HERE, '..', 'service', 'server.mjs')], { env: { ...sb.env, WORKWOOD_PORT_FROM: String(sb.ports), WORKWOOD_USAGE_URL: fake.url, WORKWOOD_TOKEN_URL: tokens.url, WORKWOOD_NPM_REGISTRY: npm.url, WORKWOOD_LOCK_WAIT: '2500', WORKWOOD_REFRESH_MS: '2000', WORKWOOD_NEXT_MS: '100', WORKWOOD_NEXT_CAP: '20', ...extra }, stdio: ['ignore', 'pipe', 'pipe'] });
  let err = ''; child.stderr.on('data', d => { err += d; });
  const address = await new Promise((resolve, reject) => {
    let out = '';
    child.stdout.on('data', d => { out += d; const m = out.match(/Open: (\S+)/); if (m) resolve(m[1]); });
    child.on('exit', c => reject(new Error(`service exited (${c}): ${err}`)));
    setTimeout(() => reject(new Error('service did not start: ' + err)), 30000).unref();
  }).catch(e => { child.kill(); fake.close(); tokens.close(); npm.close(); throw e; });   // left open, they would keep the test file from ever ending
  const call = async (p, body) => {
    const r = await fetch(new URL('/api/' + p, address), { method: body ? 'POST' : 'GET', headers: { 'x-workwood-token': 'test-token', 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
    return { status: r.status, body: await r.json().catch(() => ({})) };
  };
  return { address, call, tokenUrl: tokens.url, stop: () => { child.kill(); fake.close(); tokens.close(); npm.close(); }, stderr: () => err };
}

export const readLog = sb => fs.readFileSync(sb.log, 'utf8').split('\n').filter(Boolean);
export const setLive = (sb, list) => fs.writeFileSync(sb.agents, JSON.stringify(list));

/** No symlink in the sandbox may lead back into the real home, and no test profile may exist there. */
export function assertContained(sb) {
  const bad = [];
  (function walk(dir) {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, e.name);
      if (e.isSymbolicLink()) { let t = ''; try { t = fs.realpathSync(p); } catch {} if (t.startsWith(REAL_HOME + path.sep) && !t.startsWith(sb.root)) bad.push(`${p} -> ${t}`); }
      else if (e.isDirectory()) walk(p);
    }
  })(sb.home);
  for (const name of ['other', 'full', 'live']) if (fs.existsSync(path.join(REAL_HOME, '.claude-profiles', name, '.claude.json'))) {
    const j = JSON.parse(fs.readFileSync(path.join(REAL_HOME, '.claude-profiles', name, '.claude.json'), 'utf8'));
    if (Object.values(ACCOUNTS).includes(j.oauthAccount?.accountUuid)) bad.push(`test profile ${name} leaked into the real home`);
  }
  return bad;
}

/** Runs one of Claudius's own functions inside the sandbox, as its tests do: sourced under the sandbox HOME. */
export const removeSandbox = sb => fs.rmSync(sb.root, { recursive: true, force: true });
