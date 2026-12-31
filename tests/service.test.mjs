import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import http from 'node:http';
import { prsIn } from '../service/transcript.mjs';
import { startService, readLog, setLive, assertContained, addSession, upstreamCommit } from './sandbox.mjs';
import { sb, svc, page, sleep, until, state, session, idle, pending, lastText, newSession, notes, fileOf, listed, type, PNG, chrome, ev, test, open } from './harness.mjs';

/* ---------- the service ---------- */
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
    const p = await until(async () => { const x = (await state()).profiles.find(q => q.name === 'full'); return x.failed === 'busy' && !x.reading && x; }, 'the busy reading', 30000);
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

test('a line written in the same second the session was last read is not missed', async () => {
  const id = addSession(sb, 'alpha', 'live', 'Twice in a second', 'ok', 300), file = fileOf(id), at = Math.floor(Date.now() / 1000) - 300;
  const name = (title, ms) => { fs.appendFileSync(file, JSON.stringify({ type: 'custom-title', customTitle: title, sessionId: id }) + '\n'); fs.utimesSync(file, at + ms / 1000, at + ms / 1000); };
  name('Early', 100); await until(async () => (await listed(id))?.title === 'Early', 'the first name');
  name('Later', 900); await until(async () => (await listed(id)).title === 'Later', 'the one after it', 10000);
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
  assert.ok(log.includes('mcp workwood allowed=mcp__workwood__show,mcp__workwood__recall,mcp__workwood__plan_sessions,mcp__workwood__planned_sessions,mcp__workwood__change_plan,mcp__workwood__remove_planned,mcp__workwood__queue_planned,mcp__workwood__up_next,mcp__workwood__sessions,mcp__workwood__read_session,mcp__workwood__message_session,mcp__workwood__browser_open,mcp__workwood__browser_look,mcp__workwood__browser_act,mcp__workwood__browser_hand_over'), log.join('|'));    // the new session has the recall tool, allowed without asking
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
  assert.ok(readLog(sb).slice(before).some(l => l.includes(`resume=${next}`)) && readLog(sb).slice(before).includes('mcp workwood allowed=mcp__workwood__show,mcp__workwood__recall,mcp__workwood__plan_sessions,mcp__workwood__planned_sessions,mcp__workwood__change_plan,mcp__workwood__remove_planned,mcp__workwood__queue_planned,mcp__workwood__up_next,mcp__workwood__sessions,mcp__workwood__read_session,mcp__workwood__message_session,mcp__workwood__browser_open,mcp__workwood__browser_look,mcp__workwood__browser_act,mcp__workwood__browser_hand_over'), readLog(sb).slice(before).join('|'));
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
  await until(async () => (await state()).profiles.every(p => !p.reading), 'the readings after those turns', 30000);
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
  await until(() => listed(id), 'the session from before', 30000);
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
  await until(async () => (await state()).profiles.every(p => !p.reading), 'the readings after those turns', 30000);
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
  await until(async () => (await svc.call(`sessions/${id}/bg-step`, { id: 'toolu_slow' })).status === 200, 'the slow step to start and be moved');
  assert.equal((await svc.call(`sessions/${id}/bg-step`, { id: 'toolu_slow' })).status, 409);   // already there
  await until(async () => stepsOf(await session(id)).find(t => t.id === 'toolu_slow').state === 'bg', 'the step to be in the background');   // before it ends there
  await until(async () => /Carried on/.test(lastText(await session(id)) || ''), 'the agent to carry on');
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
    await until(() => listed(id), 'the session', 30000);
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
    await until(() => listed(id), 'the session', 30000);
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

test('thread: a helper that ends after the handoff wakes the session that goes on, never the old one', async () => {
  const helperEnds = async id => fs.writeFileSync(path.join((await listed(id)).cwd, 'helper-ends'), '');
  const withHelper = async () => { const id = await newSession('start HELPERBG work'); await until(async () => { const s = await session(id); return s.run?.lingering && s.run.bg.length === 1; }, 'the helper left running'); return id; };
  const handOff = async (id, text) => assert.equal((await svc.call(`sessions/${id}/handoff`, { model: 'haiku', effort: 'low', ...(text ? { text } : {}) })).status, 200);
  const nextOf = id => until(async () => (await state()).sessions.find(s => s.thread === 2 && s.first === id)?.id, 'the new session');
  const isNews = i => i.kind === 'bg' && i.task === 'task_hb', got = async id => (await session(id)).items.filter(isNews).length;
  const slept = async id => {
    const s = await session(id); assert.ok(!JSON.stringify(s.items).includes('The old agent goes on.')); assert.notEqual(s.run?.status, 'working');
    const l = await listed(id); assert.deepEqual([l.done, l.unread, l.status], [true, false, 'idle']);
  };
  // the new session is idle: the news starts a turn there, shown once, as a note and not as your message
  const a = await withHelper(); await handOff(a, 'go on'); const a2 = await nextOf(a); await idle(a2);
  await helperEnds(a);
  await until(async () => { const s = await session(a2), i = s.items.findIndex(isNews); return i >= 0 && s.items.slice(i).some(x => x.kind === 'assistant') && s.run.status === 'idle'; }, 'the turn the news started');
  assert.equal(await got(a2), 1);
  assert.ok(!(await session(a2)).items.some(i => i.kind === 'user' && /task-notification|earlier session of this thread/.test(i.text)));
  await slept(a);
  // the new session works: it gets the news in that turn
  const b = await withHelper(); await handOff(b, 'go on HOLD 3s'); const b2 = await nextOf(b);
  await helperEnds(b); await until(async () => await got(b2) === 1, 'the news in the working session'); await idle(b2); await slept(b);
  // the recap waits for you: so does the news, and the recap stays; it goes to the session your message starts
  const c = await withHelper(); await handOff(c); await until(async () => (await session(c)).thread?.waiting, 'the recap');
  const refused = () => readLog(sb).filter(l => l.includes('wake refused')).length, was = refused();
  await helperEnds(c); await until(() => refused() > was, 'the wake-up to be refused');
  assert.ok((await session(c)).thread.waiting); assert.equal((await session(c)).run.status, 'idle');
  await svc.call(`sessions/${c}/send`, { text: 'carry on' }); const c2 = await nextOf(c);
  await until(async () => await got(c2) === 1, 'the news in the new session'); await idle(c2); await slept(c);
  // you stay in the session after all: it gets the news itself
  const d = await withHelper(); await handOff(d); await until(async () => (await session(d)).thread?.waiting, 'the recap');
  const before = refused(); await helperEnds(d); await until(() => refused() > before, 'the wake-up to be refused');
  assert.equal((await svc.call(`sessions/${d}/handoff`, { drop: true })).status, 200);
  await until(async () => { const s = await session(d); return s.items.findLastIndex(i => i.kind === 'assistant') > s.items.findLastIndex(isNews) && s.items.some(isNews) && s.run.status === 'idle'; }, 'the turn in the session that stays');
  // a session that was not handed off is woken as ever
  const e = await withHelper(); await helperEnds(e);
  await until(async () => JSON.stringify((await session(e)).items).includes('The old agent goes on.'), 'the session to wake'); await idle(e);
  for (const id of [a2, b2, c2, d, e]) await svc.call(`sessions/${id}/done`, {});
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
  assert.equal((await until(() => listed(quiet), 'the new session', 30000)).done, true);
});

test('worktrees: a session in a worktree belongs to its project, and reports the worktree and branch it is in', async () => {
  const wt = path.join(sb.home, 'workspace', 'beta-login-fix');
  execFileSync('git', ['-C', sb.projects.beta, '-c', 'user.name=Test', '-c', 'user.email=test@example.invalid', 'worktree', 'add', '-q', '-b', 'login-fix', wt], { env: { ...process.env, HOME: sb.home, GIT_CONFIG_NOSYSTEM: '1' }, stdio: 'ignore' });
  sb.projects.betaWt = wt;
  const id = addSession(sb, 'betaWt', 'other', 'Fix the login in a worktree', 'ok', 20);
  await idle(await newSession('nudge a refresh'));
  const s = await until(() => listed(id), 'the worktree session', 30000);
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
  await until(async () => (await svc.call('sessions/' + saved)).status === 200, 'the session to be listed', 30000);
  const u = (await session(saved)).items.find(i => i.kind === 'user');
  assert.deepEqual([u.skill, u.text], ['teach', 'git rebase']);
});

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
  await until(async () => (await svc.call('sessions/' + old)).status === 200, 'the session to be listed', 30000);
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
  assert.equal((await svc.call('voice/better', {})).status, 200); await until(async () => (await voice()).better.state === 'present', 'the stand-in to arrive');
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
  const { projectOrder } = (await state()).prefs, next = { cap: 20, h5: 70, d7: 80, reset: false, hold: false, spread: false, out: [] };
  assert.deepEqual((await svc.call('settings', { defaultProfile: 'other', language: 'latvian' })).body, { defaultProfile: 'other', language: 'latvian', folders: [], doneDays: 7, browser: { free: false, open: true, sites: {} }, bypass: false, autoContinue: false, speech: 'small', readVoice: 'af_bella', readPlace: 'strip', readSpeed: 1, readAuto: false, cacheMinutes: 60, showLimits: true, pinned: [], projectOrder, pcHold: 'wait', awayMin: 5, deskKinds, next, handoff });
  assert.deepEqual((await state()).prefs, { defaultProfile: 'other', language: 'latvian', folders: [], doneDays: 7, browser: { free: false, open: true, sites: {} }, bypass: false, autoContinue: false, speech: 'small', readVoice: 'af_bella', readPlace: 'strip', readSpeed: 1, readAuto: false, cacheMinutes: 60, showLimits: true, pinned: [], projectOrder, pcHold: 'wait', awayMin: 5, deskKinds, next, handoff });
  const kept = JSON.parse(fs.readFileSync(path.join(sb.home, '.config', 'workwood', 'state.json'), 'utf8'));
  assert.deepEqual([kept.defaultProfile, kept.language, typeof kept.done], ['other', 'latvian', 'object']);
  assert.deepEqual((await svc.call('settings', { defaultProfile: 'nobody', language: 'x;rm' })).body, { defaultProfile: null, language: null, folders: [], doneDays: 7, browser: { free: false, open: true, sites: {} }, bypass: false, autoContinue: false, speech: 'small', readVoice: 'af_bella', readPlace: 'strip', readSpeed: 1, readAuto: false, cacheMinutes: 60, showLimits: true, pinned: [], projectOrder, pcHold: 'wait', awayMin: 5, deskKinds, next, handoff });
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
  fs.writeFileSync(cj, JSON.stringify({ ...JSON.parse(cjWas), autoUpdates: false }));   // before it starts: its own first check may come late
  const auto = await startService(sb), updates = () => readLog(sb).filter(l => l.startsWith('update from')).length;
  try {
    const before = updates();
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
  await until(async () => !(await state()).profiles.some(p => p.name === 'ghost'), 'it to leave the list');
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
    }, 'the plain service to list sessions', 30000);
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
  assert.equal((await svc.call('update/check', {})).body.state, 'ready');   // the window's test pulls one like it, lock and all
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

test('sandbox containment', () => {
  assert.deepEqual(assertContained(sb), []);
  assert.ok(sb.home.startsWith(fs.realpathSync(os.tmpdir())));
});
