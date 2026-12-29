// The tools Workwood gives the agent, in its own process: `show` puts a file in front of the user, and in a session
// that continues others `recall` searches those. Both only read, and planning (plans.mjs) only writes in Workwood's own
// list, so they are allowed without asking.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { createSdkMcpServer, tool } from '@anthropic-ai/claude-agent-sdk';
import { z } from 'zod';
import { previewKind } from './transcript.mjs';
import { recallTool, RECALL } from './handoff.mjs';
import { PLAN_TOOLS } from './plans.mjs';
import { BROWSER_TOOLS } from './browser.mjs';

export const SHOW = 'mcp__workwood__show';

/** The file a name means: as given, or in the first of these folders that has it. Null when there is none. */
export function findFile(name, bases) {
  let p = String(name || '').trim().replace(/^`+|`+$/g, '').replace(/^file:\/\//, '');
  if (!p) return null;
  if (p === '~' || p.startsWith('~/')) p = path.join(os.homedir(), p.slice(1));
  for (const b of path.isAbsolute(p) ? ['/'] : bases.filter(Boolean)) {
    const f = path.resolve(b, p);
    try { if (fs.statSync(f).isFile()) return f; } catch {}
  }
  return null;
}

// The words a page shows, as near as its source tells: with a space where a tag was, and without one (a word may run across a <b>).
const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', mdash: '—', ndash: '–', middot: '·', hellip: '…', rsquo: '’', lsquo: '‘', ldquo: '“', rdquo: '”', times: '×', euro: '€' };
const wordsOf = (html, gap) => html.replace(/<!--[\s\S]*?-->/g, ' ').replace(/<(script|style|head|template|noscript)\b[\s\S]*?<\/\1\s*>/gi, ' ').replace(/<[^>]+>/g, gap)
  .replace(/&(#x[\da-f]+|#\d+|[a-z]+);/gi, (e, n) => { try { return n[0] === '#' ? String.fromCodePoint(/x/i.test(n[1]) ? parseInt(n.slice(2), 16) : +n.slice(1)) : ENT[n.toLowerCase()] ?? e; } catch { return e; } }).replace(/\s+/g, ' ');
/** Where words stand on a page: the text around each place, in page order. */
export function spotsOn(html, spot) {
  const q = spot.replace(/\s+/g, ' ').trim().toLowerCase(), find = text => {
    const low = text.toLowerCase(), out = [];
    for (let i = 0; q && (i = low.indexOf(q, i)) >= 0 && out.length < 50; i += q.length) out.push((i > 30 ? '…' : '') + text.slice(Math.max(0, i - 30), i + q.length + 30).trim() + (i + q.length + 30 < text.length ? '…' : ''));
    return out;
  };
  const a = find(wordsOf(html, ' '));
  return a.length ? a : find(wordsOf(html, ''));
}

/** What `show` answers the agent: { text, error }. Nothing is changed; the window learns of it from the conversation itself. */
export function show({ file, spot, nth }, { bases, from, made = () => false }) {
  const f = findFile(file, bases());
  if (!f) return { error: true, text: `There is no file at ${file}.` };
  if (!previewKind(f)) return { error: true, text: 'Only pages (HTML), pictures, videos and PDFs can be shown.' };
  // a page is served with the files beside it, so what is shown comes from where this session works, or is its own
  const inside = d => { const r = d ? path.relative(real(d), real(f)) : '..'; return !r.startsWith('..') && !path.isAbsolute(r); };
  if (!from().some(inside) && !made(f)) return { error: true, text: 'That file is outside this project. Copy it into the project to show it.' };
  if (!spot) return { text: 'Shown.' };
  if (previewKind(f) !== 'page') return { error: true, text: 'A spot can be marked on a page (HTML) only. Leave `spot` out to show this file.' };
  let html = ''; try { html = fs.readFileSync(f, 'utf8'); } catch {}
  const at = spotsOn(html, spot);
  if (!at.length) return /<script\b/i.test(html) ? { text: `Shown. "${spot}" is not in the page's source; it is marked if the page's own script writes it.` }
    : { error: true, text: `"${spot}" is not on that page. Copy words that are visible there exactly.` };
  if (nth > at.length) return { error: true, text: `"${spot}" is on that page ${at.length === 1 ? 'once' : at.length + ' times'}, so there is no number ${nth}.` };
  if (at.length > 1 && !nth) return { error: true, text: `"${spot}" is on that page ${at.length} times. Say which one is meant with \`nth\`, or copy more of the words around it:\n${at.slice(0, 12).map((t, i) => `${i + 1}. ${t}`).join('\n')}` };
  return { text: 'Shown, with the spot marked.' };
}

const real = p => { try { return fs.realpathSync(p); } catch { return path.resolve(p); } };
const showTool = where => tool('show',
  'Put a file in front of the user: its picture stands above your answer in Workwood, and opens large on a click. Use it for each page, picture, video or PDF you made or updated '
  + 'for the user to look at, the most important first, and to point at the exact spot on a page that changed or that they asked about. Leave out working files, screenshots you took '
  + 'only to check something, and files that are part of the project\'s code. It changes no files.',
  { file: z.string().describe('Path of a page (HTML), picture, video or PDF.'),
    spot: z.string().optional().describe('Words visible on the page at the spot to mark, copied exactly.'),
    nth: z.number().int().min(1).optional().describe('Which one, counted from the top, when those words are on the page more than once.'),
    note: z.string().optional().describe('A few words shown at the mark.') },
  async a => { const r = show(a, where); return { content: [{ type: 'text', text: r.text }], ...(r.error ? { isError: true } : {}) }; },
  { annotations: { readOnlyHint: true } });

/**
 * Options for a turn. `where`: { bases, from, made }, the folders a relative name is read from, the ones it may show from,
 * and whether the session made a file; `earlier`: the sessions this one continues, or null; `plan`: the tools for planned
 * sessions (plans.mjs); `browse`: the ones for the browser (browser.mjs), which ask the user themselves about each new site.
 */
export function toolsFor(where, earlier, plan = null, browse = null) {
  return { mcpServers: { workwood: createSdkMcpServer({ name: 'workwood', version: '1.0.0', alwaysLoad: true, tools: [showTool(where), ...(earlier ? [recallTool(earlier)] : []), ...(plan || []), ...(browse || [])] }) },
    allowedTools: [SHOW, ...(earlier ? [RECALL] : []), ...(plan ? PLAN_TOOLS : []), ...(browse ? BROWSER_TOOLS : [])] };
}
