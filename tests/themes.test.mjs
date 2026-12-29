import assert from 'node:assert/strict';
import { svc, browser, page, until, state, session, idle, newSession, ui, toWall, offWall, pane, wide } from './harness.mjs';

ui('window: Look sets light or dark and one theme, behind a session only when asked, and it moves only while that session works', async () => {
  await page.click('.sess >> nth=0'); await page.waitForSelector('.sess.sel');
  const look = async () => { await page.click('#bGear'); await page.click('#stabs [data-st="4"]'); };
  await look(); await page.click('#spage [data-th="auto"]');
  assert.equal(await page.evaluate(() => localStorage.getItem('ww.theme')), 'auto');
  assert.equal(await page.evaluate(() => document.documentElement.dataset.theme), await page.evaluate(() => matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));
  await page.click('#spage [data-th="dark"]');
  assert.deepEqual(await page.locator('#spage [data-look]').evaluateAll(l => l.map(e => e.dataset.look)), ['dawn', 'contour', 'silk', 'mist', 'grid', 'none', 'neb', 'sky', 'pond']);
  await page.click('#spage [data-look="contour"]'); assert.equal(await page.locator('#hbgCv').isHidden(), true);   // calm where you work, until you ask
  await page.click('#spage [data-set="lookbehind"]'); await page.waitForSelector('#spage [data-set="lookbehind"].on'); await page.keyboard.press('Escape');
  await page.waitForFunction(() => window.Scenes && Scenes.on && Scenes.place === 'session' && Scenes.kind === 'contour' && $('hbgCv').width > 0);
  const idleOne = await newSession('a quiet one'); await idle(idleOne); await page.click(`.sess[data-id="${idleOne}"]`); await page.waitForFunction(id => V.sel === id && selSession().status === 'idle', idleOne);
  await page.waitForTimeout(300); const shot = () => page.evaluate(() => $('hbgCv').toDataURL()), was = await shot(); await page.waitForTimeout(400); assert.ok(await shot() === was);
  await page.evaluate(() => { for (const k of ['ww.look', 'ww.behind']) localStorage.removeItem(k); });
  await page.reload(); await page.waitForSelector('.sess'); assert.equal(await page.locator('#hbgCv').isHidden(), true);
});

ui('window: the backgrounds of before become one theme', async () => {
  try {
    await page.evaluate(() => { const L = localStorage; L.removeItem('ww.look'); L.setItem('ww.bg.wall', 'orbits'); L.setItem('ww.bg.session', 'leaf'); L.setItem('ww.bg.side', 'tide'); L.setItem('ww.motion.wall', 'never'); });
    await page.reload(); await page.waitForSelector('.sess');
    assert.deepEqual(await page.evaluate(() => [lookOf().kind, lookBehind(), lookMoves(), Object.keys(localStorage).filter(k => /^ww\.(bg|motion|limits)\./.test(k)).length]), ['neb', true, false, 0]);
    await page.evaluate(() => { localStorage.removeItem('ww.look'); localStorage.setItem('ww.bg.wall', 'pond'); }); await page.reload(); await page.waitForSelector('.sess');
    assert.equal(await page.evaluate(() => lookOf().kind), 'pond');
  } finally { await page.evaluate(() => { for (const k of ['ww.look', 'ww.behind', 'ww.motion', 'ww.limits']) localStorage.removeItem(k); }); await page.reload(); await page.waitForSelector('.sess'); }
});

ui('window: a seasonal theme comes on its days and leaves, says so on Home, and stays away when you keep your own', async () => {
  const on = (day, zone) => page.evaluate(([day, zone]) => { const was = Intl.DateTimeFormat, d0 = localStorage.getItem('ww.day'); Intl.DateTimeFormat = () => ({ resolvedOptions: () => ({ timeZone: zone }) }); localStorage.setItem('ww.day', day);
    try { return season()?.k || ''; } finally { Intl.DateTimeFormat = was; localStorage.setItem('ww.day', d0); } }, [day, zone]);
  for (const [day, k, all] of [['2026-11-30', ''], ['2026-12-01', 'snow', 1], ['2027-01-06', 'snow', 1], ['2027-01-07', ''], ['2026-04-23', ''], ['2026-04-24', 'belt'], ['2026-05-07', 'belt'], ['2026-05-08', ''], ['2026-06-17', 'jani'], ['2026-06-25', 'jani'], ['2026-06-26', ''],
    ['2026-10-25', 'hallow', 1], ['2026-11-01', 'hallow', 1], ['2026-11-02', ''], ['2026-11-11', 'belt'], ['2026-11-25', 'belt'], ['2026-11-26', '']]) {
    assert.equal(await on(day, 'Europe/Riga'), k, day); assert.equal(await on(day, 'Europe/Berlin'), all ? k : '', day + ' elsewhere'); }
  const day = d => page.evaluate(d => { localStorage.setItem('ww.day', d); renderHome(); }, d), kind = k => page.waitForFunction(k => window.Scenes?.on && Scenes.kind === k, k);
  await page.click('#newBtn'); await page.waitForSelector('#dash .hcd');
  try {
    assert.equal(await page.locator('#dash .hsea').count(), 0);
    await day('2026-12-24'); await kind('snow'); await page.waitForSelector('#dash .hsea:has-text("Snow is here until 6 January.")');
    await page.waitForFunction(() => { const c = $('hbgTop'); return !c.hidden && c.getContext('2d').getImageData(0, 0, c.width, c.height).data.some((v, i) => i % 4 === 3 && v > 0); });   // it lies on the cards
    await page.click('#dash [data-seaok]'); await page.waitForSelector('#dash .hsea', { state: 'detached' }); await kind('snow');
    await page.evaluate(() => localStorage.removeItem('ww.season')); await day('2026-12-24');
    await page.click('#dash [data-seaoff]'); await page.waitForSelector('#dash .hsea', { state: 'detached' }); await kind('neb');
    await day('2027-01-02'); await kind('neb');                                           // the same winter
    await page.click('#hset'); await page.click('#spage [data-look="snow"]'); await page.keyboard.press('Escape'); await kind('snow');   // taken back in Settings
    await page.click('#hset'); await page.click('#spage [data-look="grid"]'); await page.keyboard.press('Escape'); await kind('grid');
    await day('2027-12-01'); await kind('snow'); await page.waitForSelector('#dash .hsea');  // and the next one
    await day('2027-08-01'); await kind('grid'); await page.waitForSelector('#dash .hsea', { state: 'detached' });
    await page.click('#hset'); await page.waitForSelector('#spage [data-look="grid"].on'); assert.equal(await page.locator('#spage [data-look="snow"]').count(), 0); await page.keyboard.press('Escape');
  } finally { await page.evaluate(() => { for (const k of ['ww.look', 'ww.season']) localStorage.removeItem(k); localStorage.setItem('ww.day', '2026-08-01'); renderHome(); }); }
});

ui('window: the snow on Home\'s cards stays on Home, also with the theme behind sessions', async () => {
  const lies = () => page.waitForFunction(() => { const c = $('hbgTop'); return !c.hidden && c.width && c.getContext('2d').getImageData(0, 0, c.width, c.height).data.some((v, i) => i % 4 === 3 && v > 0); });
  const home = async () => { await page.click('#newBtn'); await page.waitForSelector('#dash .hcd'); await lies(); }, gone = where => page.waitForFunction(() => !isHome() && $('hbgTop').hidden, null, { timeout: 3000 }).catch(() => assert.fail('snow over ' + where));
  try {
    for (const behind of ['off', 'on']) {
      await page.evaluate(b => { localStorage.setItem('ww.day', '2026-12-24'); localStorage.setItem('ww.behind', b); renderHome(); }, behind);
      await home(); await page.click('#newSess'); await gone('a new session, behind ' + behind);
      await home(); await page.locator('.sess').first().click(); await gone('a session, behind ' + behind);
      await page.click('#newSess'); await gone('a new session after a session, behind ' + behind); }
    await home();                                                                       // and it is back on Home
  } finally { await page.evaluate(() => { for (const k of ['ww.look', 'ww.season', 'ww.behind']) localStorage.removeItem(k); localStorage.setItem('ww.day', '2026-08-01'); renderHome(); }); }
});

ui('window: five quick clicks on the heading open the seasonal themes to choose on any day, five more hide them again', async () => {
  const knock = (sel, n = 5) => page.click(sel, { clickCount: n }), kind = k => page.waitForFunction(k => window.Scenes?.on && Scenes.kind === k, k);
  await page.click('#newBtn'); await page.waitForSelector('#dash .hcd');
  try {
    await page.click('#hset'); await page.click('#spage [data-look="silk"]'); await page.waitForSelector('#spage [data-look="silk"].on');
    await knock('#spage .pgh', 4); await page.waitForTimeout(800); await page.click('#spage .pgh');   // not quick enough
    assert.equal(await page.locator('#spage [data-look="jani"]').count(), 0); await page.waitForTimeout(800);
    await knock('#spage .pgh'); await page.waitForSelector('#spage [data-look="jani"]');
    assert.deepEqual(await page.locator('#spage [data-look]').evaluateAll(l => l.slice(0, 4).map(e => e.dataset.look)), ['snow', 'belt', 'jani', 'hallow']);
    await page.click('#spage [data-look="jani"]'); await page.waitForSelector('#spage [data-look="jani"].on'); await kind('jani');
    await page.reload(); await page.waitForSelector('.sess'); await page.click('#newBtn'); await kind('jani'); assert.equal(await page.locator('#dash .hsea').count(), 0);
    await toWall(); await kind('jani'); await page.click('[data-wlook]'); await knock('.wllk h2');
    await page.waitForSelector('.wllk [data-look="jani"]', { state: 'detached' }); await kind('silk'); await page.keyboard.press('Escape'); await offWall();
  } finally { await page.evaluate(() => { for (const k of ['ww.look', 'ww.lookWas', 'ww.seasons']) localStorage.removeItem(k); renderHome(); }); }
});

// What moves is not sat through: the next seconds of a theme are drawn at once.
const pass = async s => { await page.waitForFunction(() => window.Scenes); await page.evaluate(s => Scenes.pass(s), s); };

// The belt, in Latvia: how much of the middle of the canvas, where its sign goes, is red or white.
const beltMid = sel => page.evaluate(sel => { const c = $(sel), k = c.width / c.clientWidth, y = lookEnv(sel === 'wlCv' ? 'wall' : 'home', c.clientWidth, c.clientHeight).band, d = c.getContext('2d').getImageData((c.clientWidth / 2 - 30) * k, (y + 55 - 20) * k, 60 * k, 40 * k).data;
  let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] > 110) n++; return n / (d.length / 4); }, sel);

const inLatvia = () => page.evaluate(() => { const P = Intl.DateTimeFormat.prototype, was = P.resolvedOptions; P.resolvedOptions = function () { return { ...was.call(this), timeZone: 'Europe/Riga' }; }; });

const beltOff = async () => { await page.evaluate(() => { for (const k of ['ww.look', 'ww.lookWas', 'ww.seasons', 'ww.season', 'ww.belt', 'ww.beltSeen', 'ww.games']) localStorage.removeItem(k); localStorage.setItem('ww.day', '2026-08-01'); H.view = 'pick'; localStorage.setItem('ww.home', 'pick'); }); await page.reload(); await page.waitForSelector('.sess'); };

ui('window: the belt is woven further every day in November, its torn ends come closer in May, and the sign is there after the holiday', async () => {
  await page.click('#newBtn'); await page.waitForSelector('#dash .hcd');
  const day = async d => { await page.evaluate(d => { localStorage.setItem('ww.day', d); renderHome(); }, d); await pass(6); }, seen = (k, u) => page.waitForFunction(([k, u]) => { const o = readKept('ww.beltSeen'); return Scenes.kind === 'belt' && o?.k === k && o.u === u; }, [k, u]);
  try {
    await inLatvia();
    const now = d => page.evaluate(d => { localStorage.setItem('ww.day', d); const b = beltNow(); return [b.s, b.d, b.y]; }, d);
    for (const [d, ...want] of [['2026-11-11', 'nov', 0, 2026], ['2026-11-25', 'nov', 14, 2026], ['2027-01-20', 'nov', 14, 2026], ['2027-04-24', 'may', 0, 2027], ['2027-05-04', 'may', 10, 2027], ['2027-08-01', 'may', 13, 2027]]) assert.deepEqual(await now(d), want, d);
    await day('2027-04-24'); await seen('may-2027', 0); assert.equal(await beltMid('hbgCv'), 0);   // far apart
    assert.equal(await page.locator('#dash .h-today .rib').count(), 1);
    await page.waitForSelector('#dash .hsea:has-text("Independence is here until 7 May.")');
    await day('2027-05-03'); await seen('may-2027', 9); assert.ok(await beltMid('hbgCv') < .6);     // the threads nearly meet, and there is no sign
    await day('2027-05-05'); await seen('may-2027', 11); assert.ok(await beltMid('hbgCv') > .95);   // the holiday was not seen, but what it did is
    await day('2026-11-17'); await seen('nov-2026', 6); assert.ok(await beltMid('hbgCv') < .6);
    await day('2026-11-19'); await seen('nov-2026', 8); assert.ok(await beltMid('hbgCv') > .95);
    await page.evaluate(() => lookSet('motion', false)); await day('2026-11-20'); await seen('nov-2026', 9);   // Motion off: at once
    await day('2026-08-01'); await page.waitForSelector('#dash .rib', { state: 'detached' });
  } finally { await page.evaluate(() => localStorage.removeItem('ww.motion')); await beltOff(); }
});

ui('window: with the seasonal themes unlocked, the belt has its season and day to choose, in Settings and on the Wall', async () => {
  const slide = (sel, v) => page.locator(sel).evaluate((e, v) => { e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); }, v);
  await page.click('#newBtn'); await page.waitForSelector('#dash .hcd');
  try {
    await page.evaluate(() => localStorage.setItem('ww.seasons', 'all')); await page.click('#hset'); await page.waitForSelector('#spage [data-look="snow"]');
    assert.equal(await page.locator('.bctl').count(), 0);                             // only with the belt
    await page.click('#spage [data-look="belt"]'); const out = page.locator('#spage .bctl output');
    assert.equal(await out.innerText(), '7 May');                                    // whole, outside its season
    await page.click('#spage [data-belts="nov"]'); assert.equal(await out.innerText(), '25 November');
    await slide('#spage [data-beltd]', 6); assert.equal(await out.innerText(), '17 November');
    await page.keyboard.press('Escape'); await page.waitForFunction(() => window.Scenes && Scenes.on && Scenes.kind === 'belt'); await pass(6); await page.waitForFunction(() => window.Scenes && Scenes.sc.hit(20, $('main').clientHeight - 110) && !Scenes.sc.hit($('main').clientWidth / 2 - 140, $('main').clientHeight - 110)); assert.ok(await beltMid('hbgCv') < .6);
    await toWall(); await page.click('[data-wlook]'); await page.waitForSelector('.wllk .bctl'); assert.equal(await page.locator('.wllk output').innerText(), '17 November');
    await page.click('.wllk [data-belts="may"]'); await page.waitForSelector('.wllk .bctl'); assert.equal(await page.locator('.wllk output').innerText(), '7 May'); await pass(5); await page.waitForFunction(() => window.Scenes && Scenes.age > 4); assert.ok(await beltMid('wlCv') > .95);
    await page.focus('.wllk [data-beltd]'); await page.keyboard.press('Home'); assert.equal(await page.locator('.wllk output').innerText(), '24 April');
    assert.equal(await page.evaluate(() => document.activeElement.matches('[data-beltd]')), true);   // the panel is not built anew under the slider
    await page.waitForFunction(() => !Scenes.sc.hit($('wlCv').clientWidth / 2, $('wlCv').clientHeight / 2 + 50)); await pass(4.5); assert.equal(await beltMid('wlCv'), 0);
    assert.equal(await page.evaluate(() => localStorage.getItem('ww.beltSeen')), null);              // what is chosen is not what was seen
    await page.click('.wllk h2', { clickCount: 5 }); await page.waitForSelector('.wllk .bctl', { state: 'detached' });
    assert.equal(await page.evaluate(() => localStorage.getItem('ww.belt')), null); await page.keyboard.press('Escape'); await offWall();
  } finally { await beltOff(); }
});

ui('window: a theme comes to life the first time it shows on Home and on the Wall, can be used meanwhile, and only then; Motion off has the finished picture', async () => {
  await page.click('#newBtn'); await page.waitForSelector('#dash .hcd');
  const age = () => page.evaluate(() => Scenes.age), young = async (yes, why) => { const a = await age(); assert.ok(yes ? a < 3 : a > 90, `${why}: ${a}`); };
  try {
    await page.evaluate(async () => { localStorage.setItem('ww.seasons', 'all'); localStorage.setItem('ww.games', 'top'); await scenes(); });
    for (const k of ['pond', 'snow', 'jani', 'belt', 'hallow', 'silk']) {
      await page.evaluate(k => setLook(k), k); await page.waitForFunction(k => Scenes.kind === k, k); await young(true, k);
      if (k === 'belt') assert.ok(await page.evaluate(() => Scenes.sc.hit(20, $('main').clientHeight - 110)));   // there to be clicked from the start
      await page.evaluate(k => { setLook('grid'); setLook(k); }, k); await young(false, k + ' again');
    }
    await page.evaluate(() => setLook('pond')); await toWall(); await page.waitForFunction(() => window.Scenes && Scenes.kind === 'pond' && Scenes.place === 'wall'); await young(true, 'on the Wall');
    await page.evaluate(() => { setLook('grid'); setLook('pond'); }); await young(false, 'on the Wall again');
    await page.evaluate(() => lookRedraw()); await young(true, 'redrawn');
    await page.evaluate(() => { lookSet('motion', false); setLook('snow'); }); await young(false, 'Motion off');
    await offWall();
  } finally { await page.evaluate(() => localStorage.removeItem('ww.motion')); await beltOff(); }
});

ui('window: a click on a sign of the belt spreads it over Home, once more takes it away; it can be pulled, and a card over it is still a card', async () => {
  await page.click('#newBtn'); await page.waitForSelector('#dash .hcd');
  try {
    await inLatvia(); await page.evaluate(() => { localStorage.setItem('ww.day', '2026-11-25'); localStorage.setItem('ww.games', 'top'); localStorage.setItem('ww.beltSeen', JSON.stringify({ k: 'nov-2026', u: 14 })); renderHome(); });
    await page.waitForFunction(() => window.Scenes && Scenes.on && Scenes.kind === 'belt');
    const pick = () => page.evaluate(() => readKept('ww.beltSeen').pick ?? null), m = await page.locator('#main').boundingBox(), y = m.y + m.height - 110, x = m.x + m.width - 160, shot = () => page.evaluate(() => $('hbgCv').toDataURL());
    await page.mouse.move(x, y); await page.waitForSelector('#main.onbelt');
    await page.mouse.click(x, y); const a = await pick(); assert.ok(a != null);
    await page.mouse.move(m.x + 30, m.y + 300); await pass(2.5); const was = await shot();
    await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x - 150, y, { steps: 5 }); await page.mouse.up(); assert.equal(await pick(), a);   // pulled, not clicked
    await page.mouse.move(m.x + 30, m.y + 300); await page.waitForTimeout(300); assert.notEqual(await shot(), was);
    await page.reload(); await page.waitForSelector('.sess'); await inLatvia(); await page.click('#newBtn'); await page.waitForSelector('#dash .hcd'); await page.waitForFunction(() => window.Scenes?.on && Scenes.kind === 'belt'); await page.mouse.click(m.x + 60, y); const b = await pick(); assert.notEqual(b, a);
    await page.mouse.click(m.x + 60, y); assert.equal(await pick(), null);
    await page.click('#dash [data-sid] >> nth=0'); await page.waitForSelector('.sess.sel');
  } finally { await beltOff(); }
});

ui('window: the Wall\'s scenes: chosen in place, still when asked, the star chart\'s dial and pages, and a game in the pond', () => wide(async () => {
  await toWall();
  try {
    assert.equal(await page.evaluate(() => Scenes.kind), 'neb');
    // the nebula's sky is as dark in the light theme as in the dark one; the star chart is parchment there
    const sky = await page.evaluate(async () => { const was = themePref(), r = {};
      for (const [t, k] of [['light', 'neb'], ['light', 'sky'], ['light', 'silk'], ['dark', 'sky']]) { setTheme(t); const d = (await new Promise(r => Scenes.thumb(k, r))).getContext('2d').getImageData(0, 0, 300, 164).data; let n = 0; for (let i = 0; i < d.length; i += 4) n += (d[i] + d[i + 1] + d[i + 2]) / 3; r[t + k] = n / (d.length / 4); }
      setTheme(was); return r; });
    assert.ok(sky.lightneb < 90 && sky.darksky < 90 && sky.lightsky > 150 && sky.lightsilk > 180, JSON.stringify(sky));
    await page.click('[data-wlook]');
    for (const t of ['light', 'dark']) { await page.click(`#wlOver [data-th="${t}"]`); await page.waitForSelector(`html[data-theme="${t}"] #wlOver [data-th="${t}"].on`); }   // light or dark, in the picker too
    await page.click('#wlOver [data-look="sky"]'); await page.waitForFunction(() => window.Scenes && Scenes.kind === 'sky'); await page.keyboard.press('Escape');
    await page.waitForSelector('.wllk', { state: 'detached' });
    // the dial makes the chart parchment in the dark theme too, and back
    await page.waitForSelector('#wall[data-ink="night"]'); await page.focus('.ch-strip'); await page.keyboard.press('ArrowLeft'); await page.waitForSelector('#wall[data-ink="paper"]');
    assert.equal(await page.evaluate(() => localStorage.getItem('ww.chart')), 'paper'); await page.keyboard.press('ArrowRight'); await page.waitForSelector('#wall[data-ink="night"]');
    // a project's page: its sessions, one of them opens; Esc is the whole sky again
    const G = await page.evaluate(() => { const s = Scenes.sessions[0]; return { p: s.p, n: Scenes.sessions.filter(x => x.p === s.p).length, at: Scenes.sc.where(s.sid) }; });
    const spot = await page.evaluate(([x, y]) => { for (let r = 30; r < 90; r += 6) for (let a = 0; a < 6.3; a += .4) { const q = [x + Math.cos(a) * r, y + Math.sin(a) * r]; Scenes.sc.hand('move', ...q); if (Scenes.sc.cursor() === 'pt' && !Scenes.sc.at(...q)) return q; } }, G.at);
    await page.mouse.click(...spot); await page.waitForSelector('.ch-folio.on'); assert.equal(await page.locator('.ch-folio li').count(), await page.evaluate(() => Scenes.sessions.filter(s => s.p === document.querySelector('.ch-folio h2').textContent).length));
    await page.keyboard.press('Escape'); await page.waitForSelector('.ch-folio:not(.on)', { state: 'attached' });
    // the pond's game: played, ended with Esc, scored
    await page.click('[data-wlook]'); await page.click('#wlOver [data-look="pond"]'); await page.waitForFunction(() => window.Scenes && Scenes.kind === 'pond'); await page.keyboard.press('Escape');
    await page.click('[data-wgame]'); await page.click('[data-wbegin]'); await page.waitForFunction(() => window.Scenes && Scenes.sc.playing()); await page.waitForSelector('#wlScore');
    await page.keyboard.press('Escape'); await page.waitForFunction(() => !Scenes.sc.playing()); await page.waitForSelector('.wlgame .pts');
    await page.keyboard.press('Escape'); await page.waitForSelector('.wlgame', { state: 'detached' });
    // Motion off: the picture stands still
    await page.click('[data-wlook]'); await page.click('[data-wmotion]'); await page.mouse.move(700, 500); await page.waitForTimeout(200);
    const shot = () => page.evaluate(() => document.getElementById('wlCv').toDataURL()); const a = await shot(); await page.waitForTimeout(300); assert.equal(await shot() === a, true);
    await page.click('[data-wmotion]');
  } finally { await page.evaluate(() => localStorage.removeItem('ww.motion')); await offWall(); }
}));

// The puzzle on the chart, drawn star by star along a way that takes every line once.
const starWay = () => page.evaluate(() => { const z = Scenes.sc.puzzle, d = z.P.map((_, i) => z.E.filter(e => e.includes(i)).length), go = (c, l, o) => { if (!l.length) return o;
  for (const e of l) if (e.includes(c)) { const n = e[0] === c ? e[1] : e[0], r = go(n, l.filter(q => q !== e), [...o, n]); if (r) return r; } return null; };
  const s = Math.max(0, d.findIndex(v => v % 2)); return go(s, z.E, [s]); });

const starAt = n => page.evaluate(n => Scenes.sc.star(n), n);

ui('window: the constellations: found by drawing every line once, kept, and the next one comes the day after', () => wide(async () => {
  await toWall();
  try {
    await page.evaluate(() => setLook('sky')); await page.waitForFunction(() => window.Scenes && Scenes.kind === 'sky');
    // the wheel turns with the pointer, and the chart stays in view while it does
    { const c = await page.evaluate(() => Scenes.sc.middle()), where = () => page.evaluate(() => Scenes.sc.where(Scenes.sessions[0].sid)), was = await where();
      await page.mouse.move(c[0] + 20, c[1] - 150); await page.mouse.down(); await page.mouse.move(c[0] + 150, c[1] - 60, { steps: 8 }); assert.equal(await page.locator('#wlCv').isVisible(), true); await page.mouse.up();
      const now = await where(); assert.ok(Math.hypot(now[0] - was[0], now[1] - was[1]) > 30); }
    const mid = await page.evaluate(() => Scenes.sc.middle()); await page.mouse.move(...mid); await page.waitForSelector('.skc.sky .on:has-text("Tonight’s constellation")'); await page.mouse.click(...mid);
    await page.waitForSelector('.ch-play.on'); const way = await starWay(), first = await page.evaluate(() => Scenes.sc.puzzle.k), len = () => page.evaluate(() => Scenes.sc.puzzle.used.length);
    // a line is taken back with Ctrl+Z, a right click or the button; what is drawn is there again after leaving
    await page.mouse.click(...await starAt(way[0])); await page.mouse.click(...await starAt(way[1])); assert.equal(await len(), 1);
    await page.keyboard.press('Control+z'); assert.equal(await len(), 0);
    await page.mouse.click(...await starAt(way[1])); assert.equal(await len(), 1); await page.mouse.click(...mid, { button: 'right' }); assert.equal(await len(), 0);
    await page.mouse.click(...await starAt(way[1])); await page.keyboard.press('Escape'); await page.waitForSelector('.ch-play:not(.on)', { state: 'attached' }); assert.equal(await page.evaluate(() => Stars.own.length), 0);
    await page.evaluate(() => Scenes.sc.play()); assert.equal(await len(), 1);
    // drawn with the button held too, resting a moment on each star
    await page.click('.ch-play [data-p="over"]'); await page.mouse.move(...await starAt(way[0])); await page.mouse.down();
    for (const n of way.slice(1, 3)) { await page.mouse.move(...await starAt(n), { steps: 8 }); await page.waitForTimeout(260); } await page.mouse.up(); assert.equal(await len(), 2);
    // any two stars can be joined: a wrong drawing with no line left finds nothing
    await page.click('.ch-play [data-p="over"]'); assert.equal(await len(), 0);
    const wrong = await page.evaluate(() => { const z = Scenes.sc.puzzle, N = z.P.length, has = (l, a, b) => l.some(e => e.includes(a) && e.includes(b)), go = o => { if (o.length > z.E.length) return o;
      const c = o.at(-1), done = o.slice(1).map((b, i) => [o[i], b]); for (let n = 0; n < N; n++) if (n !== c && !has(done, c, n) && (o.length > 1 || !has(z.E, c, n))) { const r = go([...o, n]); if (r) return r; } return null; }; for (let i = 0; i < N; i++) { const r = go([i]); if (r) return r; } });
    for (const n of wrong) await page.mouse.click(...await starAt(n)); await page.waitForSelector('.ch-play .stuck'); assert.equal(await page.evaluate(() => Stars.own.length), 0);
    await page.click('.ch-play [data-p="over"]');
    for (const n of way) await page.mouse.click(...await starAt(n));
    await page.waitForSelector('.ch-play h2'); assert.deepEqual(await page.evaluate(() => Stars.own), [first]);
    await page.click('.ch-play .go'); await page.waitForSelector('.ch-play:not(.on)', { state: 'attached' });
    assert.equal(await page.evaluate(() => Stars.tonight()), null); assert.equal(await page.evaluate(() => { const o = JSON.parse(localStorage.getItem('ww.stars')); o.last--; localStorage.setItem('ww.stars', JSON.stringify(o)); Stars.read(); return !!Stars.tonight() && Stars.tonight().k !== o.own[0]; }), true);
    // the first part of Aries is gold, and can be put away
    await page.waitForSelector('.ch-gilt[aria-pressed="true"]'); await page.click('.ch-gilt'); await page.waitForSelector('.ch-gilt[aria-pressed="false"]'); assert.equal(await page.evaluate(() => Stars.total()), 1);
    // every puzzle can be drawn: in one stroke, and none of its stars is left out
    assert.deepEqual(await page.evaluate(() => [...Stars.REAL, ...Stars.INV].filter(o => { const d = o.p.map((_, i) => o.e.filter(e => e.includes(i)).length), seen = new Set([0]); for (let i = 0; i < o.p.length; i++) for (const [a, b] of o.e) if (seen.has(a) || seen.has(b)) { seen.add(a); seen.add(b); }
      return d.some(n => !n) || d.filter(n => n % 2).length > 2 || seen.size !== o.p.length || !o.q || !o.n; }).map(o => o.k)), []);
  } finally { await offWall(); }
}));

ui('window: the star chart and the nebula are painted off to the side: they put themselves together once, are there at once when you come back, and need no worker', () => wide(async () => {
  await toWall();
  const full = async k => { await page.waitForFunction(k => Scenes.kind === k, k); await page.evaluate(() => Scenes.sc.ready); };
  try {
    for (const k of ['sky', 'neb']) {
      await page.evaluate(k => { setLook('silk'); window.Chart.forget(); window.Nebula.forget(); window.asked = []; window.run0 ||= Painter.run; Painter.run = (what, ...a) => { asked.push(what); return run0(what, ...a); }; setLook(k); }, k);
      // the sessions can be opened before anything is painted
      assert.ok(await page.evaluate(() => { const c = $('wlCv').getBoundingClientRect(); for (let y = 60; y < c.height - 130; y += 4) for (let x = 10; x < c.width; x += 4) if (Scenes.sc.at(x, y)) return true; return false; }));
      await full(k); const what = k === 'sky' ? 'chart' : 'gas'; assert.equal(await page.evaluate(w => asked.filter(a => a === w).length, what), 1);
      await page.evaluate(k => { setLook('silk'); setLook(k); }, k); await full(k); assert.equal(await page.evaluate(w => asked.filter(a => a === w).length, what), 1);   // not painted again
    }
    // Redraw, in the theme's pop-up and in Settings: painted again from nothing, by a worker of its own
    await page.click('[data-wlook]');
    for (const k of ['sky', 'neb']) { await page.evaluate(k => { setLook(k); }, k); await full(k);
      await page.waitForFunction(() => [...document.querySelectorAll('#wlOver [data-lkth]')].every(i => i.dataset.lkth === 'none' || i.firstChild));   // the small pictures are painted too
      const n = await page.evaluate(() => { const n = asked.length; window.sc0 = Scenes.sc; return n; });
      await page.click('#wlOver [data-redraw]'); await page.waitForFunction(() => window.Scenes && Scenes.sc && Scenes.sc !== sc0); await full(k); assert.equal(await page.evaluate(([n, w]) => asked.slice(n).filter(a => a === w).length, [n, k === 'sky' ? 'chart' : 'gas']), 1); }
    await page.evaluate(() => setLook('none')); await page.waitForSelector('#wlOver [data-look="none"].on'); assert.equal(await page.locator('#wlOver [data-redraw]').count(), 0);
    await page.evaluate(() => setLook('neb')); await full('neb'); await page.keyboard.press('Escape'); await page.waitForSelector('.wllk', { state: 'detached' });
    await page.click('#wlTop [data-wset]'); await page.evaluate(() => { stab = 4; renderSettings(); window.sc0 = Scenes.sc; }); await page.click('#spage [data-redraw]'); await page.waitForFunction(() => window.Scenes && Scenes.sc && Scenes.sc !== sc0); await full('neb');
    await page.keyboard.press('Escape'); await page.waitForSelector('#sdim', { state: 'hidden' });
    // the small pictures of both in Settings are painted, not left blank
    for (const k of ['sky', 'neb']) assert.ok(await page.evaluate(k => new Promise(r => Scenes.thumb(k, c => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let lo = 999, hi = 0; for (let i = 0; i < d.length; i += 4) { const v = d[i] + d[i + 1] + d[i + 2]; lo = Math.min(lo, v); hi = Math.max(hi, v); } r(hi - lo > 200); })), k), k);
    // where there is no worker the window paints it itself
    const bare = await browser.newPage();
    try { await bare.addInitScript(() => { delete window.OffscreenCanvas; }); await bare.goto(page.url()); await bare.waitForSelector('.sess'); await bare.evaluate(() => scenes()); assert.deepEqual(await bare.evaluate(async () => { const got = []; await Painter.run('figure', { i: 0, night: true, s: 1, fz: 1 }, (n, c) => got.push([n, c.width])).done; return got; }), [['ink', 300], ['wash', 300]]); } finally { await bare.close(); }
  } finally { await page.evaluate(() => { if (window.run0) Painter.run = run0; }); await offWall(); }
}));

ui('window: beside a project\'s page the star chart\'s hand for today stands above the list, also in a tall window', () => wide(async () => {
  await toWall();
  try {
    await page.evaluate(() => setLook('sky')); await page.waitForFunction(() => window.Scenes && Scenes.kind === 'sky');
    const settled = async () => { await pass(5); let was; await until(async () => { const q = JSON.stringify(await page.evaluate(() => [Scenes.sc.today, Scenes.sc.middle()])), same = q === was; was = q; await new Promise(r => setTimeout(r, 120)); return same; }, 'the wheel to stand still'); return page.evaluate(() => Scenes.sc.today); };
    for (const [width, height] of [[820, 1000], [1150, 1200], [1440, 900]]) {
      await page.setViewportSize({ width, height }); await page.waitForFunction(([w, h]) => $('wlCv').width >= w - 2 && $('wlCv').getBoundingClientRect().height <= h && Math.abs(Scenes.sc.middle()[1] - h / 2) < 90, [width, height]);
      const rest = await settled();
      // the wheel turns on: a click that came too late for the spot is made again
      await until(async () => { const at = await page.evaluate(() => { const [x, y] = Scenes.sc.where(Scenes.sessions[0].sid); for (let r = 30; r < 90; r += 6) for (let a = 0; a < 6.3; a += .4) { const q = [x + Math.cos(a) * r, y + Math.sin(a) * r]; Scenes.sc.hand('move', ...q); if (Scenes.sc.cursor() === 'pt' && !Scenes.sc.at(...q)) return q; } });
        await page.mouse.click(...at); return page.waitForSelector('.ch-folio.on', { timeout: 2000 }); }, 'the project\'s page');
      const [x, y] = await settled();
      const list = await page.evaluate(() => { const r = document.querySelector('.ch-folio ol').getBoundingClientRect(); return { top: r.top, right: r.right }; });
      assert.ok(y < list.top - 10 && x > list.right, JSON.stringify({ width, height, x, y, list }));
      await page.keyboard.press('Escape'); await page.waitForSelector('.ch-folio:not(.on)', { state: 'attached' }); const back = await settled();
      assert.ok(Math.hypot(back[0] - rest[0], back[1] - rest[1]) < 3, 'back where it was');
    }
  } finally { await offWall(); }
}));

ui('window: the games have a page, a card on Home while there is something new, and one setting; they are played over any theme', () => wide(async () => {
  const id = await newSession('while playing'); await idle(id);
  try {
    await page.evaluate(() => { for (const k of ['ww.games', 'ww.gamesSeen', 'ww.stars', 'ww.pond']) localStorage.removeItem(k); window.Stars?.read(); setLook('silk'); }); await page.click('#newBtn');
    await page.waitForSelector('.h-games [data-gplay="sky"]'); await page.waitForSelector('.h-games [data-gplay="pond"]');
    // "Don't show again" leaves the button; Undo brings the card back
    await page.click('[data-gnever]'); await page.waitForSelector('.h-games', { state: 'detached' }); assert.equal(await page.locator('#hGames').isVisible(), true);
    await page.click('#dtoast button'); await page.waitForSelector('.h-games');
    // the page, and what was done in a panel of its own
    await page.click('#hGames'); await page.waitForSelector('#gmpg .gmc >> nth=1'); await page.click('[data-gach="pond"]'); assert.equal(await page.locator('#gmd .ac li').count(), 6);
    await page.keyboard.press('Escape'); assert.equal(await page.evaluate(() => $('gmd').open), false); assert.equal(await page.locator('#gmpg').isVisible(), true);
    await page.click('[data-gach="sky"]'); assert.equal(await page.locator('#gmd .zd li').count(), 12); await page.click('#gmd [data-gx]');
    await page.keyboard.press('Escape'); await page.waitForSelector('#gmpg', { state: 'hidden' });
    // played over another theme, with a session open: it steps aside, and is there again
    await toWall(); await page.evaluate(id => wallShow(id), id); await pane(id); await page.click('[data-wgames]'); await page.click('.gmc .wlb[data-gplay="sky"]');
    await page.waitForFunction(() => window.Scenes && Scenes.kind === 'sky' && Scenes.sc.puzzle); assert.equal(await page.locator('.wlpane').isVisible(), false); assert.equal(await page.evaluate(() => WL.panes.length), 1);
    await page.keyboard.press('Escape'); await page.keyboard.press('Escape'); await page.waitForSelector('#gmpg:not([hidden])'); assert.equal(await page.evaluate(() => WL.play), null);
    await page.click('.gmc .wlb[data-gplay="pond"]'); await page.waitForSelector('.wlgame [data-wbegin]'); await page.click(`.wlcard[data-id="${id}"] .hit`); await page.waitForFunction(() => window.Scenes && Scenes.kind === 'silk' && !WL.play);
    assert.equal(await page.locator('.wlpane').isVisible(), true); assert.equal(await page.evaluate(() => Scenes.kind), 'silk');
    await page.evaluate(() => { for (const p of [...WL.panes]) wallDrop(p.id); }); await page.click('#wlTop [data-whome]'); assert.equal(await page.locator('.h-games').count(), 0);   // both were opened: nothing new
    // Off: nowhere, on the Wall neither
    await page.click('#hset'); await page.click('#spage [data-gamesat="off"]'); await page.keyboard.press('Escape'); assert.equal(await page.locator('#hGames').isVisible(), false);
    await toWall(); assert.equal(await page.locator('[data-wgames]').count(), 0); await page.evaluate(() => setLook('pond')); await page.waitForFunction(() => window.Scenes && Scenes.kind === 'pond'); assert.equal(await page.locator('[data-wgame]').count(), 0);
  } finally { await page.click('#newBtn', { timeout: 500 }).catch(() => {}); await toWall(); await offWall(); await svc.call(`sessions/${id}/delete`, {}); }
}));

ui('window: on the Wall, pointing at a session\'s star names it, a click opens it, and its card opens the card the sidebar has', () => wide(async () => {
  await toWall();
  try {
    const at = await page.evaluate(() => { for (let y = 60; y < 760; y += 4) for (let x = 10; x < innerWidth - 10; x += 4) { const s = Scenes.sc.at(x, y)?.s; if (s) return [x, y, s.sid]; } });
    assert.ok(at); await page.mouse.move(at[0], at[1]); await page.waitForFunction(id => { const s = A.sessions.find(s => s.id === id); return [...document.querySelectorAll('.skc.neb .on')].some(e => e.textContent.includes(s.title.slice(0, 40))); }, at[2]); assert.equal(await page.locator('#wlTip').isVisible(), false);
    await page.mouse.move(720, 60);
    const c = page.locator('#wlDock .wlcard[data-id]').first(), id = await c.getAttribute('data-id'); await c.hover(); await page.waitForSelector(`#scard[data-sid="${id}"]:not([hidden])`);
    const [card, dock] = [await page.locator('#scard').boundingBox(), await c.boundingBox()]; assert.ok(card.y + card.height <= dock.y);
    await page.mouse.move(720, 400); await page.waitForSelector('#scard', { state: 'hidden' });
    await page.mouse.click(at[0], at[1]); await page.waitForFunction(id => WL.panes.some(p => p.id === id), at[2]);
  } finally { await offWall(); }
}));
