import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import http from 'node:http';
import { readLog, addSession } from './sandbox.mjs';
import { sb, svc, page, sleep, until, state, session, idle, lastText, newSession, listed, test, ui, send } from './harness.mjs';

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
  await until(() => listed(id), 'the worktree session', 30000);
  assert.equal((await session(id)).place.top, wt);   // a window shows it: Workwood looks there
  const here = async () => (await state()).servers?.[wt];
  const conf = (await until(here, 'the folder looked at')).conf;
  assert.deepEqual([conf.file, conf.names, conf.open, conf.setup, conf.done], ['Procfile.dev', ['web', 'worker'], 'web', true, false]);
  const pids = [], port = sb.ports, theirs = port + 9, agents = port + 11;
  try {
    // Start: the setup first, once, then each line on the worktree's own ports
    assert.equal((await svc.call('servers/start', { top: wt })).status, 200);
    assert.equal(fs.readFileSync(path.join(wt, '.setup-ran'), 'utf8').trim(), `beta-serve serve-test ${port}`);
    let web = await until(async () => (await here()).list.find(x => x.name === 'web' && x.ports.includes(port)), 'web on its port', 30000);
    assert.equal(web.who, 'workwood');
    await until(async () => (await here()).list.find(x => x.name === 'worker'), 'the worker');
    assert.equal((await here()).conf.done, true);
    assert.equal((await fetch(`http://127.0.0.1:${port}/`)).status, 200);
    await until(async () => /GET \/ HTTP/.test((await svc.call(`servers/output?top=${encodeURIComponent(wt)}&id=${web.id}`)).body.text), 'what it printed');
    // started again, on the same port; the setup is not run twice
    fs.rmSync(path.join(wt, '.setup-ran'));
    assert.equal((await svc.call('servers/restart', { top: wt, id: web.id })).status, 200);
    web = await until(async () => (await here()).list.find(x => x.name === 'web' && x.ports.includes(port)), 'web again', 30000);
    assert.equal(fs.existsSync(path.join(wt, '.setup-ran')), false);
    assert.equal((await svc.call('servers/start', { top: wt, names: ['db'] })).status, 409);

    // one started outside Workwood, in the worktree, is found too, and stopped as a group
    const { spawn } = await import('node:child_process');
    const mine = spawn('/bin/sh', ['-c', `python3 -m http.server ${theirs} --bind 127.0.0.1; true`], { cwd: wt, detached: true, stdio: 'ignore' }); mine.unref(); pids.push(mine.pid);
    const yours = await until(async () => (await here()).list.find(x => x.who === 'you' && x.ports.includes(theirs)), 'the one started outside', 30000);
    assert.equal(yours.pid, mine.pid);
    assert.equal((await svc.call('servers/stop', { top: wt, id: yours.id })).status, 200);
    await until(async () => !(await here()).list.some(x => x.who === 'you'), 'it to stop');
    assert.throws(() => process.kill(mine.pid, 0));

    // the agent is told how, and `workwood serve` answers it from the folder it runs in
    const turn = async text => { assert.equal((await svc.call(`sessions/${id}/send`, { text })).status, 200); return lastText(await idle(id)); };
    assert.match(await turn('SERVE serve --status'), new RegExp(`^Served \\(0\\): web: http://localhost:${port} \\(started by Workwood`, 'm'));
    assert.match(readLog(sb).join('\n'), /^This project lists its servers for Workwood \(web, worker, in Procfile\.dev\)\. .*start them with `workwood serve`/m);
    assert.match(await turn('SERVE serve --stop worker'), /Stopped worker\./);
    await until(async () => !(await here()).list.some(x => x.name === 'worker'), 'the worker to stop');
    assert.match(await turn('SERVE serve worker'), /^Served \(0\): worker: running/m);
    assert.deepEqual([(await listed(id)).srv, (await listed(id)).nets], [1, ['worker']], 'the agent started it: its session shows it');
    assert.match(await turn('SERVE serve --logs web 5'), new RegExp(`Serving HTTP on 127\\.0\\.0\\.1 port ${port}`));
    assert.match(await turn('SERVE serve db'), /^Served \(1\): No server named db here\. It lists web, worker\./m);

    // a server the agent started with a background command shows on that command's row
    await turn(`AGENTSERVER ${agents}`);
    const ag = await until(async () => (await here()).list.find(x => x.ports.includes(agents)), 'the agent\'s server', 30000);
    assert.deepEqual([ag.who, ag.task?.id, ag.task?.sessionId], ['agent', 'task_web', id]);
    assert.equal((await svc.call(`sessions/${id}/stop-step`, { id: 'toolu_web' })).status, 200);
    await until(async () => !(await here()).list.some(x => x.ports.includes(agents)), 'the agent\'s server to stop', 30000);

    for (const x of (await here()).list) assert.equal((await svc.call('servers/stop', { top: wt, id: x.id })).status, 200);
    await until(async () => !(await here()).list.length, 'all of them to stop');
    // the worktree removed: its teardown runs from the checkout it was made from
    execFileSync('git', ['-C', sb.projects.beta, 'worktree', 'remove', '--force', wt], { env: genv, stdio: 'ignore' });
    await until(() => fs.existsSync(path.join(sb.home, 'workspace', 'teardown-ran')), 'the teardown', 30000);
    assert.equal(fs.readFileSync(path.join(sb.home, 'workspace', 'teardown-ran'), 'utf8').trim(), 'beta-serve');
  } finally { for (const p of pids) try { process.kill(-p); } catch {} }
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
  await until(() => listed(id), 'the worktree session', 30000);
  assert.equal((await svc.call(`sessions/${id}/send`, { text: 'hello' })).status, 200); await idle(id);   // worked on here: in the inbox
  await page.waitForSelector(row, { timeout: 30000 }); await page.click(row);
  const here = async () => (await state()).servers?.[wt], pop = n => `#srvpop .sv-row:has(b:has-text("${n}"))`;
  const pids = [], theirs = sb.ports + 29;
  try {
    // nothing runs: Serve, in ⋮, with an arrow to choose; the arrow lists them. Pinned, it is an icon in the header too
    const serveRow = async (h, to) => { await page.click('#bMore'); await page.waitForSelector(`#hmenu [data-h="serve"]${h}`, { timeout: 30000 }); if (to) await page.click(`#hmenu [data-h="serve"]${to === true ? '' : ' ' + to}`); else await page.keyboard.press('Escape'); };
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
    await page.waitForSelector('#srvpop .sv-err:has-text("The database was not found.")', { timeout: 30000 });
    assert.equal(await page.locator('#oops').isHidden(), true, 'said once, in the list');
    await page.click('#srvpop [data-srvfixs]');
    assert.match(await page.locator('#input').inputValue(), /setup failed here .*The database was not found\. Please fix it\.$/);
    await page.fill('#input', '');
    // tried again, they start; the one that falls over says so
    fs.writeFileSync(path.join(wt, 'ready'), '');
    await serveRow('', true); await page.click('#srvpop [data-srvserve]:has-text("Try again")');
    const web = await until(async () => (await here())?.list.find(x => x.name === 'web' && x.ports.length), 'web up', 30000), port = web.ports[0];
    await page.waitForFunction(m => SRVB?.meta === m && SRVB.err, `:${port} +1`, { timeout: 30000 });
    await page.waitForSelector(`${pop('broken')} .sv-st.err`);
    assert.equal(await page.locator(`${pop('web')} a[href="http://localhost:${port}/"]`).count(), 1, 'Open opens the page');
    await page.waitForSelector(`${pop('web')} .sv-pic iframe`, { timeout: 30000 });   // its page, small; the worker has none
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
    await page.waitForSelector('#svS .hero2 .sv-st.off', { timeout: 30000 });
    await serveRow(`:has-text(":${port}"):not(:has-text("+1"))`);
    await page.click('#svS [data-srvgo]:has-text("Start")');
    await page.waitForSelector('#svS .hero2 .sv-st.run', { timeout: 30000 });
    // why one stopped, and its draft for the agent
    await serveRow('', true); await page.click(`${pop('broken')} [data-srvd]`);
    await page.waitForSelector('#svS .bdy2 .sv-err:has-text("Error: no such table")');
    await page.click('#svS [data-srvfix]');
    assert.equal(await page.locator('#input').inputValue(), 'The broken server stopped: Error: no such table. Please fix it.');
    await page.fill('#input', '');
    await page.click('#svS [data-srvx]'); await page.waitForSelector('#svS', { state: 'hidden' });

    // the Servers page: the folder under its project, with the session that uses it; one started in a terminal is asked about
    const { spawn } = await import('node:child_process');
    const mine = spawn('/bin/sh', ['-c', `python3 -m http.server ${theirs} --bind 127.0.0.1; true`], { cwd: wt, detached: true, stdio: 'ignore' }); mine.unref(); pids.push(mine.pid);
    await page.waitForSelector('#srvN:has-text("3")', { timeout: 30000 });
    await page.click('#bServers');
    await page.waitForSelector('#srvpg:visible .sv-h h1:has-text("Three servers running, one stopped with an error")');
    assert.equal(await page.locator('#bServers.on').count(), 1);
    assert.equal(await page.locator(`.sess.sel`).count(), 0, 'the session is not marked while the page covers it');
    await page.waitForSelector(`${card} .us:has-text("Work on the site")`);
    assert.equal(await page.locator(`${card} .sv-row`).count(), 4);
    assert.equal(await page.locator('#srvpg [data-srvun]').count(), 0, 'all of them are used');
    await page.waitForSelector('#srvpg .sv-no:has-text("alpha") [data-srvask]');
    const yours = `${card} .sv-row:has-text("in a terminal")`;
    await page.waitForSelector(`${yours} .pt:has-text(":${theirs}")`);
    await page.click(`${yours} [data-srvd]`);
    await page.waitForSelector('#svP:visible .askd:has-text("in the terminal you started it from")');
    await page.click(`${yours} [data-srvstop]`);
    await page.waitForSelector('#srvm:visible:has-text("You started it in a terminal")');
    await page.keyboard.press('Escape'); assert.equal(await page.locator('#srvm').isHidden(), true);
    await page.click(`${yours} [data-srvstop]`); await page.click('#srvm [data-srvyes]');
    await page.waitForSelector(`${card} .sv-row:has-text(":${theirs}")`, { state: 'detached', timeout: 30000 });   // gone, not only stopping
    await page.waitForSelector('#svP', { state: 'hidden' });   // its drawer goes with it
    // Stop all, then Serve from the page; Esc leaves the drawer, then the page; a session's name opens it
    await page.click(`${card} [data-srvstopall]`);
    await page.waitForFunction(k => !document.querySelector(`#srvpg .sv-fc[data-k="${k}"] .sv-st:is(.run,.end)`), wt, { timeout: 30000 });
    await page.click(`${card} [data-srvgo] >> nth=0`);
    await page.waitForSelector(`${card} .sv-st.run`, { timeout: 30000 });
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
    const line = '.sv-line:visible', under = () => page.evaluate(() => { const c = document.querySelector('.sv-line'); let e = c?.nextElementSibling; while (e && !e.matches('.ai')) e = e.nextElementSibling; return e?.textContent || ''; });
    assert.equal(await page.locator('.sv-line').count(), 0);
    await send('SERVE serve worker');
    await until(async () => (await here())?.list.find(x => x.name === 'worker' && x.state !== 'exited'), 'the worker', 30000);
    assert.deepEqual(await page.evaluate(() => [!!document.querySelector('#elapsed'), !!document.querySelector('.sv-line')]), [true, false], 'none while it works');
    await idle(id);
    await page.waitForSelector(`${line} .sl-top:has-text("Serving"):has-text("worker")`, { timeout: 30000 });
    assert.match(await under(), /Served \(0\): worker: running/, 'above the answer');
    assert.ok((await page.locator(line).boundingBox()).height <= 44, 'one line');
    // a turn that only restarts it has no news: the line stays
    await send('SERVE serve --restart worker'); await sleep(300); await idle(id);
    await page.waitForFunction(() => [...document.querySelectorAll('#thread .ai')].filter(x => /Served \(0\)/.test(x.textContent)).length === 2);
    assert.equal(await page.evaluate(() => { const l = document.querySelector('.sv-line'), a = [...document.querySelectorAll('#thread .ai')].filter(x => /Served \(0\)/.test(x.textContent)); return !!(l.compareDocumentPosition(a[0]) & Node.DOCUMENT_POSITION_FOLLOWING); }), true, 'still at the first turn');
    // one that leaves a server stopped has: the line moves there, says so, and its rows say why
    await send('SERVE serve broken'); await sleep(300); await idle(id);
    await page.waitForSelector(`${line} .sl-top .bad:has-text("broken stopped")`, { timeout: 30000 });
    await until(async () => /Served \(1\): broken: exited/.test(await under()), 'the line at the turn with the error');
    assert.equal(await page.locator(`${line} .sl-top [data-srvgo]:has-text("Start again")`).count(), 1);
    await page.click(`${line} [data-svline]`, { position: { x: 20, y: 20 } });
    await page.waitForSelector(`${line} .sl-r:has-text("broken") .bad:has-text("no such table")`);
    await page.waitForSelector(`${line} .sl-r:has-text("worker"):has-text("Running")`);
    await page.click(`${line} .sl-r:has-text("worker") [data-srvd]`); await page.waitForSelector('#svS:visible h2:has-text("worker")');
    await page.click('#svS [data-srvx]'); await page.waitForSelector('#svS', { state: 'hidden' });
    await page.click(`${line} [data-svline]`, { position: { x: 20, y: 20 } });
    await page.waitForSelector('.sl-rows', { state: 'detached' });
    await until(async () => (await here())?.list.find(x => x.name === 'worker' && x.state !== 'exited'), 'the worker', 30000);

    // marked done while another session in the inbox works in the same folder: the worker is still used, no offer
    const id2 = addSession(sb, 'betaSite', 'live', 'Another look at the site', 'ok', 4), row2 = `.sess[data-id="${id2}"]`;
    await idle(await newSession('nudge a refresh'));
    await until(() => listed(id2), 'the second worktree session', 30000);
    assert.equal((await svc.call(`sessions/${id2}/send`, { text: 'hello' })).status, 200); await idle(id2);
    await page.waitForSelector(row2, { timeout: 30000 });
    // the Servers page has the folder once, with both sessions: one named, the other counted
    await page.click('#bServers');
    await page.waitForSelector(`${card} .us:has-text("and 1 more")`);
    assert.equal(await page.locator('#srvpg .sv-row:has-text("worker")').count(), 1, 'a shared server is listed once');
    await page.keyboard.press('Escape'); await page.waitForSelector('#srvpg', { state: 'hidden' });
    await page.click(row); await page.keyboard.press('Control+d');
    await page.waitForSelector(row, { state: 'detached' });
    await page.waitForTimeout(300);
    assert.equal(await page.locator('#ntc [data-nb=stop]').count(), 0, 'another session uses it');
    // the last one there marked done: the toast offers to stop what it leaves, and Stop does
    await page.click(row2); await page.keyboard.press('Control+d');
    await page.waitForSelector('#ntc:visible small:has-text("worker"):has-text("still runs")');
    await page.click('#ntc [data-nb=stop]');
    await page.waitForSelector('#ntc:has-text("Server stopped") [data-nb=undo]'); assert.equal(await page.locator('#ntc [data-nb=stop]').count(), 0);
    await until(async () => !(await here())?.list.some(x => x.name === 'worker' && x.state !== 'exited'), 'the worker to stop', 30000);
  } finally {
    for (const p of pids) try { process.kill(-p); } catch {}
    for (const x of (await here())?.list || []) await svc.call('servers/stop', { top: wt, id: x.id });
    execFileSync('git', ['-C', sb.projects.beta, 'worktree', 'remove', '--force', wt], { env: genv, stdio: 'ignore' });
  }
});
