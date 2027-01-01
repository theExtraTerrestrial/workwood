// Planned sessions and the sidebar's inbox (design/round143.html).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { makePlans, planTools, treeName } from '../service/plans.mjs';
import { sb, svc, page, until, state, session, idle, newSession, listed, lastText, test, ui } from './harness.mjs';

const plan = async (o = {}) => { const r = await svc.call('plans', { cwd: sb.projects.alpha, msg: 'Do the thing', ...o }); assert.equal(r.status, 200, JSON.stringify(r.body)); return r.body; };
const kept = () => JSON.parse(fs.readFileSync(path.join(sb.home, '.config', 'workwood', 'plans.json'), 'utf8'));
const planned = async id => (await state()).plans.find(p => p.id === id);
const clear = async () => { for (const p of (await state()).plans) if (!p.sid) await svc.call(`plans/${p.id}/remove`, {}); };

test('plans: the list, what waits for what, and what goes when a session goes', () => {
  let saved = 0; const P = makePlans(null, () => { saved++; });
  const [a, b] = P.add([{ title: 'First', msg: 'one', cwd: '/x', project: 'x', of: 's1', from: 'Parent' }, { title: 'Second', msg: 'two', cwd: '/x', project: 'x', after: 'first', when: 'later' }]);
  assert.match(a.id, /^plan-[0-9a-f]{8}$/); assert.equal(b.after, a.id); assert.equal(a.when, 'soon'); assert.equal(b.when, 'later'); assert.equal(saved, 1);
  assert.equal(P.change(b.id, { after: b.id }).after, null);            // not after itself
  P.change(b.id, { after: a.id }); P.started(a.id, 's2');
  assert.deepEqual(P.originOf('s2'), { of: 's1', from: 'Parent' }); assert.equal(P.originOf('s1'), null);
  assert.equal(P.change(a.id, { title: 'no' }), null); assert.equal(P.remove(a.id), false);   // started: it is a session now
  P.sessionGone('s1'); assert.deepEqual(P.originOf('s2'), { of: null, from: 'Parent' });
  P.change(b.id, {}); const [c] = P.add([{ msg: 'three', cwd: '/x', project: 'x', of: 's5' }]); P.sessionGone('s5', 's6'); assert.equal(P.get(c.id).of, 's6'); P.remove(c.id);   // its thread goes on
  P.sessionGone('s2'); assert.deepEqual(P.all().map(p => p.id), [b.id]);
  assert.throws(() => P.add(Array.from({ length: 200 }, () => ({ msg: 'x', cwd: '/x', project: 'x' }))), /already 1 planned/);
  assert.deepEqual(['gift wrap', '../../etc', '-rf', 'a..b', ' '].map(treeName), ['gift-wrap', 'etc', 'rf', 'a.b', null]);
});

test('plans: the agent\'s tools write, read and sort plans, and none starts one', async () => {
  const P = makePlans([], () => {}), tools = planTools(P, { me: () => ({ id: 's1', title: 'Parent' }), here: () => ({ cwd: '/a', name: 'alpha' }), find: n => n === 'beta' ? { cwd: '/b', name: 'beta' } : null });
  assert.deepEqual(tools.map(t => t.name), ['plan_sessions', 'planned_sessions', 'change_plan', 'remove_planned', 'queue_planned', 'up_next', 'sessions', 'read_session', 'message_session']);
  const call = async (n, a = {}) => { const r = await tools.find(t => t.name === n).handler(a, {}); return (r.isError ? 'ERR ' : '') + r.content[0].text; };
  assert.equal(await call('planned_sessions'), 'Nothing is planned.');
  assert.match(await call('plan_sessions', { sessions: [{ title: 'A', message: 'a' }, { title: 'B', message: 'b', project: 'nowhere' }] }), /^ERR There is no project "nowhere".*Nothing was planned/);
  assert.equal(P.all().length, 0);                                       // all or nothing
  const said = await call('plan_sessions', { sessions: [{ title: 'A', message: 'do a' }, { title: 'B', message: 'do b', project: 'beta', after: 'A' }] });
  const [a, b] = P.all(); assert.ok(said.includes(`${a.id} · A · alpha · soon`) && said.includes(`${b.id} · B · beta · soon · after ${a.id}`), said);
  assert.match(await call('change_plan', { id: a.id, when: 'later', why: 'can wait' }), /Changed\.[^]*later/); assert.equal(P.get(a.id).msg, 'do a');
  assert.match(await call('planned_sessions'), /Why: can wait\n {2}do a/);
  P.started(a.id, 's9'); assert.match(await call('change_plan', { id: a.id, title: 'x' }), /^ERR/);
});

test('plans: with your yes an agent queues any plan, and puts it before another in Up next', async () => {
  let free = true; const P = makePlans([], () => {}), tools = planTools(P, { me: () => ({ id: 's2', title: 'Now' }), here: () => null, find: () => null, mayStart: () => free, upNext: () => 'UP', queue: (p, before) => { P.enqueue(p.id, { by: 'agent', before }); return 'Queued'; } });
  const q = async (id, o = {}) => { const r = await tools.find(t => t.name === 'queue_planned').handler({ id, ...o }, {}); return (r.isError ? 'ERR ' : '') + r.content[0].text; };
  const add = (title, o = {}) => P.add([{ title, msg: 'do ' + title, cwd: '/a', project: 'alpha', of: 's2', ...o }])[0], order = () => P.queue().map(p => p.title).join('');
  const a = add('A'), b = add('B', { of: 's9', from: 'Other' }), c = add('C', { of: null });
  assert.equal(await q(a.id), 'Queued');
  assert.match(await q(b.id), /^ERR Another session planned B[^]*do B/); assert.match(await q(c.id), /^ERR The user wrote C/); assert.equal(order(), 'A');
  assert.match(await q(b.id, { asked: true, before: 'plan-none' }), /^ERR .*nothing was changed/); assert.equal(order(), 'A');
  assert.equal(await q(b.id, { asked: true, before: a.id }), 'Queued'); assert.equal(await q(c.id, { asked: true }), 'Queued'); assert.equal(order(), 'BAC');
  assert.match(await q(c.id, { before: b.id }), /^Moved: C/); assert.equal(order(), 'CBA'); assert.match(await q(c.id, { before: c.id }), /^ERR/); assert.match(await q(c.id), /^It is already in Up next/);
  free = false; assert.match(await q(a.id, { before: c.id }), /^ERR .*started by an agent and the user has not written in it/); assert.equal(order(), 'CBA');
  P.started(a.id, 's7'); assert.equal(P.byAgent('s7'), true); P.heard(['s8']); assert.equal(P.byAgent('s7'), true); P.heard(['s6', 's7']); assert.equal(P.byAgent('s7'), false);
});

test('plans: an agent removes what its thread planned, and with your yes any other; never one started, starting or in Up next', async () => {
  let free = true; const P = makePlans([], () => {}), going = new Set(), tools = planTools(P, { me: () => ({ id: 's2', title: 'Now' }), family: () => ['s1', 's2'], here: () => null, find: () => null, starting: id => going.has(id), mayStart: () => free });
  const rm = async (id, o = {}) => { const r = await tools.find(t => t.name === 'remove_planned').handler({ id, ...o }, {}); return (r.isError ? 'ERR ' : '') + r.content[0].text; };
  const add = (title, o = {}) => P.add([{ title, msg: 'do ' + title, cwd: '/a', project: 'alpha', of: 's2', ...o }])[0];
  const a = add('A'), b = add('B', { after: a.id }), c = add('C', { of: 's1' });
  const said = await rm(a.id); assert.match(said, /^Removed: A\./); assert.ok(said.includes(`waiting for it and can now start without it:\n${b.id} · B · alpha · soon`), said);
  assert.equal(P.get(a.id), null); assert.equal(P.get(b.id).after, null); assert.match(await rm(a.id), /^ERR There is no plan/);
  assert.equal(await rm(c.id), 'Removed: C. Tell the user.');            // an earlier session of the thread planned it
  for (const [o, why] of [[{ of: 's9', from: 'Other' }, 'Another session planned'], [{ of: null, from: 'Gone' }, 'Another session planned'], [{ of: null }, 'The user wrote']]) {
    const x = add('X', o); assert.ok((await rm(x.id)).startsWith(`ERR ${why} X, so it needs the user's yes`)); assert.ok(P.get(x.id));
    free = false; assert.match(await rm(x.id, { asked: true }), /^ERR .*itself started by an agent/); free = true; assert.ok(P.get(x.id));   // its first message was an agent's, not yours
    assert.equal(await rm(x.id, { asked: true }), 'Removed: X. Tell the user.'); assert.equal(P.get(x.id), null);
  }
  free = false; assert.match(await rm(add('Own').id), /^Removed: Own/); free = true;
  going.add(b.id); assert.match(await rm(b.id), /^ERR B has already been started/); going.clear();
  const d = add('D', { after: b.id }); P.enqueue(d.id);
  assert.match(await rm(d.id, { asked: true }), /^ERR D is in Up next/); assert.match(await rm(b.id, { asked: true }), /^ERR D is in Up next and waits for B/); assert.equal(P.get(d.id).after, b.id);
  P.started(b.id, 's5'); assert.match(await rm(b.id), /^ERR B has already been started/); assert.ok(P.get(b.id));
  const e = add('E'); P.change(e.id, { msg: 'do E', when: 'later' }, true); assert.ok(!P.get(e.id).edited);   // sorted by you, its words as they were
  P.change(e.id, { msg: 'my own words' }, true); P.change(e.id, { why: 'x' }); assert.match(await rm(e.id), /^ERR The user has changed E[^]*my own words/); assert.ok(P.get(e.id));
  assert.match(await rm(e.id, { asked: true }), /^Removed: E/);
});

test('plans: made, changed, kept in a file, started once under its own name, and removed', async () => {
  assert.equal((await svc.call('plans', { cwd: '/nowhere', msg: 'x' })).status, 400);
  const p = await plan({ title: 'Gift wrapping', msg: 'Echo this back' });
  await svc.call('plans/' + p.id, { msg: 'Echo it twice', when: 'later' });
  await until(() => kept().find(x => x.id === p.id)?.msg === 'Echo it twice', 'the file'); assert.equal((await planned(p.id)).when, 'later');
  const [r, again] = await Promise.all([svc.call(`plans/${p.id}/start`, {}), svc.call(`plans/${p.id}/start`, {})]);
  assert.deepEqual([r.status, again.status].sort(), [200, 409]);         // two presses, one session
  const id = r.body.sessionId || again.body.sessionId, s = await idle(id);
  assert.equal(s.items.find(i => i.kind === 'user').text, 'Echo it twice');
  await until(async () => (await listed(id))?.title === 'Gift wrapping', 'its name');
  assert.equal((await planned(p.id)).sid, id); assert.equal((await svc.call(`plans/${p.id}/remove`, {})).status, 409);
  const q = await plan(); assert.equal((await svc.call(`plans/${q.id}/remove`, {})).status, 200); assert.equal((await svc.call(`plans/${q.id}/start`, {})).status, 404);
  const e = await plan({ msg: '' }); assert.equal((await svc.call(`plans/${e.id}/start`, {})).status, 400); assert.ok(!(await planned(e.id)).sid); await clear();
});

test('plans: an agent plans with the real tool; one with a worktree starts in it, and one that cannot be made says so and stays planned', async () => {
  const from = await newSession('PLANS for the launch'), s = await idle(from);
  const ids = s.items.find(i => i.kind === 'plans')?.ids; assert.equal(ids?.length, 2, JSON.stringify(s.items));
  const [gift, banner] = await Promise.all(ids.map(planned));
  assert.deepEqual([gift.of, gift.project, gift.tree, gift.why, banner.project, banner.when, banner.after], [from, 'alpha', 'gift-wrap', 'Asked for twice', 'beta', 'later', gift.id]);
  const bad = await svc.call(`plans/${gift.id}/start`, {});               // alpha is no git repository
  assert.equal(bad.status, 409); assert.match(bad.body.error, /worktree gift-wrap could not be made/); assert.ok(!(await planned(gift.id)).sid);
  const t = await plan({ cwd: sb.projects.beta, title: 'In a tree', msg: 'work apart' });
  fs.appendFileSync(path.join(sb.projects.beta, '.git', 'info', 'exclude'), '.claude/\n');
  await svc.call('plans/' + t.id, { tree: 'apart' });
  const r = await svc.call(`plans/${t.id}/start`, {}); assert.equal(r.status, 200, JSON.stringify(r.body)); await idle(r.body.sessionId);
  const dir = path.join(sb.projects.beta, '.claude', 'worktrees', 'apart');
  assert.equal((await session(r.body.sessionId)).cwd ?? (await listed(r.body.sessionId)).cwd, dir);
  assert.match(execFileSync('git', ['-C', dir, 'branch', '--show-current']).toString(), /^apart$/m);
  await clear();
});

ui('window: an agent removes a plan with the real tool; it leaves the card under the answer, and one you changed stays until you say so', async () => {
  const from = await newSession('PLANS to remove'), [gift, banner] = (await idle(from)).items.find(i => i.kind === 'plans').ids;
  const rm = async o => { const r = await svc.call(`sessions/${from}/send`, { text: 'TOOL remove_planned ' + JSON.stringify(o) }); assert.equal(r.status, 200, JSON.stringify(r.body)); return lastText(await idle(from)); };
  await page.waitForSelector(`.sess[data-id="${from}"]`); await page.click(`.sess[data-id="${from}"]`); await page.waitForSelector('.plb .plr >> nth=1');
  assert.match(await rm({ id: gift }), /^Removed: Gift wrapping[^]*Launch banner/); assert.equal((await planned(banner)).after, null);
  await page.waitForFunction(() => document.querySelectorAll('.plb .plr').length === 1);
  await svc.call('plans/' + banner, { msg: 'In my words' }); assert.match(await rm({ id: banner }), /^ERR The user has changed Launch banner[^]*In my words/); assert.ok(await planned(banner));
  const mine = await plan({ title: 'Yours' }); assert.match(await rm({ id: mine.id }), /^ERR The user wrote Yours/); assert.match(await rm({ id: mine.id, asked: true }), /^Removed: Yours/); assert.ok(!(await planned(mine.id)));
  assert.match(await rm({ id: banner, asked: true }), /^Removed: Launch banner/); await page.waitForFunction(() => !document.querySelector('.plb'));
});

ui('window: a plan opens to be read, keeps what you change, and Start sends it', async () => {
  const p = await plan({ title: 'Launch page', msg: 'Write the page' });
  await page.waitForSelector('#list [data-sec="plan"]'); assert.equal(await page.locator('[data-plan]').count(), 0);   // one line until opened
  await page.click('[data-sec="plan"]'); await page.click(`[data-plan="${p.id}"]`);
  await page.waitForSelector('.plhd:has-text("Planned")'); assert.equal(await page.inputValue('#input'), 'Write the page');
  assert.equal(await page.locator('#title').innerText(), 'Launch page');
  assert.equal(await page.locator('.plrd').innerText(), 'Write the page'); assert.equal(await page.locator('#input').isVisible(), false);
  await page.click('[data-pledit]'); await page.fill('#input', 'Write the page twice'); await until(async () => (await planned(p.id)).msg === 'Write the page twice', 'the change');
  await page.click('.plhd [data-plwhen="later"]'); await until(async () => (await planned(p.id)).when === 'later', 'later');
  await page.click('#newSess'); assert.equal(await page.inputValue('#input'), '');            // the plan's words are its own
  await page.click(`[data-plan="${p.id}"]`); assert.equal(await page.inputValue('#input'), 'Write the page twice');
  await page.click('.plrd p'); await page.fill('#input', 'Write the page'); await page.press('#input', 'End'); await page.press('#input', 'Enter'); await page.keyboard.type('three times');   // Enter is a new line and starts nothing
  await page.press('#input', 'Escape'); await page.waitForSelector('.plrd:has-text("three times")'); await page.waitForSelector('.plhd .svd:text-is("Saved")');
  assert.deepEqual(await planned(p.id).then(x => [x.msg, x.sid]), ['Write the page\nthree times', undefined]);
  await page.click('[data-pledit]'); await page.fill('#input', ''); await page.click('[data-pledit]'); assert.match(await page.locator('.plrd').innerText(), /three times/);   // an emptied one keeps its text
  await page.click('[data-pledit]'); await page.fill('#input', 'Write the page twice'); await page.click('[data-plstart]'); await page.waitForSelector('.ai:has-text("Echo: Write the page twice")');
  await page.waitForFunction(() => document.querySelector('#title').innerText === 'Launch page');
  await page.waitForFunction(() => !document.querySelector('[data-sec="plan"]')); assert.equal(await page.inputValue('#input'), '');
});

ui('window: a plan is read as formatted text, a click changes it at that place, and in Up next it is locked', async () => {
  const msg = 'Do it well.\n\nWHERE: your own tree, not `main`. See `app/models/order.rb`.\n\nFirst these:\n1. Look at the list\n2. Look at the list again\n\nThen this:\n3. Fix the form\n\nAPI: stays\n\nDO: ' + 'write a little more. '.repeat(120) + '\n\nThe very last words.';
  const p = await plan({ title: 'A long one', msg }); await svc.call('plans/hold', { on: true });
  try {
    await page.waitForFunction(id => A.plans.some(x => x.id === id), p.id); await page.evaluate(id => openPlan(id), p.id); await page.waitForSelector('.plrd');
    assert.deepEqual(await page.locator('.plrd h4').allInnerTexts(), ['Where', 'Do']); assert.match(await page.locator('.plrd').innerText(), /Your own tree, not main[^]*API: stays/);
    assert.deepEqual(await page.locator('.plrd ol').evaluateAll(l => l.map(x => x.start)), [1, 3]); assert.equal(await page.locator('.plrd [data-fpath],.plrd [data-epath]').count(), 0);
    assert.equal(await page.evaluate(() => $('scroll').scrollTop), 0); assert.equal(await page.inputValue('#input'), msg);   // the text itself is as it was written
    const at = async (sel, words) => {   // a click on the first letter of these words
      const xy = await page.locator(sel).last().evaluate((el, w) => { el.scrollIntoView({ block: 'center' }); const t = [...function* f(n) { if (n.nodeType === 3) yield n; for (const c of n.childNodes) yield* f(c); }(el)].find(n => n.data.includes(w)), r = document.createRange(), i = t.data.indexOf(w); r.setStart(t, i); r.setEnd(t, i + 1); const b = r.getBoundingClientRect(); return [b.left + 1, b.top + b.height / 2]; }, words);
      await page.mouse.click(...xy); await page.waitForSelector('.pledit #input'); return page.evaluate(() => { const i = $('input'); return [i.value.slice(i.selectionStart, i.selectionStart + 12), i.scrollHeight <= i.clientHeight + 1]; }); };
    assert.deepEqual(await at('.plrd li:has-text("again")', 'list'), ['list again\n\n', true]); await page.keyboard.press('Escape'); await page.waitForSelector('.plrd');
    assert.deepEqual(await at('.plrd > p', 'last'), ['last words.', true]);
    const seen = await page.evaluate(() => { const s = $('scroll'), r = $('input').getBoundingClientRect(), b = s.getBoundingClientRect(); return r.bottom > b.top && r.bottom < b.bottom + 60 && s.scrollTop > 0; }); assert.ok(seen, 'the place you clicked is still in sight');
    await page.locator('#scroll').evaluate(s => { s.scrollTop = 0; }); const col = await page.locator('#thread').boundingBox(); await page.mouse.click(col.x - 26, col.y + 200); await page.waitForSelector('.plrd');   // beside the text
    await svc.call('plans/' + p.id, { msg: 'Changed elsewhere' }); await page.waitForSelector('.plrd:has-text("Changed elsewhere")'); assert.equal(await page.inputValue('#input'), 'Changed elsewhere');   // what is read is what starts
    await page.click('#plAct [data-plboxq]'); await page.waitForSelector('#plAct [data-plunq]'); assert.equal(await page.locator('[data-pledit]').count(), 0);
    await page.click('.plrd p'); assert.equal(await page.locator('#input').isVisible(), false); await page.click('#plAct [data-plunq]'); await page.waitForSelector('[data-pledit]');
    await page.click('#newSess'); await page.waitForSelector('.composer > #box #input:visible'); assert.equal(await page.inputValue('#input'), ''); assert.equal(await page.locator('#plAct').isVisible(), false);   // a new one is written in the message box
  } finally { await clear(); await svc.call('plans/hold', { on: false }); }
});

ui('window: what an answer planned stands under it, starts from there, and the session says where it came from', async () => {
  const from = await newSession('PLANS under the answer'); await idle(from);
  await page.waitForSelector(`.sess[data-id="${from}"]`); await page.click(`.sess[data-id="${from}"]`);
  await page.waitForSelector('.plb .plr >> nth=1'); assert.equal(await page.locator('.plb .plr').count(), 2);
  await page.click('.plb .plr:has-text("Gift wrapping") [data-plgo]');
  await page.waitForSelector('#oops:has-text("could not be made")');
  await page.click('.plb .plr:has-text("Launch banner") [data-plgo]'); await page.waitForSelector('.plb button.plr:has-text("Launch banner")');
  const kid = (await state()).plans.find(p => p.sid && p.of === from).sid; await idle(kid);
  await page.click('.plb button.plr:has-text("Launch banner")'); await page.waitForSelector(`.orig [data-gose="${from}"]`);
  await page.waitForTimeout(1300); assert.match(await page.locator('.orig').innerText(), /From PLANS under the answer/);   // no clock writes over it
  await page.click('.orig [data-gose]'); await page.waitForFunction(id => V.sel === id, from); await clear();
});

ui('window: a session stands under the one that planned it, also when either went on in a new session', async () => {
  const from = await newSession('PLANS for a family'), ids = (await idle(from)).items.find(i => i.kind === 'plans').ids;
  const gift = (await Promise.all(ids.map(planned))).find(p => p.project === 'alpha');
  await svc.call('plans/' + gift.id, { tree: '' });   // alpha is no git repository
  // what waits is in the family too; it folds to a line that counts it, and opens from there
  const fam = `#list .fam:has(.sess[data-id="${from}"])`, row = `${fam} .kid[data-plan="${gift.id}"]`;
  await page.waitForSelector(`${row}:has-text("Planned")`);
  await page.hover(`${fam} .par`); await page.click(`${fam} .famf`);
  await page.waitForSelector(`${fam} .fams:has-text("1 planned")`); assert.equal(await page.locator(row).count(), 0);
  await page.click(`${fam} .fams`); await page.waitForSelector(row);
  const r = await svc.call(`plans/${gift.id}/start`, {}); assert.equal(r.status, 200, JSON.stringify(r.body)); const kid = r.body.sessionId; await idle(kid);
  const goOn = async id => { assert.equal((await svc.call(`sessions/${id}/handoff`, { model: 'haiku', effort: 'low', text: 'go on' })).status, 200);
    return (await until(async () => { const l = (await state()).sessions.find(s => s.thread && s.id !== id && !s.done && was.every(x => x !== s.id)); return l; }, 'the next session', 60000)).id; };
  const was = (await state()).sessions.map(s => s.id);
  const under = (up, id) => page.waitForFunction(([up, id]) => { const l = [...document.querySelectorAll('#list .sess[data-id]')], k = l.find(e => e.dataset.id === id && e.classList.contains('kid')); return !!k && k.previousElementSibling?.dataset.id === up; }, [up, id], { timeout: 30000 });
  await under(from, kid);
  const next = await goOn(from); was.push(next); await idle(next); await under(next, kid);
  const kid2 = await goOn(kid); await idle(kid2); await under(next, kid2);
  const left = ids.find(x => x !== gift.id); assert.equal((await planned(left)).of, next, 'what still waits is the thread\'s too');
  // a plan and a session both name the one they came from as it is called now, and the plan's own page leads to it
  assert.equal((await svc.call(`sessions/${next}/rename`, { title: 'Family under a new name' })).status, 200);
  await until(async () => (await planned(left)).from === 'Family under a new name' && (await listed(kid2)).from === 'Family under a new name', 'its new name');
  await page.evaluate(id => openPlan(id), left);
  await page.click('.plhd .by [data-gose]:has-text("by Family under a new name")'); await page.waitForFunction(id => V.sel === id && !V.isNew, next); await clear();
});

ui('window: the Planned page lists every project\'s plans by soon and later; one is removed from its own page', async () => {
  const a = await plan({ title: 'Soon one' }), b = await plan({ title: 'Later one', cwd: sb.projects.beta, when: 'later' });
  await page.waitForSelector(`[data-plan="${b.id}"]`); await page.click('[data-plans]'); await page.waitForSelector('#plpg:not([hidden])');
  assert.deepEqual(await page.locator('#plpg h2').allInnerTexts(), ['Soon', 'Later']);
  await page.click(`#plpg [data-plopen="${b.id}"]`); await page.waitForSelector('.plhd'); await page.click('[data-plrm]');
  await until(async () => !(await planned(b.id)), 'it to go'); await page.waitForSelector('.plhd', { state: 'hidden' });
  await page.evaluate(() => plansOpen()); await page.click('#plpg [data-plnew]'); await page.waitForSelector('#send[data-k=soon]'); assert.equal(await page.inputValue('#input'), '');
  assert.equal((await state()).plans.filter(p => !p.sid).length, 1);                                    // nothing is made until it is saved
  await page.click('#sWhen [data-when=later]'); await page.fill('#input', 'Written for later'); await page.press('#input', 'Enter');
  await page.waitForSelector('#plpg section:has(h2:text-is("Later")) .plr:has-text("Written for later")'); const l = (await state()).plans.find(p => p.msg === 'Written for later');
  assert.ok(!l.sid && l.when === 'later' && l.set.profile); assert.ok(a); await clear();
});

ui('window: a session with a script running in the background still works, not finished; Projects fold and stay folded', async () => {
  const id = await newSession('start BACKGROUND work'); await until(async () => (await listed(id))?.busy, 'the background work');
  await page.evaluate(() => { V.fold.work = false; renderList(); });
  await page.waitForSelector(`.sess:not(.quiet)[data-id="${id}"] .l2:has-text("still running")`);
  assert.equal(await page.evaluate(id => fins().some(s => s.id === id), id), false);
  await page.click('[data-sec="proj"]'); await page.waitForFunction(() => !document.querySelector('#list [data-grp]'));
  await page.reload(); await page.waitForSelector('[data-sec="proj"][aria-expanded="false"]'); assert.equal(await page.locator('#list [data-grp]').count(), 0);
  await page.click('[data-sec="proj"]'); await page.waitForSelector('#list [data-grp]');
});

ui('window: an open section is a panel around its rows, a closed one a flat line, also when pointed at', async () => {
  const id = await newSession('start BACKGROUND work'); await until(async () => (await listed(id))?.busy, 'the background work'); await plan({ title: 'In a panel' });
  const fold = (work, plan, proj) => page.evaluate(([work, plan, proj]) => { Object.assign(V.fold, { work: !work, plan: !plan, proj: !proj }); renderList(); }, [work, plan, proj]);
  const look = () => page.evaluate(() => ({ open: [...document.querySelectorAll('#list .opensec')].map(e => e.querySelector('[data-sec]').dataset.sec), line: !!document.querySelector('#list .shr') }));
  await page.waitForSelector('#list [data-sec=work]'); await page.waitForSelector('#list [data-sec=plan]');
  await fold(true, true, true); assert.deepEqual(await look(), { open: ['plan', 'work', 'proj'], line: false });
  assert.ok(await page.locator(`.opensec:has([data-sec=work]) .sess[data-id="${id}"]`).count()); assert.ok(await page.locator('.opensec:has([data-sec=proj]) [data-grp]').count());
  await fold(true, false, false); assert.deepEqual(await look(), { open: ['work'], line: false });
  await fold(false, false, false); assert.deepEqual(await look(), { open: [], line: true });
  await page.hover('#list [data-sec=proj]'); assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector('#list [data-sec=proj]')).backgroundColor), 'rgba(0, 0, 0, 0)');
  await fold(false, false, true); await clear();
});

ui('window: the list moving under a resting pointer opens no card, and does not take a pressed project heading away', async () => {
  const id = await newSession('rest on this one'); await idle(id); const row = `.sess[data-id="${id}"]`; await page.waitForSelector(row);
  await page.click('#newSess'); const card = () => page.locator('#scard').isVisible();
  const at = q => until(() => q.boundingBox(), 'its place');   // a row being drawn anew has none for a moment
  const box = await at(page.locator(row).last()), y = box.y + box.height / 2;
  await page.mouse.move(700, 300); await page.evaluate(() => { $('list').style.visibility = 'hidden'; }); await page.mouse.move(box.x + 60, y);
  await page.evaluate(() => { $('list').style.visibility = ''; }); await page.waitForTimeout(800); assert.equal(await card(), false);   // it came to the pointer
  await page.mouse.move(box.x + 64, y); await page.waitForSelector('#scard:visible');                                                   // the pointer came to it
  await page.mouse.move(700, 300); await page.waitForSelector('#scard', { state: 'hidden' });
  await page.mouse.move(box.x + 60, y); await page.evaluate(() => { const l = $('list'); l.innerHTML = l.innerHTML; });                 // drawn anew as it got there
  await page.waitForSelector('#scard:visible'); await page.mouse.move(700, 300); await page.waitForSelector('#scard', { state: 'hidden' });
  const head = await at(page.locator('#list .grp[data-grp]').first()); await page.mouse.move(head.x + 60, head.y + 12); await page.mouse.down();
  assert.equal(await page.evaluate(() => { const l = $('list'), was = l.innerHTML; A.sessions.forEach(s => { s.unread = !s.unread; }); renderList(); return was === l.innerHTML; }), true);
  await page.mouse.move(700, 300); await page.mouse.up(); await page.waitForFunction(() => !V.holdP && fins().every(s => document.querySelector(`#list .sess:not(.quiet)[data-id="${s.id}"]`)));
});

ui('window: the arrow beside Send sets what the button does, also with an empty box; what is chosen for an opened plan stays with it', async () => {
  await svc.call('plans/hold', { on: true }); const pick = async (text, k) => { await page.click('#newSess'); await page.waitForSelector('#send[data-k=up]'); assert.equal(await page.locator('#sWhen').isVisible(), false); await page.click('#bMoreS'); await page.click(`#mSend [data-sw="${k === 'next' ? k : 'plan'}"]`); if (k === 'later') await page.click('#sWhen [data-when=later]'); await page.waitForSelector(`#send[data-k="${k}"]`); await page.fill('#input', text); assert.ok(!(await state()).plans.some(p => p.msg === text)); await page.press('#input', 'Enter'); await page.waitForSelector(`#plpg .plr:has-text("${text}")`); return (await state()).plans.find(p => p.msg === text); };
  try {
    const a = await pick('Soon from the arrow', 'soon'), b = await pick('Later from the arrow', 'later'), c = await pick('Next from the arrow', 'next');
    assert.deepEqual([a.when, !!a.q, b.when, !!c.q, a.sid, c.sid], ['soon', false, 'later', true, undefined, undefined]);
    await page.click('#newSess'); assert.equal(await page.inputValue('#input'), ''); assert.equal(await page.getAttribute('#send', 'data-k'), 'up');
    // begun as a plan, then started at once
    await page.evaluate(() => planNew()); await page.waitForSelector('#send[data-k=soon]'); await page.fill('#input', 'Rather start this'); await page.click('#bMoreS'); await page.click('#mSend [data-sw=go]'); await page.waitForSelector('#send[data-k=up]'); assert.equal(await page.inputValue('#input'), 'Rather start this');
    await page.click('#send'); await page.locator('[data-boxgo]').click({ timeout: 700 }).catch(() => {}); await page.waitForSelector('.ai:has-text("Echo: Rather start this")'); assert.ok(!(await state()).plans.some(p => p.msg === 'Rather start this'));
    await page.evaluate(id => openPlan(id), a.id); await page.waitForSelector('.plhd'); assert.equal(await page.locator('#bMoreS').isVisible(), false);
    await page.evaluate(() => { choose('mode', 'plan'); renderComposer(); }); await until(async () => (await planned(a.id)).set?.mode === 'plan', 'the mode to stay with it');
    await page.click('#newSess'); await page.evaluate(id => openPlan(id), a.id); assert.equal(await page.evaluate(() => shownMode()), 'plan');
    await page.click('#plAct [data-plboxq]'); await until(async () => (await planned(a.id)).q, 'it to be in Up next'); await page.waitForSelector('.plhd b:text-is("Up next")');
    // the name opens the page, the arrow the list
    await page.click('#list .secn[data-plans]'); await page.waitForSelector('#plpg:not([hidden])'); const open = () => page.locator('#list [data-plan]').count(), was = await open();
    await page.click('#list [data-sec="plan"]'); assert.notEqual(!!was, !!await open());
  } finally { await clear(); await svc.call('plans/hold', { on: false }); await page.click('#newSess'); await page.evaluate(() => { delete V.pick.new; }); }
});
