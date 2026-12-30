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
/** The rules of a sheet, those in @media and @container too: [selector, body]. */
function* rules(css) {
  css = css.replace(/\/\*[\s\S]*?\*\//g, '');
  for (let i = 0, from = 0; i < css.length; i++) {
    if (css[i] === '"' || css[i] === "'") { const q = css[i]; while (css[++i] !== q) if (css[i] === '\\') i++; continue; }
    if (css[i] === ';' || css[i] === '}') { from = i + 1; continue; }
    if (css[i] !== '{') continue;
    const head = css.slice(from, i).trim(); from = i + 1;
    if (/^@(media|container|supports)/.test(head)) continue;
    let d = 1, j = i; while (d) { j++; if (css[j] === '{') d++; else if (css[j] === '}') d--; }
    if (head[0] !== '@') for (const sel of apart(head, /,/)) yield [sel, css.slice(i + 1, j)];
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

test('the check itself sees each kind of clash', () => {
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
