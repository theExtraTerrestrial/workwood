// The pictures on the website's features grid and in the README: site/shots/<name>-dark.jpg and -light.jpg.
// They are the app itself, run as the tests run it (tests/sandbox.mjs): a throwaway home with made-up projects
// and a scripted stand-in for `claude`, so nothing of yours shows. Needs the headless Chromium the window tests use.
//     npm run shots              all of them
//     npm run shots -- wall,rewind   only those
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { makeSandbox, startService, removeSandbox } from '../tests/sandbox.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'site', 'shots');
const ONLY = (process.argv[2] || '').split(',').filter(Boolean);
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function until(fn, what, ms = 10000) {
  const end = performance.now() + ms; let last;
  while (performance.now() < end) { try { last = await fn(); if (last) return last; } catch (e) { last = e; } await sleep(80); }
  throw new Error('timed out waiting for ' + what + (last instanceof Error ? ': ' + last.message : ''));
}
function findChrome() {
  if (process.env.WORKWOOD_CHROME) return process.env.WORKWOOD_CHROME;
  const root = path.join(os.homedir(), ...(process.platform === 'darwin' ? ['Library', 'Caches'] : ['.cache']), 'ms-playwright');
  const rels = ['chrome-headless-shell-linux64/chrome-headless-shell', 'chrome-linux/chrome', 'chrome-linux64/chrome',
    'chrome-headless-shell-mac-arm64/chrome-headless-shell', 'chrome-headless-shell-mac-x64/chrome-headless-shell'];
  try { for (const d of fs.readdirSync(root).sort().reverse()) for (const rel of rels) { const p = path.join(root, d, rel); if (fs.existsSync(p)) return p; } } catch {}
  return null;
}
const chrome = findChrome();
if (!chrome) { console.error('No Chromium found; run: npx playwright install chromium-headless-shell (or set WORKWOOD_CHROME)'); process.exit(1); }
const { chromium } = await import('playwright-core');

/* ---------- a believable sandbox: four projects and a few finished sessions ---------- */
const sb = makeSandbox();
fs.rmSync(path.join(sb.home, '.claude', 'projects'), { recursive: true, force: true });   // not the tests' own sessions
fs.writeFileSync(sb.agents, '[]');
{ const P = path.join(sb.home, '.claude-profiles');   // the accounts under names people use
  for (const [from, to] of [['live', 'work'], ['full', 'personal'], ['other', 'side']]) fs.renameSync(path.join(P, from), path.join(P, to));
  fs.writeFileSync(path.join(P, '.active_profile'), 'work'); }
for (const p of ['storefront', 'docs-site', 'billing-api', 'mobile-app']) { sb.projects[p] = path.join(sb.home, 'workspace', p); fs.mkdirSync(sb.projects[p], { recursive: true }); }
// dictation hears a sentence, a little more of it the longer you speak
const stt = path.join(sb.root, 'stt.mjs');
fs.writeFileSync(stt, `const W = 'also make the sort dropdown remember the last choice for each collection'.split(' ');
export default async audio => W.slice(0, Math.min(W.length, 3 + Math.floor(audio.length / 9000))).join(' ');\n`);
sb.env.WORKWOOD_STT = stt;
const git = (dir, ...args) => execFileSync('git', ['-C', dir, '-c', 'user.name=You', '-c', 'user.email=you@example.invalid', '-c', 'commit.gpgsign=false', ...args], { env: { ...process.env, HOME: sb.home, GIT_CONFIG_NOSYSTEM: '1' }, stdio: 'ignore' });
const front = (name, color, line) => `<!doctype html><meta charset=utf-8><title>${name}</title><body style="margin:0;height:100vh;font:600 44px system-ui;display:grid;place-content:center;text-align:center;color:#fff;background:${color}">${name}<small style="font:22px system-ui;opacity:.8">${line}</small>`;
for (const [p, name, color, line] of [['storefront', 'Fieldgoods', 'linear-gradient(135deg,#b85c38,#d9a066)', 'Autumn collection'], ['docs-site', 'Docs', 'linear-gradient(135deg,#21584d,#4aa58c)', 'Getting started'],
  ['billing-api', 'Billing', 'linear-gradient(135deg,#3b3566,#7a6fc4)', 'Status: ok'], ['mobile-app', 'Mobile', '#345', 'Preview']]) {
  const d = sb.projects[p]; fs.writeFileSync(path.join(d, 'index.html'), front(name, color, line)); fs.writeFileSync(path.join(d, '.gitignore'), '.claude/\ndesign/\n');
  fs.writeFileSync(path.join(d, 'Procfile.dev'), `web: python3 -m http.server $PORT --bind 127.0.0.1\n${p === 'storefront' ? 'worker: sleep 600\n' : ''}`);
  git(d, 'init', '-q', '-b', 'main'); git(d, 'add', '-A'); git(d, 'commit', '-q', '-m', 'start');
}
const tree = (p, name) => { const d = path.join(sb.projects[p], '.claude', 'worktrees', name); git(sb.projects[p], 'worktree', 'add', '-q', '-b', name, d); return sb.projects[`${p}/${name}`] = d; };
tree('storefront', 'checkout-v2'); tree('billing-api', 'refunds');

// what the stand-in agent does when it gets one of these messages (tests/fake-claude.mjs plays them)
const head = (tall) => `<!doctype html><meta charset=utf-8><title>${tall ? 'Tall' : 'Compact'} header</title><style>body{margin:0;font:17px system-ui;background:#f6f4ef;color:#29251f}header{background:#fff;padding:${tall ? '30px 44px 34px' : '18px 44px'};display:flex;${tall ? 'flex-direction:column;gap:26px' : 'align-items:center;justify-content:space-between'}}b{font-size:${tall ? 34 : 24}px}ol{display:flex;gap:12px;list-style:none;margin:0;padding:0}li{padding:9px 18px;border-radius:99px;background:#eee7db}li:first-child{background:#b85c38;color:#fff}.s{display:flex;justify-content:space-between;background:#f3e6d8;border-radius:14px;padding:20px 24px;font-size:20px}main{padding:34px 44px;display:grid;gap:16px}main i{height:62px;border-radius:12px;background:#fff}main i:last-child{width:40%;background:#b85c38}</style><header><b>Fieldgoods</b><ol><li>Address</li><li>Payment</li><li>Review</li></ol>${tall ? '<div class=s><span>3 items, delivered Thursday</span><b style="font-size:20px">€227</b></div>' : '<b style="font-size:20px">€227</b>'}</header><main><i></i><i></i><i></i></main>`;
const SAY = { header: 'Redesign the checkout header. Make two versions I can compare.', tests: 'Move the orders screen to the new list component and keep the tests green', refund: 'Add partial refunds to the billing API', onboard: 'Write the onboarding guide for new teammates' };
const scenes = path.join(sb.root, 'scenes.json');
fs.writeFileSync(scenes, JSON.stringify({
  [SAY.header]: [['say', 'I will build two versions of the header so you can look at both.'], ['write', 'mockups/compact.html', head(false)], ['write', 'mockups/tall.html', head(true)],
    ['ask', 'AskUserQuestion', { questions: [{ question: 'Which header do you want?', header: 'Header', multiSelect: false, options: [{ label: 'Compact', description: 'One row: logo, steps and the total.', preview: 'mockups/compact.html' }, { label: 'Tall', description: 'Two rows, with the order summary on top.', preview: 'mockups/tall.html' }] }] }], ['say', 'The header is in.']],
  [SAY.tests]: [['say', 'The orders screen still uses the old list. I will move it over, then run the tests.'], ['tool', 'Read', { file_path: 'src/screens/Orders.tsx' }], ['tool', 'Edit', { file_path: 'src/screens/Orders.tsx', old_string: 'OldList', new_string: 'List' }],
    ['say', 'The screen now uses `List`, with pull to refresh and the empty state kept as they were. Running the tests.'], ['hold', 'Bash', { command: 'npm test -- orders', description: 'Run the orders tests' }]],
  [SAY.refund]: [['say', 'Partial refunds need a new `amount` column on refunds. The model, the endpoint and nine tests are written.'], ['say', 'Next is the migration on the development database.'],
    ['ask', 'Bash', { command: 'bin/rails db:migrate', description: 'Add the refund amount column' }, [{ type: 'addRules', rules: [{ toolName: 'Bash', ruleContent: 'bin/rails db:migrate' }], behavior: 'allow', destination: 'localSettings' }]], ['say', 'Migrated.']],
  [SAY.onboard]: [['say', 'The guide is in `docs/onboarding.md`: the first day, the first week, and who to ask.']],
}));
sb.env.FAKE_CLAUDE_SCENES = scenes;

const ACC = { live: '11111111-1111-4111-8111-111111111111', other: '22222222-2222-4222-8222-222222222222' };
let counter = 0;
function conv(project, turns, ageSeconds, owner = 'live') {
  const id = `10000000-0000-4000-8000-${String(++counter).padStart(12, '0')}`;
  const cwd = sb.projects[project], dir = path.join(sb.home, '.claude', 'projects', cwd.replace(/[^A-Za-z0-9]/g, '-'));
  const lines = [{ type: 'session-owner', accountUuid: ACC[owner], sessionId: id }];
  let parent = null;
  turns.forEach(([prompt, reply], i) => {
    const base = { cwd, sessionId: id, timestamp: new Date(Date.now() - (ageSeconds + (turns.length - i) * 240) * 1000).toISOString(), version: '2.1.322', gitBranch: project.split('/')[1] || 'main', isSidechain: false, userType: 'external' };
    lines.push({ ...base, type: 'user', uuid: `${id}-u${i}`, parentUuid: parent, message: { role: 'user', content: prompt } },
      { ...base, type: 'assistant', uuid: `${id}-a${i}`, parentUuid: `${id}-u${i}`, message: { role: 'assistant', model: 'claude-opus-5-5', content: [{ type: 'text', text: reply }], usage: { input_tokens: 52000 + i * 9000, output_tokens: 1800 } } },
      { ...base, type: 'system', subtype: 'turn_duration', durationMs: 60000 + i * 47000, uuid: `${id}-s${i}` });
    parent = `${id}-s${i}`;
  });
  const file = path.join(dir, id + '.jsonl');
  fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(file, lines.map(l => JSON.stringify(l)).join('\n') + '\n');
  const t = new Date(Date.now() - ageSeconds * 1000); fs.utimesSync(file, t, t);
  return id;
}
const sf = sb.projects.storefront, design = path.join(sf, 'design');
fs.mkdirSync(design, { recursive: true });
const ITEMS = ['#d9a066 Wool scarf €39', '#7a8b6f Field jacket €129', '#b85c38 Clay mug €18', '#3d5a80 Linen shirt €59', '#e0c097 Canvas tote €25', '#5c4b51 Knit beanie €22',
  '#8d6a9f Candle set €31', '#2f4f4f Rain boots €89', '#c9a227 Honey jar €12', '#6b8f71 Plant pot €27', '#a44a3f Leather belt €45', '#4a6fa5 Denim cap €19'];
fs.writeFileSync(path.join(design, 'product-grid.html'), `<!doctype html><meta charset=utf-8><style>body{margin:0;font:15px system-ui;background:#f6f4ef;color:#222}header{padding:22px 32px;font-weight:700;font-size:20px}main{display:grid;grid-template-columns:repeat(4,1fr);gap:18px;padding:0 32px 32px}.c{background:#fff;border-radius:12px;overflow:hidden;box-shadow:0 1px 3px #0001}.i{height:150px}.c p{margin:10px 14px 4px;font-weight:600}.c span{display:block;margin:0 14px 14px;color:#777}</style><header>Autumn collection</header><main>${ITEMS.map(x => { const [c, ...n] = x.split(' '); const p = n.pop(); return `<div class=c><div class=i style="background:${c}"></div><p>${n.join(' ')}</p><span>${p}</span></div>`; }).join('')}</main>`);
const S = {
  grid: conv('storefront', [
    ['The product grid feels slow on the collection page. Can you find out why and fix it?',
      'The grid was re-rendering every card whenever the filter bar changed, because each card received a fresh `onSelect` closure.\n\nI moved the handler up and memoised the card, so a filter change now renders only the cards whose data changed:\n\n```tsx\nconst ProductCard = memo(function ProductCard({ product, onSelect }: Props) {\n  return (\n    <button className="card" onClick={() => onSelect(product.id)}>\n      <img src={product.image} alt="" loading="lazy" />\n      <p>{product.name}</p>\n    </button>\n  );\n});\n```\n\nOn a 400-item collection the filter now responds in about 40 ms instead of 600 ms.'],
    ['Nice. Can you also mock up a denser grid layout?',
      'I made a four-column version with smaller cards and the price under the name. It is in `design/product-grid.html`, and a screenshot of it is in `design/product-grid.png`. I left the old layout alone.\n\nThe cards keep their 12 px radius. Only the gap shrinks, from 24 px to 18 px.'],
    ['Looks good. Add the sort dropdown next to the filters.',
      'Done. The sort dropdown sits right of the filter chips and remembers the last choice per collection. It offers Newest, Price low to high, Price high to low and Bestselling.\n\nThe grid keeps its scroll position when the sort changes, so people do not lose their place in a long collection.'],
  ], 1500),
  docs: conv('docs-site', [['Write a getting-started page for the CLI', 'The page is at `docs/getting-started.md`. It covers install, first login and the three commands people need on day one.']], 5400),
  billing: conv('billing-api', [['Why do some invoices round to the wrong cent?', 'Taxes were rounded per line and then summed. They now round once on the total, as the tax office expects. I added tests for the three invoices from the bug report.']], 9000, 'other'),
  mobile: conv('mobile-app', [['Add pull to refresh on the orders screen', 'Pull to refresh is in. It reuses the existing orders query and shows the native spinner on both platforms.']], 20000),
  pr: conv('storefront/checkout-v2', [['Make the checkout remember the delivery address', 'The address is saved with the customer and filled in on the next order. All 14 checkout tests pass.\n\nThe pull request is open: https://github.com/fieldgoods/storefront/pull/128']], 3000),
  export: conv('billing-api/refunds', [['Add an endpoint to export invoices as CSV', 'GET /invoices/export streams a CSV with one row per invoice line. It takes the same filters as the list endpoint.']], 30000, 'other'),
};

const PORT = 47000 + Math.floor(Math.random() * 900), INNER = PORT + 1000;
const svc = await startService(sb, { WORKWOOD_PHONE_DIR: path.join(sb.root, 'phone'), WORKWOOD_PHONE_PORT: String(PORT), WORKWOOD_PHONE_INNER: String(INNER),
  WORKWOOD_PHONE_HOST: '127.0.0.1', WORKWOOD_PHONE_WSL: '1', WORKWOOD_PREVIEW_KEY: 'shots' });
const call = svc.call;
const browser = await chromium.launch({ executablePath: chrome, args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
const page = await ctx.newPage(); page.setDefaultTimeout(10000);
fs.mkdirSync(OUT, { recursive: true });

// the picture of product-grid.html the agent "made"
{ const t = await ctx.newPage(); await t.setViewportSize({ width: 1100, height: 700 }); await t.goto('file://' + path.join(design, 'product-grid.html'));
  await t.screenshot({ path: path.join(design, 'product-grid.png') }); await t.close(); }

const state = () => new Promise((resolve, reject) => {
  fetch(new URL('/api/events?token=test-token', svc.address)).then(async r => { const reader = r.body.getReader(); let buf = '';
    for (;;) { const { value } = await reader.read(); buf += new TextDecoder().decode(value); const m = buf.match(/event: state\ndata: (.*)\n\n/); if (m) { reader.cancel(); return resolve(JSON.parse(m[1])); } } }, reject);
});
const session = id => call('sessions/' + id).then(r => r.body);
async function newSession(project, text, title) {
  const r = await call('sessions', { cwd: sb.projects[project], profile: 'work', text, model: 'claude-opus-5-5' });
  if (r.status !== 200) throw new Error(JSON.stringify(r.body));
  await until(async () => (await call(`sessions/${r.body.sessionId}/rename`, { title })).status === 200, 'the session to be saved');
  return r.body.sessionId;
}
const open = async id => { await page.click(`.sess[data-id="${id}"]`); await page.mouse.move(1330, 300); await page.waitForFunction(id => V.sel === id && !V.loading, id); };
// the sandbox's folder reads as ~ in a hover note's path
const tidy = p => p.evaluate(h => { for (const d of document.querySelectorAll('#tip .dir')) if (d.textContent.includes(h)) d.textContent = d.textContent.split(h).join('~'); }, sb.home);

// A box around what the picture is about, grown to `ratio` (width / height) and kept inside the window.
async function around(p, sels, { pad = 40, ratio = 1.6, min = 0 } = {}) {
  const boxes = (await Promise.all(sels.map(s => p.locator(s).first().boundingBox()))).filter(Boolean);
  const vw = p.viewportSize().width, vh = p.viewportSize().height;
  let x1 = Math.min(...boxes.map(b => b.x)) - pad, y1 = Math.min(...boxes.map(b => b.y)) - pad;
  let x2 = Math.max(...boxes.map(b => b.x + b.width)) + pad, y2 = Math.max(...boxes.map(b => b.y + b.height)) + pad;
  let w = Math.max(x2 - x1, min), h = y2 - y1;
  if (w / h < ratio) w = h * ratio; else h = w / ratio;
  w = Math.min(w, vw); h = Math.min(h, vh);
  const cx = (x1 + x2) / 2, cy = (y1 + y2) / 2;
  const x = Math.max(0, Math.min(vw - w, cx - w / 2)), y = Math.max(0, Math.min(vh - h, cy - h / 2));
  return { x, y, width: w, height: h };
}
// Each picture twice, in the dark and the light theme, the same moment.
async function both(name, clip, p = page, scale = 'device') {
  for (const t of ['dark', 'light']) {
    await p.evaluate(t => setTheme(t), t); await sleep(700);
    await p.screenshot({ path: path.join(OUT, `${name}-${t}.jpg`), type: 'jpeg', quality: 86, scale, ...(clip ? { clip: typeof clip === 'function' ? await clip() : clip } : {}) });
  }
  await p.evaluate(() => setTheme('dark'));
  console.log('  ' + name);
}
const shot = async (name, fn) => { if (ONLY.length && !ONLY.includes(name)) return; try { await fn(); } catch (e) { console.error(`  ${name} FAILED: ${e.message.split('\n')[0]}`); process.exitCode = 1; } };

await until(async () => (await state()).fresh, 'the first full load');
await page.goto(svc.address + '#' + S.grid);
await page.waitForSelector('.me');
await page.evaluate(() => { localStorage.setItem('ww.look', 'sky'); localStorage.setItem('ww.day', '2026-08-01'); });   // and no seasonal theme, whenever they are taken
console.log('Taking shots into ' + path.relative(ROOT, OUT));

await shot('previews', async () => {
  await open(S.grid);
  const link = page.locator('.ai :text("design/product-grid.html")').first();
  await link.scrollIntoViewIfNeeded(); await link.click();
  await page.waitForSelector('#pvw:not([hidden])', { state: 'attached' }); await sleep(1200);
  await both('previews', { x: 560, y: 0, width: 880, height: 550 });
  await page.keyboard.press('Escape'); await sleep(300);
  await page.mouse.move(1300, 120);
});

await shot('drafts', async () => {
  await open(S.grid); await page.fill('#input', 'Also check the grid on small screens before we ship');
  await open(S.docs); await page.fill('#input', 'Add a section on signing in with SSO');
  await open(S.billing); await page.mouse.move(900, 500); await sleep(300);
  const side = await page.locator('#list').boundingBox();
  await both('drafts', { x: 0, y: side.y, width: side.x + side.width, height: (side.x + side.width) / 1.6 });
  await page.fill('#input', '');
});

await shot('rewind', async () => {
  await open(S.grid);
  await page.hover('.me >> nth=1'); await page.click('.me >> nth=1 >> .rwb');
  await page.waitForSelector('#rwm:not([hidden])'); await sleep(300);
  await both('rewind', () => around(page, ['#rwm', '.me >> nth=1', '.rwcut'], { pad: 36 }));
  await page.keyboard.press('Escape');
});

await shot('read', async () => {
  await open(S.grid);
  await page.fill('#input', '');                                                     // Space pauses only with the box empty
  await page.locator('.tfoot [data-ra]').last().scrollIntoViewIfNeeded();
  await page.click('.tfoot [data-ra] >> nth=-1');
  await page.waitForSelector('#hstrip.ply'); await page.waitForFunction(() => CSS.highlights.get('ra-now'));
  await page.focus('#input'); await page.keyboard.press('Space');                    // paused, so the lit sentence stays
  await page.waitForSelector('#hstrip [data-ra-pp][data-tip="Play"]');
  await page.keyboard.press('ArrowRight'); await sleep(150); await page.keyboard.press('Space'); await sleep(120); await page.keyboard.press('Space');
  await page.mouse.move(1300, 120); await sleep(300);
  await both('read', () => around(page, ['.ai >> nth=-1', '#hstrip', '#box'], { pad: 30 }));
  await page.keyboard.press('Escape');
});

await shot('handoff', async () => {
  await open(S.grid);
  await page.click('#pCtx'); await page.waitForSelector('#mCtx [data-handoff]');
  await page.mouse.move(300, 120); await sleep(600);                                  // no hover note over the menu
  await both('handoff', () => around(page, ['#mCtx', '#box'], { pad: 40 }));
  await page.keyboard.press('Escape');
});

await shot('dictation', async () => {
  await open(S.grid);
  await page.fill('#input', 'Great.');
  await page.click('#mic'); await page.waitForSelector('#box.rec');
  await page.waitForFunction(() => /remember/.test(document.getElementById('input').value), null, { timeout: 15000 });
  await page.mouse.move(1300, 120);
  await both('dictation', () => around(page, ['.ai >> nth=-1', '#box'], { pad: 30 }));
  await page.keyboard.press('Escape'); await page.waitForSelector('#box:not(.rec)'); await page.fill('#input', '');
});

await shot('phone', async () => {
  const ask = await newSession('billing-api', SAY.refund, 'Partial refunds');
  await newSession('mobile-app', SAY.tests, 'New list on the orders screen');
  await until(async () => (await session(ask)).run?.pending, 'a card');
  await call('phone/on', { on: true });
  // as the Windows window does: it reports the PC's address and keeps the port open, again and again
  await until(async () => { await call('phone/relay', { ips: ['192.168.1.24'], name: 'DESKTOP-HOME', listening: true });
    const s = (await call('phone')).body; return s.listening && s.url; }, 'the phone port', 30000);
  const code = new URL((await call('phone')).body.url).searchParams.get('pair');
  const pctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, ignoreHTTPSErrors: true });
  const pp = await pctx.newPage(); pp.setDefaultTimeout(10000);
  try {
    await pp.goto(`https://127.0.0.1:${INNER}/?pair=${code}`);
    await pp.waitForSelector('html.page-phone[data-pt=home]'); await sleep(1200);
    const later = pp.getByText('Not now', { exact: true }); if (await later.count()) { await later.click(); await sleep(600); }
    const strip = pp.locator('[data-padd-later]:visible'); if (await strip.count()) { await strip.first().click(); await sleep(400); }
    await both('phone', null, pp);
    await pp.click('#ptabs [data-pt=sessions]'); await pp.click(`.sess[data-id="${S.grid}"]`);
    await pp.waitForSelector('html[data-pt=session]'); await pp.waitForFunction(() => !V.loading && V.items.length); await sleep(1000);
    await both('phone-session', null, pp);
  } finally { await pctx.close(); }
  // the two side by side, a landscape picture for the README's table
  const pair = await ctx.newPage();
  try {
    await pair.setViewportSize({ width: 640, height: 400 });
    for (const t of ['dark', 'light']) {
      const bg = t === 'dark' ? 'radial-gradient(420px 260px at 0 0,hsl(168 62% 30%/.38),transparent 70%),linear-gradient(172deg,hsl(168 26% 12%),#101114)'
        : 'radial-gradient(420px 260px at 0 0,hsl(168 72% 78%/.7),transparent 70%),linear-gradient(172deg,hsl(168 40% 91%),#eceef2)';
      const img = n => `<img src="data:image/jpeg;base64,${fs.readFileSync(path.join(OUT, n + '-' + t + '.jpg')).toString('base64')}" style="height:520px;border-radius:26px;box-shadow:0 18px 50px rgba(0,0,0,.45)">`;
      await pair.setContent(`<body style="margin:0;height:400px;overflow:hidden;background:${bg};display:flex;gap:28px;justify-content:center;padding-top:30px">${img('phone')}${img('phone-session')}</body>`);
      await pair.waitForFunction(() => [...document.images].every(i => i.complete && i.naturalWidth));
      await pair.screenshot({ path: path.join(OUT, `phones-${t}.jpg`), type: 'jpeg', quality: 86 });
    }
    console.log('  phones');
  } finally { await pair.close(); }
});

await shot('wall', async () => {
  const q = await newSession('storefront/checkout-v2', SAY.header, 'Checkout header');
  const run = await newSession('mobile-app', SAY.tests, 'New list on the orders screen');
  const perm = await newSession('billing-api/refunds', SAY.refund, 'Partial refunds');
  await newSession('docs-site', SAY.onboard, 'Onboarding guide');
  for (const id of [q, perm]) await until(async () => (await session(id)).run?.pending, 'a card');
  await page.setViewportSize({ width: 1720, height: 968 });
  await page.evaluate(() => localStorage.setItem('ww.look', 'dawn')); await page.reload(); await page.waitForSelector('.sess');
  await page.click('#wallBtn'); await page.waitForSelector('#wall:not([hidden])'); await page.waitForFunction(() => window.Scenes?.kind);
  for (const id of [q, run, perm]) { await page.evaluate(id => wallShow(id), id); await sleep(900); }
  await page.mouse.move(860, 30); await sleep(2500);
  await both('wall');
  await page.evaluate(() => { for (const p of [...WL.panes]) wallDrop(p.id); }); await sleep(600);
  for (const look of ['dawn', 'contour', 'mist', 'sky', 'pond']) {
    await page.evaluate(l => localStorage.setItem('ww.look', l), look); await page.reload(); await page.waitForSelector('.sess');
    if (!await page.locator('#wall').isVisible()) await page.click('#wallBtn');
    await page.waitForSelector('#wall:not([hidden])'); await page.waitForFunction(() => window.Scenes?.kind); await page.mouse.move(700, 420); await sleep(1500);
    await both('theme-' + look, null, page, 'css');
  }
  await page.evaluate(() => localStorage.setItem('ww.look', 'sky')); await page.click('#wlTop [data-whome]'); await page.setViewportSize({ width: 1440, height: 900 });
});

await shot('answer', async () => {
  const q = await newSession('storefront/checkout-v2', SAY.header, 'Checkout header');
  await until(async () => (await session(q)).run?.pending, 'a card');
  await open(q); await page.waitForSelector('#qcard .qopt'); await sleep(1500);
  await both('answer', { x: 280, y: 0, width: 1160, height: 900 });
});

await shot('home', async () => {
  const perm = await newSession('billing-api/refunds', SAY.refund, 'Partial refunds'); await newSession('mobile-app', SAY.tests, 'New list on the orders screen');
  await until(async () => (await session(perm)).run?.pending, 'a card');
  await page.evaluate(() => localStorage.setItem('ww.look', 'dawn')); await page.reload(); await page.waitForSelector('.sess');
  await page.click('#newBtn'); await sleep(2500);
  await both('home');                                                                 // the README's opening picture
});

await shot('servers', async () => {
  await open(S.pr); await sleep(800);
  for (const top of [sb.projects['storefront/checkout-v2'], sb.projects.storefront, sb.projects['docs-site'], sb.projects['billing-api']])
    await until(async () => { const r = await call('servers/start', { top }); return r.status === 200 || r.status === 409; }, 'the servers of ' + top, 15000);
  await page.click('#bServers'); await page.waitForSelector('#srvpg:not([hidden])'); await sleep(6000);
  await both('servers', { x: 280, y: 0, width: 1160, height: 725 });
  await page.keyboard.press('Escape');
});

await shot('place', async () => {   // the worktree and the pull request under the title
  await open(S.pr); await sleep(1500);
  await both('place', { x: 280, y: 0, width: 640, height: 400 });
});

await shot('limits', async () => {
  await open(S.grid); await page.click('#pProfile'); await page.mouse.move(1330, 300); await sleep(900);
  await both('limits', { x: 420, y: 340, width: 896, height: 560 });
  await page.keyboard.press('Escape');
});

await shot('find', async () => {
  await open(S.grid); await page.keyboard.press('Control+f'); await sleep(300); await page.keyboard.type('filter'); await sleep(900);
  await both('find', { x: 440, y: 0, width: 1000, height: 625 });
  await page.keyboard.press('Escape');
});

await browser.close(); svc.stop();
if (!process.env.KEEP_SANDBOX) removeSandbox(sb);
console.log('Done.');
