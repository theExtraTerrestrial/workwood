import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { readLog, addSession } from './sandbox.mjs';
import { sb, svc, page, sleep, until, state, session, idle, pending, newSession, fileOf, listed, ui, send, more, startNew } from './harness.mjs';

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
  // pointed at, the row has one button, clear of the time, which stays where it was
  await page.click(row); await page.mouse.move(700, 300); const time = () => page.locator(`${row} time`).boundingBox(), was = await time(); await page.hover(row);
  assert.deepEqual(await time(), was); assert.equal(await page.locator(`${row} time`).isVisible(), true); assert.equal(await page.locator(`${row} .sact > *`).count(), 1);
  const tick = await page.locator(`${row} [data-done]`).boundingBox(); assert.ok(tick.x >= was.x + was.width, 'clear of the time');
  if (process.env.SHOT_TICK) { await page.hover(`${row} [data-done]`); await page.waitForTimeout(700); await page.screenshot({ path: process.env.SHOT_TICK }); }
  await page.click(`${row} [data-done]`);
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
  await page.waitForSelector('#ntc:has-text("Readme tidy-up")'); await page.click('#ntc [data-nb=undo]');
  await page.waitForSelector(row + '.sel:not(.isdone)'); assert.equal((await listed(id)).done, false);     // back, and open again
  assert.equal(await page.locator('#ntc').isHidden(), true);
  await page.keyboard.press('Control+d'); await page.waitForFunction(r => !document.querySelector(r), row);
  await page.click('#bFind'); await page.fill('#fQ', 'readme tidy'); await page.waitForSelector(`#fList [data-find="${id}"] [data-reop]`);
  await page.hover(`#fList [data-find="${id}"]`); await page.click(`#fList [data-find="${id}"] [data-reop]`);
  await page.waitForSelector(row + '.sel:not(.isdone)'); assert.equal((await listed(id)).done, false);
});

ui('window: sessions done one after another are one notice, and its Undo brings them all back', async () => {
  const a = await newSession('done one'), b = await newSession('done two'); await idle(a); await idle(b); const row = id => `.sess[data-id="${id}"]`;
  await page.click(row(a)); await page.waitForFunction(id => V.sel === id && !V.loading, a); await page.keyboard.press('Control+d'); await page.waitForFunction(r => !document.querySelector(r), row(a));
  await page.click(row(b)); await page.waitForFunction(id => V.sel === id && !V.loading, b); await page.keyboard.press('Control+d');
  await page.waitForSelector('#ntc:has-text("2 sessions done")'); await page.click('#ntc [data-nb=undo]');
  await page.waitForSelector(row(b)); await page.waitForSelector(row(a) + '.sel'); assert.deepEqual([(await listed(a)).done, (await listed(b)).done], [false, false]);
  // beside the compact sidebar it stands above the message box; a reload in that shape works too
  await page.evaluate(() => { setSide('compact'); }); await page.reload(); await page.waitForSelector('.app.compact .main');
  await page.waitForFunction(() => A.ready && !V.loading); await page.evaluate(() => notice({ key: 't', t: 'Done', d: 'x' })); await page.waitForSelector('#ntc:visible');
  await page.waitForFunction(() => $('ntc').getBoundingClientRect().bottom <= document.querySelector('.composer').getBoundingClientRect().top);   // above the box, once that has its height
  if (process.env.SHOT_COMPACT) await page.screenshot({ path: process.env.SHOT_COMPACT });
  await page.evaluate(() => { ntDrop('t'); setSide('full'); });
});

ui('window: what needs you is on top, the longest waiting first, and goes back to its project once answered; projects stay where you drag them', async () => {
  const a = await newSession('please ASK first'); await pending(a);
  const b = await newSession('please ASK second'); await pending(b);
  const top = () => page.evaluate(() => { const out = []; let el = document.querySelector('#list .grp.needs'); for (const s of el?.nextElementSibling?.matches('section.nd') ? el.nextElementSibling.children : []) out.push(s.dataset.id); return out; });
  try {
    await page.waitForSelector(`.sess.need[data-id="${b}"]`);
    const l = await top(); assert.ok(l.indexOf(a) >= 0 && l.indexOf(a) < l.indexOf(b), l.join());
    assert.equal(await page.locator('.grp.needs .nn').innerText(), String(l.length));
    assert.equal(await page.locator(`.sess.need[data-id="${a}"]`).count(), 1);                             // loud on top, and quiet in its project
    assert.equal(await page.locator(`.sess.quiet[data-id="${a}"]:not(:has(.askl))`).count(), 1);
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
  await page.evaluate(() => loadDefaults());   // until then it shows what the session before had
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
    assert.match(await page.locator('#ccupd p').getAttribute('data-tip'), /Its own updates are off \(autoUpdates is false in ~\/\.claude\.json\)/);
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
  assert.equal(await page.evaluate(() => WK.get(+document.querySelector('.newline').nextElementSibling.dataset.k.slice(1)).says[0].text), 'Chatter reply 1.');   // the line it is folded into
  await page.click('#jump');                                                       // lands on the first new one, or the end when they all fit
  await page.waitForFunction(() => { const s = document.getElementById('scroll'), l = document.querySelector('.newline'); return Math.abs(s.scrollTop - (l.offsetTop - 16)) < 4 || s.scrollHeight - s.scrollTop - s.clientHeight < 4; });
  await page.waitForSelector('#jump', { state: 'hidden' });                        // read: the count is gone, and so is the mark at the bottom
  assert.equal(await page.locator('.newline').count(), 1);                         // the line keeps your place until you send something
  const id = await page.locator('.sess.sel').first().getAttribute('data-id'); await idle(id); await page.waitForSelector('#send[data-tip="Send"]');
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
  const id = await page.locator('.sess.sel').first().getAttribute('data-id'); await idle(id);
});

ui('window: at the end, a long new reply is brought in with its first line at the top of the view', async () => {
  await send('long CHATTER at the end');                                          // in the open conversation, so the reply arrives live
  await page.waitForFunction(() => document.querySelectorAll('.ai').length && [...document.querySelectorAll('.ai')].filter(e => e.textContent.startsWith('Chatter opening,')).length === 2);
  await page.waitForFunction(() => { const s = document.getElementById('scroll'), el = [...document.querySelectorAll('.ai')].filter(e => e.textContent.startsWith('Chatter opening,')).pop();
    const y = el.getBoundingClientRect().top - s.getBoundingClientRect().top; return y > 0 && y < 80; });
  const id = await page.locator('.sess.sel').first().getAttribute('data-id'); await idle(id);
});

ui('window: at the end, the view follows the work: new chapters never take it back up, a long reply gives way to the work after it, and a growing message box keeps the end', async () => {
  const left = () => page.evaluate(() => { const s = document.getElementById('scroll'); return Math.round(s.scrollHeight - s.scrollTop - s.clientHeight); });
  await startNew('before the chapters'); await idle(await page.waitForFunction(() => V.sel).then(h => h.jsonValue())); await page.waitForSelector('.ai:has-text("Echo: before the chapters")');
  await send('some CHAPTERS please'); const words = n => page.waitForFunction(n => V.items.some(it => it.text === `Chapter ${n} begins.`), n);
  await page.waitForFunction(() => { const s = document.getElementById('scroll'), el = [...document.querySelectorAll('.ai')].find(e => e.textContent.startsWith('The plan,'));
    if (!el) return false; const y = el.getBoundingClientRect().top - s.getBoundingClientRect().top; return y > 0 && y < 80; });   // read from its first line
  await words(1); await page.waitForSelector('.acts.live [data-tools]'); assert.ok(await left() < 4, 'the work after it is followed');
  await page.click('.acts.live>.w1 [data-tools]'); await page.waitForSelector('.acts.live.open');
  await page.evaluate(() => { const s = document.getElementById('scroll'); s.scrollTop = s.scrollHeight;
    window.__ups = []; let was = s.scrollTop; s.addEventListener('scroll', () => { if (s.scrollTop < was - 40 && s.scrollHeight - s.scrollTop - s.clientHeight > 4) window.__ups.push([was, s.scrollTop]); was = s.scrollTop; }); });
  for (const n of [2, 3, 4]) { await words(n); await sleep(100); assert.ok(await left() < 4, 'at the end as chapter ' + n + ' begins'); }
  const id = await page.locator('.sess.sel').first().getAttribute('data-id'); await idle(id);
  assert.ok(await page.evaluate(() => document.querySelector('.acts.open').offsetHeight > document.getElementById('scroll').clientHeight), 'the work is taller than the view');
  assert.deepEqual(await page.evaluate(() => window.__ups), []);
  await page.evaluate(() => { const s = document.getElementById('scroll'); s.scrollTop = s.scrollHeight; });
  await page.fill('#input', 'line\n'.repeat(20)); await page.waitForFunction(() => { const s = document.getElementById('scroll'); return s.scrollHeight - s.scrollTop - s.clientHeight < 4; });
  await page.evaluate(() => { document.getElementById('scroll').scrollTop = 0; }); await page.fill('#input', '');
  await page.fill('#input', 'line\n'.repeat(20)); await sleep(200); assert.equal(await page.evaluate(() => document.getElementById('scroll').scrollTop), 0);   // reading further up: left alone
  await page.fill('#input', '');
});

ui('window: the context figure opens what fills it, and can compact the conversation', async () => {
  const id = await page.locator('.sess.sel').first().getAttribute('data-id'), asked = () => readLog(sb).filter(l => l.includes(`resume=${id}`) && l.includes('model=default')).length;
  const all = path.join(sb.home, '.claude', 'projects'), file = fs.readdirSync(all).map(d => path.join(all, d, id + '.jsonl')).find(f => fs.existsSync(f));
  const before = asked(), last = Math.max(...fs.readFileSync(file, 'utf8').split('\n').filter(l => l.includes('"type":"assistant"')).map(l => Date.parse(JSON.parse(l).timestamp))); assert.ok(last > 0);
  await until(async () => (await listed(id)).reply?.at >= last, 'the last reply to be in the list');   // the answer holds until the next one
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
  const first = await page.locator('.sess.sel').first().getAttribute('data-id'); await idle(first);
  await page.click('#pCtx'); await page.waitForSelector('#mCtx [data-handoff]');
  assert.deepEqual(await page.locator('#mCtx .item.act2 b').allInnerTexts(), ['Continue in a new session', 'Summarise to make room']);
  await page.click('#mCtx [data-hpick]'); await page.click('#mHand [data-hm="haiku"]');   // for this handoff only
  assert.match(await page.locator('#mCtx [data-hpick]').innerText(), /^Haiku · medium$/);
  const before = readLog(sb).length;
  await page.click('#mCtx [data-handoff]');
  await page.waitForSelector('.wtg:has-text("Writing the recap for a new session"):has-text("Haiku · medium")');
  await page.fill('#input', 'Then the changelog');                                          // half written while the recap is
  await page.waitForSelector('.rcc:has-text("The parser is two parts now.")', { timeout: 30000 });
  assert.equal(await page.inputValue('#input'), 'Then the changelog');
  // the recap, with what waits for you; the session it is about stays open above it
  await page.waitForFunction(() => V.thread?.n === 2); await page.waitForSelector('.pst .psh:has-text("The parser in two")');
  await page.waitForSelector('.pst .me:has-text("a HANDOFF_SLOW test")'); await page.waitForSelector('.rcc .rwt:has-text("Shall I write the tests next?")');
  await page.click('.rcc [data-rct="all"]'); await page.waitForSelector('.rcc:has-text("A parser that is easy to change."):has-text("The old API stays.")');
  await page.click('.rcc [data-hand]'); await page.waitForSelector('.hoff:has-text("Keep the old API")'); await page.click('.rcc [data-hand]');
  // a long path in it breaks onto the next line, and does not run over the picture beside it
  await page.click('.rcc [data-rct="last"]'); await page.waitForSelector('.rcb > ul li');
  assert.ok(await page.evaluate(() => { const r = document.querySelector('.rcb'), one = r.classList.contains('one'), li = r.querySelector('li'), was = li.innerHTML; r.classList.remove('one'); li.innerHTML = '<code>db/migrate/20261230170854_' + 'widen_notification_run_recipients_'.repeat(6) + '.rb</code>'; const u = r.querySelector('ul'), ok = u.scrollWidth <= u.clientWidth && li.firstChild.getBoundingClientRect().right <= u.getBoundingClientRect().right + 1; li.innerHTML = was; r.classList.toggle('one', one); return ok; }));
  // staying leaves it as it was; handed off again, a message sent while the recap is written begins the new session
  await page.click('.rcc [data-rstay]'); await page.waitForSelector('.rcc', { state: 'detached' });
  await page.waitForSelector('#thread>.me:has-text("a HANDOFF_SLOW test")'); assert.equal(await page.evaluate(() => V.thread), null);
  await page.fill('#input', '');
  await page.click('#pCtx'); await page.click('#mCtx [data-hpick]'); await page.click('#mHand [data-hm="haiku"]'); await page.click('#mCtx [data-handoff]');
  await page.waitForSelector('.wtg'); await page.fill('#input', 'Now the changelog'); await page.press('#input', 'Enter');
  await page.waitForSelector('.me.later:has-text("Now the changelog")');
  await page.waitForSelector('#thread>.ai:has-text("Echo: Now the changelog")', { timeout: 30000 });
  assert.equal(await page.locator('#thread .me:has-text("Now the changelog")').count(), 1);
  assert.ok(readLog(sb).slice(before).some(l => /model=haiku effort=medium .*persist=no/.test(l)));
  await page.waitForSelector('.jn:has-text("Session 2")');                                   // you carried on: the recap is one line
  await page.waitForFunction(() => document.querySelectorAll('.sess.sel.quiet .thr i').length === 2);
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
  const second = await page.locator('.sess.sel').first().getAttribute('data-id'); await idle(second);
  await send('/handoff go on with the docs');
  await page.waitForFunction(() => V.thread?.n === 3, null, { timeout: 30000 });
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
  await idle(await page.locator('.sess.sel').first().getAttribute('data-id'));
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
  await startNew('long CHATTER before the thread goes on'); const old = await page.locator('.sess.sel').first().getAttribute('data-id'); await idle(old);
  const atEnd = () => page.evaluate(() => { const s = document.getElementById('scroll'); return s.scrollHeight - s.clientHeight > 100 && s.scrollHeight - s.scrollTop - s.clientHeight < 4; });
  const opened = async () => { await page.waitForSelector('.pst .psh'); await sleep(500); };
  await send('/handoff a short one'); await page.waitForFunction(() => V.thread?.n === 2, null, { timeout: 30000 });
  await page.waitForSelector('#thread>.ai:has-text("Echo: a short one")'); await opened();
  assert.ok(await atEnd(), 'after the first message');
  const next = await page.locator('.sess.sel').first().getAttribute('data-id'); await idle(next);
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
  await page.waitForSelector('.rcc:has-text("The parser is two parts now.")', { timeout: 30000 });
  await page.click('.rcc [data-rstay]'); await page.waitForSelector('.rcc', { state: 'detached' });
});

ui('window: a page in a thumbnail that brings something of its own into view does not move the conversation, nor take the focus', async () => {
  const size = page.viewportSize();
  await startNew('please build a MOCKUP'); await page.waitForSelector('.hero.n3'); const id = await page.locator('.sess.sel').first().getAttribute('data-id'); await idle(id);
  const file = await page.locator('.hero .hc:has-text("light.html")').getAttribute('data-open');
  try {
    await page.setViewportSize({ width: size.width, height: 520 });   // the thumbnail begins above what is in view
    const calls = ["b.scrollIntoView({ block: 'start' })", 'b.scrollIntoViewIfNeeded()', 'b.focus()', "location.hash = 'b'"];
    for (const call of calls) {
      fs.writeFileSync(file, `<!doctype html><button id="b">top</button><div style="height:3000px"></div><script>const b = document.getElementById('b'), told = []; onhashchange = () => told.push(location.hash);
        setTimeout(() => { ${call}; setTimeout(() => { document.body.dataset.did = document.compatMode + told; }, 200); }, 300);</script>`);
      await page.evaluate(id => openSession(id), sb.sessions.alphaLive); await page.waitForSelector('.me:has-text("alpha readme")');
      await page.evaluate(id => openSession(id), id); await page.waitForSelector('.hero.n3'); await page.locator('#input').focus();
      const body = page.frameLocator('.hero .hc:has-text("light.html") iframe').locator('body[data-did]'); await body.waitFor({ state: 'attached' });
      assert.equal(await body.getAttribute('data-did'), 'CSS1Compat' + (call.includes('hash') ? '#b' : ''), call);   // drawn as the file says, and told of its #name once
      const at = await page.evaluate(() => { const s = document.getElementById('scroll'); return { room: s.scrollHeight - s.clientHeight, gap: s.scrollHeight - s.scrollTop - s.clientHeight, on: document.activeElement.id }; });
      assert.ok(at.room > 100 && at.gap < 4 && at.on === 'input', `${call}: ${JSON.stringify(at)}`);
    }
  } finally { await page.setViewportSize(size); }
});

ui('window: a preview that hides the conversation and gives it back at another width leaves you where you were: at the end, or at what you were reading', async () => {
  await startNew(Array.from({ length: 700 }, (_, i) => 'word' + i).join(' ')); const id = await page.locator('.sess.sel').first().getAttribute('data-id'); await idle(id);
  await send('please build a MOCKUP'); await page.waitForSelector('.hero.n3'); await idle(id);
  const width = () => page.evaluate(() => document.getElementById('scroll').clientWidth);
  const settled = () => page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r)))));
  const gap = () => page.evaluate(() => { const s = document.getElementById('scroll'); return s.scrollHeight - s.scrollTop - s.clientHeight; });
  // opened from the page itself: a mouse of the test first scrolls the card fully into view, and that place is then rightly kept
  const show = () => page.evaluate(() => [...document.querySelectorAll('#thread .hc')].find(x => x.innerText.includes('light.html')).click()), wide = await width();
  await page.evaluate(() => { landing = null; const s = document.getElementById('scroll'); s.scrollTop = s.scrollHeight; }); await settled();
  await show(); assert.equal(await width(), 0);                                       // full width: the conversation is hidden
  await page.click('#bFull'); await settled(); assert.ok(await width() > 0 && await width() < wide - 100); assert.ok(await gap() < 4, `beside the preview: ${await gap()}`);
  await page.click('#bFull'); await page.click('#bClose'); await settled(); assert.equal(await width(), wide); assert.ok(await gap() < 4, `closed: ${await gap()}`);
  await show(); await settled(); assert.equal(await width(), 0); await page.click('#bClose'); await settled(); assert.ok(await gap() < 4, `closed from full width: ${await gap()}`);
  // reading further up: the mockups' own message stays where it stood
  const y = () => page.evaluate(() => { const s = document.getElementById('scroll'); return [...document.querySelectorAll('#thread .me')].at(-1).getBoundingClientRect().top - s.getBoundingClientRect().top; });
  const size = page.viewportSize();
  try {
    await page.setViewportSize({ width: size.width, height: 420 }); await settled();
    await page.evaluate(() => { landing = null; const s = document.getElementById('scroll'), m = [...document.querySelectorAll('#thread .me')].at(-1); s.scrollTop += m.getBoundingClientRect().top - s.getBoundingClientRect().top - 60; }); await settled();
    assert.ok(await gap() > 200); const at = await y();
    await show(); assert.equal(await width(), 0);
    await page.click('#bFull'); await settled(); assert.ok(Math.abs(await y() - at) < 60, `beside the preview: ${at} -> ${await y()}`);
    await page.click('#bFull'); await page.click('#bClose'); await settled(); assert.ok(Math.abs(await y() - at) < 60, `closed: ${at} -> ${await y()}`);
  } finally { await page.setViewportSize(size); }
});

ui('window: an earlier session of a thread shows its files from where it may: a picture it made outside the project loads, and opens', async () => {
  await startNew('MOCKUP OUTSIDE');
  await page.waitForSelector('.ai:has-text("Both directions are ready")');
  const first = await page.locator('.sess.sel').first().getAttribute('data-id'); await idle(first);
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
    const tile = page.locator('#list [data-fly$="/beta"]'), n = await page.evaluate(k => A.sessions.filter(s => !s.done && s.root === k).length, sb.projects.beta);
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
    await find('approve'); assert.deepEqual(await rows(), ['Offer Bypass mode', 'Open any site without asking']);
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
    const box = s => page.locator(s).boundingBox(), m = await until(() => box('#spage .pmm'), 'the menu'), g = await box('#dlg');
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
  assert.deepEqual(await page.locator('#stabs').evaluate(t => [...t.children].map(c => c.tagName === 'I' ? '—' : c.textContent)), ['General', 'Sessions', 'Computer use', 'Speech', 'Notifications', 'Phone', 'Look', '—', 'Profiles', 'Skills', 'Reports', 'About']);
  await page.click('#stabs [data-st="6"]'); await page.waitForSelector('#spage .lgrp:has-text("Dictation")');
  await page.selectOption('#sLang', 'german');
  await page.click('#stabs [data-st="5"]'); await page.waitForSelector('#spage [data-set="bypass"]');
  assert.deepEqual(await page.locator('#spage .lgrp').allInnerTexts(), ['Limits', 'Up next', 'Handoff']);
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
  const id = addSession(sb, 'beta', 'other', 'Earlier work', 'ok', 5, { stop: 'authentication_failed' });
  await idle(await newSession('nudge a refresh')); await until(() => listed(id), 'the session from before', 30000);
  await svc.call(`sessions/${id}/done`, { on: false });   // quiet sessions clear themselves: back to the inbox
  await page.click(`.sess[data-id="${id}"]`);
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
