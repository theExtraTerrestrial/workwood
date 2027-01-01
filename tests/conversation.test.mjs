import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import http from 'node:http';
import { readLog, setLive, addSession, upstreamCommit } from './sandbox.mjs';
import { sb, svc, page, sleep, until, state, session, idle, pending, newSession, type, test, ui, send, startNew, open, wide } from './harness.mjs';

ui('window: an update shows as a card above the sidebar footer; Update pulls it, Later hides it, Settings says where things stand', async () => {
  const head = () => execFileSync('git', ['-C', sb.app, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
  // two changes upstream, and a package-lock.json npm rewrote, which is no edit and does not stop the pull
  upstreamCommit(sb, 'One more thing'); const tip = upstreamCommit(sb, 'Two more things');
  fs.appendFileSync(path.join(sb.app, 'package-lock.json'), '\n');
  assert.equal((await svc.call('update/check', {})).body.state, 'ready');
  await page.waitForSelector('#upd:visible');
  assert.match(await page.locator('#upd b').innerText(), /Update ready/);
  assert.match(await page.locator('#upd small').innerText(), /2 new changes|Stops/);
  const box = await page.locator('#slot .ncard').boundingBox(), foot = await page.locator('.side-foot').boundingBox();
  const list = await page.locator('#list').boundingBox();
  assert.ok(box.y + box.height <= foot.y && list.y + list.height <= box.y, 'the card sits above the footer, below the list');
  // a session marked done takes the same place, exactly, with an edge behind it; the list does not move, and the update comes back
  await page.evaluate(() => { const s = id => ({ id, title: 'Made up ' + id, cwd: '/nowhere/' + id }); doneNotice(s('x1')); doneNotice(s('x2')); });
  await page.waitForSelector('#ntc.over:has-text("2 sessions done")');
  assert.deepEqual(await page.locator('#ntc').boundingBox(), box, 'in the same place');
  assert.deepEqual(await page.locator('#list').boundingBox(), list, 'the list stands still'); assert.equal(await page.locator('#upd').isVisible(), false);
  if (process.env.SHOT_NOTICE) await page.screenshot({ path: process.env.SHOT_NOTICE });
  await page.evaluate(() => doneBack('x1')); await page.waitForSelector('#ntc:has-text("Made up x2")');   // one brought back is no longer counted
  await page.evaluate(() => { NT.l[0].left = 0; NT.run = null; ntRun(); });
  await page.waitForSelector('#ntc', { state: 'hidden' }); await page.waitForSelector('#upd:visible');
  // the pointer on the update: a brief one waits until it leaves, so Restart does not change under it
  await page.hover('#upd b'); await page.evaluate(() => notice({ key: 't', t: 'Later', d: 'x' })); assert.equal(await page.locator('#ntc').isHidden(), true);
  await page.mouse.move(700, 300); await page.waitForSelector('#ntc:has-text("Later")'); await page.evaluate(() => ntDrop('t'));
  // two updates are one row, until Show
  await page.evaluate(() => { window.ccWas = A.claudeCode; A.claudeCode = { state: 'ready', latest: '9.9.9' }; renderUpd(); });
  await page.waitForSelector('#slot:has-text("2 updates")'); assert.deepEqual(await page.locator('#list').boundingBox(), list);
  await page.click('#slot [data-nopen]'); await page.waitForSelector('#upd:visible'); await page.waitForSelector('#ccupd:visible'); assert.deepEqual(await page.locator('#list').boundingBox(), list);
  await page.evaluate(() => { A.claudeCode = window.ccWas; renderUpd(); });
  // no window around the page (a browser tab), so it updates and then asks for a restart by hand
  await page.click('#upd [data-u=go]');
  await page.waitForSelector('#upd b:has-text("Updated")');
  assert.match(await page.locator('#upd small').innerText(), /Restart Workwood to use it/);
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
    return { over: sup.scrollWidth - sup.clientWidth, bars: shown('#lim .bar'), eff: shown('#pModel .eff'), d7: [...document.querySelectorAll('#lim .lm')].filter(m => m.getClientRects().length).length,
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

ui('window: a reply with a list inside a list shows it nested', async () => {
  const id = await newSession('nested\n\n- Output:\n  - a successful one\n  - a failed one\n    1. deeper\n- Back out'), row = `.sess[data-id="${id}"]`;
  await idle(id); await page.waitForSelector(row); await page.click(row);
  await page.waitForSelector('.ai ul');
  assert.deepEqual(await page.locator('.ai > ul > li').evaluateAll(l => l.map(li => li.firstChild.textContent.trim())), ['Output:', 'Back out']);
  assert.deepEqual(await page.locator('.ai > ul > li > ul > li').evaluateAll(l => l.map(li => li.firstChild.textContent.trim())), ['a successful one', 'a failed one']);
  assert.equal(await page.locator('.ai ul ul ol li').innerText(), 'deeper');
});

// What works is one line in the sidebar until it is opened; there a session says what it is doing.
const openWork = () => page.evaluate(() => { V.fold.work = false; renderList(); });
ui('window: background work: a tray over the message box that opens to a row per task, a badge in the sidebar, each task\'s output in the side panel', async () => {
  const id = await newSession('start BACKGROUND work'), row = `.sess[data-id="${id}"]`;
  await page.waitForSelector(row); await page.click(row);
  await openWork();
  await page.waitForSelector('#tray .tl:has-text("2 running")');
  assert.equal(await page.locator('#tray .bt1').count(), 0, 'the tray starts closed');
  assert.equal(await page.locator('#tray .tnm').innerText(), 'Start the dev server · Watch the tests');
  await page.waitForSelector(`${row} .l2:has-text("2 still running")`);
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
  await page.waitForFunction(r => ![...document.querySelectorAll(r + ' .l2')].some(x => /still running/.test(x.textContent)), row);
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
    await page.click('.acts.live .act'); await lit('the tests');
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
    assert.equal((await rows()).length, 1); assert.match((await rows())[0], /^ok: Edited app\.css, /);
    assert.equal(await page.locator('.step .stepn').innerText(), '4 parts');                // it says it has more under it
    assert.ok(await page.evaluate(() => { const n = document.querySelector('.step .stepn'), v = n.querySelector('svg').getBoundingClientRect(), r = n.getBoundingClientRect(); return r.height < 24 && v.top >= r.top && v.bottom <= r.bottom && getComputedStyle(n).backgroundColor === 'rgba(0, 0, 0, 0)'; }), 'the count and its arrow are on one line');
    // the parts, the time and the mark keep their place from line to line, whatever a line has of them
    const slots = await page.evaluate(() => {
      const box = document.createElement('div'), t = Date.now(), parts = n => Array.from({ length: n }, () => ({ v: 'Running', p: 'Ran', b: 'Run', w: 'it', r: [0, 1], s: t, e: t }));
      box.style.width = '560px'; document.querySelector('.acts').append(box);
      box.innerHTML = [{ ms: 300, n: 2 }, { ms: 132000, n: 12 }, { ms: 29000 }, { n: 5 }, { ms: 3599000, n: 3, state: 'bad' }, { ms: 900, state: 'bad' }]
        .map((o, i) => stepHtml({ id: 'slot' + i, group: 'run', what: 'A step', cmd: 'x', state: o.state || 'ok', code: 3, start: o.ms && t - o.ms, end: o.ms && t, parts: o.n && parts(o.n) }, false)).join('');
      const at = (q, side) => [...new Set([...box.querySelectorAll('.sth ' + q)].map(e => Math.round(e.getBoundingClientRect()[side])))];
      const r = { rows: box.querySelectorAll('.sth').length, arrow: at('.stepn svg', 'right'), timeLeft: at('.el', 'left'), timeRight: at('.el', 'right'), mark: at('.stk1', 'left'), tag: at('.stt', 'right') };
      box.remove(); return r;
    });
    assert.equal(slots.rows, 6); for (const k of ['arrow', 'timeLeft', 'timeRight', 'mark', 'tag']) assert.equal(slots[k].length, 1, k + ' jumps: ' + JSON.stringify(slots));
    if (process.env.SHOT_CHAIN) await page.screenshot({ path: process.env.SHOT_CHAIN.replace('.png', '-shut.png') });
    await page.focus('.step .sth'); await page.keyboard.press('Enter');
    await page.waitForSelector('.sth[aria-expanded=true] .stepn'); assert.equal(await page.locator('.pts .stepn').count(), 0);
    assert.deepEqual((await rows()).slice(1), ['ok: Edited app.css', 'ok: Ran the tests', 'ok: Ran npm run build', 'ok: Ran npm run publish']);
    await page.click('.pts .sth:has-text("npm run build")'); await page.waitForSelector('.pts .cbk:has-text("npm run build")');
    // the part that failed, and what did not run for it
    const bad = path.join(gates, 'bad'); fs.mkdirSync(bad);
    const id2 = await newSession('CHAIN ' + bad), row2 = `.sess[data-id="${id2}"]`; await page.waitForSelector(row2); await page.click(row2);
    await page.click('.acts.live .act'); await lit('the tests'); go(bad, 'test', 3); await page.waitForSelector('.ai:has-text("Chain done.")'); await idle(id2);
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
  await page.evaluate(() => document.getElementById('gistT')?.remove());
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

ui('window: the steps of a running turn, opened: an item each, with its time, its command a click away; a failure shows its end; one command stops on its own', async () => {
  const id = await newSession('run COMMANDS'), row = `.sess[data-id="${id}"]`;
  await page.waitForSelector(row); await page.click(row);
  await page.waitForSelector('.acts.live .w1 .stx'); assert.equal(await page.locator('.step').count(), 0);   // one line, with a Stop for what runs
  await page.click('.acts.live .act'); await page.waitForSelector('.step.s-run .stx');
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
  const note = await page.locator('.step.s-run .stl').first().boundingBox(); assert.ok(note.height > 10 && note.height < 24 && note.width > 60, 'the limit is on one line: ' + JSON.stringify(note));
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
  await idle(id); await page.waitForSelector('.acts.open:not(.live)');               // what you opened stays open once the turn is over
  assert.equal(await page.locator('.step.s-stop .stt').innerText(), 'stopped');
  assert.equal(await page.locator('.step.s-stop .cbo pre').innerText(), 'Terminated');
});

ui('window: a turn is one line, the same while it works and when it is done: nothing around it moves; opened, it stays open', async () => {
  const id = await newSession('MANYSTEPS'), row = `.sess[data-id="${id}"]`, shot = async n => { if (process.env.SHOT_STEPS) await page.screenshot({ path: process.env.SHOT_STEPS.replace('.png', `-${n}.png`) }); };
  // where the line is and how high, at every change of the conversation
  await page.evaluate(() => { const S = window.__line = []; window.__lineOb = new MutationObserver(() => { const e = document.querySelector('#thread .w1 .act, #thread .acts .act'); if (!e) return; const r = e.getBoundingClientRect(), t = document.getElementById('thread').getBoundingClientRect(); S.push([Math.round(r.top - t.top), Math.round(r.height)].join()); }); window.__lineOb.observe(document.getElementById('thread'), { childList: true, subtree: true }); });
  await page.waitForSelector(row); await page.click(row);
  await page.waitForSelector('.acts.live .w1:has-text("Open every page")'); await shot('now');
  assert.deepEqual(await page.evaluate(() => ['.w1', '.step', '.ai', '.w1 ww-dots[st=work]', '.w1 [data-stopstep]'].map(q => document.querySelectorAll('#thread ' + q).length)), [1, 0, 0, 1, 1]);
  assert.match((await page.locator('.w1 .wktot').innerText()).replace(/\s+/g, ' '), /^\d+s · 13 steps$/);   // a failure is told inside, where it happened
  assert.deepEqual(await page.locator('.w1 > .stx').evaluateAll(l => l.map(b => [b.innerText, b.getAttribute('aria-label')])), [['', 'Run in the background'], ['', 'Stop this command']]);
  await page.click('.w1 [data-stopstep]');
  await page.waitForSelector('.ai:has-text("Every view is checked.")'); await idle(id); await page.waitForSelector('.act:has-text("Worked")');
  const at = await page.evaluate(() => { window.__lineOb.disconnect(); return window.__line; });
  assert.equal(new Set(at).size, 1, 'one place and one height: ' + [...new Set(at)].join(' / ')); assert.ok(at.length > 3);
  // over: a time on every stretch, the longest one marked, together about what the turn took
  await page.click('.acts .act'); const T = (await page.locator('.chb .el').allInnerTexts()).map(parseFloat);
  assert.equal(T.length, 2); assert.ok(T[0] >= 1 && T[1] >= 1, T.join()); assert.equal(await page.locator('.ch.long').count(), 1);
  assert.deepEqual(await page.locator('.ch.long').evaluate(e => [getComputedStyle(e).position, getComputedStyle(e).pointerEvents]), ['static', 'auto']);   // the star chart's styles are not for these
  await page.click('.chb:has-text("Now every view")'); await shot('done');
  assert.equal(await page.locator('.ch.open .step').count(), 12);
  // the stretches are a card of their own on the page, and opened steps a well in it
  const bg = await page.evaluate(() => ['#thread .chl', '#thread .ch.open>.steps', '.main'].map(q => getComputedStyle(document.querySelector(q)).backgroundColor));
  assert.equal(new Set(bg).size, 3, bg.join()); assert.ok(!bg.includes('rgba(0, 0, 0, 0)'), bg.join());
  assert.match(await page.locator('.chend').innerText(), /Fold 12 steps\s+\d/);
  await page.click('.chend'); assert.equal(await page.locator('.ch.open').count(), 0);
  // opened while it works: the newest stretch is open, and stays so when the turn ends
  const id2 = await newSession('MANYSTEPS'), row2 = `.sess[data-id="${id2}"]`; await page.waitForSelector(row2); await page.click(row2);
  await page.waitForSelector('.acts.live .w1:has-text("Open every page")'); await page.click('.acts.live .act');
  await page.waitForSelector('.ch.open [data-step="toolu_long"].s-run'); assert.equal(await page.locator('.ch.open').count(), 1); await shot('open');
  assert.deepEqual(await page.locator('.chb b').allInnerTexts(), ['1 failed']);
  await page.click('.ch [data-stopstep]'); await page.waitForSelector('.ai:has-text("Every view is checked.")'); await idle(id2);
  assert.equal(await page.locator('.acts.open:not(.live) .ch.open .step').count(), 12);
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

ui('window: the pickers under the message box are one line, and stay with the compact sidebar', async () => {
  const picks = ['#pProfile', '#pMode', '#pModel', '#pCtx'];
  const look = () => page.evaluate(l => l.map(q => { const e = document.querySelector(q), r = e.getBoundingClientRect(), s = e.closest('.slot').getBoundingClientRect(); return [q, r.width > 0, s.height - r.height < 8]; }), picks);
  const right = picks.map(q => [q, true, true]);
  try {
    await page.evaluate(() => setSide('full')); await page.waitForSelector('.app:not(.compact)'); assert.deepEqual(await look(), right);
    await page.evaluate(() => setSide('compact')); await page.waitForSelector('.app.compact'); assert.deepEqual(await look(), right);
    await page.click('#pModel'); await page.waitForSelector('#mModel [data-v="claude-sonnet-5-5"]'); await page.keyboard.press('Escape');
  } finally { await page.evaluate(() => setSide('auto')); }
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
  const id = await page.locator('.sess.sel').first().getAttribute('data-id'), p = await pending(id);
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
  assert.equal(await page.locator('.sess.sel.wait.need').count(), 1);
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
  await openWork(); await page.waitForSelector('.sess.sel .l2:has-text("Running Wait a long time")');
  assert.equal(await page.locator(`.sess[data-id="${sb.sessions.alphaOutside}"] .l2`).innerText(), 'In a terminal · working');
  await page.evaluate(() => document.activeElement?.blur()); await page.keyboard.press('b');
  await page.waitForSelector('.app.compact'); assert.equal(await page.locator('.sess .l2').count(), 0);
  await page.keyboard.press('b'); await page.waitForSelector('.app:not(.compact)');
  await page.click('#send'); await page.waitForSelector('.sys:has-text("Interrupted")');
  await page.waitForFunction(() => !document.querySelector('.sess.sel .l2'));       // it goes when the session stops
  await page.evaluate(() => { delete V.fold.work; renderList(); });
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
  const wt = path.join(sb.home, 'workspace', 'beta-login-fix');
  execFileSync('git', ['-C', sb.projects.beta, 'worktree', 'add', '-q', '-b', 'login-fix', wt], { env: { ...process.env, HOME: sb.home, GIT_CONFIG_NOSYSTEM: '1' }, stdio: 'ignore' });
  await until(async () => (await state()).projects.some(p => p.cwd === wt), 'the worktree in the list', 30000);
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
  await page.waitForSelector(`.sess[data-id="${id}"] .xb`, { timeout: 30000 });
  assert.equal(await page.locator(`.sess[data-id="${id}"] .xb`).first().getAttribute('data-tip'), 'In a terminal');
  assert.equal(await page.locator(`.sess[data-id="${id}"] .askl`).innerText(), 'Waiting');
});
