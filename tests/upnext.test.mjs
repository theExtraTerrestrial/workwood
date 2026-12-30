// Up next: planned sessions that start by themselves, and what an agent may do with other sessions (design/round143.html).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { sb, svc, page, until, state, session, idle, newSession, listed, lastText, send, test, ui } from './harness.mjs';

const plan = async (o = {}) => { const r = await svc.call('plans', { cwd: sb.projects.alpha, msg: 'Do the thing', ...o }); assert.equal(r.status, 200, JSON.stringify(r.body)); return r.body; };
const planned = async id => (await state()).plans.find(p => p.id === id);
const clear = async () => { for (const p of (await state()).plans) if (!p.sid) await svc.call(`plans/${p.id}/remove`, {}); };
const next = o => svc.call('settings', { next: o }), up = async () => (await state()).up;
const hold = on => svc.call('plans/hold', { on }), stopIt = id => svc.call(`sessions/${id}/stop`, {});
let base = null;   // the sandbox has sessions working in a terminal: those count too
const quiet = () => until(async () => (await up()).working === (base ??= (await up()).working), 'nothing of ours to work');
const started = id => until(async () => (await planned(id))?.sid, 'it to start');
const queue = id => svc.call(`plans/${id}/queue`, {});
const inQueue = async () => (await state()).plans.filter(p => p.q && !p.sid).sort((a, b) => a.q - b.q).map(p => p.title);
const tool = async (id, name, input = {}) => { const r = await svc.call(`sessions/${id}/send`, { text: `TOOL ${name} ${JSON.stringify(input)}` }); assert.equal(r.status, 200, JSON.stringify(r.body)); return lastText(await idle(id)); };

test('up next: starts one at a time under the number, whoever started the others; none that runs is stopped', async () => {
  await quiet(); await next({ cap: base + 1 });
  const busy = await newSession('HOLD on'); await until(async () => (await up()).working === base + 1, 'it to work');
  const a = await plan({ title: 'One', msg: 'HOLD one' }), b = await plan({ title: 'Two' });
  await queue(a.id); await queue(b.id); assert.deepEqual(await inQueue(), ['One', 'Two']); assert.equal((await up()).why, 'full');
  await svc.call('plans/order', { ids: [b.id, a.id] }); assert.deepEqual(await inQueue(), ['Two', 'One']); await svc.call('plans/order', { ids: [a.id] });
  assert.deepEqual(await inQueue(), ['One', 'Two']);
  await stopIt(busy); const one = await started(a.id); assert.ok(!(await planned(b.id)).sid); assert.equal((await up()).why, 'full');
  await next({ cap: base + 2 }); const two = await started(b.id); assert.equal((await session(one)).run.status, 'working');
  await idle(two); await stopIt(one); await quiet(); assert.equal((await up()).why, 'empty');
});

test('up next: Hold, Not now, one that waits for another, and a stop for the limits', async () => {
  await quiet(); await next({ cap: base + 3 }); await hold(true);
  const a = await plan({ title: 'First', msg: 'HOLD first' }), b = await plan({ title: 'After it' }), c = await plan({ title: 'Free' });
  await svc.call('plans/' + b.id, { after: a.id }); for (const p of [b, c, a]) await queue(p.id);
  assert.equal((await up()).why, 'hold'); await svc.call(`plans/${c.id}/unqueue`, {}); assert.deepEqual(await inQueue(), ['After it', 'First']);
  await hold(false); const one = await started(a.id); await until(async () => (await up()).why === 'after', 'the wait'); assert.equal((await up()).on, 'First');
  await queue(c.id); await started(c.id); assert.ok(!(await planned(b.id)).sid);   // the next that can goes first
  await stopIt(one); await started(b.id); await quiet();
  await next({ h5: 30 }); const d = await plan({ title: 'Costly' }); await svc.call(`plans/${d.id}/queue`, { profile: 'live' });   // live is at 34%
  await until(async () => (await up()).why === 'limit', 'the stop'); assert.deepEqual([(await up()).pct, (await up()).stop, (await up()).profile], [34, 30, 'live']);
  await next({ h5: 70 }); await until(async () => (await up()).why === 'reset', 'waiting for Go on'); await hold(false); await started(d.id); await quiet();
});

test('up next: one that cannot start leaves the queue and says why; the next goes on, with its own files and choices', async () => {
  await quiet(); await hold(true); const a = await plan({ title: 'No tree' }); await svc.call('plans/' + a.id, { tree: 'nope' }); await queue(a.id);
  const r = await svc.call('plans', { cwd: sb.projects.alpha, msg: 'Read this', queue: true, profile: 'other', attachments: [{ name: 'notes.txt', type: 'text/plain', data: Buffer.from('hi').toString('base64') }] });
  assert.equal(r.status, 200, JSON.stringify(r.body)); const p = await planned(r.body.id); assert.equal(p.files[0].name, 'notes.txt'); assert.equal(fs.readFileSync(p.files[0].path, 'utf8'), 'hi');
  await hold(false); const id = await started(p.id), s = await idle(id); assert.deepEqual(s.items.find(i => i.kind === 'user').files, ['1-notes.txt']); assert.equal((await listed(id)).profile, 'other');
  assert.match((await planned(a.id)).err, /worktree nope could not be made/); assert.ok(!(await planned(a.id)).q); await clear();
});

test('up next: an agent queues a plan with your yes and is told why it waits; one an agent started can once you write in it', async () => {
  await quiet(); await next({ cap: base + 1 }); const from = await newSession('PLANS to queue'), ids = (await idle(from)).items.find(i => i.kind === 'plans').ids, [, banner] = ids;
  await svc.call('plans/' + banner, { after: null, msg: 'TOOL queue_planned ' + JSON.stringify({ id: ids[0], asked: true }) });   // the plan has its session queue another by itself
  const said = await tool(from, 'queue_planned', { id: banner });   // it takes the only place itself, while its turn runs
  assert.match(said, /has not started yet[^]*The number set by the user: \d[^]*\(this session\)[^]*You count as working yourself[^]*That alone would make room/);
  const sid = await started(banner); assert.match(lastText(await idle(sid)), /^ERR .*started by an agent and the user has not written in it/); await quiet();
  const mine = await plan({ title: 'Yours' }); assert.match(await tool(from, 'queue_planned', { id: mine.id }), /^ERR The user wrote Yours/);
  await hold(true); assert.match(await tool(sid, 'queue_planned', { id: mine.id }), /^ERR The user wrote Yours/);   // you write in it: now it is only asked for your yes
  await svc.call('plans/' + mine.id, { set: { mode: 'plan' } }); assert.match(await tool(sid, 'queue_planned', { id: mine.id, asked: true }), /Yours is in Up next/); assert.equal((await planned(mine.id)).set.mode, 'plan');   // no freer than you set it
  assert.match(await tool(sid, 'queue_planned', { id: ids[0], asked: true, before: mine.id }), /is in Up next/); assert.deepEqual(await inQueue(), ['Gift wrapping', 'Yours']);
  assert.match(await tool(sid, 'queue_planned', { id: mine.id, before: ids[0] }), /^Moved: Yours/); assert.deepEqual(await inQueue(), ['Yours', 'Gift wrapping']);
  for (const id of [mine.id, ids[0]]) await svc.call(`plans/${id}/unqueue`, {}); await svc.call(`plans/${mine.id}/remove`, {});
  await tool(from, 'queue_planned', { id: ids[0], again: true }); assert.match(await tool(from, 'change_plan', { id: ids[0], message: 'x' }), /^ERR .*locked/);
  assert.match(await tool(from, 'up_next'), /Gift wrapping[^]*on hold/);
  await svc.call(`plans/${ids[0]}/unqueue`, {}); assert.match(await tool(from, 'queue_planned', { id: ids[0] }), /^ERR The user took Gift wrapping out/);
  assert.match(await tool(from, 'queue_planned', { id: ids[0], again: true }), /is in Up next/); await svc.call(`plans/${ids[0]}/unqueue`, {});
  await hold(false); await next({ cap: base + 3 }); await clear();
});

test('sessions: an agent lists and reads others, and writes to one as itself, never into one that may do more', async () => {
  await quiet(); const a = await newSession('Say something useful'); await idle(a); const b = await newSession('hello'); await idle(b);
  assert.match(await tool(b, 'sessions'), new RegExp(`${a} · .* · alpha · finished`)); assert.match(await tool(b, 'read_session', { id: a }), /Echo: Say something useful/);
  assert.match(await tool(b, 'read_session', { id: a, query: 'useful' }), /useful/);
  assert.match(await tool(b, 'message_session', { id: a, message: 'The build is ready.' }), /^Sent/);
  const u = (await until(async () => { const s = await idle(a); return s.items.filter(i => i.kind === 'user').length === 2 && s; }, 'the message')).items.filter(i => i.kind === 'user').pop();
  assert.equal(u.text, 'The build is ready.'); assert.equal(u.from.id, b);
  await svc.call(`sessions/${a}/send`, { text: 'go on', mode: 'acceptEdits' }); await idle(a);
  assert.match(await tool(b, 'message_session', { id: a, message: 'x' }), /^ERR That session may do more/);
});

ui('window: at the number, Start warns first: Up next, or Start anyway; for a new session too', async () => {
  await quiet(); await next({ cap: base + 1 }); const busy = await newSession('HOLD 60s the place'), p = await plan({ title: 'Third', msg: 'third thing' });
  await page.waitForFunction(() => A.up?.why !== undefined && A.up.working === A.up.cap); await page.evaluate(() => plansOpen());
  const row = page.locator('#plpg .plr:has-text("Third")'); await row.locator('[data-plgo]').click(); await row.locator('text=already working').waitFor();
  await row.locator('[data-plq]').click(); await page.waitForSelector('#plpg h2:has-text("Up next")'); await page.waitForSelector('.plbar:has-text("Waiting for one of the")');
  await page.click('#newSess'); await send('fourth thing'); await page.waitForSelector('#upWarn:has-text("already working")'); assert.equal(await page.inputValue('#input'), 'fourth thing');
  await page.click('[data-boxq]'); await page.waitForSelector('#plpg [data-plup] .plr:has-text("fourth thing")'); assert.deepEqual((await state()).plans.filter(x => x.q && !x.sid).map(x => x.msg), ['third thing', 'fourth thing']);
  await page.evaluate(() => plansOpen()); const grip = await page.locator('#plpg .plr:has-text("fourth thing") .grip').boundingBox(), top = await page.locator('#plpg .plr:has-text("Third")').boundingBox();
  await page.mouse.move(grip.x + 8, grip.y + 10); await page.mouse.down(); await page.mouse.move(grip.x + 8, top.y + 4, { steps: 6 }); await page.mouse.up();
  await until(async () => (await state()).plans.filter(x => x.q && !x.sid).sort((a, b) => a.q - b.q)[0].msg === 'fourth thing', 'the new order');
  await page.click('#newSess'); await send('fifth thing'); await page.click('[data-boxgo]'); await page.waitForSelector('.ai:has-text("Echo: fifth thing")');
  await page.evaluate(() => plansOpen()); await page.locator('#plpg .plr:has-text("Third") [data-plunq]').click(); await until(async () => !(await planned(p.id)).q, 'it to leave');
  await stopIt(busy); await quiet(); await next({ cap: base + 3 }); await clear(); await page.click('#newSess');
});

ui('window: what an answer planned can be shown on the Wall together, and its results brought back', async () => {
  await quiet(); const from = await newSession('PLANS for the results'), ids = (await idle(from)).items.find(i => i.kind === 'plans').ids;
  await page.waitForSelector(`.sess[data-id="${from}"]`); await page.click(`.sess[data-id="${from}"]`); await page.waitForSelector('[data-plback][disabled]'); await page.waitForSelector('[data-plwall][disabled]');
  await svc.call('plans/' + ids[0], { tree: '' }); await svc.call(`plans/${ids[0]}/start`, {}); const kid = (await planned(ids[0])).sid; await idle(kid);
  await page.click('[data-plback]:not([disabled])'); await page.waitForSelector('.me:has-text("Bring the results back")');
  assert.ok((await until(async () => { const s = await idle(from); return s.items.filter(i => i.kind === 'user').length === 2 && s; }, 'the message')).items.filter(i => i.kind === 'user').pop().text.includes(kid));
  await page.click('[data-plwall]:not([disabled])'); await page.waitForSelector('#wall:not([hidden])'); await page.waitForFunction(ids => ids.every(id => wallPane(id)), [from, kid]);
  await page.evaluate(() => { for (const p of [...WL.panes]) wallDrop(p.id); setHome('pick'); }); await clear();
});

ui('window: Settings steps the numbers of Up next, by the buttons, the arrow keys or typed, and keeps them in bounds', async () => {
  await next({ cap: 3, h5: 72, d7: 95 }); await page.waitForFunction(() => A.prefs.next.h5 === 72); await page.evaluate(() => openSettings(STABS.indexOf('Sessions')));
  const at = k => page.locator(`#spage .nstep[data-upk="${k}"]`), val = k => at(k).locator('input').inputValue(), kept = (k, v) => until(async () => (await state()).prefs.next[k] === v, `${k} to be ${v}`);
  await at('cap').locator('[aria-label=More]').click(); await at('cap').locator('[aria-label=More]').click(); await kept('cap', 5);
  await at('h5').locator('[aria-label=More]').click(); assert.equal(await val('h5'), '75'); await at('h5').locator('[aria-label=Less]').click(); await kept('h5', 70);
  await at('d7').locator('[aria-label=More]').click(); await kept('d7', 100); assert.equal(await at('d7').locator('[aria-label=More]').getAttribute('aria-disabled'), 'true');
  await at('h5').locator('input').fill('63'); await at('h5').locator('input').press('Enter'); await kept('h5', 63); await at('h5').locator('input').press('ArrowUp'); await kept('h5', 65);
  await at('cap').locator('input').fill('99'); await at('cap').locator('input').press('Tab'); await kept('cap', 20); await at('cap').locator('input').fill('x'); await at('cap').locator('input').press('Tab'); assert.equal(await val('cap'), '20');
  await page.evaluate(() => closeSettings()); await next({ cap: base + 3, h5: 70, d7: 80 });
});
