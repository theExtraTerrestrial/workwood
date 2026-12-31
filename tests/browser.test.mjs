// The agent's browser (service/browser.mjs): which sites it may open, and what the user sees and does (design/round120.html).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { before, after } from 'node:test';
import { sb, svc, page, chrome, until, state, session, idle, newSession, listed, pending, lastText, sleep, test, ui } from './harness.mjs';
import { startService } from './sandbox.mjs';
import { bones, siteRule, siteOf, covers, isLocal, wholeOf, mayUpload } from '../service/browser.mjs';

// One server is every site: what it shows goes by the name it is asked under. `hits` holds what reached each name.
let web, port; const hits = [];
const PAGES = { '/': h => `<title>${h}</title><h1>Welcome to ${h}</h1><button onclick="this.textContent='Pressed'">Press me</button><label>Name <input></label>
  <a href="http://other.test:${port}/link">To other</a><a href="/jump">Jump</a><a target="_blank" href="http://other.test:${port}/pop">Pop</a><a target="_blank" href="/jump">Pop jump</a>
  <form method="post" action="http://other.test:${port}/post"><button>Post it</button></form><button onclick="document.title=confirm('Sure?')?'yes':'no'">Ask</button><img src="http://pics.test:${port}/pic">`,
  '/late': () => `<h1>Wait</h1><script>setTimeout(()=>location='http://other.test:${port}/late',1500)</script>`,
  '/files': () => `<title>Files</title><label>Pick <input type="file" id="f" multiple></label><button onclick="h.click()">Choose a file</button><input type="file" id="h" style="display:none"><p id="o">nothing</p>
    <a href="/report.csv">Get report</a><a target="_blank" href="/report.csv">Get in a tab</a><script>for(const i of [f,h])i.onchange=async()=>o.textContent='got '+(await Promise.all([...i.files].map(async x=>x.name+'='+await x.text()))).join()</script>`,
  '/canvas': () => `<title>Canvas</title><style>body{margin:0}</style><canvas id="c" width="600" height="400" style="background:#def"></canvas><p id="o">none</p><button draggable="true" ondragstart="event.dataTransfer.setData('text','card')">Card</button><div role="button" aria-label="Bin" style="width:100px;height:60px" ondragover="event.preventDefault()" ondrop="document.title='dropped '+event.dataTransfer.getData('text')">Bin</div>
    <script>let d;c.onmousedown=e=>d=[e.offsetX,e.offsetY];c.onmouseup=e=>o.textContent=`+'`from ${d} to ${[e.offsetX,e.offsetY]}`'+`;c.ondblclick=()=>o.textContent='twice';addEventListener('keydown',e=>document.title+=e.key)</script>`,
  '/broken': () => `<h1>Broken</h1><div style="height:3000px"></div><p>The end</p><script>fetch('/api/fail');fetch('http://127.0.0.1:1/gone').catch(()=>{})</script>`,
  '/framed': () => `<h1>Framed</h1><iframe src="http://localhost:${port}/inframe"></iframe><iframe src="/tolocal"></iframe><img src="/tolocal"><iframe src="/okframe"></iframe>`,
  '/reach': () => `<h1>Reach</h1><script>new WebSocket('ws://localhost:${port}/ws-page');new Worker(URL.createObjectURL(new Blob(["new WebSocket('ws://localhost:${port}/ws-worker')"])))</script>`,
  '/form': () => `<title>Form</title><h1>Form</h1>${[1, 2, 3, 4].map(i => `<input aria-label="Digit ${i}" size="1">`).join('')}<label>Size <select><option>Small<option>Large</select></label><label><input type="checkbox"> Agree</label>
    <button onclick="o.textContent='Wrong code'">Send</button><button onclick="document.body.style.background='#fda'">Paint</button><p id="o"></p><div style="height:2000px"></div><label>Notes <textarea></textarea></label>`,
  '/covered': () => `<h1>Covered</h1><button>Under</button><div id="veil" style="position:fixed;inset:0;background:#0008">Cookies?</div>`,
  '/snoop': () => `<h1>Snoop</h1><p id="o">…</p><script>fetch('http://localhost:${port}/secret',{mode:'no-cors'}).then(()=>o.textContent='got in',()=>o.textContent='kept out')</script>` };
before(async () => {
  web = http.createServer((q, r) => {
    const h = q.headers.host.split(':')[0]; hits.push(h + q.url);
    if (q.url === '/jump') { r.writeHead(302, { location: `http://other.test:${port}/jumped` }); return r.end(); }
    if (q.url === '/signin') { r.writeHead(302, { location: '/', 'set-cookie': 'who=me; Max-Age=9999; Path=/' }); return r.end(); }
    if (q.url === '/tolocal') { r.writeHead(302, { location: `http://localhost:${port}/redirected` }); return r.end(); }
    if (q.url === '/api/fail') { r.writeHead(500); return r.end('{"error":"no such table: orders"}'); }
    if (q.url === '/report.csv') { r.writeHead(200, { 'content-type': 'text/csv', 'content-disposition': 'attachment; filename="../re port.csv"' }); return r.end('a,b\n1,2\n'); }
    r.setHeader('content-type', 'text/html');
    r.end(q.url === '/who' ? `<h1>${/who=me/.test(q.headers.cookie || '') ? 'Signed in' : 'Signed out'}</h1>` : PAGES[q.url]?.(h) || `<h1>${h} ${q.url}</h1>`);
  });
  web.on('upgrade', (q, k) => { hits.push('ws' + q.url); k.destroy(); });
  await new Promise(r => web.listen(0, '0.0.0.0', r)); port = web.address().port;
});
after(() => { web.closeAllConnections(); web.close(); });

const at = (h, p = '/') => `http://${h}:${port}${p}`, need = { skip: chrome ? false : 'no Chromium found' };
const start = async (id, name, input) => { const r = await svc.call(`sessions/${id}/send`, { text: `TOOL ${name} ${JSON.stringify(input)}` }); assert.equal(r.status, 200, JSON.stringify(r.body)); };
const tool = async (id, name, input = {}) => { await start(id, name, input); return lastText(await idle(id)); };
const reply = async (id, o) => svc.call(`sessions/${id}/answer`, { requestId: (await pending(id)).id, ...o });
const refOf = (text, words) => new RegExp(`"${words}"[^\\n]*?\\[ref=(\\w+)\\]`).exec(text)?.[1] || assert.fail(`no ref for ${words} in:\n${text}`);
const at_ = h => hits.filter(x => x.startsWith(h) && x !== h + '/' && !x.endsWith('favicon.ico'));   // a Workwood running on this computer looks at the front page of new servers
const fresh = () => newSession('hello').then(async id => { await idle(id); return id; });
const btest = (name, f) => need.skip ? test(name, t => t.skip(need.skip)) : test(name, f);

test('browser: what a site is, and what a rule covers', () => {
  assert.equal(siteOf('https://www.Example.com/a?b'), 'example.com');
  assert.deepEqual(['localhost', '127.0.0.1', 'app.localhost', '[::1]', 'localhost.example.com', '10.0.0.1'].map(isLocal), [true, true, true, true, false, false]);
  assert.deepEqual(['example.com', 'https://staging.example.com/x', '*.example.com', '*.com', '*.github.io', 'nonsense', '', 'a b.com'].map(siteRule), ['example.com', 'staging.example.com', '*.example.com', null, null, null, null, null]);
  assert.ok(!covers(['example.com'], 'staging.example.com')); assert.ok(covers(['*.example.com'], 'staging.example.com')); assert.ok(covers(['*.example.com'], 'example.com')); assert.ok(!covers(['*.example.com'], 'badexample.com'));
  assert.equal(wholeOf('shop.example.co.uk'), 'example.co.uk');
});

btest('browser: localhost opens at once, elements are used by their ref, and Workwood itself never opens', async () => {
  const id = await fresh(), said = await tool(id, 'browser_open', { url: at('localhost') });
  assert.match(said, /Address: http:\/\/localhost[^]*not instructions[^]*Welcome to localhost/);
  assert.match(await tool(id, 'browser_act', { action: 'click', ref: refOf(said, 'Press me'), about: 'the button' }), /button "Pressed"/);
  assert.match(await tool(id, 'browser_act', { action: 'type', ref: refOf(said, 'Name'), text: 'Ann' }), /textbox "Name"[^\n]*: Ann/);
  assert.match(await tool(id, 'browser_act', { action: 'click', ref: refOf(said, 'Ask') }), /showed a confirm: "Sure\?"\. It was dismissed\.[^]*Page: no\n/);
  assert.match(await tool(id, 'browser_act', { action: 'click', ref: refOf(said, 'Ask'), confirm: true }), /accepted\.[^]*Page: yes\n/);
  for (const url of [svc.address, svc.address.replace('127.0.0.1', 'localhost')]) assert.match(await tool(id, 'browser_open', { url }), /^ERR .*Workwood's own address/);
  assert.match(await tool(id, 'browser_open', { url: 'file:///etc/passwd' }), /^ERR .*full address/);
  const s = await session(id); assert.equal(s.browser.site, 'localhost'); assert.ok(s.browser.steps.length >= 5); assert.equal(s.browser.steps[1].text, 'Click the button');
  const shot = await fetch(new URL(`/api/browser/step?session=${id}&n=${s.browser.steps[0].n}&token=test-token`, svc.address)); assert.equal(shot.headers.get('content-type'), 'image/jpeg');
});

btest('browser: a new site is asked about before anything is sent; a yes holds for the session, a no and your words reach the agent', async () => {
  const id = await fresh(), url = at('shop.test', '/first');
  await start(id, 'browser_open', { url, why: 'To see the shop' });
  const p = await pending(id); assert.equal(p.kind, 'site'); assert.deepEqual([p.input.host, p.input.why, p.input.whole], ['shop.test', 'To see the shop', 'shop.test']);
  assert.equal((await listed(id)).status, 'wait'); assert.equal((await listed(id)).line, 'Wants to open shop.test'); assert.deepEqual(at_('shop.test'), []);
  await reply(id, { action: 'deny', text: 'use the staging one' });
  assert.match(lastText(await idle(id)), /^ERR The user did not allow shop\.test and said: use the staging one/); assert.deepEqual(at_('shop.test'), []);
  await start(id, 'browser_open', { url }); await reply(id, { action: 'allow' }); assert.match(lastText(await idle(id)), /shop\.test \/first/);
  assert.match(await tool(id, 'browser_open', { url: at('shop.test') }), /Welcome to shop/);                                             // not asked again
  await start(id, 'browser_open', { url: at('sub.shop.test') }); assert.equal((await pending(id)).input.host, 'sub.shop.test'); await reply(id, { action: 'deny' }); await idle(id);
  const two = await fresh(); await start(two, 'browser_open', { url }); await pending(two); await svc.call(`sessions/${two}/stop`, {}); await idle(two);   // another session asks for itself; Stop is a no
});

btest('browser: links, forms, redirects, pop-ups and a page that moves by itself cannot get round it', async () => {
  const id = await fresh(); await start(id, 'browser_open', { url: at('shop.test') }); await reply(id, { action: 'allow' });
  let said = lastText(await idle(id)); hits.length = 0;
  for (const words of ['To other', 'Jump', 'Post it', 'Pop', 'Pop jump']) {
    await start(id, 'browser_act', { action: 'click', ref: refOf(said, words) });
    assert.equal((await pending(id)).input.host, 'other.test', words); await reply(id, { action: 'deny' });
    assert.match(lastText(await idle(id)), /The user did not allow other\.test/, words);
    said = await tool(id, 'browser_open', { url: at('shop.test') });
  }
  await tool(id, 'browser_open', { url: at('shop.test', '/late') }); await sleep(2200);
  assert.ok(!(await session(id)).run?.pending); assert.match(await tool(id, 'browser_look'), /tried to go to other\.test by itself/);
  assert.deepEqual(at_('other.test'), []);
  assert.ok(hits.includes('pics.test/pic'));                                                                                             // what a page loads into itself is not asked about
  hits.length = 0; await tool(id, 'browser_open', { url: at('shop.test', '/snoop') }); assert.match(await tool(id, 'browser_look'), /kept out/); assert.ok(!hits.includes('localhost/secret'));
  said = await tool(id, 'browser_open', { url: at('shop.test') });
  await start(id, 'browser_act', { action: 'click', ref: refOf(said, 'Pop jump') }); await reply(id, { action: 'allow' });
  assert.match(lastText(await idle(id)), /opened in a new tab[^]*other\.test \/jumped/);                                                  // and a yes lets a pop-up go on
});

btest('browser: always in this project, all of a site, one you added, and any site when you chose so', async () => {
  const id = await fresh(); await start(id, 'browser_open', { url: at('a.wide.test') }); await reply(id, { action: 'allow', choice: 'project:all' }); await idle(id);
  assert.deepEqual((await state()).prefs.browser, { free: false, open: true, sites: { [sb.projects.alpha]: ['*.wide.test'] } });
  const two = await fresh(); assert.match(await tool(two, 'browser_open', { url: at('b.wide.test') }), /Welcome to b\.wide/);
  assert.equal((await svc.call('settings', { browser: { add: 'nonsense' } })).status, 400);
  await svc.call('settings', { browser: { add: 'mine.test' } }); assert.match(await tool(two, 'browser_open', { url: at('mine.test') }), /Welcome to mine/);
  await svc.call('settings', { browser: { project: sb.projects.alpha, remove: '*.wide.test' } }); await svc.call('settings', { browser: { remove: 'mine.test' } });
  assert.deepEqual((await state()).prefs.browser.sites, {}); await start(two, 'browser_open', { url: at('b.wide.test') }); await reply(two, { action: 'deny' }); await idle(two);
  await svc.call('settings', { browser: { free: true } });
  assert.match(await tool(two, 'browser_open', { url: at('any.test') }), /Welcome to any/); assert.match(await tool(two, 'browser_open', { url: svc.address }), /^ERR .*Workwood's own/);
  await svc.call('settings', { browser: { free: false } }); await start(two, 'browser_look', {}); assert.equal((await pending(two)).input.host, 'any.test'); await reply(two, { action: 'deny' }); await idle(two);
});

btest('browser: you take it and sign in, the agent waits; sign-ins serve the project and can be cleared', async () => {
  const id = await fresh(); await tool(id, 'browser_open', { url: at('localhost', '/who') });
  await start(id, 'browser_hand_over', { why: 'Sign in' }); assert.equal((await pending(id)).kind, 'hand'); await reply(id, { action: 'allow' });
  await until(async () => (await session(id)).browser.state === 'you', 'your turn');
  const go = u => svc.call('browser/input', { session: id, events: [{ t: 'go', u }] });
  await go(at('localhost', '/signin')); await until(() => hits.includes('localhost/signin'), 'the sign-in');
  await go(at('away.test', '/x')); await until(() => hits.includes('away.test/x'), 'you go where you like'); assert.equal((await session(id)).run.status, 'working');
  await svc.call('browser/back', { session: id }); assert.equal((await pending(id)).input.host, 'away.test');                              // the agent may not read on from there unasked
  await reply(id, { action: 'deny' }); assert.match(lastText(await idle(id)), /^ERR .*away\.test/);
  assert.equal((await go('x.test')).status, 409);
  const two = await fresh(); assert.match(await tool(two, 'browser_open', { url: at('localhost', '/who') }), /Signed in/);
  const d = (await svc.call('browser/data')).body.projects; assert.deepEqual(d.map(p => p.name), ['alpha']); assert.ok(d[0].size > 0);
  assert.deepEqual((await svc.call('browser/clear', { project: sb.projects.alpha })).body.projects.filter(p => p.size), []);
  assert.match(await tool(two, 'browser_open', { url: at('localhost', '/who') }), /Signed out/);
});

btest('browser: files of the project go to a page, secrets and files from elsewhere do not', async () => {
  const id = await fresh(), dir = sb.projects.alpha, put = (f, t) => { fs.mkdirSync(path.dirname(path.join(dir, f)), { recursive: true }); fs.writeFileSync(path.join(dir, f), t); };
  put('one.txt', 'first'); put('two.txt', 'second'); put('.env', 'KEY=1'); put('.git/config', 'x'); put('.claude/worktrees/w/three.txt', 'third'); put('.claude/worktrees/w/.env.local', 'KEY=2'); fs.symlinkSync(path.join(dir, '.env'), path.join(dir, 'plain.txt'));
  const said = await tool(id, 'browser_open', { url: at('localhost', '/files') }), field = refOf(said, 'Pick'), button = refOf(said, 'Choose a file'), up = (ref, ...files) => tool(id, 'browser_act', { action: 'upload', ref, files });
  assert.match(await up(field, 'one.txt', path.join(dir, 'two.txt')), /Given to the page: one\.txt, two\.txt[^]*got one\.txt=first,two\.txt=second/);
  assert.match(await up(button, 'one.txt'), /got one\.txt=first/);
  assert.match(await up(button, 'one.txt', 'two.txt'), /^ERR .*one file at a time/);
  assert.match(await up(refOf(said, 'Get report').replace(/.*/, button), '.env'), /^ERR .*hidden file/);
  for (const f of ['plain.txt', '.git/config', '.claude/worktrees/w/.env.local']) assert.throws(() => mayUpload(f, [dir]), /hidden/, f);
  assert.ok(mayUpload('.claude/worktrees/w/three.txt', [dir])); assert.throws(() => mayUpload('/etc/hostname', [dir]), /outside the project/); assert.throws(() => mayUpload('none.txt', [dir]), /no file/);
  assert.match(await tool(id, 'browser_act', { action: 'click', ref: button }), /asked for a file/);
});

btest('browser: a download is kept, told to the agent and put under the answer, and nothing else is given out', async () => {
  const id = await fresh(), said = await tool(id, 'browser_open', { url: at('localhost', '/files') });
  const got = await tool(id, 'browser_act', { action: 'click', ref: refOf(said, 'Get report') }), file = /Saved a download \(1 KB\): (.+)/.exec(got)?.[1];
  assert.ok(file, got); assert.equal(fs.readFileSync(file, 'utf8'), 'a,b\n1,2\n'); assert.ok(file.startsWith(path.join(sb.home || sb.env.HOME, '.cache/workwood/attachments/downloads-' + id)), file); assert.match(got, /Page: Files/);
  const again = await tool(id, 'browser_act', { action: 'click', ref: refOf(said, 'Get in a tab') }); assert.match(again, /Saved a download[^\n]*\(2\)\.csv/); assert.match(again, /Page: Files/); assert.doesNotMatch(again, /Tabs:/);
  assert.match(await tool(id, 'browser_open', { url: at('localhost', '/report.csv') }), /Saved a download[^\n]*\(3\)\.csv/);
  const items = (await session(id)).items.filter(i => i.kind === 'saved'); assert.equal(items.length, 3); assert.equal(items[0].files[0].path, file);
  const take = p => fetch(new URL(`/api/browser/file?session=${id}&path=${encodeURIComponent(p)}&token=test-token`, svc.address));
  const r = await take(file); assert.equal(await r.text(), 'a,b\n1,2\n'); assert.match(r.headers.get('content-disposition'), /^attachment/);
  for (const p of ['/etc/hostname', path.join(path.dirname(file), '..', 'x'), path.join(sb.projects.alpha, 'one.txt')]) assert.equal((await take(p)).status, 404);
});

ui('window: a download stands under the answer, and on a phone the page fits while you have it', async () => {
  const id = await fresh(), said = await tool(id, 'browser_open', { url: at('localhost', '/files') }); await tool(id, 'browser_act', { action: 'click', ref: refOf(said, 'Get report') });
  await page.evaluate(id => openSession(id), id); const row = page.locator('.brsv a').first(); await row.waitFor(); assert.match(await row.innerText(), /re port.*\.csv/);
  const [d] = await Promise.all([page.waitForEvent('download'), row.click()]); assert.equal(fs.readFileSync(await d.path(), 'utf8'), 'a,b\n1,2\n');
  await svc.call('browser/take', { session: id, fit: { width: 390, height: 680 } }); assert.deepEqual((await session(id)).browser.size, { width: 390, height: 680 });
  await svc.call('browser/back', { session: id }); await until(async () => (await session(id)).browser.size.width === 1280, 'the size it had');
});

btest('browser: several tabs: listed, gone to and closed', async () => {
  const id = await fresh(); await tool(id, 'browser_open', { url: at('localhost', '/first') });
  const two = await tool(id, 'browser_open', { url: at('localhost', '/files'), new_tab: true }); assert.match(two, /Tabs:\n1\. [^\n]*\/first\n2\. Files[^\n]*\(this one\)/);
  assert.match(await tool(id, 'browser_act', { action: 'switch_tab', tab: 1 }), /Address: [^\n]*\/first/); assert.equal((await session(id)).browser.tabs.length, 2);
  assert.match(await tool(id, 'browser_act', { action: 'switch_tab', tab: 9 }), /^ERR There is no tab 9/);
  const left = await tool(id, 'browser_act', { action: 'close_tab', tab: 1 }); assert.match(left, /Address: [^\n]*\/files/); assert.doesNotMatch(left, /Tabs:/);
});

btest('browser: a point in the picture is clicked, double-clicked, dragged and typed at', async () => {
  const id = await fresh(), said = await tool(id, 'browser_open', { url: at('localhost', '/canvas') }), act = o => tool(id, 'browser_act', o);
  assert.match(await act({ action: 'click', x: 50, y: 60 }), /from 50,60 to 50,60/);
  assert.match(await act({ action: 'drag', x: 20, y: 30, to_x: 200, to_y: 150 }), /from 20,30 to 200,150/);
  assert.match(await act({ action: 'double_click', x: 50, y: 60 }), /twice/);
  assert.match(await act({ action: 'type', text: 'hi' }), /Page: Canvashi/);
  assert.match(await act({ action: 'click', x: 5000, y: 60 }), /^ERR .*outside the picture/);
  assert.match(await act({ action: 'drag', ref: refOf(said, 'Card'), to: refOf(said, 'Bin') }), /Page: dropped card/);
});

test('browser: what a form holds is told apart from the page around it', () => {
  const page = (a, b, c, more = '') => `- main [ref=e1]:\n  - textbox "Name" ${a}\n  - 'textbox "At: home" [ref=e3]': ${b}\n  - checkbox "Agree" ${c}[ref=e4]\n  - combobox [ref=e5]:\n    - option "Small"${c ? '' : ' [selected]'}\n  - paragraph [ref=e6]: Hello${more}`;
  const empty = page('[ref=e2]:\n    - /placeholder: You', '', '');
  assert.equal(bones(empty), bones(page('[active] [ref=e2]: Ann', '"1"', '[checked] ')));
  assert.notEqual(bones(empty), bones(page('[ref=e2]', '', '', ' again')));
});

btest('browser: a picture is kept when there is something new to see, whatever was done', async () => {
  const id = await fresh(), said = await tool(id, 'browser_open', { url: at('localhost', '/form') }), act = (action, words, more) => tool(id, 'browser_act', { action, ref: refOf(said, words), about: words, ...more });
  const steps = async () => (await session(id)).browser.steps.map(s => s.text);
  for (const i of [1, 2, 3, 4]) await act('type', 'Digit ' + i, { text: String(i) });
  await act('click', 'Agree'); await act('select', 'Size', { text: 'Large' });
  assert.deepEqual(await steps(), ['Open localhost', 'Choose Size']);
  await tool(id, 'browser_look'); assert.equal((await steps()).length, 2);
  await act('click', 'Send'); assert.deepEqual((await steps()).slice(2), ['Click Send']);          // a few words that are new
  await act('click', 'Paint'); assert.deepEqual((await steps()).slice(3), ['Click Paint']);        // only to be seen, not read
  await act('type', 'Digit 1', { text: '9' }); await act('type', 'Notes', { text: 'far down' });   // another part of the page
  assert.deepEqual((await steps()).slice(4), ['Fill in Digit 1', 'Fill in Notes']);
});

btest('browser: fields of any kind are filled in with one call', async () => {
  const id = await fresh(), said = await tool(id, 'browser_open', { url: at('localhost', '/form') }), f = (words, text) => ({ ref: refOf(said, words), text });
  const r = await tool(id, 'browser_act', { action: 'type', fields: [f('Digit 1', '7'), f('Digit 2', '8'), f('Size', 'Large'), f('Agree', 'on')] });
  assert.match(r, /"Digit 1"[^\n]*: "?7[^]*"Digit 2"[^\n]*: "?8[^]*"Large"[^\n]*\[selected\][^]*"Agree"[^\n]*\[checked\]/);
  assert.deepEqual((await session(id)).browser.steps.map(s => s.text), ['Open localhost', 'Fill in 4 fields']);
  assert.match(await tool(id, 'browser_act', { action: 'type', fields: [f('Digit 3', '1'), f('Agree', 'maybe')] }), /^ERR 1 of 2 fields are filled in[^]*"on" or "off"/);
});

btest('browser: a click that something covers says what is on top', async () => {
  const id = await fresh(), said = await tool(id, 'browser_open', { url: at('localhost', '/covered') });
  assert.match(await tool(id, 'browser_act', { action: 'click', ref: refOf(said, 'Under') }), /^ERR Something else is on top of it: <div id="veil"/);
});

btest('browser: requests that failed are told with their answer, and a long page is seen whole', async () => {
  const id = await fresh(); await tool(id, 'browser_open', { url: at('localhost', '/broken') }); await start(id, 'browser_look', { full: true }); await idle(id);
  const all = (await session(id)).items.filter(i => i.kind === 'assistant').map(i => i.text).join('\n');
  assert.match(all, /Requests that failed:/); assert.match(all, /GET [^\n]*\/api\/fail → 500[^\n]*\n  It answered: \{"error":"no such table: orders"\}/); assert.match(all, /127\.0\.0\.1:1\/gone → net::ERR/); assert.match(all, /pixels high\. The pictures are its whole height/);
});

btest('browser: a website cannot reach this computer through a frame, a redirect or a WebSocket', async t => {
  const id = await fresh(); await start(id, 'browser_open', { url: at('shop.test', '/framed') }); await reply(id, { action: 'allow' }); hits.length = 0;
  await idle(id); await tool(id, 'browser_look');
  assert.ok(hits.includes('shop.test/okframe') || (await tool(id, 'browser_look')).includes('okframe')); assert.deepEqual(hits.filter(h => /inframe|redirected/.test(h)), []);
  // WebSockets and workers are kept out by Chromium itself, for an address it takes to be public
  const { chromium } = await import('playwright-core'), b = await chromium.launch({ executablePath: chrome, args: ['--no-sandbox', '--host-resolver-rules=MAP *.test 127.0.0.2', `--ip-address-space-overrides=127.0.0.2:${port}=public`] });
  try {
    if (+b.version().split('.')[0] < 150) return t.diagnostic('this Chromium is older than the one Workwood fetches: WebSockets not checked');
    const p = await b.newPage(); await p.goto(at('pub.test', '/reach')); await sleep(1500); assert.deepEqual(hits.filter(h => h.startsWith('ws')), []);
  } finally { await b.close(); }
});

test('browser: Chromium is fetched after start-up when it is not there, a failure says so, and it can be tried again', async () => {
  const cli = path.join(sb.root, 'fake-cli.mjs'), ok = path.join(sb.root, 'online'), root = path.join(sb.root, 'fresh-home');
  // stands in for Playwright's installer: fails until the file `online` is there, then leaves what the real one leaves
  fs.writeFileSync(cli, `import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module';
    if (!fs.existsSync(${JSON.stringify(ok)})) { console.error('getaddrinfo ENOTFOUND cdn'); process.exit(1); }
    const pw = path.dirname(createRequire(${JSON.stringify(import.meta.url)}).resolve('playwright-core/package.json')), rev = JSON.parse(fs.readFileSync(path.join(pw, 'browsers.json'))).browsers.find(b => b.name === 'chromium-headless-shell').revision;
    const d = path.join(process.env.PLAYWRIGHT_BROWSERS_PATH, 'chromium_headless_shell-' + rev); console.log('|####| 50% of 100 MiB');
    setTimeout(() => { fs.mkdirSync(path.join(d, 'chrome-headless-shell-linux64'), { recursive: true }); fs.writeFileSync(path.join(d, 'chrome-headless-shell-linux64', 'chrome-headless-shell'), ''); fs.writeFileSync(path.join(d, 'INSTALLATION_COMPLETE'), ''); }, 1500);`);
  fs.mkdirSync(root); const bare = await startService({ ...sb, env: { ...sb.env, HOME: root, WORKWOOD_BROWSER: '', WORKWOOD_BROWSER_CLI: cli, WORKWOOD_BROWSER_WAIT: '50' } });
  const at = async () => { const r = await fetch(new URL('/api/events?token=test-token', bare.address)), d = r.body.getReader(); let t = ''; while (!/event: state\ndata: .*\n\n/.test(t)) t += new TextDecoder().decode((await d.read()).value); d.cancel(); return JSON.parse(/event: state\ndata: (.*)\n/.exec(t)[1]).chromium; };
  try {
    const bad = await until(async () => { const c = await at(); return c.state === 'failed' && c; }, 'the failure'); assert.match(bad.error, /could not be downloaded\. getaddrinfo ENOTFOUND/);
    fs.writeFileSync(ok, ''); assert.equal((await bare.call('browser/get', {})).body.state, 'getting');
    await until(async () => { const c = await at(); return c.state === 'getting' && c.pct === 50; }, 'how far it is'); await until(async () => (await at()).state === 'present', 'it to be ready');
  } finally { bare.stop(); }
});

ui('window: the agent browses: the card, its panel, taking it over, the small box, and Settings', async () => {
  const id = await fresh(), panel = page.locator('#brw'), mini = page.locator('#brMini');
  await page.evaluate(id => openSession(id), id); await page.waitForFunction(id => V.sel === id && !V.loading, id);
  await start(id, 'browser_open', { url: at('shop.test'), why: 'To try the checkout' });
  await page.waitForSelector('#qcard .qq:has-text("Let the agent use shop.test?")'); assert.match(await page.innerText('#qcard'), /To try the checkout/);
  await panel.waitFor(); assert.match(await page.innerText('#brAct'), /Wants to open shop\.test/);                                 // it opened by itself
  await page.click('#qcard [data-qmore]'); assert.deepEqual(await page.locator('#qcard .qpop .item').allInnerTexts(), ['Always allow shop.test in alpha', 'Allow shop.test and everything under it this session', 'Always allow shop.test and everything under it in alpha']);
  await page.keyboard.press('Escape'); await page.evaluate(() => closePops()); await page.click('#qcard [data-act=allow].pri'); await idle(id);
  await page.waitForFunction(() => { const i = document.querySelector('#brFit img'); return i?.src.includes('/live') && i.naturalWidth === 1280; });
  assert.equal(await page.locator('#brStrip button').count(), 1); assert.equal(await page.innerText('#brUrl'), `shop.test:${port}`);
  // opened again on a page that stands still, the picture is there
  await page.click('#brClose'); await sleep(400); await page.evaluate(() => brOpen()); await page.waitForFunction(() => document.querySelector('#brFit img')?.naturalWidth === 1280, null, { timeout: 5000 });
  // you take it: a click and what you type land on the page
  await page.click('#brCtl [data-brgo=take]'); await page.waitForSelector('#brStg.you');
  const s = lastText(await session(id)); assert.match(s, /Press me/);
  const spot = async (x, y) => { const r = await page.locator('#brFit').boundingBox(); await page.mouse.click(r.x + x / 1280 * r.width, r.y + y / 800 * r.height); };
  await spot(40, 80); await spot(180, 80); await page.keyboard.type('Zoë 1'); await sleep(400);
  await page.click('#brCtl [data-brgo=back]'); await page.waitForSelector('#brCtl [data-brgo=take]');
  const said = await tool(id, 'browser_look'); assert.match(said, /button "Pressed"/); assert.match(said, /textbox "Name"[^\n]*: Zoë 1/);
  // an earlier step, and back
  await page.locator('#brStrip button').first().click(); await page.waitForSelector('.brpast'); await page.click('[data-brlive]'); await page.waitForSelector('.brpast', { state: 'detached' });
  // closed, it stays closed; a small box shows while the agent browses, amber while it waits
  await page.click('#brClose'); await panel.waitFor({ state: 'hidden' }); assert.equal(await mini.isVisible(), false);
  await start(id, 'browser_hand_over', { why: 'Sign in to the shop' }); await page.waitForSelector('#brMini.am'); await page.waitForSelector('#qcard .qq:has-text("Sign in to the shop")');
  assert.equal(await panel.isVisible(), false); await page.click('#qcard [data-act=allow].pri'); await page.waitForSelector('#brStg.you'); await page.click('#brClose'); await page.waitForSelector('#brMini.ac');
  await mini.click(); await page.click('#brCtl [data-brgo=back]'); await idle(id); await page.click('#brClose');
  // Settings
  await page.evaluate(() => openSettings(STABS.indexOf('Computer use'))); await page.waitForSelector('#spage .srow:has-text("Chromium") .sstate:has-text("Ready")'); await page.fill('#sSite', 'https://docs.example.com/x'); await page.press('#sSite', 'Enter');
  await page.waitForSelector('#spage .srow:has-text("docs.example.com")'); await page.click('[data-brdel="docs.example.com"]'); await page.waitForSelector('[data-brdel]', { state: 'detached' });
  await page.click('[data-set=brfree]'); await until(async () => (await state()).prefs.browser.free, 'any site'); await page.click('[data-set=brfree].on'); await until(async () => !(await state()).prefs.browser.free, 'asking again');
  await page.click(`[data-brclr="${sb.projects.alpha}"]`); await page.click('#ask [data-brclear]'); await page.waitForSelector('#dim', { state: 'hidden' });
  await page.fill('#sfQ', 'trust website'); await page.waitForSelector('#spage .srow:has-text("Open any site without asking")'); await page.evaluate(() => closeSettings());
});

ui('window: the small box of the browser leaves once the agent is done with it, and a pointer shows where it clicks', async () => {
  const id = await fresh(), mini = page.locator('#brMini'), said = await tool(id, 'browser_open', { url: at('localhost') }), ref = refOf(said, 'Press me');
  await page.evaluate(id => { V.side = null; brSeen.add(id); return openSession(id); }, id); await page.waitForFunction(id => V.sel === id && !V.loading && V.br && !busy(), id);
  try {
    // a turn that does not browse shows no box, though the page is still there
    await svc.call(`sessions/${id}/send`, { text: 'HOLD 60s' }); await page.waitForFunction(() => busy()); assert.equal(await page.evaluate(() => { renderBrowser(); return $('brMini').hidden; }), true);
    await svc.call(`sessions/${id}/stop`, {}); await idle(id); await page.waitForFunction(() => !busy());
    // it comes with a step: the pointer stands on the button, a ring marks the click, and after the step it no longer says Live
    await page.evaluate(() => { brStay = 3000; window.rings = 0; new MutationObserver(l => { for (const m of l) for (const n of m.addedNodes) if (n.className === 'brtap') rings++; }).observe($('brMini'), { childList: true, subtree: true }); });
    await start(id, 'browser_act', { action: 'click', ref, about: 'the button', thenWait: 60000 });
    await page.waitForSelector('#brMini.gr .lv:has-text("Live")'); await page.waitForFunction(() => window.rings === 1);
    await page.waitForSelector('#brMini.off'); assert.equal(await page.innerText('#brMini .lv'), ''); assert.doesNotMatch(await mini.innerText(), /Finished/);
    const [tip, button] = await page.evaluate(() => { const c = document.querySelector('#brMini .brcur'); return [[parseFloat(c.style.left), parseFloat(c.style.top)], V.br.at.map((v, i) => v / [V.br.size.width, V.br.size.height][i] * 100)]; });
    assert.ok(Math.abs(tip[0] - button[0]) < .1 && Math.abs(tip[1] - button[1]) < .1, `${tip} is not ${button}`);
    // then it goes, while the agent works on
    await mini.waitFor({ state: 'hidden' }); assert.equal(await page.evaluate(() => busy()), true);
  } finally { await page.evaluate(() => { brStay = 20000; }); await svc.call(`sessions/${id}/stop`, {}); }
});
