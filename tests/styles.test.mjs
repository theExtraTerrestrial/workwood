// The styles are a file per component in ui/css (its README says how). One check of the rules that keep a component's
// styles from reaching another's, in place of a test for each clash: it reads the files, and needs no window.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const DIR = new URL('../ui/css/', import.meta.url), read = f => fs.readFileSync(new URL(f, DIR), 'utf8');
const files = fs.readdirSync(DIR).filter(f => f.endsWith('.css')).map(f => f.slice(0, -4)), text = new Map(files.map(f => [f, read(f + '.css')]));
// `page` is the ground everything stands on, `controls` are the shared buttons, menus and tiles that others may adjust
// under a name of their own, and `window` only says which parts of the top row can be pressed.
const SHARED = ['page', 'controls'], FREE = ['page', 'window'];
// What holds other components: a rule here for "any <b> inside" would reach into all of them.
const HOLDERS = new Set(['.app', '.side', '.list', '.main', '#main', '.split', '.conv', '.scroll', '.col', '#thread', '.composer', '.wall']);

const names = s => s.replace(/\[[^\]]*\]/g, '').match(/[.#][a-zA-Z_][\w-]*/g) || [];
/** The rules of a sheet, those in @media and @container too: [selector, body, what they stand in, which rule it is]. */
function* rules(css) {
  const inside = []; let nth = 0;
  css = css.replace(/\/\*[\s\S]*?\*\//g, '');
  for (let i = 0, from = 0; i < css.length; i++) {
    if (css[i] === '"' || css[i] === "'") { const q = css[i]; while (css[++i] !== q) if (css[i] === '\\') i++; continue; }
    if (css[i] === ';' || css[i] === '}') { from = i + 1; if (css[i] === '}') inside.pop(); continue; }
    if (css[i] !== '{') continue;
    const head = css.slice(from, i).trim(); from = i + 1;
    if (/^@(media|container|supports)/.test(head)) { inside.push(head); continue; }
    let d = 1, j = i; while (d) { j++; if (css[j] === '{') d++; else if (css[j] === '}') d--; }
    if (head[0] !== '@') { nth++; for (const sel of apart(head, /,/)) yield [sel, css.slice(i + 1, j), inside.join(' '), nth]; }
    i = j; from = j + 1;
  }
}
/** Split where `at` stands outside brackets: a list into selectors, a selector into its elements. */
function apart(s, at) {
  const out = ['']; let d = 0;
  for (const c of s) { if ('(['.includes(c)) d++; if (')]'.includes(c)) d--; if (!d && at.test(c)) out.push(''); else out[out.length - 1] += c; }
  return out.map(x => x.trim()).filter(Boolean);
}
const owner = new Map(), twice = [];
for (const f of files) for (const w of (/^\/\* owns:([^*]*)\*\//.exec(text.get(f))?.[1] || '').trim().split(/\s+/).filter(Boolean)) {
  const n = w[0] === '#' ? w : '.' + w;
  if (owner.has(n)) twice.push(`${n} is ${owner.get(n)}.css's, and ${f}.css claims it too`); else owner.set(n, f);
}

/** What is wrong with a selector in this file, or null. */
function wrong(f, sel) {
  if (FREE.includes(f)) return null;
  const parts = apart(sel.replace(/:(not|has)\((?:[^()]|\([^()]*\))*\)/g, ''), /[\s>+~]/).map(p => names(p).filter(n => owner.has(n)));
  const last = parts.findLastIndex(p => p.length), of = i => parts[i].map(n => owner.get(n));
  if (last < 0) return 'has no name of its own: start it from one this file owns';
  // the last name in it says whose it is; a shared control may be adjusted under a name of this file
  if (!of(last).includes(f) && !(of(last).every(o => SHARED.includes(o)) && parts.slice(0, last).some((p, i) => of(i).includes(f))))
    return `styles ${parts[last].join('')}, which is ${of(last)[0]}.css's`;
  if (last < parts.length - 1 && parts[last].every(n => HOLDERS.has(n))) {
    const n = parts[last].at(-1), rest = sel.slice(sel.lastIndexOf(n) + n.length);
    if (!/^[^\s]*\s*[>+~]/.test(rest)) return `reaches everything inside ${n}: name the part, or use >`;
  }
  return null;
}

/** Lines that never apply, since a later rule of the sheet sets the same for the same things: a name used for a second
 *  thing (the later one wins, and breaks the first), or what a redesign left behind. */
function* overridden(css) {
  const later = new Map(), all = Map.groupBy(rules(css), r => r[3]);   // read from the end: what is set after a rule is known when it is reached
  for (const list of [...all.values()].reverse()) {
    const lines = apart(list[0][1], /;/).map(l => ({ prop: l.slice(0, l.indexOf(':')).trim(), strong: /!\s*important/.test(l) })), at = r => r[2] + '|' + r[0].replace(/\s+/g, ' ');
    const again = (r, l) => [l.prop, /^(margin|padding|background)-(?!clip)/.exec(l.prop)?.[1]].some(p => p && later.get(at(r))?.some(x => x.prop === p && (x.strong || !l.strong)));
    for (const l of lines) if (list.every(r => again(r, l))) yield [list.map(r => r[0]).join(','), l.prop];
    for (const r of list) later.set(at(r), [...later.get(at(r)) || [], ...lines]);
  }
}

test('a component\'s styles stay its own: each name has one file, and only that file styles it', () => {
  const bad = [...twice], seen = new Set();
  for (const f of files) for (const [sel] of rules(text.get(f))) { names(sel).forEach(n => seen.add(n)); const w = wrong(f, sel); if (w) bad.push(`${f}.css: "${sel}" ${w}`); }
  for (const [n, f] of owner) if (!seen.has(n)) bad.push(`${f}.css owns ${n}, which nothing styles: take it out of the list`);
  // what the scripts put on the whole page is named page-…, which no component may be called
  for (const f of ['app.js', 'scenes.js', 'chart.js', 'nebula.js']) for (const [, args] of fs.readFileSync(new URL('../' + f, DIR), 'utf8').matchAll(/(?:documentElement|document\.body)\.classList\.\w+\(([^)]*)\)/g))
    for (const [, n] of args.matchAll(/'([^']+)'/g)) if (!n.startsWith('page-')) bad.push(`${f} puts "${n}" on the whole page: call it page-${n}`);
  for (const [n, f] of owner) if (n.startsWith('.page-') && f !== 'page') bad.push(`${f}.css owns ${n}: page-… is for the whole page`);
  assert.deepEqual(bad, [], '\n' + bad.join('\n') + '\nui/css/README.md says how the styles are kept apart.');
});

test('a name means one thing in its file: no line there is overridden by a later rule for the same name', () => {
  const bad = files.flatMap(f => [...overridden(text.get(f))].map(([sel, prop]) => `${f}.css: "${sel}" sets ${prop}, and again further down`));
  assert.deepEqual(bad, [], '\n' + bad.join('\n') + '\nTwo things by one name: give one its own. One thing: keep the line that counts, and take the other out.');
});

test('the check itself sees each kind of clash', () => {
  const over = css => [...overridden(css)].map(x => x.join(' '));
  assert.deepEqual(over('.a{display:flex;margin-right:12px;gap:6px}.b{gap:1px}.a{display:block;margin:0}'), ['.a display', '.a margin-right']);
  for (const ok of ['.a,.b{gap:1px}.a{gap:2px}', '.a{gap:1px}@media (width<9px){.a{gap:2px}}', '@media (width<9px){.a{gap:1px}}.a{gap:2px}', '.a{gap:1px!important}.a{gap:2px}', '.a{margin:0}.a{margin-top:1px}', '.a{height:1vh;height:1dvh}']) assert.deepEqual(over(ok), [], ok);
  assert.match(wrong('strip', '.t'), /no name of its own/);
  assert.match(wrong('strip', '.hstrip .prow'), /profile-menu\.css's/);
  assert.match(wrong('strip', '.ib:hover'), /controls\.css's/);
  assert.match(wrong('composer', '.composer b'), /reaches everything/);
  for (const ok of ['.hstrip .t', '.hstrip .ib', '.main.home .hstrip', 'html.page-phone .hstrip:not(.prow)']) assert.equal(wrong('strip', ok), null, ok);
});

test('the page loads every style file, and nothing else', () => {
  const list = fs.readFileSync(new URL('../app.css', DIR), 'utf8'), linked = [...list.matchAll(/^@import "css\/([a-z-]+)\.css";$/gm)].map(m => m[1]);
  assert.deepEqual([...linked].sort(), [...files].sort()); assert.deepEqual(linked.slice(0, 2), ['page', 'controls']);   // what the others adjust comes before them
});

test('the interface keeps to its text sizes', () => {
  const odd = [];
  for (const f of files) for (const [sel, body] of rules(text.get(f))) {
    if (/\.wlclk|\.skc|\.ch-|\.wlpts|\.tile|\.mgl|\.pav|\.th\.txt/.test(sel)) continue;            // drawings and what is lettered on them, the Wall's clock and score, and letters in a mark
    for (const [, px] of body.matchAll(/font(?:-size)?:[^;]*?([\d.]+)px/g)) if (![11, 12, 13, 14, 15, 16, 18, 20, 24, 26].includes(+px)) odd.push(`${f}.css: ${sel} ${px}px`);
  }
  assert.deepEqual(odd, []);
});
