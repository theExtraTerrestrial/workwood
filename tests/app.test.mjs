// End-to-end tests. Everything runs in a throwaway HOME (see sandbox.mjs): the real
// Workwood service, with a scripted stand-in for `claude`.
// No real account is used and nothing is sent to Anthropic.
import { test as nodeTest, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import http from 'node:http';
import { prsIn } from '../service/transcript.mjs';
import { makeSandbox, startService, readLog, setLive, assertContained, removeSandbox, addSession, upstreamCommit } from './sandbox.mjs';

let sb, svc, browser, page;
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function until(fn, what, ms = 8000) {
  const end = Date.now() + ms; let last;
  while (Date.now() < end) { try { last = await fn(); if (last) return last; } catch (e) { last = e; } await sleep(60); }
  throw new Error('timed out waiting for ' + what + (last instanceof Error ? ': ' + last.message : ''));
}
const state = async () => new Promise((resolve, reject) => {
  fetch(new URL('/api/events?token=test-token', svc.address)).then(async r => {
    const reader = r.body.getReader(); let buf = '';
    for (;;) { const { value } = await reader.read(); buf += new TextDecoder().decode(value); const m = buf.match(/event: state\ndata: (.*)\n\n/); if (m) { reader.cancel(); return resolve(JSON.parse(m[1])); } }
  }, reject);
});
const session = id => svc.call('sessions/' + id).then(r => r.body);
const idle = id => until(async () => { const s = await session(id); return s.run && (s.run.status === 'idle' || s.run.status === 'stopped') && s; }, 'the turn to end');
const pending = id => until(async () => (await session(id)).run?.pending, 'a card');
const lastText = s => s.items.filter(i => i.kind === 'assistant').pop()?.text;
async function newSession(text, profile = 'live', extra = {}) {
  const r = await svc.call('sessions', { cwd: sb.projects.alpha, profile, text, ...extra });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  return r.body.sessionId;
}

before(async () => {
  sb = makeSandbox();
  svc = await startService(sb);
  await until(async () => (await state()).fresh, 'the first full load');
});
after(async () => { await browser?.close(); svc?.stop(); if (sb && !process.env.KEEP_SANDBOX) removeSandbox(sb); });

/* ---------- the service ---------- */

test('the interface keeps to its text sizes', () => {
  const css = fs.readFileSync(new URL('../ui/app.css', import.meta.url), 'utf8'), odd = [];
  for (const [, sel, body] of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    if (/\.wlclk|\.skc|\.ch-|\.wlgame \.pts|\.tile|\.mgl|\.pav|\.th\.txt/.test(sel)) continue;            // drawings and what is lettered on them, the Wall's clock and score, and letters in a mark
    for (const [, px] of body.matchAll(/font(?:-size)?:[^;]*?([\d.]+)px/g)) if (![11, 12, 13, 14, 15, 16, 18, 20, 24, 26].includes(+px)) odd.push(`${sel.trim()} ${px}px`);
  }
  assert.deepEqual(odd, []);
});

test('rejects requests without the token', async () => {
  const r = await fetch(new URL('/api/sessions/' + sb.sessions.alphaLive, svc.address));
  assert.equal(r.status, 403);
  assert.equal((await fetch(new URL('/', svc.address))).status, 403);
});

test('lists profiles with the global one first, usage, and the "use next" pick', async () => {
  const s = await until(async () => { const x = await state(); return x.next && x; }, 'the "use next" pick').catch(e => { throw new Error(e.message + '\nservice said: ' + svc.stderr()); });
  assert.deepEqual(s.profiles.map(p => p.name), ['live', 'full', 'other']);
  assert.equal(s.profiles[0].global, true);
  assert.deepEqual(s.profiles.map(p => p.h5), [34, 100, 12]);
  assert.equal(s.next, 'other');
});

test('reads limits itself, one profile at a time, without renewing a sign-in, and keeps Claudius\'s cache in step', async () => {
  const credsFile = path.join(sb.home, '.claude-profiles', 'other', '.credentials.json'), creds = fs.readFileSync(credsFile, 'utf8');
  await until(async () => (await state()).profiles.every(p => !p.reading), 'the readings at start-up');
  sb.usage.other = [55, 61]; const from = sb.usageReads.length;
  try {
    assert.equal((await svc.call('limits/refresh', {})).status, 200);
    const s = await until(async () => { const x = await state(); return x.profiles.every(p => !p.reading) && x.profiles.find(p => p.name === 'other').h5 === 55 && x; }, 'the new reading');
    const o = s.profiles.find(p => p.name === 'other');
    assert.equal(o.d7, 61); assert.ok(o.r5 > Date.now() / 1000); assert.equal(o.failed, null);
    assert.deepEqual([...sb.usageReads.slice(from)].sort(), ['full', 'live', 'other']);
    assert.equal(sb.usageMost, 1, 'two readings overlapped');
    assert.match(fs.readFileSync(path.join(sb.home, '.claude-profiles', 'other', '.usage'), 'utf8'), /^55 61 \d+ \d+ \d+\n$/);
    assert.equal(fs.readFileSync(credsFile, 'utf8'), creds);
    assert.equal((await svc.call('limits/refresh', { profile: 'nobody' })).status, 404);
  } finally {
    sb.usage.other = [12, 20]; await svc.call('limits/refresh', { profile: 'other' });
    await until(async () => (await state()).profiles.find(p => p.name === 'other').h5 === 12, 'the old reading back');
  }
});

test('a lapsed sign-in is renewed once, under the lock Claude Code and Claudius take, and then read', async () => {
  const P = path.join(sb.home, '.claude-profiles', 'full'), f = path.join(P, '.credentials.json'), was = fs.readFileSync(f, 'utf8');
  const lapse = () => { const c = JSON.parse(fs.readFileSync(f, 'utf8')); c.claudeAiOauth.expiresAt = Date.now() - 1000; fs.writeFileSync(f, JSON.stringify(c)); return c.claudeAiOauth.refreshToken; };
  try {
    const rt = lapse(), from = sb.renewals.length;
    await svc.call('limits/refresh', { profile: 'full' }); await svc.call('limits/refresh', { profile: 'full' });
    await until(async () => { const x = (await state()).profiles.find(q => q.name === 'full'); return !x.reading && !x.failed && sb.usageReads.includes('full') && x; }, 'the renewed reading');
    assert.deepEqual(sb.renewals.slice(from), [rt]);                          // once, though asked twice
    const o = JSON.parse(fs.readFileSync(f, 'utf8')).claudeAiOauth;
    assert.equal(o.refreshToken, rt + '+'); assert.ok(o.expiresAt > Date.now() + 3000e3); assert.equal(o.subscriptionType, 'pro');   // the rest is kept
    assert.ok(!fs.existsSync(path.join(P, '.oauth_refresh.lock')) && !fs.existsSync(P + '.lock'));   // both locks let go

    // While another program holds the lock (as a renewing Claude Code would), nothing is sent and the reading waits.
    lapse(); fs.mkdirSync(path.join(P, '.oauth_refresh.lock')); const from2 = sb.renewals.length;
    await svc.call('limits/refresh', { profile: 'full' });
    const p = await until(async () => { const x = (await state()).profiles.find(q => q.name === 'full'); return x.failed === 'busy' && !x.reading && x; }, 'the busy reading', 12000);
    assert.equal(p.h5, 100); assert.equal(sb.renewals.length, from2);
    // A lock nobody has touched for a minute was left behind by a program that died: it is taken over.
    const old = new Date(Date.now() - 120e3); fs.utimesSync(path.join(P, '.oauth_refresh.lock'), old, old);
    await svc.call('limits/refresh', { profile: 'full' });
    await until(async () => { const x = (await state()).profiles.find(q => q.name === 'full'); return !x.failed && !x.reading && sb.renewals.length === from2 + 1 && x; }, 'the stale lock taken over');
    // Even when a file was left inside it: the old `<profile>.lock` with a `.claude.json` in it once stopped every reading.
    lapse(); fs.mkdirSync(P + '.lock'); fs.writeFileSync(path.join(P + '.lock', '.claude.json'), '{}'); fs.utimesSync(P + '.lock', old, old);
    await svc.call('limits/refresh', { profile: 'full' });
    await until(async () => { const x = (await state()).profiles.find(q => q.name === 'full'); return !x.failed && !x.reading && sb.renewals.length === from2 + 2 && x; }, 'the stale lock with a file in it taken over');
    assert.ok(!fs.existsSync(P + '.lock'));
  } finally { for (const l of [path.join(P, '.oauth_refresh.lock'), P + '.lock']) fs.rmSync(l, { recursive: true, force: true }); fs.writeFileSync(f, was); }
});

test('the session list names a session as Claude Code titled it, and resumes it in the folder it is filed under', async () => {
  const main = sb.projects.beta, wt = path.join(main, '.claude', 'worktrees', 'fix_it-1');
  fs.mkdirSync(wt, { recursive: true });
  const id = '0aef439b-9da4-4f4e-b3fe-c75badd1bf34', dir = path.join(sb.home, '.claude', 'projects', wt.replace(/[^A-Za-z0-9]/g, '-'));
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, id + '.jsonl'), [
    { type: 'session-owner', accountUuid: '22222222-2222-4222-8222-222222222222', sessionId: id },
    { type: 'user', cwd: main, sessionId: id, message: { role: 'user', content: 'start in the checkout' } },
    { type: 'assistant', cwd: wt, sessionId: id, gitBranch: 'fix', message: { role: 'assistant', content: [{ type: 'text', text: 'moved' }] } },
    { type: 'ai-title', aiTitle: 'Fix the worktree resume', sessionId: id },
  ].map(l => JSON.stringify(l)).join('\n') + '\n');
  try {
    const s = await until(async () => (await state()).sessions.find(x => x.id === id), 'the new session', 40000);
    assert.equal(s.cwd, wt); assert.equal(s.title, 'Fix the worktree resume'); assert.equal(s.profile, 'other');
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('a session whose worktree was removed stays listed, in the checkout the worktree was made from', async () => {
  const main = sb.projects.beta, wt = path.join(main, '.claude', 'worktrees', 'merged-away');
  const id = '5b1c2d3e-4f50-4a61-8b72-c83d94e0f1a2', dir = path.join(sb.home, '.claude', 'projects', wt.replace(/[^A-Za-z0-9]/g, '-'));
  fs.mkdirSync(dir, { recursive: true });   // the worktree's folder itself is not there
  fs.writeFileSync(path.join(dir, id + '.jsonl'), [
    { type: 'user', cwd: wt, sessionId: id, message: { role: 'user', content: 'work in the worktree' } },
    { type: 'ai-title', aiTitle: 'Merged and cleaned up', sessionId: id },
  ].map(l => JSON.stringify(l)).join('\n') + '\n');
  try {
    const s = await until(async () => (await state()).sessions.find(x => x.id === id), 'the session of the removed worktree', 40000);
    assert.equal(s.cwd, main); assert.equal(s.project, path.basename(main));
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('linking a profile shares everything but what makes it its own account, and keeps what was in the way', async () => {
  const P = path.join(sb.home, '.claude-profiles', 'full'), H = path.join(sb.home, '.claude');
  fs.mkdirSync(path.join(P, 'plans'), { recursive: true }); fs.writeFileSync(path.join(P, 'plans', 'own-plan.md'), 'mine');   // real data where a link goes
  fs.writeFileSync(path.join(H, '.oauth_refresh.lock.owner'), '{}');                                                          // Claude Code's lock record
  fs.symlinkSync(path.join(H, 'policy-limits.json'), path.join(P, 'policy-limits.json'));                                    // a link an older tool made
  try {
    const id = await newSession('hello from full', 'full'); await idle(id);
    assert.equal(fs.readlinkSync(path.join(P, 'plans')), path.join(H, 'plans'));
    assert.equal(fs.readFileSync(path.join(H, 'plans', 'own-plan.md'), 'utf8'), 'mine');                // merged into the pool
    assert.ok(fs.existsSync(path.join(P, 'plans.pre-share.bak', 'own-plan.md')));                       // and set aside, not deleted
    assert.ok(!fs.existsSync(path.join(P, '.oauth_refresh.lock.owner')));
    assert.ok(!fs.existsSync(path.join(P, 'policy-limits.json')));
    for (const own of ['.credentials.json', '.claude.json', 'settings.json']) assert.ok(!fs.lstatSync(path.join(P, own)).isSymbolicLink(), own);
  } finally { fs.rmSync(path.join(H, '.oauth_refresh.lock.owner'), { force: true }); }
});

test('groups sessions by the account that last ran them', async () => {
  const s = await state(), by = id => s.sessions.find(x => x.id === id);
  assert.equal(by(sb.sessions.alphaLive).profile, 'live');
  assert.equal(by(sb.sessions.betaOther).profile, 'other');
  assert.equal(by(sb.sessions.betaOther).project, 'beta');
  assert.equal(by(sb.sessions.alphaLive).title, 'Tidy the alpha readme');
});

test('marks a session that is busy in a terminal, and refuses to write to it', async () => {
  const s = await until(async () => { const st = await state(); return st.sessions.find(x => x.id === sb.sessions.alphaOutside && x.outside) && st; }, 'live status');
  const o = s.sessions.find(x => x.id === sb.sessions.alphaOutside);
  assert.equal(o.locked, true); assert.equal(o.status, 'work'); assert.match(o.line, /In a terminal · working/);
  const r = await svc.call(`sessions/${o.id}/send`, { text: 'hello' });
  assert.equal(r.status, 409);
});

test('reads a conversation from the shared history', async () => {
  const s = await session(sb.sessions.alphaLive);
  assert.deepEqual(s.items.map(i => i.kind), ['user', 'tools', 'assistant', 'done']);
  assert.equal(s.items[0].text, 'Tidy the alpha readme');
  assert.equal(s.items[3].ms, 192000);
  assert.equal(s.context.used, 42000);
});

test('links: pull requests and issues say what they are now, asked of gh once in a while; ports say whether they answer; a session lists the pull requests its answers linked', async () => {
  const from = readLog(sb).length, pr = n => `https://github.com/acme/shop/pull/${n}`, issue = 'https://github.com/acme/shop/issues/9';
  const q = (...u) => 'gh?' + u.map(x => 'u=' + encodeURIComponent(x)).join('&');
  assert.deepEqual((await svc.call(q(pr(214), pr(7), pr(8), issue, 'https://example.com/pull/1'))).body, {
    [pr(214)]: { kind: 'pr', state: 'open', title: 'Number 214' }, [pr(7)]: { kind: 'pr', state: 'merged', title: 'Merged one' },
    [pr(8)]: { kind: 'pr', state: 'draft', title: 'Draft one' }, [issue]: { kind: 'issue', state: 'closed', title: 'Closed one', reason: 'not planned' } });
  await svc.call(q(pr(214)));   // from the cache
  const asked = () => readLog(sb).slice(from).filter(l => l.startsWith('gh '));
  assert.deepEqual(asked().sort(), ['gh api repos/acme/shop/issues/9', 'gh api repos/acme/shop/pulls/214', 'gh api repos/acme/shop/pulls/7', 'gh api repos/acme/shop/pulls/8']);
  const srv = http.createServer().listen(0, '127.0.0.1'); await new Promise(r => srv.once('listening', r));
  const free = http.createServer().listen(0, '127.0.0.1'); await new Promise(r => free.once('listening', r)); const gone = free.address().port; free.close();
  try { assert.deepEqual((await svc.call(`ports?p=${srv.address().port},${gone}`)).body, { [srv.address().port]: true, [gone]: false }); } finally { srv.close(); }
  const id = await newSession(`Opened ${pr(5)}, then ${pr(6)}; ${pr(5)} again is the newest.`);
  const s = await idle(id);
  assert.deepEqual(s.prs, [pr(6), pr(5)]);
});

test('a session lists the pull requests the agent worked on with gh, a bare number in the folder\'s own repository', () => {
  const run = (...cmds) => ({ kind: 'tools', tools: cmds.map(cmd => ({ cmd })) }), pr = (r, n) => `https://github.com/${r}/pull/${n}`;
  assert.deepEqual(prsIn([
    { kind: 'assistant', text: `Opened ${pr('acme/shop', 1)}.` },
    run("gh api repos/acme/shop/pulls/2/reviews --jq '.[].body'; gh pr view 3 --json headRefOid,mergeStateStatus"),
    run('gh pr merge 4 -R other/lib --squash', 'gh pr view --json title 5', 'gh pr list', 'gh pr checks', `gh pr view ${pr('x/y', 6)}`, 'gh pr comment 7 --body "see 99"'),
    { kind: 'assistant', text: `Still on ${pr('acme/shop', 1)}.` },
  ], 'acme/shop'), [pr('acme/shop', 2), pr('acme/shop', 3), pr('other/lib', 4), pr('acme/shop', 5), pr('x/y', 6), pr('acme/shop', 7), pr('acme/shop', 1)]);
  assert.deepEqual(prsIn([run('gh pr view 3')]), []);   // no repository to put a bare number in
});

test('a Team seat and a personal plan on one email are two accounts: neither borrows the other\'s sign-in', () => {
  // One person, one accountUuid and email, in two organisations. ~/.claude is signed in to the Team one with a newer
  // sign-in; the personal profile must keep its own, be renewed in its own folder, and not count ~/.claude's.
  const home = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'workwood-orgs.')));
  try {
    const person = { emailAddress: 'me@example.com', accountUuid: '66666666-6666-4666-8666-666666666666' };
    const id = org => JSON.stringify({ oauthAccount: { ...person, organizationUuid: org, organizationName: org } });
    const creds = (tok, at) => JSON.stringify({ claudeAiOauth: { accessToken: tok, refreshToken: 'rt-' + tok, expiresAt: at, subscriptionType: tok } });
    const put = (f, t) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, t, { mode: 0o600 }); };
    const R = path.join(home, '.claude-profiles'), soon = Date.now() + 600e3, later = Date.now() + 7200e3;
    put(path.join(home, '.claude.json'), id('team-org')); put(path.join(home, '.claude', '.credentials.json'), creds('team', later));
    put(path.join(R, 'work', '.claude.json'), id('team-org')); put(path.join(R, 'work', '.credentials.json'), creds('team', soon));
    put(path.join(R, 'mine', '.claude.json'), id('pro-org')); put(path.join(R, 'mine', '.credentials.json'), creds('pro', soon));
    put(path.join(R, '.active_profile'), 'work\n');
    const url = new URL('../service/profiles.mjs', import.meta.url).href;
    const out = execFileSync(process.execPath, ['--input-type=module', '-e', `
      const p = await import(${JSON.stringify(url)});
      const list = await p.list(), by = n => list.find(x => x.name === n);
      const homes = {}; for (const x of list) homes[x.name] = await p.homeOf(x);
      const adopted = { mine: await p.adoptLive(by('mine')), work: await p.adoptLive(by('work')) };
      console.log(JSON.stringify({ subs: Object.fromEntries(list.map(x => [x.name, x.sub])), homes, adopted }));`], { env: { ...process.env, HOME: home }, encoding: 'utf8' });
    const r = JSON.parse(out.trim().split('\n').pop());
    assert.deepEqual(r.subs, { mine: 'pro', work: 'team' });
    assert.deepEqual(r.homes, { mine: path.join(R, 'mine'), work: path.join(home, '.claude') });
    assert.deepEqual(r.adopted, { mine: false, work: true });
    assert.equal(JSON.parse(fs.readFileSync(path.join(R, 'mine', '.credentials.json'), 'utf8')).claudeAiOauth.accessToken, 'pro');
    assert.equal(JSON.parse(fs.readFileSync(path.join(R, 'work', '.credentials.json'), 'utf8')).claudeAiOauth.accessToken, 'team');
  } finally { fs.rmSync(home, { recursive: true, force: true }); }
});

test('starts a session on the global profile without touching Claudius', async () => {
  const before = readLog(sb).length;
  const id = await newSession('plain hello');
  const s = await idle(id);
  assert.equal(lastText(s), 'Echo: plain hello');
  const log = readLog(sb).slice(before);
  assert.ok(log.some(l => /account=live@example.com config=global resume=no/.test(l)), log.join('|'));
  assert.ok(!log.some(l => l.startsWith('claudius refresh')));
  // Claude Code's own instructions, with Workwood's note on how to ask about files after them
  assert.ok(log.some(l => l.startsWith('appended This session runs in Workwood') && l.includes('`preview`')), log.join('|'));
  // when the turn ends, the context is Claude Code's own count, not the last reply's size (which /compact leaves behind)
  assert.deepEqual({ used: s.context.used, window: s.context.window }, { used: 51000, window: 200000 });
});

test('starts a session on another profile without Claudius: wired to the shared history, and listed under that profile', async () => {
  const before = readLog(sb).length;
  const id = await newSession('hello from other', 'other');
  await idle(id);
  const log = readLog(sb).slice(before), P = path.join(sb.home, '.claude-profiles', 'other');
  assert.ok(!log.some(l => l.startsWith('claudius')), log.join('|'));
  assert.ok(log.some(l => /account=other@example.com config=other/.test(l)), log.join('|'));
  assert.equal(fs.readlinkSync(path.join(P, 'projects')), path.join(sb.home, '.claude', 'projects'));
  assert.equal(JSON.parse(fs.readFileSync(path.join(P, '.claude.json'), 'utf8')).hasCompletedOnboarding, true);
  assert.equal(JSON.parse(fs.readFileSync(path.join(P, 'settings.json'), 'utf8')).model, 'sonnet');   // filled in from the global settings
  const s = await state();
  assert.equal(s.sessions.find(x => x.id === id).profile, 'other');
  // Claudius wired the shared history into the profile
  assert.ok(fs.lstatSync(path.join(sb.home, '.claude-profiles', 'other', 'projects')).isSymbolicLink());
});

test('a follow-up message resumes the same session with the chosen model and effort', async () => {
  const id = await newSession('first');
  await idle(id);
  const before = readLog(sb).length;
  assert.equal((await svc.call(`sessions/${id}/send`, { text: 'second', model: 'claude-haiku-5-5', effort: 'low' })).status, 200);
  const s = await until(async () => { const x = await session(id); return lastText(x) === 'Echo: second' && x; }, 'the second reply');
  assert.ok(s.items.some(i => i.kind === 'user' && i.text === 'first'));
  assert.ok(readLog(sb).slice(before).some(l => l.includes(`resume=${id} model=claude-haiku-5-5 effort=low`)), readLog(sb).slice(before).join('|'));
});

test('question card: answers reach the agent', async () => {
  const id = await newSession('please ASK me');
  const p = await pending(id);
  assert.equal(p.kind, 'question'); assert.equal(p.input.questions.length, 2);
  assert.equal((await state()).sessions.find(x => x.id === id).line, '2 questions for you');
  await svc.call(`sessions/${id}/answer`, { requestId: p.id, action: 'answer', answers: { 'Which direction should I take?': 'Dark', 'What else should it include?': 'Tests, Docs' } });
  const s = await idle(id);
  assert.equal(lastText(s), 'ANSWERS {"Which direction should I take?":"Dark","What else should it include?":"Tests, Docs"}');
  // and the thread keeps what you answered, live and read back from the history
  // each says which options it picked: one, or several where the question let you pick several
  const want = [['Direction', 'Dark', ['Dark'], false], ['Scope', 'Tests, Docs', ['Tests', 'Docs'], true]], of = items => items.filter(x => x.kind === 'answers').map(x => x.answers.map(a => [a.head, a.a, a.picks, !!a.multi]));
  assert.deepEqual(of(s.items), [want]);
  const { readTranscript } = await import('../service/transcript.mjs');
  assert.deepEqual(of((await readTranscript(fileOf(id))).items), [want]);
});

test('question card: words written instead of answering stay in the thread; declining with none leaves nothing', async () => {
  let id = await newSession('ASK but I say');
  let p = await pending(id);
  await svc.call(`sessions/${id}/answer`, { requestId: p.id, action: 'deny', text: 'neither, make it grey' });
  let s = await idle(id);
  assert.deepEqual(s.items.filter(x => x.kind === 'answers').map(x => x.said), ['neither, make it grey']);
  // and the questions they stood in for stay with them
  assert.deepEqual(s.items.find(x => x.kind === 'answers').asked.map(a => a.head), ['Direction', 'Scope']);
  id = await newSession('ASK and I decline'); p = await pending(id);
  await svc.call(`sessions/${id}/answer`, { requestId: p.id, action: 'deny' });
  s = await idle(id);
  assert.equal(s.items.filter(x => x.kind === 'answers').length, 0);
});

test('permission card: allow once, allow for the session, always in the project, deny with a note', async () => {
  let id = await newSession('need PERMISSION'), p = await pending(id);
  assert.equal(p.kind, 'permission'); assert.equal(p.input.command, 'touch probe.txt');
  assert.deepEqual(p.choices.map(c => c.id), ['session:0', 'project:0']);
  await svc.call(`sessions/${id}/answer`, { requestId: p.id, action: 'allow' });
  assert.equal(lastText(await idle(id)), 'RAN null');

  id = await newSession('need PERMISSION'); p = await pending(id);
  await svc.call(`sessions/${id}/answer`, { requestId: p.id, action: 'allow', choice: 'session:0' });
  assert.match(lastText(await idle(id)), /"destination":"session"/);

  id = await newSession('need PERMISSION'); p = await pending(id);
  await svc.call(`sessions/${id}/answer`, { requestId: p.id, action: 'allow', choice: 'project:0' });
  assert.match(lastText(await idle(id)), /"destination":"localSettings"/);

  id = await newSession('need PERMISSION'); p = await pending(id);
  await svc.call(`sessions/${id}/answer`, { requestId: p.id, action: 'deny', text: 'use mkdir' });
  assert.match(lastText(await idle(id)), /^DENIED .*use mkdir/);
});

test('an old card cannot be answered twice', async () => {
  const id = await newSession('need PERMISSION'), p = await pending(id);
  await svc.call(`sessions/${id}/answer`, { requestId: p.id, action: 'allow' });
  await idle(id);
  assert.equal((await svc.call(`sessions/${id}/answer`, { requestId: p.id, action: 'allow' })).status, 500);
});

test('plan card: approve', async () => {
  const id = await newSession('make a PLAN'), p = await pending(id);
  assert.equal(p.kind, 'plan'); assert.match(p.input.plan, /Split it in two/);
  await svc.call(`sessions/${id}/answer`, { requestId: p.id, action: 'allow' });
  assert.equal(lastText(await idle(id)), 'PLAN APPROVED');
});

test('a limit stops the turn, and it continues on another profile under the same session', async () => {
  const id = await newSession('hit the LIMIT');
  const s = await idle(id);
  assert.equal(s.run.status, 'stopped'); assert.equal(s.run.stopped.reason, 'limit');
  assert.equal((await state()).sessions.find(x => x.id === id).line, 'Stopped · limit reached');
  const before = readLog(sb).length;
  await svc.call(`sessions/${id}/send`, { text: 'Continue where you left off.', profile: 'other' });
  const t = await until(async () => { const x = await session(id); return x.run.status === 'idle' && x; }, 'the continued turn');
  assert.equal(lastText(t), 'Echo: Continue where you left off.');
  assert.ok(readLog(sb).slice(before).some(l => l.includes(`config=other resume=${id}`)));
  await until(async () => (await state()).sessions.find(x => x.id === id)?.profile === 'other', 'the session to move to the other profile');
});

test('a /compact stopped by a limit holds the session like any limit, and continuing on another profile compacts again', async () => {
  const id = await newSession('set up a COMPACT_FAILS');
  await idle(id);
  assert.equal((await svc.call(`sessions/${id}/send`, { text: '/compact' })).status, 200);
  const s = await until(async () => { const x = await session(id); return x.run?.status === 'stopped' && x; }, 'the compact to stop');
  assert.equal(s.run.stopped.reason, 'limit'); assert.equal(s.run.stopped.redo, '/compact');
  assert.match(s.run.stopped.text, /Error during compaction: You've hit your 5-hour limit/);
  const last = s.items.at(-1); assert.deepEqual([last.kind, last.stop, last.redo], ['note', 'limit', '/compact']);
  // read back from the history, it is the same stop, with the command to run again
  const { readTranscript } = await import('../service/transcript.mjs');
  const back = await readTranscript(fileOf(id));
  assert.deepEqual(back.items.filter(x => x.kind === 'note').map(x => [x.stop, x.redo]), [['limit', '/compact']]);
  // continuing by itself runs the compact again on the other profile, not "continue"
  assert.equal((await svc.call('settings', { autoContinue: true })).body.autoContinue, true);
  try {
    const id2 = await newSession('another COMPACT_FAILS');
    await idle(id2);
    const before = readLog(sb).length;
    await svc.call(`sessions/${id2}/send`, { text: '/compact' });
    await until(async () => (await state()).sessions.find(x => x.id === id2 && x.auto), 'the planned continue');
    const t = await until(async () => { const x = await session(id2); return x.run?.status === 'idle' && readLog(sb).slice(before).some(l => l.includes(`config=other resume=${id2}`)) && x; }, 'the compact again on other', 8000);
    assert.equal(t.items.filter(x => x.kind === 'user' && /Continue where you left off/.test(x.text || '')).length, 0);
  } finally { await svc.call('settings', { autoContinue: false }); }
});

test('handoff: a separate model writes it from the history, a new session goes on from it with recall, and the old one leaves the inbox', async () => {
  const ho = await import('../service/handoff.mjs');
  const id = await newSession('first we split the parser');
  await idle(id);
  await svc.call(`sessions/${id}/send`, { text: 'no, keep the old API' }); await idle(id);
  const dir = path.dirname(fileOf(id)), files = () => fs.readdirSync(dir).filter(f => f.endsWith('.jsonl')).length, had = files();
  let before = readLog(sb).length;
  // with nothing said, the recap waits for your next message: no session is started, and no turn spent on retelling it
  const ready = async () => { const x = await until(async () => { const d = await session(id); return d.thread?.waiting && !d.handing && d; }, 'the recap to wait'); return x.thread; };
  assert.equal((await svc.call(`sessions/${id}/handoff`, { model: 'haiku', effort: 'low' })).status, 200);
  let T = await ready();
  assert.deepEqual(T.handoff.recap, { title: 'The parser in two', points: ['The parser is two parts now.'], question: 'Shall I write the tests next?', goal: 'A parser that is easy to change.', holds: 'The old API stays.' });
  assert.deepEqual([T.n, T.sessions.map(x => [x.id, x.name, x.turns])], [2, [[id, 'The parser in two', 2]]]);
  assert.ok(!T.handoff.sections.includes('Recap')); assert.equal(files(), had); assert.ok(!(await state()).sessions.some(s => s.thread === 2));
  // staying in this session throws it away
  assert.equal((await svc.call(`sessions/${id}/handoff`, { drop: true })).status, 200);
  assert.equal((await session(id)).thread, null);
  before = readLog(sb).length;
  assert.equal((await svc.call(`sessions/${id}/handoff`, { model: 'haiku', effort: 'low' })).status, 200); await ready();
  // the next message begins the new session; two at once begin one
  const sent = await Promise.all([svc.call(`sessions/${id}/send`, { text: 'yes, write the tests' }), svc.call(`sessions/${id}/send`, { text: 'yes, write the tests' })]);
  assert.deepEqual(sent.map(x => x.status).sort(), [200, 409]);
  const st = await until(async () => { const x = await state(); return x.sessions.find(s => s.thread === 2) && x; }, 'the new session of the thread');
  const next = st.sessions.find(s => s.thread === 2).id;
  assert.equal(sent.find(x => x.status === 200).body.sessionId, next); assert.equal(st.sessions.filter(s => s.thread === 2).length, 1);
  assert.notEqual(next, id);
  assert.equal(st.sessions.find(s => s.id === id).done, true);               // the thread goes on in the new one
  // Claude Code adds bookkeeping to a session's file whenever it is only opened and closed (its context counted, its
  // process ending after the handoff): that is no new work, and the old session stays out of the inbox
  fs.appendFileSync(fileOf(id), [{ type: 'cost-state', sessionId: id, totalCostUSD: 1 }, { type: 'tools-used', tools: ['Bash'], sessionId: id }].map(x => JSON.stringify(x) + '\n').join(''));
  const later = new Date(Date.now() + 10000); fs.utimesSync(fileOf(id), later, later);
  await sleep(4500);   // two rescans
  assert.equal((await listed(id)).done, true);
  const log = readLog(sb).slice(before);
  assert.ok(log.some(l => /model=haiku effort=low .*persist=no/.test(l)), log.join('|'));   // the writer: the model picked, saved nowhere
  assert.ok(log.includes('writer saw ["first we split the parser","no, keep the old API"]'), log.join('|'));
  assert.ok(log.includes('mcp workwood allowed=mcp__workwood__show,mcp__workwood__recall'), log.join('|'));    // the new session has the recall tool, allowed without asking
  const all = log.join('\n'), note = all.slice(all.indexOf('<handoff>'), all.indexOf('</handoff>'));
  assert.match(note, /## Decided\n- Keep the old API\./); assert.match(note, /## Your messages, word for word\n.*first we split the parser\n.*no, keep the old API/);
  assert.match(all, /This session continues an earlier session of the same work[^\n]*mcp__workwood__recall/);
  const s2 = await idle(next);
  assert.deepEqual(s2.thread.sessions.map(x => [x.id, x.n, x.turns]), [[id, 1, 2]]);
  assert.equal(s2.thread.n, 2); assert.equal(s2.thread.handoff.model, 'haiku'); assert.equal(s2.thread.handoff.first, null); assert.ok(!s2.thread.waiting);
  assert.ok(s2.items.some(i => i.kind === 'user' && i.text === 'yes, write the tests'));
  assert.equal(files(), had + 1);                                              // only the new session was saved, not the writer's run
  await until(async () => (await state()).sessions.find(s => s.id === next)?.title === 'first we split the parser', 'the thread\'s name on the new session');
  // every later turn of the new session starts with the handoff and the tool too
  before = readLog(sb).length;
  await svc.call(`sessions/${next}/send`, { text: 'and now? https://github.com/acme/shop/pull/31' }); await idle(next);
  assert.ok(readLog(sb).slice(before).some(l => l.includes(`resume=${next}`)) && readLog(sb).slice(before).includes('mcp workwood allowed=mcp__workwood__show,mcp__workwood__recall'), readLog(sb).slice(before).join('|'));
  assert.ok(readLog(sb).slice(before).includes('<handoff>'));
  // handed off again: the writer reads the handoff the session began from; the thread holds three
  before = readLog(sb).length;
  assert.equal((await svc.call(`sessions/${next}/handoff`, { model: 'sonnet', effort: 'medium', text: 'carry on with the tests' })).status, 200);
  const third = await until(async () => (await state()).sessions.find(s => s.thread === 3)?.id, 'the third session');
  assert.ok(readLog(sb).slice(before).some(l => l.startsWith('writer with previous')));
  const s3 = await idle(third);
  assert.deepEqual(s3.thread.sessions.map(x => [x.id, x.topic, x.turns]), [[id, 'The parser is split in two.', 2], [next, 'The parser is split in two.', 2]]);   // each said by the handoff written from it   // each said by the handoff written from it
  assert.equal(s3.thread.handoff.first, null);                                 // what you wrote yourself stays your message
  assert.ok(s3.items.some(i => i.kind === 'user' && i.text === 'carry on with the tests'));
  assert.deepEqual(s3.prs, ['https://github.com/acme/shop/pull/31']);   // the pull requests an earlier session of the thread named stay in its header
});

test('colours: a session has its project\'s until you give it one, you may take that away again, and a thread keeps its own', async () => {
  const ids = [], col = async id => (await listed(id)).color;
  try {
    for (const t of ['one', 'two']) { const id = await newSession('colour ' + t); await idle(id); ids.push(id); assert.equal(await col(id), ''); }
    assert.equal((await svc.call(`sessions/${ids[0]}/color`, { color: 'red' })).status, 400);
    assert.equal((await svc.call(`sessions/${ids[0]}/color`, { color: 'olive' })).status, 200); assert.equal(await col(ids[0]), 'olive');
    await svc.call(`sessions/${ids[1]}/color`, { color: 'rose' }); assert.equal((await svc.call(`sessions/${ids[1]}/color`, { color: '' })).status, 200); assert.equal(await col(ids[1]), '');
    for (const [id, c] of [[ids[0], 'olive'], [ids[1], '']]) {
      const had = new Set((await state()).sessions.map(s => s.id));
      assert.equal((await svc.call(`sessions/${id}/handoff`, { model: 'haiku', effort: 'low', text: 'go on' })).status, 200);
      const next = (await until(async () => (await state()).sessions.find(s => s.thread === 2 && !had.has(s.id)), 'the next session')).id;
      ids.push(next); await idle(next); assert.equal(await col(next), c);
    }
  } finally { for (const id of ids) { await svc.call(`sessions/${id}/stop`, {}); await svc.call(`sessions/${id}/delete`, {}); } }
});

test('handoff: refused while the session works; a writer that fails leaves the session as it was', async () => {
  const id = await newSession('this one is SLOW');
  await until(async () => (await session(id)).run?.status === 'working', 'the turn to start');
  assert.equal((await svc.call(`sessions/${id}/handoff`, {})).status, 409);
  await svc.call(`sessions/${id}/stop`, {}); await idle(id);
  const id2 = await newSession('HANDOFF_FAILS here');
  await idle(id2);
  assert.equal((await svc.call(`sessions/${id2}/handoff`, {})).status, 200);
  await until(async () => (await session(id2)).handing === null && (await state()).sessions.find(s => s.id === id2).status === 'idle', 'the writer to give up');
  const st = await state();
  assert.equal(st.sessions.find(s => s.id === id2).done, false);
  assert.ok(!st.sessions.some(s => s.thread && s.title === 'HANDOFF_FAILS here'));
});

test('force stop: a Claude Code that answers no Stop is closed with all it started, and the next message carries on', async () => {
  const from = readLog(sb).length, gone = pid => { try { process.kill(pid, 0); return false; } catch { return true; } };
  const id = await newSession('HANG for good');
  await until(async () => (await session(id)).run?.status === 'working', 'a working turn');
  const kid = +await until(() => readLog(sb).slice(from).find(l => l.startsWith('hang child '))?.slice(11), 'what it started');
  const t0 = performance.now();
  assert.equal((await svc.call(`sessions/${id}/stop`, {})).status, 200);
  assert.ok(performance.now() - t0 < 5000, 'a Stop it does not answer still returns');
  await until(async () => (await session(id)).run?.stuck, 'Force stop to be offered');
  assert.equal((await session(id)).run.status, 'working');
  assert.equal((await svc.call(`sessions/${id}/stop`, {})).status, 200);   // a second Stop forces it
  const s = await idle(id);
  assert.equal(s.run.stuck, false);
  assert.ok(s.items.some(i => i.kind === 'note' && i.text === 'Force stopped'));
  await until(() => gone(kid), 'what it started to be gone', 6000);
  assert.ok(readLog(sb).slice(from).includes('ignored SIGTERM'), 'it was told to go first');
  assert.equal((await svc.call(`sessions/${id}/send`, { text: 'still there?' })).status, 200);
  await until(async () => lastText(await idle(id)) === 'Echo: still there?', 'the next message to be answered');
});

test('rewind: a prompt and all after it leave the history, files they wrote go back, and Undo puts both back until the next message', async () => {
  const id = await newSession('plan the export');
  await idle(id);
  await svc.call(`sessions/${id}/send`, { text: 'WRITES notes.md first try' }); await idle(id);
  await svc.call(`sessions/${id}/send`, { text: 'and more' }); await idle(id);
  const note = path.join(sb.projects.alpha, 'notes.md');
  const p = (await session(id)).items.filter(i => i.kind === 'user');
  assert.deepEqual(p.map(i => i.text), ['plan the export', 'WRITES notes.md first try', 'and more']);
  assert.ok(p.every(i => /^[0-9a-f-]{36}$/.test(i.uid)), JSON.stringify(p));      // each prompt carries its id in the history
  assert.deepEqual(p[1].edits, [note]); assert.ok(p[1].ctx > 0);                   // what its turn edited, and how full the context was
  assert.ok(fs.existsSync(note));
  // not to a message that is not there
  assert.equal((await svc.call(`sessions/${id}/rewind`, { at: '00000000-0000-4000-8000-000000000000' })).status, 409);
  let before = readLog(sb).length;
  const r = await svc.call(`sessions/${id}/rewind`, { at: p[1].uid });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.deepEqual([r.body.turns, r.body.undone, r.body.text], [2, 1, 'WRITES notes.md first try']);
  assert.ok(readLog(sb).slice(before).includes('rewind files 1 dry') && readLog(sb).slice(before).includes('rewind files 1'), readLog(sb).slice(before).join('|'));
  assert.ok(!fs.existsSync(note));                                                  // the file it wrote is gone again
  assert.ok(!fs.readFileSync(fileOf(id), 'utf8').includes('first try'));            // cut out of the file, not only hidden
  let s = await session(id);
  assert.deepEqual(s.items.filter(i => i.kind === 'user').map(i => i.text), ['plan the export']);
  assert.equal(s.rewound.turns, 2);
  // Undo: the conversation and the file are back
  assert.equal((await svc.call(`sessions/${id}/unrewind`, {})).status, 200);
  s = await session(id);
  assert.deepEqual(s.items.filter(i => i.kind === 'user').map(i => i.text), ['plan the export', 'WRITES notes.md first try', 'and more']);
  assert.equal(s.rewound, null); assert.ok(fs.existsSync(note));
  // without the files: the conversation goes, the file stays
  assert.equal((await svc.call(`sessions/${id}/rewind`, { at: p[2].uid, files: false })).status, 200);
  assert.ok(fs.existsSync(note));
  // once the session goes on, the rewind stays: the next turn reads the shorter history
  before = readLog(sb).length;
  await svc.call(`sessions/${id}/send`, { text: 'second try' }); await idle(id);
  assert.equal((await svc.call(`sessions/${id}/unrewind`, {})).status, 409);
  s = await session(id);
  assert.deepEqual(s.items.filter(i => i.kind === 'user').map(i => i.text), ['plan the export', 'WRITES notes.md first try', 'second try']);
  assert.equal(s.rewound, null);
  // a handoff from an earlier point is written from the conversation up to it; the session itself stays whole
  before = readLog(sb).length;
  const q = s.items.filter(i => i.kind === 'user');
  assert.equal((await svc.call(`sessions/${id}/handoff`, { model: 'haiku', effort: 'low', at: q[1].uid })).status, 200);
  await until(async () => (await session(id)).thread?.waiting, 'the recap to wait');
  const next = (await svc.call(`sessions/${id}/send`, { text: 'and as CSV' })).body.sessionId;
  assert.ok(readLog(sb).slice(before).includes('writer saw ["plan the export"]'), readLog(sb).slice(before).join('|'));
  assert.equal((await session(id)).items.filter(i => i.kind === 'user').length, 3);
  await idle(next);
  fs.rmSync(note, { force: true });
});

test('report: what Workwood did, by session, without what was written; the conversation and screenshots only when given', async () => {
  const id = await newSession('a SECRETWORD message'), other = await newSession('someone else'); await idle(id); await idle(other);
  assert.equal((await svc.call(`sessions/${id}/handoff`, { drop: true })).status, 200);
  assert.equal((await svc.call(`sessions/${id}/rename`, { title: '' })).status >= 400, true);                    // refused: it is in the log
  await svc.call('note', { text: `error: broke in ${sb.home}/x ?token=abc`, sid: id });
  const get = async b => (await svc.call('report', { sessionId: id, ...b })).body, t = (await get({ look: true })).text;
  assert.ok(t.includes('Session ' + id)); assert.match(t, /^Workwood \d+\.\d+\.\d+ · Claude Code /);
  for (const re of [/turn working/, /turn idle/, /handoff dropped/, /refused sessions rename, 4\d\d: /, /page: error: broke in ~\/x \?token=…/, /  -         Workwood started/]) assert.match(t, re);
  assert.ok(!t.includes('SECRETWORD') && !t.includes(sb.home) && !t.includes(other.slice(0, 8)));                // only this session, nothing you wrote
  assert.ok((await svc.call('report', { look: true })).body.text.includes(other.slice(0, 8)));                   // of Workwood as a whole: every session
  assert.match((await get({ look: true, conversation: true })).text, /== The conversation ==\nYou: a SECRETWORD message/);
  const f = await get({ text: 'Hand off did nothing' }); assert.equal(f.name, `workwood-report-${id.slice(0, 8)}.txt`);
  assert.ok(Buffer.from(f.data, 'base64').toString().includes('== What happened ==\nHand off did nothing'));
  // with pictures it is a zip any program opens
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
  const z = await get({ pictures: [{ type: 'image/png', data: png.toString('base64') }, { type: 'image/jpeg', data: png.toString('base64') }] }); assert.equal(z.name, `workwood-report-${id.slice(0, 8)}.zip`);
  const at = path.join(sb.home, 'report.zip'); fs.writeFileSync(at, Buffer.from(z.data, 'base64'));
  const out = JSON.parse(execFileSync('python3', ['-I', '-c', 'import zipfile,sys,json;z=zipfile.ZipFile(sys.argv[1]);print(json.dumps([z.testzip(),z.namelist(),z.read("screenshot-1.png").hex(),z.read("report.txt").decode()]))', at], { encoding: 'utf8' }));
  assert.deepEqual(out.slice(0, 3), [null, ['report.txt', 'screenshot-1.png', 'screenshot-2.jpg'], png.toString('hex')]); assert.match(out[3], /== Screenshots ==\nscreenshot-1\.png\nscreenshot-2\.jpg/);
  assert.equal((await svc.call('report', { sessionId: id, pictures: [{ type: 'text/html', data: 'eA==' }] })).status, 400);
  assert.equal((await svc.call('report', { sessionId: 'nope' })).status, 404);
});

test('report: the activity log keeps a week', () => {
  const run = `import fs from 'node:fs'; const a = await import(${JSON.stringify(new URL('../service/activity.mjs', import.meta.url).href)});
    fs.mkdirSync(a.ACTIVITY_ROOT, { recursive: true }); for (const d of ['2026-01-01', '2026-01-03', '2026-01-04', '2026-01-09']) fs.writeFileSync(a.ACTIVITY_ROOT + '/' + d + '.log', 'x\\n');
    a.record('one\\ntwo', 'abcdef0123', new Date('2026-01-10T00:00:00Z')); console.log(JSON.stringify([fs.readdirSync(a.ACTIVITY_ROOT).sort(), a.lines(['abcdef0123'])]));`;
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'ww-activity-'));
  try { assert.deepEqual(JSON.parse(execFileSync(process.execPath, ['--input-type=module', '-e', run], { env: { ...process.env, HOME: home, USERPROFILE: home }, encoding: 'utf8' })),
    [['2026-01-04.log', '2026-01-09.log', '2026-01-10.log'], ['2026-01-10T00:00:00.000Z  abcdef01  one two']]); } finally { fs.rmSync(home, { recursive: true, force: true }); }
});

test('handoff: Auto picks the writer by how much went on; the facts are kept word for word', async () => {
  const ho = await import('../service/handoff.mjs');
  assert.equal(ho.pickModel('auto', { messages: 3, failed: 0, corrections: 0, chars: 9000 }), 'haiku');
  // the recap is taken out of what the writer said; one without it, or with parts missing, still leaves a handoff
  const cut = ho.splitRecap('## Recap\nTitle: A new parser\n- One\n- Two\nQuestion: none\n## Where it is\n- Here');
  assert.deepEqual([cut.recap.title, cut.recap.points, cut.recap.question, cut.sections], ['A new parser', ['One', 'Two'], null, '## Where it is\n- Here']);
  assert.deepEqual([ho.splitRecap('## Where it is\n- Here').recap, ho.splitRecap('## Where it is\n- Here').sections], [null, '## Where it is\n- Here']);
  assert.equal(ho.pickModel('auto', { messages: 20, failed: 4, corrections: 2, chars: 300000 }), 'sonnet');
  assert.equal(ho.pickModel('auto', { messages: 22, failed: 16, corrections: 1, chars: 90000 }), 'opus');   // many failures: intricate
  assert.equal(ho.pickModel('auto', { messages: 12, failed: 1, corrections: 9, chars: 90000 }), 'opus');   // turned around often
  assert.equal(ho.pickModel('sonnet', { messages: 99, failed: 99, corrections: 99, chars: 1 }), 'sonnet');
  const dir = fs.mkdtempSync(path.join(sb.root, 'facts-')), f = path.join(dir, 's.jsonl'), L = o => JSON.stringify({ timestamp: '2026-11-20T10:00:00Z', ...o });
  fs.writeFileSync(f, [
    L({ type: 'user', message: { role: 'user', content: 'Make the parser faster' } }),
    L({ type: 'user', isMeta: true, message: { role: 'user', content: 'a reminder nobody typed' } }),
    L({ type: 'assistant', message: { model: 'm', content: [{ type: 'text', text: 'Trying a cache.' }, { type: 'tool_use', id: 't1', name: 'Bash', input: { command: 'npm test' } }, { type: 'tool_use', id: 't2', name: 'Edit', input: { file_path: path.join(dir, 'src', 'p.js') } }] } }),
    L({ type: 'user', message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: 't1', is_error: true, content: 'Exit code 1\nexpected 3, got 4' }, { type: 'tool_result', tool_use_id: 't2', content: 'ok' }] } }),
    L({ type: 'assistant', message: { model: 'm', content: [{ type: 'tool_use', id: 'q1', name: 'AskUserQuestion', input: { questions: [{ question: 'Keep the cache?', options: [] }] } }] } }),
    L({ type: 'user', message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: 'q1', content: 'answered' }] }, toolUseResult: { answers: { 'Keep the cache?': 'No' } } }),
    L({ type: 'user', message: { role: 'user', content: [{ type: 'text', text: 'no, drop the cache' }] } }),
  ].join('\n') + '\n');
  const c = await ho.collect(f, dir);
  assert.deepEqual(c.facts.messages.map(m => m.text), ['Make the parser faster', 'no, drop the cache']);
  assert.deepEqual(c.facts.answers.map(a => [a.q, a.a]), [['Keep the cache?', 'No']]);
  assert.deepEqual(c.facts.files, [path.join('src', 'p.js')]);
  assert.deepEqual(c.facts.failed.map(x => [x.cmd, x.err]), [['npm test', 'expected 3, got 4']]);
  assert.deepEqual(c.stats, { messages: 2, failed: 1, corrections: 1, chars: c.digest.length });
  const t = ho.factsText(c.facts);
  assert.match(t, /## Your messages, word for word\n- 2026-11-20 10:00 — Make the parser faster\n- 2026-11-20 10:00 — no, drop the cache/);
  assert.match(t, /## Your answers\n- Keep the cache\?: No/); assert.match(t, /## Commands that failed\n- `npm test`\n  expected 3, got 4/);
  assert.equal(await ho.countMessages(f), 2);
  // files a command wrote and files a commit took count as changed; an error is told by its message, not its stack;
  // a lookup that found nothing, a failure the same command later got past, and a repeated error are left out or folded
  assert.deepEqual(ho.writtenBy("python3 - <<'EOF'\np='ui/a.js';s=open(p).read()\nopen(p,'w').write(s)\nEOF\nsed -i 's/x y/z/' b.js && echo hi > c.log 2>/dev/null"), ['ui/a.js', 'b.js', 'c.log']);
  assert.equal(ho.errorOf("/x.cjs:2\n    throw err;\n    ^\n\nError: Executable doesn't exist at /chrome\n    at run (/x.cjs:2:35)\n    at Object.<anonymous> (/x.cjs:6:45) {\n  log: [],\n}\nNode.js v26.1.0"), "Error: Executable doesn't exist at /chrome");
  execFileSync('git', ['init', '-q', dir]); fs.mkdirSync(path.join(dir, 'ui'));
  for (const n of ['ui/a.js', 'b.js', 'd.md']) fs.writeFileSync(path.join(dir, n), 'x');
  execFileSync('git', ['-C', dir, 'add', 'd.md']); execFileSync('git', ['-C', dir, '-c', 'user.name=t', '-c', 'user.email=t@t', 'commit', '-qm', 'd']);
  const hash = execFileSync('git', ['-C', dir, 'rev-parse', '--short', 'HEAD'], { encoding: 'utf8' }).trim();
  const h = path.join(dir, 'h.jsonl'), B = (id, command) => ({ type: 'tool_use', id, name: 'Bash', input: { command } }), R = (id, content, is_error) => ({ type: 'tool_result', tool_use_id: id, content, is_error });
  fs.writeFileSync(h, [
    L({ type: 'assistant', message: { model: 'm', content: [B('a', "python3 - <<'EOF'\np='ui/a.js'\nopen(p,'w').write('y')\nEOF"), B('b', "sed -i 's/a/b/' b.js /tmp/elsewhere.js"), B('c', 'which chromium'), B('d', 'node build.mjs'), B('e', 'npm run lint'), B('f', 'npm run lint --fix'), B('g', 'npm run lint --fix')] } }),
    L({ type: 'user', message: { role: 'user', content: [R('a', 'ok'), R('b', 'ok'), R('c', 'Exit code 1\n', true), R('d', 'Exit code 1\nError: no input', true), R('e', 'Exit code 2\n3 problems', true), R('f', 'Exit code 2\n3 problems', true), R('g', 'Exit code 2\n3 problems', true)] } }),
    L({ type: 'assistant', message: { model: 'm', content: [B('h', 'git commit -am d'), B('i', 'node build.mjs')] } }),
    L({ type: 'user', message: { role: 'user', content: [R('h', `[main ${hash}] d\n 1 file changed`), R('i', 'built')] } }),
  ].join('\n') + '\n');
  const hc = await ho.collect(h, dir);
  assert.deepEqual(hc.facts.files, ['ui/a.js', 'b.js', 'd.md']);
  assert.deepEqual(hc.facts.failed.map(x => [x.cmd, x.err, x.times]), [['npm run lint --fix', '3 problems', 3]]);
  assert.match(ho.factsText(hc.facts), /- `npm run lint --fix` \(3 times\)\n  3 problems/);
  // recall: newest session first, a few short excerpts with who and when; nothing found says so
  const g = path.join(dir, 'older.jsonl');
  fs.writeFileSync(g, L({ type: 'user', message: { role: 'user', content: 'The cache must go, it breaks on port 4519' } }) + '\n');
  const r = await ho.search([{ file: f, label: 'Session 2' }, { file: g, label: 'Session 1' }], 'cache');
  assert.match(r.text, /^\d+ of \d+ matches in the earlier sessions of this thread:/);
  assert.ok(r.hits.length <= 5 && r.hits[0].session.label === 'Session 2', JSON.stringify(r.hits.map(h => h.session.label)));
  const p = await ho.search([{ file: f, label: 'Session 2' }, { file: g, label: 'Session 1' }], 'port 4519');
  assert.match(p.text, /\[Session 1 · 2026-11-20 10:00 · you\]\nThe cache must go, it breaks on port 4519/);
  // what people wrote ranks above a command with the same words, and a command is quoted short
  const k = path.join(dir, 'k.jsonl');
  fs.writeFileSync(k, [L({ type: 'assistant', message: { model: 'm', content: [B('z', 'cat > x.html <<EOF\n' + 'filler '.repeat(300) + 'the split button goes\n' + 'filler '.repeat(300) + '\nEOF')] } }),
    L({ type: 'user', message: { role: 'user', content: 'I do not like the split button' } })].join('\n') + '\n');
  const sb2 = await ho.search([{ file: k, label: 'Session 1' }], 'split button');
  assert.deepEqual(sb2.hits.map(x => x.who), ['you', 'agent ran']);
  assert.ok(sb2.text.split('agent ran]\n')[1].length <= 302, sb2.text);
  assert.match((await ho.search([{ file: f, label: 'Session 2' }], 'zebra')).text, /^Nothing in the earlier sessions of this thread mentions "zebra"/);
});

test('settings: who writes a handoff and when it is offered are kept, and odd values refused', async () => {
  assert.deepEqual((await state()).prefs.handoff, { model: 'auto', effort: 'medium', offer: 400000 });
  assert.deepEqual((await svc.call('settings', { handoff: { model: 'opus', effort: 'high', offer: 200000 } })).body.handoff, { model: 'opus', effort: 'high', offer: 200000 });
  assert.deepEqual((await svc.call('settings', { handoff: { model: 'gpt', offer: 7 } })).body.handoff, { model: 'auto', effort: 'high', offer: 400000 });
  await svc.call('settings', { handoff: { model: 'auto', effort: 'medium', offer: 400000 } });
});

// A toast on Windows carries its session as a workwood:// link, so a click opens it even from the Action Center or after
// a restart, and its buttons are such links too (see shell/notify.cjs, design/round84.html); only a link to a session
// is taken from the arguments Windows starts the program with.
test('window: a notification on Windows links to its session, its buttons say what to do, and only such links count', () => {
  const n = createRequire(import.meta.url)('../shell/notify.cjs');
  assert.deepEqual(n.linkIn(['C:\\app', 'workwood://session/0a1b-2c3d']), { session: '0a1b-2c3d', act: null, req: null });
  assert.deepEqual(n.linkIn(['workwood://session/0a1b/']), { session: '0a1b', act: null, req: null });
  assert.deepEqual(n.linkIn(['workwood://session/s1?do=allow&req=r-9']), { session: 's1', act: 'allow', req: 'r-9' });
  assert.deepEqual(n.linkIn(['workwood://session/s1?do=go']), { session: 's1', act: 'go', req: null });
  assert.deepEqual(n.linkIn(['workwood://session/s1?do=allow']), { session: 's1', act: null, req: null }, 'an answer with no request only opens');
  assert.deepEqual(n.linkIn(['workwood://session/s1?do=rm']), { session: 's1', act: null, req: null }, 'an odd act only opens');
  for (const a of ['workwood://session/a%2Fb', 'workwood://session/', 'workwood://other/x', 'https://session/x', '--flag']) assert.equal(n.linkIn([a]), null, a);
  // buttons: a permission gets Allow first and Deny, its command shown whole or cut short; questions, plans and news none
  const b = m => n.buttonsFor({ session: 's', ...m }).map(x => x[0]);
  assert.deepEqual(b({ kind: 'needs', req: 'r', what: 'npm test' }), ['Allow', 'Deny']);
  assert.deepEqual(b({ kind: 'needs', req: 'r', what: 'x'.repeat(200) }), ['Allow', 'Deny']);
  assert.deepEqual(b({ kind: 'needs', req: 'r', what: '' }), ['Allow', 'Deny']);   // a tool that runs no command (a skill, an MCP tool)
  assert.deepEqual(b({ kind: 'needs' }), []);
  assert.deepEqual(b({ kind: 'stopped', auto: 'work' }), ['Wait', 'Continue on work']);
  assert.deepEqual(b({ kind: 'stopped' }), []);
  assert.deepEqual(b({ kind: 'context' }), ['Continue in new session', 'Not now']);
  for (const kind of ['turn', 'near', 'cleared', 'cool', 'test']) assert.deepEqual(b({ kind }), [], kind);
  const x = n.toast({ kind: 'needs', title: 'A <b> & "c"', body: 'Wants to run a command', session: '0a1b', req: 'r1', what: "echo 'hi'" }, '/tmp/icon.png');
  assert.match(x, /^<toast activationType="protocol" launch="workwood:\/\/session\/0a1b">/);
  assert.match(x, /<text>A &lt;b&gt; &amp; &quot;c&quot;<\/text><text>Wants to run a command<\/text><text>echo &apos;hi&apos;<\/text>/);
  assert.match(x, /<action content="Allow" activationType="protocol" arguments="workwood:\/\/session\/0a1b\?do=allow&amp;req=r1"\/><action content="Deny"/);
  assert.match(x, /src="file:\/\/\/tmp\/icon.png"/);
  assert.doesNotMatch(n.toast({ title: 't', body: '' }, null), /launch|image|actions|<text><\/text>/);
});

// The news a phone gets also goes to the window on this PC, as a 'notify' event, for the kinds turned on for the PC,
// with no phone paired at all.
function notes() {
  const ctl = new AbortController(), got = [];
  fetch(new URL('/api/events?token=test-token', svc.address), { signal: ctl.signal }).then(async r => {
    const reader = r.body.getReader(), dec = new TextDecoder(); let buf = '';
    for (;;) { const { value, done } = await reader.read(); if (done) return; buf += dec.decode(value, { stream: true });
      const frames = buf.split('\n\n'); buf = frames.pop();
      for (const f of frames) if (f.startsWith('event: notify\n')) got.push(JSON.parse(f.slice(f.indexOf('data: ') + 6))); }
  }).catch(() => {});
  return { got, stop: () => ctl.abort() };
}
test('notifications on this PC: the kinds are kept, odd ones refused; a session that needs you and a turn that ends are told to the window', async () => {
  assert.deepEqual((await state()).prefs.deskKinds, { needs: true, turn: true, stopped: true, cleared: true, near: false, cool: false, context: false });
  assert.deepEqual((await svc.call('settings', { deskKinds: { near: true, turn: 'yes', bogus: true } })).body.deskKinds, { needs: true, turn: true, stopped: true, cleared: true, near: true, cool: false, context: false });
  await svc.call('settings', { deskKinds: { near: false } });
  const n = notes(); await sleep(100);
  try {
    const id = await newSession('PERMISSION to touch');
    const p = await pending(id);
    const need = await until(() => n.got.find(x => x.kind === 'needs' && x.session === id), 'the needs-you notification');
    assert.ok(need.title && need.body && need.tag);
    assert.equal(need.req, p.id); assert.match(need.what, /touch/);   // for the toast's Allow and Deny
    await svc.call(`sessions/${id}/answer`, { requestId: p.id, action: 'allow' });
    await idle(id);
    const turn = await until(() => n.got.find(x => x.kind === 'turn' && x.session === id), 'the turn-ended notification');
    assert.match(turn.body, /RAN/);
    // turned off for the PC: not told
    await svc.call('settings', { deskKinds: { needs: false } });
    const id2 = await newSession('PERMISSION to touch again'); const p2 = await pending(id2);
    await sleep(300);
    assert.equal(n.got.filter(x => x.kind === 'needs' && x.session === id2).length, 0);
    await svc.call(`sessions/${id2}/answer`, { requestId: p2.id, action: 'deny', text: 'no' }); await idle(id2);
  } finally { n.stop(); await svc.call('settings', { deskKinds: { needs: true } }); }
});

test('with the setting on, a limit continues by itself on the profile with most room after the wait, unless cancelled', async () => {
  assert.equal((await svc.call('settings', { autoContinue: true })).body.autoContinue, true);
  try {
    const id = await newSession('hit the LIMIT');
    const s = await until(async () => (await state()).sessions.find(x => x.id === id && x.auto), 'the planned continue');
    assert.equal(s.auto.to, 'other'); assert.equal(s.line, 'Limit reached · continuing on other soon');   // "full" is at its limit
    assert.equal((await session(id)).run.status, 'stopped');                                             // it waits first
    const before = readLog(sb).length;
    const t = await until(async () => { const x = await session(id); return x.run.status === 'idle' && x; }, 'the continued turn', 8000);
    assert.equal(lastText(t), 'Echo: Continue where you left off.');
    assert.ok(readLog(sb).slice(before).some(l => l.includes(`config=other resume=${id}`)));
    assert.equal((await state()).sessions.find(x => x.id === id).auto, null);

    const id2 = await newSession('hit the LIMIT again');
    await until(async () => (await state()).sessions.find(x => x.id === id2)?.auto, 'the planned continue');
    assert.equal((await svc.call(`sessions/${id2}/stay`, {})).status, 200);
    assert.equal((await state()).sessions.find(x => x.id === id2).auto, null);
    await sleep(3000);
    assert.equal((await session(id2)).run.status, 'stopped');                                            // cancelled: it stays put
    assert.equal((await state()).sessions.find(x => x.id === id2).profile, 'live');
  } finally { await svc.call('settings', { autoContinue: false }); }
});

test('a lost sign-in is reported as such, and the profile keeps it until a turn on it goes well', async () => {
  const id = await newSession('lose AUTH', 'other');
  const s = await idle(id);
  assert.equal(s.run.stopped.reason, 'auth');
  const p = await until(async () => (await state()).profiles.find(x => x.name === 'other' && x.stop), 'the stop on the profile');
  assert.equal(p.stop.reason, 'auth'); assert.equal(p.stop.sessionId, id);
  await idle(await newSession('fine again', 'other'));
  await until(async () => !(await state()).profiles.find(x => x.name === 'other').stop, 'the stop to clear');
  await until(async () => (await state()).profiles.every(p => !p.reading), 'the readings after those turns', 12000);
});

test('a lost sign-in after Claude Code reports work left over from before still stops the turn as signed out', async () => {
  const s = await idle(await newSession('ORPHANED and AUTH', 'other'));
  assert.equal(s.run.status, 'stopped');
  assert.equal(s.run.stopped.reason, 'auth');
  assert.equal(s.items.filter(x => x.kind === 'done').length, 0);
});

test('a lost sign-in saved in the history reads back as the stop it was, once no turn holds it in memory', async () => {
  const id = addSession(sb, 'beta', 'other', 'Earlier work', 'ok', 5, { stop: 'authentication_failed' });
  await idle(await newSession('nudge a refresh'));
  await until(() => listed(id), 'the session from before', 15000);
  const s = await session(id), last = s.items.at(-1);
  assert.equal(s.run, null);
  assert.deepEqual([last.kind, last.stop, last.profile, last.text], ['note', 'auth', 'other', undefined]);
  assert.equal(s.items.filter(x => x.kind === 'assistant' && /authenticate/.test(x.text)).length, 0);
  sb.sessions.signedOut = id;
});

test('a failed turn is kept on its profile until dismissed; a limit is not', async () => {
  await idle(await newSession('BREAK it', 'other'));
  const p = await until(async () => (await state()).profiles.find(x => x.name === 'other' && x.stop), 'the stop on the profile');
  assert.equal(p.stop.reason, 'error'); assert.equal(p.stop.text, 'API Error: 500 Internal server error');
  assert.equal((await svc.call('profiles/nobody/dismiss', {})).status, 404);
  assert.equal((await svc.call('profiles/other/dismiss', {})).status, 200);
  assert.equal((await state()).profiles.find(x => x.name === 'other').stop, null);
  await idle(await newSession('hit the LIMIT', 'other'));
  assert.equal((await state()).profiles.find(x => x.name === 'other').stop, null);
  await until(async () => (await state()).profiles.every(p => !p.reading), 'the readings after those turns', 12000);
});

test('any other error ends the turn with a note, not a stop that holds the session', async () => {
  const id = await newSession('BREAK it');
  const s = await idle(id);
  assert.equal(s.run.status, 'idle');
  assert.equal(s.items.at(-1).kind, 'note'); assert.equal(s.items.at(-1).text, 'API Error: 500 Internal server error');
  await until(async () => (await state()).sessions.find(x => x.id === id)?.status === 'idle', 'the sidebar to show it idle, not stopped');
});

test('marking a stopped session done keeps it out of the inbox', async () => {
  const id = await newSession('another LIMIT');
  assert.equal((await idle(id)).run.status, 'stopped');
  await svc.call(`sessions/${id}/done`, {});
  const x = (await state()).sessions.find(x => x.id === id);
  assert.equal(x.done, true); assert.equal(x.status, 'idle');
  assert.equal((await session(id)).run.status, 'idle');
  await svc.call(`sessions/${id}/done`, { on: false });               // leave the done list as it was
});

test('right after a turn, the pool still listing its own Claude Code as busy does not lock the message box', async () => {
  const id = await newSession('first');
  await idle(id);
  // the pool, read after the turn, still has this session busy; the outside session going idle shows it was read
  const was = fs.readFileSync(sb.agents, 'utf8');
  setLive(sb, [...JSON.parse(was).map(a => ({ ...a, status: 'idle' })), { pid: 2, kind: 'sdk', sessionId: id, name: 'ours', status: 'busy' }]);
  try {
    assert.equal((await svc.call(`sessions/${id}/send`, { text: 'second' })).status, 200);
    await until(async () => lastText(await session(id)) === 'Echo: second' && (await session(id)).run.status === 'idle', 'the second reply');
    await until(async () => (await listed(sb.sessions.alphaOutside)).locked === false, 'the pool to be read again');
    const l = await listed(id);
    assert.deepEqual([l.locked, l.outside], [false, false]);
  } finally { fs.writeFileSync(sb.agents, was); }
});

test('stop interrupts a working turn', async () => {
  const id = await newSession('be SLOW');
  await until(async () => (await session(id)).run?.activity?.startsWith('Running'), 'the turn to be busy');
  await svc.call(`sessions/${id}/stop`, {});
  const s = await idle(id);
  assert.equal(s.run.status, 'idle');
  assert.ok(readLog(sb).includes('interrupted'));
});

const stepsOf = s => s.items.flatMap(i => i.kind === 'tools' ? i.tools : []);
test('a command step carries its text, its time, how it ended and its output; one command can be stopped on its own', async () => {
  const id = await newSession('run COMMANDS');
  const st = await until(async () => { const t = stepsOf(await session(id)); return t.find(x => x.id === 'toolu_serve')?.task && t; }, 'the second command to start');
  const fail = st.find(x => x.id === 'toolu_fail');
  assert.equal(fail.cmd, 'node --test tests/ 2>&1 | grep "<fail>"');
  assert.deepEqual([fail.state, fail.code, fail.past, fail.lines, fail.cut], ['bad', 1, 'Ran', 21, true]);
  assert.ok(fail.end - fail.start >= 100, 'timed from the call to its result');   // 300 ms apart in the fake; a busy machine may handle the start late
  assert.match(fail.out, /line 20\nfail 2$/); assert.ok(!/^line 1\n/.test(fail.out), 'only the end of the output travels with the step');
  const full = (await svc.call(`sessions/${id}/output?tool=toolu_fail`)).body.text;
  assert.ok(full.startsWith('line 1\n') && full.endsWith('fail 2') && !full.startsWith('Exit code'));
  const serve = st.find(x => x.id === 'toolu_serve');
  assert.equal(serve.limit, 600000); assert.ok(!serve.state && !serve.end, 'still running');
  assert.equal((await svc.call(`sessions/${id}/stop-step`, { id: 'toolu_serve' })).status, 200);
  const s = await idle(id);
  assert.equal(lastText(s), 'Commands done.');                    // the turn carried on
  assert.equal(stepsOf(s).find(x => x.id === 'toolu_serve').state, 'stop');
  assert.ok(readLog(sb).includes('stopped task task_serve'));
  assert.equal((await svc.call(`sessions/${id}/stop-step`, { id: 'toolu_serve' })).status, 409);
  // the saved history gives the same, and the whole output too
  const { readTranscript, outputFromTranscript } = await import('../service/transcript.mjs');
  const saved = stepsOf(await readTranscript(fileOf(id))).find(x => x.id === 'toolu_fail');
  assert.deepEqual([saved.state, saved.code, saved.lines], ['bad', 1, 21]);
  assert.equal(await outputFromTranscript(fileOf(id), 'toolu_fail'), full);
});

test('a model\'s context window: the Claude 5 models hold a million, older ones 200k; what Claude Code reported is kept on disk', async () => {
  // by name: this process loaded the module under the real HOME, so windowFor would answer with what this computer learned
  const { windowByName } = await import('../service/transcript.mjs');
  for (const m of ['claude-opus-5-5', 'claude-sonnet-5-5', 'claude-haiku-5-5', 'claude-fable-5-2', 'claude-sonnet-4-5[1m]']) assert.equal(windowByName(m), 1000000, m);
  for (const m of ['claude-sonnet-4-5', 'claude-3-5-haiku-20241022']) assert.equal(windowByName(m), 200000, m);
  assert.equal(windowByName('claude-sonnet-4-5', 250000), 1000000);
  // the service learns claude-test's window from a finished turn (the stand-in reports 200k) and keeps it for the next
  // start; asked while the session runs, after auto mode judged its tools, it reports a smaller one: that neither shows nor is kept
  const kept = path.join(sb.home, '.cache', 'workwood', 'windows.json');
  const id = await newSession('hello JUDGED_WINDOW');
  const s = await idle(id);
  await until(() => fs.existsSync(kept) && JSON.parse(fs.readFileSync(kept, 'utf8'))['claude-test'] === 200000, 'the learned window on disk', 20000);
  assert.equal(s.run.context.window, 200000);
  const c = await svc.call(`sessions/${id}/context`);
  assert.equal(c.body.window, 200000, JSON.stringify(c.body));
  assert.equal(JSON.parse(fs.readFileSync(kept, 'utf8'))['claude-test'], 200000);
});

test('a server the agent started is named for its command, not for Claude Code\'s shell wrapper around it', async () => {
  const { serverName, serverCmd } = await import('../service/servers.mjs');
  const W = c => ['/bin/bash', '-c', `source /h/.claude/shell-snapshots/snapshot-bash-1-a.sh 2>/dev/null || true && \\builtin shopt -u extglob 2>/dev/null || true && eval '${c.split("'").join(`'"'"'`)}' < /dev/null && pwd -P >| /tmp/claude-1-cwd`];
  assert.equal(serverName(W('npm test')), 'npm test');
  assert.equal(serverCmd(W('npm test')), 'npm test');
  assert.equal(serverName(W("RAILS_PORT=3400 nohup bash -c '. bin/dev-env.sh && exec bin/dev-webpack' > /tmp/w.log 2>&1 &\necho started")), 'bin/dev-webpack');
  assert.equal(serverName(W('cd /x && timeout 600 bundle exec rspec spec/a_spec.rb 2>&1 | head')), 'rspec');
  assert.equal(serverName(['bundle', 'exec', 'rails', 's']), 'rails');   // unwrapped ones as before
});

test('a message you wrote while the agent worked stays in the history, the handoff and recall', async () => {
  const { readTranscript } = await import('../service/transcript.mjs');
  const { collect, countMessages, search } = await import('../service/handoff.mjs');
  const f = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'ww-mid-')), 's.jsonl');
  const at = s => `2026-12-02T20:${s}.000Z`;
  const queued = (ts, prompt, commandMode = 'prompt') => ({ type: 'attachment', uuid: 'q-' + ts, timestamp: ts, isSidechain: false,
    attachment: { type: 'queued_command', prompt, commandMode, hostsOwnTurn: true, timestamp: ts } });
  fs.writeFileSync(f, [
    { type: 'user', uuid: 'u1', timestamp: at('00:00'), message: { role: 'user', content: 'build the list page' } },
    { type: 'assistant', timestamp: at('00:05'), message: { role: 'assistant', model: 'claude-test', content: [{ type: 'text', text: 'On it.' }] } },
    // Claude Code saves what you wrote mid-turn as an attachment, not as a message
    queued(at('01:00'), 'also, does the back link close the info layer?'),
    queued(at('01:01'), [{ type: 'text', text: 'and this screenshot' }]),
    // a background task's news and a subagent's hand-back come the same way, and are not yours
    queued(at('01:02'), '<task-notification><task-id>t1</task-id><status>completed</status></task-notification>', 'task-notification'),
    queued(at('01:03'), '<agent-message from="a1">\n[Subagent hand-back] done</agent-message>'),
    { type: 'assistant', timestamp: at('02:00'), message: { role: 'assistant', model: 'claude-test', content: [{ type: 'text', text: 'Yes, it closes.' }] } },
  ].map(l => JSON.stringify(l)).join('\n') + '\n');
  const mine = (await readTranscript(f)).items.filter(i => i.kind === 'user');
  assert.deepEqual(mine.map(i => [i.text, i.ts]), [['build the list page', at('00:00')], ['also, does the back link close the info layer?', at('01:00')], ['and this screenshot', at('01:01')]]);
  const { facts } = await collect(f);
  assert.deepEqual(facts.messages.map(m => m.text), ['build the list page', 'also, does the back link close the info layer?', 'and this screenshot']);
  assert.equal(await countMessages(f), 3);
  const { hits } = await search([{ id: 's', file: f, title: 'S' }], 'back link info layer');
  assert.ok(hits.some(h => /back link close the info layer/.test(h.text ?? JSON.stringify(h))), 'recall finds it');
});

test('the prompt cache: each reply says when it was written and for how long it is kept', async () => {
  const { readTranscript } = await import('../service/transcript.mjs');
  const f = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'ww-cache-')), 's.jsonl');
  const A = (ts, cache) => JSON.stringify({ type: 'assistant', timestamp: ts, message: { role: 'assistant', model: 'claude-test', content: [{ type: 'text', text: 'ok' }],
    usage: { input_tokens: 2, cache_read_input_tokens: 90000, cache_creation_input_tokens: 1000, output_tokens: 10, ...(cache ? { cache_creation: cache } : {}) } } });
  fs.writeFileSync(f, A('2026-11-24T10:00:00.000Z', { ephemeral_1h_input_tokens: 1000, ephemeral_5m_input_tokens: 0 }) + '\n');
  assert.deepEqual(pick((await readTranscript(f)).context), { at: Date.parse('2026-11-24T10:00:00.000Z'), ttl: 3600 });
  // a reply that only read the cache keeps the length it had; one written for five minutes (overage) shortens it
  fs.appendFileSync(f, A('2026-11-24T10:20:00.000Z', null) + '\n');
  assert.deepEqual(pick((await readTranscript(f)).context), { at: Date.parse('2026-11-24T10:20:00.000Z'), ttl: 3600 });
  fs.appendFileSync(f, A('2026-11-24T10:30:00.000Z', { ephemeral_1h_input_tokens: 0, ephemeral_5m_input_tokens: 800 }) + '\n');
  assert.deepEqual(pick((await readTranscript(f)).context), { at: Date.parse('2026-11-24T10:30:00.000Z'), ttl: 300 });
  // the list reads the same from the file's tail; lines Claude Code adds when a session is only opened change nothing
  const { lastReply } = await import('../service/sources.mjs');
  const opened = fs.readFileSync(f, 'utf8') + JSON.stringify({ type: 'cost-state', sessionId: 's', totalCostUSD: 1 }) + '\n';
  assert.deepEqual(lastReply(opened), { at: Date.parse('2026-11-24T10:30:00.000Z'), ttl: 300 });
  assert.deepEqual(lastReply(A('2026-11-24T10:00:00.000Z', { ephemeral_1h_input_tokens: 1000 }) + '\n' + A('2026-11-24T10:20:00.000Z', null)), { at: Date.parse('2026-11-24T10:20:00.000Z'), ttl: 3600 });
  assert.equal(lastReply(JSON.stringify({ type: 'cost-state' })), null);
  fs.rmSync(path.dirname(f), { recursive: true, force: true });
  function pick(c) { return { at: c.at, ttl: c.ttl }; }
});

test('work left in the background keeps the session open: an agent with its own steps, a monitor and its events, a failure that marks it unread, a stop', async () => {
  const id = await newSession('start BACKGROUND work');
  let s = await until(async () => { const s = await session(id); return s.run?.lingering && s.run.bg.length === 2 && s; }, 'the turn to end with work left running');
  assert.equal(s.run.status, 'idle'); assert.equal(lastText(s), 'Started.');
  assert.deepEqual(s.run.bg.map(t => `${t.kind} ${t.name}`).sort(), ['monitor Watch the tests', 'shell Start the dev server']);
  const agent = stepsOf(s).find(x => x.id === 'toolu_fg');
  assert.deepEqual([agent.state, agent.kind, agent.tokens, agent.count, agent.sub.map(x => `${x.past} ${x.what}`)], ['ok', 'Explore', 22000, 1, ['Read README.md']]);
  assert.equal(agent.report, 'Found it in README.md.\nIt has a title and one line.');
  assert.equal((await listed(id)).bg, 2);
  await until(async () => (await session(id)).run.bg.find(t => t.kind === 'shell')?.last === 'ready on http://localhost:4310', 'the server\'s last line');
  // a monitor's event: a note in the conversation, on its step, and the turn Claude Code starts for it
  s = await until(async () => { const s = await session(id); return s.items.some(i => i.kind === 'assistant' && i.text === 'Saw a failing test.') && s; }, 'the turn the event woke');
  const ev = s.items.find(i => i.kind === 'bg' && i.event);
  assert.deepEqual([ev.event, ev.of, ev.name], ['FAIL parser test', 'monitor', 'Watch the tests']);
  assert.ok(s.items.indexOf(ev) < s.items.findIndex(i => i.text === 'Saw a failing test.'), 'the note comes before the reply it caused');
  assert.equal(stepsOf(s).find(x => x.id === 'toolu_mon').events[0].x, 'FAIL parser test');
  assert.equal((await svc.call(`sessions/${id}/task-output?task=task_mon`)).body.text, 'FAIL parser test\n');
  await svc.call(`sessions/${id}/seen`, {});
  // the dev server fails after the turn: a red note, its step ends red, and the session is unread again
  s = await until(async () => { const s = await session(id); return s.run.bg.length === 1 && s.items.some(i => i.kind === 'bg' && i.bad) && s; }, 'the server to fail');
  const dev = stepsOf(s).find(x => x.id === 'toolu_dev');
  assert.deepEqual([dev.state, dev.code], ['bad', 1]);
  await until(async () => (await listed(id)).unread, 'the session to be unread');
  // you write while the monitor still runs: the same Claude Code takes it as a new turn
  const starts = () => readLog(sb).filter(l => l.startsWith('session ')).length;
  const before = starts();
  await until(async () => (await session(id)).run.lingering, 'the woken turn to end');
  // the pool lists this Claude Code as busy while the monitor runs: the session is still Workwood's, not a terminal's.
  // The outside session going idle in the same list shows when the turn's end has had the pool read again.
  const was = fs.readFileSync(sb.agents, 'utf8');
  setLive(sb, [...JSON.parse(was).map(a => ({ ...a, status: 'idle' })), { pid: 2, kind: 'sdk', sessionId: id, name: 'ours', status: 'busy' }]);
  try {
    assert.equal((await svc.call(`sessions/${id}/send`, { text: 'still there?' })).status, 200);
    s = await until(async () => { const s = await session(id); return lastText(s) === 'Echo: still there?' && s.run.lingering && s; }, 'the reply in the same session');
    assert.equal(starts(), before, 'no second Claude Code was started');
    await until(async () => (await listed(sb.sessions.alphaOutside)).locked === false, 'the pool to be read again');
    const l = await listed(id);
    assert.deepEqual([l.locked, l.outside], [false, false]);
  } finally { fs.writeFileSync(sb.agents, was); }
  // stopping the last task closes the session after a moment
  assert.equal((await svc.call(`sessions/${id}/stop-step`, { id: 'toolu_mon' })).status, 200);
  s = await until(async () => { const s = await session(id); return !s.run.lingering && !s.run.bg.length && s; }, 'the session to close');
  assert.equal(stepsOf(s).find(x => x.id === 'toolu_mon').state, 'stop');
  assert.equal((await listed(id)).bg, 0);
  // and the saved history tells the same story
  const { readTranscript } = await import('../service/transcript.mjs');
  const saved = await readTranscript(fileOf(id));
  assert.deepEqual(saved.items.filter(i => i.kind === 'bg').map(i => i.event || i.text), ['FAIL parser test', 'Background command "Start the dev server" failed with exit code 1', 'Monitor "Watch the tests" stopped']);
  assert.deepEqual(stepsOf(saved).filter(x => x.bg).map(x => `${x.id} ${x.state}`), ['toolu_dev bad', 'toolu_mon stop']);
});

test('a message sent while the agent works reaches it: taken into the running turn, or run as the next one', async () => {
  const working = id => until(async () => { const s = await session(id); return s.run?.status === 'working' && s.items.some(i => i.kind === 'tools') && s; }, 'the agent to be working');
  const a = await newSession('please LISTEN while you build');
  await working(a);
  const q = (await svc.call(`sessions/${a}/send`, { text: 'use the blue one' })).body;
  assert.ok(q.ok && q.queued);
  const s1 = await idle(a);
  assert.equal(lastText(s1), 'Heard mid-turn: use the blue one');
  assert.deepEqual(s1.items.filter(i => i.kind === 'user').map(i => i.text), ['please LISTEN while you build', 'use the blue one']);

  const b = await newSession('QUEUE up some work');
  await working(b);
  assert.equal((await svc.call(`sessions/${b}/send`, { text: 'and then this' })).status, 200);
  const s2 = await until(async () => { const s = await session(b); return s.run?.status === 'idle' && /Echo: and then this/.test(lastText(s) || '') && s; }, 'the following turn to end');
  assert.ok(s2.items.some(i => i.kind === 'assistant' && /First part done/.test(i.text)));
  const again = (await svc.call('sessions/' + b)).body;                      // and it reads back the same from the saved history
  assert.deepEqual(again.items.filter(i => i.kind === 'user').map(i => i.text), ['QUEUE up some work', 'and then this']);
});

test('a message sent during /compact is answered in the chat, not left to Claude Code alone', async () => {
  const id = await newSession('hello there');
  await idle(id);
  assert.equal((await svc.call(`sessions/${id}/send`, { text: '/compact' })).status, 200);
  await until(async () => (await session(id)).run?.status === 'working', 'the compact to start');
  assert.ok((await svc.call(`sessions/${id}/send`, { text: 'carry on after' })).body.queued);
  const s = await until(async () => { const x = await session(id); return x.run?.status === 'idle' && /Echo: carry on after/.test(lastText(x) || '') && x; }, 'the message after the compact to be answered here');
  assert.ok(s.items.some(i => i.kind === 'user' && i.text === 'carry on after'));
});

test('the queue: a message waits until the step ends; it can be taken back to change it, or sent now', async () => {
  const id = await newSession('do these STEPS');
  await until(async () => { const s = await session(id); return s.run?.status === 'working' && s.items.some(i => i.kind === 'tools'); }, 'the slow step to start');
  const first = (await svc.call(`sessions/${id}/send`, { text: 'first draft' })).body.queued;
  let s = await session(id);
  assert.deepEqual(s.run.queued.map(q => q.text), ['first draft']);
  assert.ok(!s.items.some(i => i.kind === 'user' && i.text === 'first draft'));      // the agent does not have it yet
  const back = (await svc.call(`sessions/${id}/unqueue`, { ids: [first] })).body.items;
  assert.deepEqual(back.map(m => m.text), ['first draft']);
  assert.deepEqual((await session(id)).run.queued, []);
  assert.deepEqual((await svc.call(`sessions/${id}/unqueue`, { ids: [first] })).body.items, []);   // taken back once only

  const before = readLog(sb).length;
  const now = (await svc.call(`sessions/${id}/send`, { text: 'go faster' })).body.queued;
  assert.equal((await svc.call(`sessions/${id}/now`, { id: now })).status, 200);
  s = await until(async () => { const x = await session(id); return x.run?.status === 'idle' && /Echo: go faster/.test(lastText(x) || '') && x; }, 'the message sent now to be answered');
  assert.deepEqual(s.items.filter(i => i.kind === 'user').map(i => i.text), ['do these STEPS', 'go faster']);
  assert.ok(!s.items.some(i => i.kind === 'assistant' && /Steps done/.test(i.text)));   // the turn did not wait for the step
  const log = readLog(sb).slice(before);
  assert.ok(log.includes('background toolu_slow'));                                  // the step went on in the background,
  assert.ok(!log.includes('interrupted'));                                           // not cut short
  assert.equal((await svc.call(`sessions/${id}/now`, { id: now })).status, 409);
});

test('a step moved to the background: 409 once it is no longer waited on', async () => {
  const id = await newSession('do these STEPS then move one');
  await until(async () => { const s = await session(id); return s.items.some(i => i.kind === 'tools'); }, 'the slow step to start');
  await sleep(150);
  assert.equal((await svc.call(`sessions/${id}/bg-step`, { id: 'toolu_slow' })).status, 200);
  assert.equal((await svc.call(`sessions/${id}/bg-step`, { id: 'toolu_slow' })).status, 409);   // already there
  const s = await until(async () => { const x = await session(id); return /Carried on/.test(lastText(x) || '') && x; }, 'the agent to carry on');
  const st = s.items.filter(i => i.kind === 'tools').flatMap(i => i.tools).find(t => t.id === 'toolu_slow');
  assert.equal(st.state, 'bg');
  await idle(id);
});

test('Send now on a step that cannot go to the background cuts it short, and the same Claude Code answers in view', async () => {
  const id = await newSession('do a HOLD step');
  await until(async () => { const s = await session(id); return s.run?.status === 'working' && s.items.some(i => i.kind === 'tools'); }, 'the long step to start');
  const before = readLog(sb).length;
  // the answer must come over the event stream, as the window gets it, not only be read back from the file later
  const live = new AbortController(), heard = fetch(new URL('/api/events?token=test-token', svc.address), { signal: live.signal }).then(async r => {
    const reader = r.body.getReader(), dec = new TextDecoder(); let buf = '';
    for (;;) { const { value, done } = await reader.read(); if (done) return false; buf += dec.decode(value, { stream: true });
      if (buf.split('\n\n').some(f => f.startsWith('event: item') && f.includes(id) && f.includes('Echo: never mind that'))) return true; }
  }).catch(() => false);
  await sleep(100);
  const now = (await svc.call(`sessions/${id}/send`, { text: 'never mind that' })).body.queued;
  assert.equal((await svc.call(`sessions/${id}/now`, { id: now })).status, 200);
  assert.equal(await Promise.race([heard, sleep(6000).then(() => 'silence')]), true, 'the answer to reach the event stream');
  live.abort();
  const s = await until(async () => { const x = await session(id); return /Echo: never mind that/.test(lastText(x) || '') && x; }, 'the message sent now to be answered');
  const order = s.items.filter(i => i.kind === 'user' || (i.kind === 'note' && i.text === 'Interrupted')).map(i => i.text);
  assert.deepEqual(order, ['do a HOLD step', 'Interrupted', 'never mind that']);
  const log = readLog(sb).slice(before);
  assert.ok(log.includes('background toolu_hold none') || !log.some(l => l.startsWith('background')));
  assert.ok(log.includes('interrupted'));
  assert.equal(log.filter(l => l.startsWith('session ')).length, 0);                  // no second Claude Code for the session
  await idle(id);
});

test('previews: files a command made are offered too, live and when read back; a file it only named is not', async () => {
  const id = await newSession('take a SCREENSHOT');
  const live = await idle(id), names = s => s.work.map(f => f.name).sort();
  assert.deepEqual(names(live), ['home.png', 'report.html']);
  assert.deepEqual(live.items.find(i => i.kind === 'work').files.map(f => f.name).sort(), ['home.png', 'report.html']);
  const base = (await state()).preview;
  assert.equal((await fetch(`${base}/${id}${path.join(sb.projects.alpha, 'shots', 'out', 'home.png')}`)).status, 200);
  const { readTranscript } = await import('../service/transcript.mjs');
  const file = path.join(sb.home, '.claude', 'projects', sb.projects.alpha.replace(/[^A-Za-z0-9]/g, '-'), id + '.jsonl');
  assert.deepEqual(names(await readTranscript(file, 400, sb.projects.alpha)), ['home.png', 'report.html']);
});

test('previews: a command\'s file is found from the folder its shell was in, and early in a long session too', async () => {
  const { readTranscript } = await import('../service/transcript.mjs');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ww-early-')), project = path.join(dir, 'project'), tree = path.join(project, 'trees', 'one');
  fs.mkdirSync(path.join(tree, 'out'), { recursive: true });
  const page = path.join(tree, 'out', 'page.html');
  fs.writeFileSync(page, '<p>hi</p>');
  const t = Date.parse('2026-01-02T10:00:00Z'), at = ms => new Date(t + ms).toISOString();
  fs.utimesSync(page, new Date(t + 1000), new Date(t + 1000));
  // The shell moved into the worktree in a command the transcript does not show; only the line's cwd says so.
  const made = [
    { type: 'assistant', cwd: tree, timestamp: at(0), message: { model: 'claude-opus-5-5', content: [{ type: 'tool_use', id: 't1', name: 'Bash', input: { command: 'node gen.mjs > out/page.html' } }] } },
    { type: 'user', cwd: tree, timestamp: at(1500), message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: 't1', content: '' }] } },
    { type: 'system', subtype: 'turn_duration', durationMs: 2000, timestamp: at(2000) },
  ];
  const padding = n => Array.from({ length: n }, (_, i) => ({ type: 'user', cwd: project, timestamp: at(10000 + i), message: { role: 'user', content: 'x'.repeat(100000) } }));
  const write = (name, lines) => { const f = path.join(dir, name); fs.writeFileSync(f, lines.map(l => JSON.stringify(l)).join('\n') + '\n'); return f; };
  try {
    const short = await readTranscript(write('short.jsonl', made), 400, project);
    assert.deepEqual(short.work.map(f => f.path), [page]);
    const long = await readTranscript(write('long.jsonl', [...made, ...padding(80)]), 400, project);   // 8 MB: the page is before the part that is read
    assert.ok(long.cut && !long.items.some(i => i.kind === 'work'));
    assert.deepEqual(long.work.map(f => f.path), [page]);
    const whole = await readTranscript(path.join(dir, 'long.jsonl'), 400, project, null, true);        // as a session you open: all of it
    assert.ok(!whole.cut && whole.items.some(i => i.kind === 'work') && whole.items.filter(i => i.kind === 'user').length === 80);
    assert.deepEqual(whole.work.map(f => f.path), [page]);
    fs.rmSync(page);
    assert.deepEqual((await readTranscript(path.join(dir, 'long.jsonl'), 400, project)).work, []);   // gone since: left out
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('previews: a named file rewritten later in the turn by a command that does not name it is still offered', async () => {
  const { readTranscript } = await import('../service/transcript.mjs');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ww-again-')), page = path.join(dir, 'mock.html');
  fs.writeFileSync(page, '<p>hi</p>');
  const t = Date.parse('2026-01-02T10:00:00Z'), at = ms => new Date(t + ms).toISOString();
  fs.utimesSync(page, new Date(t + 61000), new Date(t + 61000));   // last written by the second command
  const run = (id, ms, command) => [
    { type: 'assistant', cwd: dir, timestamp: at(ms), message: { model: 'claude-opus-5-5', content: [{ type: 'tool_use', id, name: 'Bash', input: { command } }] } },
    { type: 'user', cwd: dir, timestamp: at(ms + 1500), message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: id, content: '' }] } },
  ];
  const lines = [
    { type: 'user', cwd: dir, timestamp: at(-1000), message: { role: 'user', content: 'make it' } },
    ...run('t1', 0, `python3 gen.py && F=${page} && chrome --screenshot file://$F`),
    ...run('t2', 60000, 'sed -i "" s/a/b/ gen.py && python3 gen.py'),
    { type: 'system', subtype: 'turn_duration', durationMs: 62000, timestamp: at(62000) },
  ];
  const f = path.join(dir, 's.jsonl');
  fs.writeFileSync(f, lines.map(l => JSON.stringify(l)).join('\n') + '\n');
  try {
    const r = await readTranscript(f, 400, dir);
    assert.deepEqual(r.items.find(i => i.kind === 'work')?.files.map(x => x.path), [page]);
    fs.utimesSync(page, new Date(t + 3600e3), new Date(t + 3600e3));   // written after the turn: not this turn's
    assert.deepEqual((await readTranscript(f, 400, dir)).work, []);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('previews: a page a script wrote under a path no command names is offered from what Claude Code saw the command change', async () => {
  const { readTranscript } = await import('../service/transcript.mjs');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ww-diff-')), page = path.join(dir, 'design', 'round9.html'), note = path.join(dir, 'notes.md');
  fs.mkdirSync(path.dirname(page)); fs.writeFileSync(page, '<p>hi</p>'); fs.writeFileSync(note, 'x');
  const t = Date.parse('2026-01-02T10:00:00Z'), at = ms => new Date(t + ms).toISOString();
  const lines = [
    { type: 'user', cwd: dir, timestamp: at(-1000), message: { role: 'user', content: 'draw it' } },
    { type: 'assistant', cwd: dir, timestamp: at(0), message: { model: 'claude-opus-5-5', content: [{ type: 'tool_use', id: 't1', name: 'Bash', input: { command: 'python3 /tmp/gen.py' } }] } },
    { type: 'user', cwd: dir, timestamp: at(1500), toolUseResult: { stdout: '', bashEditDiff: { files: [], moreFiles: 0, changedFiles: [page, note] } },
      message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: 't1', content: '' }] } },
    { type: 'system', subtype: 'turn_duration', durationMs: 2000, timestamp: at(2000) },
  ];
  const padding = Array.from({ length: 80 }, (_, i) => ({ type: 'user', cwd: dir, timestamp: at(10000 + i), message: { role: 'user', content: 'x'.repeat(100000) } }));
  const write = (name, l) => { const f = path.join(dir, name); fs.writeFileSync(f, l.map(x => JSON.stringify(x)).join('\n') + '\n'); return f; };
  try {
    const r = await readTranscript(write('s.jsonl', lines), 400, dir);
    assert.deepEqual(r.items.find(i => i.kind === 'work')?.files.map(x => x.path), [page]);
    assert.deepEqual((await readTranscript(write('long.jsonl', [...lines, ...padding]), 400, dir)).work.map(f => f.path), [page]);   // early in a long session too
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('previews: a picture a script made under a path no command names is offered once the agent opens it', async () => {
  const { readTranscript } = await import('../service/transcript.mjs');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ww-read-')), shot = path.join(dir, 'shots', 'step.png'), old = path.join(dir, 'old.png');
  fs.mkdirSync(path.dirname(shot)); fs.writeFileSync(shot, 'png'); fs.writeFileSync(old, 'png');
  const t = Date.parse('2026-01-02T10:00:00Z'), at = ms => new Date(t + ms).toISOString();
  fs.utimesSync(shot, new Date(t + 1000), new Date(t + 1000));   // written by the smoke script
  fs.utimesSync(old, new Date(t - 3600e3), new Date(t - 3600e3)); // from an hour before: looked at, not made
  const tool = (id, ms, name, input) => [
    { type: 'assistant', cwd: dir, timestamp: at(ms), message: { model: 'claude-opus-5-5', content: [{ type: 'tool_use', id, name, input }] } },
    { type: 'user', cwd: dir, timestamp: at(ms + 1500), message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: id, content: '' }] } },
  ];
  const lines = [
    { type: 'user', cwd: dir, timestamp: at(-1000), message: { role: 'user', content: 'check it' } },
    ...tool('t1', 0, 'Bash', { command: 'node smoke.js' }),
    ...tool('t2', 5000, 'Read', { file_path: shot }),
    ...tool('t3', 6000, 'Read', { file_path: old }),
    { type: 'system', subtype: 'turn_duration', durationMs: 8000, timestamp: at(8000) },
  ];
  const padding = Array.from({ length: 80 }, (_, i) => ({ type: 'user', cwd: dir, timestamp: at(10000 + i), message: { role: 'user', content: 'x'.repeat(100000) } }));
  const write = (name, l) => { const f = path.join(dir, name); fs.writeFileSync(f, l.map(x => JSON.stringify(x)).join('\n') + '\n'); return f; };
  try {
    assert.deepEqual((await readTranscript(write('s.jsonl', lines), 400, dir)).work.map(f => f.path), [shot]);
    assert.deepEqual((await readTranscript(write('long.jsonl', [...lines, ...padding]), 400, dir)).work.map(f => f.path), [shot]);   // early in a long session too
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('show: a file in the project is shown with its spot; words that are there twice are asked about, and what is outside is refused', async () => {
  const { show, spotsOn } = await import('../service/tools.mjs');
  const dir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'ww-show-'))), proj = path.join(dir, 'proj'), away = path.join(dir, 'away');
  fs.mkdirSync(proj); fs.mkdirSync(away);
  fs.writeFileSync(path.join(proj, 'cafe.html'), '<head><title>Book a table</title></head><nav>Menu</nav><a class="btn">Book a table</a><p>Sat 9:00 to 16:00 &amp; <b>more</b>over</p><h2>Book a table</h2><script>"hidden words"</script>');
  fs.writeFileSync(path.join(proj, 'plain.html'), '<p>One line</p>'); fs.writeFileSync(path.join(proj, 'a.png'), 'x'); fs.writeFileSync(path.join(proj, 'a.txt'), 'x'); fs.writeFileSync(path.join(away, 'x.html'), 'x');
  fs.symlinkSync(path.join(away, 'x.html'), path.join(proj, 'link.html'));
  const own = new Set(), at = { bases: () => [proj], from: () => [proj], made: f => own.has(f) }, s = a => show(a, at);
  try {
    assert.deepEqual(s({ file: 'cafe.html' }), { text: 'Shown.' });
    assert.deepEqual(s({ file: path.join(proj, 'cafe.html'), spot: 'sat 9:00  to 16:00 & moreover' }), { text: 'Shown, with the spot marked.' });   // entities, spaces and tags do not matter
    const two = s({ file: 'cafe.html', spot: 'Book a table' });
    assert.equal(two.error, true); assert.match(two.text, /2 times.*`nth`[^]*1\. Menu Book a table Sat[^]*2\. /);   // the title in <head> is not on the page
    assert.equal(s({ file: 'cafe.html', spot: 'Book a table', nth: 2 }).error, undefined);
    assert.match(s({ file: 'cafe.html', spot: 'Book a table', nth: 3 }).text, /no number 3/);
    assert.match(s({ file: 'cafe.html', spot: 'hidden words' }).text, /not in the page's source/);              // a page with a script may still write it
    assert.equal(s({ file: 'plain.html', spot: 'Two lines' }).error, true);
    for (const f of ['gone.html', 'a.txt', '', path.join(away, 'x.html'), 'link.html']) assert.equal(s({ file: f }).error, true, f);
    assert.equal(s({ file: 'a.png', spot: 'x' }).error, true);
    own.add(path.join(away, 'x.html')); assert.equal(s({ file: path.join(away, 'x.html') }).error, undefined);   // the session made it
    assert.equal(spotsOn('', 'x').length, 0);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('previews: a picture is for what the agent showed or wrote into the project; the rest is only listed, and a refused one is neither', async () => {
  const { Builder } = await import('../service/transcript.mjs');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ww-pics-')), proj = path.join(dir, 'proj'), tmp = path.join(dir, 'scratch'); fs.mkdirSync(proj); fs.mkdirSync(tmp);
  const f = (d, n) => { const p = path.join(d, n); fs.writeFileSync(p, 'x'); return p; };
  const wrote = f(proj, 'page.html'), scratch = f(tmp, 'try.html'), shown = f(tmp, 'final.html'), other = f(tmp, 'other.html'), shot = f(proj, 'shot.png');
  const use = (id, name, input) => ({ type: 'tool_use', id, name, input }), done = (id, bad) => ({ type: 'tool_result', tool_use_id: id, content: 'x', ...(bad ? { is_error: true } : {}) });
  try {
    const b = new Builder(0, proj); b.user('make it', new Date().toISOString());
    b.assistant({ content: [use('w1', 'Write', { file_path: wrote, content: '' }), use('w2', 'Write', { file_path: scratch, content: '' }), use('c1', 'Bash', { command: 'node shoot.mjs shot.png' }),
      use('s1', 'mcp__workwood__show', { file: shown, spot: 'Hello', nth: 2, note: 'New' }), use('s2', 'mcp__workwood__show', { file: other })] }, new Date().toISOString());
    b.results([done('w1'), done('w2'), done('c1'), done('s1'), done('s2', true)], new Date().toISOString()); b.toolsDone(new Date().toISOString());
    const items = b.done(1000, new Date().toISOString()), files = items.find(i => i.kind === 'work').files;
    assert.deepEqual(files.map(x => [x.name, !!x.pic]), [['final.html', true], ['page.html', true], ['try.html', false], ['shot.png', false]]);
    assert.deepEqual(files[0].spots, [{ text: 'Hello', nth: 2, note: 'New' }]);
    assert.deepEqual(b.items.filter(i => i.kind === 'tools').flatMap(i => i.tools).length, 3);   // showing is not a step
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('what a turn took of the 5 hours: the reading before it against the one after, unless the window began anew', async () => {
  const { costOf } = await import('../service/costs.mjs'), r = 1_800_000_000;
  assert.deepEqual(costOf({ h5: 31, r5: r, at: 1 }, { h5: 34, r5: r + 30, at: 2 }), { h5: 3, r5: r + 30 });
  assert.deepEqual(costOf({ h5: 31, r5: r, at: 1 }, { h5: 31, r5: r, at: 2 }, true), { h5: 0, r5: r, shared: true });
  assert.equal(costOf({ h5: 90, r5: r, at: 1 }, { h5: 2, r5: r + 18000, at: 2 }), null);
  assert.equal(costOf({ h5: 31, r5: r, at: 1 }, { h5: 34, r5: r, at: 1 }), null);      // no newer reading
  assert.equal(costOf(null, { h5: 34, r5: r, at: 2 }), null);
  // a whole turn: the message that began it keeps its cost, over a restart too
  await sleep(1700); await until(async () => (await state()).profiles.every(p => !p.reading), 'the readings before');   // the turn before this test is read 1.5 s after it ended
  sb.usage.live = [37, 41];
  try {
    const id = await newSession('what does this cost'); await idle(id);
    const s = await until(async () => { const x = await session(id); return Object.keys(x.costs || {}).length && x; }, 'the cost of the turn', 9000);
    assert.equal(s.costs[s.items.find(i => i.kind === 'user').uid].h5, 3);
    await until(() => /"h5":3/.test(fs.readFileSync(path.join(sb.home, '.cache', 'workwood', 'costs.json'), 'utf8')), 'the cost on disk');
  } finally { sb.usage.live = [34, 41]; await svc.call('limits/refresh', { profile: 'live' }); await until(async () => (await state()).profiles.find(p => p.name === 'live').h5 === 34, 'the old reading back'); }
});

test('previews: files the agent wrote are listed, and served with their neighbours but nothing else', async () => {
  const id = await newSession('build a MOCKUP'), dir = path.join(sb.projects.alpha, 'mockups');
  const s = await idle(id);
  const card = s.items.find(i => i.kind === 'work');
  assert.deepEqual(card.files.map(f => [f.name, f.kind]), [['light.html', 'page'], ['dark.html', 'page'], ['shot.png', 'image']]); // the stylesheet is not something to show
  assert.ok(s.items.indexOf(card) > s.items.findIndex(i => i.kind === 'assistant' && /Both directions/.test(i.text))); // below the reply that presents them
  assert.deepEqual(s.work.map(f => f.name), ['light.html', 'dark.html', 'shot.png']);
  const base = (await state()).preview, get = (p, headers) => fetch(`${base}/${id}${p}`, { headers });
  assert.ok(new URL(base).port !== new URL(svc.address).port); // a different site from the app
  const page = await get(dir + '/light.html?v=1');
  assert.equal(page.status, 200); assert.match(page.headers.get('content-type'), /text\/html/); assert.match(await page.text(), /Light direction/);
  const css = await get(dir + '/style.css'); assert.equal(css.status, 200); assert.match(css.headers.get('content-type'), /text\/css/);
  const part = await get(dir + '/shot.png', { range: 'bytes=0-7' });
  assert.equal(part.status, 206); assert.equal((await part.arrayBuffer()).byteLength, 8);
  fs.writeFileSync(path.join(sb.projects.alpha, '.env'), 'SECRET=1'); fs.writeFileSync(path.join(sb.projects.beta, 'notes.html'), 'beta');
  fs.symlinkSync(path.join(sb.home, '.claude.json'), path.join(dir, 'link.json'));
  for (const p of [sb.projects.alpha + '/.env', sb.projects.beta + '/notes.html', sb.home + '/.claude/.credentials.json', dir + '/link.json', dir + '/../../beta/notes.html', '/etc/passwd'])
    assert.notEqual((await get(p)).status, 200, p);
  assert.equal((await fetch(`${base.replace(/[^/]+$/, 'wrong-key')}/${id}${dir}/light.html`)).status, 403);
  assert.equal((await fetch(new URL(`/${base.split('/').pop()}/${id}${dir}/light.html`, svc.address))).status, 404); // not from the app's own address
  // after the turn the same cards come from the saved history; a deleted file drops out
  fs.rmSync(path.join(dir, 'dark.html'));
  await svc.call(`sessions/${id}/send`, { text: 'and now?' }); const later = await idle(id);
  assert.deepEqual(later.items.find(i => i.kind === 'work').files.map(f => f.name), ['light.html', 'shot.png']);
  assert.deepEqual(later.work.map(f => f.name), ['light.html', 'shot.png']);
});

test('previews: a path an answer names is found from the project or as written, and only that file is shown until you click it', async () => {
  const id = await newSession('build a MOCKUP');
  await idle(id);
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'ww-named-')), shot = path.join(out, 'r.png'), near = path.join(out, 'near.css');
  fs.writeFileSync(shot, 'png'); fs.writeFileSync(near, 'b{}'); fs.writeFileSync(path.join(out, 'notes.json'), '{}');
  fs.mkdirSync(path.join(sb.home, 'pics'), { recursive: true }); fs.writeFileSync(path.join(sb.home, 'pics', 'a.webp'), 'w');
  const base = (await state()).preview, get = p => fetch(`${base}/${id}${p}`), ask = (p, open) => svc.call(`sessions/${id}/file?path=${encodeURIComponent(p)}${open ? '&open=1' : ''}`);
  try {
    assert.equal((await get(shot)).status, 403);   // not before you point at it
    const r = await ask(shot);
    assert.equal(r.status, 200); assert.deepEqual([r.body.path, r.body.kind], [shot, 'image']);
    assert.equal((await get(shot)).status, 200);
    assert.equal((await get(near)).status, 403);   // its neighbours wait for a click
    assert.equal((await ask(shot, true)).status, 200);
    assert.equal((await get(near)).status, 200);
    assert.equal((await ask('mockups/light.html')).body.path, path.join(sb.projects.alpha, 'mockups', 'light.html'));   // from the project
    assert.equal((await ask('~/pics/a.webp')).body.path, path.join(sb.home, 'pics', 'a.webp'));
    for (const p of [path.join(out, 'gone.png'), path.join(out, 'notes.json'), '/etc/passwd', '', 'mockups/'])
      assert.equal((await ask(p)).status, 404, p);
  } finally { fs.rmSync(out, { recursive: true, force: true }); }
});

test('previews: a path an answer names is found from the top of the worktree the session works in, and from the folders between', async () => {
  const main = sb.projects.beta, wt = path.join(main, '.claude', 'worktrees', 'named-paths'), genv = { ...process.env, HOME: sb.home, GIT_CONFIG_NOSYSTEM: '1' };
  execFileSync('git', ['-C', main, 'worktree', 'add', '-q', '-b', 'named-paths', wt], { env: genv, stdio: 'ignore' });
  const fb = path.join(wt, '.scratch', 'fb'), deep = path.join(fb, 'mockups');
  fs.mkdirSync(deep, { recursive: true }); fs.mkdirSync(path.join(fb, 'stills'));
  fs.writeFileSync(path.join(deep, 'page.html'), '<p>x</p>'); fs.writeFileSync(path.join(fb, 'stills', 'a.png'), 'png'); fs.writeFileSync(path.join(main, 'only-main.html'), 'm');
  // filed under the main checkout, the shell last in a subfolder of the worktree
  const id = addSession(sb, 'beta', 'other', 'make a mockup in the worktree', 'ok', 5);
  const file = path.join(sb.home, '.claude', 'projects', main.replace(/[^A-Za-z0-9]/g, '-'), id + '.jsonl');
  fs.appendFileSync(file, JSON.stringify({ type: 'assistant', cwd: deep, sessionId: id, isSidechain: false, message: { role: 'assistant', content: [{ type: 'text', text: 'done' }] } }) + '\n');
  const ask = p => svc.call(`sessions/${id}/file?path=${encodeURIComponent(p)}`);
  try {
    await until(() => listed(id), 'the session', 15000);
    assert.equal((await ask('.scratch/fb/mockups/page.html')).body.path, path.join(deep, 'page.html'));   // from the worktree's top
    assert.equal((await ask('stills/a.png')).body.path, path.join(fb, 'stills', 'a.png'));                 // from a folder between
    assert.equal((await ask('page.html')).body.path, path.join(deep, 'page.html'));                         // from where the shell is
    assert.equal((await ask('only-main.html')).body.path, path.join(main, 'only-main.html'));               // and the folder it is filed under
    const r = await svc.call(`sessions/${id}/paths`, { paths: ['.scratch/fb/stills', 'gone.html'] });
    assert.deepEqual(r.body, { '.scratch/fb/stills': { path: path.join(fb, 'stills'), dir: true }, 'gone.html': null });
  } finally {
    execFileSync('git', ['-C', main, 'worktree', 'remove', '--force', wt], { env: genv, stdio: 'ignore' });
    fs.rmSync(path.join(main, 'only-main.html'), { force: true });
  }
});

test('worktrees: a session goes on in the worktree its agent moved into, at its top, in the transcript it has; back home once the worktree is gone', async () => {
  const main = sb.projects.beta, wt = path.join(main, '.claude', 'worktrees', 'goes-on'), genv = { ...process.env, HOME: sb.home, GIT_CONFIG_NOSYSTEM: '1' };
  execFileSync('git', ['-C', main, 'worktree', 'add', '-q', '-b', 'goes-on', wt], { env: genv, stdio: 'ignore' });
  fs.mkdirSync(path.join(wt, '.scratch', 'deep'), { recursive: true });
  const id = addSession(sb, 'beta', 'other', 'work in a worktree', 'ok', 5);
  const filed = path.join(sb.home, '.claude', 'projects', main.replace(/[^A-Za-z0-9]/g, '-'), id + '.jsonl');
  fs.appendFileSync(filed, JSON.stringify({ type: 'assistant', cwd: path.join(wt, '.scratch', 'deep'), sessionId: id, isSidechain: false, message: { role: 'assistant', content: [{ type: 'text', text: 'moved' }] } }) + '\n');
  const started = () => readLog(sb).filter(l => l.startsWith(`folder ${id} `)).map(l => l.slice(`folder ${id} `.length));
  try {
    await until(() => listed(id), 'the session', 15000);
    assert.equal((await svc.call(`sessions/${id}/send`, { text: 'go on' })).status, 200); await idle(id);
    assert.deepEqual(started(), [fs.realpathSync(wt)]);   // the worktree's top, not the main checkout nor the subfolder
    assert.match(fs.readFileSync(filed, 'utf8'), /go on/);  // the transcript it has, filed under the main checkout
    assert.equal((await svc.call(`sessions/${id}/send`, { text: 'and again' })).status, 200); await idle(id);
    assert.deepEqual(started(), [fs.realpathSync(wt), fs.realpathSync(wt)]);
  } finally { execFileSync('git', ['-C', main, 'worktree', 'remove', '--force', wt], { env: genv, stdio: 'ignore' }); }
  // the worktree removed: it goes on where it is filed
  assert.equal((await svc.call(`sessions/${id}/send`, { text: 'after the merge' })).status, 200); await idle(id);
  assert.equal(started().at(-1), fs.realpathSync(main));
});

test('previews: cards are there by the time the agent asks about them', async () => {
  const id = await newSession('a MOCKUP then ASK');
  await pending(id);
  assert.equal((await session(id)).items.filter(i => i.kind === 'work').length, 1);
  await svc.call(`sessions/${id}/stop`, {}); await idle(id);
});

test('a session reports the model and effort it last ran on, and the context window that model has', async () => {
  const s = await session(sb.sessions.betaFable);
  assert.equal(s.model, 'claude-fable-5-2'); assert.equal(s.effort, 'xhigh');
  assert.deepEqual({ used: s.context.used, window: s.context.window }, { used: 42000, window: 1000000 });
  assert.ok(s.context.at > 0, 'the time of the last reply, for the cache');
  const plain = await session(sb.sessions.betaOther);
  assert.equal(plain.model, 'claude-test'); assert.equal(plain.effort, null); assert.equal(plain.context.window, 200000);
});

test('defaults come from Claude Code settings, the project\'s over the profile\'s; a new session there starts on its last session\'s', async () => {
  const all = cwd => svc.call(`defaults?cwd=${encodeURIComponent(cwd)}&profile=live`).then(r => r.body);
  const q = async cwd => { const { model, effort, mode } = await all(cwd); return { model, effort, mode }; };
  let d = await all(sb.projects.beta);
  assert.deepEqual([d.model, d.effort, d.mode, d.follows, d.modelFrom, d.effortFrom], ['claude-sonnet-5-5', 'high', null, 'sonnet', 'profile', 'profile']);   // "sonnet": the newest Sonnet
  const last = await session(d.last.sessionId);   // the project's most recent session, and what it last ran on
  assert.equal(d.last.model, last.model); assert.equal(d.last.effort, last.effort);
  const dir = path.join(sb.home, 'workspace', 'epsilon', '.claude'); fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'settings.json'), JSON.stringify({ model: 'opus[1m]', effortLevel: 'low' }));
  fs.writeFileSync(path.join(dir, 'settings.local.json'), JSON.stringify({ effortLevel: 'max', permissions: { defaultMode: 'acceptEdits' } }));
  assert.deepEqual(await q(path.dirname(dir)), { model: 'claude-opus-5-5', effort: 'max', mode: 'acceptEdits' });   // [1m]: a Claude 5 model has a million anyway
  d = await all(path.dirname(dir));
  assert.deepEqual([d.follows, d.modelFrom, d.effortFrom, d.last], ['opus', 'project', 'project', null]);
  fs.writeFileSync(path.join(dir, 'settings.local.json'), JSON.stringify({ model: 'claude-sonnet-4-5[1m]' }));
  d = await all(path.dirname(dir));
  assert.deepEqual([d.model, d.follows], ['claude-sonnet-4-5[1m]', null]);   // an older one only has it so; a full id is pinned
  fs.writeFileSync(path.join(dir, 'settings.local.json'), JSON.stringify({ effortLevel: 'max', permissions: { defaultMode: 'acceptEdits' } }));
  const { model, effort, mode } = (await session(sb.sessions.betaFable)).defaults;
  assert.deepEqual({ model, effort, mode }, { model: 'claude-sonnet-5-5', effort: 'high', mode: null });
});

test('permission mode: chosen for a new session, changed mid-turn, kept for the next turn, and read back from the history', async () => {
  const id = await newSession('MODEWAIT please', 'live', { mode: 'plan' });
  assert.ok(readLog(sb).some(l => l.includes('mode=plan')), readLog(sb).join('|'));
  await until(async () => (await session(id)).run?.mode === 'plan', 'the run to report plan');
  assert.deepEqual((await svc.call(`sessions/${id}/mode`, { mode: 'auto' })).body, { live: true });
  const s = await idle(id);
  assert.equal(lastText(s), 'Mode now: auto'); assert.equal(s.mode, 'auto');
  const before = readLog(sb).length;
  await svc.call(`sessions/${id}/send`, { text: 'again' }); await until(async () => lastText(await session(id)) === 'Echo: again', 'the next reply');
  assert.ok(readLog(sb).slice(before).some(l => l.includes(`resume=${id}`) && l.includes('mode=auto')), readLog(sb).slice(before).join('|'));
  // a session not open in Workwood shows the mode its history last recorded
  assert.equal((await session(sb.sessions.betaOther)).mode, null);
});

test('permission mode: Bypass only once turned on in Settings; "make this my default" writes the profile\'s own setting', async () => {
  assert.equal((await svc.call('sessions', { cwd: sb.projects.alpha, profile: 'live', text: 'hi', mode: 'bypassPermissions' })).status, 400);
  assert.equal((await svc.call('sessions', { cwd: sb.projects.alpha, profile: 'live', text: 'hi', mode: 'dontAsk' })).status, 400);
  assert.equal((await svc.call('default-mode', { profile: 'other', mode: 'bypassPermissions' })).status, 400);
  await svc.call('settings', { bypass: true });
  try {
    const id = await newSession('yolo', 'live', { mode: 'bypassPermissions' }); await idle(id);
    assert.ok(readLog(sb).some(l => l.includes('mode=bypassPermissions')));
  } finally { await svc.call('settings', { bypass: false }); }
  const file = path.join(sb.home, '.claude-profiles', 'other', 'settings.json'), had = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : null;
  try {
    if (had == null) fs.writeFileSync(file, JSON.stringify({ model: 'haiku', permissions: { allow: ['Bash(ls)'] } }));
    assert.equal((await svc.call('default-mode', { profile: 'other', mode: 'auto' })).status, 200);
    const s = JSON.parse(fs.readFileSync(file, 'utf8'));
    assert.equal(s.permissions.defaultMode, 'auto'); assert.ok(s.permissions.allow?.length || had != null);
    assert.equal((await svc.call(`defaults?cwd=${encodeURIComponent(sb.projects.alpha)}&profile=other`)).body.mode, 'auto');
  } finally { if (had == null) fs.rmSync(file, { force: true }); else fs.writeFileSync(file, had); }
});

test('a profile\'s own model, effort and permission mode: set, cleared, checked, and a broken settings.json reported', async () => {
  const file = path.join(sb.home, '.claude-profiles', 'other', 'settings.json'), had = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : null;
  try {
    fs.writeFileSync(file, JSON.stringify({ permissions: { allow: ['Bash(ls)'] }, theme: 'dark' }));
    let r = await svc.call('profiles/other/defaults', { model: 'claude-opus-5-5', effort: 'high', mode: 'plan' });
    assert.equal(r.status, 200); assert.deepEqual([r.body.model, r.body.effort, r.body.mode, r.body.follows], ['claude-opus-5-5', 'high', 'plan', null]);   // a full id: pinned
    let s = JSON.parse(fs.readFileSync(file, 'utf8'));
    assert.equal(s.model, 'claude-opus-5-5'); assert.equal(s.effortLevel, 'high'); assert.equal(s.permissions.defaultMode, 'plan');
    assert.deepEqual(s.permissions.allow, ['Bash(ls)']); assert.equal(s.theme, 'dark');
    r = await svc.call('profiles/other/defaults', { effort: '' });          // only the key given changes
    s = JSON.parse(fs.readFileSync(file, 'utf8'));
    assert.equal(s.effortLevel, undefined); assert.equal(s.model, 'claude-opus-5-5'); assert.equal(r.body.effort, null);
    r = await svc.call('profiles/other/defaults', { model: 'opus' });   // a family's alias: always its newest
    assert.equal(r.status, 200); assert.equal(JSON.parse(fs.readFileSync(file, 'utf8')).model, 'opus');
    assert.deepEqual([r.body.model, r.body.follows], ['claude-opus-5-5', 'opus']);
    assert.equal((await svc.call('profiles/other/defaults', { model: 'gpt-9' })).status, 400);
    assert.equal((await svc.call('profiles/other/defaults', { effort: 'huge' })).status, 400);
    assert.equal((await svc.call('profiles/other/defaults', { mode: 'bypassPermissions' })).status, 400);
    assert.equal((await svc.call('profiles/nobody/defaults', { mode: 'plan' })).status, 404);
    fs.writeFileSync(file, '{ not json');
    assert.equal((await svc.call('defaults?profile=other')).body.bad, file);
    assert.equal((await svc.call('profiles/other/defaults', { mode: 'plan' })).status, 500);
    assert.equal(fs.readFileSync(file, 'utf8'), '{ not json');             // a file it cannot read is left alone
  } finally { if (had == null) fs.rmSync(file, { force: true }); else fs.writeFileSync(file, had); }
});

test('profiles carry their account email and organisation', async () => {
  const s = await state();
  assert.ok(s.profiles.every(p => typeof p.email === 'string' && typeof p.org === 'string'));
  assert.ok(s.profiles.some(p => p.email));
});

const fileOf = id => path.join(sb.home, '.claude', 'projects', sb.projects.alpha.replace(/[^A-Za-z0-9]/g, '-'), id + '.jsonl');
const listed = async id => (await state()).sessions.find(x => x.id === id);

test('rename: the name is saved the way Claude Code saves it, and survives a re-read', async () => {
  const id = await newSession('hello'); await idle(id);
  const before = fs.statSync(fileOf(id)).mtimeMs;
  assert.equal((await svc.call(`sessions/${id}/rename`, { title: '   ' })).status, 400);
  assert.equal((await svc.call(`sessions/${id}/rename`, { title: '  Parser  "clean-up"\n notes ' })).status, 200);
  assert.equal((await listed(id)).title, 'Parser "clean-up" notes');
  const last = JSON.parse(fs.readFileSync(fileOf(id), 'utf8').trim().split('\n').pop());
  assert.deepEqual(last, { type: 'custom-title', customTitle: 'Parser "clean-up" notes', sessionId: id });
  assert.ok(Math.abs(fs.statSync(fileOf(id)).mtimeMs - before) < 5, 'renaming must not move the session to the top');
  await svc.call(`sessions/${id}/send`, { text: 'again' }); await idle(id); await sleep(2500); // the pool is re-read after a turn
  assert.equal((await listed(id)).title, 'Parser "clean-up" notes');
});

test('done: takes a session out of the inbox in Workwood only, remembers it, and new work brings it back', async () => {
  const id = sb.sessions.betaOther, kept = () => JSON.parse(fs.readFileSync(path.join(sb.home, '.config', 'workwood', 'state.json'), 'utf8'));
  assert.equal((await listed(id)).done, false);
  assert.equal((await svc.call(`sessions/${id}/done`, {})).status, 200);
  assert.equal((await listed(id)).done, true);
  const handedOff = () => Object.values(kept().chains || {});   // sessions handed off leave the inbox as done too
  assert.deepEqual(Object.keys(kept().done).filter(x => !handedOff().includes(x)), [id]);
  assert.equal((await session(id)).items[0].text, 'Add a beta changelog'); // still readable
  await svc.call(`sessions/${id}/done`, { on: false });
  assert.equal((await listed(id)).done, false);
  assert.deepEqual(Object.keys(kept().done).filter(x => !handedOff().includes(x)), []);
  await svc.call(`sessions/${id}/done`, {});                              // a message in a done session reopens it
  await svc.call(`sessions/${id}/send`, { text: 'one more thing' }); await idle(id);
  assert.equal((await listed(id)).done, false);
});

test('stop: stopping a turn stops only its step; work in the background goes on, and can be stopped on its own', async () => {
  const id = await newSession('run BGHOLD work');
  await until(async () => { const s = await session(id); return s.run?.status === 'working' && s.run.bg.length === 2 && JSON.stringify(s.items).includes('make all') && s; }, 'the long step, with the server in the background');
  await svc.call(`sessions/${id}/stop`, {});
  const s = await until(async () => { const s = await session(id); return s.run?.status === 'idle' && s; }, 'the turn to stop');
  assert.equal(s.run.lingering, true);                                          // Claude Code stays open for the server
  assert.equal(s.run.bg.length, 2);
  assert.equal(s.items.filter(x => x.kind === 'note' && x.text === 'Interrupted').length, 1);
  assert.equal((await svc.call(`sessions/${id}/stop-step`, { id: 'toolu_bh' })).status, 200);
  await until(async () => (await session(id)).run.bg.length === 1, 'the server to stop, the watcher running on');
  assert.equal((await session(id)).run.lingering, true);
  await svc.call(`sessions/${id}/stop`, { all: true });                          // the turn over: stops only what is left
  await until(async () => !(await session(id)).run.lingering, 'the session to close once all is stopped');
  assert.equal((await session(id)).items.filter(x => x.kind === 'note' && x.text === 'Interrupted').length, 1);
});

test('stop: stopping with all stops the turn and what the agent left running in the background', async () => {
  const id = await newSession('run BGHOLD work');
  await until(async () => { const s = await session(id); return s.run?.status === 'working' && s.run.bg.length === 2 && JSON.stringify(s.items).includes('make all') && s; }, 'the long step, with two tasks in the background');
  await svc.call(`sessions/${id}/stop`, { all: true });
  const s = await until(async () => { const s = await session(id); return s.run?.status === 'idle' && !s.run.lingering && s; }, 'the turn and its background work to stop');
  assert.equal(s.run.bg.length, 0);
  assert.equal(s.items.filter(x => x.kind === 'note' && x.text === 'Interrupted').length, 1);
});

test('done: work left running keeps a session in the inbox until you mark it done; handed off, it counts on the thread\'s newest session', async () => {
  const id = await newSession('start QUIETBG work');
  await until(async () => { const s = await session(id); return s.run?.lingering && s.run.bg.length === 1; }, 'the server left running');
  await svc.call(`sessions/${id}/seen`, {});
  assert.deepEqual([(await listed(id)).done, (await listed(id)).bg], [false, 1]);
  await svc.call(`sessions/${id}/done`, {});
  assert.deepEqual([(await listed(id)).done, (await listed(id)).bg], [true, 1]);   // marked done, it leaves though the server runs
  await svc.call(`sessions/${id}/done`, { on: false });
  assert.equal((await listed(id)).done, false);
  assert.equal((await svc.call(`sessions/${id}/handoff`, { model: 'haiku', effort: 'low' })).status, 200);
  await until(async () => (await session(id)).thread?.waiting, 'the recap to wait');
  await svc.call(`sessions/${id}/send`, { text: 'go on' });
  const next = await until(async () => (await state()).sessions.find(s => s.thread === 2 && s.bg === 1)?.id, 'the new session of the thread, counting the old one\'s server');
  await idle(next); await svc.call(`sessions/${next}/seen`, {});
  assert.deepEqual([(await listed(id)).done, (await listed(id)).bg], [true, 0]);   // handed off, it leaves though its server runs
  assert.deepEqual([(await listed(next)).done, (await listed(next)).bg], [false, 1]);   // the old session's server counts here, once
  assert.equal((await svc.call(`sessions/${id}/stop-step`, { id: 'toolu_q' })).status, 200);
  await until(async () => !(await session(id)).run.lingering, 'the old session to close');
  assert.equal((await listed(next)).bg, 0);
  await svc.call(`sessions/${next}/done`, {});
});

test('inbox: a finished turn is unread until seen; untouched sessions clear themselves; outside sessions show only while they run', async () => {
  const id = await newSession('read me later'); await idle(id);
  await until(async () => (await listed(id)).unread, 'the unread mark');
  await svc.call(`sessions/${id}/seen`, {});
  assert.equal((await listed(id)).unread, false);
  assert.equal((await listed(sb.sessions.alphaOld)).done, true);           // eight days untouched
  assert.equal((await svc.call('settings', { doneDays: 0 })).body.doneDays, 0);
  assert.equal((await listed(sb.sessions.alphaOld)).done, false);          // never clear
  assert.equal((await svc.call('settings', { doneDays: 7 })).body.doneDays, 7);
  assert.equal((await listed(sb.sessions.alphaOutside)).done, false);      // busy in a terminal
  const quiet = addSession(sb, 'beta', 'other', 'Made in a terminal, now idle', 'ok', 30);
  await svc.call(`sessions/${id}/send`, { text: 'nudge a refresh' }); await idle(id);
  assert.equal((await until(() => listed(quiet), 'the new session', 15000)).done, true);
});

test('worktrees: a session in a worktree belongs to its project, and reports the worktree and branch it is in', async () => {
  const wt = path.join(sb.home, 'workspace', 'beta-login-fix');
  execFileSync('git', ['-C', sb.projects.beta, '-c', 'user.name=Test', '-c', 'user.email=test@example.invalid', 'worktree', 'add', '-q', '-b', 'login-fix', wt], { env: { ...process.env, HOME: sb.home, GIT_CONFIG_NOSYSTEM: '1' }, stdio: 'ignore' });
  sb.projects.betaWt = wt;
  const id = addSession(sb, 'betaWt', 'other', 'Fix the login in a worktree', 'ok', 20);
  await idle(await newSession('nudge a refresh'));
  const s = await until(() => listed(id), 'the worktree session', 15000);
  assert.deepEqual([s.project, s.root], ['beta', sb.projects.beta]);
  assert.deepEqual((await session(id)).place, { cwd: wt, top: wt, project: 'beta', worktree: 'beta-login-fix', branch: 'login-fix', repo: null });
  assert.deepEqual((await session(sb.sessions.betaOther)).place, { cwd: sb.projects.beta, top: sb.projects.beta, project: 'beta', worktree: null, branch: 'main', repo: null });

  // VS Code opens where the work is: the worktree's own folder, not the project it was made from
  assert.equal((await svc.call('open-editor', { sessionId: id })).status, 200);
  await until(() => readLog(sb).includes(`code ${wt}`), 'VS Code in the worktree');
  assert.equal((await svc.call('open-editor', { sessionId: sb.sessions.betaOther })).status, 200);
  await until(() => readLog(sb).includes(`code ${sb.projects.beta}`), 'VS Code in the project');
  // a `code` that fails says so, rather than the button doing nothing
  const stub = path.join(sb.bin, 'code'), kept = fs.readFileSync(stub, 'utf8');
  fs.writeFileSync(stub, '#!/usr/bin/env bash\nexit 3\n');
  try {
    const r = await svc.call('open-editor', { sessionId: sb.sessions.betaOther });
    assert.equal(r.status, 500);
    assert.match(r.body.error, /VS Code could not be opened/);
  } finally { fs.writeFileSync(stub, kept); }
});

test('servers: found in a worktree whoever started them, started from its Procfile on ports of its own, by the window or the agent', async () => {
  // where Claude Code makes them: inside the checkout, which is a server's folder too but not this one's
  const wt = path.join(sb.projects.beta, '.claude', 'worktrees', 'beta-serve'), genv = { ...process.env, HOME: sb.home, GIT_CONFIG_NOSYSTEM: '1' };
  fs.appendFileSync(path.join(sb.projects.beta, '.git', 'info', 'exclude'), '.claude/\n');
  execFileSync('git', ['-C', sb.projects.beta, 'worktree', 'add', '-q', '-b', 'serve-test', wt], { env: genv, stdio: 'ignore' });
  fs.writeFileSync(path.join(wt, 'Procfile.dev'), 'web: python3 -m http.server $PORT --bind 127.0.0.1\nworker: sleep 600\n');
  fs.mkdirSync(path.join(wt, '.workwood'));
  fs.writeFileSync(path.join(wt, '.workwood', 'servers.json'), '{\n  // made for each worktree\n  "setup": "echo $WORKWOOD_WORKTREE $WORKWOOD_BRANCH $PORT > .setup-ran",\n  "teardown": "echo $WORKWOOD_WORKTREE > ../teardown-ran"\n}\n');
  sb.projects.betaServe = wt;
  const id = addSession(sb, 'betaServe', 'live', 'Serve the site', 'ok', 5);
  await idle(await newSession('nudge a refresh'));
  await until(() => listed(id), 'the worktree session', 15000);
  assert.equal((await session(id)).place.top, wt);   // a window shows it: Workwood looks there
  const here = async () => (await state()).servers?.[wt];
  const conf = (await until(here, 'the folder looked at')).conf;
  assert.deepEqual([conf.file, conf.names, conf.open, conf.setup, conf.done], ['Procfile.dev', ['web', 'worker'], 'web', true, false]);
  const pids = [];
  try {
    // Start: the setup first, once, then each line on the worktree's own ports
    assert.equal((await svc.call('servers/start', { top: wt })).status, 200);
    assert.equal(fs.readFileSync(path.join(wt, '.setup-ran'), 'utf8').trim(), 'beta-serve serve-test 4700');
    let web = await until(async () => (await here()).list.find(x => x.name === 'web' && x.ports.includes(4700)), 'web on its port', 15000);
    assert.equal(web.who, 'workwood');
    await until(async () => (await here()).list.find(x => x.name === 'worker'), 'the worker');
    assert.equal((await here()).conf.done, true);
    assert.equal((await fetch('http://127.0.0.1:4700/')).status, 200);
    await until(async () => /GET \/ HTTP/.test((await svc.call(`servers/output?top=${encodeURIComponent(wt)}&id=${web.id}`)).body.text), 'what it printed');
    // started again, on the same port; the setup is not run twice
    fs.rmSync(path.join(wt, '.setup-ran'));
    assert.equal((await svc.call('servers/restart', { top: wt, id: web.id })).status, 200);
    web = await until(async () => (await here()).list.find(x => x.name === 'web' && x.ports.includes(4700)), 'web again', 15000);
    assert.equal(fs.existsSync(path.join(wt, '.setup-ran')), false);
    assert.equal((await svc.call('servers/start', { top: wt, names: ['db'] })).status, 409);

    // one started outside Workwood, in the worktree, is found too, and stopped as a group
    const { spawn } = await import('node:child_process');
    const mine = spawn('/bin/sh', ['-c', 'python3 -m http.server 4709 --bind 127.0.0.1; true'], { cwd: wt, detached: true, stdio: 'ignore' }); mine.unref(); pids.push(mine.pid);
    const yours = await until(async () => (await here()).list.find(x => x.who === 'you' && x.ports.includes(4709)), 'the one started outside', 15000);
    assert.equal(yours.pid, mine.pid);
    assert.equal((await svc.call('servers/stop', { top: wt, id: yours.id })).status, 200);
    await until(async () => !(await here()).list.some(x => x.who === 'you'), 'it to stop');
    assert.throws(() => process.kill(mine.pid, 0));

    // the agent is told how, and `workwood serve` answers it from the folder it runs in
    const turn = async text => { assert.equal((await svc.call(`sessions/${id}/send`, { text })).status, 200); return lastText(await idle(id)); };
    assert.match(await turn('SERVE serve --status'), /^Served \(0\): web: http:\/\/localhost:4700 \(started by Workwood/m);
    assert.match(readLog(sb).join('\n'), /^This project lists its servers for Workwood \(web, worker, in Procfile\.dev\)\. .*start them with `workwood serve`/m);
    assert.match(await turn('SERVE serve --stop worker'), /Stopped worker\./);
    await until(async () => !(await here()).list.some(x => x.name === 'worker'), 'the worker to stop');
    assert.match(await turn('SERVE serve worker'), /^Served \(0\): worker: running/m);
    assert.deepEqual([(await listed(id)).srv, (await listed(id)).nets], [1, ['worker']], 'the agent started it: its session shows it');
    assert.match(await turn('SERVE serve --logs web 5'), /Serving HTTP on 127\.0\.0\.1 port 4700/);
    assert.match(await turn('SERVE serve db'), /^Served \(1\): No server named db here\. It lists web, worker\./m);

    // a server the agent started with a background command shows on that command's row
    await turn('AGENTSERVER 4711');
    const ag = await until(async () => (await here()).list.find(x => x.ports.includes(4711)), 'the agent\'s server', 15000);
    assert.deepEqual([ag.who, ag.task?.id, ag.task?.sessionId], ['agent', 'task_web', id]);
    assert.equal((await svc.call(`sessions/${id}/stop-step`, { id: 'toolu_web' })).status, 200);
    await until(async () => !(await here()).list.some(x => x.ports.includes(4711)), 'the agent\'s server to stop', 15000);

    for (const x of (await here()).list) assert.equal((await svc.call('servers/stop', { top: wt, id: x.id })).status, 200);
    await until(async () => !(await here()).list.length, 'all of them to stop');
    // the worktree removed: its teardown runs from the checkout it was made from
    execFileSync('git', ['-C', sb.projects.beta, 'worktree', 'remove', '--force', wt], { env: genv, stdio: 'ignore' });
    await until(() => fs.existsSync(path.join(sb.home, 'workspace', 'teardown-ran')), 'the teardown', 15000);
    assert.equal(fs.readFileSync(path.join(sb.home, 'workspace', 'teardown-ran'), 'utf8').trim(), 'beta-serve');
  } finally { for (const p of pids) try { process.kill(-p); } catch {} }
});

test('a file or folder a message names opens in VS Code: a file at its line, in the project\'s window; only what is there', async () => {
  const id = sb.sessions.betaOther, dir = sb.projects.beta, out = fs.mkdtempSync(path.join(os.tmpdir(), 'ww-ed-'));
  fs.mkdirSync(path.join(dir, 'lib'), { recursive: true }); fs.writeFileSync(path.join(dir, 'lib', 'a.js'), 'x'); fs.writeFileSync(path.join(out, 'b.md'), 'b');
  try {
    const r = await svc.call(`sessions/${id}/paths`, { paths: ['lib/a.js:12', 'lib/', path.join(out, 'b.md'), 'e.code', 'lib/gone.js'] });
    assert.deepEqual(r.body, { 'lib/a.js:12': { path: path.join(dir, 'lib', 'a.js'), dir: false }, 'lib/': { path: path.join(dir, 'lib'), dir: true },
      [path.join(out, 'b.md')]: { path: path.join(out, 'b.md'), dir: false }, 'e.code': null, 'lib/gone.js': null });
    assert.equal((await svc.call('open-editor', { sessionId: id, path: 'lib/a.js:12:3' })).status, 200);
    await until(() => readLog(sb).includes(`code ${dir} -g ${path.join(dir, 'lib', 'a.js')}:12:3`), 'the file at its line, in the project');
    assert.equal((await svc.call('open-editor', { sessionId: id, path: path.join(out, 'b.md') })).status, 200);
    await until(() => readLog(sb).includes(`code -g ${path.join(out, 'b.md')}`), 'a file outside the project on its own');
    assert.equal((await svc.call('open-editor', { sessionId: id, path: 'lib' })).status, 200);
    await until(() => readLog(sb).includes(`code ${path.join(dir, 'lib')}`), 'the folder as itself');
    assert.equal((await svc.call('open-editor', { sessionId: id, path: 'lib/gone.js' })).status, 404);
  } finally { fs.rmSync(path.join(dir, 'lib'), { recursive: true, force: true }); fs.rmSync(out, { recursive: true, force: true }); }
});

test('open in terminal: resumes under the session\'s own profile, and not while it is in use', async () => {
  // One at a time: the two terminals start on their own, so the log would not keep their order otherwise.
  assert.equal((await svc.call(`sessions/${sb.sessions.alphaLive}/terminal`, {})).status, 200);
  await until(() => readLog(sb).filter(l => l.startsWith('terminal ')).length === 1, 'the first terminal');
  assert.equal((await svc.call(`sessions/${sb.sessions.betaOther}/terminal`, {})).status, 200);
  await until(() => readLog(sb).filter(l => l.startsWith('terminal ')).length === 2, 'both terminals');
  const lines = readLog(sb).filter(l => l.startsWith('terminal '));
  assert.equal(lines[0], `terminal ${sb.projects.alpha} claude --resume ${sb.sessions.alphaLive}`);
  assert.equal(lines[1], `terminal ${sb.projects.beta} env CLAUDE_CONFIG_DIR=${path.join(sb.home, '.claude-profiles', 'other')} claude --resume ${sb.sessions.betaOther}`);
  const r = await svc.call(`sessions/${sb.sessions.alphaOutside}/terminal`, {});
  assert.equal(r.status, 409); assert.match(r.body.error, /already open in a terminal/);
  const id = await newSession('SLOW job'); await until(async () => (await session(id)).run?.status === 'working', 'a working turn');
  assert.equal((await svc.call(`sessions/${id}/terminal`, {})).status, 409);
  await svc.call(`sessions/${id}/stop`, {}); await idle(id);
});

test('delete: removes the history for good, but never a session that is in use', async () => {
  const busy = await svc.call(`sessions/${sb.sessions.alphaOutside}/delete`, {});
  assert.equal(busy.status, 409); assert.match(busy.body.error, /open in a terminal/);
  const id = await newSession('SLOW job'); await until(async () => (await session(id)).run?.status === 'working', 'a working turn');
  assert.equal((await svc.call(`sessions/${id}/delete`, {})).status, 409);
  await svc.call(`sessions/${id}/stop`, {}); await idle(id);
  const sub = path.join(path.dirname(fileOf(id)), id, 'subagents', 'agent-1.jsonl');
  fs.mkdirSync(path.dirname(sub), { recursive: true }); fs.writeFileSync(sub, '{}\n');
  const others = fs.readdirSync(path.dirname(fileOf(id))).filter(f => !f.startsWith(id)).sort();
  assert.equal((await svc.call(`sessions/${id}/delete`, {})).status, 200);
  assert.equal(fs.existsSync(fileOf(id)), false); assert.equal(fs.existsSync(path.dirname(path.dirname(sub))), false);
  assert.deepEqual(fs.readdirSync(path.dirname(fileOf(id))).sort(), others, 'nothing else may go');
  assert.equal(await listed(id), undefined);
  assert.equal((await svc.call(`sessions/${id}`)).status, 404);
  assert.equal((await svc.call(`sessions/${id}/delete`, {})).status, 404);
  await sleep(2500); assert.equal(await listed(id), undefined); // and it does not come back with the next re-read
});

// Listens to a session's terminal the way the window does.
async function watchTerm(id) {
  const ctl = new AbortController(), w = { text: '', exit: null, close: () => ctl.abort() };
  const r = await fetch(new URL(`/api/sessions/${id}/term?token=test-token`, svc.address), { signal: ctl.signal });
  w.status = r.status;
  if (r.status === 200) (async () => {
    const reader = r.body.getReader(), dec = new TextDecoder(); let buf = '';
    try { for (;;) { const { value, done } = await reader.read(); if (done) break; buf += dec.decode(value, { stream: true });
      for (let i; (i = buf.indexOf('\n\n')) >= 0; buf = buf.slice(i + 2)) { const m = buf.slice(0, i).match(/^event: (\w+)\ndata: (.*)$/s); if (m[1] === 'data') w.text += JSON.parse(m[2]); else w.exit = JSON.parse(m[2]); } } } catch {}
  })();
  return w;
}
const type = (id, data) => svc.call(`sessions/${id}/term/input`, { data });

test('terminal view: a real terminal on the session, typed into, resized, and picked up again later', async () => {
  const id = await newSession('hello'); await idle(id);
  assert.equal((await watchTerm(id)).status, 404);                       // nothing to attach to yet
  assert.equal((await svc.call(`sessions/${id}/term`, { cols: 90, rows: 25 })).status, 200);
  const a = await watchTerm(id);
  await until(() => a.text.includes(`resumed ${id}, 90x25`), 'the terminal to start');
  assert.ok(readLog(sb).includes(`terminal account=live@example.com config=global resume=${id}`));
  const row = await listed(id); assert.equal(row.term, true); assert.equal(row.outside, false); assert.match(row.line, /In the terminal view/);
  await type(id, 'hello there\r'); await until(() => a.text.includes('you said: hello there'), 'the reply');
  await svc.call(`sessions/${id}/term/resize`, { cols: 70, rows: 20 }); await until(() => a.text.includes('[size 70x20]'), 'the new size');
  a.close();
  assert.equal((await svc.call(`sessions/${id}/term`, { cols: 70, rows: 20 })).status, 200); // asking again starts nothing new
  const b = await watchTerm(id);
  await until(() => b.text.includes('you said: hello there'), 'what was printed before');
  assert.equal(readLog(sb).filter(l => l.startsWith('terminal account') && l.endsWith(id)).length, 1);
  assert.equal(lastText(await session(id)), 'TERMINAL REPLY to hello there');   // the chat reads what the terminal added
  await type(id, '/exit\r'); await until(() => b.exit, 'the terminal to close');
  assert.equal(b.exit.code, 0); assert.equal((await listed(id)).term, false);
  await svc.call(`sessions/${id}/term`, {}); const c = await watchTerm(id);
  await type(id, 'crash\r'); await until(() => c.exit, 'the crash'); assert.equal(c.exit.code, 3);
});

test('terminal view: one owner at a time', async () => {
  const id = await newSession('SLOW job'); await until(async () => (await session(id)).run?.status === 'working', 'a working turn');
  const busy = await svc.call(`sessions/${id}/term`, {});
  assert.equal(busy.status, 409); assert.equal(busy.body.busy, true);     // the chat turn holds the session
  await svc.call(`sessions/${id}/stop`, {}); await idle(id);
  assert.equal((await svc.call(`sessions/${sb.sessions.alphaOutside}/term`, {})).status, 409); // so does a terminal elsewhere
  assert.equal((await svc.call(`sessions/${id}/term`, {})).status, 200);
  const t = await watchTerm(id); await until(() => t.text.includes('resumed'), 'the terminal');
  assert.equal((await svc.call(`sessions/${id}/terminal`, {})).status, 409);
  assert.equal((await svc.call(`sessions/${id}/send`, { text: 'back in the chat' })).status, 200); // writing in the chat takes it back
  await until(() => t.exit, 'the terminal to be closed'); await idle(id);
  assert.equal((await listed(id)).term, false);
  assert.match(lastText(await session(id)), /./);
});

test('terminal view: runs under the session\'s own profile', async () => {
  const id = sb.sessions.betaOther;
  assert.equal((await svc.call(`sessions/${id}/term`, {})).status, 200);
  const t = await watchTerm(id); await until(() => t.text.includes('resumed'), 'the terminal');
  assert.ok(readLog(sb).includes(`terminal account=other@example.com config=other resume=${id}`));
  await svc.call(`sessions/${id}/term/close`, {}); await until(() => t.exit, 'the terminal to close');
});

test('changes: what differs from the last commit, file by file, and nothing outside the project', async () => {
  const id = sb.sessions.betaOther, c = (await svc.call(`sessions/${id}/changes`)).body;
  assert.equal(c.repo, true);
  const f = Object.fromEntries(c.files.map(x => [x.path, x]));
  assert.deepEqual([f['notes.txt'].add, f['notes.txt'].del, f['notes.txt'].kind], [2, 1, 'changed']);
  assert.deepEqual([f['old.txt'].del, f['old.txt'].kind], [1, 'deleted']);
  assert.deepEqual([f['fresh.md'].add, f['fresh.md'].kind], [2, 'new']);
  assert.equal(f['pic.bin'].binary, true);
  assert.equal(c.count, c.files.length);
  assert.equal(c.add, c.files.reduce((n, x) => n + x.add, 0));
  const diff = async p => (await svc.call(`sessions/${id}/changes/file?path=${encodeURIComponent(p)}`));
  const notes = (await diff('notes.txt')).body;
  assert.equal(notes.lines[0].t, 'hd');
  assert.deepEqual(notes.lines.filter(l => l.t !== 'hd' && l.t !== 'c').map(l => l.s), ['-two', '+2', '+four']);
  assert.deepEqual((await diff('fresh.md')).body.lines.filter(l => l.t === 'p').map(l => l.s), ['+# Fresh', '+A new file.']);
  assert.equal((await diff('pic.bin')).body.binary, true);
  assert.equal((await diff('../../.claude/settings.json')).status, 404);
  assert.equal((await diff(path.join(sb.home, '.claude', 'settings.json'))).status, 404);
  // a folder that is not a repository has no changes view
  assert.equal((await svc.call(`sessions/${sb.sessions.alphaLive}/changes`)).body.repo, false);
});

test('home: a reply in one line is its closing question, or else its first sentence', async () => {
  const { gist } = await import('../service/home.mjs');
  assert.equal(gist('The grid is faster now. It loads in 0.4 s.'), 'The grid is faster now.');
  assert.equal(gist('Rounded once, at the end. Should credit notes follow the same rule?'), 'Should credit notes follow the same rule?');
  assert.equal(gist('Done. All icons in app.css are replaced. Nothing else.'), 'Done. All icons in app.css are replaced.');   // too short to say anything alone
  assert.equal(gist(''), ''); assert.ok(gist('word '.repeat(80)).length <= 140);
});

test('home: where each session was left, what is not committed, and each profile\'s limits over time', async () => {
  const h = (await svc.call('home')).body, s = await state();
  const newest = s.sessions.filter(x => x.root === sb.projects.beta).sort((a, b) => b.mts - a.mts)[0];
  assert.ok(h.words[newest.id]?.text, JSON.stringify(h.words));                      // the agent's last words in each project's newest session
  assert.ok(h.words[newest.id]?.first, JSON.stringify(h.words));                     // and what you opened it with, which a left-off card shows
  const beta = h.uncommitted.find(u => u.project === 'beta');
  assert.ok(beta && beta.count >= 1 && beta.add >= 1, JSON.stringify(h.uncommitted));
  assert.equal(beta.cwd, sb.projects.beta);
  assert.equal(s.sessions.find(x => x.id === beta.sessionId)?.root, sb.projects.beta); // a click opens the newest session there
  assert.ok(!h.uncommitted.some(u => u.project === 'alpha'));                       // not a repository
  assert.deepEqual(h.trends.map(t => t.name).sort(), ['full', 'live', 'other']);
  const row = s.sessions.find(x => x.id === sb.sessions.betaOther); assert.equal(row.branch, 'main'); assert.ok(row.say, 'its last reply in a line');   // what its row in the list says
});

test('home: a file changed outside any session is told to the windows, which asked too soon to hear of it', async () => {
  const quick = await startService(sb, { WORKWOOD_UNCOMMITTED_MS: '1500' }), extra = path.join(sb.projects.beta, 'made-in-a-terminal.txt'), stop = new AbortController();
  try {
    await until(async () => (await quick.call('home')).body.uncommitted?.some(u => u.project === 'beta'), 'the first reading');
    const n = async () => (await quick.call('home')).body.uncommitted.find(u => u.project === 'beta')?.count, was = await n();
    const told = fetch(new URL('/api/events?token=test-token', quick.address), { signal: stop.signal }).then(async r => { const rd = r.body.getReader(), dec = new TextDecoder(); let buf = ''; for (;;) { const { value, done } = await rd.read(); if (done) return false; buf += dec.decode(value, { stream: true }); if (buf.includes('event: home\n')) return true; } }, () => false);
    await sleep(300); fs.writeFileSync(extra, 'x\n'); await n();   // asked once, and not again
    assert.equal(await Promise.race([told, sleep(12000).then(() => 'never told')]), true);
    assert.equal(await n(), was + 1);
  } finally { stop.abort(); fs.rmSync(extra, { force: true }); quick.stop(); }
});

test('home: a profile\'s rate and when it would reach the limit, as Claudius reckons them', async () => {
  const { trendOf, parseLog } = await import('../service/home.mjs');
  const n = 2e9, log = r => parseLog(r.map(x => x.join(' ')).join('\n'));
  // 10% to 20% in 20 minutes: 30% an hour, so the 5-hour limit is reached in 2h 40m, before the window resets
  const t = trendOf(log([[n - 1800, 10, 5, n + 12000, n + 90000], [n - 600, 20, 6, n + 12000, n + 90000]]), n);
  assert.equal(t.rate5, 30); assert.equal(t.eta5, n - 600 + 9600);
  assert.equal(t.rate7, null);                                                        // too short a stretch to say for a week
  // the window resets before that: nothing to warn about
  assert.equal(trendOf(log([[n - 1800, 10, 5, n + 3000, n + 90000], [n - 600, 20, 6, n + 3000, n + 90000]]), n).eta5, null);
  // a reading from the window before does not count towards the rate
  assert.equal(trendOf(log([[n - 7200, 90, 5, n - 3000, n + 90000], [n - 1800, 10, 5, n + 12000, n + 90000], [n - 600, 20, 6, n + 12001, n + 90000]]), n).rate5, 30);
  assert.equal(trendOf(log([['x'], [n - 600, '-', '-', '-', '-']]), n).rate5, null);   // a torn or empty log is no rate, not an error
});

test('home: when you worked, per project, from the transcripts', async () => {
  const a = (await svc.call('home/activity')).body;
  const alpha = a.projects.find(p => p.root === sb.projects.alpha);
  assert.ok(alpha && alpha.turns.length >= 2, JSON.stringify(a.projects));
  assert.ok(alpha.turns.every(t => Date.now() / 1000 - t < 31 * 86400));
  assert.ok(a.profiles.length >= 1 && a.profiles.every(p => p.name && Array.isArray(p.blocks)), JSON.stringify(a.profiles));   // the same, per profile
  assert.equal(a.profiles.reduce((n, p) => n + p.turns.length, 0), a.projects.reduce((n, p) => n + p.turns.length, 0));       // every turn once either way
  assert.ok(alpha.blocks.length >= 1 && alpha.blocks.every(([s, e, k]) => e > s && k >= 0));
  assert.ok(a.sessions7 >= 2);
  assert.equal((await svc.call('home/activity')).body.projects.find(p => p.root === sb.projects.alpha).turns.length, alpha.turns.length);   // read again: nothing counted twice
});

test('skills: the list Claude Code reports for a folder and profile, labelled by where each comes from', async () => {
  const get = (cwd, profile) => svc.call(`skills?cwd=${encodeURIComponent(cwd)}&profile=${profile}`);
  const before = readLog(sb).length, had = (await state()).sessions.length, a = (await get(sb.projects.alpha, 'live')).body.skills, by = Object.fromEntries(a.map(s => [s.name, s]));
  assert.deepEqual(a.map(s => s.from), [...a.map(s => s.from)].sort((x, y) => ['Project', 'Yours', 'Plugin', 'Built in'].indexOf(x) - ['Project', 'Yours', 'Plugin', 'Built in'].indexOf(y)));
  assert.deepEqual([by.mockup.from, by.teach.from, by['tools:lint'].from, by['code-review'].from], ['Project', 'Yours', 'Plugin', 'Built in']);
  assert.equal(by.mockup.about, 'Build standalone mockups to compare side by side');
  assert.equal(by['tools:lint'].about, 'Lint the changed files');
  assert.ok(!by.__internal && !by['extra-usage'] && by['on-global']);
  // the same skill is not the project's in another folder, and another profile is read from its own folder
  const b = (await get(sb.projects.beta, 'other')).body.skills;
  assert.equal(b.find(s => s.name === 'mockup').from, 'Yours');
  assert.ok(b.some(s => s.name === 'on-other'));
  assert.equal((await get('/etc', 'live')).status, 400);
  // Claude Code was started once per folder and profile, and no session came of it
  assert.deepEqual(readLog(sb).slice(before).map(l => /config=(\S+)/.exec(l)[1]), ['global', 'other']);
  await get(sb.projects.alpha, 'live');
  assert.equal(readLog(sb).length, before + 2);              // a second look is answered from memory
  assert.equal((await state()).sessions.length, had);
});

test('a message that starts with a skill keeps the skill apart from the text', async () => {
  const id = await newSession('/mockup two directions for the header');
  const live = (await idle(id)).items.find(i => i.kind === 'user');
  assert.deepEqual([live.skill, live.text], ['mockup', 'two directions for the header']);
  const saved = addSession(sb, 'alpha', 'live', '<command-message>teach</command-message>\n<command-name>/teach</command-name>\n<command-args>git rebase</command-args>', 'Taught.', 30);
  await until(async () => (await svc.call('sessions/' + saved)).status === 200, 'the session to be listed', 15000);
  const u = (await session(saved)).items.find(i => i.kind === 'user');
  assert.deepEqual([u.skill, u.text], ['teach', 'git rebase']);
});

const PNG = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';
test('attachments: pictures go to the agent as pictures, other files are saved and named in the message', async () => {
  const before = readLog(sb).length;
  const r = await svc.call('sessions', { cwd: sb.projects.alpha, profile: 'live', text: 'Look at these', attachments: [
    { name: 'shot.png', type: 'image/png', data: PNG }, { name: '../../notes.txt', type: 'text/plain', data: Buffer.from('remember the milk').toString('base64') }] });
  assert.equal(r.status, 200);
  const s = await idle(r.body.sessionId), u = s.items.find(i => i.kind === 'user');
  assert.deepEqual([u.text, u.pics?.length, u.files], ['Look at these', 1, ['notes.txt']]);
  // the picture is kept once, by what is in it, and the window gets it back with the token only
  const kept = path.join(sb.home, '.cache', 'workwood', 'pictures', u.pics[0].id);
  assert.match(u.pics[0].id, /^[0-9a-f]{32}\.png$/); assert.equal(fs.readFileSync(kept).toString('base64'), PNG);
  const pic = await fetch(new URL(`/api/picture/${u.pics[0].id}?token=test-token`, svc.address));
  assert.equal(pic.status, 200); assert.equal(pic.headers.get('content-type'), 'image/png');
  assert.equal(Buffer.from(await pic.arrayBuffer()).toString('base64'), PNG);
  assert.equal((await fetch(new URL(`/api/picture/${u.pics[0].id}`, svc.address))).status, 403);
  assert.equal((await fetch(new URL('/api/picture/..%2F..%2F.claude.json?token=test-token', svc.address))).status, 404);
  assert.ok(readLog(sb).slice(before).some(l => l.startsWith('pictures=1')));
  const saved = /- (\S+notes\.txt)/.exec(lastText(s))[1];                  // the agent was told where the file is
  assert.ok(saved.startsWith(path.join(sb.home, '.cache', 'workwood', 'attachments') + path.sep));
  assert.equal(fs.readFileSync(saved, 'utf8'), 'remember the milk');
  // a message can be attachments alone; and the saved history reads back the same way
  assert.equal((await svc.call(`sessions/${r.body.sessionId}/send`, { text: '', attachments: [{ name: 'a.png', type: 'image/png', data: PNG }] })).status, 200);
  assert.deepEqual((await idle(r.body.sessionId)).items.filter(i => i.kind === 'user').map(i => [i.text, i.pics?.length]), [['Look at these', 1], ['', 1]]);
  assert.equal((await svc.call(`sessions/${r.body.sessionId}/send`, { text: '' })).status, 400);
  // a file that is already on disk is named where it is, not copied; a picture among them is still sent as one
  const logo = path.join(sb.projects.alpha, 'logo.png'), spec = path.join(sb.projects.alpha, 'spec.txt');
  fs.writeFileSync(logo, Buffer.from(PNG, 'base64')); fs.writeFileSync(spec, 'the spec');
  const copies = fs.readdirSync(path.join(sb.home, '.cache', 'workwood', 'attachments')).length, at = readLog(sb).length;
  const there = await svc.call('sessions', { cwd: sb.projects.alpha, profile: 'live', text: 'Use these', attachments: [{ name: 'logo.png', type: 'image/png', path: logo }, { name: 'spec.txt', type: 'text/plain', path: spec }] });
  const ts = await idle(there.body.sessionId), tu = ts.items.find(i => i.kind === 'user');
  assert.deepEqual([tu.text, tu.pics?.map(p => p.name), tu.files], ['Use these', ['logo.png'], ['spec.txt']]);   // a picture by its path: shown once, as a picture with its name
  assert.ok(lastText(ts).includes('- ' + logo) && lastText(ts).includes('- ' + spec));
  assert.ok(readLog(sb).slice(at).some(l => l.startsWith('pictures=1')));
  assert.equal(fs.readdirSync(path.join(sb.home, '.cache', 'workwood', 'attachments')).length, copies);
  assert.equal((await svc.call(`sessions/${there.body.sessionId}/send`, { text: 'x', attachments: [{ name: 'gone.txt', path: path.join(sb.projects.alpha, 'gone.txt') }] })).status, 400);
  // the Windows window names a file the Windows way
  const viaWin = await svc.call(`sessions/${there.body.sessionId}/send`, { text: 'And this', attachments: [{ name: 'spec.txt', path: '\\\\wsl.localhost\\Ubuntu' + spec.replace(/\//g, '\\') }] });
  assert.equal(viaWin.status, 200);
  assert.ok(lastText(await idle(there.body.sessionId)).includes('- ' + spec));
  const old = addSession(sb, 'alpha', 'live', [{ type: 'text', text: 'Compare\n\nAttached files:\n- /x/y/spec.pdf\n- /x/y/data.csv' }, { type: 'image', source: { type: 'base64', media_type: 'image/png', data: PNG } }], 'Compared.', 20);
  await until(async () => (await svc.call('sessions/' + old)).status === 200, 'the session to be listed', 15000);
  const o = (await session(old)).items.find(i => i.kind === 'user');
  assert.deepEqual([o.text, o.pics?.length, o.files], ['Compare', 1, ['spec.pdf', 'data.csv']]);
});

test('dictation: a recording comes back as text, and only with the token', async () => {
  const say = (seconds, q = '') => fetch(new URL('/api/voice' + q, svc.address), { method: 'POST', headers: { 'x-workwood-token': 'test-token' }, body: new Float32Array(16000 * seconds) }).then(r => r.json());
  assert.deepEqual(await say(1), { text: 'dictated words' });
  assert.deepEqual(await say(0.05), { text: '' });                  // too short to be speech
  assert.equal((await svc.call('voice')).body.state, 'ready');
  assert.equal((await fetch(new URL('/api/voice', svc.address), { method: 'POST', body: new Float32Array(16000) })).status, 403);
});

test('dictation: the model is loaded only when dictation starts, and let go after a while without it', async () => {
  const quick = await startService(sb, { WORKWOOD_STT_IDLE: '600' });
  try {
    const voice = async (q = '') => (await quick.call('voice' + q)).body;
    assert.equal((await voice()).state, 'idle');                                          // nothing in memory at start-up
    await until(async () => (await voice('?warm')).state === 'ready', 'the model to load when dictation starts');
    await until(async () => (await voice()).state === 'idle', 'the model to be let go when nothing wants it', 5000);
    const r = await fetch(new URL('/api/voice', quick.address), { method: 'POST', headers: { 'x-workwood-token': 'test-token' }, body: new Float32Array(16000) });
    assert.deepEqual(await r.json(), { text: 'dictated words' });                         // and loaded again for the next recording
  } finally { quick.stop(); }
});

test('dictation: the GPU model is downloaded only when asked, then used, and can be turned off again', async () => {
  const say = () => fetch(new URL('/api/voice', svc.address), { method: 'POST', headers: { 'x-workwood-token': 'test-token' }, body: new Float32Array(16000) }).then(r => r.json());
  const voice = async () => (await svc.call('voice')).body;
  let v = await voice();
  assert.deepEqual([v.better.gpu, v.better.state, v.device, (await state()).prefs.speech], ['Test GPU', 'absent', 'cpu', 'small']);
  assert.equal((await svc.call('settings', { speech: 'turbo' })).body.speech, 'turbo');   // wanted, but not here yet: the standard model goes on
  assert.equal((await voice()).device, 'cpu');
  await svc.call('settings', { speech: 'small' });
  assert.equal((await svc.call('voice/better', {})).body.better.state, 'present');       // the stand-in arrives at once
  await until(async () => (await state()).prefs.speech === 'turbo', 'the GPU model to be turned on once it is here');
  await until(async () => { v = await voice(); return v.state === 'ready' && v.device === 'cuda'; }, 'the GPU model to be in use');
  assert.equal(v.model, 'Whisper Large v3 Turbo');
  assert.deepEqual(await say(), { text: 'dictated words' });
  assert.equal(JSON.parse(fs.readFileSync(path.join(sb.home, '.config', 'workwood', 'state.json'), 'utf8')).speech, 'turbo');
  await svc.call('settings', { speech: 'small' });
  await until(async () => { v = await voice(); return v.state === 'ready' && v.device === 'cpu'; }, 'the standard model to be back');
  assert.deepEqual(await say(), { text: 'dictated words' });
});

test('read aloud: on a computer without Kokoro it is got from Settings, then reads; with no card on WSL, dictation names the driver', async () => {
  const bare = await startService(sb, { WORKWOOD_TTS_ABSENT: '1', WORKWOOD_GPU: '', WORKWOOD_WSL: '1' });
  try {
    const st = async () => (await bare.call('voice')).body;
    let v = await st();
    assert.deepEqual([v.read.state, v.read.size, v.better.gpu, v.better.wsl], ['absent', '327 MB', null, true]);
    const r = await fetch(new URL('/api/speak?text=Hello.', bare.address), { headers: { 'x-workwood-token': 'test-token' } });
    assert.equal(r.status, 404);
    assert.match((await r.json()).error, /not set up yet/);
    assert.equal((await bare.call('voice/read', {})).body.read.state, 'getting');
    await until(async () => (await st()).read.state === 'present', 'Kokoro to be here');
    const ok = await fetch(new URL('/api/speak?text=Hello.', bare.address), { headers: { 'x-workwood-token': 'test-token' } });
    assert.equal([ok.status, ok.headers.get('content-type')].join(' '), '200 audio/wav');
  } finally { bare.stop(); }
});

test('settings: default profile and dictation language are kept; sign-in again runs Claudius in a terminal', async () => {
  const handoff = { model: 'auto', effort: 'medium', offer: 400000 }, deskKinds = { needs: true, turn: true, stopped: true, cleared: true, near: false, cool: false, context: false };
  const { projectOrder } = (await state()).prefs;
  assert.deepEqual((await svc.call('settings', { defaultProfile: 'other', language: 'latvian' })).body, { defaultProfile: 'other', language: 'latvian', folders: [], doneDays: 7, bypass: false, autoContinue: false, speech: 'small', readVoice: 'af_bella', readPlace: 'strip', readSpeed: 1, readAuto: false, cacheMinutes: 60, showLimits: true, workLook: 'line', pinned: [], projectOrder, pcHold: 'wait', awayMin: 5, deskKinds, handoff });
  assert.deepEqual((await state()).prefs, { defaultProfile: 'other', language: 'latvian', folders: [], doneDays: 7, bypass: false, autoContinue: false, speech: 'small', readVoice: 'af_bella', readPlace: 'strip', readSpeed: 1, readAuto: false, cacheMinutes: 60, showLimits: true, workLook: 'line', pinned: [], projectOrder, pcHold: 'wait', awayMin: 5, deskKinds, handoff });
  const kept = JSON.parse(fs.readFileSync(path.join(sb.home, '.config', 'workwood', 'state.json'), 'utf8'));
  assert.deepEqual([kept.defaultProfile, kept.language, typeof kept.done], ['other', 'latvian', 'object']);
  assert.deepEqual((await svc.call('settings', { defaultProfile: 'nobody', language: 'x;rm' })).body, { defaultProfile: null, language: null, folders: [], doneDays: 7, bypass: false, autoContinue: false, speech: 'small', readVoice: 'af_bella', readPlace: 'strip', readSpeed: 1, readAuto: false, cacheMinutes: 60, showLimits: true, workLook: 'line', pinned: [], projectOrder, pcHold: 'wait', awayMin: 5, deskKinds, handoff });
  const a = (await svc.call('about')).body;
  assert.deepEqual([a.version, a.claude, typeof a.speech.model], [JSON.parse(fs.readFileSync(new URL('../package.json', import.meta.url), 'utf8')).version, '2.1.322', 'string']);
  assert.equal((await svc.call('profiles/nobody/login', {})).status, 404);
});

test('models come from Claude Code; Claude Code is checked against npm and updated with claude update', async () => {
  const own = await startService(sb, { DISABLE_AUTOUPDATER: '1' }), vfile = path.join(sb.home, '.fake-claude-version');
  try {
    let m = (await own.call('models')).body.models;
    assert.deepEqual(m.filter(x => !x.more).map(x => x.id), ['claude-opus-5-5', 'claude-sonnet-5-5', 'claude-fable-5-2', 'claude-haiku-5-5']);   // its order; "Default (recommended)" left out
    assert.deepEqual(m.filter(x => x.more).map(x => x.name), ['Fable 5.1', 'Opus 4.8']);
    assert.equal(m[0].about, 'For complex work and everyday tasks');
    const a = (await own.call('about')).body;
    assert.match(a.sdk, /^\d+\.\d+\.\d+$/);
    let c = (await own.call('claude-code/check', {})).body;
    assert.deepEqual([c.state, c.installed, c.latest, c.sdkLatest], ['current', '2.1.322', '2.1.322', '0.0.1']);
    assert.deepEqual([c.auto, c.offBy], [false, 'DISABLE_AUTOUPDATER is set where Workwood was started']);
    sb.ccLatest = '2.1.400';
    c = (await own.call('claude-code/check', {})).body;
    assert.deepEqual([c.state, c.latest], ['ready', '2.1.400']);   // its own updates are off: left to Update
    assert.ok(!readLog(sb).some(l => l.startsWith('update from')));
    assert.equal((await state()).claudeCode.state, 'current');   // the other service checked before the new one was out
    c = (await own.call('claude-code/update', {})).body;
    assert.deepEqual([c.state, c.installed, c.error, c.byItself], ['updated', '2.1.400', '', false]);
    assert.ok(readLog(sb).includes('update from 2.1.322'));
    assert.equal((await own.call('about')).body.claude, '2.1.400');
    m = (await own.call('models')).body.models;   // asked again: the new Claude Code knows a new Opus
    assert.deepEqual(m.slice(0, 1).map(x => [x.id, x.name]), [['claude-opus-5-6', 'Opus 5.6']]);
    const r = await own.call('profiles/other/defaults', { model: 'claude-opus-5-6' });
    assert.equal(r.status, 200); assert.equal(r.body.model, 'claude-opus-5-6');
    assert.equal((await own.call('profiles/other/defaults', { model: 'claude-nonesuch-1' })).status, 400);
    await own.call('profiles/other/defaults', { model: null });
  } finally { own.stop(); fs.rmSync(vfile, { force: true }); sb.ccLatest = null; }
  // With Claude Code's own updates on, a newer one is put in by the check itself; turned off in ~/.claude.json, it is not.
  const cj = path.join(sb.home, '.claude.json'), cjWas = fs.readFileSync(cj, 'utf8');
  const auto = await startService(sb), updates = () => readLog(sb).filter(l => l.startsWith('update from')).length;
  try {
    const before = updates();
    fs.writeFileSync(cj, JSON.stringify({ ...JSON.parse(cjWas), autoUpdates: false }));
    sb.ccLatest = '2.1.400';
    let c = (await auto.call('claude-code/check', {})).body;
    assert.deepEqual([c.state, c.auto, c.offBy, updates()], ['ready', false, 'autoUpdates is false in ~/.claude.json', before]);
    // a native install's autoUpdates: false that it marks as protected does not count, as for Claude Code
    fs.writeFileSync(cj, JSON.stringify({ ...JSON.parse(cjWas), autoUpdates: false, installMethod: 'native', autoUpdatesProtectedForNative: true }));
    c = (await auto.call('claude-code/check', {})).body;
    assert.deepEqual([c.state, c.installed, c.byItself, c.auto, c.offBy, updates()], ['updated', '2.1.400', true, true, '', before + 1]);
    assert.equal((await auto.call('about')).body.claude, '2.1.400');
  } finally { auto.stop(); fs.writeFileSync(cj, cjWas); fs.rmSync(vfile, { force: true }); sb.ccLatest = null; }
  // A failed update says why and leaves the version as it was; one Workwood tried by itself is not tried again.
  sb.ccLatest = '2.1.400';
  const bad = await startService(sb, { FAKE_CLAUDE_UPDATE: 'fail' });
  try {
    let c = (await bad.call('claude-code/check', {})).body;
    const tried = updates();
    assert.deepEqual([c.state, c.installed], ['ready', '2.1.322']); assert.match(c.error, /could not write to the install folder/);
    c = (await bad.call('claude-code/check', {})).body;
    assert.equal(updates(), tried); assert.match(c.error, /could not write to the install folder/);
    const r = await bad.call('claude-code/update', {});
    assert.equal(r.status, 409); assert.match(r.body.error, /could not write to the install folder/);
    c = (await bad.call('claude-code/check', {})).body;
    assert.deepEqual([c.state, c.installed], ['ready', '2.1.322']);
  } finally { bad.stop(); sb.ccLatest = null; }
});

// Claude Code's own sign-in, in a terminal, answered with a code: "good" signs in, anything else fails.
async function signInWith(name, code, start) {
  assert.equal((await start()).status, 200);
  return new Promise((resolve, reject) => {
    let text = '', sent = false;
    fetch(new URL(`/api/profiles/${name}/login?token=test-token`, svc.address)).then(async r => {
      const dec = new TextDecoder();
      for await (const chunk of r.body) {
        text += dec.decode(chunk);
        if (!sent && text.includes('paste the code')) { sent = true; svc.call(`profiles/${name}/login/input`, { data: code + '\r' }); }
        if (text.includes('event: exit')) return resolve(text);
      }
      resolve(text);
    }, reject);
  });
}
const P = name => path.join(sb.home, '.claude-profiles', name);

test('sign in again: Claude Code\'s own sign-in into the profile\'s folder; a failed one puts the old sign-in back', async () => {
  const f = path.join(P('other'), '.credentials.json'), was = fs.readFileSync(f, 'utf8'), before = readLog(sb).length;
  try {
    let seen = await signInWith('other', 'bad', () => svc.call('profiles/other/login', { cols: 80, rows: 20 }));
    assert.match(seen, /event: exit\ndata: \{"code":1\}/);
    await until(() => fs.existsSync(f) && !fs.existsSync(f + '.bak'), 'the old sign-in back');
    assert.equal(fs.readFileSync(f, 'utf8'), was);
    seen = await signInWith('other', 'good', () => svc.call('profiles/other/login', { cols: 80, rows: 20 }));
    assert.match(seen, /Login successful/);
    await until(() => JSON.parse(fs.readFileSync(f, 'utf8')).claudeAiOauth.subscriptionType === 'max' && !fs.existsSync(f + '.bak'), 'the new sign-in kept');
    const log = readLog(sb).slice(before);
    assert.ok(log.includes('auth login config=other'), log.join('|'));
    assert.ok(!log.some(l => l.startsWith('claudius')), log.join('|'));
  } finally { fs.writeFileSync(f, was); }
});

test('add a profile: listed once its sign-in has landed, wired for shared sessions; a failed sign-in leaves nothing', async () => {
  assert.equal((await svc.call('profiles', { name: '  ' })).status, 400);
  assert.equal((await svc.call('profiles', { name: 'other' })).status, 409);
  let seen = await signInWith('ghost', 'bad', () => svc.call('profiles', { name: 'Ghost', cols: 80, rows: 20 }));
  assert.match(seen, /event: exit/);
  await until(() => !fs.existsSync(P('ghost')), 'the half-made profile to go');
  assert.ok(!(await state()).profiles.some(p => p.name === 'ghost'));
  sb.usage['work-two'] = [5, 9];
  const r = await svc.call('profiles', { name: 'Work Two!', cols: 80, rows: 20 });
  assert.deepEqual(r.body, { name: 'work-two' });
  assert.ok(!(await state()).profiles.some(p => p.name === 'work-two'));   // not listed while it signs in
  seen = await signInWith('work-two', 'good', async () => ({ status: 200 }));
  const p = await until(async () => (await state()).profiles.find(x => x.name === 'work-two' && x.h5 != null), 'the new profile with its limits');
  assert.equal(p.plan, 'max'); assert.equal(p.global, false); assert.equal(p.h5, 5);
  assert.equal(fs.readlinkSync(path.join(P('work-two'), 'projects')), path.join(sb.home, '.claude', 'projects'));
  assert.equal((fs.statSync(path.join(P('work-two'), '.credentials.json')).mode & 0o777), 0o600);
});

test('rename and remove a profile; the active one cannot be removed, and a profile in use cannot be touched', async () => {
  await svc.call('settings', { defaultProfile: 'work-two' });
  assert.equal((await svc.call('profiles/work-two/rename', { to: 'other' })).status, 409);
  assert.equal((await svc.call('profiles/work-two/rename', { to: 'Spare' })).status, 200);
  let s = await state();
  assert.ok(s.profiles.some(p => p.name === 'spare') && !s.profiles.some(p => p.name === 'work-two'));
  assert.equal(s.prefs.defaultProfile, 'spare');
  assert.ok(fs.existsSync(path.join(P('spare'), '.credentials.json')));
  const r = await svc.call('profiles/live/remove', {});
  assert.equal(r.status, 409); assert.match(r.body.error, /~\/\.claude is signed in to/);
  // a turn working on it holds it
  const id = await newSession('SLOW hold the profile', 'spare');
  await until(async () => (await session(id)).run?.status === 'working', 'the turn to start');
  assert.equal((await svc.call('profiles/spare/remove', {})).status, 409);
  await svc.call(`sessions/${id}/stop`, {}); await idle(id);
  assert.equal((await svc.call('profiles/spare/remove', {})).status, 200);
  s = await state();
  assert.ok(!s.profiles.some(p => p.name === 'spare')); assert.equal(s.prefs.defaultProfile, null);
  assert.ok(!fs.existsSync(P('spare')));
  assert.ok(fs.existsSync(path.join(sb.home, '.claude', 'projects')));   // the shared history stays
});

test('without Claudius (as on Windows): one account, sessions read straight from the history, and a turn runs', async () => {
  const plain = await startService(sb, { WORKWOOD_PLAIN: '1' });
  try {
    const st = await until(async () => {
      const r = await fetch(new URL('/api/events?token=test-token', plain.address)), reader = r.body.getReader();
      const { value } = await reader.read(); reader.cancel();
      const s = JSON.parse(/data: (.*)/.exec(new TextDecoder().decode(value))[1]);
      return s.fresh && s.sessions.length && s;
    }, 'the plain service to list sessions', 15000);
    assert.equal(st.plain, true);
    assert.equal(st.profiles.length, 1);
    assert.equal(st.profiles[0].global, true);
    await until(async () => {   // its limits come from the usage endpoint, as there is no Claudius cache
      const r = await fetch(new URL('/api/events?token=test-token', plain.address)), reader = r.body.getReader();
      const { value } = await reader.read(); reader.cancel();
      const p = JSON.parse(/data: (.*)/.exec(new TextDecoder().decode(value))[1]).profiles[0];
      return p.h5 === 34 && p.d7 === 41;
    }, 'the plain service to read its limits');
    const old = st.sessions.find(x => x.id === sb.sessions.betaOther);
    assert.deepEqual([old.title, old.project, old.profile, old.branch], ['Add a beta changelog', 'beta', st.profiles[0].name, 'main']);
    assert.equal(st.sessions.find(x => x.title === '/teach git rebase')?.project, 'alpha');   // a session that began with a skill
    const r = await plain.call('sessions', { cwd: sb.projects.alpha, profile: st.profiles[0].name, text: 'Hello from plain' });
    assert.equal(r.status, 200);
    await until(async () => { const s = (await plain.call('sessions/' + r.body.sessionId)).body; return s.run?.status === 'idle' && /Echo: Hello from plain/.test(lastText(s)); }, 'the turn to end');
  } finally { plain.stop(); }
});

test('project folders: the menu offers what is inside them, new folders go into the first, a wrong one is refused', async () => {
  const extra = path.join(sb.home, 'elsewhere'); fs.mkdirSync(path.join(extra, 'zeta'), { recursive: true });
  try {
    assert.deepEqual((await state()).folders, [path.join(sb.home, 'workspace')]);
    const bad = await svc.call('settings', { folders: [path.join(sb.home, 'nowhere')] });
    assert.equal(bad.status, 400); assert.match(bad.body.error, /no folder/);
    assert.equal((await svc.call('settings', { folders: ['relative/path'] })).status, 400);
    const ok = await svc.call('settings', { folders: ['~/elsewhere', path.join(sb.home, 'workspace')] });
    assert.deepEqual(ok.body.folders, [extra, path.join(sb.home, 'workspace')]);
    const st = await state();
    assert.ok(st.projects.some(p => p.cwd === path.join(extra, 'zeta') && !p.recent));
    assert.ok(st.projects.some(p => p.cwd === sb.projects.alpha));
    assert.equal((await svc.call('projects', { name: 'eta' })).status, 200);
    assert.ok(fs.statSync(path.join(extra, 'eta')).isDirectory());
    const status = (await svc.call('status')).body;
    assert.equal(typeof status.wait, 'number'); assert.equal(typeof status.work, 'number');
  } finally { await svc.call('settings', { folders: [] }); }
  assert.ok(!(await state()).projects.some(p => p.cwd === path.join(extra, 'zeta')));
});

test('a folder given by hand stays a project while the list is read again, until a session starts there', async () => {
  const dir = path.join(sb.home, 'elsewhere', 'iota'); fs.mkdirSync(dir, { recursive: true });
  assert.equal((await svc.call('projects', { path: dir })).status, 200);
  await svc.call('settings', { folders: (await state()).prefs?.folders || [] });          // reads the projects again
  assert.ok((await state()).projects.some(p => p.cwd === dir));
  const r = await svc.call('sessions', { cwd: dir, profile: 'live', text: 'hello from iota' }); assert.equal(r.status, 200);
  await idle(r.body.sessionId); await svc.call(`sessions/${r.body.sessionId}/delete`, {});
  await until(async () => !(await state()).projects.some(p => p.cwd === dir), 'the folder to leave with its only session');
});

test('creates a project folder, and refuses odd names', async () => {
  const ok = await svc.call('projects', { name: 'gamma' });
  assert.equal(ok.status, 200); assert.ok(fs.statSync(path.join(sb.home, 'workspace', 'gamma')).isDirectory());
  assert.equal((await svc.call('projects', { name: '../escape' })).status, 500);
  assert.equal((await svc.call('projects', { name: 'gamma' })).status, 500);
});

test('updates: checks the folder Workwood runs from against its upstream, and refuses over uncommitted changes', async () => {
  const head = () => execFileSync('git', ['-C', sb.app, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
  await until(async () => (await state()).update?.state === 'current', 'the check at start');
  upstreamCommit(sb, 'One more thing'); const tip = upstreamCommit(sb, 'Two more things');
  let u = (await svc.call('update/check', {})).body;
  assert.equal(u.state, 'ready'); assert.equal(u.behind, 2); assert.deepEqual(u.titles, ['Two more things', 'One more thing']); assert.equal(u.head, tip);
  assert.equal((await state()).update.state, 'ready');
  // an edit to a tracked file is in the way; a file git does not know is not
  fs.appendFileSync(path.join(sb.app, 'package.json'), '\n'); fs.writeFileSync(path.join(sb.app, 'scratch.txt'), 'mine');
  u = (await svc.call('update/check', {})).body;
  assert.equal(u.state, 'blocked'); assert.equal(u.why, 'Uncommitted changes in package.json'); assert.deepEqual(u.files, ['package.json']);
  const refused = await svc.call('update/apply', {});
  assert.equal(refused.status, 409); assert.match(refused.body.error, /Uncommitted changes/);
  assert.notEqual(head(), tip);
  execFileSync('git', ['-C', sb.app, 'checkout', '--', 'package.json']);
  // package-lock.json changed on its own is npm's rewrite (an older npm drops fields), not an edit: it does not block
  fs.appendFileSync(path.join(sb.app, 'package-lock.json'), '\n');
  assert.equal((await svc.call('update/check', {})).body.state, 'ready');   // pulled by the window's test below, lock and all
});

test('the window has no browser tooltips: every hover note is its own (an iframe keeps its title, for screen readers)', () => {
  for (const f of ['ui/index.html', 'ui/app.js']) {
    const text = fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
    const left = [...text.matchAll(/<(\w+)[^<>]*\stitle=|\.title\s*=(?!=)/g)].filter(m => m[1] !== 'iframe' && !/s\.title\s*=/.test(text.slice(m.index - 2, m.index + 10)));
    assert.deepEqual(left.map(m => text.slice(m.index, m.index + 60)), [], f);
  }
});

test('the window zooms in browser steps with Ctrl +, Ctrl - and Ctrl 0, and only for those keys', async () => {
  const { step, keyDir } = (await import('node:module')).createRequire(import.meta.url)('../shell/zoom.cjs');
  assert.equal(step(1, 1), 1.1); assert.equal(step(1, -1), 0.9); assert.equal(step(1.25, 0), 1);
  assert.equal(step(2, 1), 2); assert.equal(step(0.5, -1), 0.5);
  const mod = process.platform === 'darwin' ? { meta: true } : { control: true }, k = o => keyDir({ type: 'keyDown', ...mod, ...o });
  assert.equal(k({ key: '=' }), 1); assert.equal(k({ key: '+', shift: true }), 1); assert.equal(k({ key: '', code: 'NumpadAdd' }), 1);
  assert.equal(k({ key: '-' }), -1); assert.equal(k({ key: '0' }), 0);
  assert.equal(k({ key: 'k' }), null); assert.equal(k({ key: '=', alt: true }), null);
  assert.equal(keyDir({ type: 'keyDown', key: '=' }), null); assert.equal(keyDir({ type: 'keyUp', ...mod, key: '=' }), null);
});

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
const chrome = findChrome();
/* ---------- evidence: what a failing window test leaves behind ---------- */
// In <tmp>/workwood-test-failures/<run>/<test>/, from that test alone: trace.zip (npx playwright show-trace trace.zip: the
// page, its requests and console, step by step), screenshot.png, what the fake agent logged, the service's events and
// stderr, and any step of this computer's clock. Each run has its own folder, named for when it started; the newest 5 stay.
const EVIDENCE = path.join(os.tmpdir(), 'workwood-test-failures');
const RUN = (d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}_${d.toTimeString().slice(0, 8).replace(/:/g, '-')}_${process.pid}`)(new Date());
function runDir() {
  const dir = path.join(EVIDENCE, RUN);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
    const runs = fs.readdirSync(EVIDENCE).filter(n => /^\d{4}-/.test(n)).sort();
    for (const n of runs.slice(0, -5)) fs.rmSync(path.join(EVIDENCE, n), { recursive: true, force: true });
  }
  return dir;
}
const ev = { events: [], jumps: [], on: false };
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
function test(name, fn) {
  return nodeTest(name, async t => {
    if (!svc) return fn(t);   // before the service is up (a test of the files alone)
    watch();
    const from = Date.now(), logFrom = readLog(sb).length, errFrom = svc.stderr().length;
    try { await fn(t); }
    catch (e) { const p = page; page = null; try { e.message += '\n  evidence: ' + await keepEvidence(name, from - 2000, logFrom, errFrom); } finally { page = p; } throw e; }
  });
}
const ui = (name, fn) => nodeTest(name, { skip: chrome ? false : 'no Chromium found; set WORKWOOD_CHROME or run: npx playwright install chromium-headless-shell' }, async () => {
  if (!page) {
    const { chromium } = await import('playwright-core');
    browser = await chromium.launch({ executablePath: chrome, args: ['--no-sandbox', '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--autoplay-policy=no-user-gesture-required'] });
    page = await browser.newPage({ viewport: { width: 1400, height: 880 } });
    page.setDefaultTimeout(8000);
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
  catch (e) { e.message += '\n  evidence: ' + await keepEvidence(name, from - 2000, logFrom, errFrom); throw e; }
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
  for (const end = Date.now() + 10000; still.length && Date.now() < end; still = await left()) await sleep(150);
  if (still.length) throw new Error('left running: ' + still.map(s => `"${s.title}" (${s.status === 'wait' ? 'waiting for you' : 'working'}, ${s.id})`).join(', ')
    + '. End what the test started (answer it, stop it, or wait for its turn to end) before the test does.');
}
const send = async text => { await page.fill('#input', text); await page.press('#input', 'Enter'); };
const more = async k => { await page.click('#bMore'); if (['copyid', 'report', 'delete'].includes(k)) await page.click('#hmenu [data-h=more]'); await page.click(`#hmenu [data-h="${k}"]`); };   // one of the header's actions in ⋮
const startNew = async (text, pick = {}) => {
  await page.click('#newSess');
  if (pick.project) { await page.click('#pProject'); await page.click(`#mProject .item:has-text("${pick.project}")`); }
  if (pick.profile) { await page.click('#pProfile'); await page.click(`#mProfile [data-prof="${pick.profile}"]`); }
  await send(text);
};

ui('window: an update shows as a card above the sidebar footer; Update pulls it, Later hides it, Settings says where things stand', async () => {
  const head = () => execFileSync('git', ['-C', sb.app, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
  const tip = execFileSync('git', ['-C', sb.app, 'rev-parse', '@{u}'], { encoding: 'utf8' }).trim();
  await page.waitForSelector('#upd:visible');
  assert.match(await page.locator('#upd .ut').innerText(), /Update ready/);
  assert.match(await page.locator('#upd .ud').innerText(), /2 new changes|Restarting stops/);
  const box = await page.locator('#upd').boundingBox(), foot = await page.locator('.side-foot').boundingBox();
  const list = await page.locator('#list').boundingBox();
  assert.ok(box.y + box.height <= foot.y && list.y + list.height <= box.y, 'the card sits above the footer, below the list');
  // no window around the page (a browser tab), so it updates and then asks for a restart by hand
  await page.click('#upd [data-u=go]');
  await page.waitForSelector('#upd .ut:has-text("Updated")');
  assert.match(await page.locator('#upd .ud').innerText(), /Restart Workwood to use it/);
  assert.equal(head(), tip);
  await page.click('#upd [data-u=later]');
  await page.waitForSelector('#upd', { state: 'hidden' });
  await page.click('#bGear'); await page.click('#stabs [data-st="3"]');
  await page.waitForSelector('#sUpd:has-text("Updated. Restart Workwood to use it.")');
  await page.click('#dClose');
});

ui('window: shows the inbox by project, the opened conversation, and the limits under the message box always, or only when near', async () => {
  await page.waitForSelector('.me:has-text("Tidy the alpha readme")');
  const groups = await page.locator('.grp b').allInnerTexts();
  assert.ok(groups.includes('alpha') && groups.includes('beta') && new Set(groups).size === groups.length, groups.join());
  assert.equal(await page.locator(`.sess[data-id="${sb.sessions.alphaOld}"]`).count(), 0);   // cleared itself; still found by search
  assert.equal(await page.locator('#title').innerText(), 'Tidy the alpha readme');
  assert.equal(await page.locator('#hTile').getAttribute('data-tip'), 'alpha');
  assert.match(await page.locator('.tfoot').innerText(), / · 3m 12s/);
  assert.equal(await page.locator('#pProfile').innerText(), 'live');
  // both limits show all the time; the profile menu and Settings turn that off, and then only one that is near does
  const lim = async () => (await page.locator('#lim').innerText()).replace(/\s+/g, ' ').trim();
  assert.match(await lim(), /5h ?34% ?7d ?41%/); assert.equal((await state()).prefs.showLimits, true);
  await page.waitForTimeout(360);                                                 // the cog takes two presses this close for one, and the test before pressed it
  await page.click('#bGear'); await page.click('#stabs [data-st="5"]'); await page.click('[data-set=limits].on');
  await page.waitForSelector('[data-set=limits]:not(.on)'); await page.click('#dClose');
  assert.equal(await lim(), ''); assert.equal((await state()).prefs.showLimits, false);
  // near one, only that one
  // read in the same step: a state that arrives in between would put the real number back
  assert.match(await page.evaluate(() => { const p = A.profiles.find(x => x.name === 'live'), was = p.h5; p.h5 = 86; renderComposer(); const t = document.querySelector('#lim').innerText; p.h5 = was; renderComposer(); return t.replace(/\s+/g, ' ').trim(); }), /^5h ?86%$/);
  await page.click('#pProfile');
  await page.mouse.move(5, 5); await page.click('#mProfile [data-liminfo]');            // the mark says what the setting does, and changes nothing
  await page.waitForSelector('#tip:has-text("On by default")'); assert.equal((await state()).prefs.showLimits, false);
  await page.click('#mProfile [role=switch]');
  await page.waitForSelector('#mProfile [data-showlim][aria-checked=true]'); await page.keyboard.press('Escape');
  assert.match(await lim(), /5h ?34% ?7d ?41%/);
  // the last reply's size; opening a session does not start Claude Code to count it (that waits for the breakdown)
  await page.waitForFunction(() => document.querySelector('#pCtx').innerText.trim() === '21%');
  assert.match(await page.locator('#pCtx').getAttribute('data-tip'), /42k of 200k/);
  await sleep(500);
  assert.ok(!readLog(sb).some(l => l.includes(`resume=${sb.sessions.alphaLive}`)), readLog(sb).join('|'));
  await page.waitForSelector('.sess .xb');
  assert.equal(await page.locator('.sess .xb').count(), 1);
  assert.equal(await page.locator(`.sess[data-id="${sb.sessions.alphaOutside}"] .pdot.w`).count(), 1);
});

ui('window: the message box keeps a draft per session: it never follows you to another session, and comes back with the one it was written in', async () => {
  const row = id => page.locator(`.sess[data-id="${id}"]`);
  await page.click(`.sess[data-id="${sb.sessions.alphaLive}"]`);
  await page.waitForSelector('.me:has-text("Tidy the alpha readme")');
  await page.fill('#input', 'Yes, keep the QR code');
  await row(sb.sessions.betaOther).click();
  await page.waitForFunction(() => document.querySelector('#input').value === '');
  assert.equal(await row(sb.sessions.alphaLive).locator('.l2 .dft').innerText(), 'Draft');
  assert.match(await row(sb.sessions.alphaLive).locator('.l2').innerText(), /Yes, keep the QR code/);
  await page.fill('#input', 'For beta');
  await page.click('#newSess');
  assert.equal(await page.inputValue('#input'), '');
  await page.fill('#input', 'A new one');
  await row(sb.sessions.alphaLive).click();
  assert.equal(await page.inputValue('#input'), 'Yes, keep the QR code');
  assert.equal(await row(sb.sessions.alphaLive).locator('.l2 .dft').count(), 0);   // not on the session you are in
  assert.equal(await row(sb.sessions.betaOther).locator('.l2 .dft').count(), 1);
  // kept over a reload
  await page.waitForFunction(() => JSON.parse(localStorage.getItem('ww.drafts') || '{}').new?.text === 'A new one');
  await page.reload(); await page.waitForSelector('.me:has-text("Tidy the alpha readme")');
  assert.equal(await page.inputValue('#input'), 'Yes, keep the QR code');
  await page.click('#newSess'); assert.equal(await page.inputValue('#input'), 'A new one');
  // an emptied box is no draft
  await page.fill('#input', '');
  await row(sb.sessions.betaOther).click(); assert.equal(await page.inputValue('#input'), 'For beta');
  await page.fill('#input', '');
  await row(sb.sessions.alphaLive).click(); await page.fill('#input', '');
  await page.waitForSelector('.sess .l2 .dft', { state: 'detached' });
  await page.waitForFunction(() => localStorage.getItem('ww.drafts') === '{}');
});

ui('window: New session is a plain message box with the projects to pick from, what was typed there kept; Ctrl N does the same', async () => {
  const row = id => page.locator(`.sess[data-id="${sb.sessions.alphaLive}"]`);
  await row().click(); await page.waitForSelector('.me:has-text("Tidy the alpha readme")');
  await page.click('#newSess');
  await page.waitForSelector('#newSess.on'); assert.equal(await page.locator('#newBtn.on').count(), 0);
  assert.equal(await page.locator('#dash').isHidden(), true); assert.equal(await page.evaluate(() => document.activeElement?.id), 'input');   // ready to type
  await page.fill('#npQ', 'bet'); await page.waitForFunction(() => [...document.querySelectorAll('#npick [data-np]')].every(b => /beta/.test(b.innerText)));
  await page.press('#npQ', 'Escape'); await page.waitForSelector('#npick [data-np$="/alpha"]');
  await page.click('#npick [data-np$="/beta"]'); await page.waitForSelector('#npick .on:has-text("beta")');
  assert.equal(await page.evaluate(() => V.project), sb.projects.beta);
  await page.click('#npick [data-npo]'); await page.click('#mProject .item:has-text("alpha")');
  await page.waitForSelector('#npick .on:has-text("alpha")'); await page.focus('#input');
  assert.equal(await page.evaluate(() => document.activeElement?.id), 'input');
  await page.fill('#input', 'Half typed');
  await page.click('#newSess');   // there already: the words stay
  assert.equal(await page.inputValue('#input'), 'Half typed');
  await row().click(); await page.waitForSelector('.me:has-text("Tidy the alpha readme")');
  await page.locator('#scroll').click({ position: { x: 5, y: 5 } });
  await page.keyboard.press('Control+n');
  await page.waitForSelector('#newSess.on');
  assert.equal(await page.inputValue('#input'), 'Half typed');
  assert.equal(await page.evaluate(() => document.activeElement?.id), 'input');
  await page.fill('#input', '');
  await row().click(); await page.waitForSelector('.me:has-text("Tidy the alpha readme")');
});

ui('window: the line under the message box lets things go as it narrows, and never overflows', async () => {
  const at = w => page.evaluate(async w => {
    const c = document.querySelector('.composer'); c.style.width = w + 'px'; await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
    const sup = c.querySelector('.support'), shown = s => { const e = document.querySelector(s); return !!e && e.getClientRects().length > 0; };
    return { over: sup.scrollWidth - sup.clientWidth, bars: shown('#lim .bar'), eff: shown('#pModel .eff'), d7: [...document.querySelectorAll('#lim .m')].filter(m => m.getClientRects().length).length,
      mode: shown('#pMode .lbl'), pct: shown('#pCtx .pct'), name: shown('#pProfile .nm>span'), initial: getComputedStyle(document.querySelector('#pProfile .nm'), '::before').display !== 'none', text: sup.innerText.replace(/\s+/g, ' ') };
  }, w);
  // the widths depend on the words in it, so what counts is the order they go in, and that nothing ever overflows
  const fits = async (from, to) => { const seen = []; for (let w = from; w >= to; w -= 10) { const r = await at(w); assert.ok(r.over <= 1, `${w}px overflows by ${r.over}px: ${r.text}`); seen.push(r); } return seen; };
  const order = seen => { const gone = k => { const i = seen.findIndex(r => k === 'd7' ? r.d7 < 2 : k === 'initial' ? r.initial : !r[k]); return i < 0 ? 999 : i; };
    const at = ['bars', 'eff', 'd7', 'mode', 'initial'].map(gone); assert.deepEqual(at, [...at].sort((a, b) => a - b), JSON.stringify(at)); assert.equal(gone('mode'), gone('pct')); return at; };
  try {
    let seen = await fits(760, 300), r = seen[0];
    assert.ok(r.bars && r.eff && r.d7 === 2 && r.mode && r.pct && r.name && !r.initial, JSON.stringify(r));   // room for everything
    order(seen); r = seen.find(x => x.d7 === 1); if (r) assert.match(r.text, /7d 41%/);                       // the fuller window is the one kept
    // the longest labels it can show, and what the last turn took
    await page.evaluate(() => { document.querySelector('#pProfile .nm>span').textContent = 'erhards'; document.querySelector('#pMode .lbl').textContent = 'Accept edits';
      document.querySelector('#pModel .eff').innerHTML = ' <i>·</i> Medium'; document.querySelector('#pCtx .pct').textContent = '100%'; const c = document.querySelector('#lcost'); c.hidden = false; c.textContent = '+12%'; fitSoon(); });
    assert.ok(order(await fits(800, 260))[2] < 999, 'the narrowest lets a limit go');
  } finally { await page.evaluate(() => { document.querySelector('.composer').style.width = ''; renderComposer(); }); }
});

ui('window: a chart in an answer is drawn, tells its values on hover and with the arrow keys, and as numbers; one that does not hold together stays code', async () => {
  const draw = src => page.evaluate(s => { V.items = V.items.filter(i => i.n !== 9e6).concat({ kind: 'assistant', n: 9e6, text: s }); renderThread(); document.querySelector('[data-k=i9000000]').scrollIntoView(); }, src);
  const c = o => '```chart\n' + JSON.stringify(o) + '\n```', T = '#thread>[data-k=i9000000] ';
  const line = { type: 'line', title: 'Time <b>', unit: 'ms', x: ['Jan', 'Feb', 'Mar', 'Apr'], series: [{ name: 'Median', values: [120, null, 90, 80] }, { name: '95th', values: [400, 420, 300, 310] }], mark: { x: 'Mar', label: 'New server' } };
  try {
    await draw('Before.\n\n' + c(line) + '\n\nAfter.');
    assert.equal(await page.locator(T + '.fg header b').innerText(), 'Time <b>');                          // text, never markup
    assert.equal(await page.locator(T + 'polyline').count(), 2);                                             // the gap breaks the first line: a dot, then a line
    assert.equal(await page.locator(T + 'circle.xpt1').count(), 1);
    assert.match(await page.locator(T + '.xpt svg').textContent(), /New server/);
    const b = await page.locator(T + '.xpt').boundingBox(); await page.mouse.move(b.x + 60, b.y + 60);
    await page.waitForFunction(() => document.querySelector('[data-k=i9000000] .ctip:not([hidden])')?.textContent === 'Jan120Median40095th');
    await page.mouse.move(5, 5); await page.waitForSelector(T + '.ctip', { state: 'hidden' });
    await page.focus(T + '.xpt'); await page.keyboard.press('ArrowRight'); await page.keyboard.press('ArrowRight');
    assert.equal(await page.locator(T + '.ctip').textContent(), 'Feb–Median42095th');
    await page.click(T + '[data-chv="1"]'); assert.equal(await page.locator(T + '.xpt').isHidden(), true);
    assert.deepEqual(await page.locator(T + '.cv1 tr:nth-child(3) td').allInnerTexts(), ['Feb', '–', '420']);
    await draw(c({ type: 'share', title: 'Disk', unit: 'GB', x: ['videos', 'logs'], series: [{ name: 'Size', values: [300, 100] }] }) + '\n\n' + c({ type: 'bar', x: ['up', 'down'], series: [{ name: 'Change', values: [10, -10] }] }));
    assert.deepEqual(await page.locator(T + '.fg >> nth=0 >> tr:nth-child(2) td.n').allInnerTexts(), ['300', '75%']);
    assert.deepEqual(await page.locator(T + '.fg >> nth=1 >> .br2 i').evaluateAll(l => l.map(i => [i.style.marginLeft, i.style.width])), [['50%', '50%'], ['0%', '50%']]);
    for (const bad of [{ ...line, series: [{ name: 'x', values: [1] }] }, { ...line, type: 'pie' }, { ...line, series: [{ name: 'x', values: [1, 2, 3, '4'] }] }]) { await draw(c(bad)); assert.equal(await page.locator(T + '.fg').count(), 0); assert.equal(await page.locator(T + 'pre').count(), 1); }
    // a table: numbers to the right, words not
    await draw('| Server | Cost | Note |\n|---|---|---|\n| Old | €20 | slow |\n| New | 1,240 | fast |');
    assert.deepEqual(await page.locator(T + 'th').evaluateAll(l => l.map(t => t.className)), ['', 'n', '']);
  } finally { await page.evaluate(() => { V.items = V.items.filter(i => i.n !== 9e6); renderThread(); }); }
});

ui('window: steps expand when the activity line is clicked', async () => {
  await page.click('.act');
  assert.match((await page.locator('.steps').innerText()).replace(/\s+/g, ' '), /Read README\.md/);
  await page.click('.act');
  assert.equal(await page.locator('.steps').count(), 0);
});

ui('window: servers: one press on Serve starts them, the list and the drawer follow, the Servers page has each once by folder, and one started in a terminal is asked about before it stops', async () => {
  const wt = path.join(sb.projects.beta, '.claude', 'worktrees', 'beta-site'), genv = { ...process.env, HOME: sb.home, GIT_CONFIG_NOSYSTEM: '1' };
  fs.appendFileSync(path.join(sb.projects.beta, '.git', 'info', 'exclude'), '.claude/\n');
  execFileSync('git', ['-C', sb.projects.beta, 'worktree', 'add', '-q', '-b', 'site', wt], { env: genv, stdio: 'ignore' });
  fs.writeFileSync(path.join(wt, 'index.html'), '<!doctype html><title>Site</title><h1>The site</h1>');
  fs.writeFileSync(path.join(wt, 'Procfile'), 'web: python3 -m http.server $PORT --bind 127.0.0.1\nworker: sleep 600\nbroken: echo "Error: no such table"; exit 3\n');
  fs.mkdirSync(path.join(wt, '.workwood'));
  fs.writeFileSync(path.join(wt, '.workwood', 'servers.json'), '{ "setup": "test -f ready || { echo The database was not found.; exit 4; }" }');
  sb.projects.betaSite = wt;
  const id = addSession(sb, 'betaSite', 'live', 'Work on the site', 'ok', 4), row = `.sess[data-id="${id}"]`, card = `#srvpg .sv-fc[data-k="${wt}"]`;
  await idle(await newSession('nudge a refresh'));
  await until(() => listed(id), 'the worktree session', 15000);
  assert.equal((await svc.call(`sessions/${id}/send`, { text: 'hello' })).status, 200); await idle(id);   // worked on here: in the inbox
  await page.waitForSelector(row, { timeout: 15000 }); await page.click(row);
  const here = async () => (await state()).servers?.[wt], pop = n => `#srvpop .sv-row:has(b:has-text("${n}"))`;
  const pids = [];
  try {
    // nothing runs: Serve, in ⋮, with an arrow to choose; the arrow lists them. Pinned, it is an icon in the header too
    const serveRow = async (h, to) => { await page.click('#bMore'); await page.waitForSelector(`#hmenu [data-h="serve"]${h}`, { timeout: 15000 }); if (to) await page.click(`#hmenu [data-h="serve"]${to === true ? '' : ' ' + to}`); else await page.keyboard.press('Escape'); };
    await page.click('#bMore'); assert.equal(await page.locator('#bServe').isVisible(), false);
    await page.click('#hmenu [data-hpin="serve"]'); await page.waitForSelector('#bServe:visible'); await page.click('#hmenu [data-hpin="serve"]'); await page.waitForSelector('#bServe', { state: 'hidden' }); await page.keyboard.press('Escape');
    assert.equal(await page.locator('#tray').isHidden(), true);
    assert.match(await page.locator('#bServe').getAttribute('data-tip'), /^Start web, worker and broken$/);
    await serveRow(':has-text("Serve")', '[data-hlist]');
    await page.waitForSelector('#srvpop .sv-ph:has-text("beta-site")');
    assert.deepEqual((await page.locator('#srvpop .sv-row').allInnerTexts()).map(x => x.replace(/\s+/g, ' ').trim()).slice(0, 3).map(x => x.replace(/ :\d+/, '')), ['web Not running Start', 'worker Not running Start', 'broken Not running Start']);
    await page.waitForSelector('#srvpop .sv-note:has-text("First time in this worktree")');
    await page.keyboard.press('Escape'); await page.waitForSelector('#srvpop', { state: 'hidden' });
    // one press starts them all, its setup first; that fails and says why, and the agent can be asked: a draft, not sent
    await serveRow('', true);
    await page.waitForSelector('#srvpop .sv-err:has-text("The database was not found.")', { timeout: 15000 });
    assert.equal(await page.locator('#oops').isHidden(), true, 'said once, in the list');
    await page.click('#srvpop [data-srvfixs]');
    assert.match(await page.locator('#input').inputValue(), /setup failed here .*The database was not found\. Please fix it\.$/);
    await page.fill('#input', '');
    // tried again, they start; the one that falls over says so
    fs.writeFileSync(path.join(wt, 'ready'), '');
    await serveRow('', true); await page.click('#srvpop [data-srvserve]:has-text("Try again")');
    const web = await until(async () => (await here())?.list.find(x => x.name === 'web' && x.ports.length), 'web up', 15000), port = web.ports[0];
    await page.waitForFunction(m => SRVB?.meta === m && SRVB.err, `:${port} +1`, { timeout: 15000 });
    await page.waitForSelector(`${pop('broken')} .sv-st.err`);
    assert.equal(await page.locator(`${pop('web')} a[href="http://localhost:${port}/"]`).count(), 1, 'Open opens the page');
    await page.waitForSelector(`${pop('web')} .sv-pic iframe`, { timeout: 15000 });   // its page, small; the worker has none
    assert.equal(await page.locator(`${pop('worker')} .sv-pic iframe`).count(), 0);
    assert.equal(await page.locator('#tray').isHidden(), true, 'servers stay out of the message box');
    assert.deepEqual(await page.evaluate(() => window.wwBackground()), [{ title: 'Servers in beta-site', n: 2 }], 'quitting asks about them');
    await page.waitForSelector(`${row} .l2:has-text("2 still running")`);
    assert.equal(await page.locator(`${row} .bgc.sv`).getAttribute('data-tip'), `web :${port}, worker running`);
    await page.waitForSelector('#bServers:visible #srvN:has-text("2"):has(.dot)');
    // a row opens its drawer: what it printed, where it is and who uses it
    await page.click(`${pop('web')} [data-srvd]`);
    await page.waitForSelector('#svS:visible h2:has-text("web")');
    await page.waitForFunction(p => (document.querySelector('#svS [data-srvout]')?.textContent || '').includes('port ' + p), port);
    assert.match(await page.locator('#svS .sv-facts').innerText(), /By Workwood[\s\S]*beta, worktree beta-site[\s\S]*Work on the site/);
    // the picture of its page is not loaded again by what happens around it
    await page.evaluate(() => { document.querySelector('#svS iframe').mark = 1; });
    await serveRow(`:has-text(":${port} +1"):has(.sv-dot.err)`, true); await page.click(`${pop('worker')} [data-srvd]`);
    await page.waitForSelector('#svS h2:has-text("worker")');
    await page.click('#svS [data-srvstop]');
    await page.waitForSelector('#svS .hero2 .sv-st.off', { timeout: 15000 });
    await serveRow(`:has-text(":${port}"):not(:has-text("+1"))`);
    await page.click('#svS [data-srvgo]:has-text("Start")');
    await page.waitForSelector('#svS .hero2 .sv-st.run', { timeout: 15000 });
    // why one stopped, and its draft for the agent
    await serveRow('', true); await page.click(`${pop('broken')} [data-srvd]`);
    await page.waitForSelector('#svS .bdy2 .sv-err:has-text("Error: no such table")');
    await page.click('#svS [data-srvfix]');
    assert.equal(await page.locator('#input').inputValue(), 'The broken server stopped: Error: no such table. Please fix it.');
    await page.fill('#input', '');
    await page.click('#svS [data-srvx]'); await page.waitForSelector('#svS', { state: 'hidden' });

    // the Servers page: the folder under its project, with the session that uses it; one started in a terminal is asked about
    const { spawn } = await import('node:child_process');
    const mine = spawn('/bin/sh', ['-c', 'python3 -m http.server 4729 --bind 127.0.0.1; true'], { cwd: wt, detached: true, stdio: 'ignore' }); mine.unref(); pids.push(mine.pid);
    await page.waitForSelector('#srvN:has-text("3")', { timeout: 15000 });
    await page.click('#bServers');
    await page.waitForSelector('#srvpg:visible .sv-h h1:has-text("Three servers running, one stopped with an error")');
    assert.equal(await page.locator('#bServers.on').count(), 1);
    assert.equal(await page.locator(`.sess.sel`).count(), 0, 'the session is not marked while the page covers it');
    await page.waitForSelector(`${card} .us:has-text("Work on the site")`);
    assert.equal(await page.locator(`${card} .sv-row`).count(), 4);
    assert.equal(await page.locator('#srvpg [data-srvun]').count(), 0, 'all of them are used');
    await page.waitForSelector('#srvpg .sv-no:has-text("alpha") [data-srvask]');
    const yours = `${card} .sv-row:has-text("in a terminal")`;
    await page.waitForSelector(`${yours} .pt:has-text(":4729")`);
    await page.click(`${yours} [data-srvd]`);
    await page.waitForSelector('#svP:visible .askd:has-text("in the terminal you started it from")');
    await page.click(`${yours} [data-srvstop]`);
    await page.waitForSelector('#srvm:visible:has-text("You started it in a terminal")');
    await page.keyboard.press('Escape'); assert.equal(await page.locator('#srvm').isHidden(), true);
    await page.click(`${yours} [data-srvstop]`); await page.click('#srvm [data-srvyes]');
    await page.waitForSelector(yours, { state: 'detached', timeout: 15000 });
    await page.waitForSelector('#svP', { state: 'hidden' });   // its drawer goes with it
    // Stop all, then Serve from the page; Esc leaves the drawer, then the page; a session's name opens it
    await page.click(`${card} [data-srvstopall]`);
    await page.waitForFunction(k => !document.querySelector(`#srvpg .sv-fc[data-k="${k}"] .sv-st:is(.run,.end)`), wt, { timeout: 15000 });
    await page.click(`${card} [data-srvgo] >> nth=0`);
    await page.waitForSelector(`${card} .sv-st.run`, { timeout: 15000 });
    await page.click(`${card} [data-srvd] >> nth=0`); await page.waitForSelector('#svP:visible');
    await page.keyboard.press('Escape'); await page.waitForSelector('#svP', { state: 'hidden' });
    await page.keyboard.press('Escape'); await page.waitForSelector('#srvpg', { state: 'hidden' });
    await page.click('#bServers'); await page.click(`${card} .us [data-srvsess]`);
    await page.waitForSelector('#srvpg', { state: 'hidden' });
    // a project that lists none: a message for an agent, in a new session there, for you to send
    await page.click('#bServers'); await page.click('#srvpg .sv-no:has-text("alpha") [data-srvask]');
    await page.waitForSelector('#srvpg', { state: 'hidden' });
    assert.match(await page.locator('#input').inputValue(), /^List this project’s servers for Workwood/);
    await page.fill('#input', ''); await page.click(row);

    // the agent serves: its answer has the servers as they are now
    for (const x of (await here())?.list || []) await svc.call('servers/stop', { top: wt, id: x.id });
    await page.waitForSelector('#bServe[data-do="serve"]', { state: 'attached' });
    await page.fill('#input', '/ser');
    await page.waitForSelector('#slash .skr:has-text("/serve")');
    await page.fill('#input', '');
    await page.click(row, { button: 'right' });
    await page.click('#smenu [data-do="serve"]');
    await page.waitForSelector(`${pop('worker')} [data-srvgo]`);
    await page.mouse.click(5, 5);
    assert.equal(await page.locator('.sv-card').count(), 0);
    await send('SERVE serve worker'); await idle(id);
    await page.waitForSelector('.sv-card:visible header:has-text("Serving")', { timeout: 15000 });
    await page.waitForSelector('.sv-card .sv-row:has-text("worker") .sv-st.run');
    assert.equal(await page.evaluate(() => { const c = document.querySelector('.sv-card'), a = [...document.querySelectorAll('#thread .ai')].pop(); return !!(c.compareDocumentPosition(a) & Node.DOCUMENT_POSITION_FOLLOWING); }), true, 'above the answer');
    await until(async () => (await here())?.list.find(x => x.name === 'worker' && x.state !== 'exited'), 'the worker', 15000);

    // marked done while another session in the inbox works in the same folder: the worker is still used, no offer
    const id2 = addSession(sb, 'betaSite', 'live', 'Another look at the site', 'ok', 4), row2 = `.sess[data-id="${id2}"]`;
    await idle(await newSession('nudge a refresh'));
    await until(() => listed(id2), 'the second worktree session', 15000);
    assert.equal((await svc.call(`sessions/${id2}/send`, { text: 'hello' })).status, 200); await idle(id2);
    await page.waitForSelector(row2, { timeout: 15000 });
    // the Servers page has the folder once, with both sessions: one named, the other counted
    await page.click('#bServers');
    await page.waitForSelector(`${card} .us:has-text("and 1 more")`);
    assert.equal(await page.locator('#srvpg .sv-row:has-text("worker")').count(), 1, 'a shared server is listed once');
    await page.keyboard.press('Escape'); await page.waitForSelector('#srvpg', { state: 'hidden' });
    await page.click(row); await page.keyboard.press('Control+d');
    await page.waitForSelector(row, { state: 'detached' });
    await page.waitForTimeout(300);
    assert.equal(await page.locator('#dtoast [data-dtstop]').count(), 0, 'another session uses it');
    // the last one there marked done: the toast offers to stop what it leaves, and Stop does
    await page.click(row2); await page.keyboard.press('Control+d');
    await page.waitForSelector('#dtoast:visible:has-text("Another look at the site is done. worker runs on, used by no other session.")');
    await page.click('#dtoast [data-dtstop]:has-text("Stop it")');
    await page.waitForSelector('#dtoast', { state: 'hidden' });
    await until(async () => !(await here())?.list.some(x => x.name === 'worker' && x.state !== 'exited'), 'the worker to stop', 15000);
  } finally {
    for (const p of pids) try { process.kill(-p); } catch {}
    for (const x of (await here())?.list || []) await svc.call('servers/stop', { top: wt, id: x.id });
    execFileSync('git', ['-C', sb.projects.beta, 'worktree', 'remove', '--force', wt], { env: genv, stdio: 'ignore' });
  }
});

ui('window: a reply with a list inside a list shows it nested', async () => {
  const id = await newSession('nested\n\n- Output:\n  - a successful one\n  - a failed one\n    1. deeper\n- Back out'), row = `.sess[data-id="${id}"]`;
  await idle(id); await page.waitForSelector(row); await page.click(row);
  await page.waitForSelector('.ai ul');
  assert.deepEqual(await page.locator('.ai > ul > li').evaluateAll(l => l.map(li => li.firstChild.textContent.trim())), ['Output:', 'Back out']);
  assert.deepEqual(await page.locator('.ai > ul > li > ul > li').evaluateAll(l => l.map(li => li.firstChild.textContent.trim())), ['a successful one', 'a failed one']);
  assert.equal(await page.locator('.ai ul ul ol li').innerText(), 'deeper');
});

ui('window: background work: a tray over the message box that opens to a row per task, a badge in the sidebar, each task\'s output in the side panel', async () => {
  const id = await newSession('start BACKGROUND work'), row = `.sess[data-id="${id}"]`;
  await page.waitForSelector(row); await page.click(row);
  await page.waitForSelector('#tray .tl:has-text("2 running")');
  assert.equal(await page.locator('#tray .bt1').count(), 0, 'the tray starts closed');
  assert.equal(await page.locator('#tray .tnm').innerText(), 'Start the dev server · Watch the tests');
  await page.waitForSelector(`${row}:has(.bgc) .l2:has-text("2 still running")`);
  // the helper it waited for is a row in the work of its turn; a click opens all it did
  await page.click('.acts .act'); await page.waitForSelector('.hpc header:has-text("1 helper"):has-text("done")');
  assert.match(await page.locator('.hprow').innerText(), /Map the code\s+Found it in README\.md\./);
  await page.click('.hprow'); await page.waitForSelector('#tkS .hfind, #tkS .hrep:has-text("Found it in README.md.")');
  assert.match((await page.locator('#tkS .mt2').innerText()).replace(/\s+/g, ' '), /Done .* 22k tokens/);
  assert.match(await page.locator('#tkS .htl').innerText(), /Read README\.md/); assert.match(await page.locator('#tkS .askd').innerText(), /Find the readme\./);
  await page.click('#tkS [data-tkx]'); await page.waitForSelector('#tkw', { state: 'hidden' });
  await page.click('#tray [data-tray]');   // opens in place: a row per task, servers not among them
  await page.waitForSelector('#tray.open .bt1:has-text("Start the dev server"):has-text("ready on http://localhost:4310")');
  assert.equal(await page.locator('#tray .bt1').count(), 2);
  await page.click('#tray [data-tk="toolu_dev"]');
  await page.waitForFunction(() => /Error: port in use|ready on/.test(document.querySelector('#tkS [data-tkout]')?.textContent || ''));
  // the monitor's event shows in the conversation, before the reply it woke
  await page.waitForSelector('.bgn.monitor:has-text("FAIL parser test")');
  await page.waitForSelector('.evt.bad:has-text("Start the dev server failed with exit code 1")');
  await page.waitForSelector('#tray .tl:has-text("1 running")');
  assert.equal(await page.locator('#tray .bt1').count(), 1);
  // the drawer stays on the one that ended, with what it printed
  await page.waitForSelector('#tkS .mt2:has-text("Failed")'); assert.match(await page.locator('#tkS [data-tkout]').innerText(), /ready on/);
  await page.click('#tray .bt1:has-text("Watch the tests") [data-bgstop]');
  await page.waitForSelector('#tray', { state: 'hidden' });
  await page.waitForFunction(r => !document.querySelector(r + ' .bgc'), row);
  await page.click('#tkS [data-tkx]'); assert.equal(await page.locator('#tkw').isHidden(), true);
});

test('a command without a description is said in plain words', async () => {
  const { gistOf } = await import('../service/gist.mjs'), said = c => { const g = gistOf(c); return g && `${g.p} ${g.q}`; };
  for (const [cmd, want] of [
    ['cd /home/me/shop; sed -n 1,80p ui/app.js | cut -c1-900; echo ---', 'Read app.js'],
    ['cd x && grep -nE "endedHtml|sysHtml" ui/app.js | head', 'Searched app.js for “endedHtml”, “sysHtml”'],
    ["python3 - <<'E'\np='ui/app.css';s=open(p).read()\nopen(p,'w').write(s.replace('rm -rf /','b'))\nE\nnpm test 2>&1 | tail -5", 'Edited app.css, then ran the tests'],
    ['git add -A && git commit -qm "$(cat <<\'EOF\'\nSay "rm -rf x"; git push (soon\nEOF\n)"', 'Committed the changes'],
    ['cat notes.md; rm -rf src/old', 'Deleted old'], ['rm -rf $DIR/x', 'Deleted files'], ['X=$(git push origin main 2>&1); echo "$X"', 'Pushed to the remote'],
    ['node --test tests/a.test.mjs > /tmp/a.log 2>&1', 'Ran the tests in a.test.mjs'], ['terraform apply -auto-approve', 'Ran terraform apply'], ['cd /tmp; echo hi', null], ['', null]]) assert.equal(said(cmd), want, cmd);
  assert.deepEqual(gistOf('sed -i s/a/b/ a.css; npm test'), { v: 'Editing', w: 'a.css, then running the tests', p: 'Edited', q: 'a.css, then ran the tests' });
});

test('a chained command is cut into its parts: each with its words, where it stands, and whether it surely ran', async () => {
  const { planOf } = await import('../service/gist.mjs');
  const parts = c => planOf(c)?.parts.map(p => [p.b, p.w, c.slice(...p.r).trim(), [p.minor && 'minor', p.f && 'f', p.n && 'n'].filter(Boolean).join(' ')].join(' | ')) ?? null;
  assert.deepEqual(parts('cd /x && sed -i s/1/2/ ui/app.css && npm test 2>&1 | tail -5 && git commit -qm "Say && so"'),
    ['Edit | app.css | sed -i s/1/2/ ui/app.css | n', 'Run | the tests | npm test 2>&1 | tail -5 | n', 'Commit | the changes | git commit -qm "Say && so" | n']);
  assert.deepEqual(parts("python3 - <<'E'\nopen('a.css','w').write('x')\nE\nnpm test; git push || true"),
    ["Edit | a.css | python3 - <<'E'\nopen('a.css','w').write('x')\nE | f", 'Run | the tests | npm test | f', 'Push | to the remote | git push | f']);
  // a loop is one, a pair of brackets is not in the way, a wait shows only once it takes time
  assert.deepEqual(parts('for i in 1 2; do npm test; done; sleep 5; (cd a && git push)'),
    ['Run | the tests | for i in 1 2; do npm test; done | f', 'Wait |  | sleep 5 | minor f', 'Push | to the remote | git push | n']);
  assert.equal(parts('cd x && npm test'), null); assert.equal(parts('echo hi; echo ho'), null); assert.equal(parts(''), null);
});

ui('window: a chained command is an item for each part, the one that runs lit; done it is one line, failed it says where; the command is a click away', async () => {
  const gates = fs.mkdtempSync(path.join(os.tmpdir(), 'ww-chain-')), go = (dir, name, code = 0) => { fs.writeFileSync(path.join(dir, 'n'), String(code)); fs.renameSync(path.join(dir, 'n'), path.join(dir, name)); };
  const rows = () => page.$$eval('.acts .step .sth', es => es.map(e => [/i-(\w+)/.exec(e.className)[1], [...e.querySelectorAll('b,.std')].map(x => x.textContent).join(' ')].join(': ')));
  const lit = t => page.waitForFunction(t => document.querySelector('.step .i-run .std')?.textContent === t, t);
  try {
    const id = await newSession('CHAIN ' + gates), row = `.sess[data-id="${id}"]`; await page.waitForSelector(row); await page.click(row);
    await lit('the tests');
    assert.deepEqual(await rows(), ['ok: Edited app.css', 'run: Running the tests', 'next: Run npm run build', 'next: Run npm run publish']);
    assert.equal(await page.locator('.step .cbk').count(), 0, 'no command until it is asked for');
    assert.equal((await session(id)).run.activity, 'Running the tests');
    const c1 = await page.locator('.i-run .el.live').innerText(); await page.waitForTimeout(300); assert.notEqual(await page.locator('.i-run .el.live').innerText(), c1);
    await page.click('.i-run'); assert.equal(await page.locator('.step .cbk pre').innerText(), '$ npm test');
    go(gates, 'test'); await lit('npm run build');
    assert.deepEqual(await rows(), ['ok: Edited app.css', 'ok: Ran the tests', 'run: Running npm run build', 'next: Run npm run publish']);
    if (process.env.SHOT_CHAIN) await page.screenshot({ path: process.env.SHOT_CHAIN });
    go(gates, 'run build'); await lit('npm run publish'); await page.waitForTimeout(400); go(gates, 'run publish');
    await page.waitForSelector('.ai:has-text("Chain done.")'); await idle(id);
    // over, it is one line; a click has its parts, and a click on one its command
    await page.click('.acts .act'); assert.equal((await rows()).length, 1); assert.match((await rows())[0], /^ok: Edited app\.css, /);
    await page.focus('.step .sth'); await page.keyboard.press('Enter');
    assert.deepEqual((await rows()).slice(1), ['ok: Edited app.css', 'ok: Ran the tests', 'ok: Ran npm run build', 'ok: Ran npm run publish']);
    await page.click('.pts .sth:has-text("npm run build")'); await page.waitForSelector('.pts .cbk:has-text("npm run build")');
    // the part that failed, and what did not run for it
    const bad = path.join(gates, 'bad'); fs.mkdirSync(bad);
    const id2 = await newSession('CHAIN ' + bad), row2 = `.sess[data-id="${id2}"]`; await page.waitForSelector(row2); await page.click(row2);
    await lit('the tests'); go(bad, 'test', 3); await page.waitForSelector('.ai:has-text("Chain done.")'); await idle(id2); await page.click('.acts .act');
    assert.deepEqual(await rows(), ['ok: Edited app.css', 'bad: Running the tests failed', 'next: Did not run npm run build', 'next: Did not run npm run publish']);
    assert.equal(await page.locator('.step .stt.bad').innerText(), 'exit 3'); assert.equal(await page.locator('.step .cbo pre').innerText(), 'npm test said this');
    assert.ok(await page.evaluate(() => document.querySelector('.step .cbo').getBoundingClientRect().top < document.querySelector('.i-next').getBoundingClientRect().top), 'what it said is under the part that failed');
    if (process.env.SHOT_CHAIN) { await page.mouse.move(900, 600); await page.waitForTimeout(400); await page.screenshot({ path: process.env.SHOT_CHAIN.replace('.png', '-bad.png') }); }
  } finally { fs.rmSync(gates, { recursive: true, force: true }); }
});

ui('window: a script in the background without a description: a short name in the tray, and a drawer that is not all script', async () => {
  const id = await newSession('leave QUIETBG NONAME running'), row = `.sess[data-id="${id}"]`;
  await page.waitForSelector(row); await page.click(row);
  await page.waitForSelector('#tray .tl:has-text("1 running")');
  const name = await page.locator('#tray .tnm').innerText(); assert.match(name, /^node --test tests\/part-0.*…$/); assert.ok(name.length <= 70);
  await page.click('#tray [data-tray]');
  assert.equal(await page.locator('#tray .bt1 small').innerText(), 'Background command', 'the row says the script once');
  await page.click('#tray [data-tk="toolu_q"]'); await page.waitForSelector('#tkS [data-tkout]:has-text("ready")');
  assert.equal(await page.locator('#tkS h2').innerText(), 'Background command');
  assert.deepEqual(await page.locator('#tkS h3').allInnerTexts(), ['Command', 'Output']);
  const tall = () => page.locator('#tkS .tko').first().evaluate(e => e.clientHeight), cut = await tall(); assert.ok(cut <= 122);
  if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT });
  await page.click('#tkS [data-repall]'); await page.waitForSelector('#tkS [data-repall]:has-text("Show less")'); assert.ok(await tall() > cut);
  await page.click('#tkS [data-bgstop]'); await page.waitForSelector('#tray', { state: 'hidden' });
  assert.equal(await page.locator('#tkS h2').innerText(), 'Background command', 'the same once it is over');
  await page.click('#tkS [data-tkx]');
  // the line it leaves is one line, without the script; as is one whose step is not known, its script escaped
  await page.waitForSelector('#thread .evt');
  assert.equal(await page.locator('#thread .evt').last().evaluate(e => e.querySelector('button>span,span>span').getClientRects().length), 1, 'one line');
  assert.match(await page.locator('#thread .evt').last().innerText(), /^Background command was stopped/);
  // its step says in plain words what it does; one that waits for you, or was refused, shows the command itself
  const { gistOf } = await import('../service/gist.mjs'), cmds = ['cd shop; sed -n 1,80p ui/app.js | cut -c1-900', "grep -nE 'endedHtml|sysHtml' ui/app.js | head", 'sed -i s/a/b/ ui/app.css; npm test', 'git add -A && git commit -qm x'];
  const rows = await page.evaluate(L => { const el = document.createElement('div'); el.className = 'acts'; el.id = 'gistT'; const x = (o, i) => stepHtml({ id: 'g' + i, group: 'run', verb: 'Running', past: 'Ran', what: '', start: 1, end: 900, state: 'ok', ...o }, true);
    el.innerHTML = [...L, { ...L[3], state: 'no' }, { ...L[2], state: 'bad', code: 1 }].map(x).join(''); document.getElementById('thread').append(el); return [...el.querySelectorAll('.sth')].map(e => [...e.children].slice(1, 3).map(c => c.textContent).join(' ')); }, cmds.map(cmd => ({ cmd, gist: gistOf(cmd) })));
  if (process.env.SHOT_ROWS) await page.screenshot({ path: process.env.SHOT_ROWS });
  await page.evaluate(() => document.getElementById('gistT').remove());
  assert.deepEqual(rows, ['Read app.js', 'Searched app.js for “endedHtml”, “sysHtml”', 'Edited app.css, then ran the tests', 'Committed the changes', "Didn't run git add -A && git commit -qm x", 'Editing app.css, then running the tests']);
  const { parseNotification } = await import('../service/transcript.mjs'), said = s => parseNotification(`<task-notification><task-id>t</task-id><status>failed</status><summary>${s}</summary></task-notification>`).summary;
  assert.equal(said('Background command "set -e\ngit rebase main 2&gt;&amp;1 | tail -1" failed with exit code 1'), 'Background command failed with exit code 1');
  assert.equal(said('Background command "npm test 2&gt;&amp;1" completed (exit code 0)'), 'Background command "npm test 2>&1" completed (exit code 0)');
});

ui('window: helpers: a card in the turn with a sign and a bar each, a drawer with all one did, and a permission that says which helper asks', async () => {
  const id = await newSession('HELPERS find out why'), row = `.sess[data-id="${id}"]`;
  await page.waitForSelector(row); await page.click(row);
  await page.waitForSelector('.hpc header:has-text("3 helpers")'); assert.equal(await page.locator('.hprow').count(), 3);
  assert.equal(new Set(await page.locator('.hprow .sgn').evaluateAll(l => l.map(e => e.innerHTML))).size, 3);   // no two signs alike
  await page.waitForSelector('#qcard .by:has-text("Measure on a slow phone")'); await page.waitForSelector('.hprow.wait:has-text("Wants to run a speed check")');
  assert.match(await page.locator('.hpc header').innerText(), /1 working · 1 waiting for you · 1 done/);
  // a helper that is done says what it found; the drawer has the rest, and steps to the next one
  await page.click('.hprow:has-text("Check the photo sizes")'); await page.waitForSelector('#tkS .hfind:has-text("212 photos are four times larger than shown.")');
  await page.waitForSelector('#tkS .hrep b:has-text("410 MB")'); await page.waitForSelector('#tkS .mt2:has-text("Haiku 5.5")'); assert.equal(await page.locator('#tkS .htl li').count(), 2);
  await page.click('#tkS [data-tkn="1"]'); await page.waitForSelector('#tkS .htl li.wait:has-text("Wants to run a speed check")');
  await page.click('#qcard [data-act="allow"]');
  // then what it left running: how far the script is, and the test runs as bars
  await page.waitForSelector('#tray .tl:has-text("2 running")'); await page.waitForSelector('.act:has-text("3 helpers · 2 steps")');
  await page.waitForSelector('.bgn.monitor:has-text("212 passed")'); assert.equal(await page.locator('.bgn.monitor').count(), 1, 'events in a row are one line');
  await page.click('#tray [data-tray]'); await page.waitForSelector('#tray .bt1:has-text("53 of 212 photos") .pgbar');
  assert.deepEqual(await page.locator('#tray .tbars i').evaluateAll(l => l.map(i => i.className)), ['n', '', '']);
  await page.click('#tray [data-tk="toolu_shr"]'); await page.waitForSelector('#tkS .hbig:has-text("53 of 212 photos")');
  await page.focus('#tkS [data-tkx]'); await page.keyboard.press('Escape'); await page.waitForSelector('#tkw', { state: 'hidden' });
  // read again from the history, a helper still has its steps, its model and its report
  const d = (await svc.call(`sessions/${id}/helper?tool=toolu_h2`)).body;
  assert.deepEqual([d.model, d.report, d.steps.map(s => s.what)], ['claude-opus-5-6', 'Every filter change draws all 240 cards again.', ['ProductGrid', 'Grid.tsx', 'Filters.tsx']]);
  assert.equal((await svc.call(`sessions/${id}/helper?tool=toolu_h9&agent=../../x`)).status, 404);
  await svc.call(`sessions/${id}/stop`, { all: true }); await page.waitForSelector('#tray', { state: 'hidden' });
});

ui('window: while a turn runs its steps are open: an item each, with its time, its command a click away; a failure shows its end; one command stops on its own', async () => {
  const id = await newSession('run COMMANDS'), row = `.sess[data-id="${id}"]`;
  await page.waitForSelector(row); await page.click(row);
  await page.waitForSelector('.step.s-run .stx');                                     // open by itself, the running one with a Stop
  assert.equal(await page.locator('.step .cbk').count(), 0);
  await page.click('.step.s-bad .sth'); assert.equal(await page.locator('.step.s-bad .cbk pre').innerText(), '$ node --test tests/ 2>&1 | grep "<fail>"');   // shown as sent, not as markup
  assert.equal(await page.locator('.step.s-bad .stt').innerText(), 'exit 1');
  // a finished step before the newest is one line; a click on it shows its command, another hides it
  assert.equal(await page.locator('.step.s-ok.shut .cbk').count(), 0); assert.match(await page.locator('.step.s-ok .sth').innerText(), /Install what it needs/);
  await page.click('.step.s-ok .sth'); assert.equal(await page.locator('.step.s-ok .cbk pre').innerText(), '$ npm ci');
  await page.click('.step.s-ok .sth'); assert.equal(await page.locator('.step.s-ok .cbk').count(), 0);
  assert.match(await page.locator('.step.s-bad .sth .el').innerText(), /^\d+\.\ds$/);
  assert.equal(await page.locator('.step.s-bad .cbo pre').innerText(), 'line 19\nline 20\nfail 2');
  assert.match(await page.locator('.step.s-run .stl').innerText(), /stops after 10m/);
  // what it does has the first line to itself; the buttons and the limit are under it
  assert.equal(await page.locator('.step.s-run .sth :is(.stx,.stl)').count(), 0);
  assert.ok(await page.evaluate(() => { const r = q => document.querySelector('.step.s-run ' + q).getBoundingClientRect(); return r('.sta').top >= r('.sth').bottom; }));
  const t1 = await page.locator('.step.s-run .el.live').innerText(); await page.waitForTimeout(450);
  assert.notEqual(await page.locator('.step.s-run .el.live').innerText(), t1, 'the clock counts');
  await page.click('.step.s-bad [data-out]');
  await page.waitForFunction(() => /^line 1\n/.test(document.querySelector('.step.s-bad .cbo pre')?.innerText || ''));
  assert.equal(await page.locator('.step.s-run [data-bgstep]').innerText(), 'Background');   // beside Stop, with its label
  await page.click('.step.s-run [data-stopstep]');
  await page.waitForSelector('.ai:has-text("Commands done.")');
  await page.waitForFunction(() => !document.querySelector('.steps'));               // closed again once the turn is over
  await page.click('.acts .act');
  assert.equal(await page.locator('.step.s-stop .stt').innerText(), 'stopped');
  assert.equal(await page.locator('.step.s-stop .cbo pre').innerText(), 'Terminated');
});

ui('window: a long stretch of steps shows only what happens now: the rest is a line that says what was done; finished, each stretch has its time', async () => {
  const id = await newSession('MANYSTEPS'), row = `.sess[data-id="${id}"]`, shot = async n => { if (process.env.SHOT_STEPS) await page.screenshot({ path: process.env.SHOT_STEPS.replace('.png', `-${n}.png`) }); };
  const rows = () => page.$$eval('.acts.cur .sth', es => es.map(e => /i-(\w+)/.exec(e.className)[1] + ': ' + [...e.querySelectorAll('b,.std,.stf')].map(x => x.textContent).join(' ')));
  await page.waitForSelector(row); await page.click(row);
  await page.waitForSelector('.acts.cur [data-step="toolu_long"].s-run');
  // the failure stays with what it said, and so does the background work an earlier stretch started
  const few = ['ok: Read 6 files, ran 2 commands', 'bad: Check the contrast', 'ok: Picture view 3', 'ok: Picture view 4', 'run: Open every page', 'run: Run the whole suite'];
  assert.deepEqual(await rows(), few);
  assert.equal(await page.locator('.acts.cur .s-bad .cbo pre').innerText(), 'contrast 3.9, needs 4.5');
  assert.equal(await page.locator('.acts.cur [data-step="toolu_all"] .stt.bg').innerText(), 'in background');
  await page.waitForSelector('.acts.chaps .chb:has-text("First the tests") .el'); await shot('now');
  // a click has them all, in their order, and they stay while the turn goes on
  await page.click('.nfold .sth'); assert.equal((await rows()).length, 14); assert.equal((await rows())[1], 'ok: Read view-1.md');
  await page.click('.nfold .sth'); assert.deepEqual(await rows(), few); await page.click('.nfold .sth');
  await page.click('[data-stopstep="toolu_long"]'); await page.waitForSelector('.acts.cur .s-stop'); assert.equal((await rows()).length, 14);
  await page.waitForSelector('.ai:has-text("Every view is checked.")'); await idle(id);
  // over: a time on every stretch, the longest one marked, together about what the turn took
  await page.click('.acts .act'); const T = (await page.locator('.chb .el').allInnerTexts()).map(parseFloat);
  assert.equal(T.length, 2); assert.ok(T[0] >= 1 && T[1] >= 1, T.join()); assert.equal(await page.locator('.ch.long').count(), 1);
  assert.deepEqual(await page.locator('.ch.long').evaluate(e => [getComputedStyle(e).position, getComputedStyle(e).pointerEvents]), ['static', 'auto']);   // the star chart's styles are not for these
  await page.click('.chb:has-text("Now every view")'); await shot('done');
  assert.equal(await page.locator('.ch.open .step').count(), 12); assert.equal(await page.locator('.nfold').count(), 0);
  assert.match(await page.locator('.chend').innerText(), /Fold 12 steps\s+\d/);
  await page.click('.chend'); assert.equal(await page.locator('.ch.open').count(), 0);
});

ui('window: a session busy in a terminal has a locked message box', async () => {
  await page.click(`.sess[data-id="${sb.sessions.alphaOutside}"]`);
  await page.waitForSelector('.box.off');
  assert.equal(await page.locator('#input').isDisabled(), true);
  assert.match(await page.locator('#input').getAttribute('placeholder'), /In use in a terminal/);
});

ui('window: the profile menu is a table of 5h and 7d limits, most room first, and reads them again', async () => {
  await page.click(`.sess[data-id="${sb.sessions.alphaLive}"]`);
  await page.waitForSelector('#pProfile span:has-text("live")');
  assert.equal(await page.locator('#pProfile .adot').count(), 0);              // "full" is at its limit, but this session runs on "live"
  await page.click('#pProfile');
  const rows = page.locator('#mProfile .prow');
  assert.equal(await rows.count(), 3);
  assert.deepEqual(await rows.evaluateAll(r => r.map(x => x.dataset.prof)), ['other', 'live', 'full']);   // most room first
  assert.deepEqual(await page.locator('#mProfile .phd span').allInnerTexts(), ['Profile', '5 hours', '7 days', '']);
  const full = page.locator('#mProfile .prow[data-prof="full"]');
  assert.deepEqual(await full.locator('.pc .v').allInnerTexts(), ['100%', '72%']);
  assert.equal(await full.locator('.pc.hot').count(), 1);
  assert.equal(await page.locator('#mProfile .prow[data-prof="live"] .pc .bar b').count(), 2);   // how far each window has run
  await page.waitForSelector('#mProfile .mft .pread:has-text("Updated")');        // next to the refresh button, once a reading an earlier turn started is in
  sb.usage.other = [44, 20]; const from = sb.usageReads.length;
  try {
    await page.click('#mProfile [data-refresh]');
    assert.equal(await page.locator('#mProfile').isHidden(), false);          // the menu stays open
    await page.waitForFunction(() => document.querySelector('#mProfile .prow[data-prof="other"] .pc .v')?.textContent === '44%');
    await page.waitForFunction(() => !document.querySelector('#mProfile .rf.busy'));
    assert.ok(sb.usageReads.slice(from).includes('other'));
  } finally {
    sb.usage.other = [12, 20]; await svc.call('limits/refresh', { profile: 'other' });
    await page.keyboard.press('Escape');
  }
});

ui('window: new session with project and profile menus', async () => {
  const before = readLog(sb).length;
  await startNew('typed in the window', { project: 'beta', profile: 'other' });
  await page.waitForSelector('.ai:has-text("Echo: typed in the window")');
  assert.equal(await page.locator('#hTile').getAttribute('data-tip'), 'beta');
  assert.ok(readLog(sb).slice(before).some(l => /config=other/.test(l)));
  await page.waitForSelector('.tfoot');
});

ui('window: on New session, with the box mid-page, the menus stay whole inside the window', async () => {
  await page.click('#newSess');
  for (const [btn, pop] of [['#pProject', '#mProject'], ['#pProfile', '#mProfile'], ['#pMode', '#mMode'], ['#pModel', '#mModel']]) {
    await page.click(btn); await page.waitForSelector(`${pop}:visible`);
    const r = await page.evaluate(([b, p]) => { const m = document.querySelector(p).getBoundingClientRect(), k = document.querySelector(b).getBoundingClientRect(), a = document.querySelector('#main').getBoundingClientRect();
      return { h: m.height, inside: m.top >= a.top && m.bottom <= a.bottom, clear: m.bottom <= k.top + 1 || m.top >= k.bottom - 1 }; }, [btn, pop]);
    assert.ok(r.inside && r.clear && r.h > 80, `${pop} ${JSON.stringify(r)}`);
    await page.keyboard.press('Escape'); await page.waitForSelector(pop, { state: 'hidden' });
  }
});

ui('window: the + on a project in the sidebar starts a session there, on the profile last used in it', async () => {
  await page.click('#newSess');
  await page.click('#pProject'); await page.click('#mProject .item:has-text("alpha")');
  assert.equal(await page.locator('#pProfile').innerText(), 'live');
  const grp = page.locator('.grp[data-grp$="beta"]');
  await grp.hover(); await grp.locator('[data-gnew]').click();
  assert.match(await page.locator('#npick .on').innerText(), /beta/);
  assert.equal(await page.locator('#pProfile').innerText(), 'other');   // beta's sessions ran on "other"
  assert.equal(await grp.evaluate(e => e.classList.contains('shut')), false);   // the + does not fold the project
});

ui('window: model and effort menus apply to the next message', async () => {
  await page.click('#pModel'); await page.click('#mModel [data-v="claude-sonnet-5-5"]');
  await page.click('#pModel'); await page.click('#mModel [data-e=max]'); await page.keyboard.press('Escape');
  assert.equal(await page.locator('#pModel').innerText(), 'Sonnet 5.5 · Max');
  const before = readLog(sb).length;
  await send('with other settings');
  await page.waitForSelector('.ai:has-text("Echo: with other settings")');
  assert.ok(readLog(sb).slice(before).some(l => l.includes('model=claude-sonnet-5-5 effort=max')), readLog(sb).slice(before).join('|'));
});

ui('window: the mode picker starts a session in a mode, Shift+Tab switches it mid-turn, and Bypass waits for the setting', async () => {
  await page.click('#newSess');
  await page.click('#pProject'); await page.click('#mProject .item:has-text("alpha")');
  await page.click('#pMode');
  assert.deepEqual(await page.locator('#mMode .item[data-mode] b').allInnerTexts(), ['Ask', 'Accept edits', 'Plan', 'Auto']);
  await page.click('#mMode [data-mode=plan]');
  assert.equal(await page.locator('#pMode').innerText(), 'Plan');
  assert.ok(await page.locator('#box.m-plan').count());
  const before = readLog(sb).length;
  await send('MODEWAIT in the window');
  await until(() => readLog(sb).slice(before).some(l => l.includes('mode=plan')), 'a session in plan mode');
  await until(() => page.evaluate(() => V.run?.status === 'working' && !!V.sel), 'the turn to be running');
  await page.focus('#input'); await page.keyboard.press('Shift+Tab');   // plan -> auto
  await page.waitForSelector('.ai:has-text("Mode now: auto")');
  assert.equal(await page.locator('#pMode').innerText(), 'Auto');
  await page.click('#pMode'); assert.equal(await page.locator('#mMode [data-mode=bypassPermissions]').count(), 0); await page.keyboard.press('Escape');
  await svc.call('settings', { bypass: true });
  try {
    await page.evaluate(() => { A.prefs = { ...A.prefs, bypass: true }; });
    await page.click('#pMode'); assert.equal(await page.locator('#mMode [data-mode=bypassPermissions]').count(), 1); await page.keyboard.press('Escape');
  } finally { await svc.call('settings', { bypass: false }); await page.evaluate(() => { A.prefs = { ...A.prefs, bypass: false }; }); }
});

ui('window: question card, two steps, by clicking', async () => {
  await startNew('ASK me in the window');
  await page.click('.qopt:has-text("Dark")');
  await page.click('[data-act=next]');
  await page.click('.qopt:has-text("Tests")'); await page.click('.qopt:has-text("Mobile")');
  await page.click('[data-act=back]');
  assert.equal(await page.locator('.qopt.on').innerText().then(t => t.includes('Dark')), true); // the first answer is kept
  await page.click('[data-act=next]');
  await page.click('[data-act=send]');
  await page.waitForSelector('.ai:has-text("ANSWERS")');
  assert.match(await page.locator('.ai').last().innerText(), /"Dark".*"Tests, Mobile"/);
  assert.equal(await page.locator('#qcard').isHidden(), true);
  // what you answered stays as a settled card: one question at a time with your pick, the next a click on its name away
  const card = page.locator('.ans').last();
  assert.match(await card.innerText(), /1 of 2 · Answered\s+Which direction should I take\?\s+Dark/i);
  assert.equal(await card.locator('.apage:not([hidden]) .apk').count(), 1);
  await card.locator('[data-astep="1"]').click();
  assert.match(await card.innerText(), /2 of 2 · Answered\s+What else should it include\?\s+Tests\s+Mobile/i);
  assert.equal(await card.locator('.apage:not([hidden]) .apk .mark.sq').count(), 2);
});

ui('window: a typed answer replaces the options', async () => {
  await startNew('ASK me again');
  await page.fill('#qText', 'something else'); await page.click('[data-act=next]');
  await page.click('.qopt:has-text("Docs")'); await page.click('[data-act=send]');
  await page.waitForSelector('.ai:has-text("ANSWERS")');
  assert.match(await page.locator('.ai').last().innerText(), /"something else".*"Docs"/);
  const card = page.locator('.ans').last();                                         // your own words show as written, not as a pick
  assert.match(await card.locator('.apage:not([hidden])').innerText(), /You wrote\s+something else/i);
  assert.equal(await card.locator('.apage:not([hidden]) .apk').count(), 0);
});

ui('window: a note typed beside a pick goes with it', async () => {
  await startNew('ASK me with a note');
  await page.fill('#qText', 'but darker');                                          // typed first, then picked: it stays, as a note
  await page.click('.qopt:has-text("Dark")');
  assert.equal(await page.inputValue('#qText'), 'but darker');
  assert.equal(await page.getAttribute('#qText', 'placeholder'), 'Add a note to your pick…');
  await page.click('[data-act=next]');
  await page.click('.qopt:has-text("Docs")'); await page.click('[data-act=send]');
  await page.waitForSelector('.ai:has-text("ANSWERS")');
  assert.match(await page.locator('.ai').last().innerText(), /"Dark".*"Docs".*NOTES.*"notes":"but darker"/);
  const card = page.locator('.ans').last();                                         // the pick, and the note under it
  assert.match(await card.locator('.apage:not([hidden])').innerText(), /Dark\s+Your note\s+but darker/i);
  const saved = await session(await page.evaluate(() => V.sel));                    // read back from the history the same way
  assert.equal(saved.items.filter(i => i.kind === 'answers').at(-1).answers[0].note, 'but darker');
});

ui('window: picking the picked option again lets it go, and what you typed is your own answer again', async () => {
  await startNew('ASK me and change my mind');
  await page.click('.qopt:has-text("Dark")');
  await page.fill('#qText', 'something else');
  assert.equal(await page.getAttribute('#qText', 'placeholder'), 'Add a note to your pick…');
  await page.click('.qopt:has-text("Dark")');                                       // a second click unpicks it
  assert.equal(await page.locator('.qopt.on').count(), 0);
  assert.equal(await page.getAttribute('#qText', 'placeholder'), 'Or type your own answer…');
  assert.equal(await page.inputValue('#qText'), 'something else');
  await page.click('[data-act=next]');
  await page.click('.qopt:has-text("Docs")'); await page.click('[data-act=send]');
  await page.waitForSelector('.ai:has-text("ANSWERS")');
  const said = await page.locator('.ai').last().innerText();
  assert.match(said, /"something else".*"Docs"/);
  assert.doesNotMatch(said, /NOTES/);
});

ui('window: Stop on a question card ends the turn without an answer, by click or by Escape', async () => {
  await startNew('ASK and then stop');
  await page.waitForSelector('#qcard:has-text("Which direction")');
  let before = readLog(sb).length;
  await page.click('#qcard [data-act=stop]');
  await page.waitForSelector('#qcard', { state: 'hidden' });
  await page.waitForSelector('#send[data-tip="Send"]');
  assert.ok(readLog(sb).slice(before).some(l => l.includes('interrupted')));
  await startNew('ASK and then escape');
  await page.waitForSelector('#qcard:has-text("Which direction")');
  await page.waitForTimeout(600);                                                     // a card that has just appeared ignores the keys
  before = readLog(sb).length;
  await page.evaluate(() => document.activeElement.blur());
  await page.keyboard.press('Escape');
  await page.waitForSelector('#qcard', { state: 'hidden' });
  await page.waitForSelector('#send[data-tip="Send"]');
  assert.ok(readLog(sb).slice(before).some(l => l.includes('interrupted')));
});

ui('window: a session read that lands after newer live events does not undo them', async () => {
  // The read and the live events travel apart: here the read is taken while the question waits, and held back
  // until the question has been answered and the turn has ended. The window must show the end, not the question.
  await startNew('ASK and then answer while it loads');
  await page.waitForSelector('#qcard:has-text("Which direction")');
  const id = await page.locator('.sess.sel').getAttribute('data-id'), p = await pending(id);
  await page.click(`.sess[data-id="${sb.sessions.alphaLive}"]`);
  await page.waitForSelector('.me:has-text("Tidy the alpha readme")');
  let stale, release;
  const gate = new Promise(r => { release = r; });
  const route = new RegExp(`/api/sessions/${id}(\\?|$)`);
  await page.route(route, async r => { stale = await r.fetch(); await gate; await r.fulfill({ response: stale }); }, { times: 1 });
  await page.click(`.sess[data-id="${id}"]`);
  await until(() => stale, 'the read, taken while the question waits');
  await svc.call(`sessions/${id}/answer`, { requestId: p.id, action: 'answer', answers: { 'Which direction should I take?': 'Dark', 'What else should it include?': 'Tests' } });
  await idle(id);
  await page.waitForFunction(i => !document.querySelector(`.sess[data-id="${i}"]`).textContent.includes('question'), id);   // the window has the events
  release();
  await page.waitForSelector('.ai:has-text("ANSWERS")');
  await page.waitForSelector('#qcard', { state: 'hidden' });
  assert.equal(await page.locator('#send').getAttribute('data-tip'), 'Send');
});

ui('window: a stop leaves the background work running, with Stop them too under Interrupted and Stop all in the tray; Shift Esc stops all', async () => {
  await startNew('run BGHOLD work');
  await page.waitForSelector('#tray .tl [data-bgall]:has-text("Stop all")');         // two tasks: Stop all
  await page.waitForSelector('.w1');
  await page.press('#input', 'Escape');
  await page.waitForSelector('.bgleft:has-text("2 tasks still running in the background")');
  assert.equal(await page.locator('#tray').isVisible(), true);
  await page.click('.bgleft [data-bgall]');
  await page.waitForSelector('#tray', { state: 'hidden' });
  await page.waitForSelector('.bgleft', { state: 'hidden' });
  await startNew('run BGHOLD work');
  await page.waitForSelector('#tray .tl [data-bgall]'); await page.waitForSelector('.w1');
  await page.press('#input', 'Shift+Escape');
  await page.waitForSelector('#tray', { state: 'hidden' });
  await page.waitForSelector('.sys:has-text("Interrupted")');
  assert.equal(await page.locator('.bgleft').isVisible(), false);
});

ui('window: Esc stops the turn and keeps what you typed', async () => {
  await startNew('be SLOW in the window');
  await page.waitForSelector('.w1:has-text("Running Wait a long time")');
  await page.fill('#input', 'next thing');
  await page.press('#input', 'Escape');
  await page.waitForSelector('.sys:has-text("Interrupted")');
  assert.equal(await page.inputValue('#input'), 'next thing');
  await page.fill('#input', '');                                                 // no draft left for the tests after
});

ui('window: permission card for a command, and for an edit', async () => {
  await startNew('need PERMISSION here');
  await page.waitForSelector('.cmd:has-text("touch probe.txt")');
  assert.equal(await page.locator('.sess.sel.wait').count(), 1);
  assert.deepEqual(await page.locator('#qcard .qrow > .qbtn').allInnerTexts().then(l => l.map(t => t.replace(/\s*(↵|Esc)$/, '').trim())), ['Allow once', 'Deny', 'Allow more']);
  await page.click('#qcard [data-qmore]'); await page.waitForSelector('#qcard .qpop:not([hidden]) .qrule code');   // the wider choices, and their rule once
  assert.equal(await page.locator('#qcard .qrule').count(), 1);
  await page.keyboard.press('Escape'); await page.waitForSelector('#qcard .qpop', { state: 'hidden' });               // Esc closes the menu, and denies nothing
  assert.equal(await page.locator('#qcard').isVisible(), true);
  await page.click('#qcard [data-qmore]'); await page.click('#qcard .item:has-text("Allow for this session")');
  await page.waitForSelector('.ai:has-text("RAN")');
  await startNew('an EDIT please');
  await page.waitForSelector('.peek .p:has-text("before_save :tidy")');
  assert.match(await page.locator('.frow').innerText(), /app\.rb/);
  await page.fill('#qText', 'not that file'); await page.press('#qText', 'Enter');
  await page.waitForSelector('.ai:has-text("DENIED")');
  assert.match(await page.locator('.ai').last().innerText(), /not that file/);
});

ui('window: a long card scrolls inside itself, and Enter and Escape answer it', async () => {
  await startNew('a HUGE file');
  await page.waitForSelector('.frow:has-text("huge.rb")');
  await page.click('[data-act=full]');
  await page.waitForSelector('.peek.all');
  const m = await page.evaluate(() => {
    const r = s => document.querySelector(s).getBoundingClientRect(), b = document.querySelector('#qcard .qbody');
    return { vh: innerHeight, card: r('#qcard'), deny: r('#qcard [data-act=deny]'), box: r('#qText'), scrolls: b.scrollHeight > b.clientHeight + 100 };
  });
  assert.ok(m.card.top >= 0 && m.card.height <= m.vh * 0.6 + 1, JSON.stringify(m));   // the card stays inside the window
  assert.ok(m.deny.bottom <= m.vh && m.box.bottom <= m.vh, JSON.stringify(m));        // with its buttons and answer box in reach
  assert.equal(m.scrolls, true);
  await page.evaluate(() => document.activeElement.blur());
  await page.keyboard.press('End');
  assert.ok(await page.locator('#qcard .qbody').evaluate(b => b.scrollTop > 100));
  await page.fill('#qText', 'x');                                                     // typing survives the live updates
  await page.waitForTimeout(600);
  assert.equal(await page.inputValue('#qText'), 'x');
  await page.press('#qText', 'Escape');                                               // first Escape only clears what was typed
  assert.equal(await page.inputValue('#qText'), '');
  await page.evaluate(() => document.activeElement.blur());
  await page.keyboard.press('Enter');
  await page.waitForSelector('.ai:has-text("WROTE")');
  await startNew('another HUGE file');
  await page.waitForSelector('.frow:has-text("huge.rb")');
  await page.waitForTimeout(600);                                                     // a card that has just appeared ignores the keys
  await page.evaluate(() => document.activeElement.blur());
  await page.keyboard.press('Escape');
  await page.waitForSelector('.ai:has-text("DENIED")');
});

ui('window: plan card', async () => {
  await startNew('show a PLAN');
  await page.waitForSelector('.planbody:has-text("Split it in two")');
  await page.click('.qbtn:has-text("Approve")');
  await page.waitForSelector('.ai:has-text("PLAN APPROVED")');
});

ui('window: a question about mockups shows them as pictures to pick; the corner button opens one large; options and tabs follow each other', async () => {
  await startNew('a MOCKUP then ASK');
  await page.waitForSelector('#qcard:has-text("Which mockup?")');
  await page.waitForSelector('#qcard .qgrid.pics .qopt.pic');
  assert.deepEqual(await page.locator('#qcard .qopt.pic b').allInnerTexts(), ['Light', 'Dark']);
  assert.equal(await page.frameLocator('#qcard .qopt.pic >> nth=0 >> iframe').locator('h1').innerText(), 'Light direction');
  assert.equal(await page.frameLocator('#qcard .qopt.pic >> nth=1 >> iframe').locator('h1').innerText(), 'Dark direction');
  assert.equal(await page.locator('#panel').isHidden(), true);                   // the panel stays shut until you ask for it
  await page.evaluate(() => { document.querySelector('#qcard .qopt.pic iframe').dataset.same = '1'; });
  await page.click('#qcard .qopt.pic:has-text("Dark") .cap');                    // picking lights the picture, and nothing else moves
  await page.waitForSelector('#qcard .qopt.pic.on:has-text("Dark")');
  assert.equal(await page.locator('#panel').isHidden(), true);
  assert.equal(await page.locator('#qcard .qopt.pic iframe[data-same]').count(), 1);   // the pictures were not loaded again
  await page.hover('#qcard .qopt.pic:has-text("Light")');
  await page.click('#qcard .qopt.pic:has-text("Light") .big');                   // the corner button opens that one large
  await page.waitForSelector('#cmw:not([hidden]) #cmSeg button.on:has-text("Light")');
  assert.deepEqual(await page.locator('#cmSeg button').allInnerTexts(), ['Light', 'Dark', 'Side by side']);
  assert.equal(await page.frameLocator('#cmStage iframe').locator('h1').innerText(), 'Light direction');
  assert.equal(await page.locator('#qcard .qopt.pic:has(.big.on) b').innerText(), 'Light');
  assert.equal(await page.locator('#qcard .qopt.pic.on b').innerText(), 'Dark');   // opening one large does not pick it
  await page.click('#qcard .qopt.pic:has-text("Light") .cap');                   // picking the one shown keeps it shown
  await page.waitForSelector('#qcard .qopt.pic.on:has-text("Light")');
  assert.equal(await page.locator('#qcard .qopt.pic.on').count(), 1);
  await page.click('#qcard .qopt.pic:has-text("Dark") .cap');                    // with the panel open, picking an option shows it there
  await page.waitForSelector('#cmSeg button.on:has-text("Dark")');
  assert.equal(await page.frameLocator('#cmStage iframe').locator('h1').innerText(), 'Dark direction');
  await page.click('#cmSeg button:has-text("Light")');                          // and a tab picks its option
  await page.waitForSelector('#qcard .qopt.on:has-text("Light")');
  await page.click('#cmSeg button:has-text("Side by side")');
  await page.waitForFunction(() => document.querySelectorAll('#cmStage iframe').length === 2);
  assert.deepEqual(await page.locator('#cmStage .cmlab').allInnerTexts(), ['Light', 'Dark']);
  assert.equal(await page.locator('#qcard .big.on').count(), 0);
  await page.click('.hc:has-text("shot.png")');                                  // any other file from the turn can still be opened
  await page.waitForSelector('#pvw:not([hidden])'); assert.equal(await page.locator('#cmw').isHidden(), true);
  assert.equal(await page.locator('#qcard').isVisible(), true);                  // beside the question, not over it
  await page.click('#qcard .qopt.pic:has-text("Dark") .big');                    // a corner button brings the comparison back
  await page.waitForSelector('#cmw:not([hidden]) #cmSeg button.on:has-text("Dark")');
  await page.click('#qcard .qopt.pic:has-text("Dark") .big');                    // and the one of the picture shown closes the panel
  await page.waitForSelector('#panel', { state: 'hidden' });
  await page.click('#qcard .qopt.pic:has-text("Dark") .big'); await page.waitForSelector('#cmw:not([hidden])');
  await page.click('#cmClose'); await page.waitForSelector('#panel', { state: 'hidden' });
  assert.equal(await page.locator('#qcard').isVisible(), true);                  // closing it leaves the question
  const size = page.viewportSize();
  try {                                                                          // a narrow window: rows again, the picture kept small
    await page.setViewportSize({ width: 470, height: size.height });
    await page.waitForFunction(() => { const [a, b] = document.querySelectorAll('#qcard .qopt.pic'); return a.getBoundingClientRect().top < b.getBoundingClientRect().top - 10 && a.querySelector('.th').offsetWidth < 100; });
  } finally { await page.setViewportSize(size); }
  await page.waitForFunction(() => { const [a, b] = document.querySelectorAll('#qcard .qopt.pic'); return Math.abs(a.getBoundingClientRect().top - b.getBoundingClientRect().top) < 2; });
  await page.click('#qcard [data-act="send"]');
  await page.waitForSelector('.ai:has-text("PICKED")'); assert.match(await page.locator('.ai:has-text("PICKED")').innerText(), /Light/);   // the tab picked it; opening Dark large did not change that
  assert.equal(await page.locator('#cmw').isHidden(), true);
});

ui('window: a question whose options carry their own text shows that text in the pictures; a plain question has none', async () => {
  await startNew('show me SNIPPETS');
  await page.waitForSelector('#qcard .qopt.pic .th.txt:has-text("top")');
  assert.equal(await page.locator('#panel').isHidden(), true);
  await page.click('#qcard .qopt.pic:has-text("Split") .cap');
  await page.hover('#qcard .qopt.pic:has-text("Split")'); await page.click('#qcard .qopt.pic:has-text("Split") .big');
  await page.waitForSelector('#cmStage .cmtext:has-text("| a  | b  |")');
  await page.click('#qcard [data-act="send"]'); await page.waitForSelector('.ai:has-text("PICKED")');
  await page.waitForSelector('#panel', { state: 'hidden' });
  await startNew('just ASK me');
  await page.waitForSelector('#qcard:has-text("Which direction")');
  assert.equal(await page.locator('#panel').isHidden(), true);
  assert.equal(await page.locator('#qcard .qopt.pic, #qcard [data-big]').count(), 0);
  await page.click('#qcard .qopt:has-text("Light")'); await page.click('#qcard [data-act="next"]');
  await page.click('#qcard .qopt:has-text("Tests")'); await page.click('#qcard [data-act="send"]');
  await page.waitForSelector('.ai:has-text("ANSWERS")');
});

ui('window: options that name no file are plain text, however well they would fit what the turn made', async () => {
  await startNew('make header VARIANTS'); await page.waitForSelector('#qcard .qopt:has-text("Tall")');
  assert.equal(await page.locator('#qcard .qopt.pic, #qcard .eye').count(), 0);
  await page.click('#qcard .qopt:has-text("Tall")'); await page.click('#qcard [data-act="send"]');
  await page.waitForSelector('.ai:has-text("PICKED")');
});

ui('window: an option whose preview is a file\'s path shows that file, even one no tool wrote; not one outside the project', async () => {
  await startNew('show what is POINTED at');
  await page.waitForSelector('#qcard .qgrid.pics .qopt.pic');
  assert.deepEqual(await page.locator('#qcard .qopt.pic b').allInnerTexts(), ['Calm', 'Loud']);
  assert.equal(await page.frameLocator('#qcard .qopt.pic >> nth=0 >> iframe').locator('h1').innerText(), 'Calm page');
  assert.equal(await page.frameLocator('#qcard .qopt.pic >> nth=1 >> iframe').locator('h1').innerText(), 'Loud page');
  assert.equal(await page.locator('#qcard .qopt:not(.pic):has-text("Neither")').count(), 1);   // its path is not one it may show
  await page.click('#qcard .qopt.pic:has-text("Calm") .cap'); await page.click('#qcard [data-act="send"]');
  await page.waitForSelector('.ai:has-text("PICKED")');
});

ui('window: a session working in the app says what it is doing under its name, one in a terminal that it is there; not in the compact sidebar', async () => {
  await startNew('be SLOW for the second line');
  await page.waitForSelector('.sess.sel .l2:has-text("Running Wait a long time")');
  assert.equal(await page.locator(`.sess[data-id="${sb.sessions.alphaOutside}"] .l2`).innerText(), 'In a terminal · working');
  await page.evaluate(() => document.activeElement?.blur()); await page.keyboard.press('b');
  await page.waitForSelector('.app.compact'); assert.equal(await page.locator('.sess .l2').count(), 0);
  await page.keyboard.press('b'); await page.waitForSelector('.app:not(.compact)');
  await page.click('#send'); await page.waitForSelector('.sys:has-text("Interrupted")');
  await page.waitForFunction(() => !document.querySelector('.sess.sel .l2'));       // it goes when the session stops
});

ui('window: limit card continues on another profile, and goes the moment you press', async () => {
  await startNew('hit the LIMIT now');
  await page.waitForSelector('#qcard:has-text("Limit reached on live")');
  assert.equal(await page.locator('#pProfile').innerText(), 'live');       // a new session starts on the global profile again
  assert.equal(await page.locator('#qcard .qbtn.off').innerText().then(t => /full/.test(t)), true);
  await page.click('#pProfile'); await page.click('#mProfile [data-prof="live"]');   // picked before: the card's choice still wins
  await page.route('**/api/sessions/*/send', async r => { await sleep(600); await r.continue().catch(() => {}); });   // the test may have moved on (and unrouted) by then
  await page.click('#qcard .qbtn:has-text("Continue on other")');
  await page.waitForSelector('#qcard', { state: 'hidden', timeout: 400 });
  await page.waitForSelector('.ai:has-text("Echo: Continue where you left off.")');
  await page.unroute('**/api/sessions/*/send');
  await page.waitForFunction(() => document.querySelector('#pProfile').innerText === 'other');
});

ui('window: stop button', async () => {
  await startNew('be SLOW in the window');
  await page.waitForSelector('.w1:has-text("Running Wait a long time")');
  assert.equal(await page.locator('#send').getAttribute('data-tip'), 'Stop');
  await page.click('#send');
  await page.waitForSelector('.sys:has-text("Interrupted")');
  assert.equal(await page.locator('#send').getAttribute('data-tip'), 'Send');
});

ui('window: Point: click something in a page or a picture and it goes with the message, with the number of its pin; it is kept with a draft, and opens again from the message', async () => {
  // a point is a line anyone can read, and is read back from it whatever the words are
  const back = await page.evaluate(() => [{ n: 1, words: 'Say “hi” (at once)', more: false, file: '/a b/x (1).html', sel: 'main > h1:nth-of-type(2)', x: .12, y: .4 }, { n: 2, words: '', more: false, file: '/a/p.png', sel: '', x: 0, y: 1 }]
    .map(p => { const { text, pts } = ptSplit('Calmer.\n\n' + ptLine(p)); return [text, JSON.stringify(pts[0]) === JSON.stringify({ n: p.n, words: p.words, more: p.more, file: p.file, sel: p.sel, x: p.x, y: p.y }), pts.length]; }));
  assert.deepEqual(back, [['Calmer.', true, 1], ['Calmer.', true, 1]]);
  assert.equal(await page.evaluate(() => ptSplit('Point 1: look here').pts.length), 0);

  const id = await newSession('please build a MOCKUP'), row = `.sess[data-id="${id}"]`, dir = path.join(sb.projects.alpha, 'mockups');
  await page.waitForSelector(row); await page.click(row); await page.waitForSelector('.hero.n3');
  await page.click('#bPreview'); await page.evaluate(() => showWork(pvList().find(f => f.name === 'light.html').path));
  const h1 = page.frameLocator('#stage iframe').locator('h1'); await h1.waitFor();
  assert.equal(await page.locator('#pvStrip button').count(), 3);
  // the wheel moves the strip sideways, and not when all of it shows
  const strip = page.locator('#pvStrip'), left = () => strip.evaluate(e => e.scrollLeft);
  await strip.hover(); await page.mouse.wheel(0, 60); await page.waitForTimeout(150); assert.equal(await left(), 0);
  await strip.evaluate(e => { e.style.width = '180px'; }); await strip.hover(); await page.mouse.wheel(0, 60);
  await page.waitForFunction(() => document.getElementById('pvStrip').scrollLeft === 60); await page.mouse.wheel(0, -200);
  await page.waitForFunction(() => document.getElementById('pvStrip').scrollLeft === 0); await strip.evaluate(e => { e.style.width = ''; });
  // Escape puts it away again; a click then is the page's own
  await page.click('#bPoint'); await page.waitForSelector('#bPoint.on'); await page.keyboard.press('Escape'); await page.waitForSelector('#bPoint:not(.on)');
  await h1.click(); assert.equal(await page.locator('#atts .ptr').count(), 0);
  await page.click('#bPoint'); await h1.click(); await page.waitForSelector('#atts .ptr:has-text("Light direction")');
  assert.equal(await page.locator('#bPoint.on').count(), 0); assert.equal(await page.evaluate(() => document.activeElement.id), 'input');
  await page.waitForFunction(() => V.att[0]?.data?.length > 1000);                          // the picture of the spot
  // on a picture: where it was clicked, with the number that follows
  await page.click('#pvStrip [data-tip="shot.png"]'); await page.waitForSelector('.pvpic img'); await page.click('#bPoint'); await page.locator('.pvpic img').click();
  await page.waitForSelector('#atts .ptr:has-text("A spot in shot.png")'); await page.waitForSelector('.pvpic .ptn:has-text("2")'); await page.waitForFunction(() => V.att[1]?.data);
  // kept with the draft
  await page.fill('#input', 'Make these calmer.'); await page.click(`.sess[data-id="${sb.sessions.alphaLive}"]`); await page.waitForSelector('.ai:has-text("The readme is tidied.")');
  assert.equal(await page.locator('#atts .ptr').count(), 0);
  await page.click(row); await page.waitForFunction(() => document.querySelectorAll('#atts .ptr').length === 2);
  await page.press('#input', 'Enter'); await page.waitForSelector('.ai:has-text("Echo: Make these calmer.")');
  assert.deepEqual(await page.locator('.me .mpts button').evaluateAll(l => l.map(b => b.innerText.replace(/\s+/g, ' '))), ['1 “Light direction” in light.html', '2 A spot in shot.png']);
  const said = await page.locator('.ai').last().innerText(); assert.ok(said.includes(`Point 1: “Light direction” in ${path.join(dir, 'light.html')} (at h1, `), said);   // the agent was told which, where and in what file
  // a point in the message opens its file at the spot
  await page.click('.me .mpts button:has-text("shot.png")'); await page.waitForSelector('#panel .pvpic .ptn:has-text("2")'); assert.equal(await page.locator('#pName').innerText(), 'shot.png');
  await page.click('.me .mpts button:has-text("light.html")'); await h1.waitFor(); assert.equal(await page.locator('#pName').innerText(), 'light.html');
  // a page at a phone's width
  try { await page.click('#pvSize [data-sz="phone"]'); assert.equal(await h1.evaluate(() => innerWidth), 390); } finally { await page.click('#pvSize [data-sz="fit"]'); }
  assert.notEqual(await h1.evaluate(() => innerWidth), 390);
  // the window may read a picture's points, another site may not
  const src = await page.evaluate(() => fileUrl(pvList().find(f => f.name === 'shot.png'))), url = new URL(src, svc.address).href, own = await fetch(url, { headers: { origin: new URL(svc.address).origin } }), other = await fetch(url, { headers: { origin: 'https://example.com' } });
  assert.equal(own.headers.get('access-control-allow-origin'), new URL(svc.address).origin); assert.equal(other.headers.get('access-control-allow-origin'), null);
  await page.click('#bClose');
});

ui('window: preview cards open at full width, the header button beside the conversation; step, pick from the list, close', async () => {
  await startNew('please build a MOCKUP');
  await page.waitForSelector('.hero.n3'); assert.equal(await page.locator('.hero .hc').count(), 3);
  assert.match(await page.locator('.hero .hc').first().innerText(), /light\.html\s+Page · mockups/);
  // wider than the words, but with the theme behind the session no wider than the page it lies on
  { const size = page.viewportSize(), wide = () => page.evaluate(() => document.querySelector('.wmade').getBoundingClientRect().width);
    try {
      await page.setViewportSize({ width: 1500, height: size.height }); assert.equal(Math.round(await wide()), 960);
      await page.evaluate(() => { localStorage.setItem('ww.look', 'neb'); localStorage.setItem('ww.behind', 'on'); renderBgs(); });
      await page.waitForSelector('.main.bgpage'); assert.equal(Math.round(await wide()), 756);
    } finally { await page.evaluate(() => { for (const k of ['ww.look', 'ww.behind']) localStorage.removeItem(k); renderBgs(); }); await page.setViewportSize(size); } }
  assert.equal(await page.locator('#panel').isHidden(), true);
  await page.click('.hc:has-text("light.html")');
  assert.equal(await page.locator('#pName').innerText(), 'light.html'); assert.equal(await page.locator('#pCnt').innerText(), '1 of 3');
  const shown = page.frameLocator('#stage iframe').locator('h1');
  assert.equal(await shown.innerText(), 'Light direction');
  assert.equal(await shown.evaluate(el => getComputedStyle(el).color), 'rgb(1, 2, 3)'); // its stylesheet loaded too
  assert.equal(await page.locator('.hc.on').count(), 1);
  assert.equal(await page.locator('#conv').isHidden(), true);                    // a card opens at full width
  await page.click('#bFull'); assert.equal(await page.locator('#conv').isVisible(), true);
  const frame = await page.locator('#stage iframe').elementHandle();
  await page.click('#input'); await page.fill('#input', 'thanks'); await page.press('#input', 'Enter');
  await page.waitForSelector('.ai:has-text("Echo: thanks")');
  assert.equal(await page.evaluate(el => el.isConnected, frame), true); // the open preview is not reloaded by new messages
  // ...but it is shown again when the file itself has changed by the time the next message arrives
  fs.writeFileSync(await page.locator('.hc.on').getAttribute('data-open'), '<h1>Light, revised</h1>');
  await send('look again'); // any activity in the session triggers the check
  await page.frameLocator('#stage iframe').locator('h1:has-text("Light, revised")').waitFor({ timeout: 3000 });
  // a file worked on again gets its card under the newest turn; the older turn keeps a one-line mention
  await send('a second MOCKUP round'); await page.waitForSelector('.ai:has-text("Both directions are ready.") >> nth=1');
  await page.waitForFunction(() => document.querySelectorAll('.hero').length === 1 && document.querySelectorAll('.hero .hc').length === 3);
  assert.match(await page.locator('.sknote.wk').innerText(), /Worked on light\.html, dark\.html, shot\.png/);
  assert.equal(await page.evaluate(() => !!(document.querySelector('.sknote.wk').compareDocumentPosition(document.querySelector('.hero')) & Node.DOCUMENT_POSITION_FOLLOWING)), true);
  await page.click('.sknote.wk button:has-text("light.html")'); assert.equal(await page.locator('#pName').innerText(), 'light.html');
  assert.equal(await page.locator('#conv').isHidden(), true);
  await page.click('#pNext'); assert.equal(await page.locator('#pName').innerText(), 'dark.html');
  assert.equal(await page.frameLocator('#stage iframe').locator('h1').innerText(), 'Dark direction');
  // refresh picks up what is not watched, here a stylesheet the page uses
  fs.writeFileSync(path.join(path.dirname(await page.locator('.hc.on').getAttribute('data-open')), 'style.css'), 'h1{color:rgb(9, 9, 9)}');
  await page.click('#bRefresh');
  await page.waitForFunction(() => true); await until(async () => await page.frameLocator('#stage iframe').locator('h1').evaluate(el => getComputedStyle(el).color) === 'rgb(9, 9, 9)', 'the refreshed stylesheet', 3000);
  await page.click('#moreBtn'); assert.deepEqual(await page.locator('#menu b').allInnerTexts(), ['light.html', 'dark.html', 'shot.png']);
  await page.click('#menu button:has-text("shot.png")');
  await page.waitForFunction(() => document.querySelector('#stage img')?.naturalWidth === 2);
  await page.click('#bFull'); assert.equal(await page.locator('#conv').isVisible(), true);
  await page.click('#bFull'); assert.equal(await page.locator('#conv').isHidden(), true);
  await page.click('#bClose'); assert.equal(await page.locator('#panel').isHidden(), true);
  // the header has its own button for the preview: it opens again on what was last looked at, and closes it
  assert.equal(await page.locator('#pvN').innerText(), 'Preview'); assert.equal(await page.locator('#bPreview').getAttribute('data-tip-d'), '3 files');
  await page.click('#bPreview'); assert.equal(await page.locator('#pName').innerText(), 'shot.png');
  assert.equal(await page.locator('#bPreview.on').count(), 1);
  assert.equal(await page.locator('#conv').isVisible(), true);                   // from the header it opens beside the conversation
  await page.click('#bPreview'); assert.equal(await page.locator('#panel').isHidden(), true);
  // the same by keys: N opens and closes it, M toggles its full width
  await page.evaluate(() => document.activeElement?.blur()); await page.keyboard.press('n'); await page.waitForSelector('#panel:not([hidden])');
  await page.keyboard.press('m'); assert.equal(await page.locator('#conv').isHidden(), true);
  await page.keyboard.press('m'); assert.equal(await page.locator('#conv').isVisible(), true);
  const first = await page.locator('#pName').innerText();                        // ← → step through what the session made
  await page.keyboard.press('ArrowRight'); assert.notEqual(await page.locator('#pName').innerText(), first);
  await page.keyboard.press('ArrowLeft'); assert.equal(await page.locator('#pName').innerText(), first);
  await page.keyboard.press('n'); assert.equal(await page.locator('#panel').isHidden(), true);
  await page.click('.hc:has-text("dark.html")'); await page.click(`.sess[data-id="${sb.sessions.alphaLive}"]`);
  await page.waitForSelector('.ai:has-text("The readme is tidied.")'); assert.equal(await page.locator('#panel').isHidden(), true); // another session, no panel
  assert.equal(await page.locator('#bPreview.mute').count(), 1);                                       // and nothing to preview: muted, still there
});

ui('window: new folder from the project menu', async () => {
  await page.click('#newSess'); await page.click('#pProject'); await page.click('[data-mk]');
  await page.fill('#mkName', 'delta'); await page.press('#mkName', 'Enter');
  await page.waitForFunction(() => document.querySelector('#pProject').innerText.includes('delta'));
  assert.ok(fs.existsSync(path.join(sb.home, 'workspace', 'delta')));
  await page.click('#pProject'); await page.fill('#pFind', 'bet');
  assert.deepEqual(await page.locator('#mProject .item[data-proj] b').allInnerTexts().then(a => a.sort()), ['beta', 'beta-login-fix']);   // a worktree can be picked like any folder
  await page.keyboard.press('Escape');
});

ui('window: theme switch in Settings, Look, remembered after reload', async () => {
  await page.click('#bGear'); await page.click('#stabs [data-st="4"]'); await page.click('#spage [data-th="light"]'); await page.click('#dClose');
  assert.equal(await page.evaluate(() => document.documentElement.dataset.theme), 'light');
  await page.reload(); await page.waitForSelector('.sess');
  assert.equal(await page.evaluate(() => document.documentElement.dataset.theme), 'light');
});

ui('window: a session that starts in a terminal elsewhere shows up without a reload', async () => {
  const id = addSession(sb, 'beta', 'other', 'Started outside the app', 'ok', 1);
  setLive(sb, [{ pid: 2, cwd: sb.projects.beta, kind: 'interactive', sessionId: id, name: 'x', status: 'waiting', waitingFor: 'input needed' }]);
  await svc.call(`sessions/${sb.sessions.alphaLive}/send`, { text: 'nudge a refresh' }); // a finished turn re-reads the pool
  await page.waitForSelector(`.sess[data-id="${id}"] .xb`, { timeout: 15000 });
  assert.equal(await page.locator(`.sess[data-id="${id}"] .xb`).getAttribute('data-tip'), 'In a terminal');
  assert.equal(await page.locator(`.sess[data-id="${id}"] .askl`).innerText(), 'Waiting');
});

ui('window: session menu: rename in place, open in a terminal', async () => {
  const id = sb.sessions.alphaLive, row = `.sess[data-id="${id}"]`;
  await page.click(row); await page.waitForSelector('.me:has-text("Tidy the alpha readme")');
  await page.click(row, { button: 'right' });
  assert.deepEqual((await page.locator('#smenu > button').allInnerTexts()).map(t => t.replace(/\s+/g, '')), ['Pin', 'Rename', 'OpeninVSCode', 'Openinterminal', 'CopysessionID' + id.slice(0, 8), 'Reportaproblem…', 'Markdone', 'Delete']);
  await page.click('#smenu [data-do=rename]');
  assert.equal(await page.inputValue('#renIn'), 'Tidy the alpha readme');
  await page.keyboard.press('Escape');                                   // Escape leaves the name alone
  assert.match(await page.locator(`${row} .l1 b`).innerText(), /Tidy the alpha readme/);
  await page.click(row, { button: 'right' }); await page.click('#smenu [data-do=rename]');
  await page.fill('#renIn', 'Readme tidy-up'); await page.press('#renIn', 'Enter');
  await page.waitForFunction(() => document.querySelector('#title').innerText === 'Readme tidy-up');
  assert.equal(await page.locator(`${row} .l1 b`).innerText(), 'Readme tidy-up');
  await until(async () => (await listed(id)).title === 'Readme tidy-up', 'the saved name');
  await page.click(row, { button: 'right' }); await page.click('#smenu [data-do=term]');
  await until(() => readLog(sb).includes(`terminal ${sb.projects.alpha} claude --resume ${id}`), 'the terminal');
  await page.click(row, { button: 'right' }); await page.click('#smenu [data-do=code]');
  await until(() => readLog(sb).includes(`code ${sb.projects.alpha}`), 'the editor');
  // Copy session ID, from the row's menu and the header's ⋮: the whole ID, to name the session to an agent
  await page.evaluate(() => { window.copied = null; navigator.clipboard.writeText = t => { window.copied = t; return Promise.resolve(); }; });
  await page.click(row, { button: 'right' }); await page.click('#smenu [data-do=copyid]');
  await page.waitForSelector('#smenu [data-do=copyid].ok'); await page.waitForSelector('#smenu', { state: 'hidden' });
  assert.equal(await page.evaluate(() => window.copied), id);
  await page.evaluate(() => { window.copied = null; });
  await more('copyid'); await page.waitForSelector('#hmenu', { state: 'hidden' });
  assert.equal(await page.evaluate(() => window.copied), id);
});

ui('window: done takes a session out of the sidebar; search finds it, and it can come back', async () => {
  const id = sb.sessions.alphaLive, row = `.sess[data-id="${id}"]`;
  await page.click(row); await page.hover(row); await page.click(`${row} [data-done]`);
  await page.waitForFunction(r => !document.querySelector(r), row);
  assert.notEqual(await page.locator('#title').innerText(), 'Readme tidy-up'); // moved on to another session
  assert.equal((await listed(id)).done, true);
  await page.keyboard.press('Control+k'); await page.fill('#fQ', 'readme tidy');
  assert.deepEqual(await page.locator('#fList .lab').allInnerTexts(), ['Done']);
  assert.equal(await page.locator(`#fList [data-find="${id}"] .fbr`).innerText(), 'main'); // the branch it worked on
  const meta = await page.locator(`#fList [data-find="${id}"] span`).first().evaluate(e => [e.getBoundingClientRect().height, parseFloat(getComputedStyle(e).lineHeight) || parseFloat(getComputedStyle(e).fontSize) * 1.6]);
  assert.ok(meta[0] <= meta[1] + 1, `project and branch on one line (${meta[0]}px tall, a line is ${meta[1]}px)`);
  await page.press('#fQ', 'Enter');
  await page.waitForSelector(row + '.isdone.sel');                          // shown while you look at it
  assert.equal(await page.locator('#bDone').innerText(), 'Reopen');
  await page.click('#bDone');
  await page.waitForFunction(r => !document.querySelector(r).classList.contains('isdone'), row);
  await page.keyboard.press('Control+d');                                    // the key does the same as the button
  await page.waitForFunction(r => !document.querySelector(r), row);
  await page.click('#bFind'); await page.fill('#fQ', 'readme tidy'); await page.click(`#fList [data-find="${id}"]`);
  await page.waitForSelector(row + '.isdone'); await page.click('#bDone');
  await page.waitForFunction(r => !document.querySelector(r).classList.contains('isdone'), row);
});

ui('window: Done can be undone, and Find has what is done, with Reopen', async () => {
  const id = sb.sessions.alphaLive, row = `.sess[data-id="${id}"]`;
  await page.click(row); await page.waitForFunction(id => V.sel === id && !V.loading, id);
  await page.keyboard.press('Control+d');
  await page.waitForSelector('#dtoast.plain:visible'); await page.click('#dtoast [data-dtundo]');
  await page.waitForSelector(row + '.sel:not(.isdone)'); assert.equal((await listed(id)).done, false);     // back, and open again
  assert.equal(await page.locator('#dtoast').isHidden(), true);
  await page.keyboard.press('Control+d'); await page.waitForFunction(r => !document.querySelector(r), row);
  await page.click('#bFind'); await page.fill('#fQ', 'readme tidy'); await page.waitForSelector(`#fList [data-find="${id}"] [data-reop]`);
  await page.hover(`#fList [data-find="${id}"]`); await page.click(`#fList [data-find="${id}"] [data-reop]`);
  await page.waitForSelector(row + '.sel:not(.isdone)'); assert.equal((await listed(id)).done, false);
});

ui('window: what needs you is on top, the longest waiting first, and goes back to its project once answered; projects stay where you drag them', async () => {
  const a = await newSession('please ASK first'); await pending(a);
  const b = await newSession('please ASK second'); await pending(b);
  const top = () => page.evaluate(() => { const out = []; let el = document.querySelector('#list .grp.needs'); for (const s of el?.nextElementSibling?.matches('section.nd') ? el.nextElementSibling.children : []) out.push(s.dataset.id); return out; });
  try {
    await page.waitForSelector(`.sess.need[data-id="${b}"]`);
    const l = await top(); assert.ok(l.indexOf(a) >= 0 && l.indexOf(a) < l.indexOf(b), l.join());
    assert.equal(await page.locator('.grp.needs .nn').innerText(), String(l.length));
    assert.equal(await page.locator(`.sess[data-id="${a}"]`).count(), 1);                                  // not in its project too
    // its title stays when the list scrolls, the sessions go under it, and a click on it goes back to the top
    const at = () => page.evaluate(() => { const l = $('list'), t = l.querySelector('.grp.needs').getBoundingClientRect().top - l.getBoundingClientRect().top; return { top: Math.round(l.scrollTop), t: Math.round(t), up: l.classList.contains('up') }; });
    const rest = await at(); assert.equal(rest.up, false);
    await page.evaluate(() => { $('list').style.flex = '0 0 150px'; $('list').scrollTop = 120; });
    await page.waitForFunction(() => $('list').classList.contains('up'));
    const down = await at(); assert.ok(down.top > 60 && down.t >= 0 && down.t <= rest.t, JSON.stringify([rest, down]));
    await page.click('[data-needtop]'); await page.waitForFunction(() => $('list').scrollTop === 0 && !$('list').classList.contains('up'));
    await page.evaluate(() => { $('list').style.flex = ''; });
  } finally { for (const id of [a, b]) { await svc.call(`sessions/${id}/stop`, {}); await idle(id); } }
  await page.waitForFunction(ids => ids.every(i => document.querySelector(`.sess[data-id="${i}"]:not(.need)`)), [a, b]);
  const order = () => page.locator('#list .grp[data-grp]').evaluateAll(l => l.map(g => g.dataset.grp));
  const was = await order(); assert.ok(was.length >= 2, was.join());
  await page.evaluate(ks => { for (const k of ks) V.shut[k] = true; renderList(); }, was);   // folded, so both headings are in view
  await page.dragAndDrop(`.grp[data-grp="${was[1]}"]`, `.grp[data-grp="${was[0]}"]`);
  await page.waitForFunction(k => document.querySelector('#list .grp[data-grp]').dataset.grp === k, was[1]);
  await until(async () => { const o = (await state()).prefs.projectOrder; return o.indexOf(was[1]) < o.indexOf(was[0]); }, 'the order to be saved');
  const other = await newSession('work in the other project', 'live', { cwd: was[0] }); await idle(other);   // the newest work moves nothing
  await until(() => page.evaluate(id => A.sessions.some(s => s.id === id), other), 'the new session in the window'); assert.deepEqual((await order()).slice(0, 2), [was[1], was[0]]);
  await page.dragAndDrop(`.grp[data-grp="${was[1]}"]`, `.grp[data-grp="${was[0]}"]`);                       // and down again
  await page.waitForFunction(k => document.querySelector('#list .grp[data-grp]').dataset.grp === k, was[0]);
  await page.evaluate(() => { V.shut = {}; renderList(); });
  for (const id of [a, b, other]) await svc.call(`sessions/${id}/delete`, {});
  await page.waitForFunction(ids => ids.every(i => !document.querySelector(`.sess[data-id="${i}"]`)), [a, b, other]);
});

ui('window: delete asks first', async () => {
  const id = await newSession('throwaway'); await idle(id);
  const row = `.sess[data-id="${id}"]`;
  await page.waitForSelector(row); await page.click(row); await page.waitForSelector('.me:has-text("throwaway")');
  await page.click(row, { button: 'right' }); await page.click('#smenu [data-do=delete]');
  assert.match(await page.locator('#ask').innerText(), /Delete this session\?[\s\S]*throwaway[\s\S]*cannot be undone/);
  await page.click('#ask [data-no]');
  assert.equal(await page.locator('#dim').isHidden(), true); assert.ok(fs.existsSync(fileOf(id)));
  await page.click(row, { button: 'right' }); await page.click('#smenu [data-do=delete]'); await page.click('#ask [data-yes]');
  await page.waitForFunction(r => !document.querySelector(r), row);
  assert.equal(fs.existsSync(fileOf(id)), false);
  assert.equal(await page.locator('.me:has-text("throwaway")').count(), 0);  // the window moved on to another session
});

ui('window: terminal view: type in it, go back to the chat, come back to the same terminal', async () => {
  const id = await newSession('for the terminal'); await idle(id);
  const row = `.sess[data-id="${id}"]`;
  await page.waitForSelector(row); await page.click(row); await page.waitForSelector('.me:has-text("for the terminal")');
  // the switch is in ⋮ until pinned; Done is always in the header
  assert.equal(await page.locator('#bView').isVisible(), false); assert.equal(await page.locator('#bDone').isVisible(), true);
  await more('view');
  await page.waitForFunction(() => document.querySelector('#xt .xterm-rows')?.innerText.includes('resumed'));
  assert.equal(await page.locator('#conv').isHidden(), true);
  await page.click('#xt'); await page.keyboard.type('hi from the window'); await page.keyboard.press('Enter');
  await page.waitForFunction(() => document.querySelector('#xt .xterm-rows').innerText.includes('you said: hi from the window'));
  await page.waitForSelector(`${row} .xb`);                                   // the sidebar says where the session lives now
  await page.click('#bMore'); await page.click('#hmenu [data-hpin="view"]');   // pinned: the switch shows in the header, the menu stays open
  assert.equal(await page.locator('#hmenu [data-hpin="view"].on').count(), 1);
  assert.deepEqual(await page.evaluate(() => JSON.parse(localStorage.getItem('ww.pins'))), ['view']);
  await page.keyboard.press('Escape'); await page.mouse.click(5, 5);
  await page.click('#bView');
  await page.waitForSelector('.ai:has-text("TERMINAL REPLY to hi from the window")');
  assert.equal(await page.locator('#term').isHidden(), true);
  await page.click('#bView');
  await page.waitForFunction(() => document.querySelector('#xt .xterm-rows')?.innerText.includes('you said: hi from the window'));
  await page.click('#xt'); await page.keyboard.type('/exit'); await page.keyboard.press('Enter'); // leaving it returns to the chat
  await page.waitForFunction(() => !document.querySelector('#conv').hidden && document.querySelector('#term').hidden);
  await page.waitForFunction(r => !document.querySelector(r + ' .xb'), row);
  await page.click('#bMore'); await page.click('#hmenu [data-hpin="view"]'); await page.mouse.click(5, 5);   // back to how it was
  assert.equal(await page.locator('#bView').isVisible(), false);
});

ui('window: a Stop Claude Code does not answer turns into Force stop, on the line and on the Stop button', async () => {
  await startNew('HANG in the window'); await page.waitForSelector('.w1:has-text("Wait for ever")');
  await page.click('#send[data-i="stop"]');
  await page.waitForSelector('.w1.stuck:has-text("not answering Stop") [data-force]');
  assert.equal(await page.getAttribute('#send', 'data-tip'), 'Force stop');
  if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT });
  await page.click('.w1.stuck [data-force]');
  await page.waitForSelector('#thread :text("Force stopped")');
  await page.waitForFunction(() => !document.querySelector('.w1'));
  assert.equal(await page.getAttribute('#send', 'data-tip'), 'Send');
});

ui('window: terminal view waits for a chat turn, and reports a terminal that failed', async () => {
  await send('SLOW job'); await page.waitForSelector('.w1');
  await more('view');
  assert.match(await page.locator('#tnote').innerText(), /working in the chat/);
  await page.click('#tnote [data-stopterm]');
  await page.waitForFunction(() => document.querySelector('#xt .xterm-rows')?.innerText.includes('resumed'));
  assert.equal(await page.locator('#tnote').isHidden(), true);
  await page.click('#xt'); await page.keyboard.type('crash'); await page.keyboard.press('Enter');
  await page.waitForFunction(() => /The terminal closed/.test(document.querySelector('#tnote').innerText));
  await page.click('#tnote [data-again]');
  await page.waitForFunction(() => document.querySelector('#tnote').hidden && document.querySelector('#xt .xterm-rows')?.innerText.includes('resumed'));
  await page.click('#xt'); await page.keyboard.type('/exit'); await page.keyboard.press('Enter');
  await page.waitForFunction(() => !document.querySelector('#conv').hidden);
});

ui('window: shows the model and effort a session was using, and keeps them for the next message', async () => {
  const id = sb.sessions.betaFable, row = `.sess[data-id="${id}"]`;
  await page.click(row); await page.waitForSelector('.me:has-text("Plan the beta launch")');
  assert.equal(await page.locator('#pModel').innerText(), 'Fable 5.2 · Extra');
  assert.equal((await page.locator('#pCtx').innerText()).trim(), '4%'); assert.match(await page.locator('#pCtx').getAttribute('data-tip'), /42k of 1M/);
  const before = readLog(sb).length;
  await send('carry on'); await page.waitForSelector('.ai:has-text("Echo: carry on")');
  assert.ok(readLog(sb).slice(before).some(l => l.includes(`resume=${id} model=claude-fable-5-2 effort=xhigh`)), readLog(sb).slice(before).join('|'));
  await page.click('#pModel'); await page.click('#mModel [data-e=low]'); await page.keyboard.press('Escape');   // a choice belongs to this session only
  assert.match(await page.locator('#pModel').innerText(), / · Low$/);
  await page.click(`.sess[data-id="${sb.sessions.betaOther}"]`); await page.waitForSelector('.me:has-text("Add a beta changelog")');
  assert.equal(await page.locator('#pModel').innerText(), 'Test · High');                // nothing recorded for effort: the default from settings
  await page.click(row); await page.waitForSelector('.me:has-text("Plan the beta launch")');
  assert.match(await page.locator('#pModel').innerText(), / · Low$/);
});

ui('window: a new session shows the real default model and effort, marked as the default in the menu', async () => {
  await page.click('#newSess');
  await page.waitForFunction(() => document.querySelector('#pModel').innerText === 'Sonnet 5.5 · High' || !document.querySelector('#mFrom').hidden);
  if (await page.locator('#mFrom').isVisible()) await page.click('#mFrom [data-usedef]');   // the project's last session ran on another
  await page.waitForFunction(() => document.querySelector('#pModel').innerText === 'Sonnet 5.5 · High');
  await page.click('#pModel');
  const names = await page.locator('#mModel .mp1 .item.mrw b').allInnerTexts();
  assert.deepEqual(names, ['Opus', 'Sonnet', 'Fable', 'Haiku']);   // a row per family, its version beside it
  assert.deepEqual(await page.locator('#mModel .item:has(small.mdef) b').allInnerTexts(), ['Sonnet']);
  assert.equal(await page.locator('#mModel small.mdef').innerText(), 'Default');
  assert.equal(await page.locator('#mModel .eseg .d').innerText(), 'High');   // the default effort
  await page.click('#mModel [data-v="claude-haiku-5-5"]');
  assert.equal(await page.locator('#pModel').innerText(), 'Haiku 5.5 · High');
  await page.click('#pModel'); await page.click('#mModel [data-v="claude-sonnet-5-5"]');
  assert.equal(await page.locator('#pModel').innerText(), 'Sonnet 5.5 · High');
});

ui('window: a new session in a project starts on its last session\'s model and effort, says so, and goes back to the default or makes it the default', async () => {
  const r = await svc.call('sessions', { cwd: sb.projects.beta, profile: 'live', text: 'ran on haiku', model: 'claude-haiku-5-5', effort: 'low' });
  await idle(r.body.sessionId);   // beta: no other session there runs on meanwhile
  const file = path.join(sb.home, '.claude', 'settings.json'), had = fs.readFileSync(file, 'utf8');
  try {
    await page.click('#newSess'); await page.click('#pProject'); await page.click(`#mProject [data-proj="${sb.projects.beta}"]`);
    await page.waitForFunction(() => document.querySelector('#pModel').innerText === 'Haiku 5.5 · Low');
    await page.waitForSelector('#pModel.last .lst');
    assert.match(await page.locator('#mFrom').innerText(), /Last session's\s*Use default/);
    assert.equal(await page.locator('#mFrom').getAttribute('data-tip'), 'Your default: Sonnet 5.5 · High');
    await page.click('#pModel'); await page.waitForSelector('#mModel .msrc:has-text("the last session")');
    assert.match(await page.locator('#mModel [data-mkdefm]').innerText(), /Make Haiku · Low the default/);
    await page.click('#mModel .msrc [data-usedef]');   // back to your default
    await page.waitForFunction(() => document.querySelector('#pModel').innerText === 'Sonnet 5.5 · High');
    assert.ok(await page.locator('#mFrom').isHidden());
    // pick Haiku and Low again, and make them the default together: the family as its alias
    await page.click('#pModel'); await page.click('#mModel [data-v="claude-haiku-5-5"]');
    await page.click('#pModel'); await page.click('#mModel [data-e=low]');
    await page.click('#mModel [data-mkdefm]');
    await until(() => { const j = JSON.parse(fs.readFileSync(file, 'utf8')); return j.model === 'haiku' && j.effortLevel === 'low'; }, 'Haiku and Low to be the default');
    await page.click('#pModel'); await page.waitForSelector('#mModel .item[data-v="claude-haiku-5-5"] small.mdef:has-text("Default")');
    assert.equal(await page.locator('#mModel [data-mkdefm]').count(), 0);
    // the star on an older version pins it
    await page.click('#mModel [data-mmore]');
    await page.hover('#mModel .item[data-v="claude-opus-4-8"]'); await page.click('#mModel .item[data-v="claude-opus-4-8"] [data-star]');
    await until(() => JSON.parse(fs.readFileSync(file, 'utf8')).model === 'claude-opus-4-8', 'Opus 4.8 to be pinned');
    await page.click('#pModel'); await page.waitForSelector('#mModel .item[data-v="claude-opus-4-8"] small.mdef.pin', { state: 'attached' });
    assert.match(await page.locator('#mModel [data-mmore]').innerText(), /Opus 4\.8/);                      // named on the first step too
    await page.keyboard.press('Escape');
  } finally { fs.writeFileSync(file, had); }
  await page.click('#newBtn');
});

ui('window: a default that follows a family is its newest version, also when known late or after a last session on an older one', async () => {
  // the default was read before Claude Code said its models, so it names the Opus before; the last session ran on that
  const r = await page.evaluate(() => {
    const was = { def: V.def, last: V.last, key: ML.key, models: MODELS }, out = {};
    try {
      MODELS = [MODELS[0], ['claude-opus-5-6', 'Opus 5.6', '', 'opus', 'Opus', '5.6'], ...MODELS.slice(1).filter(m => m[3] !== 'opus')]; ML.key ||= 'x';
      const run = (def, last) => { V.def = defOf(def); V.last = last; freshDef(); return [V.def.model, V.last?.model ?? null, V.last?.effort ?? null]; };
      out.follows = run({ model: 'claude-opus-5-5', follows: 'opus' }, { model: 'claude-opus-5-5', effort: 'low' });
      out.other = run({ model: 'claude-opus-5-5', follows: 'opus' }, { model: 'claude-haiku-5-5', effort: 'low' });
      out.pinned = run({ model: 'claude-opus-5-5' }, { model: 'claude-opus-4-8', effort: 'low' });
    } finally { V.def = was.def; V.last = was.last; ML.key = was.key; MODELS = was.models; }
    return out;
  });
  assert.deepEqual(r.follows, ['claude-opus-5-6', null, 'low']);                    // the newest, and the last session's effort
  assert.deepEqual(r.other, ['claude-opus-5-6', 'claude-haiku-5-5', 'low']);        // another family is still gone on with
  assert.deepEqual(r.pinned, ['claude-opus-5-5', 'claude-opus-4-8', 'low']);        // a pinned default changes nothing
});

ui('window: the cog opens Settings itself, once when one press arrives as two clicks', async () => {
  await page.keyboard.press('Escape');
  await page.evaluate(() => { const g = document.getElementById('bGear'); g.click(); g.click(); });
  await page.waitForSelector('#spage .pgh:has-text("General")');
  assert.equal(await page.locator('#gmenu').count(), 0);   // no quick menu any more
  await page.click('#dClose');
  assert.equal(await page.locator('#sdim').isHidden(), true);
});

ui('window: the model menu lists Claude Code\'s models, older ones under More models; About updates Claude Code', async () => {
  await page.click('#newSess');
  await page.waitForFunction(() => document.querySelector('#pModel').innerText === 'Sonnet 5.5 · High' || !document.querySelector('#mFrom').hidden);
  if (await page.locator('#mFrom').isVisible()) await page.click('#mFrom [data-usedef]');   // not the last session's model, which would show among them
  await page.click('#pModel');
  await page.waitForSelector('#mModel [data-mmore]');
  assert.deepEqual(await page.locator('#mModel .mp1 .item[data-v] b').allInnerTexts(), ['Opus', 'Sonnet', 'Fable', 'Haiku']);
  assert.deepEqual(await page.locator('#mModel .mp1 .item[data-v] .mv').allInnerTexts(), ['5.5', '5.5', '5.2', '5.5']);
  assert.equal((await page.locator('#mModel [data-mmore]').innerText()).trim(), 'Older versions');
  // pointing at an effort says what it does; the older versions slide in as a second step of the same size, and picking one goes back
  await page.hover('#mModel [data-e=max]'); assert.match(await page.locator('#mModel .edl').innerText(), /^Slowest/);
  const tall = () => page.evaluate(() => $('mModel').offsetHeight), was = await tall();
  await page.click('#mModel [data-mmore]'); await page.waitForSelector('#mModel .mp1', { state: 'hidden' });
  assert.equal(await tall(), was);
  assert.deepEqual(await page.locator('#mModel .mp2 .item[data-v] .nm').evaluateAll(l => l.map(x => [...x.children].map(c => c.textContent).join(' '))), ['Fable 5.1', 'Opus 4.8']);
  await page.click('#mModel [data-v="claude-fable-5-1"]'); await page.waitForSelector('#mModel .mp2', { state: 'hidden' });
  assert.match(await page.locator('#mModel [data-mmore].on').innerText(), /Fable 5\.1/); assert.equal(await tall(), was);
  await page.keyboard.press('Escape');
  assert.match(await page.locator('#pModel').innerText(), /^Fable 5\.1/);
  // A newer Claude Code with its own updates off: the cog shows a dot even with the sidebar open, and opens Settings on
  // About, which says where they are off.
  const vfile = path.join(sb.home, '.fake-claude-version'), cj = path.join(sb.home, '.claude.json'), cjWas = fs.readFileSync(cj, 'utf8');
  sb.ccLatest = '2.1.400';
  try {
    fs.writeFileSync(cj, JSON.stringify({ ...JSON.parse(cjWas), autoUpdates: false }));
    await svc.call('claude-code/check', {});
    fs.writeFileSync(cj, cjWas);
    await page.waitForSelector('#bGear.pipcc');
    await page.waitForSelector('#ccupd[data-k=ready]:has-text("Claude Code 2.1.400 is out")');   // and the sidebar says so
    assert.match(await page.locator('#ccupd').innerText(), /Its own updates are off \(autoUpdates is false in ~\/\.claude\.json\)/);
    assert.notEqual(await page.locator('#bGear').evaluate(g => getComputedStyle(g, '::after').display), 'none');
    await page.click('#bGear');
    await page.waitForSelector('#sCC:has-text("2.1.400 is out")');
    assert.match(await page.locator('#sCC').innerText(), /Its own updates are off \(autoUpdates is false in ~\/\.claude\.json\)/);
    assert.match(await page.locator('#sCC .sstate').innerText(), /^2\.1\.322$/);
    assert.match(await page.locator('#sSDK').innerText(), /Agent SDK/);
    await page.click('#sCC [data-set=ccgo]');
    await page.waitForSelector('#sCC:has-text("Updated to 2.1.400.")');
    assert.equal(await page.locator('#sCC .sstate').innerText(), '2.1.400');
    await page.waitForSelector('#bGear:not(.pipcc)');
    await page.waitForSelector('#ccupd', { state: 'hidden' });
    await page.click('#dClose');
    // With its own updates on, the next check updates it, and the sidebar tells until you close it.
    fs.rmSync(vfile, { force: true });
    await svc.call('claude-code/check', {});
    await page.waitForSelector('#ccupd[data-k=done]:has-text("To 2.1.400")');
    await page.click('#ccupd [data-c=later]');
    await page.waitForSelector('#ccupd', { state: 'hidden' });
    await page.click('#pModel');   // asked again after the update: the new Opus is there
    await page.waitForSelector('#mModel .item[data-v="claude-opus-5-6"] .mv:has-text("5.6")');
    await page.keyboard.press('Escape');
  } finally { fs.writeFileSync(cj, cjWas); fs.rmSync(vfile, { force: true }); sb.ccLatest = null; await svc.call('claude-code/check', {}); }
});

/* ---------- last: nothing leaked out of the sandbox ---------- */

ui('window: the changes panel lists changed files and shows each one\'s diff', async () => {
  await page.click(`.sess[data-id="${sb.sessions.alphaLive}"]`);
  await page.waitForSelector('.me:has-text("Tidy the alpha readme")');
  await page.click('#bMore'); assert.equal(await page.locator('#hmenu [data-h="changes"]').count(), 0);   // alpha is not a repository
  await page.keyboard.press('Escape'); await page.mouse.click(5, 5);
  await page.click(`.sess[data-id="${sb.sessions.betaOther}"]`);
  await until(async () => /^\d+$/.test(await page.innerText('#chN').catch(() => '')) || null, 'the count');
  await page.click('#bMore'); assert.match(await page.locator('#hmenu [data-h="changes"] .k').innerText(), /^\d+$/);
  await page.click('#hmenu [data-h="changes"]');
  await page.waitForSelector('#chT:has-text("changed files")');
  await page.click('#files [data-file="notes.txt"]');
  await page.waitForSelector('#diff .m:has-text("-two")');
  assert.deepEqual(await page.locator('#diff .p').allInnerTexts(), ['+2', '+four']);
  await page.click('#files [data-file="fresh.md"]');
  await page.waitForSelector('#diff .p:has-text("+# Fresh")');
  await page.click('#files [data-file="pic.bin"]');
  await page.waitForSelector('#diff .note:has-text("not text")');
  // a change made behind the app's back shows after a refresh
  fs.writeFileSync(path.join(sb.projects.beta, 'later.txt'), 'x\n');
  await page.click('#chRefresh');
  await page.waitForSelector('#files [data-file="later.txt"]');
  fs.rmSync(path.join(sb.projects.beta, 'later.txt'));
  await page.click('#chClose');
  assert.equal(await page.isVisible('#panel'), false);
});

ui('window: "/" lists skills, filters as you type, and Enter picks one', async () => {
  await page.click(`.sess[data-id="${sb.sessions.alphaLive}"]`);
  await page.waitForSelector('.me:has-text("Tidy the alpha readme")');
  await page.fill('#input', '/');
  await page.waitForSelector('#slash .skr[data-sk="mockup"]');
  assert.match(await page.innerText('#slash .skl'), /\d+ skills in this session/i);
  assert.match(await page.innerText('#slash .skr[data-sk="mockup"]'), /Project/);
  await page.fill('#input', '/rev');
  assert.deepEqual(await page.locator('#slash .skr').evaluateAll(els => els.map(e => e.dataset.sk)), ['code-review']);
  await page.fill('#input', '/t');
  await page.press('#input', 'ArrowDown');
  assert.equal(await page.locator('#slash .skr.on').getAttribute('data-sk'), 'tools:lint');
  await page.press('#input', 'Enter');
  assert.equal(await page.inputValue('#input'), '/tools:lint ');
  assert.equal(await page.isVisible('#slash'), false);
  await page.fill('#input', '/zzz');
  await page.waitForSelector('#slash .skr.none');
  await page.press('#input', 'Escape');
  assert.equal(await page.inputValue('#input'), '');
});

ui('window: the skills button in the box opens the same list as "/", and keeps what you had written', async () => {
  await page.fill('#input', '');
  await page.click('#bSkills');
  await page.waitForSelector('#slash .skr[data-sk="code-review"]');
  assert.equal(await page.inputValue('#input'), '/');
  assert.equal(await page.locator('#skw, #skl').count(), 0);                 // no side panel for skills any more
  // one line each, the whole description on hover
  assert.ok((await page.locator('#slash .skr[data-sk="compact"]').boundingBox()).height < 36);
  assert.equal(await page.getAttribute('#slash .skr[data-sk="compact"]', 'title'), null);   // no second, system tooltip
  await page.setViewportSize({ width: 700, height: 500 });
  await page.hover('#slash .skr[data-sk="compact"]');
  await page.waitForSelector('#tip:visible');
  assert.equal(await page.innerText('#tip'), 'Free up context by summarizing the conversation so far');
  const tb = await page.locator('#tip').boundingBox();
  assert.ok(tb.width <= 280 && tb.x >= 0 && tb.x + tb.width <= 700 && tb.y >= 0 && tb.y + tb.height <= 500, JSON.stringify(tb));
  await page.setViewportSize({ width: 1400, height: 880 });
  await page.mouse.move(5, 5);
  await page.waitForSelector('#tip', { state: 'hidden' });
  await page.hover('#bSkills'); await page.waitForSelector('#tip.note:visible');                // a name, a dim line, and its key
  assert.equal(await page.textContent('#tip .tipn'), 'Skills/'); assert.equal(await page.innerText('#tip kbd'), '/');
  await page.hover('#mic');                                                                    // straight on to the next one: no wait
  await page.waitForFunction(() => document.querySelector('#tip .tipn')?.textContent.startsWith('Dictate'), null, { timeout: 300 });
  assert.deepEqual(await page.locator('#tip kbd').allInnerTexts(), ['Ctrl', 'Shift', 'Space']);
  await page.mouse.move(5, 5); await page.waitForSelector('#tip', { state: 'hidden' });
  await page.click('#bSkills');                                              // pressing it again closes the list
  await page.waitForSelector('#slash', { state: 'hidden' }); assert.equal(await page.inputValue('#input'), '');
  await page.fill('#input', 'a header');                                     // with a message already written, the skill goes in front of it
  await page.click('#bSkills'); await page.click('#slash .skr[data-sk="mockup"]');
  assert.equal(await page.inputValue('#input'), '/mockup a header');
  await page.press('#input', 'Enter');
  await page.waitForSelector('.me:has-text("a header") .chip:has-text("mockup")');
});

ui('window: attach files with the paperclip, remove one, send; the message shows the picture as a card and the file by name', async () => {
  await page.click(`.sess[data-id="${sb.sessions.alphaLive}"]`);
  await page.waitForSelector('.me:has-text("Tidy the alpha readme")');
  await page.setInputFiles('#filePick', [
    { name: 'shot.png', mimeType: 'image/png', buffer: Buffer.from(PNG, 'base64') },
    { name: 'second.png', mimeType: 'image/png', buffer: Buffer.from(PNG, 'base64') },
    { name: 'tokens.css', mimeType: 'text/css', buffer: Buffer.from(':root{}') }]);
  await page.waitForSelector('#atts .ath >> nth=1');
  assert.match(await page.innerText('#atts .fch'), /tokens\.css/);
  await page.click('#atts .ath >> nth=1 >> [data-rm]');
  assert.equal(await page.locator('#atts .ath').count(), 1);
  await send('Use these for the header');
  const mine = '.me:has-text("Use these for the header")';
  await page.waitForSelector(`${mine} .mpic img`);
  assert.equal(await page.locator(`${mine} .mpic`).count(), 1);
  assert.equal(await page.innerText(`${mine} .matt`), 'tokens.css');
  const img = page.locator(`${mine} .mpic img`);
  await until(async () => (await img.getAttribute('src')).startsWith('/api/picture/') && await img.evaluate(i => i.naturalWidth === 1), 'the service\'s copy of the picture, once it has the message', 5000);
  await page.click(`${mine} .mpic`); await page.waitForSelector('#lbx:not([hidden]) #lbxImg');      // opens large
  await page.keyboard.press('Escape'); await page.waitForSelector('#lbx', { state: 'hidden' });
  assert.equal(await page.locator('#atts .ath, #atts .fch').count(), 0);   // the box is empty again
  // where the window can tell where a file lives (the Electron window), the path is sent, not the contents
  const real = path.join(sb.projects.alpha, 'spec.txt'); fs.writeFileSync(real, 'the spec');
  await page.evaluate(p => { window.workwood = { pathFor: () => p }; }, real);
  await page.waitForSelector('.ai:has-text("Echo: Use these for the header")');
  await page.waitForSelector('#send[data-tip="Send"]');             // the first turn is over; until then the button means Stop
  await page.setInputFiles('#filePick', [{ name: 'spec.txt', mimeType: 'text/plain', buffer: Buffer.from('not this') }]);
  await page.waitForSelector('#atts .fch[data-tip]');
  await send('Follow the spec');
  await page.waitForSelector(`.ai li:has-text("${real}")`);
  await page.evaluate(() => { delete window.workwood; });
});

ui('window: a question card has its own mic for the typed answer, and the dictated text is sent', async () => {
  await startNew('ASK me by voice');
  await page.waitForSelector('#qcard:has-text("Which direction")');
  await page.click('#qcard [data-mic]');
  await page.waitForSelector('#qcard .qtype.rec #voice');                            // the waveform shows in the answer field
  await page.waitForFunction(() => /dictated words/.test(document.getElementById('qText').value));
  await page.click('#qcard [data-mic]');
  await page.waitForSelector('#voice', { state: 'hidden' });
  assert.match(await page.inputValue('#qText'), /^(dictated words ?)+$/);
  assert.equal(await page.locator('#box #voice').count(), 1);                        // and goes back to the message box afterwards
  await page.click('[data-act=next]');
  await page.click('.qopt:has-text("Docs")');
  await page.click('#qcard [data-mic]');                                             // still recording when Send is pressed: the text goes along
  await page.waitForFunction(() => /dictated words/.test(document.getElementById('qText').value));
  await page.click('[data-act=send]');
  await page.waitForSelector('.ai:has-text("ANSWERS")');
  assert.match(await page.locator('.ai').last().innerText(), /"dictated words.*".*"dictated words.*"/);
});

ui('window: the mic button dictates into the message box, after what was typed; Escape discards', async () => {
  await page.click(`.sess[data-id="${sb.sessions.alphaLive}"]`);
  await page.waitForSelector('.me:has-text("Tidy the alpha readme")');
  await page.fill('#input', 'Typed first,');
  await page.click('#mic');
  await page.waitForSelector('#box.rec');
  await page.waitForSelector('#vtime:has-text("0:01")');
  await page.waitForFunction(() => /^Typed first,( dictated words)+$/.test(document.getElementById('input').value));   // heard so far, while still recording
  const early = await page.inputValue('#input');
  await page.click('#mic');
  await page.waitForSelector('#box:not(.rec)');
  await page.waitForSelector('#voice', { state: 'hidden' });
  const said = await page.inputValue('#input');
  assert.match(said, /^Typed first,( dictated words)+$/);
  assert.ok(said.length >= early.length);                        // what was already written down stayed
  await page.click('#mic');
  await page.waitForSelector('#box.rec');
  await page.keyboard.press('Escape');
  await page.waitForSelector('#box:not(.rec)');
  assert.equal(await page.inputValue('#input'), said);
  // the same with the mouse: the discard button; and holding the mic records until it is let go
  await page.click('#mic');
  await page.waitForSelector('#box.rec');
  await page.click('#vCancel');
  await page.waitForSelector('#box:not(.rec)');
  assert.equal(await page.inputValue('#input'), said);
  await page.fill('#input', '');
  const m = await page.locator('#mic').boundingBox();
  await page.mouse.move(m.x + m.width / 2, m.y + m.height / 2);
  await page.mouse.down();
  await page.waitForSelector('#box.rec');
  await page.waitForFunction(() => /dictated words/.test(document.getElementById('input').value));
  // the clock steps back while the button is held (WSL sets it back up to a second at a time): letting go still stops
  await page.evaluate(() => { const real = Date.now; window.__realNow = real; Date.now = () => real() - 5000; });
  try {
    await page.mouse.up();
    await page.waitForSelector('#voice', { state: 'hidden' });
  } finally { await page.evaluate(() => { if (window.__realNow) Date.now = window.__realNow; }); }
  assert.match(await page.inputValue('#input'), /^dictated words/);
  await page.fill('#input', '');
});

ui('window: dictation stays with the session it was started in: going to another one stops it, and what was said is in the first one\'s draft', async () => {
  const row = id => page.locator(`.sess[data-id="${id}"]`);
  await row(sb.sessions.alphaLive).click();
  await page.waitForSelector('.me:has-text("Tidy the alpha readme")');
  await page.fill('#input', 'For alpha,');
  await page.click('#mic');
  await page.waitForSelector('#box.rec');
  await page.waitForFunction(() => /dictated words/.test(document.getElementById('input').value));
  await row(sb.sessions.betaOther).click();
  await page.waitForSelector('#box:not(.rec)');
  await page.waitForSelector('#voice', { state: 'hidden' });                 // written down, and done
  assert.equal(await page.inputValue('#input'), '');
  await page.waitForTimeout(1200);                                           // nothing arrives here later either
  assert.equal(await page.inputValue('#input'), '');
  assert.match(await row(sb.sessions.alphaLive).locator('.l2').innerText(), /For alpha, dictated words/);
  await row(sb.sessions.alphaLive).click();
  assert.match(await page.inputValue('#input'), /^For alpha,( dictated words)+$/);
  await page.fill('#input', '');
  await page.waitForSelector('.sess .l2 .dft', { state: 'detached' });
});

ui('window: while the agent works you can write to it; the button stops only when the box is empty', async () => {
  await startNew('please LISTEN while you build');
  await page.waitForSelector('.w1:has-text("Build everything")');
  assert.equal(await page.locator('#send').getAttribute('data-tip'), 'Stop');
  assert.match(await page.locator('#input').getAttribute('placeholder'), /while it works/);
  await page.press('#input', 'Enter');                                            // Enter on an empty box does not stop the turn
  await page.fill('#input', 'use the blue one');
  assert.equal(await page.locator('#send').getAttribute('data-tip'), 'Send');
  await page.press('#input', 'Enter');
  await page.waitForSelector('.me:has-text("use the blue one")');
  await page.waitForSelector('.ai:has-text("Heard mid-turn: use the blue one")');
  assert.equal(await page.locator('#input').inputValue(), '');
});

ui('window: a message written while the agent works waits on top of the box; ↑ takes it back, Send now sends it at once', async () => {
  await startNew('do these STEPS');
  await page.waitForSelector('.w1:has-text("Build slowly")');
  await page.fill('#input', 'second thought'); await page.press('#input', 'Enter');
  await page.waitForSelector('#queue .qm:has-text("second thought")');
  assert.equal(await page.inputValue('#input'), '');
  assert.equal(await page.locator('.me:has-text("second thought")').count(), 0);
  await page.press('#input', 'ArrowUp');
  await until(async () => await page.inputValue('#input') === 'second thought', 'the message to come back to the box');
  await page.waitForSelector('#queue', { state: 'hidden' });
  await page.fill('#input', 'second thought, better'); await page.press('#input', 'Enter');
  await page.click('#queue .qm:has-text("second thought, better") [data-qnow]');
  await page.waitForSelector('.ai:has-text("Echo: second thought, better")');
  await page.waitForSelector('#queue', { state: 'hidden' });
  assert.equal(await page.locator('.ai:has-text("Steps done")').count(), 0);
});

ui('window: Ctrl Enter in an empty box sends the message waiting in the queue now', async () => {
  await startNew('do these STEPS');
  await page.waitForSelector('.w1:has-text("Build slowly")');
  await page.fill('#input', 'go on with this'); await page.press('#input', 'Enter');
  await page.waitForSelector('#queue .qm:has-text("go on with this") [data-qnow]');
  await page.press('#input', 'Control+Enter');
  await page.waitForSelector('.ai:has-text("Echo: go on with this")');
  await page.waitForSelector('#queue', { state: 'hidden' });
  assert.equal(await page.locator('.ai:has-text("Steps done")').count(), 0);
});

ui('window: Background on a running step: it goes to the tray and the agent carries on', async () => {
  await startNew('do these STEPS in the background');
  await page.waitForSelector('.w1:has-text("Build slowly")');
  const step = page.locator('.step:has-text("Build slowly")');
  await step.locator('[data-bgstep]').click();
  await page.waitForSelector('#tray:has-text("Build slowly")');                 // the strip of what runs in the background
  await step.locator('.stt.bg').waitFor();
  assert.equal(await step.locator('[data-bgstep]').count(), 0);
  await page.waitForSelector('.ai:has-text("Carried on while it builds.")');
  await page.waitForSelector('#tray', { state: 'hidden' });                           // and it leaves when the build ends
  assert.equal(await page.locator('.ai:has-text("Steps done")').count(), 0);
});

ui('window: Send now on a step it cannot move to the background: the answer arrives without a reload', async () => {
  await startNew('do a HOLD step in the window');
  await page.waitForSelector('.w1:has-text("Build it all")');
  await page.fill('#input', 'answer this instead'); await page.press('#input', 'Enter');
  await page.click('#queue .qm:has-text("answer this instead") [data-qnow]');
  await page.waitForSelector('.sys:has-text("Interrupted")');
  await page.waitForSelector('.ai:has-text("Echo: answer this instead")');
  await page.waitForSelector('#send[data-tip="Send"]');
});

ui('window: a long conversation has a rail of turns and an outline you can search and jump from', async () => {
  await startNew('first thing to do'); await page.waitForSelector('.ai:has-text("Echo: first thing")');
  assert.equal(await page.locator('#rail').isHidden(), true);                      // nothing to navigate yet
  const rid = await page.locator('.sess.sel').getAttribute('data-id');
  for (const t of ['take a SCREENSHOT', 'third and last']) { await idle(rid); await page.waitForSelector('#send[data-tip="Send"]'); await send(t); await page.waitForSelector(`.me:has-text("${t}")`); await until(async () => (await session(rid)).items.some(i => i.kind === 'user' && i.text === t), 'the message to arrive'); }
  await page.waitForSelector('.ai:has-text("Echo: third and last")');
  await page.waitForFunction(() => document.querySelectorAll('#rail button').length === 3);
  assert.match(await page.locator('#rail button').nth(1).getAttribute('data-tip'), /^Turn 2 of 3 .*1 command.* — take a SCREENSHOT$/);
  await more('outline');
  assert.equal(await page.locator('#olT').innerText(), 'Conversation · 3 turns');
  assert.deepEqual(await page.locator('#oll .olrow b').allInnerTexts(), ['first thing to do', 'take a SCREENSHOT', 'third and last']);
  assert.equal(await page.locator('#oll .daysep').innerText(), 'Today');
  assert.equal(await page.locator('#thread .dayline').count(), 0);                     // all of it today: no day line in the thread
  await page.fill('#olQ', 'screenshot is ready');                                  // finds what the agent said, too
  await page.waitForSelector('#oll .olrow .snip mark:has-text("screenshot is ready")');   // the message that says it, and whose it is
  assert.deepEqual(await page.locator('#oll .olrow .mt').allInnerTexts(), ['Agent']);
  await page.fill('#olQ', 'third and last');                                       // both of you said it: only yours, or only the agent's
  assert.deepEqual(await page.locator('#oll .olrow .mt').allInnerTexts(), ['You', 'Agent']);
  await page.click('#olWho [data-who="agent"]'); assert.deepEqual(await page.locator('#oll .olrow .mt').allInnerTexts(), ['Agent']);
  await page.click('#olWho [data-who="you"]'); assert.deepEqual(await page.locator('#oll .olrow .mt').allInnerTexts(), ['You']);
  await page.fill('#olQ', 'zebra'); await page.waitForSelector('#oll:has-text("Nothing you wrote matches.")');
  await page.click('#olWho [data-who="all"]');
  await page.fill('#olQ', 'zebra'); await page.waitForSelector('#oll:has-text("Nothing in this conversation matches.")');
  await page.fill('#olQ', ''); await page.click('#oll .olrow >> nth=0');
  await page.waitForFunction(() => document.getElementById('scroll').scrollTop < 40);
  await page.click('#olClose'); await page.waitForSelector('#panel', { state: 'hidden' });
  const id = await page.locator('.sess.sel').getAttribute('data-id');              // a session not started shows no rail from the one before
  await page.click('#newBtn'); await page.waitForSelector('#dash .hcd');
  assert.equal(await page.locator('#rail').isHidden(), true);
  await page.click(`.sess[data-id="${id}"]`);
  await page.waitForFunction(() => document.querySelectorAll('#rail button').length === 3);
});

ui('window: your message shows when you sent it beside Copy, an answer when it came, the full date on hover; a line marks where the day changes', async () => {
  const id = '7c1d2e3f-4a5b-4c6d-8e7f-901a2b3c4d5e', f = fileOf(id), day = 864e5;
  const at = (back, h) => { const d = new Date(Date.now() - back * day); d.setHours(h, 4, 0, 0); return d.toISOString(); };
  const U = (ts, text) => ({ type: 'user', cwd: sb.projects.alpha, sessionId: id, timestamp: ts, message: { role: 'user', content: text } });
  const R = (ts, text) => ({ type: 'assistant', cwd: sb.projects.alpha, sessionId: id, timestamp: ts, message: { role: 'assistant', model: 'claude-test', content: [{ type: 'text', text }] } });
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, [U(at(1, 18), 'messages go missing under load'), R(at(1, 18), 'The client now waits for an ack.'),
    U(at(1, 19), 'and on reconnect?'), R(at(1, 19), 'It sends the token first.'),
    U(at(0, 9), 'does the token refresh?'), R(at(0, 9), 'Yes, on a 401.')].map(l => JSON.stringify(l)).join('\n') + '\n');
  try {
    await until(async () => (await state()).sessions.find(x => x.id === id), 'the planted session', 40000);
    await page.evaluate(id => openSession(id), id);
    await page.waitForSelector('.ai:has-text("Yes, on a 401.")');
    assert.deepEqual(await page.locator('#thread .dayline').allInnerTexts(), ['Yesterday', 'Today']);   // above the first (not today), then where it changes
    const me = page.locator('.me:has-text("does the token refresh?")'), time = me.locator('.macts time');
    const clock = await page.evaluate(ts => new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }), at(0, 9));
    assert.equal(await time.innerText(), clock);
    assert.match(await time.getAttribute('data-tip'), new RegExp(', ' + clock + '$'));
    assert.equal(await time.evaluate(e => getComputedStyle(e.parentElement).opacity), '0');          // only when you point at the message
    await me.hover(); await page.waitForFunction(e => getComputedStyle(e).opacity === '1', await me.locator('.macts').elementHandle());
    // Claude Code wrote no end of turn here (it seldom does): each answer shows when it came, from the file
    const ans = page.locator('.ai:has-text("Yes, on a 401.") .afoot time');
    assert.equal(await ans.innerText(), clock); assert.match(await ans.getAttribute('data-tip'), new RegExp(', ' + clock + '$'));
    assert.equal(await page.locator('.ai:has-text("The client now waits for an ack.") .afoot time').innerText(),
      await page.evaluate(ts => new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }), at(1, 18)));
  } finally { fs.rmSync(f, { force: true }); }
});

ui('window: files and folders an answer names are links to VS Code once they turn out to be there', async () => {
  const dir = sb.projects.alpha; fs.mkdirSync(path.join(dir, 'src'), { recursive: true }); fs.writeFileSync(path.join(dir, 'src', 'main.js'), 'x');
  try {
    await startNew('changed `src/main.js:7` and src/main.js, in `src/`; not `src/nope.js` or `e.code`', { project: 'alpha' }); await page.waitForSelector('.ai [data-epath="src/main.js:7"].ok');
    assert.deepEqual(await page.$$eval('.ai [data-epath]', es => es.map(e => [e.dataset.epath, e.classList.contains('ok')])),
      [['src/main.js:7', true], ['src/main.js', true], ['src/', true], ['src/nope.js', false], ['e.code', false]]);
    const from = readLog(sb).length;
    await page.click('.ai [data-epath="src/main.js:7"]');
    await until(() => readLog(sb).slice(from).includes(`code ${dir} -g ${path.join(dir, 'src', 'main.js')}:7`), 'VS Code at the line');
  } finally { fs.rmSync(path.join(dir, 'src'), { recursive: true, force: true }); }
});

ui('window: links in an answer open in your browser: a pull request or issue as a chip with its state, a port as the tray\'s chip, others as links; hover or right-click to copy; the newest pull request sits beside the title', async () => {
  const srv = http.createServer().listen(0, '127.0.0.1'); await new Promise(r => srv.once('listening', r)); const port = srv.address().port;
  try {
    await startNew(`Opened [the fix](https://github.com/acme/shop/pull/7), then https://github.com/acme/shop/pull/8. Closes https://github.com/acme/shop/issues/9. Up at http://localhost:${port}/admin and \`localhost:1\`; see (https://vite.dev/guide/env?a=1&b=2).`);
    await page.waitForSelector('.ai a.gh.closed');
    assert.deepEqual(await page.$$eval('.ai a.gh', es => es.map(e => [e.dataset.gh, ['open', 'draft', 'merged', 'closed'].find(c => e.classList.contains(c)), e.textContent.trim(), e.target])), [
      ['https://github.com/acme/shop/pull/7', 'merged', 'acme/shop#7', '_blank'], ['https://github.com/acme/shop/pull/8', 'draft', 'acme/shop#8', '_blank'], ['https://github.com/acme/shop/issues/9', 'closed', 'acme/shop#9', '_blank']]);
    await page.waitForSelector(`.ai a.prt[data-port="${port}"].live`); await page.waitForSelector('.ai a.prt[data-port="1"].n');
    assert.equal(await page.getAttribute(`.ai a.prt[data-port="${port}"]`, 'href'), `http://localhost:${port}/admin`);
    assert.deepEqual(await page.$$eval('.ai a.wl', es => es.map(e => [e.getAttribute('href'), e.innerText.trim(), e.target])), [['https://vite.dev/guide/env?a=1&b=2', 'https://vite.dev/guide/env?a=1&b=2', '_blank']]);
    // the newest pull request beside the title; the others in a menu
    await page.waitForSelector('#hPr a.gh.draft[data-gh="https://github.com/acme/shop/pull/8"]');
    assert.equal(await page.innerText('#ghMore'), '+1');
    await page.click('#ghMore'); await page.waitForSelector('#prm:visible');
    assert.deepEqual(await page.$$eval('#prm a', es => es.map(e => [e.getAttribute('href'), e.querySelector('.prt1').innerText])), [['https://github.com/acme/shop/pull/8', 'Draft one'], ['https://github.com/acme/shop/pull/7', 'Merged one']]);
    await page.click('#ghMore'); await page.waitForSelector('#prm', { state: 'hidden' });
    // pointing at a link shows where it goes, and Copy; a right-click offers Copy link too
    await page.evaluate(() => { window.copied = null; navigator.clipboard.writeText = t => { window.copied = t; return Promise.resolve(); }; });
    await page.hover('.ai a.wl'); await page.waitForSelector('#lcard:visible');
    assert.equal(await page.innerText('#lcard .lu'), 'vite.dev/guide/env?a=1&b=2');
    await page.click('#lcard [data-lcopy]'); await page.waitForSelector('#lcard [data-lcopy].ok');
    assert.equal(await page.evaluate(() => window.copied), 'https://vite.dev/guide/env?a=1&b=2');
    await page.hover('.ai a.gh.merged'); await page.waitForFunction(() => document.querySelector('#lcard .lt')?.innerText.includes('Merged one'));
    await page.click('.ai a.gh.closed', { button: 'right' }); await page.waitForSelector('#lmenu:visible');
    await page.click('#lmenu [data-lcopy]'); await page.waitForSelector('#lmenu', { state: 'hidden' });
    assert.equal(await page.evaluate(() => window.copied), 'https://github.com/acme/shop/issues/9');
  } finally { srv.close(); await page.mouse.move(0, 0); }
});

ui('window: a pull request merged while its session is open shows Merged without a reload: asked fresh when the window comes back, again once its answer is old', async () => {
  const pr = 'https://github.com/acme/shop/pull/40', merged = path.join(sb.root, 'merged-40');
  try {
    await startNew(`Opened ${pr}.`);
    await page.waitForSelector(`#hPr a.gh.open[data-gh="${pr}"]`);
    fs.writeFileSync(merged, '');
    await page.evaluate(() => { for (const g of GHS.values()) g.at -= 20_000; dispatchEvent(new Event('focus')); });   // the window comes back a while later
    await page.waitForSelector(`#hPr a.gh.merged[data-gh="${pr}"]`); await page.waitForSelector(`.ai a.gh.merged[data-gh="${pr}"]`);
    // merged is final: it is not asked again
    const from = readLog(sb).length;
    await page.evaluate(() => { for (const g of GHS.values()) g.at -= 10 * 60_000; dispatchEvent(new Event('focus')); linkLook(); });
    await sleep(300);
    assert.deepEqual(readLog(sb).slice(from).filter(l => l.includes('pulls/40')), []);
  } finally { fs.rmSync(merged, { force: true }); }
});

ui('window: a code block in an answer copies just its code, from the button that shows when you point at it', async () => {
  await startNew('run this\n```sh\nls -la\necho "<b>"\n```'); await page.waitForSelector('.ai .cdb');
  await page.evaluate(() => { window.copied = null; navigator.clipboard.writeText = t => { window.copied = t; return Promise.resolve(); }; });
  assert.equal(await page.locator('.ai .cdb [data-cpcode]').evaluate(b => getComputedStyle(b).opacity), '0');
  await page.hover('.ai .cdb'); await page.click('.ai .cdb [data-cpcode]');
  await page.waitForSelector('.ai .cdb [data-cpcode].done');
  assert.equal(await page.evaluate(() => window.copied), 'ls -la\necho "<b>"');
});

ui('window: an answer is read aloud from the speaker before Copy, sentence by sentence; the player can be a strip, the foot line or a card', async () => {
  await startNew('Read this slowly. Then a second one.'); await page.waitForSelector('.ai:has-text("Echo: Read this slowly")');
  const id = await page.locator('.sess.sel').getAttribute('data-id'); await idle(id); await page.waitForSelector('#send[data-tip="Send"]');
  const now = () => page.evaluate(() => { const h = CSS.highlights.get('ra-now'); return h ? [...h][0].toString() : null; });
  const before = readLog(sb).length;
  try {
  // the strip: in front, lit sentence, Space pauses, → steps, Esc stops
  await page.click('.tfoot [data-ra]');
  await page.waitForSelector('#hstrip.ply:has-text("Reading aloud · 1 of 2")');
  await until(async () => (await now()) === 'Echo: Read this slowly.', 'the first sentence to be lit');
  await until(() => readLog(sb).slice(before).some(l => l === 'speak af_bella Echo: Read this slowly.'), 'the first clip');
  await page.waitForSelector('#hstrip [data-ra-pp][data-tip="Pause"]');
  await page.focus('#input'); await page.keyboard.press('Space');
  await page.waitForSelector('#hstrip [data-ra-pp][data-tip="Play"]');
  assert.equal(await page.inputValue('#input'), '');
  await page.keyboard.press('ArrowRight'); await page.waitForSelector('#hstrip:has-text("2 of 2")');
  await until(async () => (await now()) === 'Then a second one.', 'the second sentence to be lit');
  await page.keyboard.press('Escape'); await page.waitForSelector('#hstrip', { state: 'hidden' });
  assert.equal(await now(), null);
  // with another strip up, reading goes in front and the other waits behind, counted by the tab; Show all docks them
  await page.evaluate(() => { V.context = { used: 160000, window: 200000 }; renderComposer(); });
  await page.waitForSelector('#hstrip:has-text("Context 160k")');
  await page.click('.tfoot [data-ra]'); await page.waitForSelector('#hstrip.ply');
  await page.waitForSelector('#hdeck .htab:has-text("2")'); assert.equal(await page.locator('#hdeck .lip').count(), 1);
  await page.click('#hdeck [data-hall]'); await page.waitForSelector('#hdeck.open .hstrip:has-text("Context 160k")');
  await page.click('#hdeck [data-hall-fold]'); await page.waitForSelector('#hdeck .lip');
  await page.keyboard.press('Escape'); await page.waitForSelector('#hstrip:has-text("Context 160k")');
  assert.equal(await page.locator('#hdeck').isVisible(), false);
  await page.click('#hstrip [data-hx]'); await page.waitForSelector('#hstrip', { state: 'hidden' });
  // under the answer: the foot line becomes the player
  await svc.call('settings', { readPlace: 'answer' }); await page.waitForFunction(() => A.prefs.readPlace === 'answer');
  await page.click('.tfoot [data-ra]'); await page.waitForSelector('.tfoot.ply [data-ra-pp]');
  assert.equal(await page.locator('#hstrip').isVisible(), false);
  await page.click('.tfoot.ply [data-ra-x]'); await page.waitForSelector('.tfoot.ply', { state: 'detached' });
  // the mini player: a card, bottom center, dragged to top right, where it stays
  await svc.call('settings', { readPlace: 'mini' }); await page.waitForFunction(() => A.prefs.readPlace === 'mini');
  await page.evaluate(() => localStorage.removeItem('ww.raSpot'));
  await page.click('.tfoot [data-ra]'); await page.waitForSelector('#raMini:not([hidden]):has-text("Reading aloud")');
  assert.equal(await page.locator('#raMini').evaluate(m => m.style.left), '50%');
  let g = null; await until(async () => (g = await page.locator('#raMini [data-ra-grip]').boundingBox())?.width > 0, 'the card to be laid out');
  const conv = await page.locator('#conv').boundingBox();
  await page.mouse.move(g.x + g.width / 2, g.y + g.height / 2); await page.mouse.down();
  await page.mouse.move(conv.x + conv.width - 60, conv.y + 40, { steps: 4 });
  await page.waitForSelector('.radrop [data-spot="top-right"].hl');
  await page.mouse.up(); await page.waitForSelector('.radrop', { state: 'detached' });
  assert.equal(await page.evaluate(() => localStorage.getItem('ww.raSpot')), 'top-right');
  assert.deepEqual(await page.locator('#raMini').evaluate(m => [m.style.top, m.style.right]), ['12px', '16px']);
  await page.keyboard.press('Escape'); await page.waitForSelector('#raMini', { state: 'hidden' });
  // Settings: the voice, the player as three pictures, the speed
  await page.evaluate(() => openSettings(STABS.indexOf('Speech'))); await page.waitForSelector('#spage .rlc');
  assert.deepEqual(await page.locator('#spage .rlc b').allInnerTexts(), ['Strip', 'Under the answer', 'Mini player']);
  assert.equal(await page.locator('#spage .rlc.on b').innerText(), 'Mini player');
  await page.click('#spage .rlc[data-rplace="strip"]'); await page.waitForSelector('#spage .rlc.on[data-rplace="strip"]');
  await page.click('#spage [data-rspd="1.5"]'); await page.waitForSelector('#spage [data-rspd="1.5"].on');
  assert.equal((await svc.call('settings', {})).body.readSpeed, 1.5);
  await page.keyboard.press('Escape');
  } finally {  // a failure here must not leave the next tests a card, or reading on
    await page.mouse.up(); await page.evaluate(() => { raStop(); localStorage.removeItem('ww.raSpot'); });
    await svc.call('settings', { readPlace: 'strip', readSpeed: 1 });
  }
});

ui('window: before Kokoro is here the speaker opens Speech settings, where Download gets it and the speaker then reads', async () => {
  const bare = await startService(sb, { WORKWOOD_TTS_ABSENT: '1', WORKWOOD_TTS_GET_MS: '1500', WORKWOOD_GPU: '', WORKWOOD_WSL: '1' });
  const p = await browser.newPage({ viewport: { width: 1400, height: 880 } });
  try {
    p.setDefaultTimeout(8000);
    await p.goto(bare.address + '#' + sb.sessions.alphaLive);
    await p.waitForSelector('.ai:has-text("The readme is tidied.")');
    await p.click('.tfoot [data-ra]');
    await p.waitForSelector('#spage .pgh:has-text("Speech")');
    await p.waitForSelector('#spage [data-set="getread"]');
    assert.match(await p.innerText('#spage'), /Needs an NVIDIA graphics card[\s\S]*Get the driver[\s\S]*Read answers aloud[\s\S]*A 327 MB download, once/);
    assert.equal(await p.getAttribute('#spage a.sval', 'href'), 'https://www.nvidia.com/Download/index.aspx');
    await p.click('#spage [data-set="getread"]');
    await p.waitForSelector('#spage .pbar');
    await p.waitForSelector('#spage #sVoice');                                            // here: the voice and player rows
    assert.equal(await p.locator('#spage [data-set="readauto"].on').count(), 0);           // and nothing more turned on
    await p.keyboard.press('Escape'); await p.waitForSelector('#sdim', { state: 'hidden' });
    await p.click('.tfoot [data-ra]');
    await p.waitForSelector('#hstrip.ply:has-text("Reading aloud")');
  } finally { await p.close(); bare.stop(); }
});

ui('window: a previewed page is read aloud from its header, open questions first; Read section by a heading; full width, the player is in the header', async () => {
  await startNew('please build a MOCKUP'); await page.waitForSelector('.hero.n3');
  // an answer's speaker reads the turn's last answer only, as Copy takes it
  await idle(await page.locator('.sess.sel').getAttribute('data-id'));
  await page.click('.tfoot [data-ra]'); await page.waitForSelector('#hstrip.ply');
  assert.deepEqual(await page.evaluate(() => RA.sents.map(x => x.say)), ['Both directions are ready.']);
  await page.keyboard.press('Escape'); await page.waitForSelector('#hstrip', { state: 'hidden' });
  const file = await page.locator('.hero .hc:has-text("light.html")').getAttribute('data-open');
  fs.writeFileSync(file, `<h1>Round 9</h1><div class="frame"><p>Send. Stop. Copy that text from the mock window here.</p></div>
    <h2>What changed slowly</h2><p>The player moved slowly into the header of the preview pane. It keeps slowly the same controls and the same keys as the strip does today.</p>
    <h2>Open questions slowly</h2><ol><li>Should it stay there slowly?</li><li>Is the slowly speed fine?</li></ol>`);
  await page.click('.hero .hc:has-text("light.html")'); await page.click('#bFull');   // split view
  await page.waitForSelector('#bRead:not([hidden])');
  const lit = () => page.frameLocator('#stage iframe').locator('body').evaluate(() => { const h = CSS.highlights.get('ww-now'); return h ? [...h][0].toString() : null; });
  const before = readLog(sb).length;
  await page.click('#bRead');
  await page.waitForSelector('#hstrip.ply:has-text("Open questions slowly · 1 of 6")');
  await until(async () => (await lit()) === 'Open questions slowly', 'the open questions heading to be lit first');
  await until(() => readLog(sb).slice(before).some(l => l === 'speak af_bella Open questions slowly'), 'the first clip');
  assert.equal(await page.locator('#bRead.on').count(), 1);
  await page.keyboard.press('ArrowRight'); await until(async () => (await lit()) === 'Should it stay there slowly?', 'the first question');
  await page.keyboard.press('Shift+ArrowRight'); await page.waitForSelector('#hstrip:has-text("What changed slowly · 4 of 6")');
  // the mock window's words and the page title (too few words) are never read
  assert.ok(!(await page.evaluate(() => RA.sents.map(x => x.say).join(' '))).includes('Copy that'));
  // full width: no message box, so the player sits in the header instead of the speaker
  await page.click('#bFull'); await page.waitForSelector('#pRa:not([hidden]) [data-ra-pp]');
  assert.equal(await page.locator('#bRead').isHidden(), true);
  await page.click('#pRa [data-ra-x]'); await page.waitForSelector('#pRa', { state: 'hidden' });
  await until(async () => (await lit()) === null, 'the page to be unlit');
  // Read section, by pointing at a heading
  await page.frameLocator('#stage iframe').locator('h2:has-text("What changed slowly")').hover();
  await page.frameLocator('#stage iframe').locator('button.c.sec').click();
  await page.waitForSelector('#pRa:has-text("What changed slowly · 1 of 3")');
  await page.keyboard.press('Escape'); await page.waitForSelector('#pRa', { state: 'hidden' });
  // a page of layout alone gets no speaker
  fs.writeFileSync(file, '<h1>Just a frame</h1><div class="frame"><p>Send</p></div>');
  await page.click('#bRefresh'); await page.frameLocator('#stage iframe').locator('h1:has-text("Just a frame")').waitFor();
  await page.waitForTimeout(300); assert.equal(await page.locator('#bRead').isHidden(), true);
});

ui('window: Ctrl+F finds in the conversation, across tags; Steps adds commands and their output, opening folded steps while you are on them', async () => {
  await startNew('FINDWORDS please'); await page.waitForSelector('.ai:has-text("Under load the server")');
  const id = await page.locator('.sess.sel').getAttribute('data-id'); await idle(id);
  await page.waitForSelector('.acts:not(.open)');                                     // the steps fold once the turn ends
  const lit = () => page.evaluate(() => { const c = CSS.highlights.get('ww-find-cur'), a = CSS.highlights.get('ww-find');
    const r = c ? [...c][0] : null; return [r ? r.toString() : null, a ? a.size : 0, r ? !!r.startContainer.parentElement.closest('.acts') : null]; });
  await page.evaluate(() => localStorage.removeItem('ww.findSteps'));
  await page.locator('#input').focus(); await page.keyboard.press('Control+f');
  await page.waitForSelector('#cfBar:not([hidden])');
  assert.equal(await page.evaluate(() => document.activeElement.id), 'cfQ');
  await page.keyboard.type('websocket'); await page.waitForSelector('#cfN:has-text("1 of 1")');
  // said on the way to the answer, so it is folded with the steps: counted without Steps, and opened when you go to it
  assert.equal(await page.locator('.acts .act .fnd').innerText(), '1');
  await page.keyboard.press('Enter'); await page.waitForSelector('.acts.open');
  assert.deepEqual(await lit(), ['websocket', 1, true]);                              // "web" + "socket" across the bold
  // a match in the steps is counted, and marked on their folded line, but not visited until Steps is on
  await page.fill('#cfQ', 'econnreset'); await page.waitForSelector('#cfN:has-text("1 of 1 · +1 in Steps")');
  assert.equal(await page.locator('.acts .act .fnd').innerText(), '1');
  await page.click('#cfSteps'); await page.waitForSelector('#cfN:has-text("of 2")');
  assert.equal(await page.locator('#cfSteps.on').count(), 1);
  assert.equal(await page.locator('.acts .act .fnd').innerText(), '1');                // still folded: shown when you get there
  // the steps come before the answer that names it: up from the answer opens them and lights the output
  await page.evaluate(() => { FD.cur = null; cfGo(FD.list.length - 1); });
  await page.waitForSelector('#cfN:has-text("2 of 2")');
  await page.keyboard.press('Shift+Enter'); await page.waitForSelector('.acts.open');
  await page.waitForSelector('#cfN:has-text("1 of 2")');
  assert.deepEqual(await lit(), ['ECONNRESET', 2, true]);
  // stepping off folds them back; opened by hand, they stay
  await page.keyboard.press('Enter'); await page.waitForSelector('.acts:not(.open)'); await page.waitForSelector('#cfN:has-text("2 of 2")');
  assert.deepEqual((await lit()).slice(0, 1), ['ECONNRESET']);
  await page.fill('#cfQ', 'zebra'); await page.waitForSelector('#cfBar.none #cfN:has-text("No results")');
  assert.equal(await page.locator('#cfDn').isDisabled(), true);
  // Esc closes the bar and unlights the thread; ⋮ has it too, and the magnifier closes it
  await page.keyboard.press('Escape'); await page.waitForSelector('#cfBar', { state: 'hidden' });
  assert.deepEqual(await lit(), [null, 0, null]);
  await more('find'); await page.waitForSelector('#cfBar:not([hidden])');
  assert.equal(await page.inputValue('#cfQ'), 'zebra');
  await page.evaluate(() => localStorage.removeItem('ww.findSteps'));
  await page.evaluate(() => cfClose()); await page.waitForSelector('#cfBar', { state: 'hidden' });
});

ui('window: Ctrl+F finds in a previewed page, across tags, from the window or inside the page; Enter steps, Esc clears', async () => {
  await startNew('please build a MOCKUP'); await page.waitForSelector('.hero.n3');
  await idle(await page.locator('.sess.sel').getAttribute('data-id'));   // its end may stage the page again, finding afresh from the first
  const file = await page.locator('.hero .hc:has-text("light.html")').getAttribute('data-open');
  fs.writeFileSync(file, `<h1>Round 9</h1><p>The <b>gre</b>en button.</p><p hidden>green hidden</p><p>A second green one,</p><p>and a GREEN third.</p>`);
  await page.click('.hero .hc:has-text("light.html")');
  const fr = page.frameLocator('#stage iframe');
  await fr.locator('h1:has-text("Round 9")').waitFor();
  const lit = () => fr.locator('body').evaluate(() => { const h = CSS.highlights.get('ww-find-now'), a = CSS.highlights.get('ww-find'); return [h ? [...h][0].toString() : null, a ? a.size : 0]; });
  await page.locator('#bRefresh').focus(); await page.keyboard.press('Control+f');   // from the panel; from the conversation it finds there
  await page.waitForSelector('#pfBar:not([hidden])');
  assert.equal(await page.locator('#cfBar').isHidden(), true);
  assert.equal(await page.evaluate(() => document.activeElement.id), 'pfQ');
  await page.keyboard.type('green');
  await page.waitForSelector('#pfN:has-text("1 of 3")');                       // the hidden one is not counted
  assert.deepEqual(await lit(), ['green', 3]);                                   // "gre" + "en" across the <b>
  await page.keyboard.press('Enter'); await page.waitForSelector('#pfN:has-text("2 of 3")');
  await page.keyboard.press('Enter'); await page.waitForSelector('#pfN:has-text("3 of 3")');
  assert.deepEqual(await lit(), ['GREEN', 3]);
  await page.keyboard.press('Enter'); await page.waitForSelector('#pfN:has-text("1 of 3")');   // round again
  await page.keyboard.press('Shift+Enter'); await page.waitForSelector('#pfN:has-text("3 of 3")');
  await page.fill('#pfQ', 'purple'); await page.waitForSelector('#pfBar.none #pfN:has-text("No results")');
  // Esc closes the bar and unlights the page, and leaves the preview open
  await page.keyboard.press('Escape'); await page.waitForSelector('#pfBar', { state: 'hidden' });
  await until(async () => (await lit())[1] === 0, 'the page to be unlit');
  assert.equal(await page.locator('#pvw').isVisible(), true);
  // inside the page, Ctrl+F opens the window's bar, with what you selected there
  await fr.locator('p:has-text("second")').dblclick({ position: { x: 20, y: 5 } });   // a word of it
  const sel = await fr.locator('body').evaluate(() => String(getSelection()).trim());
  assert.ok(sel.length > 0);
  await page.keyboard.press('Control+f'); await page.waitForSelector('#pfBar:not([hidden])');
  assert.equal(await page.inputValue('#pfQ'), sel);
  await page.fill('#pfQ', 'button'); await page.waitForSelector('#pfN:has-text("1 of 1")');
  // the page changes and is found again; the magnifier closes the bar
  fs.writeFileSync(file, '<h1>Round 10</h1><p>button, button, button</p>');
  await page.click('#bRefresh'); await fr.locator('h1:has-text("Round 10")').waitFor();
  await page.waitForSelector('#pfN:has-text("1 of 3")');
  await page.click('#bPFind'); await page.waitForSelector('#pfBar', { state: 'hidden' });
});

ui('window: rewind from the arrow beside a message, Esc Esc or /rewind, and the outline\'s ⋮; the strip offers Undo until the next message', async () => {
  await startNew('WRITES plan.md first plan'); await page.waitForSelector('.ai:has-text("Wrote plan.md")');
  const id = await page.locator('.sess.sel').getAttribute('data-id'), plan = path.join((await state()).sessions.find(s => s.id === id).cwd, 'plan.md');
  assert.ok(fs.existsSync(plan));
  for (const t of ['second step', 'third step']) { await idle(id); await page.waitForSelector('#send[data-tip="Send"]'); await send(t); await page.waitForSelector(`.ai:has-text("Echo: ${t}")`); }
  await idle(id); await page.waitForSelector('#send[data-tip="Send"]');
  // the arrow beside a message opens the menu; what would go is dimmed under a line
  await page.hover('.me:has-text("second step")'); await page.click('.me:has-text("second step") .rwb');
  await page.waitForSelector('#rwm:not([hidden])');
  assert.deepEqual(await page.locator('#rwm .item b').allInnerTexts(), ['Rewind to here', 'Rewind and edit', 'Hand off from here']);
  assert.equal(await page.locator('#rwm [data-rwfiles]').count(), 0);              // those turns edited nothing
  await page.waitForSelector('.rwcut:has-text("2 turns")');
  assert.equal(await page.locator('#thread .me.rwgone').count(), 2);
  await page.click('#rwm [data-rwedit]');
  await page.waitForSelector('#hstrip.rw:has-text("Rewound · 2 turns out")');
  assert.equal(await page.inputValue('#input'), 'second step');                    // back in the box to change, not sent
  assert.equal(await page.locator('#thread .me').count(), 1);
  await page.click('#hstrip [data-unrw]'); await page.waitForSelector('.me:has-text("third step")');
  await page.waitForFunction(() => !document.querySelector('#hstrip.rw'));
  // Copy under your message and at the end of a turn's foot line; the icon turns into a check
  await page.hover('.me:has-text("second step")'); await page.click('.me:has-text("second step") [data-cpmsg]');
  await page.waitForSelector('.me:has-text("second step") [data-cpmsg].ok');
  assert.equal(await page.locator('.tfoot [data-cpturn]').count(), 3);
  await page.click('.tfoot [data-cpturn] >> nth=1'); await page.waitForSelector('.tfoot [data-cpturn].ok');
  // Esc Esc first clears what you typed, as in Claude Code; in an empty box it opens the list, exactly as wide as the box
  await page.fill('#input', 'draft'); await page.press('#input', 'Escape'); await page.press('#input', 'Escape');
  assert.equal(await page.inputValue('#input'), '');
  await page.press('#input', 'Escape'); await page.press('#input', 'Escape');
  await page.waitForSelector('#rwpick:not([hidden])');
  assert.deepEqual(await page.locator('#rwpick .rpl .item b').allInnerTexts(), ['WRITES plan.md first plan', 'second step', 'third step', 'Now']);
  const [pk, bx] = [await page.locator('#rwpick').boundingBox(), await page.locator('#box').boundingBox()];
  assert.deepEqual([Math.round(pk.x), Math.round(pk.width)], [Math.round(bx.x), Math.round(bx.width)]);
  await page.press('#input', 'ArrowUp'); await page.press('#input', 'ArrowUp'); await page.press('#input', 'Enter');   // the same menu, for the first message
  await page.waitForSelector('#rwpick .bk:has-text("WRITES plan.md first plan")');
  await page.waitForSelector('#rwpick [data-rwfiles]:has-text("1 file")');
  await page.press('#input', 'ArrowLeft'); await page.waitForSelector('#rwpick .rph');
  await page.press('#input', 'Escape'); await page.waitForSelector('#rwpick', { state: 'hidden' });
  // /rewind opens the same list; rewinding past a turn that wrote a file puts the file back as it was
  await send('/rewind'); await page.waitForSelector('#rwpick:not([hidden])');
  await page.click('#rwpick [data-rpi="0"]'); await page.click('#rwpick [data-rwgo]');
  await page.waitForSelector('#hstrip.rw:has-text("3 turns out, 1 file undone")');
  assert.ok(!fs.existsSync(plan));
  await page.click('#hstrip [data-unrw]'); await page.waitForSelector('.me:has-text("third step")');
  assert.ok(fs.existsSync(plan));
  // the outline: ⋮ on a row has Go to, Rewind and Copy
  await more('outline'); await page.hover('#oll .olw >> nth=2'); await page.click('#oll .olw >> nth=2 >> .olk');
  assert.deepEqual(await page.locator('#olm button').allInnerTexts(), ['Go to', 'Rewind', 'Copy']);
  await page.click('#olm [data-olrw]'); await page.waitForSelector('#rwm:not([hidden])'); await page.click('#rwm [data-rwgo]');
  await page.waitForSelector('#hstrip.rw:has-text("1 turn out")');
  // the strip goes at your next message, and Undo with it
  await send('a new direction'); await page.waitForSelector('.ai:has-text("Echo: a new direction")');
  assert.equal(await page.locator('#hstrip.rw').count(), 0);
  assert.deepEqual((await session(id)).items.filter(i => i.kind === 'user').map(i => i.text), ['WRITES plan.md first plan', 'second step', 'a new direction']);
  await idle(id); await page.click('#olClose'); fs.rmSync(plan, { force: true });
});

ui('window: Home says what is going on: the day by project, what happened since you looked, and each profile\'s limits', async () => {
  const seen = await newSession('home says this'); await idle(seen);
  await page.click('#newBtn'); await page.waitForSelector('#dash .hcd');
  assert.equal(await page.locator('#title').innerText(), 'Home');
  assert.equal(await page.locator('#box').isVisible(), false);                      // writing is New session's
  assert.match(await page.locator('#dash h1').innerText(), /need|working|finished|All quiet/);
  await page.waitForSelector('#dash .h-today .hr:has-text("alpha") .trk i');
  await page.waitForSelector(`#dash .h-since .hr[data-sid="${seen}"] small:has-text("Echo: home says this")`);   // its last words
  assert.equal(await page.locator('#dash .hpf').count(), 3);
  await page.waitForSelector('#dash .hpf:has(.hlx.hot) .top small:has-text("Clears in")');
  await page.click('#dash .hpf[data-prof="other"]');                               // a profile's card opens that profile's settings
  await page.waitForSelector('#spage .pfd[data-p="other"]');
  await page.keyboard.press('Escape'); await page.waitForSelector('#sdim', { state: 'hidden' });
  const painted = sel => page.waitForFunction(sel => { const c = document.querySelector(sel); if (!c?.width) return false; const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; return d.some((v, i) => i % 4 === 3 && v > 0); }, sel);
  await painted('#hbgCv');                                                         // the theme, Nebula unless you chose another
  await page.click('#hset'); await page.waitForSelector('#spage [data-look="neb"].on');   // the picture at the top right: Settings, Look
  await page.click('#spage [data-look="silk"]'); await page.waitForSelector('#spage [data-look="silk"].on');
  await page.keyboard.press('Escape'); await painted('#hbgCv'); assert.equal(await page.evaluate(() => Scenes.place + Scenes.kind), 'homesilk');
  await page.click('#hset'); await page.click('#spage [data-look="none"]'); await page.keyboard.press('Escape');
  await page.waitForFunction(() => $('hbgCv').hidden && !Scenes.on);
  await page.evaluate(() => localStorage.removeItem('ww.look'));
  await page.click(`#dash .hr[data-sid="${seen}"]`); await page.waitForSelector(`.sess.sel[data-id="${seen}"]`);
  assert.equal(await page.locator('#dash').isHidden(), true);
  assert.equal(await page.locator('#hbar').isHidden(), true);
  assert.equal(await page.locator('#hbgCv').isHidden(), true);                       // a conversation starts with a plain background
});

ui('window: Settings, Reports shows when you worked, by day, week or 30 days, per project or profile', async () => {
  await page.click('#bGear'); await page.click('#stabs button:has-text("Reports")'); await page.waitForSelector('#spage .hstat');
  await page.click('#spage [data-tscale="week"]'); await page.waitForSelector('#spage .lane .ltrk b');
  await page.click('#spage [data-tscale="30"]'); await page.waitForSelector('#spage .heat .c.l1, #spage .heat .c.l2, #spage .heat .c.l3, #spage .heat .c.l4');
  assert.equal(await page.locator('#spage .heat > i.c').count() % 30, 0);            // 30 days a row
  await page.click('#spage [data-tby="profiles"]'); await page.waitForSelector('#spage [data-tby="profiles"].on');
  await page.waitForSelector('#spage .heat .hpn');
  await page.click('#spage [data-tby="projects"]');
  await page.click('#spage .heat .c[data-tday="0"] >> nth=0'); await page.waitForSelector('#spage [data-tscale="day"].on');   // a day in the heatmap opens that day
  assert.equal(await page.locator('#spage .tlbl').innerText(), 'Today');
  await page.click('#spage [data-tstep="1"]'); assert.equal(await page.locator('#spage .tlbl').innerText(), 'Yesterday');
  assert.equal(await page.locator('#spage .sk').count(), 0);                          // read once, nothing is a skeleton any more
  assert.ok(await page.evaluate(() => JSON.parse(localStorage.getItem('ww.homeCache')).act.projects.length));   // and it is remembered for next time
  // sessions side by side count once, those past the eighth row count too, and a stretch past midnight is on both its days
  const sums = await page.evaluate(() => {
    const kept = H.act, tv = { ...TV }, d = dayStart(1), ps = [...Array(9)].map((_, i) => ({ root: '/p' + i, name: 'p' + i, turns: [d + 36000], blocks: [[d + 36000, d + 39600, 1]] }));
    ps[8].blocks = [[d + 39000, d + 43200, 1]]; ps[0].blocks.push([d + 86400 - 3600, d + 86400 + 1800, 0]);
    const read = (scale, back) => { Object.assign(TV, { scale, back, by: 'projects' }); const t = document.createElement('template'); t.innerHTML = timeView().find(x => x[0] === 'tstats')[1]; return [...t.content.querySelectorAll('.hstat b')].map(b => b.textContent); };
    try { H.act = { projects: ps, profiles: [] }; return { day: read('day', 1), week: read('week', 0) }; } finally { H.act = kept; Object.assign(TV, tv); }
  });
  assert.deepEqual(sums.day.slice(0, 3), ['3.0', '9', '2']);
  assert.deepEqual(sums.week.slice(0, 3), ['3.5', '9', '2']);
  await page.click('#spage [data-tscale="week"]'); await page.click('#dClose');
});

ui('window: a project shows its three newest quiet sessions, "n more" the rest; a pinned one stays, first', async () => {
  const ids = []; for (const t of ['one', 'two', 'three', 'four', 'five']) { const id = await newSession('quiet ' + t); await idle(id); ids.push(id); }
  await page.click(`.sess[data-id="${sb.sessions.betaOther}"]`);
  const row = id => `.sess[data-id="${id}"]`, more = `#list [data-smore="${sb.projects.alpha}"]`;
  try {
    await page.evaluate(ids => { for (const s of A.sessions) if (ids.includes(s.id)) s.unread = false; V.more = {}; renderList(); }, ids);
    for (const id of ids) await svc.call(`sessions/${id}/seen`, {});
    await page.waitForFunction(([a, b]) => !document.querySelector(a) && document.querySelector(b), [row(ids[0]), row(ids[4])]);
    assert.match(await page.locator(more).innerText(), /^\d+ more$/);
    await page.click(more); await page.waitForSelector(row(ids[0])); assert.equal(await page.locator(more).innerText(), 'Show fewer');
    await page.hover(row(ids[0])); await page.click(`${row(ids[0])} [data-spin]`);
    await until(async () => (await state()).prefs.pinned.includes(ids[0]), 'the pin to be saved');
    await page.click(more); await page.waitForFunction(([k, id]) => document.querySelector(`#list .grp[data-grp="${k}"]`).nextElementSibling.dataset.id === id, [sb.projects.alpha, ids[0]]);
    await page.click(row(ids[0]), { button: 'right' }); await page.click('#smenu button:has-text("Unpin")');
    await until(async () => !(await state()).prefs.pinned.includes(ids[0]), 'the pin to go');
  } finally {
    await page.evaluate(ks => { V.more = Object.fromEntries(ks.map(k => [k, 1])); localStorage.setItem('ww.more', JSON.stringify(V.more)); renderList(); }, [sb.projects.alpha, sb.projects.beta]);
    for (const id of ids) await svc.call(`sessions/${id}/delete`, {});
  }
});

ui('window: Look sets light or dark and one theme, behind a session only when asked, and it moves only while that session works', async () => {
  await page.click('.sess >> nth=0'); await page.waitForSelector('.sess.sel');
  const look = async () => { await page.click('#bGear'); await page.click('#stabs [data-st="4"]'); };
  await look(); await page.click('#spage [data-th="auto"]');
  assert.equal(await page.evaluate(() => localStorage.getItem('ww.theme')), 'auto');
  assert.equal(await page.evaluate(() => document.documentElement.dataset.theme), await page.evaluate(() => matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));
  await page.click('#spage [data-th="dark"]');
  assert.deepEqual(await page.locator('#spage [data-look]').evaluateAll(l => l.map(e => e.dataset.look)), ['dawn', 'contour', 'silk', 'mist', 'grid', 'none', 'neb', 'sky', 'pond']);
  await page.click('#spage [data-look="contour"]'); assert.equal(await page.locator('#hbgCv').isHidden(), true);   // calm where you work, until you ask
  await page.click('#spage [data-set="lookbehind"]'); await page.waitForSelector('#spage [data-set="lookbehind"].on'); await page.keyboard.press('Escape');
  await page.waitForFunction(() => Scenes.on && Scenes.place === 'session' && Scenes.kind === 'contour' && $('hbgCv').width > 0);
  const idleOne = await newSession('a quiet one'); await idle(idleOne); await page.click(`.sess[data-id="${idleOne}"]`); await page.waitForFunction(id => V.sel === id && selSession().status === 'idle', idleOne);
  await page.waitForTimeout(300); const shot = () => page.evaluate(() => $('hbgCv').toDataURL()), was = await shot(); await page.waitForTimeout(400); assert.ok(await shot() === was);
  await page.evaluate(() => { for (const k of ['ww.look', 'ww.behind']) localStorage.removeItem(k); });
  await page.reload(); await page.waitForSelector('.sess'); assert.equal(await page.locator('#hbgCv').isHidden(), true);
});

ui('window: the backgrounds of before become one theme', async () => {
  try {
    await page.evaluate(() => { const L = localStorage; L.removeItem('ww.look'); L.setItem('ww.bg.wall', 'orbits'); L.setItem('ww.bg.session', 'leaf'); L.setItem('ww.bg.side', 'tide'); L.setItem('ww.motion.wall', 'never'); });
    await page.reload(); await page.waitForSelector('.sess');
    assert.deepEqual(await page.evaluate(() => [lookOf().kind, lookBehind(), lookMoves(), Object.keys(localStorage).filter(k => /^ww\.(bg|motion|limits)\./.test(k)).length]), ['neb', true, false, 0]);
    await page.evaluate(() => { localStorage.removeItem('ww.look'); localStorage.setItem('ww.bg.wall', 'pond'); }); await page.reload(); await page.waitForSelector('.sess');
    assert.equal(await page.evaluate(() => lookOf().kind), 'pond');
  } finally { await page.evaluate(() => { for (const k of ['ww.look', 'ww.behind', 'ww.motion', 'ww.limits']) localStorage.removeItem(k); }); await page.reload(); await page.waitForSelector('.sess'); }
});

ui('window: a seasonal theme comes on its days and leaves, says so on Home, and stays away when you keep your own', async () => {
  const on = (day, zone) => page.evaluate(([day, zone]) => { const was = Intl.DateTimeFormat, d0 = localStorage.getItem('ww.day'); Intl.DateTimeFormat = () => ({ resolvedOptions: () => ({ timeZone: zone }) }); localStorage.setItem('ww.day', day);
    try { return season()?.k || ''; } finally { Intl.DateTimeFormat = was; localStorage.setItem('ww.day', d0); } }, [day, zone]);
  for (const [day, k, all] of [['2026-11-30', ''], ['2026-12-01', 'snow', 1], ['2027-01-06', 'snow', 1], ['2027-01-07', ''], ['2026-04-23', ''], ['2026-04-24', 'belt'], ['2026-05-07', 'belt'], ['2026-05-08', ''], ['2026-06-17', 'jani'], ['2026-06-25', 'jani'], ['2026-06-26', ''],
    ['2026-10-25', 'hallow', 1], ['2026-11-01', 'hallow', 1], ['2026-11-02', ''], ['2026-11-11', 'belt'], ['2026-11-25', 'belt'], ['2026-11-26', '']]) {
    assert.equal(await on(day, 'Europe/Riga'), k, day); assert.equal(await on(day, 'Europe/Berlin'), all ? k : '', day + ' elsewhere'); }
  const day = d => page.evaluate(d => { localStorage.setItem('ww.day', d); renderHome(); }, d), kind = k => page.waitForFunction(k => window.Scenes?.on && Scenes.kind === k, k);
  await page.click('#newBtn'); await page.waitForSelector('#dash .hcd');
  try {
    assert.equal(await page.locator('#dash .hsea').count(), 0);
    await day('2026-12-24'); await kind('snow'); await page.waitForSelector('#dash .hsea:has-text("Snow is here until 6 January.")');
    await page.waitForFunction(() => { const c = $('hbgTop'); return !c.hidden && c.getContext('2d').getImageData(0, 0, c.width, c.height).data.some((v, i) => i % 4 === 3 && v > 0); });   // it lies on the cards
    await page.click('#dash [data-seaok]'); await page.waitForSelector('#dash .hsea', { state: 'detached' }); await kind('snow');
    await page.evaluate(() => localStorage.removeItem('ww.season')); await day('2026-12-24');
    await page.click('#dash [data-seaoff]'); await page.waitForSelector('#dash .hsea', { state: 'detached' }); await kind('neb');
    await day('2027-01-02'); await kind('neb');                                           // the same winter
    await page.click('#hset'); await page.click('#spage [data-look="snow"]'); await page.keyboard.press('Escape'); await kind('snow');   // taken back in Settings
    await page.click('#hset'); await page.click('#spage [data-look="grid"]'); await page.keyboard.press('Escape'); await kind('grid');
    await day('2027-12-01'); await kind('snow'); await page.waitForSelector('#dash .hsea');  // and the next one
    await day('2027-08-01'); await kind('grid'); await page.waitForSelector('#dash .hsea', { state: 'detached' });
    await page.click('#hset'); await page.waitForSelector('#spage [data-look="grid"].on'); assert.equal(await page.locator('#spage [data-look="snow"]').count(), 0); await page.keyboard.press('Escape');
  } finally { await page.evaluate(() => { for (const k of ['ww.look', 'ww.season']) localStorage.removeItem(k); localStorage.setItem('ww.day', '2026-08-01'); renderHome(); }); }
});

ui('window: the snow on Home\'s cards stays on Home, also with the theme behind sessions', async () => {
  const lies = () => page.waitForFunction(() => { const c = $('hbgTop'); return !c.hidden && c.width && c.getContext('2d').getImageData(0, 0, c.width, c.height).data.some((v, i) => i % 4 === 3 && v > 0); });
  const home = async () => { await page.click('#newBtn'); await page.waitForSelector('#dash .hcd'); await lies(); }, gone = where => page.waitForFunction(() => !isHome() && $('hbgTop').hidden, null, { timeout: 3000 }).catch(() => assert.fail('snow over ' + where));
  try {
    for (const behind of ['off', 'on']) {
      await page.evaluate(b => { localStorage.setItem('ww.day', '2026-12-24'); localStorage.setItem('ww.behind', b); renderHome(); }, behind);
      await home(); await page.click('#newSess'); await gone('a new session, behind ' + behind);
      await home(); await page.locator('.sess').first().click(); await gone('a session, behind ' + behind);
      await page.click('#newSess'); await gone('a new session after a session, behind ' + behind); }
    await home();                                                                       // and it is back on Home
  } finally { await page.evaluate(() => { for (const k of ['ww.look', 'ww.season', 'ww.behind']) localStorage.removeItem(k); localStorage.setItem('ww.day', '2026-08-01'); renderHome(); }); }
});

ui('window: five quick clicks on the heading open the seasonal themes to choose on any day, five more hide them again', async () => {
  const knock = async sel => { for (let i = 0; i < 5; i++) await page.click(sel); }, kind = k => page.waitForFunction(k => window.Scenes?.on && Scenes.kind === k, k);
  await page.click('#newBtn'); await page.waitForSelector('#dash .hcd');
  try {
    await page.click('#hset'); await page.click('#spage [data-look="silk"]'); await page.waitForSelector('#spage [data-look="silk"].on');
    for (let i = 0; i < 4; i++) await page.click('#spage .pgh'); await page.waitForTimeout(800); await page.click('#spage .pgh');   // not quick enough
    assert.equal(await page.locator('#spage [data-look="jani"]').count(), 0); await page.waitForTimeout(800);
    await knock('#spage .pgh'); await page.waitForSelector('#spage [data-look="jani"]');
    assert.deepEqual(await page.locator('#spage [data-look]').evaluateAll(l => l.slice(0, 4).map(e => e.dataset.look)), ['snow', 'belt', 'jani', 'hallow']);
    await page.click('#spage [data-look="jani"]'); await page.waitForSelector('#spage [data-look="jani"].on'); await kind('jani');
    await page.reload(); await page.waitForSelector('.sess'); await page.click('#newBtn'); await kind('jani'); assert.equal(await page.locator('#dash .hsea').count(), 0);
    await toWall(); await kind('jani'); await page.click('[data-wlook]'); await knock('.wllk h2');
    await page.waitForSelector('.wllk [data-look="jani"]', { state: 'detached' }); await kind('silk'); await page.keyboard.press('Escape'); await offWall();
  } finally { await page.evaluate(() => { for (const k of ['ww.look', 'ww.lookWas', 'ww.seasons']) localStorage.removeItem(k); renderHome(); }); }
});

// The belt, in Latvia: how much of the middle of the canvas, where its sign goes, is red or white.
const beltMid = sel => page.evaluate(sel => { const c = $(sel), k = c.width / c.clientWidth, y = lookEnv(sel === 'wlCv' ? 'wall' : 'home', c.clientWidth, c.clientHeight).band, d = c.getContext('2d').getImageData((c.clientWidth / 2 - 30) * k, (y + 55 - 20) * k, 60 * k, 40 * k).data;
  let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] > 110) n++; return n / (d.length / 4); }, sel);
const inLatvia = () => page.evaluate(() => { const P = Intl.DateTimeFormat.prototype, was = P.resolvedOptions; P.resolvedOptions = function () { return { ...was.call(this), timeZone: 'Europe/Riga' }; }; });
const beltOff = async () => { await page.evaluate(() => { for (const k of ['ww.look', 'ww.lookWas', 'ww.seasons', 'ww.season', 'ww.belt', 'ww.beltSeen', 'ww.games']) localStorage.removeItem(k); localStorage.setItem('ww.day', '2026-08-01'); H.view = 'pick'; localStorage.setItem('ww.home', 'pick'); }); await page.reload(); await page.waitForSelector('.sess'); };

ui('window: the belt is woven further every day in November, its torn ends come closer in May, and the sign is there after the holiday', async () => {
  await page.click('#newBtn'); await page.waitForSelector('#dash .hcd');
  const day = d => page.evaluate(d => { localStorage.setItem('ww.day', d); renderHome(); }, d), seen = (k, u) => page.waitForFunction(([k, u]) => { const o = readKept('ww.beltSeen'); return Scenes.kind === 'belt' && o?.k === k && o.u === u; }, [k, u]);
  try {
    await inLatvia();
    const now = d => page.evaluate(d => { localStorage.setItem('ww.day', d); const b = beltNow(); return [b.s, b.d, b.y]; }, d);
    for (const [d, ...want] of [['2026-11-11', 'nov', 0, 2026], ['2026-11-25', 'nov', 14, 2026], ['2027-01-20', 'nov', 14, 2026], ['2027-04-24', 'may', 0, 2027], ['2027-05-04', 'may', 10, 2027], ['2027-08-01', 'may', 13, 2027]]) assert.deepEqual(await now(d), want, d);
    await day('2027-04-24'); await seen('may-2027', 0); assert.equal(await beltMid('hbgCv'), 0);   // far apart
    assert.equal(await page.locator('#dash .h-today .rib').count(), 1);
    await page.waitForSelector('#dash .hsea:has-text("Independence is here until 7 May.")');
    await day('2027-05-03'); await seen('may-2027', 9); assert.ok(await beltMid('hbgCv') < .6);     // the threads nearly meet, and there is no sign
    await day('2027-05-05'); await seen('may-2027', 11); assert.ok(await beltMid('hbgCv') > .95);   // the holiday was not seen, but what it did is
    await day('2026-11-17'); await seen('nov-2026', 6); assert.ok(await beltMid('hbgCv') < .6);
    await day('2026-11-19'); await seen('nov-2026', 8); assert.ok(await beltMid('hbgCv') > .95);
    await page.evaluate(() => lookSet('motion', false)); await day('2026-11-20'); await seen('nov-2026', 9);   // Motion off: at once
    await day('2026-08-01'); await page.waitForSelector('#dash .rib', { state: 'detached' });
  } finally { await page.evaluate(() => localStorage.removeItem('ww.motion')); await beltOff(); }
});

ui('window: with the seasonal themes unlocked, the belt has its season and day to choose, in Settings and on the Wall', async () => {
  const slide = (sel, v) => page.locator(sel).evaluate((e, v) => { e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); }, v);
  await page.click('#newBtn'); await page.waitForSelector('#dash .hcd');
  try {
    await page.evaluate(() => localStorage.setItem('ww.seasons', 'all')); await page.click('#hset'); await page.waitForSelector('#spage [data-look="snow"]');
    assert.equal(await page.locator('.bctl').count(), 0);                             // only with the belt
    await page.click('#spage [data-look="belt"]'); const out = page.locator('#spage .bctl output');
    assert.equal(await out.innerText(), '7 May');                                    // whole, outside its season
    await page.click('#spage [data-belts="nov"]'); assert.equal(await out.innerText(), '25 November');
    await slide('#spage [data-beltd]', 6); assert.equal(await out.innerText(), '17 November');
    await page.keyboard.press('Escape'); await page.waitForFunction(() => Scenes.on && Scenes.kind === 'belt'); await page.waitForFunction(() => Scenes.sc.hit(20, $('main').clientHeight - 110) && !Scenes.sc.hit($('main').clientWidth / 2 - 140, $('main').clientHeight - 110)); assert.ok(await beltMid('hbgCv') < .6);
    await toWall(); await page.click('[data-wlook]'); await page.waitForSelector('.wllk .bctl'); assert.equal(await page.locator('.wllk output').innerText(), '17 November');
    await page.click('.wllk [data-belts="may"]'); await page.waitForSelector('.wllk .bctl'); assert.equal(await page.locator('.wllk output').innerText(), '7 May'); await page.waitForFunction(() => Scenes.age > 4); assert.ok(await beltMid('wlCv') > .95);
    await page.focus('.wllk [data-beltd]'); await page.keyboard.press('Home'); assert.equal(await page.locator('.wllk output').innerText(), '24 April');
    assert.equal(await page.evaluate(() => document.activeElement.matches('[data-beltd]')), true);   // the panel is not built anew under the slider
    await page.waitForFunction(() => !Scenes.sc.hit($('wlCv').clientWidth / 2, $('wlCv').clientHeight / 2 + 50)); await page.waitForTimeout(4500); assert.equal(await beltMid('wlCv'), 0);
    assert.equal(await page.evaluate(() => localStorage.getItem('ww.beltSeen')), null);              // what is chosen is not what was seen
    for (let i = 0; i < 5; i++) await page.click('.wllk h2'); await page.waitForSelector('.wllk .bctl', { state: 'detached' });
    assert.equal(await page.evaluate(() => localStorage.getItem('ww.belt')), null); await page.keyboard.press('Escape'); await offWall();
  } finally { await beltOff(); }
});

ui('window: a theme comes to life the first time it shows on Home and on the Wall, can be used meanwhile, and only then; Motion off has the finished picture', async () => {
  await page.click('#newBtn'); await page.waitForSelector('#dash .hcd');
  const age = () => page.evaluate(() => Scenes.age), young = async (yes, why) => { const a = await age(); assert.ok(yes ? a < 3 : a > 90, `${why}: ${a}`); };
  try {
    await page.evaluate(async () => { localStorage.setItem('ww.seasons', 'all'); localStorage.setItem('ww.games', 'top'); await scenes(); });
    for (const k of ['pond', 'snow', 'jani', 'belt', 'hallow', 'silk']) {
      await page.evaluate(k => setLook(k), k); await page.waitForFunction(k => Scenes.kind === k, k); await young(true, k);
      if (k === 'belt') assert.ok(await page.evaluate(() => Scenes.sc.hit(20, $('main').clientHeight - 110)));   // there to be clicked from the start
      await page.evaluate(k => { setLook('grid'); setLook(k); }, k); await young(false, k + ' again');
    }
    await page.evaluate(() => setLook('pond')); await toWall(); await page.waitForFunction(() => Scenes.kind === 'pond' && Scenes.place === 'wall'); await young(true, 'on the Wall');
    await page.evaluate(() => { setLook('grid'); setLook('pond'); }); await young(false, 'on the Wall again');
    await page.evaluate(() => lookRedraw()); await young(true, 'redrawn');
    await page.evaluate(() => { lookSet('motion', false); setLook('snow'); }); await young(false, 'Motion off');
    await offWall();
  } finally { await page.evaluate(() => localStorage.removeItem('ww.motion')); await beltOff(); }
});

ui('window: a click on a sign of the belt spreads it over Home, once more takes it away; it can be pulled, and a card over it is still a card', async () => {
  await page.click('#newBtn'); await page.waitForSelector('#dash .hcd');
  try {
    await inLatvia(); await page.evaluate(() => { localStorage.setItem('ww.day', '2026-11-25'); localStorage.setItem('ww.games', 'top'); localStorage.setItem('ww.beltSeen', JSON.stringify({ k: 'nov-2026', u: 14 })); renderHome(); });
    await page.waitForFunction(() => Scenes.on && Scenes.kind === 'belt');
    const pick = () => page.evaluate(() => readKept('ww.beltSeen').pick ?? null), m = await page.locator('#main').boundingBox(), y = m.y + m.height - 110, x = m.x + m.width - 160, shot = () => page.evaluate(() => $('hbgCv').toDataURL());
    await page.mouse.move(x, y); await page.waitForSelector('#main.onbelt');
    await page.mouse.click(x, y); const a = await pick(); assert.ok(a != null);
    await page.mouse.move(m.x + 30, m.y + 300); await page.waitForTimeout(2500); const was = await shot();
    await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x - 150, y, { steps: 5 }); await page.mouse.up(); assert.equal(await pick(), a);   // pulled, not clicked
    await page.mouse.move(m.x + 30, m.y + 300); await page.waitForTimeout(300); assert.notEqual(await shot(), was);
    await page.reload(); await page.waitForSelector('.sess'); await inLatvia(); await page.click('#newBtn'); await page.waitForSelector('#dash .hcd'); await page.waitForFunction(() => window.Scenes?.on && Scenes.kind === 'belt'); await page.mouse.click(m.x + 60, y); const b = await pick(); assert.notEqual(b, a);
    await page.mouse.click(m.x + 60, y); assert.equal(await pick(), null);
    await page.click('#dash [data-sid] >> nth=0'); await page.waitForSelector('.sess.sel');
  } finally { await beltOff(); }
});

ui('window: scrolled up, a mark counts the replies that arrive below, and a click lands on the first of them', async () => {
  const top = () => page.evaluate(() => document.getElementById('scroll').scrollTop);
  await startNew('some CHATTER please'); await page.waitForSelector('.ai:has-text("Chatter opening, paragraph 40.")');
  assert.equal(await page.locator('#jump').isHidden(), true);                      // at the bottom the thread follows, and there is no mark
  await page.evaluate(() => { document.getElementById('scroll').scrollTop = 0; });
  await page.waitForSelector('#jump:not(.new)');                                   // scrolled up with nothing new: a plain arrow to the latest
  assert.equal((await page.locator('#jump').innerText()).trim(), '');
  await page.waitForSelector('#jump:not(.new) .dot');                              // a step is not a message: a live dot, no count
  await page.waitForSelector('#jump.new:has-text("3 new messages")');              // only replies count
  assert.equal(await top(), 0);                                                    // the thread stayed where you were reading
  assert.equal(await page.locator('.newline').count(), 1);
  assert.match(await page.evaluate(() => document.querySelector('.newline').nextElementSibling.textContent), /Chatter reply 1\./);   // the line it is folded into
  await page.click('#jump');                                                       // lands on the first new one, or the end when they all fit
  await page.waitForFunction(() => { const s = document.getElementById('scroll'), l = document.querySelector('.newline'); return Math.abs(s.scrollTop - (l.offsetTop - 16)) < 4 || s.scrollHeight - s.scrollTop - s.clientHeight < 4; });
  await page.waitForSelector('#jump', { state: 'hidden' });                        // read: the count is gone, and so is the mark at the bottom
  assert.equal(await page.locator('.newline').count(), 1);                         // the line keeps your place until you send something
  const id = await page.locator('.sess.sel').getAttribute('data-id'); await idle(id); await page.waitForSelector('#send[data-tip="Send"]');
  await page.evaluate(() => { document.getElementById('scroll').scrollTop = 0; });
  await page.waitForSelector('#jump:not(.new)');
  await send('and now'); await page.waitForSelector('.ai:has-text("Echo: and now")');   // sending takes you to the bottom and clears the line
  assert.equal(await page.locator('.newline').count(), 0);
  assert.equal(await page.locator('#jump').isHidden(), true);
});

ui('window: the mark keeps the first new reply at the top of the view while more arrives under it', async () => {
  await startNew('some TALL CHATTER please'); await page.waitForSelector('.ai:has-text("Chatter opening, paragraph 40.")');
  await page.evaluate(() => { document.getElementById('scroll').scrollTop = 0; });
  await page.waitForSelector('#jump.new:has-text("1 new message")');
  await page.click('#jump');                                                       // short, and the last thing there: it lands at the end, the reply low in the view
  await page.waitForSelector('.ai:has-text("Tall reply 2, paragraph 60.")');       // then a long one arrives under it
  await page.waitForFunction(() => { const s = document.getElementById('scroll'), el = [...document.querySelectorAll('.ai')].find(e => e.textContent.startsWith('Tall reply 1,'));
    const y = el.getBoundingClientRect().top - s.getBoundingClientRect().top; return y > 0 && y < 80; });   // the reply you went to is at the top, whole
  const id = await page.locator('.sess.sel').getAttribute('data-id'); await idle(id);
});

ui('window: at the end, a long new reply is brought in with its first line at the top of the view', async () => {
  await send('long CHATTER at the end');                                          // in the open conversation, so the reply arrives live
  await page.waitForFunction(() => document.querySelectorAll('.ai').length && [...document.querySelectorAll('.ai')].filter(e => e.textContent.startsWith('Chatter opening,')).length === 2);
  await page.waitForFunction(() => { const s = document.getElementById('scroll'), el = [...document.querySelectorAll('.ai')].filter(e => e.textContent.startsWith('Chatter opening,')).pop();
    const y = el.getBoundingClientRect().top - s.getBoundingClientRect().top; return y > 0 && y < 80; });
  const id = await page.locator('.sess.sel').getAttribute('data-id'); await idle(id);
});

ui('window: the context figure opens what fills it, and can compact the conversation', async () => {
  const id = await page.locator('.sess.sel').getAttribute('data-id'), asked = () => readLog(sb).filter(l => l.includes(`resume=${id}`) && l.includes('model=default')).length;
  const before = asked();
  await page.click('#pCtx');
  await page.waitForSelector('#mCtx .crow:has-text("Messages")');
  await page.waitForFunction(() => document.querySelector('#pCtx').innerText.trim() === '26%');   // Claude Code's own count, now asked
  // asked again (past the window's own 30 s) with no reply since: the service's answer holds, Claude Code is not started again
  await page.keyboard.press('Escape'); await page.evaluate(() => { V.ctx.at = 0; });
  await page.click('#pCtx'); await page.waitForSelector('#mCtx .crow:has-text("Messages")'); await sleep(300);
  assert.equal(asked() - before, 1);
  assert.deepEqual(await page.locator('#mCtx .crow').allInnerTexts().then(a => a.map(t => t.replace(/\s+/g, ' '))), ['Messages 30k', 'System tools 16k', 'System prompt 5k']);
  await page.click('#mCtx [data-compact]');
  await page.waitForSelector('.me:has(.chip:has-text("compact"))');
  await page.waitForSelector('#mCtx', { state: 'hidden' });
});

ui('window: an update that changes nothing here replaces no control, and a press a redraw swallowed is noticed and still counts', async () => {
  const id = await newSession('steady controls'); await idle(id);
  await page.evaluate(id => openSession(id), id); await page.waitForSelector('.ai:has-text("Echo: steady controls")');
  await page.evaluate(() => { V.context = { used: 160000, window: 200000 }; render(); }); await page.waitForSelector('#hstrip [data-hgo]');
  // every control on the page is the same one after a redraw
  const gone = await page.evaluate(() => { const real = Date.now, t = real(); Date.now = () => t; try { render();   /* what the clock changed meanwhile is in; it stands still from here, or a warm bar's percent may tick over in between */ const all = [...document.querySelectorAll('button,a,[data-tip],[role=button],[role=switch]')].filter(e => e.getClientRects().length); render(); render();
    return { n: all.length, gone: all.filter(e => !e.isConnected).map(e => (e.closest('[id]')?.id || '') + ' ' + e.outerHTML.slice(0, 90)) }; } finally { Date.now = real; } });
  assert.ok(gone.n > 20); assert.deepEqual(gone.gone, []);
  // held while the strip is drawn anew: the browser gives no click, the page does
  const hold = async (sel, during) => { const b = await page.locator(sel).boundingBox(); await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await page.mouse.down(); await page.evaluate(during); await page.mouse.up(); await sleep(60); };
  const was = await page.evaluate(() => ({ lost: PRESS.lost, saved: PRESS.saved }));
  await hold('#hstrip [data-hx]', () => { const e = document.getElementById('hstrip'); e.innerHTML = e.innerHTML; });
  await page.waitForSelector('#hstrip', { state: 'hidden' });
  assert.deepEqual(await page.evaluate(() => ({ lost: PRESS.lost, saved: PRESS.saved })), { lost: was.lost + 1, saved: was.saved + 1 });
  await until(() => /page: press lost to a redraw: hstrip hx, delivered after all/.test(svc.stderr()), 'the lost press in the log');
  // something else now in its place gets nothing
  await page.evaluate(() => { window.__hit = 0; const d = document.createElement('div'); d.id = 'tprobe'; d.style.cssText = 'position:fixed;left:300px;top:300px;z-index:9999'; d.innerHTML = '<button data-a="1">One</button>'; document.body.append(d); d.onclick = e => { if (e.target.closest('button')) window.__hit++; }; });
  await hold('#tprobe button', () => { document.getElementById('tprobe').innerHTML = '<button data-a="2">Two</button>'; });
  assert.deepEqual(await page.evaluate(() => [window.__hit, PRESS.lost, PRESS.saved]), [0, was.lost + 2, was.saved + 1]);
  await hold('#tprobe button', () => {}); assert.equal(await page.evaluate(() => window.__hit), 1);   // an ordinary press counts once
  await page.evaluate(() => document.getElementById('tprobe').remove());
  // a handoff that is refused says why until you close it, and the log has it
  await page.route('**/api/sessions/*/handoff', r => r.fulfill({ status: 409, contentType: 'application/json', body: '{"error":"This session is open in a terminal."}' }));
  try { await send('/handoff go on'); await page.waitForSelector('#oops.keep:has-text("Not handed off: This session is open in a terminal.")'); } finally { await page.unroute('**/api/sessions/*/handoff'); }
  await until(() => /page: handoff refused for \w{8}: This session is open/.test(svc.stderr()), 'the refusal in the log');
  await page.click('#oops .ib'); await page.waitForSelector('#oops', { state: 'hidden' }); await page.fill('#input', '');
});

ui('window: hand off from the context menu or with /handoff; the thread reads as one, its outline grouped by session', async () => {
  await startNew('a HANDOFF_SLOW test');
  await page.waitForSelector('.ai:has-text("Echo: a HANDOFF_SLOW test")');
  const first = await page.locator('.sess.sel').getAttribute('data-id'); await idle(first);
  await page.click('#pCtx'); await page.waitForSelector('#mCtx [data-handoff]');
  assert.deepEqual(await page.locator('#mCtx .item.act2 b').allInnerTexts(), ['Continue in a new session', 'Summarise to make room']);
  await page.click('#mCtx [data-hpick]'); await page.click('#mHand [data-hm="haiku"]');   // for this handoff only
  assert.match(await page.locator('#mCtx [data-hpick]').innerText(), /^Haiku · medium$/);
  const before = readLog(sb).length;
  await page.click('#mCtx [data-handoff]');
  await page.waitForSelector('.wtg:has-text("Writing the recap for a new session"):has-text("Haiku · medium")');
  await page.fill('#input', 'Then the changelog');                                          // half written while the recap is
  await page.waitForSelector('.rcc:has-text("The parser is two parts now.")', { timeout: 12000 });
  assert.equal(await page.inputValue('#input'), 'Then the changelog');
  // the recap, with what waits for you; the session it is about stays open above it
  await page.waitForFunction(() => V.thread?.n === 2); await page.waitForSelector('.pst .psh:has-text("The parser in two")');
  await page.waitForSelector('.pst .me:has-text("a HANDOFF_SLOW test")'); await page.waitForSelector('.rcc .rwt:has-text("Shall I write the tests next?")');
  await page.click('.rcc [data-rct="all"]'); await page.waitForSelector('.rcc:has-text("A parser that is easy to change."):has-text("The old API stays.")');
  await page.click('.rcc [data-hand]'); await page.waitForSelector('.hoff:has-text("Keep the old API")'); await page.click('.rcc [data-hand]');
  // staying leaves it as it was; handed off again, a message sent while the recap is written begins the new session
  await page.click('.rcc [data-rstay]'); await page.waitForSelector('.rcc', { state: 'detached' });
  await page.waitForSelector('#thread>.me:has-text("a HANDOFF_SLOW test")'); assert.equal(await page.evaluate(() => V.thread), null);
  await page.fill('#input', '');
  await page.click('#pCtx'); await page.click('#mCtx [data-hpick]'); await page.click('#mHand [data-hm="haiku"]'); await page.click('#mCtx [data-handoff]');
  await page.waitForSelector('.wtg'); await page.fill('#input', 'Now the changelog'); await page.press('#input', 'Enter');
  await page.waitForSelector('.me.later:has-text("Now the changelog")');
  await page.waitForSelector('#thread>.ai:has-text("Echo: Now the changelog")', { timeout: 12000 });
  assert.equal(await page.locator('#thread .me:has-text("Now the changelog")').count(), 1);
  assert.ok(readLog(sb).slice(before).some(l => /model=haiku effort=medium .*persist=no/.test(l)));
  await page.waitForSelector('.jn:has-text("Session 2")');                                   // you carried on: the recap is one line
  assert.equal(await page.locator('.sess.sel .thr i').count(), 2);
  await page.click('.jn'); await page.waitForSelector('.rcc:has-text("The parser is two parts now.")'); await page.click('.rcc>header [data-rco]'); await page.waitForSelector('.jn');
  // the outline: a group per session, and Find looks through all of them
  await page.click('#bMore'); assert.equal(await page.locator('#hmenu [data-h="earlier"] .k').innerText(), '1'); await page.click('#hmenu [data-h="earlier"]'); await page.click('[data-olt="recap"]'); await page.waitForSelector('#oll:has-text("A parser that is easy to change.")'); await page.click('[data-olt="msgs"]');
  await page.waitForSelector('.sgh:has-text("Session 1")'); await page.fill('#olQ', 'slow');
  await page.waitForSelector('.sg:has-text("Session 1") .olrow mark:has-text("SLOW")');
  await page.fill('#olQ', '');
  // the group of the session you are in fits the panel (the Wall's .now once laid it out as a centred, wrapping row)
  assert.ok(await page.evaluate(() => { const o = document.getElementById('oll'), g = o.querySelector('.sg.here'); return g && getComputedStyle(g).display === 'block' && o.scrollWidth <= o.clientWidth; }), 'the group of the session you are in fits the outline');
  // past the offer, a strip above the message box; dismissed, it stays away for this session
  await page.evaluate(() => { V.context = { used: 160000, window: 200000 }; renderComposer(); });
  await page.waitForSelector('#hstrip:has-text("Context 160k")');
  await page.click('#hstrip [data-hx]');
  await page.waitForSelector('#hstrip', { state: 'hidden' });
  await page.evaluate(() => { renderComposer(); }); assert.equal(await page.locator('#hstrip').isVisible(), false);
  // /handoff is offered first, and what follows it is the new session's first message
  await page.fill('#input', '/hand'); await page.waitForSelector('#slash .skr:has-text("/handoff")'); await page.fill('#input', '');
  await page.evaluate(() => { V.sk = { key: null, list: null, err: null }; });   // later tests type commands before the list is read
  const second = await page.locator('.sess.sel').getAttribute('data-id'); await idle(second);
  await send('/handoff go on with the docs');
  await page.waitForFunction(() => V.thread?.n === 3, null, { timeout: 12000 });
  await page.waitForSelector('#thread>.me:has-text("go on with the docs")');
  await page.waitForSelector('.ess .esr:has-text("Session 1")');                            // the earlier ones are a row each
  // find in the conversation counts what it says behind the line, and stepping up past the top goes into it
  await page.keyboard.press('Control+f'); await page.waitForSelector('#cfBar:not([hidden])');
  await page.fill('#cfQ', 'handoff_slow'); await page.waitForFunction(() => /\+\d+ earlier/.test(document.getElementById('cfN').textContent));
  await page.waitForFunction(() => /\d+ match/.test(document.querySelector('.esr .fnd')?.textContent || ''));
  await page.keyboard.press('Shift+Enter'); await page.waitForSelector('.pst .psh');
  await until(() => page.evaluate(() => { const c = CSS.highlights.get('ww-find-cur'), r = c && [...c][0]; return !!r && r.toString().toLowerCase() === 'handoff_slow' && !!r.startContainer.parentElement.closest('.pst'); }), 'a match in an earlier session to be the one lit');
  await page.keyboard.press('Escape'); await page.waitForSelector('#cfBar', { state: 'hidden' });
  // an old session says where its thread goes on
  await page.evaluate(id => openSession(id), first);
  await page.waitForSelector('.tstub:has-text("continues in Session 2")'); await page.click('.tstub [data-tgo]');
  await page.waitForFunction(() => V.thread?.n === 2);
  const third = await page.evaluate(() => A.sessions.find(s => s.thread === 3).id); await idle(third);
});

ui('window: a part that cannot be drawn is written to the log, and a new session still starts', async () => {
  await page.click('#newSess');
  await page.evaluate(() => { window.__q = renderQueue; renderQueue = () => { throw new Error('queue broke'); }; });
  try {
    await send('start all the same'); await page.waitForSelector('.ai:has-text("Echo: start all the same")');
    assert.equal(await page.evaluate(() => V.busy), false);
    await until(() => /page: error: queue broke .*drawn app\.js:\d+/.test(svc.stderr()), 'the error in the log, and where it was');
  } finally { await page.evaluate(() => { renderQueue = window.__q; delete window.__q; render(); }); }
  await idle(await page.locator('.sess.sel').getAttribute('data-id'));
});

ui('window: Report a problem: from the session menu with pasted and chosen screenshots, beside an error, and in Settings, About', async () => {
  const id = await newSession('something to report'); await idle(id); await page.evaluate(id => openSession(id), id); await page.waitForSelector('.ai:has-text("Echo: something to report")');
  await more('report'); await page.waitForSelector('#rdlg #rpText:focus');
  await page.keyboard.type('Hand off did nothing');
  const png = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
  await page.evaluate(b => { const d = new DataTransfer(); d.items.add(new File([Uint8Array.from(atob(b), c => c.charCodeAt(0))], 'a.png', { type: 'image/png' })); document.getElementById('rpText').dispatchEvent(new ClipboardEvent('paste', { clipboardData: d, bubbles: true, cancelable: true })); }, png);
  await page.waitForSelector('.rppics img'); assert.equal(await page.inputValue('#rpText'), 'Hand off did nothing');            // what you wrote stays
  await page.setInputFiles('#rpPick', [{ name: 'b.png', mimeType: 'image/png', buffer: Buffer.from(png, 'base64') }, { name: 'c.png', mimeType: 'image/png', buffer: Buffer.from(png, 'base64') }]);
  await page.waitForFunction(() => document.querySelectorAll('.rppics img').length === 3); await page.click('[data-rprm="2"]');
  await page.waitForFunction(() => document.querySelectorAll('.rppics img').length === 2); assert.equal(await page.evaluate(() => V.att.length), 0);   // not in the message box
  await page.click('[data-rplook]'); await page.waitForSelector('#rdlg pre:has-text("turn idle")'); assert.ok(!(await page.locator('#rdlg pre').innerText()).includes('something to report'));
  if (process.env.WORKWOOD_SHOTS) for (const t of ['dark', 'light']) { await page.evaluate(t => { document.documentElement.dataset.was ??= document.documentElement.dataset.theme || ''; document.documentElement.dataset.theme = t; }, t); await page.screenshot({ path: path.join(process.env.WORKWOOD_SHOTS, `report-${t}.png`) }); }
  await page.evaluate(() => { const d = document.documentElement; if (d.dataset.was != null) { d.dataset.theme = d.dataset.was; delete d.dataset.was; } });
  await page.click('[data-rpconv]'); await page.waitForSelector('#rdlg pre:has-text("something to report")');
  const [dl] = await Promise.all([page.waitForEvent('download'), page.click('[data-rpsave]')]);
  assert.equal(dl.suggestedFilename(), `workwood-report-${id.slice(0, 8)}.zip`); await page.waitForSelector('.rpok:has-text("workwood-report-")');
  await page.keyboard.press('Escape'); await page.waitForSelector('#rdim', { state: 'hidden' });
  // beside an error that stays, and for Workwood as a whole
  await page.evaluate(() => oops('Not handed off: a test', true)); await page.click('#oops [data-report]'); await page.waitForSelector('#rdlg [data-rpconv]'); await page.click('#rdlg [data-rpx]'); await page.click('#oops .ib');
  await page.evaluate(() => openSettings(3)); await page.click('#spage [data-report]'); await page.waitForSelector('#rdlg:has-text("All sessions")'); assert.equal(await page.locator('#rdlg [data-rpconv]').count(), 0); await page.click('#rdlg [data-rpx]');
  // the row's own menu has it too
  await page.evaluate(id => sessAct('report', A.sessions.find(s => s.id === id)), id); await page.waitForSelector('#rdim:not([hidden])'); await page.click('#rdlg [data-rpx]');
});

ui('window: a session that goes on from another opens at its own end, not at the top of the one unfolded above it, and follows what comes', async () => {
  await startNew('long CHATTER before the thread goes on'); const old = await page.locator('.sess.sel').getAttribute('data-id'); await idle(old);
  const atEnd = () => page.evaluate(() => { const s = document.getElementById('scroll'); return s.scrollHeight - s.clientHeight > 100 && s.scrollHeight - s.scrollTop - s.clientHeight < 4; });
  const opened = async () => { await page.waitForSelector('.pst .psh'); await sleep(500); };
  await send('/handoff a short one'); await page.waitForFunction(() => V.thread?.n === 2, null, { timeout: 12000 });
  await page.waitForSelector('#thread>.ai:has-text("Echo: a short one")'); await opened();
  assert.ok(await atEnd(), 'after the first message');
  const next = await page.locator('.sess.sel').getAttribute('data-id'); await idle(next);
  await page.evaluate(id => openSession(id), old); await page.waitForSelector('.tstub');
  await page.evaluate(id => openSession(id), next); await page.waitForFunction(() => V.thread?.n === 2); await opened();
  assert.ok(await atEnd(), 'opened again');
  await send('and one more'); await page.waitForSelector('#thread>.ai:has-text("Echo: and one more")'); await idle(next); await sleep(300);
  assert.ok(await atEnd(), 'after another message');
  // scrolled into the earlier session, its name is at the very top: none of its words show above it, and a line sets it apart
  const head = await page.evaluate(async () => { const s = document.getElementById('scroll'), h = document.querySelector('.pst .psh');
    landing = null;   // as your own scroll does: the view is no longer held at the end
    s.scrollTop = 300; await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
    const b = s.getBoundingClientRect(), y = h.getBoundingClientRect().top - b.top, own = document.elementFromPoint(b.left + b.width / 2, b.top + 3)?.closest('.psh') === h;
    return { at: s.scrollTop, y, own, line: parseFloat(getComputedStyle(h).borderBottomWidth) }; });
  assert.equal(head.at, 300); assert.ok(Math.abs(head.y) < 1 && head.own, `the name is at the top: ${JSON.stringify(head)}`); assert.equal(head.line, 1);
  // its darker surface reaches the window's edge, beside the scrollbar too: all the way down here, and to where it ends at the end
  const edge = () => page.evaluate(async () => { const s = document.getElementById('scroll'); await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
    return { y: parseFloat(s.style.getPropertyValue('--welly')), end: document.querySelector('.pst').getBoundingClientRect().bottom - s.getBoundingClientRect().top, h: s.clientHeight, bg: getComputedStyle(s).backgroundImage }; });
  assert.ok(await page.evaluate(() => { const b = document.querySelector('#rail button').getBoundingClientRect(); return !!document.elementFromPoint(b.left + 4, b.top + b.height / 2)?.closest('#rail'); }), 'the marks of the turns are not behind it');
  let e = await edge(); assert.equal(e.y, e.h); assert.match(e.bg, /gradient/);
  await page.evaluate(() => { document.getElementById('scroll').scrollTop = 1e9; });
  e = await edge(); assert.ok(e.end > 0 && e.end < e.h && Math.abs(e.y - e.end) < 1, JSON.stringify(e));
  // folded and opened by hand, its name stays where you clicked it
  await page.click('.psh [data-eo]'); await page.waitForSelector('.ess .esr');
  const y = (await page.locator('.ess .esr').boundingBox()).y; await page.click('.ess .esr'); await opened();
  assert.ok(Math.abs((await page.locator('.pst').boundingBox()).y - y) < 40, 'opened by hand');
  // gone to from elsewhere while it is folded (the outline, the recap), it opens at its start
  await page.click('.psh [data-eo]'); await page.waitForSelector('.ess .esr'); await page.evaluate(id => openEarlier(id, true), old); await opened();
  // an earlier session that made the same page twice shows it once, and the thread is still drawn: Hand off once did nothing there
  await page.evaluate(id => { const it = V.older.get(id).items, f = { path: '/x/again.html', name: 'again.html', kind: 'page', v: 1, sid: id }, n = it.at(-1).n;
    it.push({ kind: 'user', n: n + 1, text: 'draw it', sid: id }, { kind: 'assistant', n: n + 2, text: 'Drawn.', sid: id }, { kind: 'work', n: n + 3, files: [f], sid: id }, { kind: 'done', n: n + 4, ms: 1, sid: id },
      { kind: 'user', n: n + 5, text: 'again', sid: id }, { kind: 'assistant', n: n + 6, text: 'Drawn again.', sid: id }, { kind: 'work', n: n + 7, files: [{ ...f, pic: true }], sid: id }, { kind: 'done', n: n + 8, ms: 1, sid: id });
    renderThread(); }, old);
  await page.waitForSelector('.pst .ai:has-text("Drawn again.")'); assert.equal(await page.locator('.pst [data-open="/x/again.html"]').count(), 1);
  await page.evaluate(() => { V.context = { used: 160000, window: 200000 }; render(); }); await page.click('#hstrip [data-hgo]');
  await page.waitForSelector('.rcc:has-text("The parser is two parts now.")', { timeout: 12000 });
  await page.click('.rcc [data-rstay]'); await page.waitForSelector('.rcc', { state: 'detached' });
});

ui('window: an earlier session of a thread shows its files from where it may: a picture it made outside the project loads, and opens', async () => {
  await startNew('MOCKUP OUTSIDE');
  await page.waitForSelector('.ai:has-text("Both directions are ready")');
  const first = await page.locator('.sess.sel').getAttribute('data-id'); await idle(first);
  const had = new Set((await state()).sessions.map(s => s.id));
  assert.equal((await svc.call(`sessions/${first}/handoff`, { model: 'haiku', effort: 'low', text: 'go on' })).status, 200);
  const next = await until(async () => (await state()).sessions.find(s => s.thread === 2 && !had.has(s.id))?.id, 'the new session of the thread');
  await idle(next);
  await page.evaluate(id => openSession(id), next);
  await page.waitForFunction(() => V.thread?.n === 2);
  const card = page.locator('#thread .hc:has-text("shot.png")');
  await card.waitFor();
  await page.waitForFunction(() => [...document.querySelectorAll('#thread .hc .ht img')].some(i => i.complete && i.naturalWidth > 0), null, { timeout: 8000 });
  assert.ok((await card.locator('img').getAttribute('src')).includes('/' + first + '/'));   // asked for as the session that made it
  await card.click();
  await page.waitForFunction(() => { const i = document.querySelector('#stage img'); return i && i.complete && i.naturalWidth > 0; }, null, { timeout: 8000 });
  assert.equal(await page.locator('#pName').innerText(), 'shot.png');
});

ui('window: small things on the cards: skip a question, approve a plan but be asked, see a whole edit, wait out a limit', async () => {
  await startNew('just ASK me');
  await page.waitForSelector('#qcard:has-text("Which direction")');
  await page.click('#qcard [data-act="skip"]');
  await page.click('#qcard .qopt:has-text("Docs")'); await page.click('#qcard [data-act="send"]');
  await page.waitForSelector('.ai:has-text("ANSWERS")');
  assert.match(await page.locator('.ai:has-text("ANSWERS")').innerText(), /"Which direction should I take\?":"Skipped".*"Docs"/);

  await startNew('make a PLAN first');
  await page.click('#qcard [data-qmore]'); await page.click('#qcard [data-choice="plan:ask"]');
  await page.waitForSelector('.ai:has-text("PLAN APPROVED")');
  assert.match(await page.locator('.ai:has-text("PLAN APPROVED")').innerText(), /"type":"setMode","mode":"default","destination":"session"/);

  await startNew('hit the LIMIT now');
  await page.waitForSelector('#qcard:has-text("Limit reached on live")');
  assert.match(await page.locator('#qcard .why').innerText(), /Nothing is lost\./);
  await page.waitForSelector('.sys:has-text("limit reached on live")');           // and the thread says where it stopped
  await page.click('#qcard button:has-text("Wait for the limit to clear")');
  await page.waitForSelector('#qcard', { state: 'hidden' });
});

ui('window: a /compact stopped by a limit offers another profile, and continuing there compacts at once', async () => {
  await startNew('ready a COMPACT_FAILS'); await page.waitForSelector('.ai:has-text("Echo: ready a COMPACT_FAILS")');
  await send('/compact');
  // with the skills already read, the first Enter picks /compact from the list and the second sends it
  if ((await page.inputValue('#input')).trim() === '/compact') await page.press('#input', 'Enter');
  await page.waitForSelector('#qcard:has-text("Limit reached on live")');
  assert.match(await page.locator('#qcard .why').innerText(), /Error during compaction/);
  await page.click('#qcard [data-go="other"]');
  await page.waitForSelector('.me:has(.chip:has-text("compact")) >> nth=1');                   // the compact again, not "continue"
  assert.equal(await page.locator('.me:has-text("Continue where you left off")').count(), 0);
});

ui('window: the setting to continue at a limit by itself, and the card counts down with a way to cancel', async () => {
  await page.click('#bGear'); await page.click('#stabs [data-st="5"]');
  await page.click('#spage [data-set="auto"]');
  await page.waitForSelector('#spage [data-set="auto"].on');
  await page.click('#dClose');
  try {
    await startNew('hit the LIMIT and wait');
    await page.waitForSelector('#qcard .auto:has-text("Continuing on other in")');
    assert.match(await page.locator('#qcard .auto .acd').innerText(), /^0:0\d$/);
    assert.match(await page.locator('#qcard .qbtn.pri').innerText(), /Continue on other/);   // the one it will take comes first
    await page.click('#qcard .auto [data-act="stay"]');
    await page.waitForSelector('#qcard .auto', { state: 'detached' });
    await page.waitForSelector('#qcard:has-text("Limit reached on live")');                // the card stays, for you to choose
    await sleep(3000);
    assert.equal(await page.locator('#qcard:has-text("Limit reached on live")').count(), 1);
  } finally { await svc.call('settings', { autoContinue: false }); }
});

ui('window: a project can be given by typing its folder', async () => {
  const dir = path.join(sb.home, 'somewhere', 'theta'); fs.mkdirSync(dir, { recursive: true });
  await page.click('#newSess'); await page.click('#pProject');
  await page.fill('#pFind', '~/somewhere/nope'); await page.click('#mProject [data-path]');
  await page.waitForSelector('text=There is no folder at');
  await page.fill('#pFind', '~/somewhere/theta'); await page.click('#mProject [data-path]');
  await page.waitForSelector('#pProject:has-text("theta")');
  // a list that was on its way when the folder was picked does not take it away
  const late = await page.evaluate(() => { const old = JSON.stringify({ ...A, projects: A.projects.filter(p => p.cwd !== V.project) }), live = WW.live; live.dispatchEvent(new MessageEvent('state', { data: old })); return document.getElementById('pProject').textContent; });
  assert.match(late, /theta/);
  await send('hello from theta'); await page.waitForSelector('.ai:has-text("Echo: hello from theta")');
  assert.equal(await page.locator('#hTile').getAttribute('data-tip'), 'theta');
});

ui('window: the sidebar goes compact by itself in a narrow window, and by its button or B at any width', async () => {
  const size = page.viewportSize(), compact = () => page.evaluate(() => document.querySelector('.app').classList.contains('compact'));
  const width = () => page.evaluate(() => document.querySelector('.side').offsetWidth);
  try {
    assert.equal(await compact(), false);
    await page.click('#bSide'); assert.equal(await compact(), true); assert.equal(await width(), 56);
    // a tile per project; a click lists its sessions beside it, and one of those opens
    assert.equal(await page.locator('#list .sess').count(), 0);
    const tile = page.locator('#list [data-fly$="/beta"]'), n = await page.evaluate(k => A.sessions.filter(s => !s.done && s.status !== 'wait' && s.root === k).length, sb.projects.beta);
    assert.equal(await tile.locator('u').count(), 0);
    // one calm mark: a dot while a session works, a tick once finished; a list drawn anew does not start it over
    const marks = await page.evaluate(k => { const l = A.sessions.filter(s => !s.done && s.root === k), was = l.map(s => [s.status, s.unread]), at = () => { renderList(); const t = document.querySelector(`[data-fly="${k}"]`); return [t.querySelector('.pdot')?.className, t.querySelectorAll('ww-dots').length, t.getAnimations({ subtree: true }).map(a => a.startTime).join()]; };
      const set = (st, un) => l.forEach(s => { s.status = st; s.unread = un; }), out = []; set('work', false); out.push(at(), at()); set('idle', true); out.push(at()); set('idle', false); out.push(at());
      l.forEach((s, i) => { [s.status, s.unread] = was[i]; }); renderList(); return out; }, sb.projects.beta);
    assert.deepEqual(marks, [['pdot w', 0, '0'], ['pdot w', 0, '0'], ['pdot d', 0, ''], [undefined, 0, '']]);
    await tile.click(); await page.waitForSelector('#cfly:visible'); assert.equal(await page.locator('#cfly .sess').count(), n);
    await page.keyboard.press('Escape'); assert.equal(await page.locator('#cfly').isHidden(), true);
    await tile.click(); await page.click(`#cfly .sess[data-id="${sb.sessions.betaOther}"]`);
    await page.waitForSelector('.me:has-text("Add a beta changelog")'); assert.equal(await page.locator('#cfly').isHidden(), true);
    await page.waitForSelector('#list [data-fly$="/beta"].here');
    assert.equal(await page.evaluate(() => localStorage.getItem('ww.side')), 'compact');                  // remembered for next time
    await page.focus('#input'); await page.keyboard.press('b'); assert.equal(await compact(), true);      // a letter typed in the box is just a letter
    await page.fill('#input', '');
    await page.locator('#bSide').focus(); await page.keyboard.press('b'); assert.equal(await compact(), false);
    await page.setViewportSize({ width: 950, height: size.height }); await page.waitForFunction(() => document.querySelector('.app').classList.contains('compact'));
    await page.click('#bSide'); assert.equal(await compact(), false);                                    // you can still ask for the full one
    await page.setViewportSize(size); assert.equal(await compact(), false);
    await page.click('#bSide'); await page.click('#bSide'); assert.equal(await compact(), false);
    assert.equal(await page.evaluate(() => localStorage.getItem('ww.side')), 'auto');
  } finally { await page.setViewportSize(size); await page.evaluate(() => localStorage.removeItem('ww.side')); }
});

ui('window: the sidebar and the side panel are as wide as you drag their edges; past the end they become the strip or full width', async () => {
  const size = page.viewportSize(), w = sel => page.evaluate(s => Math.round(document.querySelector(s).getBoundingClientRect().width), sel);
  const near = (a, b) => assert.ok(Math.abs(a - b) <= 1, `${a} is not ${b}`);   // a share of the room lands on a fraction of a pixel
  const drag = async (sel, dx, end) => {
    const b = await page.locator(sel).boundingBox(), x = b.x + b.width / 2, y = b.y + 300;
    await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x + dx, y, { steps: 6 });
    const tag = await page.locator('#rzTag').innerText(); if (!end) await page.mouse.up(); return tag;
  };
  try {
    // the sidebar: 240–420 px, the strip below 180, back at your width, double-click for 296
    assert.equal(await w('.side'), 296);
    assert.equal(await drag('#rszS', 60), '356 px'); assert.equal(await w('.side'), 356);
    assert.equal(await page.locator('#rzTag').isHidden(), true);
    assert.equal(await page.evaluate(() => localStorage.getItem('ww.sideW')), '356');
    await drag('#rszS', 400); assert.equal(await w('.side'), 420);
    assert.equal(await drag('#rszS', -330), 'Strip'); assert.equal(await w('.side'), 56);
    assert.equal(await page.evaluate(() => localStorage.getItem('ww.side')), 'compact');
    await drag('#rszS', 250); assert.equal(await w('.side'), 306); assert.equal(await page.evaluate(() => localStorage.getItem('ww.side')), 'auto');
    // at its narrowest everything in it still fits, and one saved narrower than that opens at it
    assert.equal(await drag('#rszS', -100), '240 px'); assert.equal(await w('.side'), 240);
    const fits = () => page.evaluate(() => { document.getElementById('pcb').hidden = false; document.getElementById('pcb').className = 'pcb here';
      const s = document.querySelector('.side'), r = s.getBoundingClientRect().right - 8;
      return ['bSide', 'newSess', 'bFind', 'bGear'].filter(i => document.getElementById(i).getBoundingClientRect().right > r + 1); });
    assert.deepEqual(await fits(), []);
    // the foot leaves out "resets in" where it would be cut off, and says it again with room
    const foot = () => page.evaluate(() => { fitFoot(); const t = document.querySelector('#fLim small'); return [/ in /.test(t.innerText), t.scrollWidth <= t.clientWidth]; });
    assert.deepEqual(await foot(), [false, true]);
    await drag('#rszS', 180); assert.deepEqual(await foot(), [true, true]); await drag('#rszS', -180);
    assert.equal(await page.locator('#list ww-dots').count(), 0);   // the strip's calm marks here too
    await page.evaluate(() => localStorage.setItem('ww.sideW', 200)); await page.reload(); await page.waitForSelector('#list .row, #list [data-id]');
    assert.equal(await w('.side'), 240);
    await page.dblclick('#rszS'); assert.equal(await w('.side'), 296);
    assert.equal(await page.evaluate(() => localStorage.getItem('ww.sideW')), null);

    // the panel: a preview keeps its own width, as a share of the room; over the conversation it goes full width
    await startNew('please build a MOCKUP'); await page.waitForSelector('.hero.n3');
    await page.click('#bPreview'); await page.waitForSelector('#panel:not([hidden])');
    const room = await w('#split'), was = await w('#panel');
    near(was, Math.round(room * .46));
    await drag('#rszP', -100); near(await w('#panel'), was + 100);
    near(Math.round(await page.evaluate(() => +localStorage.getItem('ww.panelW.pv')) * room), was + 100);
    await drag('#rszP', 2000); near(await w('#panel'), 340);                                  // never under 340
    await drag('#rszP', -2000); assert.equal(await page.locator('#conv').isHidden(), true);           // full width
    assert.equal(await page.locator('#bFull.on').count(), 1);
    assert.equal(await page.locator('#rszP').isHidden(), true);                                       // its edge would sit on the sidebar's
    await page.click('#bFull'); near(await w('#panel'), 340);                                 // back to the width you set
    // still dragging, it comes back from full width
    const left = await page.evaluate(() => document.querySelector('#split').getBoundingClientRect().left);
    assert.equal(await drag('#rszP', -2000, true), 'Full width'); await page.mouse.move(left + 600, 300, { steps: 4 });
    await page.mouse.up(); assert.equal(await page.locator('#conv').isVisible(), true); near(room - await w('#panel'), 600);
    // the outline has its own width, and doesn't go full width: the conversation keeps 480
    await more('outline'); near(await w('#panel'), Math.round(room * .46));
    await drag('#rszP', -2000); assert.equal(await page.locator('#conv').isVisible(), true); near(room - await w('#panel'), 480);
    await page.dblclick('#rszP'); near(await w('#panel'), Math.round(room * .46));
    await page.click('#bPreview'); near(room - await w('#panel'), 600);                       // the preview's is kept
    await page.dblclick('#rszP'); near(await w('#panel'), Math.round(room * .46));
    assert.equal(await page.evaluate(() => localStorage.getItem('ww.panelW.pv')), null);
  } finally {
    await page.mouse.up(); await page.setViewportSize(size);
    await page.evaluate(() => ['ww.side', 'ww.sideW', 'ww.panelW.pv', 'ww.panelW.side'].forEach(k => localStorage.removeItem(k)));
  }
});

ui('window: Settings finds a setting across its tabs, by other names too, and it is changed where it is found', async () => {
  const find = async q => { await page.fill('#sfQ', q); }, rows = () => page.evaluate(() => [...document.querySelectorAll('#spage .srow')].map(sfName));
  const theme = await page.evaluate(() => themePref()), days = (await state()).prefs?.bypass;
  await page.evaluate(() => openSettings(0));
  try {
    await page.keyboard.press('Control+f'); assert.equal(await page.evaluate(() => document.activeElement.id), 'sfQ');
    assert.equal(await page.locator('#cfBar').isVisible(), false);                          // not the conversation's
    await page.keyboard.type('sound'); await page.waitForSelector('#spage .sfh:has-text("Look")');
    assert.ok((await rows()).includes('Chime') && (await rows()).includes('Scene sounds') && !(await rows()).includes('Light or dark'));
    assert.equal(await page.locator('#spage mark').first().innerText(), 'sound');
    assert.equal(await page.locator('#stabs [data-st="4"] small').innerText(), '2'); await page.waitForSelector('#stabs [data-st="0"].mut');
    const chime = page.locator('#spage .srow:has-text("Chime") .stog'), on = await chime.evaluate(e => e.classList.contains('on'));
    await chime.click(); await page.waitForFunction(on => [...document.querySelectorAll('#spage .srow')].find(r => sfName(r) === 'Chime').querySelector('.stog').classList.contains('on') !== on, on); await chime.click();
    // other names, more than one word, a choice's name; a word begins where a word begins
    await find('approve'); assert.deepEqual(await rows(), ['Offer Bypass mode']);
    await page.click('#spage [data-set="bypass"]'); await until(async () => (await state()).prefs?.bypass !== days, 'Bypass to change'); assert.equal(await page.inputValue('#sfQ'), 'approve');
    await page.click('#spage [data-set="bypass"]'); await until(async () => !(await state()).prefs?.bypass === !days, 'Bypass to be back');
    await find('dark MODE'); assert.deepEqual(await rows(), ['Light or dark']);
    await find('wallpaper'); assert.deepEqual(await rows(), ['Theme']);
    await find('latvian'); assert.deepEqual(await rows(), ['Language']);
    await find('ypass'); await page.waitForSelector('#spage .pgh:has-text("No settings found")');
    await find('<b>zzz'); await page.waitForSelector('#spage .cap2:has-text("<b>")');
    // a title goes to its tab, a profile opens
    await find('cache lasts'); await page.click('#spage .sfgo'); await page.waitForSelector('#stabs [data-st="5"].on'); await page.waitForSelector('#spage .sffl #sCache'); assert.equal(await page.inputValue('#sfQ'), '');
    await find('other@example'); await page.click('#spage .pfr[data-psel="other"]'); await page.waitForSelector('#spage .pfd[data-p="other"]'); assert.equal(await page.inputValue('#sfQ'), '');
    // Esc clears first, then closes; it opens empty
    await find('theme'); await page.keyboard.press('Escape'); assert.equal(await page.inputValue('#sfQ'), ''); assert.equal(await page.isVisible('#sdim'), true);
    await page.keyboard.press('Escape'); await page.waitForSelector('#sdim', { state: 'hidden' });
    assert.equal(await page.evaluate(() => themePref()), theme);
  } finally { await page.evaluate(() => closeSettings()); }
});

ui('window: Settings is one size on every tab, Profiles too', async () => {
  await page.evaluate(() => openSettings(0));          // not by the gear: the next test's click on it would land inside its double-click guard
  const sizes = [];
  for (const t of await page.locator('#stabs [data-st]').all()) { await t.click(); const b = await page.locator('#dlg').boundingBox(); sizes.push(`${b.width}x${b.height}`); }
  assert.deepEqual([...new Set(sizes)], ['920x660']);
  await page.keyboard.press('Escape'); await page.waitForSelector('#sdim', { state: 'hidden' });
});

ui('window: Settings, Profiles: add a profile by signing in, rename it in place, remove it after a question', async () => {
  await page.click('#bGear'); await page.click('#stabs [data-st="1"]');
  await page.click('#spage .pfr[data-psel="live"]');
  await page.waitForSelector('#spage .pfd[data-p="live"] [data-pe="ask"][disabled]');      // the active one cannot be removed
  assert.equal(await page.locator('#spage .pfr').count(), 0);                               // one thing at a time
  await page.click('#spage [data-pback]');
  await page.click('#spage [data-padd]');
  await page.fill('#sNew', 'UI Extra'); await page.press('#sNew', 'Enter');
  await page.waitForSelector('#lgx .xterm');
  await page.waitForSelector('.lgbar b:has-text("Add ui-extra")');
  await page.waitForFunction(() => document.querySelector('#lgx .xterm-rows')?.innerText.includes('paste the code'));
  await page.keyboard.type('good'); await page.keyboard.press('Enter');
  await page.waitForSelector('#lgNote:has-text("ui-extra is added")');
  await page.click('#lgBack');
  await page.waitForSelector('#spage .pfd[data-p="ui-extra"]');                               // the new one opens
  await page.click('#spage .pfd [data-pe="rename"]');
  await page.fill('#sRen', 'ui-renamed'); await page.press('#sRen', 'Escape');                // Escape keeps the name, and the dialog
  await page.waitForSelector('#spage .pfd[data-p="ui-extra"] [data-pe="rename"]'); assert.equal(await page.isVisible('#sdim'), true);
  await page.click('#spage .pfd [data-pe="rename"]');
  await page.fill('#sRen', 'ui-renamed'); await page.press('#sRen', 'Enter');
  await page.waitForSelector('#spage .pfd[data-p="ui-renamed"]');
  await page.click('#spage .pfd [data-pe="ask"]');
  await page.waitForSelector('#spage .sconf:has-text("Remove ui-renamed?")');
  await page.click('#spage .sconf [data-pe="cancel"]');
  await page.click('#spage .pfd [data-pe="ask"]');
  await page.click('#spage .sconf [data-pe="remove"]');
  await page.waitForSelector('#spage .pfr[data-psel="live"]');                             // back on the list
  await page.waitForFunction(() => !document.querySelector('#spage .pfr[data-psel="ui-renamed"]'));
  assert.ok(!fs.existsSync(path.join(sb.home, '.claude-profiles', 'ui-renamed')));
  await page.click('#dClose');
});

ui('window: Settings, Profiles: a profile\'s problems with what to do, its own defaults, and the default for new sessions', async () => {
  await page.click('#bGear'); await page.click('#stabs [data-st="1"]');
  // "full" has used its 5 hours: it says so, and when it is the default, offers to start new sessions elsewhere
  await svc.call('settings', { defaultProfile: 'full' });
  await page.waitForSelector('#spage .pfr[data-psel="full"] small.bad:has-text("5-hour limit reached")');
  await page.click('#spage .pfr[data-psel="full"]');
  await page.waitForSelector('#spage .pb.bad:has-text("5-hour limit reached") [data-fix="mkdef"]');
  await page.click('#spage .pb [data-fix="mkdef"]');
  await until(async () => { const d = (await state()).prefs.defaultProfile; return d && d !== 'full'; }, 'another default');
  // a failed turn shows on its profile until dismissed
  await idle(await newSession('BREAK it', 'other'));
  await page.click('#spage [data-pback]'); await page.click('#spage .pfr[data-psel="other"]');
  await page.waitForSelector('#spage .pb.warn:has-text("The last turn failed")');
  await page.click('#spage .pb [data-fix="dismiss"]');
  await page.waitForFunction(() => !document.querySelector('#spage .pb.warn'));
  // its own model, written into its settings.json
  const file = path.join(sb.home, '.claude-profiles', 'other', 'settings.json'), had = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : null;
  try {
    const saved = m => until(() => { try { return JSON.parse(fs.readFileSync(file, 'utf8')).model === m; } catch { return false; } }, 'the model ' + m + ' to be saved');
    const menu = '#spage [data-pmenu]:not([disabled])';
    await page.click(menu); await page.keyboard.press('Escape');       // Escape closes the menu, not the dialog
    assert.equal(await page.locator('#spage .pmm').count(), 0); assert.equal(await page.isVisible('#sdim'), true);
    await page.click(menu); await page.click('#spage [data-pfam="sonnet"]');   // a family: its newest, saved as the alias
    await saved('sonnet');
    await page.waitForSelector('#spage .pmr:has-text("Moves to each new version"):has-text("Sonnet")');
    await page.click(menu); await page.click('#spage [data-pfam="opus"]'); await saved('opus');
    await page.click(menu);
    const box = s => page.locator(s).boundingBox(), m = await box('#spage .pmm'), g = await box('#dlg');
    assert.ok(m.y >= g.y && m.y + m.height <= g.y + g.height, 'the menu stays inside the dialog');
    await page.click('#spage [data-pver="claude-opus-4-8"]'); await saved('claude-opus-4-8');   // an older version: pinned
    await page.waitForSelector('#spage .pnote:has-text("Stays on this version; 5.")');   // and the newest Opus is out
    await page.click(menu); await page.click('#spage [data-pcc]'); await saved(undefined);
    const effort = v => until(() => JSON.parse(fs.readFileSync(file, 'utf8')).effortLevel === v, 'the effort ' + v);
    await page.click('#spage [data-peff="max"]'); await effort('max');
    await page.click('#spage .peff .on'); await effort(undefined);      // pressed again: Claude Code chooses
    assert.ok(await page.evaluate(() => { const g = document.querySelector('.dlg .pg'); return g.scrollWidth <= g.clientWidth; }), 'nothing sticks out sideways');
  } finally { if (had == null) fs.rmSync(file, { force: true }); else fs.writeFileSync(file, had); }
  // new sessions start here
  await page.click('#spage [data-pback]'); await page.click('#spage .pfr[data-psel="live"]'); await page.click('#spage [data-fix="mkdef"][data-name="live"]');
  await until(async () => (await state()).prefs.defaultProfile === 'live', 'the default profile');
  await page.click('#spage [data-pback]'); await page.click('#spage .pfr[data-psel="other"]'); await page.click('#spage [data-fix="mkdef"][data-name="other"]');
  await until(async () => (await state()).prefs.defaultProfile === 'other', 'the default profile');
  await page.click('#stabs [data-st="1"]');                                                // the tab goes back to the list too
  await page.waitForSelector('#spage .pfr[data-psel="other"] .ptag');
  await page.click('#dClose');
});

ui('window: the settings dialog: tabs, default profile for new sessions, sign in again from the Profiles tab', async () => {
  await page.click('#bGear');
  await page.waitForSelector('#spage .pgh:has-text("General")');
  // General, Sessions and Speech come first; a line sets them apart from Profiles, Skills, Reports and About
  assert.deepEqual(await page.locator('#stabs').evaluate(t => [...t.children].map(c => c.tagName === 'I' ? '—' : c.textContent)), ['General', 'Sessions', 'Speech', 'Notifications', 'Phone', 'Look', '—', 'Profiles', 'Skills', 'Reports', 'About']);
  await page.click('#stabs [data-st="6"]'); await page.waitForSelector('#spage .lgrp:has-text("Dictation")');
  await page.selectOption('#sLang', 'german');
  await page.click('#stabs [data-st="5"]'); await page.waitForSelector('#spage [data-set="bypass"]');
  assert.deepEqual(await page.locator('#spage .lgrp').allInnerTexts(), ['Conversation', 'Limits', 'Handoff']);
  await page.selectOption('#sDays', '14'); await until(async () => (await state()).prefs.doneDays === 14, 'the clearing time to be saved'); await page.selectOption('#sDays', '7');
  await until(async () => { const p = (await state()).prefs; return p.defaultProfile === 'other' && p.language === 'german'; }, 'the settings to be saved');
  await page.click('#stabs [data-st="0"]');
  await page.fill('#sFolders', '/nowhere/at/all'); await page.press('#sFolders', 'Enter');
  await page.waitForSelector('text=There is no folder at');
  assert.equal((await state()).prefs.folders.length, 0);
  // one more stays beside the default; each has a row, and with none left the default is back
  await page.fill('#sFolders', '~/.claude'); await page.click('#sFadd');
  await until(async () => (await state()).prefs.folders.length === 2, 'the project folders to be saved');
  await page.waitForSelector('#spage .srow:has-text("~/workspace") [data-fdel]');
  await page.click('#spage .srow:has-text("~/.claude") [data-fdel]');
  await until(async () => (await state()).prefs.folders.length === 1, 'one to be taken off');
  await page.waitForFunction(() => document.querySelectorAll('#spage [data-fdel]').length === 1);
  await page.click('#spage [data-fdel]');
  await until(async () => (await state()).prefs.folders.length === 0, 'the project folders to be cleared');
  await page.waitForSelector('#spage .srow:has-text("~/workspace") .sstate:has-text("Default")');
  await page.click('#stabs [data-st="3"]');
  await page.waitForSelector('#spage .srow:has-text("Claude Code") .sstate:has-text("2.1.322")');
  await page.click('#stabs [data-st="2"]');
  await page.waitForSelector('#spage .srow:has-text("/code-review")');
  await page.click('#stabs [data-st="1"]');
  await page.click('#spage .pfr[data-psel="full"]');
  await page.click('#spage .pfd [data-login="full"]');
  await page.waitForSelector('#lgx .xterm');
  await page.waitForFunction(() => document.querySelector('#lgx .xterm-rows')?.innerText.includes('paste the code'));
  // the sign-in page opens in the browser itself, not an empty window first (Windows was handed about:blank)
  await page.evaluate(() => { window.wwOpened = []; window.wwOpen = window.open; window.open = u => { window.wwOpened.push(u); return null; }; });
  await page.click('#lgOpen');
  assert.deepEqual(await page.evaluate(() => window.wwOpened), ['https://claude.example/oauth/authorize?code=true&state=s1']);
  await page.evaluate(() => { window.open = window.wwOpen; });
  assert.equal(await page.isVisible('#lgCopy'), true);
  // the note sits under the title, not squeezed into a column beside the buttons
  const lg = await page.evaluate(() => { const r = id => document.getElementById(id).getBoundingClientRect(); return { note: r('lgNote'), open: r('lgOpen'), back: r('lgBack') }; });
  assert.ok(lg.note.height < 40 && lg.note.width > 150, `the note is a line or two: ${JSON.stringify(lg.note)}`);
  assert.ok(lg.open.height < 34 && Math.abs(lg.open.top - lg.back.top) < 2, 'the buttons stay on one line');
  await page.click('#lgx .xterm');
  await page.keyboard.type('good'); await page.keyboard.press('Enter');
  await page.waitForSelector('#lgNote:has-text("Signed in")');
  await page.click('#lgBack');
  await page.waitForSelector('#spage .pfd[data-p="full"]');
  await page.click('#dClose');
  assert.equal(await page.isVisible('#sdim'), false);
  await page.click('#newSess');
  await page.waitForSelector('#pProfile:has-text("other")');           // new sessions now start on the chosen profile
  await svc.call('settings', { defaultProfile: null, language: null });
  // a turn that stopped on a lost sign-in offers the same sign-in, one click away
  await startNew('AUTH please');
  await page.click('#qcard [data-signin]');
  await page.waitForSelector('#lgx .xterm');
  assert.match(await page.innerText('.lgbar b'), /Sign in to live/);
  await page.click('#dClose');
});

ui('window: a session whose history ends signed out offers the sign-in, though no turn is in memory', async () => {
  await page.keyboard.press('Escape');
  await svc.call(`sessions/${sb.sessions.signedOut}/done`, { on: false });   // cleared as quiet by now: back to the inbox
  await page.click(`.sess[data-id="${sb.sessions.signedOut}"]`);
  await page.waitForSelector('.sys:has-text("other was signed out")');
  await page.waitForSelector('#qcard:has-text("other is signed out") [data-signin="other"]');
  assert.equal(await page.isVisible('#box'), false);
  await page.click('#qcard [data-act="dismiss"]');
  await page.waitForSelector('#box', { state: 'visible' });
  assert.equal(await page.isHidden('#qcard'), true);
});

ui('window: a sent message shows at once, before the service answers, and comes back to the box if it could not be sent', async () => {
  await page.keyboard.press('Escape');
  await startNew('quick first'); await page.waitForSelector('.ai:has-text("Echo: quick first")'); await page.waitForSelector('#send[data-tip="Send"]');
  await page.route('**/api/sessions/*/send', async r => { await sleep(700); await r.continue().catch(() => {}); });   // the test may have moved on (and unrouted) by then
  await send('shown straight away');
  await page.waitForSelector('#thread [data-k="pend"]:has-text("shown straight away")', { timeout: 400 });
  assert.equal(await page.inputValue('#input'), '');
  await page.waitForSelector('.ai:has-text("Echo: shown straight away")');
  assert.equal(await page.locator('#thread [data-k="pend"]').count(), 0);
  assert.equal(await page.locator('.me:has-text("shown straight away")').count(), 1);
  await page.unroute('**/api/sessions/*/send'); await page.waitForSelector('#send[data-tip="Send"]');
  await page.route('**/api/sessions/*/send', r => r.fulfill({ status: 500, contentType: 'application/json', body: '{"error":"The service is not answering."}' }));
  await send('never arrives');
  await page.waitForSelector('#oops:has-text("The service is not answering.")');
  assert.equal(await page.inputValue('#input'), 'never arrives');
  assert.equal(await page.locator('.me:has-text("never arrives")').count(), 0);
  await page.unroute('**/api/sessions/*/send'); await page.fill('#input', '');
});

ui('window: an answered card goes at once, and comes back if the answer could not be sent', async () => {
  await startNew('ASK me something');
  await page.waitForSelector('#qcard .qopt');
  await page.route('**/api/sessions/*/answer', r => r.fulfill({ status: 500, contentType: 'application/json', body: '{"error":"The service is not answering."}' }));
  await page.click('.qopt:has-text("Dark")'); await page.click('[data-act=next]'); await page.click('.qopt:has-text("Tests")'); await page.click('[data-act=send]');
  await page.waitForSelector('#oops:has-text("The service is not answering.")');
  await page.waitForSelector('#qcard .qopt');                                // back, with nothing lost
  await page.unroute('**/api/sessions/*/answer');
  await page.route('**/api/sessions/*/answer', async r => { await sleep(700); await r.continue().catch(() => {}); });   // the test may have moved on (and unrouted) by then
  await page.click('#qcard [data-act=send]');
  await page.waitForSelector('#qcard', { state: 'hidden', timeout: 400 });
  await page.waitForSelector('#thread [data-k="working"]');
  await page.unroute('**/api/sessions/*/answer');
  await page.waitForSelector('#send[data-tip="Send"]');
});

ui('window: a session that waits is answered on the card its row opens, or reviewed in the session when the card cannot show all of it', async () => {
  await page.click('#newBtn'); await page.waitForSelector('#dash .hcd');
  const card = id => `#scard[data-sid="${id}"]:visible`, point = async id => { await page.mouse.move(700, 860); await page.hover(`.sess.need[data-id="${id}"] .l1 b`); await page.waitForSelector(card(id)); };
  const perm = await newSession('PERMISSION please'); await pending(perm); await page.waitForSelector(`.sess.need[data-id="${perm}"]`);
  await point(perm); await page.waitForSelector(`${card(perm)} code:has-text("touch probe.txt")`);
  await page.click(`${card(perm)} [data-nact="allow"]`);
  await until(async () => /^RAN/.test(lastText(await idle(perm)) || ''), 'the command to be allowed');
  await page.waitForSelector('#scard', { state: 'hidden' });
  const q = await newSession('POINTED pick one'); await pending(q); await page.waitForSelector(`.sess.need[data-id="${q}"]`);
  await point(q); await page.waitForSelector(`${card(q)} .hq:has-text("Which one?")`); await page.click(`${card(q)} [data-nopt="0"]`);
  await until(async () => (lastText(await idle(q)) || '').includes('PICKED'), 'the pick to arrive');
  const edit = await newSession('an EDIT please'); await pending(edit); await page.waitForSelector(`.sess.need[data-id="${edit}"]`);   // its lines are not on the card: no Allow there
  await point(edit); await page.waitForSelector(`${card(edit)} code:has-text("app.rb")`);
  assert.equal(await page.locator(`${card(edit)} [data-nact="allow"]`).count(), 0);
  await page.click(`${card(edit)} [data-nopen]`); await page.waitForSelector('#qcard .peek');
  assert.equal(await page.locator('#scard').isHidden(), true);
  await page.click('#qcard [data-act="deny"]'); await idle(edit);
});

const toWall = async () => { if (!await page.locator('#wall').isVisible()) { await page.click('#wallBtn'); } await page.waitForSelector('#wall:not([hidden])'); await page.waitForFunction(() => window.Scenes?.kind); };
const offWall = async () => { await page.evaluate(() => { for (const p of [...WL.panes]) wallDrop(p.id); }); await page.click('#wlTop [data-whome]'); await page.waitForSelector('#wall', { state: 'hidden' });
  await page.evaluate(() => { for (const k of ['ww.look', 'ww.home', 'ww.wallOpen', 'ww.wallclock', 'ww.stars', 'ww.chart', 'ww.neb', 'ww.games', 'ww.gamesSeen', 'ww.pond', 'ww.pondDeeds']) localStorage.removeItem(k); window.Stars?.read(); }); };
const open = () => page.evaluate(() => WL.panes.map(p => p.id));
const pane = async id => { await page.waitForFunction(id => WL.panes.find(p => p.id === id)?.ready, id); return page.frames()[(await Promise.all(page.frames().map(f => f.evaluate(id => window !== top && (id === 'new' ? V.isNew : V.sel === id), id).catch(() => false)))).indexOf(true)]; };
const wide = async f => { const size = page.viewportSize(); await page.setViewportSize({ width: 1440, height: 900 }); try { await f(); } finally { await page.setViewportSize(size); } };

ui('window: the Wall has a card for every session, answered from the card, and chimes when one starts to wait', () => wide(async () => {
  await toWall();
  try {
    assert.equal(await page.locator('.side').isVisible(), false);                         // no sidebar beside it
    const card = id => `.wlcard[data-id="${id}"]`;
    await page.evaluate(() => { window.chimed = 0; window.chime = () => window.chimed++; });
    const perm = await newSession('PERMISSION please'); await pending(perm);
    await page.waitForSelector(`${card(perm)}.wait:has-text("touch probe.txt")`);          // what it wants to run
    const n = (await state()).sessions.filter(s => s.status === 'wait' && !s.done).length;
    await page.waitForFunction(n => document.title === `(${n}) Workwood`, n);
    await page.waitForFunction(() => window.chimed === 1);
    await page.click(`${card(perm)} [data-nact="allow"]`);
    await until(async () => /^RAN/.test(lastText(await idle(perm)) || ''), 'the command to be allowed');
    const deny = await newSession('PERMISSION again'); await pending(deny);
    await page.click(`${card(deny)} [data-nact="deny"]`);
    await until(async () => /^DENIED/.test(lastText(await idle(deny)) || ''), 'the command to be denied');
    assert.deepEqual(await open(), []);                                                    // nothing had to open
    const two = await newSession('ASK me something'); await pending(two);
    await page.click(`${card(two)} .wlb:has-text("Answer")`);                              // questions are answered in the session
    const f = await pane(two); await f.waitForSelector('#qcard:not([hidden])');
    await page.waitForSelector('#wlClk', { state: 'hidden' });                             // the clock makes room
    await f.click('#qcard [data-act=stop]'); await idle(two);
    await page.click(`${card(two)} .hit`); assert.deepEqual(await open(), []);             // its card closes it again
    await page.waitForSelector('#wlClk:not([hidden])');
    for (const id of [perm, deny, two]) await svc.call(`sessions/${id}/done`, {});
    await page.waitForSelector(card(two), { state: 'detached' });
  } finally { await offWall(); }
}));

ui('window: a new session on the Wall starts empty once the one before was sent, its text and its picture gone from every window', () => wide(async () => {
  const ids = [], stored = () => page.evaluate(() => JSON.parse(localStorage.getItem('ww.drafts') || '{}').new);
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
  await toWall();
  try {
    for (const text of ['first from the Wall', 'second from the Wall']) {
      await page.click('[data-wnew]'); const f = await pane('new'); await f.waitForSelector('#input');
      await sleep(500);                                                                      // longer than a draft takes to be saved
      assert.equal(await f.inputValue('#input'), ''); assert.equal(await f.locator('#atts .ath').count(), 0);
      await f.setInputFiles('#filePick', { name: 'shot.png', mimeType: 'image/png', buffer: png }); await f.waitForSelector('#atts .ath');
      await f.fill('#input', text);
      await page.waitForFunction(t => document.querySelector('#input').value === t, text);   // the page around it has the same draft
      await sleep(500);
      await f.click('#send'); await page.waitForFunction(() => WL.panes.length && !WL.panes.some(p => p.id === 'new'));
      const id = (await open()).at(-1); ids.push(id); await idle(id);
      await sleep(500);
      assert.equal(await stored(), undefined); assert.equal(await page.inputValue('#input'), '');
      // leaving the page around it does not bring it back either
      await page.evaluate(() => { fitSend(); saveDrafts(); }); assert.equal(await stored(), undefined);
    }
    // what was written and not sent is still kept, its picture too
    await page.click('[data-wnew]'); let f = await pane('new'); await f.setInputFiles('#filePick', { name: 'shot.png', mimeType: 'image/png', buffer: png }); await f.waitForSelector('#atts .ath');
    await f.fill('#input', 'not sent'); await f.click('#ptools [data-px]'); await page.waitForFunction(() => !WL.panes.some(p => p.id === 'new'));
    await page.click('[data-wnew]'); f = await pane('new'); await f.waitForSelector('#atts .ath'); assert.equal(await f.inputValue('#input'), 'not sent');
    // and emptied by hand, it is gone
    await f.click('#atts [data-rm]'); await f.fill('#input', ''); await sleep(500); assert.equal(await stored(), undefined); assert.equal(await page.inputValue('#input'), '');
  } finally { await offWall(); await page.evaluate(() => { document.querySelector('#input').value = ''; V.att = []; renderAtt(); }); for (const id of ids) await svc.call(`sessions/${id}/delete`, {}); }
}));

ui('window: sessions stand side by side on the Wall; a fourth takes the oldest\'s place, a pinned one stays, and each is worked in where it stands', () => wide(async () => {
  const ids = []; for (const t of ['one', 'two', 'three', 'four', 'five']) { const id = await newSession('wall ' + t); await idle(id); ids.push(id); }
  await toWall();
  try {
    const show = async id => { await page.evaluate(id => wallShow(id), id); return pane(id); };
    for (const id of ids.slice(0, 3)) await show(id);
    assert.deepEqual(await open(), ids.slice(0, 3));
    const boxes = await Promise.all((await page.locator('.wlpane').all()).map(l => l.boundingBox()));
    assert.ok(boxes.every(b => b.width > 390 && b.y === boxes[0].y)); assert.ok(boxes[1].x >= boxes[0].x + boxes[0].width);
    await show(ids[3]); assert.deepEqual(await open(), [ids[3], ids[1], ids[2]]);          // where the oldest stood; the others did not move
    const f1 = await pane(ids[1]); await f1.click('#bMore'); await f1.click('#hmenu [data-h="keep"]'); await f1.waitForSelector('#where .kept');
    await show(ids[4]); assert.deepEqual(await open(), [ids[3], ids[1], ids[4]]);          // the kept one is passed over
    // one large, and back
    await f1.click('#ptools [data-pb]'); await page.waitForSelector('#wlPanes.full .wlpane.big');
    assert.equal(await page.locator('.wlpane:visible').count(), 1);
    await f1.focus('#input'); await page.keyboard.press('Escape'); await page.waitForSelector('#wlPanes:not(.full)');
    for (const full of [true, false]) { await f1.dblclick('#title'); await page.waitForSelector(full ? '#wlPanes.full .wlpane.big' : '#wlPanes:not(.full)'); }   // its header, pressed twice
    // small, its buttons are of one size: Preview (in ⋮ under 440 px), Done, large, close; no pins, no names
    const inBar = f => f.evaluate(() => [...document.querySelectorAll('.head button')].filter(b => b.offsetWidth && b.id !== 'hTile').map(b => [b.id || Object.keys(b.dataset)[0], b.offsetWidth, b.offsetHeight].join(' ')));
    await f1.evaluate(() => setPins(['find'])); const w1 = await f1.evaluate(() => innerWidth);
    assert.deepEqual(await inBar(f1), ['bMore 32 32', ...(w1 >= 440 ? ['bPreview 32 32'] : []), 'bDone 32 32', 'pb 32 32', 'px 32 32']);
    await f1.evaluate(() => setPins([]));
    // a message sent in one is answered there, the page around it hears of it too
    await f1.fill('#input', 'said on the Wall'); await f1.press('#input', 'Enter');
    await f1.waitForSelector('.ai:has-text("Echo: said on the Wall")'); await page.waitForSelector(`.wlcard[data-id="${ids[1]}"]:has-text("Echo: said on the Wall")`);
    // a draft is one draft, wherever the session is open
    const f4 = await pane(ids[4]); await f4.fill('#input', 'half a thought'); await f4.click('#ptools [data-px]');
    await page.waitForFunction(id => !WL.panes.some(p => p.id === id), ids[4]);
    // a new session begins on the Wall and becomes the session in its place
    await page.click('[data-wnew]'); const nw = await pane('new'); await nw.waitForSelector('#newp, #input');
    await nw.fill('#input', 'begun on the Wall'); await nw.click('#send');
    await page.waitForFunction(() => WL.panes.length === 3 && !WL.panes.some(p => p.id === 'new'));
    const born = (await open()).at(-1); ids.push(born); await idle(born);
    // a narrower window has room for fewer; the one you are in stays
    await page.setViewportSize({ width: 900, height: 700 }); await page.waitForFunction(() => WL.panes.length === 2); assert.ok((await open()).includes(born));
    await page.setViewportSize({ width: 1440, height: 900 });
    // Home and back: the same sessions stand there
    const was = await open(); await page.click('#wlTop [data-whome]'); await page.waitForSelector('#wall', { state: 'hidden' }); assert.equal(await page.locator('iframe[title="Session"]').count(), 0);
    await toWall(); assert.deepEqual(await open(), was);
    await page.evaluate(() => { for (const p of [...WL.panes]) wallDrop(p.id); }); await page.click('#wlTop [data-whome]');
    await page.evaluate(id => openSession(id), ids[4]); await page.waitForFunction(() => document.getElementById('input').value === 'half a thought');
    await page.fill('#input', '');
  } finally { await page.click('#newBtn'); await toWall(); await offWall(); for (const id of ids) await svc.call(`sessions/${id}/delete`, {}); }
}));

ui('window: a card dragged up opens its session where it is dropped, a pane is moved by its header, and the open ones lead the row in the same order', () => wide(async () => {
  const ids = []; for (const t of ['a', 'b', 'c', 'd']) { const id = await newSession('order ' + t); await idle(id); ids.push(id); }
  const [a, b, c, d] = ids, m = page.mouse;
  const row = () => page.evaluate(() => [...document.querySelectorAll('#wlDock .wlcard[data-id]')].map(e => e.dataset.id));
  const mid = async (sel, dy) => { const r = await page.locator(sel).boundingBox(); return [r.x + r.width / 2, dy == null ? r.y + r.height / 2 : r.y + dy]; };
  const card = id => mid(`#wlDock .wlcard[data-id="${id}"]`), head = id => page.evaluate(id => { const r = wallPane(id).el.getBoundingClientRect(); return [r.x + 60, r.y + 8]; }, id);
  const still = () => page.waitForFunction(() => !document.querySelector('#wlSlot') && document.querySelector('#wall').getAnimations({ subtree: true }).every(x => x.playState !== 'running' || x instanceof CSSAnimation && x.effect.getTiming().iterations === Infinity));
  const lift = async (from, to) => { await still(); await m.move(...from); await m.down(); await m.move(from[0] + 10, from[1] - 3); await m.move(...to, { steps: 6 }); };
  const both = async want => { await still(); assert.deepEqual(await open(), want); assert.deepEqual((await row()).slice(0, want.length), want); };
  await toWall();
  try {
    const [first, last] = await page.evaluate(() => { const r = document.getElementById('wlPanes').getBoundingClientRect(); return [[r.x + 80, r.y + 300], [r.right - 80, r.y + 300]]; });
    const before = await row();
    await lift(await card(a), first); await page.waitForSelector('#wlSlot:has-text("Opens here")'); await m.up(); await both([a]); await pane(a);
    await lift(await card(b), first); await m.up(); await both([b, a]); await pane(b);     // before the one that stood there
    for (const th of ['dark', 'light']) assert.notEqual(await page.evaluate(([id, th]) => { const r = document.documentElement, was = r.dataset.theme; r.dataset.theme = th; const v = getComputedStyle(document.querySelector(`#wlDock .wlcard[data-id="${id}"]`)).boxShadow; r.dataset.theme = was; return v; }, [a, th]), 'none');   // an open one is ringed, in both themes
    // the frame shows where, the others make room at once; Esc leaves all as it was
    await lift(await card(c), [720, 300]); await page.waitForSelector('#wlSlot'); assert.deepEqual((await row()).slice(0, 3), [b, c, a]);
    assert.ok(await page.evaluate(() => { const w = [...document.getElementById('wlPanes').children].map(e => e.getBoundingClientRect().width); return w.length === 3 && Math.max(...w) - Math.min(...w) < 2; }));
    await page.keyboard.press('Escape'); await m.up(); await both([b, a]);
    await lift(await card(c), last); await m.up(); await both([b, a, c]); await pane(c);
    // by its header; the page in it is not loaded again
    await (await pane(b)).evaluate(() => { window.kept = 1; });
    await lift(await head(b), last); await page.waitForSelector('#wlSlot:has-text("Moves here")'); await m.up(); await both([a, c, b]);
    assert.equal(await (await pane(b)).evaluate(() => window.kept), 1);
    await lift(await head(a), last); await page.keyboard.press('Escape'); await m.up(); await both([a, c, b]);
    // in the row: the windows follow
    await lift(await card(b), await card(a)); await m.up(); await both([b, a, c]);
    // a full Wall: it takes the place of the one it is dropped on, also when another is older
    await lift(await card(d), last); await page.waitForSelector('#wlSlot.rep:has-text("Takes the place of order c")'); await m.up(); await both([b, a, d]); await pane(d);
    // dropped outside, nothing changes; closed, a card is back in its own place
    await lift(await card(b), [700, 4]); await m.up(); await both([b, a, d]);
    await page.click(`#wlDock .wlcard[data-id="${b}"] .hit`); await both([a, d]);
    // the second click of a double click is not for the card that came in its place
    await still(); const [x, y] = await card(c); await m.dblclick(x, y); await both([a, d, c]);
    // the order is kept
    await page.evaluate(() => setHome('pick')); await toWall(); await both([a, d, c]);
    // Close all shows the background; Undo puts them back as they stood; a draft being typed is kept
    await (await pane(d)).fill('#input', 'half a thought'); await page.evaluate(id => { WL.pins.add(id); renderWall(); }, a);
    await page.click('[data-wnone]'); await both([]); assert.deepEqual(await row(), before); assert.equal(await page.locator('[data-wnone]').count(), 0);
    await page.click('#wlSay button'); await both([a, d, c]); assert.deepEqual(await page.evaluate(() => [...WL.pins]), [a]);
    const fd = await pane(d); await fd.waitForFunction(() => document.getElementById('input').value === 'half a thought'); await fd.fill('#input', '');
    await page.click('[data-wnone]'); await both([]);
  } finally { await m.up(); await page.click('#newBtn', { timeout: 500 }).catch(() => {}); await toWall(); await offWall(); for (const id of ids) await svc.call(`sessions/${id}/delete`, {}); }
}));

ui('window: news about no session is on Home with its buttons, and marks Home on the Wall until it was seen there; where sessions run is chosen in Settings', () => wide(async () => {
  const pip = () => page.evaluate(() => { wallTop(); const e = document.querySelector('#wlTop .wpip'); return e && (e.classList.contains('need') ? 'need' : 'news'); });
  await page.evaluate(() => { localStorage.removeItem('ww.homeSeen'); NEWS.clear(); window.was = [updView, ccView, window.workwood, updAct]; updView = () => null; ccView = () => null; });
  await toWall();
  try {
    assert.equal(await pip(), null);
    await page.evaluate(() => { updView = () => ({ k: 'ready', t: 'Update ready', d: '2 new changes' }); renderWall(); });
    assert.equal(await pip(), 'news'); assert.match(await page.locator('#wlTop [data-whome]').getAttribute('data-tip-d'), /Update ready/);
    await page.click('#wlTop [data-whome]');
    await page.waitForSelector('#dash .h-news .hr:has-text("Update ready") [data-u="go"]'); assert.equal(await page.locator('#dash .h-news .hr').count(), 1);
    await toWall(); assert.equal(await pip(), null);                                       // seen; the news itself is still on Home
    // a session waiting on the other side is on no card here: it is news, and it is again after nobody waited
    const other = wait => page.evaluate(wait => { ENV.list = [{ id: 'windows', label: 'Windows' }, { id: 'wsl', label: 'WSL', detail: 'Ubuntu' }]; ENV.cur = 'windows'; ENV.st = { wsl: { wait, work: 0 } }; }, wait);
    await other(2); assert.equal(await pip(), 'need');
    await page.click('#wlTop [data-whome]'); await page.waitForSelector('#dash .h-news .need:has-text("2 sessions in WSL need you")');
    await page.evaluate(() => { window.went = null; window.workwood = { ...window.workwood, setEnv: id => { window.went = id; } }; });
    await page.click('#dash .h-news [data-env="wsl"]'); assert.equal(await page.evaluate(() => window.went), 'wsl');
    await toWall(); assert.equal(await pip(), null); await other(0); assert.equal(await pip(), null); await other(1); assert.equal(await pip(), 'need');
    assert.equal(await page.evaluate(() => { const p = A.profiles[0], was = p.lapsed; p.lapsed = true; const n = homeNews()[0]; p.lapsed = was; return n.t; }), await page.evaluate(() => A.profiles[0].name + ' is signed out'));
    // the switch is a setting now
    await page.evaluate(() => openSettings(0)); await page.waitForSelector('#spage .srow:has-text("Where sessions run") [data-env="windows"].on'); assert.match(await page.locator('[data-envsay]').innerText(), /WSL: 1 waiting for you/);
    await page.evaluate(() => { window.went = null; }); await page.click('#spage [data-env="wsl"]'); assert.equal(await page.evaluate(() => window.went), 'wsl'); await page.keyboard.press('Escape');
    // a session that waits marks no Home; when its card is under "+N", that card stands out
    await other(0); await page.setViewportSize({ width: 700, height: 800 });
    const id = await newSession('PERMISSION hidden'), ask = await pending(id);
    await page.evaluate(id => { WL.row = [...WL.row.filter(x => x !== id), id]; renderWall(); }, id);
    await page.waitForSelector('#wlDock .mor.am:has-text("need")'); assert.equal(await pip(), null);
    await svc.call(`sessions/${id}/answer`, { requestId: ask.id, action: 'deny' }); await idle(id); await svc.call(`sessions/${id}/delete`, {});
  } finally { await page.evaluate(() => { [updView, ccView, window.workwood, updAct] = window.was; ENV.list = []; ENV.st = {}; closeSettings(); localStorage.removeItem('ww.homeSeen'); render(); }); await page.setViewportSize({ width: 1440, height: 900 }); await toWall(); await offWall(); }
}));

ui('window: nine dots say what a session does: they go on where they were when a list is drawn anew, and end in a square or a tick', async () => {
  const put = st => page.evaluate(st => { let d = document.getElementById('dotsT'); if (!d) { d = document.createElement('div'); d.id = 'dotsT'; document.body.append(d); } d.innerHTML = dots(st, 'test'); }, st);
  const at = () => page.evaluate(() => { const w = Dots.players.get('test').w; return { rest: w.rest, kind: w.kind, dots: w.to.length, end: JSON.stringify([...w.to].sort()) }; });
  const shape = k => page.evaluate(k => JSON.stringify([...Dots.shapes[k]].sort()), k);
  try {
    await put('work'); assert.equal((await at()).kind, 'work');
    await put('wait'); await page.waitForTimeout(60); await put('wait');   // drawn anew mid-way: the same player
    assert.equal((await at()).rest, false);
    await page.waitForFunction(() => { const w = Dots.players.get('test').w; return w.rest && w.kind === 'wait'; });
    assert.equal((await at()).end, await shape('wait')); assert.equal((await at()).dots, 9);
    await put('done'); await page.waitForFunction(() => { const w = Dots.players.get('test').w; return w.rest && w.kind === 'done'; });
    assert.equal((await at()).end, await shape('done'));
    // the tick and the square are kept for what they mean
    assert.deepEqual(await page.evaluate(() => Object.keys(Dots.shapes).filter(k => k !== 'wait' && k !== 'done')), ['columns', 'play', 'clover', 'slant', 'stairs']);
    // with less motion asked for, the shapes stand still
    await page.emulateMedia({ reducedMotion: 'reduce' }); await put('work'); await page.waitForTimeout(300);
    assert.deepEqual(await page.evaluate(() => { const w = [...Dots.live].find(e => e.getAttribute('k') === 'test').w; return [w.rest, w.s]; }), [true, 0]);
    assert.equal(await page.locator('#boot').count(), 0);
  } finally { await page.emulateMedia({ reducedMotion: null }); await page.evaluate(() => document.getElementById('dotsT')?.remove()); }
});

ui('window: the sidebar has Home and the Wall side by side, and a foot whose buttons are as tall as each other', async () => {
  await page.click('#newSess'); const box = q => page.locator(q).boundingBox(), h = await box('#newBtn'), w = await box('#wallBtn');
  assert.ok(h.y === w.y && Math.abs(h.width - w.width) < 1 && w.x >= h.x + h.width);
  assert.ok(await page.evaluate(() => ['newBtn', 'wallBtn'].every(i => { const x = document.querySelector('#' + i + ' span'); return x.scrollWidth <= x.clientWidth; })), 'both names fit');
  await page.waitForSelector('#fLim:not([hidden])');                                    // the profile's limits have come
  const [mid, tall] = await page.evaluate(() => { document.getElementById('pcb').hidden = false;          // in one go: the page's next redraw hides it again
    const b = ['fLim', 'pcb', 'bGear'].map(i => document.getElementById(i).getBoundingClientRect()); return [b.map(r => r.y + r.height / 2), b.map(r => r.height)]; });
  assert.deepEqual(tall, [44, 44, 44]); assert.equal(new Set(mid).size, 1);
  const foot = await box('.side-foot'), end = page.viewportSize().height; assert.ok(Math.abs((foot.y + end) / 2 - mid[0]) <= 1, 'in the middle, between the line and the window\'s edge');
  await page.click('#wallBtn'); await page.waitForSelector('#wall:not([hidden])'); await page.click('#wlTop [data-whome]'); await page.waitForSelector('#wall', { state: 'hidden' });
  await page.click('#bServers'); await page.waitForSelector('#srvpg:not([hidden])'); await page.click('#wallBtn'); await page.waitForSelector('#wall:not([hidden])');   // from the Servers page too
  await page.click('#wlTop [data-whome]'); await page.waitForSelector('#wall', { state: 'hidden' }); assert.equal(await page.locator('#srvpg').isVisible(), false);
});

ui('window: with no title bar, the top row moves the window and nothing pressed lies under the system\'s own buttons', async () => {
  const p = await browser.newPage({ viewport: { width: 1400, height: 880 } }); p.setDefaultTimeout(8000);
  try {
    await p.addInitScript(() => { localStorage.setItem('ww.day', '2026-08-01'); window.told = []; window.workwood = { bar: { on: 'win32', dark: d => window.told.push(d) } }; });   // what shell/preload.cjs gives the page
    await p.goto(svc.address); await p.waitForSelector('#dash .hcd');
    await p.evaluate(() => document.documentElement.style.setProperty('--wb', '138px'));                 // the buttons' width, which Windows says
    const under = () => p.evaluate(() => { const out = new Set();                                         // what a press there would reach
      for (let x = innerWidth - 136; x < innerWidth; x += 6) for (let y = 2; y < 50; y += 6) { const e = document.elementFromPoint(x, y)?.closest('button,a,input,textarea'); if (e) out.add(e.id || e.className); } return [...out]; });
    const region = q => p.evaluate(q => getComputedStyle(document.querySelector(q)).getPropertyValue('-webkit-app-region') || getComputedStyle(document.querySelector(q)).getPropertyValue('app-region'), q);
    const spot = q => p.locator(q).boundingBox();
    for (const size of [{ width: 1400, height: 880 }, { width: 900, height: 600 }]) {
      await p.setViewportSize(size);
      await p.click('#newBtn'); await p.waitForSelector('#dash .hcd'); assert.deepEqual(await under(), [], 'Home'); assert.equal(await p.evaluate(() => document.getElementById('scroll').scrollTop), 0, 'Home opens at its top');
      await p.click('#hGear'); await p.waitForSelector('#dlg'); assert.deepEqual(await under(), [], 'Settings'); await p.keyboard.press('Escape'); await p.waitForSelector('#sdim', { state: 'hidden' });
      await p.click('#hFind'); await p.waitForSelector('#fdim:not([hidden])'); await p.keyboard.press('Escape');
      const home = await spot('.side .hsw'); await p.click('#wallBtn'); await p.waitForSelector('#wall:not([hidden])'); assert.deepEqual(await under(), [], 'the Wall');
      if (size.width > 1000) { const wall = await spot('#wlTop .hsw'); assert.ok(Math.abs(wall.x - home.x) <= 1 && Math.abs(wall.y - home.y) <= 1, 'the switch stays where it is'); }
      await p.click('#wlTop [data-whome]'); await p.waitForSelector('#wall', { state: 'hidden' });
      await p.click('#newSess'); assert.deepEqual(await under(), [], 'New session');
      await p.evaluate(id => openSession(id), sb.sessions.alphaLive); await p.waitForSelector('#bMore:not([hidden])'); assert.deepEqual(await under(), [], 'a session');
      const t = await spot('.htt'), m = await spot('#bMore'); assert.ok(m.x - t.x - t.width >= 0 && m.x - t.x - t.width < 12, '⋮ right after the title');
      await p.click('#bServers'); await p.waitForSelector('#srvpg:not([hidden])'); assert.deepEqual(await under(), [], 'Servers');
    }
    assert.equal(await region('#grab'), 'drag'); assert.equal(await region('#bMore'), 'no-drag');
    assert.equal(await p.evaluate(() => told.at(-1)), true); await p.evaluate(() => setTheme('light')); assert.equal(await p.evaluate(() => told.at(-1)), false);
    await p.click('#newBtn'); await p.waitForFunction(() => told.at(-1) === true);                       // Nebula, behind Home, is dark in the light theme too
    assert.equal(await page.locator('#grab').isVisible(), false);                                       // a browser has its own
  } finally { await p.evaluate(() => { setTheme('dark'); localStorage.removeItem('ww.home'); }).catch(() => {}); await p.close(); }
});

ui('window: the session header: the project under the title, pins first in ⋮ and in the header when the title fits, Preview last to fold', async () => {
  const id = await newSession('for the header'); await idle(id); const size = page.viewportSize();
  try {
    await page.evaluate(id => openSession(id), id); await page.waitForSelector('#where .pn:text-is("alpha")');
    const bar = () => page.evaluate(() => [...document.querySelectorAll('#tools button')].filter(b => b.offsetWidth).sort((a, b) => a.getBoundingClientRect().x - b.getBoundingClientRect().x).map(b => b.id)), rows = () => page.locator('#hmenu [data-h]').evaluateAll(l => l.map(b => b.dataset.h));
    const long = async t => { await svc.call(`sessions/${id}/rename`, { title: t }); await page.waitForFunction(t => document.querySelector('#title').textContent === t, t); };
    await page.setViewportSize({ width: 1400, height: 880 }); await long('Short');
    assert.deepEqual(await bar(), ['bPreview', 'bDone']); const at = await page.locator('#bPreview').boundingBox();
    await page.click('#bMore'); for (const k of ['find', 'code', 'outline', 'oterm']) await page.click(`#hmenu [data-hpin="${k}"]`);
    assert.deepEqual((await rows()).slice(0, 4), ['find', 'code', 'outline', 'oterm']);                       // first in the menu, in the order pinned
    assert.deepEqual(await bar(), ['bCFind', 'bCode', 'bOutline', 'bPreview', 'bDone']);                      // three at most
    assert.equal((await page.locator('#bPreview').boundingBox()).x, at.x, 'Preview did not move');
    await page.dragAndDrop('#hmenu [data-h="oterm"]', '#hmenu [data-h="find"]');
    await page.waitForFunction(() => JSON.parse(localStorage.getItem('ww.pins')).join() === 'oterm,find,code,outline'); assert.deepEqual(await bar(), ['bOTerm', 'bCFind', 'bCode', 'bPreview', 'bDone']);
    await page.keyboard.press('Escape');
    // a title that needs the room: the pins go first, from the last; then the names, then Preview, which is then in ⋮
    const fits = () => page.evaluate(() => { const t = document.querySelector('#title'); return t.scrollWidth <= t.clientWidth; }), words = n => 'word '.repeat(n).trim(), seen = [];
    await page.setViewportSize({ width: 900, height: 600 });
    for (const n of [2, 6, 8, 10, 12, 14, 24]) { await long(words(n)); const b = await bar(), names = await page.locator('#pvN').isVisible(); seen.push({ pins: b.filter(x => !['bPreview', 'bDone'].includes(x)).length, names, pv: b.includes('bPreview') });
      if (seen.at(-1).pins) assert.equal(await fits(), true, 'pins only beside a whole title'); }
    for (let i = 1; i < seen.length; i++) assert.ok(seen[i].pins <= seen[i - 1].pins && seen[i].names <= seen[i - 1].names && seen[i].pv <= seen[i - 1].pv, JSON.stringify(seen));
    assert.deepEqual(seen.at(-1), { pins: 0, names: false, pv: false }); assert.ok(seen.every(x => !x.pins || x.names)); assert.ok(seen.every(x => x.pv || !x.names));
    await page.click('#bMore'); assert.equal((await rows())[0], 'preview'); await page.keyboard.press('Escape');
  } finally { await page.evaluate(() => { setPins([]); closePops(); }); await page.setViewportSize(size); }
});

ui('window: a new session in a short window: the projects scroll under the question and the message box, which stay', async () => {
  const size = page.viewportSize(), dirs = [...Array(12)].map((_, i) => path.join(path.dirname(sb.projects.alpha), 'many-' + i)), known = n => page.waitForFunction(n => A.projects.filter(p => p.name.startsWith('many-')).length === n, n, { timeout: 15000 });
  for (const d of dirs) fs.mkdirSync(d);
  await page.setViewportSize({ width: 900, height: 480 });
  try {
    await page.click('#newSess'); await page.waitForSelector('#npT button');
    await known(12); await page.fill('#npQ', 'many'); await page.waitForFunction(() => document.querySelectorAll('#npT button').length > 8);
    const at = () => page.evaluate(() => ['hello', 'box', 'npQ'].map(i => Math.round(document.getElementById(i).getBoundingClientRect().top))), was = await at();
    await page.hover('#npT button >> nth=0'); await page.mouse.wheel(0, 2000); await page.waitForFunction(() => document.getElementById('npT').scrollTop > 0);
    await page.mouse.wheel(0, 2000); await sleep(200);
    assert.deepEqual(await at(), was); assert.ok(was[0] > 0); assert.equal(await page.evaluate(() => document.getElementById('conv').scrollTop), 0);
    const last = await page.locator('#npT button').last().boundingBox(); assert.ok(last.y + last.height <= 480, 'the last one can be reached');
  } finally { for (const d of dirs) fs.rmdirSync(d); await known(0); await page.setViewportSize(size); await page.click('#newBtn'); }
});

ui('window: a session\'s colour shows in the sidebar, its header, your messages and on the Wall; the tile changes it and the name', () => wide(async () => {
  const ids = []; for (const t of ['one', 'two']) { const id = await newSession('colour ' + t); await idle(id); ids.push(id); }
  const [id, two] = ids, col = async id => (await state()).sessions.find(s => s.id === id).color, bg = async (f, sel) => {   // an element redrawn just as it was found has no colour: look again
    for (let i = 0; ; i++) { const c = await f.locator(sel).first().evaluate(e => getComputedStyle(e).backgroundColor); if (c || i > 9) return c; await sleep(50); } };
  try {
    await page.click(`.sess[data-id="${id}"]`); await page.waitForSelector('.me:has-text("colour one")');
    await page.waitForSelector('#main[data-col="project"]'); const plain = await bg(page, '.me'), head = await bg(page, '.head'), letter = await bg(page, '#hTile .tile'), line = (f, sel, k, at) => f.locator(sel).first().evaluate((e, [k, at]) => getComputedStyle(e, at)[k], [k, at]);
    assert.equal(await line(page, '.head', 'borderBottomWidth'), '2px'); assert.notEqual(await line(page, '.me', 'borderTopColor'), 'rgba(0, 0, 0, 0)');   // lines, no fill assert.equal(await page.locator(`.sess[data-id="${id}"] .cm`).count(), 0);   // its project's, with no mark of its own
    // the sidebar's menu
    await page.click(`.sess[data-id="${id}"]`, { button: 'right' }); await page.click('#smenu [data-setcol="teal"]');
    await page.waitForSelector(`.sess[data-id="${id}"] .cm[data-col="teal"]`); await page.waitForSelector('#main[data-col="teal"]'); assert.equal(await bg(page, '#hTile .tile'), letter);   // the letter keeps its project's
    await until(async () => await col(id) === 'teal', 'the colour to be saved');
    assert.notEqual(await bg(page, '.me'), plain); assert.notEqual(await bg(page, '.head'), head);
    // the tile in the header: a colour shows at once and the box stays; Enter keeps the name, Escape does not
    await page.click('#hTile'); await page.click('#ncol [data-setcol="rose"]'); await page.waitForSelector('#main[data-col="rose"]');
    assert.equal(await page.locator('#ncol [data-setcol].on').getAttribute('data-setcol'), 'rose');
    await page.fill('#ncIn', 'Rosy session'); await page.press('#ncIn', 'Enter'); await page.waitForSelector('#ncol', { state: 'hidden' });
    await until(async () => (await listed(id)).title === 'Rosy session', 'the name'); assert.equal(await page.locator('#title').innerText(), 'Rosy session');
    await page.click('#hTile'); await page.fill('#ncIn', 'never mind'); await page.keyboard.press('Escape'); await page.waitForSelector('#ncol', { state: 'hidden' });
    assert.equal(await page.locator('#title').innerText(), 'Rosy session');
    // the Wall: the card and the pane together, and a right click on a card
    await toWall(); await page.evaluate(ids => ids.forEach(i => wallShow(i)), ids); const f = await pane(id); await f.waitForSelector('#main[data-col="rose"]');
    const card = `.wlcard[data-id="${id}"]`; assert.match(await line(page, card, 'backgroundImage'), /8px/); assert.equal(await bg(page, card + ' .tile'), letter);   // a band, and the letter as it was
    await page.click(card, { button: 'right' }); await page.click('#ncol [data-setcol="sky"]'); await page.waitForSelector(card + '[data-col="sky"]'); await f.waitForSelector('#main[data-col="sky"]');
    await page.keyboard.press('Escape');
    await f.click('#hTile'); await f.click('#ncol [data-setcol=""]'); await page.waitForSelector(card + '[data-col="project"]'); await f.waitForSelector('#main[data-col="project"]'); assert.equal(await line(page, card, 'backgroundImage'), 'none'); assert.equal(await line(page, card, 'borderTopWidth', '::after'), '1px'); assert.equal(await bg(f, '.head'), head); await until(async () => await col(id) === '', 'none');
    if (process.env.SHOT) { await f.click('#ncol [data-setcol="rose"]'); await f.click('#hTile'); await page.waitForSelector(card + '[data-col="rose"]'); await page.mouse.move(5, 5); for (const t of ['light', 'dark']) { for (const x of page.frames()) await x.evaluate(t => { document.documentElement.dataset.theme = t; }, t); await sleep(300); await page.screenshot({ path: process.env.SHOT + t + '.png' }); } }
    // nothing of it on Home
    await page.evaluate(() => { for (const p of [...WL.panes]) wallDrop(p.id); }); await page.click('#wlTop [data-whome]'); assert.equal(await page.locator('#main[data-col]').count(), 0);
  } finally { await page.click('#newBtn'); await toWall(); await offWall(); for (const id of ids) await svc.call(`sessions/${id}/delete`, {}); }
}));

ui('window: the Wall\'s scenes: chosen in place, still when asked, the star chart\'s dial and pages, and a game in the pond', () => wide(async () => {
  await toWall();
  try {
    assert.equal(await page.evaluate(() => Scenes.kind), 'neb');
    // the nebula's sky is as dark in the light theme as in the dark one; the star chart is parchment there
    const sky = await page.evaluate(async () => { const was = themePref(), r = {};
      for (const [t, k] of [['light', 'neb'], ['light', 'sky'], ['light', 'silk'], ['dark', 'sky']]) { setTheme(t); const d = (await new Promise(r => Scenes.thumb(k, r))).getContext('2d').getImageData(0, 0, 300, 164).data; let n = 0; for (let i = 0; i < d.length; i += 4) n += (d[i] + d[i + 1] + d[i + 2]) / 3; r[t + k] = n / (d.length / 4); }
      setTheme(was); return r; });
    assert.ok(sky.lightneb < 90 && sky.darksky < 90 && sky.lightsky > 150 && sky.lightsilk > 180, JSON.stringify(sky));
    await page.click('[data-wlook]');
    for (const t of ['light', 'dark']) { await page.click(`#wlOver [data-th="${t}"]`); await page.waitForSelector(`html[data-theme="${t}"] #wlOver [data-th="${t}"].on`); }   // light or dark, in the picker too
    await page.click('#wlOver [data-look="sky"]'); await page.waitForFunction(() => Scenes.kind === 'sky'); await page.keyboard.press('Escape');
    await page.waitForSelector('.wllk', { state: 'detached' });
    // the dial makes the chart parchment in the dark theme too, and back
    await page.waitForSelector('#wall[data-ink="night"]'); await page.focus('.ch-strip'); await page.keyboard.press('ArrowLeft'); await page.waitForSelector('#wall[data-ink="paper"]');
    assert.equal(await page.evaluate(() => localStorage.getItem('ww.chart')), 'paper'); await page.keyboard.press('ArrowRight'); await page.waitForSelector('#wall[data-ink="night"]');
    // a project's page: its sessions, one of them opens; Esc is the whole sky again
    const G = await page.evaluate(() => { const s = Scenes.sessions[0]; return { p: s.p, n: Scenes.sessions.filter(x => x.p === s.p).length, at: Scenes.sc.where(s.sid) }; });
    const spot = await page.evaluate(([x, y]) => { for (let r = 30; r < 90; r += 6) for (let a = 0; a < 6.3; a += .4) { const q = [x + Math.cos(a) * r, y + Math.sin(a) * r]; Scenes.sc.hand('move', ...q); if (Scenes.sc.cursor() === 'pt' && !Scenes.sc.at(...q)) return q; } }, G.at);
    await page.mouse.click(...spot); await page.waitForSelector('.ch-folio.on'); assert.equal(await page.locator('.ch-folio li').count(), await page.evaluate(() => Scenes.sessions.filter(s => s.p === document.querySelector('.ch-folio h2').textContent).length));
    await page.keyboard.press('Escape'); await page.waitForSelector('.ch-folio:not(.on)', { state: 'attached' });
    // the pond's game: played, ended with Esc, scored
    await page.click('[data-wlook]'); await page.click('#wlOver [data-look="pond"]'); await page.waitForFunction(() => Scenes.kind === 'pond'); await page.keyboard.press('Escape');
    await page.click('[data-wgame]'); await page.click('[data-wbegin]'); await page.waitForFunction(() => Scenes.sc.playing()); await page.waitForSelector('#wlScore');
    await page.keyboard.press('Escape'); await page.waitForFunction(() => !Scenes.sc.playing()); await page.waitForSelector('.wlgame .pts');
    await page.keyboard.press('Escape'); await page.waitForSelector('.wlgame', { state: 'detached' });
    // Motion off: the picture stands still
    await page.click('[data-wlook]'); await page.click('[data-wmotion]'); await page.mouse.move(700, 500); await page.waitForTimeout(200);
    const shot = () => page.evaluate(() => document.getElementById('wlCv').toDataURL()); const a = await shot(); await page.waitForTimeout(300); assert.equal(await shot() === a, true);
    await page.click('[data-wmotion]');
  } finally { await page.evaluate(() => localStorage.removeItem('ww.motion')); await offWall(); }
}));

// The puzzle on the chart, drawn star by star along a way that takes every line once.
const starWay = () => page.evaluate(() => { const z = Scenes.sc.puzzle, d = z.P.map((_, i) => z.E.filter(e => e.includes(i)).length), go = (c, l, o) => { if (!l.length) return o;
  for (const e of l) if (e.includes(c)) { const n = e[0] === c ? e[1] : e[0], r = go(n, l.filter(q => q !== e), [...o, n]); if (r) return r; } return null; };
  const s = Math.max(0, d.findIndex(v => v % 2)); return go(s, z.E, [s]); });
const starAt = n => page.evaluate(n => Scenes.sc.star(n), n);

ui('window: the constellations: found by drawing every line once, kept, and the next one comes the day after', () => wide(async () => {
  await toWall();
  try {
    await page.evaluate(() => setLook('sky')); await page.waitForFunction(() => Scenes.kind === 'sky');
    // the wheel turns with the pointer, and the chart stays in view while it does
    { const c = await page.evaluate(() => Scenes.sc.middle()), where = () => page.evaluate(() => Scenes.sc.where(Scenes.sessions[0].sid)), was = await where();
      await page.mouse.move(c[0] + 20, c[1] - 150); await page.mouse.down(); await page.mouse.move(c[0] + 150, c[1] - 60, { steps: 8 }); assert.equal(await page.locator('#wlCv').isVisible(), true); await page.mouse.up();
      const now = await where(); assert.ok(Math.hypot(now[0] - was[0], now[1] - was[1]) > 30); }
    const mid = await page.evaluate(() => Scenes.sc.middle()); await page.mouse.move(...mid); await page.waitForSelector('.skc.sky .on:has-text("Tonight’s constellation")'); await page.mouse.click(...mid);
    await page.waitForSelector('.ch-play.on'); const way = await starWay(), first = await page.evaluate(() => Scenes.sc.puzzle.k), len = () => page.evaluate(() => Scenes.sc.puzzle.used.length);
    // a line is taken back with Ctrl+Z, a right click or the button; what is drawn is there again after leaving
    await page.mouse.click(...await starAt(way[0])); await page.mouse.click(...await starAt(way[1])); assert.equal(await len(), 1);
    await page.keyboard.press('Control+z'); assert.equal(await len(), 0);
    await page.mouse.click(...await starAt(way[1])); assert.equal(await len(), 1); await page.mouse.click(...mid, { button: 'right' }); assert.equal(await len(), 0);
    await page.mouse.click(...await starAt(way[1])); await page.keyboard.press('Escape'); await page.waitForSelector('.ch-play:not(.on)', { state: 'attached' }); assert.equal(await page.evaluate(() => Stars.own.length), 0);
    await page.evaluate(() => Scenes.sc.play()); assert.equal(await len(), 1);
    // drawn with the button held too, resting a moment on each star
    await page.click('.ch-play [data-p="over"]'); await page.mouse.move(...await starAt(way[0])); await page.mouse.down();
    for (const n of way.slice(1, 3)) { await page.mouse.move(...await starAt(n), { steps: 8 }); await page.waitForTimeout(260); } await page.mouse.up(); assert.equal(await len(), 2);
    // any two stars can be joined: a wrong drawing with no line left finds nothing
    await page.click('.ch-play [data-p="over"]'); assert.equal(await len(), 0);
    const wrong = await page.evaluate(() => { const z = Scenes.sc.puzzle, N = z.P.length, has = (l, a, b) => l.some(e => e.includes(a) && e.includes(b)), go = o => { if (o.length > z.E.length) return o;
      const c = o.at(-1), done = o.slice(1).map((b, i) => [o[i], b]); for (let n = 0; n < N; n++) if (n !== c && !has(done, c, n) && (o.length > 1 || !has(z.E, c, n))) { const r = go([...o, n]); if (r) return r; } return null; }; for (let i = 0; i < N; i++) { const r = go([i]); if (r) return r; } });
    for (const n of wrong) await page.mouse.click(...await starAt(n)); await page.waitForSelector('.ch-play .stuck'); assert.equal(await page.evaluate(() => Stars.own.length), 0);
    await page.click('.ch-play [data-p="over"]');
    for (const n of way) await page.mouse.click(...await starAt(n));
    await page.waitForSelector('.ch-play h2'); assert.deepEqual(await page.evaluate(() => Stars.own), [first]);
    await page.click('.ch-play .go'); await page.waitForSelector('.ch-play:not(.on)', { state: 'attached' });
    assert.equal(await page.evaluate(() => Stars.tonight()), null); assert.equal(await page.evaluate(() => { const o = JSON.parse(localStorage.getItem('ww.stars')); o.last--; localStorage.setItem('ww.stars', JSON.stringify(o)); Stars.read(); return !!Stars.tonight() && Stars.tonight().k !== o.own[0]; }), true);
    // the first part of Aries is gold, and can be put away
    await page.waitForSelector('.ch-gilt[aria-pressed="true"]'); await page.click('.ch-gilt'); await page.waitForSelector('.ch-gilt[aria-pressed="false"]'); assert.equal(await page.evaluate(() => Stars.total()), 1);
    // every puzzle can be drawn: in one stroke, and none of its stars is left out
    assert.deepEqual(await page.evaluate(() => [...Stars.REAL, ...Stars.INV].filter(o => { const d = o.p.map((_, i) => o.e.filter(e => e.includes(i)).length), seen = new Set([0]); for (let i = 0; i < o.p.length; i++) for (const [a, b] of o.e) if (seen.has(a) || seen.has(b)) { seen.add(a); seen.add(b); }
      return d.some(n => !n) || d.filter(n => n % 2).length > 2 || seen.size !== o.p.length || !o.q || !o.n; }).map(o => o.k)), []);
  } finally { await offWall(); }
}));

ui('window: the star chart and the nebula are painted off to the side: they put themselves together once, are there at once when you come back, and need no worker', () => wide(async () => {
  await toWall();
  const full = async k => { await page.waitForFunction(k => Scenes.kind === k, k); await page.evaluate(() => Scenes.sc.ready); };
  try {
    for (const k of ['sky', 'neb']) {
      await page.evaluate(k => { setLook('silk'); window.Chart.forget(); window.Nebula.forget(); window.asked = []; window.run0 ||= Painter.run; Painter.run = (what, ...a) => { asked.push(what); return run0(what, ...a); }; setLook(k); }, k);
      // the sessions can be opened before anything is painted
      assert.ok(await page.evaluate(() => { const c = $('wlCv').getBoundingClientRect(); for (let y = 60; y < c.height - 130; y += 4) for (let x = 10; x < c.width; x += 4) if (Scenes.sc.at(x, y)) return true; return false; }));
      await full(k); const what = k === 'sky' ? 'chart' : 'gas'; assert.equal(await page.evaluate(w => asked.filter(a => a === w).length, what), 1);
      await page.evaluate(k => { setLook('silk'); setLook(k); }, k); await full(k); assert.equal(await page.evaluate(w => asked.filter(a => a === w).length, what), 1);   // not painted again
    }
    // Redraw, in the theme's pop-up and in Settings: painted again from nothing, by a worker of its own
    await page.click('[data-wlook]');
    for (const k of ['sky', 'neb']) { await page.evaluate(k => { setLook(k); }, k); await full(k);
      await page.waitForFunction(() => [...document.querySelectorAll('#wlOver [data-lkth]')].every(i => i.dataset.lkth === 'none' || i.firstChild));   // the small pictures are painted too
      const n = await page.evaluate(() => { const n = asked.length; window.sc0 = Scenes.sc; return n; });
      await page.click('#wlOver [data-redraw]'); await page.waitForFunction(() => Scenes.sc && Scenes.sc !== sc0); await full(k); assert.equal(await page.evaluate(([n, w]) => asked.slice(n).filter(a => a === w).length, [n, k === 'sky' ? 'chart' : 'gas']), 1); }
    await page.evaluate(() => setLook('none')); await page.waitForSelector('#wlOver [data-look="none"].on'); assert.equal(await page.locator('#wlOver [data-redraw]').count(), 0);
    await page.evaluate(() => setLook('neb')); await full('neb'); await page.keyboard.press('Escape'); await page.waitForSelector('.wllk', { state: 'detached' });
    await page.click('#wlTop [data-wset]'); await page.evaluate(() => { stab = 4; renderSettings(); window.sc0 = Scenes.sc; }); await page.click('#spage [data-redraw]'); await page.waitForFunction(() => Scenes.sc && Scenes.sc !== sc0); await full('neb');
    await page.keyboard.press('Escape'); await page.waitForSelector('#sdim', { state: 'hidden' });
    // the small pictures of both in Settings are painted, not left blank
    for (const k of ['sky', 'neb']) assert.ok(await page.evaluate(k => new Promise(r => Scenes.thumb(k, c => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let lo = 999, hi = 0; for (let i = 0; i < d.length; i += 4) { const v = d[i] + d[i + 1] + d[i + 2]; lo = Math.min(lo, v); hi = Math.max(hi, v); } r(hi - lo > 200); })), k), k);
    // where there is no worker the window paints it itself
    const bare = await browser.newPage();
    try { await bare.addInitScript(() => { delete window.OffscreenCanvas; }); await bare.goto(page.url()); await bare.waitForSelector('.sess'); await bare.evaluate(() => scenes()); assert.deepEqual(await bare.evaluate(async () => { const got = []; await Painter.run('figure', { i: 0, night: true, s: 1, fz: 1 }, (n, c) => got.push([n, c.width])).done; return got; }), [['ink', 300], ['wash', 300]]); } finally { await bare.close(); }
  } finally { await page.evaluate(() => { if (window.run0) Painter.run = run0; }); await offWall(); }
}));

ui('window: beside a project\'s page the star chart\'s hand for today stands above the list, also in a tall window', () => wide(async () => {
  await toWall();
  try {
    await page.evaluate(() => setLook('sky')); await page.waitForFunction(() => Scenes.kind === 'sky');
    const settled = async () => { let was; await until(async () => { const q = JSON.stringify(await page.evaluate(() => [Scenes.sc.today, Scenes.sc.middle()])), same = q === was; was = q; await new Promise(r => setTimeout(r, 120)); return same; }, 'the wheel to stand still'); return page.evaluate(() => Scenes.sc.today); };
    for (const [width, height] of [[820, 1000], [1150, 1200], [1440, 900]]) {
      await page.setViewportSize({ width, height }); await page.waitForFunction(([w, h]) => $('wlCv').width >= w - 2 && $('wlCv').getBoundingClientRect().height <= h && Math.abs(Scenes.sc.middle()[1] - h / 2) < 90, [width, height]);
      const rest = await settled();
      const at = await page.evaluate(() => { const [x, y] = Scenes.sc.where(Scenes.sessions[0].sid); for (let r = 30; r < 90; r += 6) for (let a = 0; a < 6.3; a += .4) { const q = [x + Math.cos(a) * r, y + Math.sin(a) * r]; Scenes.sc.hand('move', ...q); if (Scenes.sc.cursor() === 'pt' && !Scenes.sc.at(...q)) return q; } });
      await page.mouse.click(...at); await page.waitForSelector('.ch-folio.on'); const [x, y] = await settled();
      const list = await page.evaluate(() => { const r = document.querySelector('.ch-folio ol').getBoundingClientRect(); return { top: r.top, right: r.right }; });
      assert.ok(y < list.top - 10 && x > list.right, JSON.stringify({ width, height, x, y, list }));
      await page.keyboard.press('Escape'); await page.waitForSelector('.ch-folio:not(.on)', { state: 'attached' }); const back = await settled();
      assert.ok(Math.hypot(back[0] - rest[0], back[1] - rest[1]) < 3, 'back where it was');
    }
  } finally { await offWall(); }
}));

ui('window: the games have a page, a card on Home while there is something new, and one setting; they are played over any theme', () => wide(async () => {
  const id = await newSession('while playing'); await idle(id);
  try {
    await page.evaluate(() => { for (const k of ['ww.games', 'ww.gamesSeen', 'ww.stars', 'ww.pond']) localStorage.removeItem(k); window.Stars?.read(); setLook('silk'); }); await page.click('#newBtn');
    await page.waitForSelector('.h-games [data-gplay="sky"]'); await page.waitForSelector('.h-games [data-gplay="pond"]');
    // "Don't show again" leaves the button; Undo brings the card back
    await page.click('[data-gnever]'); await page.waitForSelector('.h-games', { state: 'detached' }); assert.equal(await page.locator('#hGames').isVisible(), true);
    await page.click('#dtoast button'); await page.waitForSelector('.h-games');
    // the page, and what was done in a panel of its own
    await page.click('#hGames'); await page.waitForSelector('#gmpg .gmc >> nth=1'); await page.click('[data-gach="pond"]'); assert.equal(await page.locator('#gmd .ac li').count(), 6);
    await page.keyboard.press('Escape'); assert.equal(await page.evaluate(() => $('gmd').open), false); assert.equal(await page.locator('#gmpg').isVisible(), true);
    await page.click('[data-gach="sky"]'); assert.equal(await page.locator('#gmd .zd li').count(), 12); await page.click('#gmd [data-gx]');
    await page.keyboard.press('Escape'); await page.waitForSelector('#gmpg', { state: 'hidden' });
    // played over another theme, with a session open: it steps aside, and is there again
    await toWall(); await page.evaluate(id => wallShow(id), id); await pane(id); await page.click('[data-wgames]'); await page.click('.gmc .wlb[data-gplay="sky"]');
    await page.waitForFunction(() => Scenes.kind === 'sky' && Scenes.sc.puzzle); assert.equal(await page.locator('.wlpane').isVisible(), false); assert.equal(await page.evaluate(() => WL.panes.length), 1);
    await page.keyboard.press('Escape'); await page.keyboard.press('Escape'); await page.waitForSelector('#gmpg:not([hidden])'); assert.equal(await page.evaluate(() => WL.play), null);
    await page.click('.gmc .wlb[data-gplay="pond"]'); await page.waitForSelector('.wlgame [data-wbegin]'); await page.click(`.wlcard[data-id="${id}"] .hit`); await page.waitForFunction(() => Scenes.kind === 'silk' && !WL.play);
    assert.equal(await page.locator('.wlpane').isVisible(), true); assert.equal(await page.evaluate(() => Scenes.kind), 'silk');
    await page.evaluate(() => { for (const p of [...WL.panes]) wallDrop(p.id); }); await page.click('#wlTop [data-whome]'); assert.equal(await page.locator('.h-games').count(), 0);   // both were opened: nothing new
    // Off: nowhere, on the Wall neither
    await page.click('#hset'); await page.click('#spage [data-gamesat="off"]'); await page.keyboard.press('Escape'); assert.equal(await page.locator('#hGames').isVisible(), false);
    await toWall(); assert.equal(await page.locator('[data-wgames]').count(), 0); await page.evaluate(() => setLook('pond')); await page.waitForFunction(() => Scenes.kind === 'pond'); assert.equal(await page.locator('[data-wgame]').count(), 0);
  } finally { await page.click('#newBtn', { timeout: 500 }).catch(() => {}); await toWall(); await offWall(); await svc.call(`sessions/${id}/delete`, {}); }
}));

ui('window: on the Wall, pointing at a session\'s star names it, a click opens it, and its card opens the card the sidebar has', () => wide(async () => {
  await toWall();
  try {
    const at = await page.evaluate(() => { for (let y = 60; y < 760; y += 4) for (let x = 10; x < innerWidth - 10; x += 4) { const s = Scenes.sc.at(x, y)?.s; if (s) return [x, y, s.sid]; } });
    assert.ok(at); await page.mouse.move(at[0], at[1]); await page.waitForFunction(id => { const s = A.sessions.find(s => s.id === id); return [...document.querySelectorAll('.skc.neb .on')].some(e => e.textContent.includes(s.title.slice(0, 40))); }, at[2]); assert.equal(await page.locator('#wlTip').isVisible(), false);
    await page.mouse.move(720, 60);
    const c = page.locator('#wlDock .wlcard[data-id]').first(), id = await c.getAttribute('data-id'); await c.hover(); await page.waitForSelector(`#scard[data-sid="${id}"]:not([hidden])`);
    const [card, dock] = [await page.locator('#scard').boundingBox(), await c.boundingBox()]; assert.ok(card.y + card.height <= dock.y);
    await page.mouse.move(720, 400); await page.waitForSelector('#scard', { state: 'hidden' });
    await page.mouse.click(at[0], at[1]); await page.waitForFunction(id => WL.panes.some(p => p.id === id), at[2]);
  } finally { await offWall(); }
}));

test('sandbox containment', () => {
  assert.deepEqual(assertContained(sb), []);
  assert.ok(sb.home.startsWith(fs.realpathSync(os.tmpdir())));
});

ui('window: a warm cache shows as a small clock by the session and in the composer; past it, a countdown and then a warning above the message box', async () => {
  const shots = process.env.WORKWOOD_SHOTS, shot = async (n, clip) => { if (shots) { fs.mkdirSync(shots, { recursive: true }); await page.screenshot({ path: path.join(shots, n + '.png'), ...(clip ? { clip } : {}) }); } };
  await page.keyboard.press('Escape');
  await page.mouse.move(700, 400);
  const id = await page.evaluate(() => A.sessions.find(s => s.status === 'idle' && !s.done && !s.outside && !s.term && document.querySelector(`.sess[data-id="${s.id}"]`))?.id);
  assert.ok(id, 'an idle session in the inbox');
  const row = `.sess[data-id="${id}"]`;
  await page.click(row); await page.mouse.move(700, 400);
  await page.waitForFunction(id => V.sel === id && V.context && !V.loading, id);
  // as if its last reply came `min` minutes ago (applied again until it shows: a state pushed in between brings the real time back),
  // and what shows then, read in the same step, so a state pushed right after cannot change it before it is checked
  const at = (min, sel) => page.waitForFunction(([id, min, sel, row]) => { const t = Date.now() - min * 60000, s = A.sessions.find(x => x.id === id);
    let set = true;
    if (!s.reply || Math.abs(s.reply.at - t) > 60000) { s.reply = { at: t, ttl: 3600 }; renderList(); set = false; }
    if (Math.abs(V.context.at - t) > 60000) { V.context.at = t; renderStrip(); set = false; }
    if (!set || !document.querySelector(sel)) return false;
    const q = x => document.querySelector(x), strip = q('#hstrip');
    return { tip: q(row + ' .wb:not(.no), ' + row + ' time.cool')?.dataset.tip ?? null, dials: document.querySelectorAll(row + ' .wb:not(.no), ' + row + ' time.cool').length, strip: strip.hidden ? null : strip.innerText,
      go: document.querySelectorAll('#hstrip [data-hgo]').length, warm: !q('#cWarm').hidden }; }, [id, min, sel, row], { polling: 200 }).then(h => h.jsonValue());
  // warm: a clock by the session and in the composer, its tooltip saying what it means; no strip
  let now = await at(22, `${row} .wb:not(.no)`);
  await page.waitForSelector('#cWarm .wb');
  assert.equal(now.strip, null);
  assert.match(now.tip, /^Warm for 38 min$/);
  await page.hover(`${row} .wb`);
  await page.waitForTimeout(700);
  const list = await page.locator('#list').boundingBox();
  await shot('warm-list', { x: list.x, y: list.y, width: list.width, height: Math.min(list.height, 360) });
  await page.mouse.move(700, 400);
  await page.hover('#cWarm'); await page.waitForTimeout(700);
  const sup = await page.locator('#box').boundingBox();
  await shot('warm-composer', { x: sup.x - 30, y: sup.y - 90, width: sup.width + 60, height: sup.height + 140 });
  await page.mouse.move(700, 400);
  // eight minutes left: the quiet countdown too
  now = await at(52, '#hstrip.cache:not(.expired)');
  assert.match(now.strip, /Cools in 8 min/);
  assert.equal(now.tip, 'Cools in 8 min'); assert.equal(await page.locator(`${row} time.cool`).innerText(), '8m');   // and in the list, in place of the time
  assert.equal(now.go, 0);
  await page.waitForTimeout(400);
  const box = await page.locator('#hstrip').boundingBox(), clip = { x: box.x - 30, y: box.y - 20, width: box.width + 60, height: box.height + 140 };
  await shot('countdown-strip', clip);
  // two hours: no mark in the list (cold is the usual state), a snowflake under the box, and what the next message costs, with the handoff
  now = await at(120, '#hstrip.expired');
  assert.equal(now.dials, 0);
  assert.equal(await page.locator('#cWarm.cool svg').count(), 1);
  assert.match(now.strip, /Cooled[\s\S]*Your next message reads all \d+k tokens again/);
  assert.equal(now.go, 1);
  await page.waitForTimeout(400);
  await shot('expired-strip', clip);
  // × hides it until the next reply
  await page.click('#hstrip [data-cx]');
  assert.equal(await page.isHidden('#hstrip'), true);
  // the setting: no warning and no clock at all
  await svc.call('settings', { cacheMinutes: 0 });
  await page.waitForFunction(() => A.prefs.cacheMinutes === 0);
  await at(22, 'body');
  await page.waitForFunction(r => !document.querySelector(r + ' .wb, ' + r + ' .cool') && document.querySelector('#cWarm').hidden, row);
  await svc.call('settings', { cacheMinutes: 60 });
  await page.waitForFunction(() => A.prefs.cacheMinutes === 60);
});

ui('window: the page says you are at this PC, and while a phone has notifications on the sidebar\'s footer says whether they wait, wait now, or go at once', async () => {
  await page.mouse.move(300, 300); await page.mouse.move(320, 310);
  await until(async () => (await state()).pc?.why === 'here', 'the page to say you are here');
  assert.equal(await page.locator('#pcb').isVisible(), false);                              // no phone with notifications: no mark
  const fake = (p) => page.evaluate(p => { window.wwPc = { away: false, why: 'here', since: Date.now(), push: true, hold: 'wait', awayMin: 5, holdMs: 60000, held: [], ...p };
    Object.defineProperty(A, 'pc', { configurable: true, get: () => window.wwPc, set() {} }); renderPc(); }, p);
  try {
    await fake({});
    await page.waitForSelector('#pcb.here:has-text("Here")');
    // in the compact sidebar it is an icon like the others, inside the strip
    await page.click('#bSide'); await page.waitForSelector('.app.compact'); assert.equal(await page.locator('#pcb span').isVisible(), false);
    const [mark, gear] = await page.evaluate(() => ['pcb', 'bGear'].map(i => { const r = $(i).getBoundingClientRect(); return [r.left, r.width]; })); assert.deepEqual(mark, gear);
    await page.click('#bSide'); await page.waitForSelector('.app:not(.compact)');
    await page.click('#pcb'); await page.waitForSelector('#pcpop:has-text("At this PC") [data-pcset="away"]');
    await page.click('#pcpop [data-pcset="away"]');
    await until(async () => (await state()).pc?.why === 'manual', 'Away now to reach the service');
    await page.keyboard.press('Escape'); await page.mouse.click(700, 400);
    await fake({ held: [{ kind: 'needs', session: 'x', title: 'Fix the parser', until: Date.now() + 30000 }] });
    await page.waitForSelector('#pcb.hold:has-text("0:")');
    assert.match(await page.locator('#pcb').getAttribute('data-tip'), /Sending to your phone in 0:[23]\d/);
    await fake({ away: true, why: 'idle' });
    await page.waitForSelector('#pcb.away:has-text("Away")');
    await page.click('#pcb'); await page.waitForSelector('#pcpop [data-pcset="here"]');
    await page.click('#pcpop [data-pcset="here"]');
    await until(async () => (await state()).pc?.why === 'here', 'I\'m here to reach the service');
    // Settings, Phone has the same switch
    await fake({}); await page.mouse.click(700, 400);
    await page.evaluate(() => { phBusy = true; PH = { on: true, url: 'http://192.168.1.20/x', ips: ['192.168.1.20'], name: 'desk', setupSeen: 0, relay: {}, phones: [] }; openSettings(STABS.indexOf('Phone')); });
    await page.click('#spage [data-awaynow]:not(.on)');
    await until(async () => (await state()).pc?.why === 'manual', 'the switch to reach the service');
    await fake({ away: true, why: 'manual' }); await page.evaluate(() => renderSettings());
    await page.click('#spage [data-awaynow].on');
    await until(async () => (await state()).pc?.why === 'here', 'the switch to turn it off');
  } finally {
    await page.evaluate(() => { phBusy = false; PH = null; closeSettings(); });
    await svc.call('presence', { away: false });
    await page.evaluate(() => { delete A.pc; delete window.wwPc; $('pcpop').hidden = true; });
  }
});

ui('window: notifications on this PC show only what is not in front of you, glow the taskbar while a question waits, a click opens the session, and Settings has the switches', async () => {
  // A second page that has the window's bridge, with a hand on whether it is in front.
  const wc = await browser.newContext({ viewport: { width: 1400, height: 880 } }), w = await wc.newPage();
  w.setDefaultTimeout(8000);
  await w.addInitScript(() => {
    window.wwNotes = []; window.wwAttn = []; window.wwFront = false;
    window.workwood = { pathFor: () => '', notify: m => { window.wwNotes.push(m); return Promise.resolve(true); },
      attention: on => { window.wwAttn.push(on); return Promise.resolve(); }, onNotifyOpen: fn => { window.wwOpen = fn; },
      onNotifyAct: fn => { window.wwAct = fn; }, noteOpen: id => { window.wwOpened = id; return Promise.resolve(); } };
    Document.prototype.hasFocus = () => window.wwFront;
  });
  const notes = () => w.evaluate(() => window.wwNotes.map(m => m.kind + ' ' + m.session));
  try {
    await w.goto(svc.address + '#' + sb.sessions.alphaLive);
    await w.waitForFunction(() => A.ready && !!A.prefs?.deskKinds);
    // behind other windows: told, and the taskbar glows until nothing waits
    let id = await newSession('PERMISSION to touch');
    let p = await pending(id);
    await w.waitForFunction(id => window.wwNotes.some(m => m.kind === 'needs' && m.session === id), id);
    assert.deepEqual(await w.evaluate(() => window.wwAttn), [true]);
    await svc.call(`sessions/${id}/answer`, { requestId: p.id, action: 'allow' }); await idle(id);
    await w.waitForFunction(() => window.wwAttn.at(-1) === false);
    await w.waitForFunction(id => window.wwNotes.some(m => m.kind === 'turn' && m.session === id), id);
    // a toast's Allow answers in the background and says so; one pressed after it was answered opens the session instead
    const idA = await newSession('PERMISSION to touch by toast'), pA = await pending(idA);
    await w.waitForFunction(id => window.wwNotes.some(m => m.kind === 'needs' && m.session === id), idA);
    const selBefore = await w.evaluate(() => V.sel);
    await w.evaluate(([id, req]) => window.wwAct({ session: id, act: 'allow', req }), [idA, pA.id]);
    await idle(idA);
    await w.waitForFunction(id => window.wwNotes.some(m => m.kind === 'done' && m.session === id && /^Allowed · /.test(m.title)), idA);
    assert.equal(await w.evaluate(() => V.sel), selBefore);   // the window stays where it was
    assert.match((await session(idA)).items.map(i => i.text || '').join(' '), /RAN/);
    await w.evaluate(([id, req]) => window.wwAct({ session: id, act: 'deny', req }), [idA, pA.id]);
    await w.waitForFunction(id => window.wwOpened === id, idA);
    // Not now: the handoff is not offered again for that session
    await w.evaluate(id => window.wwAct({ session: id, act: 'later' }), idA);
    await w.waitForFunction(id => !!JSON.parse(localStorage.getItem('ww.hoff') || '{}')[id], idA);
    // a click on it opens that session
    await w.evaluate(id => window.wwOpen(id), id);
    await w.waitForFunction(id => V.sel === id && !V.isNew, id);
    // in front, on that session: nothing; in front, on another: only what needs you
    await w.evaluate(() => { window.wwFront = true; window.wwNotes.length = 0; });
    p = null; const before = (await notes()).length;
    await w.evaluate(id => deskNote({ kind: 'needs', session: id, title: 't', body: 'b', tag: 'x' }), id);
    await w.evaluate(id => deskNote({ kind: 'turn', session: 'other', title: 't', body: 'b', tag: 'y' }), id);
    assert.equal((await notes()).length, before);
    const id2 = await newSession('PERMISSION to touch again'); p = await pending(id2);
    await w.waitForFunction(id => window.wwNotes.some(m => m.kind === 'needs' && m.session === id), id2);
    await svc.call(`sessions/${id2}/answer`, { requestId: p.id, action: 'deny', text: 'no' }); await idle(id2);
    await sleep(300);
    assert.deepEqual(await notes(), ['needs ' + id2]);   // its turn ending is not told: the window is in front
    // Settings › Notifications: a switch per kind, and a test
    await w.evaluate(() => openSettings(STABS.indexOf('Notifications')));
    await w.waitForSelector('#spage [data-dk="near"]:not(.on)');
    await w.click('#spage [data-dk="near"]');
    await until(async () => (await state()).prefs.deskKinds.near === true, 'the switch to be kept');
    await w.click('#spage [data-dktest]');
    await w.waitForFunction(() => window.wwNotes.some(m => m.kind === 'test'));
  } finally {
    await svc.call('settings', { deskKinds: { near: false } });
    await wc.close();
  }
  // a tab without the window's bridge says where they show, and shows nothing itself
  await page.evaluate(() => openSettings(STABS.indexOf('Notifications')));
  await page.waitForSelector('#spage:has-text("not in a browser tab")');
  assert.equal(await page.locator('#spage [data-dktest]').count(), 0);
  await page.evaluate(() => closeSettings());
});
