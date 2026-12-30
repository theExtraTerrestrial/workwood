import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { startService, readLog } from './sandbox.mjs';
import { sb, svc, browser, page, sleep, until, state, session, idle, newSession, fileOf, PNG, ui, send, more, startNew } from './harness.mjs';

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

ui('window: the message box follows what is dictated, unless you scrolled up in it; in a narrow window nothing of it stands outside the box', async () => {
  const size = page.viewportSize();
  try {
    await page.click(`.sess[data-id="${sb.sessions.alphaLive}"]`); await page.waitForSelector('.me:has-text("Tidy the alpha readme")');
    await page.fill('#input', Array.from({ length: 30 }, (_, i) => 'line ' + i).join('\n')); await page.evaluate(() => { document.getElementById('input').scrollTop = 0; });
    await page.click('#mic'); await page.waitForFunction(() => /dictated words/.test(document.getElementById('input').value));
    const left = () => page.evaluate(() => { const i = document.getElementById('input'); return i.scrollHeight - i.scrollTop - i.clientHeight; });
    assert.ok(await left() < 4);
    await page.evaluate(() => { showSaid(R, 'and a good deal more '.repeat(60)); }); assert.ok(await left() < 4);
    await page.evaluate(() => { document.getElementById('input').scrollTop = 50; showSaid(R, 'and more '.repeat(200)); });
    assert.equal(await page.evaluate(() => document.getElementById('input').scrollTop), 50);
    await page.keyboard.press('Escape'); await page.waitForSelector('#voice', { state: 'hidden' }); await page.fill('#input', '');
    // a new session as the Wall shows it, three side by side
    await page.click('#newSess'); await page.waitForSelector('#sProject:not([hidden])'); await page.click('#mic'); await page.waitForSelector('#box.rec');
    for (const w of [480, 430, 390]) {
      const out = await page.evaluate(async w => { const c = document.querySelector('.composer'); c.style.width = w + 'px'; c.style.padding = '8px 10px 10px'; await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
        const b = document.getElementById('box').getBoundingClientRect(), T = document.getElementById('vtime');
        return { out: [...document.querySelectorAll('#box .row button, #vtime, #wave')].filter(e => e.getClientRects().length && !e.closest('.pop')).filter(e => { const r = e.getBoundingClientRect(); return r.left < b.left || r.right > b.right - 4; }).map(e => e.id), cut: T.scrollWidth > T.clientWidth, wave: document.getElementById('wave').clientWidth }; }, w);
      assert.deepEqual(out.out, [], w + ' wide'); assert.equal(out.cut, false, 'the time is whole, ' + w + ' wide'); assert.ok(out.wave >= 15, `a waveform is left, ${w} wide: ${out.wave}`);
      if (process.env.DICT_SHOT) await page.locator('#box').screenshot({ path: `${process.env.DICT_SHOT}-${w}.png` });
    }
    await page.keyboard.press('Escape'); await page.waitForSelector('#voice', { state: 'hidden' });
  } finally { await page.evaluate(() => { document.querySelector('.composer').removeAttribute('style'); }); await page.setViewportSize(size); }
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
  await page.click('.acts.live .act'); const step = page.locator('.step:has-text("Build slowly")');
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
  const rid = await page.locator('.sess.sel').first().getAttribute('data-id');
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
  const id = await page.locator('.sess.sel').first().getAttribute('data-id');              // a session not started shows no rail from the one before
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
  const id = await page.locator('.sess.sel').first().getAttribute('data-id'); await idle(id); await page.waitForSelector('#send[data-tip="Send"]');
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
  await idle(await page.locator('.sess.sel').first().getAttribute('data-id'));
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
  const id = await page.locator('.sess.sel').first().getAttribute('data-id'); await idle(id);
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
  await idle(await page.locator('.sess.sel').first().getAttribute('data-id'));   // its end may stage the page again, finding afresh from the first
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
  const id = await page.locator('.sess.sel').first().getAttribute('data-id'), plan = path.join((await state()).sessions.find(s => s.id === id).cwd, 'plan.md');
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
  await page.click('#spage [data-tscale="30"]'); await page.waitForSelector('#spage .heat .c.v1, #spage .heat .c.v2, #spage .heat .c.v3, #spage .heat .c.v4');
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
  // oldest first as the list has them, once their replies are read: this computer's clock may step back between two
  await until(async () => (await state()).sessions.filter(s => ids.includes(s.id) && s.reply).length === 5, 'their replies');
  { const l = (await state()).sessions.sort((a, b) => b.mts - a.mts).map(s => s.id); ids.sort((a, b) => l.indexOf(b) - l.indexOf(a)); }
  try {
    await page.evaluate(ids => { for (const s of A.sessions) if (ids.includes(s.id)) s.unread = false; V.more = {}; renderList(); }, ids);
    for (const id of ids) await svc.call(`sessions/${id}/seen`, {});
    await page.waitForFunction(([a, b]) => !document.querySelector(a) && document.querySelector(b), [row(ids[0]), row(ids[4])]);
    assert.match(await page.locator(more).innerText(), /^\d+ more$/);
    await page.click(more); await page.waitForSelector(row(ids[0])); assert.equal(await page.locator(more).innerText(), 'Show fewer');
    await page.click(row(ids[0]), { button: 'right' }); await page.click('#smenu [data-do=pin]');
    await until(async () => (await state()).prefs.pinned.includes(ids[0]), 'the pin to be saved');
    await page.click(more); await page.waitForFunction(([k, id]) => document.querySelector(`#list .grp[data-grp="${k}"]`).nextElementSibling.dataset.id === id, [sb.projects.alpha, ids[0]]);
    await page.click(row(ids[0]), { button: 'right' }); await page.click('#smenu button:has-text("Unpin")');
    await until(async () => !(await state()).prefs.pinned.includes(ids[0]), 'the pin to go');
  } finally {
    await page.evaluate(ks => { V.more = Object.fromEntries(ks.map(k => [k, 1])); localStorage.setItem('ww.more', JSON.stringify(V.more)); renderList(); }, [sb.projects.alpha, sb.projects.beta]);
    for (const id of ids) await svc.call(`sessions/${id}/delete`, {});
  }
});
