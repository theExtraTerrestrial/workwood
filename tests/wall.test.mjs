import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { sb, svc, browser, page, sleep, until, state, session, idle, pending, lastText, newSession, notes, listed, ui, toWall, offWall, open, pane, wide } from './harness.mjs';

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
    await until(async () => /^RAN/.test(lastText(await idle(perm)) || ''), 'the command to be allowed'); await page.mouse.move(700, 200);   // off the row, which holds still under the pointer
    const deny = await newSession('PERMISSION again'); await pending(deny);
    await page.click(`${card(deny)} [data-nact="deny"]`);
    await until(async () => /^DENIED/.test(lastText(await idle(deny)) || ''), 'the command to be denied'); await page.mouse.move(700, 200);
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
  const mid = async (sel, dy) => { const r = await until(() => page.locator(sel).boundingBox(), sel);   // a row being drawn anew has none for a moment
    return [r.x + r.width / 2, dy == null ? r.y + r.height / 2 : r.y + dy]; };
  const card = id => mid(`#wlDock .wlcard[data-id="${id}"]`), head = id => page.evaluate(id => { const r = wallPane(id).el.getBoundingClientRect(); return [r.x + 60, r.y + 8]; }, id);
  const still = () => page.waitForFunction(() => !document.querySelector('#wlSlot') && document.querySelector('#wall').getAnimations({ subtree: true }).every(x => x.playState !== 'running' || x instanceof CSSAnimation && x.effect.getTiming().iterations === Infinity));
  const lift = async (from, to) => { await still(); await m.move(...from); await m.down(); await m.move(from[0] + 10, from[1] - 3); await m.move(...to, { steps: 6 }); };
  const both = async want => { await still(); assert.deepEqual(await open(), want); assert.deepEqual((await row()).slice(0, want.length), want); };
  await toWall();
  try {
    // all four have just finished, so their cards stay in the row: a turn this short can be over before the page hears of it
    await page.evaluate(ids => ids.forEach(id => NOW.ended.set(id, performance.now())), ids);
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
    if (process.env.SHOT_WLN) await page.screenshot({ path: process.env.SHOT_WLN });
    await page.click('#ntc button'); await both([a, d, c]); assert.deepEqual(await page.evaluate(() => [...WL.pins]), [a]);
    const fd = await pane(d); await fd.waitForFunction(() => document.getElementById('input').value === 'half a thought'); await fd.fill('#input', '');
    await page.click('[data-wnone]'); await both([]);
  } finally { await m.up(); await page.click('#newBtn', { timeout: 500 }).catch(() => {}); await toWall(); await offWall(); for (const id of ids) await svc.call(`sessions/${id}/delete`, {}); }
}));

ui('window: a planned session beside two others keeps its name, its buttons on one line and its close button', () => wide(async () => {
  const ids = [await newSession('left one'), await newSession('right one')]; for (const id of ids) await idle(id);
  const p = (await svc.call('plans', { cwd: sb.projects.alpha, msg: 'Later work', title: 'A planned session with quite a long name' })).body;
  await page.setViewportSize({ width: 1260, height: 900 }); await toWall();
  try {
    await page.waitForFunction(id => A.plans.some(x => x.id === id), p.id); await page.evaluate(l => l.forEach(id => wallShow(id)), [ids[0], p.id, ids[1]]);
    await page.waitForFunction(() => WL.panes.length === 3); const o = await pane(p.id); await o.waitForSelector('.plhd');
    await o.evaluate(() => { const p = A.plans.find(p => p.id === V.plan); p.from = 'Multi-user account identity redesign'; planSays('Saved'); renderThread(); });
    await o.waitForFunction(() => innerWidth < 430);
    const m = await o.evaluate(() => { const b = s => document.querySelector(s).getBoundingClientRect().toJSON(); return { w: innerWidth, title: b('#title'), x: b('#ptools [data-px]'), by: b('.plhr .by'), h: b('.plhr b'), row: ['.plwhen', '[data-pledit]', '[data-plrm]'].map(s => b('.plhr ' + s)) }; });
    assert.ok(m.title.width > 150, JSON.stringify(m)); assert.ok(m.x.right <= m.w, JSON.stringify(m));
    assert.ok(Math.abs(m.by.top - m.h.top) < 6, JSON.stringify(m)); const mid = m.row.map(r => r.top + r.height / 2);
    assert.ok(Math.max(...mid) - Math.min(...mid) < 2 && m.row[0].top >= m.h.bottom && m.row[2].right <= m.w, JSON.stringify(m));
  } finally { await svc.call(`plans/${p.id}/remove`, {}); await toWall(); await offWall(); for (const id of ids) await svc.call(`sessions/${id}/delete`, {}); }
}));

ui('window: what is planned, over the Wall, gives a name its room and keeps a long "after" clear of the buttons', () => wide(async () => {
  const plan = async title => (await svc.call('plans', { cwd: sb.projects.alpha, msg: 'Later work', title })).body;
  const first = await plan('Security: user and employee forms accept any type, role or login'), p = await plan('Policies: limit which values a client manager may set'); await svc.call('plans/' + p.id, { after: first.id });
  await toWall();
  try {
    await page.waitForFunction(id => A.plans.some(x => x.id === id && x.after), p.id);
    await page.evaluate(id => { const p = A.plans.find(p => p.id === id); p.from = 'Multi-user account identity redesign'; p.tree = 'user-parameters-and-policies'; }, p.id);
    await page.click('#wlDock [data-wplans]'); await page.waitForSelector('.wlplan .aft');
    const m = await page.evaluate(id => { const r = document.querySelector(`.wlplan [data-plopen="${id}"]`).closest('.plr'), b = e => e.getBoundingClientRect().toJSON(); return { row: b(r), name: b(r.querySelector('.x')), sub: b(r.querySelector('.sub')), parts: [...r.querySelectorAll('.sub>*')].map(b), bt: b(r.querySelector('.plbt')), over: document.querySelector('.wlplan').scrollWidth - document.querySelector('.wlplan').clientWidth }; }, p.id);
    if (process.env.SHOT) await page.locator('.wlplan').screenshot({ path: process.env.SHOT });
    assert.ok(m.name.width > 350 && m.name.right <= m.bt.left, JSON.stringify(m)); assert.ok(m.over <= 0, JSON.stringify(m));
    assert.ok(m.sub.top >= m.bt.bottom - 1 && m.sub.bottom <= m.row.bottom, JSON.stringify(m)); assert.ok(m.parts.every((r, i) => r.width > 0 && r.right <= m.row.right && (!i || r.left >= m.parts[i - 1].right)), JSON.stringify(m));
  } finally { for (const x of [p, first]) await svc.call(`plans/${x.id}/remove`, {}); await toWall(); await offWall(); }
}));

ui('window: the row has the open ones, a line, then what needs you, what finished, what works; it holds still under the pointer, and Next opens the one that waits', () => wide(async () => {
  const [work, fin, ask] = [await newSession('HOLD this one'), await newSession('finished one'), await newSession('ASK me')]; await idle(fin); await pending(ask);
  const p = (await svc.call('plans', { cwd: sb.projects.alpha, msg: 'Later work' })).body;
  const row = () => page.evaluate(() => [...document.querySelectorAll('#wlDock>*')].map(e => e.dataset.id || (e.matches('.wln') ? '|' : '')).filter(Boolean)), pos = async ids => { const r = await row(); return ids.map(i => r.indexOf(i)); };
  await toWall();
  try {
    await page.mouse.move(700, 200); await page.waitForFunction(ids => { const r = [...document.querySelectorAll('#wlDock [data-id]')].map(e => e.dataset.id), i = ids.map(x => r.indexOf(x)); return i[0] === 0 && i[1] > 0 && (i[2] > i[1] || i[2] < 0); }, [ask, fin, work]);
    assert.ok(!(await row()).includes('|')); await page.waitForSelector('#wlDock [data-wplans]:has-text("planned")');
    await page.click(`#wlDock .wlcard[data-id="${fin}"] .hit`); const f = await pane(fin); await page.waitForFunction(id => document.querySelector('#wlDock [data-id]').dataset.id === id, fin); assert.equal((await row())[1], '|');
    // under the pointer: one that starts to wait does not push the others
    await page.hover('#wlDock .new'); const was = (await row()).slice(2, 4), late = await newSession('ASK me too'); await pending(late); await page.waitForFunction(id => A.sessions.some(s => s.id === id && s.status === 'wait'), late);
    assert.deepEqual((await row()).slice(2, 4), was); await page.mouse.move(700, 200); await page.waitForFunction(id => document.querySelectorAll('#wlDock [data-id]')[1]?.dataset.id === id, late);
    // Next takes this window to the first that waits
    await f.waitForSelector('.nxt:has-text("Finished.")'); await f.click('[data-nextup]'); await page.waitForFunction(id => WL.panes.length === 1 && WL.panes[0].id === id, ask); await (await pane(ask)).waitForSelector('#qcard:not([hidden])');
    for (const id of [ask, late]) { await svc.call(`sessions/${id}/stop`, {}); await idle(id); }
    // what is planned opens over the Wall; one is written, taken back and opened there
    await page.click('#wlDock [data-wplans]'); await page.click('.wlplan [data-plnew]'); const w = await pane('new'); await w.waitForSelector('#send[data-k=soon]');
    await w.fill('#input', 'Written on the Wall'); await w.press('#input', 'Enter'); await page.waitForSelector('#ntc:has-text("Planned for soon")'); assert.equal(await page.evaluate(() => !!wallPane('new')), false);
    assert.ok((await state()).plans.some(x => x.msg === 'Written on the Wall')); await page.click('#ntc button'); const back = await pane('new'); await back.waitForFunction(() => $('input').value === 'Written on the Wall' && V.toPlan === 'soon');
    assert.ok(!(await state()).plans.some(x => x.msg === 'Written on the Wall')); await back.fill('#input', ''); await page.evaluate(() => wallDrop('new'));
    await page.click('#wlDock [data-wplans]'); await page.click(`.wlplan [data-plopen="${p.id}"]`); const o = await pane(p.id); await o.waitForSelector('.plhd'); assert.equal(await o.inputValue('#input'), 'Later work');
    await o.click('.plhd [data-plrm]'); await page.waitForFunction(id => !wallPane(id), p.id);
  } finally { await svc.call(`sessions/${work}/stop`, {}); await svc.call(`plans/${p.id}/remove`, {}); await page.click('#newSess', { timeout: 800 }).catch(() => {}); await toWall(); await offWall(); }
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
    await page.hover('#wlDock .new');   // held still under the pointer, the row takes a new one in at its end
    const id = await newSession('PERMISSION hidden'), ask = await pending(id);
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
  const size = page.viewportSize(), dirs = [...Array(12)].map((_, i) => path.join(path.dirname(sb.projects.alpha), 'many-' + i)), known = n => page.waitForFunction(n => A.projects.filter(p => p.name.startsWith('many-')).length === n, n, { timeout: 30000 });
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
    // nothing of it on Home
    await page.evaluate(() => { for (const p of [...WL.panes]) wallDrop(p.id); }); await page.click('#wlTop [data-whome]'); assert.equal(await page.locator('#main[data-col]').count(), 0);
  } finally { await page.click('#newBtn'); await toWall(); await offWall(); for (const id of ids) await svc.call(`sessions/${id}/delete`, {}); }
}));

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
  await page.waitForFunction(r => !document.querySelector(r + ' .wb:not(.no), ' + r + ' .cool') && document.querySelector('#cWarm').hidden, row);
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
    // a turn that leaves a script running has not finished: told once, when the script has ended
    const idB = await newSession('QUIETBG NONAME'), told = () => w.evaluate(id => window.wwNotes.filter(m => m.kind === 'turn' && m.session === id).map(m => m.body), idB);
    await until(async () => { const s = (await state()).sessions.find(s => s.id === idB); return s?.status === 'idle' && s.busy; }, 'the script to run on after the turn');
    await sleep(800); assert.deepEqual(await told(), []);
    assert.equal((await svc.call(`sessions/${idB}/stop-step`, { id: 'toolu_q' })).status, 200); await until(async () => (await told()).length, 'word that it finished'); assert.deepEqual(await told(), ['Started.']);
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

// The window widens for the preview, and on closing it the conversation is back at the very size it had, after a moment at
// the wide one, for which the browser had moved it.
ui('window: on the Wall, a preview opened from its thumbnail and closed leaves the conversation where it was', () => wide(async () => {
  const id = await newSession(Array.from({ length: 700 }, (_, i) => 'word' + i).join(' ')); await idle(id);
  await svc.call(`sessions/${id}/send`, { text: 'please build a MOCKUP' }); await until(async () => (await session(id)).items.some(i => i.kind === 'work'), 'the mockups'); await idle(id);
  await toWall();
  try {
    await page.evaluate(id => wallShow(id), id); const f = await pane(id); await f.waitForSelector('.hero.n3');
    const at = () => f.evaluate(() => { const s = document.getElementById('scroll'); return { w: s.clientWidth, y: Math.round(s.scrollTop), end: Math.round(s.scrollHeight - s.clientHeight) }; });
    const settled = () => f.evaluate(async () => { for (let i = 0; i < 6; i++) await new Promise(r => requestAnimationFrame(r)); });
    for (const up of [0, 260]) {   // at the end, and a little above it, as when the thumbnail had to be scrolled to
      await f.evaluate(up => { landing = null; const s = document.getElementById('scroll'); s.scrollTop = s.scrollHeight - s.clientHeight - up; }, up); await settled();
      const was = await at(); assert.ok(was.end > 600 && was.end - was.y === up, JSON.stringify(was));
      await f.evaluate(() => [...document.querySelectorAll('#thread .hc')].find(x => x.innerText.includes('light.html')).click()); await settled(); assert.equal((await at()).w, 0);
      await f.click('#bClose'); await settled(); const now = await at();
      assert.equal(now.w, was.w); assert.ok(Math.abs(now.y - was.y) < 4, `${up} above the end: ${JSON.stringify([was, now])}`);
    }
  } finally { await offWall(); }
}));
