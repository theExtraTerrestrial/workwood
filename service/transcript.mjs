// Turns Claude Code messages (from a transcript file or from a live turn) into
// the few kinds of item the conversation view draws.
import { gistOf, iconFor, planOf } from './gist.mjs';
import fs from 'node:fs';
import readline from 'node:readline';
import path from 'node:path';
import os from 'node:os';
import { createHash } from 'node:crypto';

const base = p => (typeof p === 'string' ? path.basename(p) : '');
const clip = (s, n = 90) => { s = String(s || '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1) + '…' : s; };

/** One line describing a tool call, e.g. {verb:'Editing', what:'checkout.css', group:'edit'}. */
export function describeTool(name, input = {}) {
  switch (name) {
    case 'Read': return { group: 'read', verb: 'Reading', what: base(input.file_path) };
    case 'Edit': case 'MultiEdit': case 'Write': case 'NotebookEdit':
      return { group: 'edit', verb: name === 'Write' ? 'Writing' : 'Editing', what: base(input.file_path || input.notebook_path) };
    case 'Bash': case 'PowerShell': return { group: 'run', verb: 'Running', what: clip(input.description || input.command, 70) };
    case 'Grep': case 'Glob': return { group: 'search', verb: 'Searching', what: clip(input.pattern, 50) };
    case 'WebFetch': case 'WebSearch': return { group: 'web', verb: 'Looking up', what: clip(input.query || input.url, 60) };
    case 'Agent': case 'Task': return { group: 'agent', verb: 'Running an agent', what: clip(input.description, 60) };
    case 'Monitor': return { group: 'monitor', verb: 'Watching', what: clip(input.description, 70) };
    case 'TaskStop': case 'KillShell': case 'KillBash': return { group: 'other', verb: 'Stopping a background task', what: '' };
    case 'TaskOutput': case 'BashOutput': return { group: 'other', verb: 'Checking background output', what: '' };
    case 'Skill': return { group: 'skill', verb: 'Loading skill', what: String(input.skill || '') };
    case 'AskUserQuestion': return { group: 'ask', verb: 'Asking you', what: '' };
    case 'ExitPlanMode': return { group: 'plan', verb: 'Presenting a plan', what: '' };
    case 'TodoWrite': return { group: 'todo', verb: 'Updating its task list', what: '' };
    // Workwood's own tool for a session that continues others: the earlier sessions searched word for word
    case 'mcp__workwood__recall': return { group: 'recall', verb: 'Looking back', what: clip(input.query, 60) };
    case 'mcp__workwood__plan_sessions': return { group: 'plans', verb: 'Planning', what: Array.isArray(input.sessions) ? input.sessions.length === 1 ? '1 session' : `${input.sessions.length} sessions` : '' };
    case 'mcp__workwood__planned_sessions': return { group: 'plans', verb: 'Looking at', what: 'what is planned' };
    case 'mcp__workwood__queue_planned': return { group: 'plans', verb: 'Putting', what: 'a planned session in Up next' };
    case 'mcp__workwood__up_next': return { group: 'plans', verb: 'Looking at', what: 'Up next' };
    case 'mcp__workwood__sessions': return { group: 'plans', verb: 'Looking at', what: 'the other sessions' };
    case 'mcp__workwood__read_session': return { group: 'plans', verb: 'Reading', what: 'another session' };
    case 'mcp__workwood__message_session': return { group: 'plans', verb: 'Writing to', what: 'another session' };
    case 'mcp__workwood__change_plan': return { group: 'plans', verb: 'Changing', what: 'a planned session' };
    case 'mcp__workwood__remove_planned': return { group: 'plans', verb: 'Removing', what: 'a planned session' };
    case 'mcp__workwood__browser_open': return { group: 'web', verb: 'Opening', what: clip(String(input.url || '').replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, ''), 60) };
    case 'mcp__workwood__browser_look': return { group: 'web', verb: 'Looking at', what: 'the page' };
    case 'mcp__workwood__browser_hand_over': return { group: 'web', verb: 'Handing', what: 'you the browser' };
    case 'mcp__workwood__browser_act': return { group: 'web', ...({ click: { verb: 'Clicking' }, double_click: { verb: 'Double-clicking' }, drag: { verb: 'Dragging' }, upload: { verb: 'Attaching' }, switch_tab: { verb: 'Going to' }, close_tab: { verb: 'Closing' }, type: { verb: 'Filling in' }, press: { verb: 'Pressing' }, select: { verb: 'Choosing' }, hover: { verb: 'Pointing at' }, scroll: { verb: 'Scrolling' },
      back: { verb: 'Going back' }, reload: { verb: 'Reloading' }, wait: { verb: 'Waiting for' } }[input.action] || { verb: 'Using' }),
      what: clip(input.about || (input.action === 'upload' ? (Array.isArray(input.files) ? input.files : []).map(f => path.basename(String(f))).join(', ') : /_tab$/.test(input.action) ? 'a tab' : ['press', 'select', 'wait'].includes(input.action) ? input.text : ['scroll', 'back', 'reload'].includes(input.action) ? '' : 'the page') || '', 60) };
    default: return { group: 'other', verb: 'Using ' + name.replace(/^mcp__/, '').replace(/__/g, ' · '), what: '' };
  }
}

// What a finished step is called, e.g. 'Ran' for 'Running'.
const PAST = { 'Double-clicking': 'Double-clicked', Dragging: 'Dragged', Attaching: 'Attached', 'Going to': 'Went to', Closing: 'Closed', Opening: 'Opened', Handing: 'Handed', Clicking: 'Clicked', 'Filling in': 'Filled in', Pressing: 'Pressed', Choosing: 'Chose', 'Pointing at': 'Pointed at', Scrolling: 'Scrolled', 'Going back': 'Went back', Reloading: 'Reloaded', 'Waiting for': 'Waited for',
  Putting: 'Put', 'Writing to': 'Wrote to', Planning: 'Planned', 'Looking at': 'Looked at', Changing: 'Changed', Removing: 'Removed', Reading: 'Read', Editing: 'Edited', Writing: 'Wrote', Running: 'Ran', Searching: 'Searched', 'Looking up': 'Looked up', 'Running an agent': 'Ran an agent', 'Updating its task list': 'Updated its task list',
  Watching: 'Watched', 'Looking back': 'Looked back', 'Stopping a background task': 'Stopped a background task', 'Checking background output': 'Checked background output' };
const REPORT_CHARS = 1200, ASK_CHARS = 1200, SUB_KEEP = 30, EVENTS_KEEP = 20;
// What an agent said back, without the bookkeeping Claude Code appends for the main agent.
const cleanReport = t => String(t || '').replace(/<usage>[\s\S]*?<\/usage>/g, '').replace(/^agentId:.*$/gm, '').trim();
const clipReport = t => { t = cleanReport(t); return t.length > REPORT_CHARS ? t.slice(0, REPORT_CHARS - 1) + '…' : t; };
const tag = (t, name) => { const m = new RegExp(`<${name}>([\\s\\S]*?)</${name}>`).exec(t); return m ? m[1].trim() : null; };
// Its summary is escaped, and names a command without a description by its whole script: then the kind of work is name enough.
const unescape = t => t.replace(/&(lt|gt|quot|#39|amp);/g, (_, e) => ({ lt: '<', gt: '>', quot: '"', '#39': "'", amp: '&' })[e]);
const sayEnd = t => unescape(t).replace(/^(Background command|Monitor) "([\s\S]*)"/, (all, kind, name) => name.length > 70 || name.includes('\n') ? kind : all);
/** A note Claude Code hands the agent when background work moves on: a command or agent finishing, a monitor's event. */
export function parseNotification(text) {
  if (typeof text !== 'string' || !text.includes('<task-notification>')) return null;
  const n = { task: tag(text, 'task-id'), tool: tag(text, 'tool-use-id'), status: tag(text, 'status'), summary: sayEnd(tag(text, 'summary') || ''), event: tag(text, 'event'),
    result: tag(text, 'result'), file: tag(text, 'output-file') };
  const u = tag(text, 'usage');
  if (u) { n.tokens = +(tag(u, 'subagent_tokens') || tag(u, 'total_tokens') || 0) || undefined; n.count = +(tag(u, 'tool_uses') || 0) || undefined; }
  return n.task ? n : null;
}
const TAIL_LINES = 12, TAIL_CHARS = 1500, FULL_CHARS = 512 * 1024;
const DECLINED = /^The user doesn't want to proceed|^The user (denied|did not approve)|^Permission to use .* (has been )?denied|^Permission for this tool use was denied/i;
const resultText = c => typeof c === 'string' ? c : Array.isArray(c) ? c.filter(x => x?.type === 'text').map(x => x.text).join('\n') : '';
/**
 * A step as the conversation draws it: the line describing it, plus what it took to watch it — its id, when it
 * started, and for a shell command the command itself, whether it runs in the background and its time limit.
 */
function stepOf(d, b, ts) {
  d.id = b.id; d.start = ts ? Date.parse(ts) : Date.now();
  d.past = d.verb.startsWith('Using ') ? 'Used ' + d.verb.slice(6) : PAST[d.verb] || d.verb;
  const input = b.input || {};
  if (input.run_in_background) d.bg = true;
  if (d.group === 'monitor') { d.bg = true; d.cmd = input.command || input.ws?.url || ''; if (input.timeout_ms > 0) d.limit = input.timeout_ms; }
  if (d.group === 'agent') {
    if (input.subagent_type) d.kind = String(input.subagent_type);
    if (typeof input.prompt === 'string') d.ask = input.prompt.length > ASK_CHARS ? input.prompt.slice(0, ASK_CHARS - 1) + '…' : input.prompt;
  }
  if (d.group === 'run' && typeof input.command === 'string') {
    d.cmd = input.command.length > 20000 ? input.command.slice(0, 20000) + '\n…' : input.command;
    if (!input.description) { d.what = ''; const g = gistOf(input.command); if (g) d.gist = g; }   // said in plain words; the command itself is right under the heading
    d.ic = iconFor(d.cmd);
    const plan = planOf(d.cmd); if (plan) d.parts = plan.parts;   // each an item of its own; now.mjs says which one runs
    if (input.run_in_background) d.bg = true;
    if (input.timeout > 0) d.limit = input.timeout;
  }
  return d;
}

// Files worth showing rather than describing: what the conversation offers as preview cards.
const KINDS = { html: 'page', htm: 'page', svg: 'image', png: 'image', jpg: 'image', jpeg: 'image', gif: 'image', webp: 'image', avif: 'image',
  mp4: 'video', webm: 'video', mov: 'video', m4v: 'video', pdf: 'pdf' };
export const previewKind = p => KINDS[path.extname(String(p)).slice(1).toLowerCase()] || null;

// What a page calls itself: its <title>, or else its first heading. A question about mockups is matched to them by it too.
const titles = new Map();   // path -> { v, title }
const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', mdash: '—', ndash: '–', middot: '·' };
function pageTitle(file, v) {
  const had = titles.get(file); if (had?.v === v) return had.title;
  let title = '';
  try {
    const fd = fs.openSync(file, 'r'), buf = Buffer.alloc(32768);
    try { title = buf.toString('utf8', 0, fs.readSync(fd, buf, 0, buf.length, 0)); } finally { fs.closeSync(fd); }
    const m = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(title) || /<h1[^>]*>([\s\S]*?)<\/h1>/i.exec(title);
    title = m ? m[1].replace(/<[^>]*>/g, ' ').replace(/&(#\d+|[a-z]+);/gi, (e, n) => n[0] === '#' ? String.fromCodePoint(+n.slice(1)) : ENT[n.toLowerCase()] ?? e).replace(/\s+/g, ' ').trim().slice(0, 160) : '';
  } catch { title = ''; }
  if (titles.size > 2000) titles.clear();
  titles.set(file, { v, title });
  return title;
}
/** How a previewable file is described to the window. */
export function fileEntry(file, st, ts) {
  const kind = previewKind(file), v = Math.round(st.mtimeMs), title = kind === 'page' ? pageTitle(file, v) : '';
  return { path: file, name: path.basename(file), kind, v, ts, ...(title ? { title } : {}) };
}

// Files a shell command names that could be shown: a script that writes a page, a screenshot, a recording.
// Whether the command really made or changed them is decided afterwards, from when the file was last written.
const NAMED = new RegExp(`(?:[A-Za-z]:[\\\\/]|~[\\\\/]|[\\\\/])?[\\w.@+\\\\/-]*[\\w-]\\.(?:${Object.keys(KINDS).join('|')})(?![\\w.-])`, 'gi');
// A command's own `cd`s, and the folder an earlier command left the shell in, are where its relative names may point.
const LEAD = 20000;   // how long before it is reported a command may already have been running
function namedFiles(command, bases) {
  if (!bases.length || typeof command !== 'string') return { files: [], dir: null };
  const home = p => p.replace(/^~(?=$|[\\/])/, os.homedir());
  // Simple variables set in the command itself (S=/tmp/shots; tool $S/a.png) are filled in first.
  let text = command.slice(0, 20000);
  for (const m of [...text.matchAll(/(?:^|[\s;&(])([A-Za-z_]\w*)=(?:"([^"$\n]*)"|'([^'\n]*)'|([^\s;&|$"'()]+))/g)].slice(0, 8)) {
    const value = m[2] ?? m[3] ?? m[4];
    text = text.replace(new RegExp('\\$(?:' + m[1] + '\\b|\\{' + m[1] + '\\})', 'g'), () => value);
  }
  let dir = null;
  for (const m of text.matchAll(/(?:^|&&|;|\n)\s*cd\s+(?:"([^"\n]+)"|'([^'\n]+)'|([^\s;&|]+))/g)) {
    const to = home(m[1] || m[2] || m[3]);
    dir = path.resolve(dir || bases[0], to);
  }
  const from = [...new Set([dir, ...bases].filter(Boolean))], out = new Set();
  for (const m of text.match(NAMED) || []) {
    if (out.size >= 24) break;
    const name = home(m);
    if (path.isAbsolute(name)) out.add(path.resolve(name)); else for (const b of from) out.add(path.resolve(b, name));
  }
  return { files: [...out], dir };
}

// Text the user never typed: command wrappers, reminders, hook output.
// "/name the rest", as typed, or the wrapper Claude Code saves it in.
function slash(t) {
  const saved = /<command-name>\/?([^<\s]+)<\/command-name>/.exec(t);
  if (saved) return /<local-command-stdout>/.test(t) ? null : { skill: saved[1], text: (/<command-args>([\s\S]*?)<\/command-args>/.exec(t)?.[1] || '').trim() };
  const typed = /^\/([\w-]+(?::[\w-]+)?)(?:\s+([\s\S]*))?$/.exec(t.trim());
  return typed ? { skill: typed[1], text: (typed[2] || '').trim() } : null;
}
const isNoise = t => /^\s*(<|Caveat:|\[Request interrupted|This session is being continued)/.test(t);

/**
 * Feed messages in order; collects items:
 *   {kind:'user', text, ts} {kind:'assistant', text, ts} {kind:'tools', tools:[{verb,what,group}]}
 *   {kind:'skill', name} {kind:'note', text} {kind:'done', ms, ts}
 *   {kind:'saved', files:[{path,name,size}]}   what the agent's browser downloaded
 *   {kind:'work', files:[{path,name,kind,v,ts}]}   previewable files written since the last one
 */
// How much a model can hold. What Claude Code reported wins, kept on disk so it holds after a restart too; otherwise
// the model's name tells (the Claude 5 models hold a million under Claude Code, older ones 200k unless named [1m]),
// and as a last resort a conversation already longer than 200k must be on the large window.
const WINDOWS = path.join(os.homedir(), '.cache', 'workwood', 'windows.json');
const learned = new Map((() => { try { return Object.entries(JSON.parse(fs.readFileSync(WINDOWS, 'utf8'))).filter(([, n]) => n > 0); } catch { return []; } })());
export function learnWindow(model, size) {
  if (!model || !(size > 0) || learned.get(model) === size) return;
  learned.set(model, size);
  try { fs.mkdirSync(path.dirname(WINDOWS), { recursive: true }); fs.writeFileSync(WINDOWS, JSON.stringify(Object.fromEntries(learned))); } catch {}
}
export function windowFor(model, used = 0) {
  if (learned.has(model)) return Math.max(learned.get(model), used > 200000 ? 1000000 : 0);
  return windowByName(model, used);
}
// What the model's name (and the conversation's length) tell, before Claude Code has reported anything
export function windowByName(model, used = 0) {
  return /\[1m\]/i.test(model || '') || /^claude-(opus|sonnet|haiku|fable|mythos)-([5-9]|\d\d)/.test(model || '') || used > 200000 ? 1000000 : 200000;
}

// A picture in a message you wrote is kept once, named by what is in it, so the window can show it again later
// without the transcript's base64 travelling with every read. Served by /api/picture/<id>.
export const PICTURE_ROOT = path.join(os.homedir(), '.cache', 'workwood', 'pictures');
const PICTURE_EXT = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/gif': 'gif', 'image/webp': 'webp' };
const PICTURE_NAME = /\.(png|jpe?g|gif|webp)$/i;
export const PICTURE_ID = /^[0-9a-f]{32}\.(png|jpg|gif|webp)$/;
function keepPicture(part) {
  const src = part.source, ext = PICTURE_EXT[src?.media_type];
  if (src?.type !== 'base64' || !ext || !src.data) return null;
  const id = createHash('sha256').update(src.data).digest('hex').slice(0, 32) + '.' + ext, file = path.join(PICTURE_ROOT, id);
  try { if (!fs.existsSync(file)) { fs.mkdirSync(PICTURE_ROOT, { recursive: true }); fs.writeFileSync(file, Buffer.from(src.data, 'base64')); } } catch { return null; }
  return { id };
}

// A message another session's agent wrote (message_session in plans.mjs), as the service marks it.
export const FROM = /^\[From the session "([^"\n]*)" · ([\w-]+) · written by its agent, not by the user\]\n+/;
export class Builder {
  constructor(seq = 0, cwd = null, { keepOutput = false } = {}) {
    this.items = []; this.context = null; this.lastTool = null; this.seq = seq; this.fresh = new Map(); this.direct = new Set(); this.shows = new Map(); this.groups = []; this.cwd = cwd; this.named = [];
    this.cmdFrom = null;                        // when the turn's first command started
    this.steps = new Map();                     // tool_use id -> the step and the item it is drawn in
    this.saved = new Map();                     // what this turn's browser downloaded: path -> name and size
    this.planned = [];                          // the sessions this turn planned, shown under it
    this.asks = new Map();                      // tool_use id -> the questions of a card, until it is answered
    this.subKeep = SUB_KEEP;
    this.output = keepOutput ? new Map() : null; // a live turn keeps whole outputs, for "Show all output"
  }
  /**
   * Tool results arrived (a user message's content): each finishes its step with a time, how it ended and the
   * end of what it printed. `meta` carries what a transcript line adds: toolUseResult and toolDenialKind.
   * Returns the items whose steps changed.
   */
  results(content, ts, meta = {}) {
    if (!Array.isArray(content)) return [];
    const changed = new Set(), at = ts ? Date.parse(ts) : Date.now();
    for (const r of content) {
      if (r?.type !== 'tool_result') continue;
      if (r.is_error && this.shows.delete(r.tool_use_id)) continue;
      if (this.asks.has(r.tool_use_id)) {   // the card answered: what you picked or wrote stays in the thread, as yours
        const qs = this.asks.get(r.tool_use_id); this.asks.delete(r.tool_use_id);
        const it = answersOf(qs, r, meta.result);
        if (it) changed.add(this.push({ kind: 'answers', ...it, ...(ts ? { ts } : {}) }));
        continue;
      }
      const hit = this.steps.get(r.tool_use_id);
      if (!hit) continue;
      const { step } = hit, text = resultText(r.content), extra = meta.result && typeof meta.result === 'object' ? meta.result : {};
      delete step.wait;
      if (step.stopped) step.state = 'stop';       // you stopped it: whatever it exited with
      else if (r.is_error) {
        const first = text.split('\n')[0];
        if (/^(user-rejected|permission-rule|automode-blocked)$/.test(meta.denial || '') || DECLINED.test(text)) step.state = 'no';
        else if (meta.denial === 'interrupted' || /^\[Request interrupted|^\[Tool call interrupted|stopped the turn/i.test(text)) step.state = 'stop';
        else { step.state = 'bad'; const code = /^Exit code (\d+)/.exec(first); if (code) step.code = +code[1]; else if (/timed out/i.test(first)) step.why = 'timed out'; }
      } else if (step.bg || extra.backgroundTaskId || extra.isAsync || /^Command running in background|^Monitor started|^Async agent launched/i.test(text)) {
        step.state = 'bg'; step.bg = true;
        step.task ??= extra.backgroundTaskId || extra.taskId || extra.agentId || /(?:with ID:|\(task|agentId:)\s*([\w-]+)/.exec(text)?.[1];
        const out = extra.outputFile || /Output is being written to: (\S+?\.output)\b/.exec(text)?.[1];
        if (out) step.file = out;
      } else step.state = 'ok';
      if (step.group === 'agent' && extra.agentId) step.agent = extra.agentId;
      if (step.group === 'agent' && step.state !== 'bg' && step.state !== 'no') {
        if (text) step.report = clipReport(text);
        if (extra.totalTokens) step.tokens = extra.totalTokens;
        if (extra.totalToolUseCount) step.count = extra.totalToolUseCount;
      }
      if (step.group === 'plans' && step.verb === 'Planning' && step.state === 'ok') this.planned.push(...new Set(text.match(/\bplan-[0-9a-f]{8}\b(?= · )/g) || []));
      if (step.group === 'web') for (const m of text.split('\n\nPage: ')[0].matchAll(/^Saved a download \(([\d.]+ [KM]B)\): (.+[\\/]downloads-[\w-]+[\\/]([^\\/\n]+))$/gm)) this.saved.set(m[2], { path: m[2], name: m[3], size: m[1] });
      if (step.group === 'recall' && step.state === 'ok') { step.report = text.length > 2400 ? text.slice(0, 2399) + '…' : text; step.hits = +(/^(\d+) of \d+ match/.exec(text)?.[1] || 0); }
      if (step.state !== 'bg') step.end = at;
      if (step.group === 'run' && step.state !== 'no') this.changed(extra.bashEditDiff?.changedFiles, ts);
      if (step.group === 'run' && step.state !== 'no' && step.state !== 'bg') this.keepOutput(r.tool_use_id, step, text.replace(/^Exit code \d+\n?/, ''));
      changed.add(hit.item);
    }
    return [...changed];
  }
  keepOutput(id, step, text) {
    text = text.replace(/\s+$/, '');
    if (!text) { delete step.out; return; }
    const lines = text.split('\n');
    let tail = lines.slice(-TAIL_LINES).join('\n');
    if (tail.length > TAIL_CHARS) tail = '…' + tail.slice(-TAIL_CHARS);
    step.out = tail; step.lines = lines.length; step.cut = tail !== text;
    if (step.cut && this.output) this.output.set(id, text.length > FULL_CHARS ? text.slice(-FULL_CHARS) : text);
  }
  /** A step's whole output, when this turn kept it. */
  outputOf(id) { const h = this.steps.get(id); return this.output?.get(id) ?? (h?.step.out && !h.step.cut ? h.step.out : null); }
  /** Steps an agent took for the step `parentId`: kept inside it, the newest few, with a count of all. */
  sub(message, parentId, ts) {
    const h = this.steps.get(parentId);
    if (!h) return [];
    const p = h.step;
    if (message?.model && message.model !== '<synthetic>') p.model = message.model;
    for (const b of message?.content || []) {
      if (b.type === 'text' && b.text.trim()) p.said = clip(b.text, 160);
      if (b.type !== 'tool_use' || b.name === 'SubagentHandback') continue;
      const d = stepOf(describeTool(b.name, b.input), b, ts);
      (p.sub ||= []).push(d); p.subN = (p.subN || 0) + 1;
      if (p.sub.length > this.subKeep) p.sub.shift();
      if (b.id) this.steps.set(b.id, { item: h.item, step: d, by: parentId });
    }
    return [h.item];
  }
  /**
   * Background work moved on (see parseNotification): a note in the conversation, and the step that started it
   * brought up to date — ended, with its report or its newest event.
   */
  notify(n, ts) {
    const at = ts ? Date.parse(ts) : Date.now(), out = [];
    const hit = (n.tool && this.steps.get(n.tool)) || [...this.steps.values()].find(h => h.step.task === n.task);
    const st = hit?.step, ended = n.status && !n.event;
    const code = /exit code (\d+)/i.exec(n.summary)?.[1];
    const bad = n.status === 'failed' || (code != null && +code !== 0);
    if (st) {
      st.task ??= n.task;
      if (n.event) { (st.events ||= []).push({ t: at, x: clip(n.event, 300) }); st.nEvents = (st.nEvents || 0) + 1; if (st.events.length > EVENTS_KEEP) st.events.shift(); }
      if (ended && !st.end) {
        st.end = at; st.state = bad ? 'bad' : /killed|stopped/.test(n.status) ? 'stop' : 'ok';
        if (code != null) st.code = +code;
      }
      if (n.result) st.report = clipReport(n.result);
      if (n.tokens) st.tokens = n.tokens;
      if (n.count) st.count = n.count;
      out.push(hit.item);
    }
    this.closeText();
    const note = { kind: 'bg', task: n.task, tool: n.tool || null, of: st?.group || null, name: st?.what || null, status: n.status || null, ts: ts || new Date(at).toISOString() };
    if (n.event) note.event = clip(n.event, 300); else note.text = clip(n.summary, 200);
    if (bad) note.bad = true;
    return [this.push(note), ...out];
  }
  /** The turn is over: steps still waiting for a result never got one. Those left in the background keep going. */
  endOpen(background = false) {
    const changed = new Set(), now = Date.now();
    for (const { item, step } of this.steps.values()) if (!step.state || background && step.state === 'bg' && !step.end) { step.state = 'stop'; step.end = now; delete step.wait; changed.add(item); }
    return [...changed];
  }
  /** Something about a step changed outside its result (a permission answered, a task begun or ended). */
  touchStep(id, change) { const h = this.steps.get(id); if (!h) return []; change(h.step); return [h.item]; }
  // Every item gets a number so the view can update one in place (text and tool lists grow during a turn).
  push(it) { it.n = this.seq++; this.items.push(it); return it; }
  /** `uid`: the message's id in the session's history, which a rewind names; `ctx`: how full the context was as it was sent. */
  user(content, ts, uid = null) {
    const parts = typeof content === 'string' ? [{ type: 'text', text: content }] : (content || []);
    const out = [], images = parts.filter(p => p.type === 'image').map(keepPicture).filter(Boolean);
    let mine = null;
    const say = (text, skill) => {
      const m = /(?:^|\n+)Attached files:\n((?:- .+\n?)+)$/.exec(text), it = { kind: 'user', text: m ? text.slice(0, m.index) : text, ts };
      { const f = FROM.exec(it.text); if (f) { it.text = it.text.slice(f[0].length); it.from = { title: f[1], id: f[2] }; } }
      if (skill) it.skill = skill;
      if (uid) it.uid = uid;
      if (this.context?.used) it.ctx = this.context.used;
      if (m) it.files = m[1].trim().split('\n').map(l => path.basename(l.slice(2)));
      out.push(...this.flushWork()); out.push(mine = this.push(it)); this.turn = it;
    };
    for (const p of parts) {
      if (p.type !== 'text' || !p.text) continue;
      const n = parseNotification(p.text);
      if (n) { const l = this.notify(n, ts); if (uid) l[0].uid = uid; out.push(...l); continue; }
      if (/^\[Request interrupted/.test(p.text)) out.push(this.push({ kind: 'note', text: 'Interrupted' }));
      else {
        const s = slash(p.text);
        if (s) say(s.text, s.skill);
        else if (!isNoise(p.text)) say(p.text);
      }
    }
    // Pictures show as themselves. One that was also attached by its path is shown once, as a picture with its name
    // (in the order they were attached); a picture too large to go in the message stays a name only.
    if (images.length && !mine) say('');
    if (images.length) {
      const named = (mine.files || []).filter(f => PICTURE_NAME.test(f));
      if (named.length && named.length <= images.length) {
        mine.files = mine.files.filter(f => !PICTURE_NAME.test(f));
        if (!mine.files.length) delete mine.files;
        if (named.length === images.length) images.forEach((p, i) => { p.name = named[i]; });
      }
      mine.pics = images;
    }
    return out;
  }
  /** `cwd`: where Claude Code's shell was when the message was saved, which a transcript line records. */
  assistant(message, ts, effort, cwd) {
    const out = [];
    if (ts) this.lastTs = ts;
    const at = ts || new Date().toISOString();   // when the answer's latest words came: saved with it, or now for a live one
    if (cwd) this.shellDir = cwd;   // better than following cd's: the shell may have moved in a command we never saw
    if (message.model === '<synthetic>') return out;
    if (message.model) this.model = message.model;   // what the session last ran on, shown and reused for the next message
    if (effort) this.effort = effort;
    for (const b of message.content || []) {
      if (b.type === 'text' && b.text.trim()) {
        const last = this.items[this.items.length - 1];
        if (last && last.kind === 'assistant' && last.open) { last.text += '\n\n' + b.text; last.ts = at; out.push(last); }
        else out.push(this.push({ kind: 'assistant', text: b.text, open: true, ts: at }));
      } else if (b.type === 'tool_use') {
        // Shown to you: not a step, but a picture under this turn, unless Workwood refuses it (its result says so).
        if (b.name === 'mcp__workwood__show') {
          const i = b.input || {}, file = typeof i.file === 'string' ? i.file.trim().replace(/^`+|`+$/g, '').replace(/^file:\/\//, '').replace(/^~(?=\/)/, os.homedir()) : '';
          if (file) this.shows.set(b.id || file, { file, dirs: [this.shellDir, this.cwd].filter(Boolean), ts: this.lastTs || new Date().toISOString(),
            ...(typeof i.spot === 'string' && i.spot.trim() ? { spot: { text: i.spot.trim().slice(0, 300), ...(i.nth > 1 ? { nth: i.nth } : {}), ...(typeof i.note === 'string' && i.note.trim() ? { note: i.note.trim().slice(0, 120) } : {}) } } : {}) });
          continue;
        }
        const d = describeTool(b.name, b.input);
        this.lastTool = d;
        const file = d.group === 'edit' && b.input?.file_path;
        // the files each prompt's turn edited: what rewinding to before it would undo
        if (file && this.turn && !(this.turn.edits ||= []).includes(file)) { this.turn.edits.push(file); out.push(this.turn); }
        if (file && path.isAbsolute(file) && previewKind(file)) { this.fresh.set(file, this.lastTs || new Date().toISOString()); this.direct.add(file); }
        // A picture or page the agent opens to look at, that a command of this turn wrote: made by a script that built
        // its path (a screenshot), so no command named it.
        if (b.name === 'Read' && path.isAbsolute(b.input?.file_path || '') && previewKind(b.input.file_path) && this.cmdFrom != null)
          this.named.push({ files: [b.input.file_path], from: this.cmdFrom, to: null, ts: this.lastTs || new Date().toISOString() });
        if (b.name === 'Bash' || b.name === 'PowerShell') {
          this.ran(ts);
          const { files, dir } = namedFiles(b.input?.command, [this.shellDir, this.cwd].filter(Boolean));
          if (dir) this.shellDir = dir;   // the shell stays where the last command left it
          // Claude Code may start a command before it reports it (while the rest of the message is still being written).
          if (files.length) this.named.push({ files, from: (ts ? Date.parse(ts) : Date.now()) - LEAD, to: null, ts: this.lastTs || new Date().toISOString() });
        }
        if (d.group === 'skill') { out.push(this.push({ kind: 'skill', name: d.what })); continue; }
        if (d.group === 'ask' || d.group === 'plan') {         // shown as a card, not as a step; the turn remembers it stopped for you
          if (this.turn) { this.turn.asked = (this.turn.asked || 0) + 1; out.push(this.turn); }
          if (b.name === 'AskUserQuestion' && b.id) this.asks.set(b.id, Array.isArray(b.input?.questions) ? b.input.questions : []);
          continue;
        }
        let last = this.items[this.items.length - 1];
        if (!last || last.kind !== 'tools') last = this.push({ kind: 'tools', tools: [] });
        last.tools.push(stepOf(d, b, ts)); out.push(last);
        if (b.id) this.steps.set(b.id, { item: last, step: d });
      }
    }
    const u = message.usage;
    if (u) {
      const used = (u.input_tokens || 0) + (u.cache_read_input_tokens || 0) + (u.cache_creation_input_tokens || 0) + (u.output_tokens || 0);
      // The prompt cache this reply wrote, and for how long Claude Code asked it be kept (an hour on a subscription,
      // five minutes once usage runs into overage). A reply that only read the cache keeps it for the same time again.
      const c = u.cache_creation || {};
      if (c.ephemeral_1h_input_tokens > 0) this.cacheTtl = 3600; else if (c.ephemeral_5m_input_tokens > 0) this.cacheTtl = 300;
      if (used) this.context = { used, window: windowFor(message.model, used), at: (ts && Date.parse(ts)) || Date.now(), ...(this.cacheTtl ? { ttl: this.cacheTtl } : {}) };
    }
    return out;
  }
  /** A command started at `ts` (a reader that skips the command itself still reports when it ran). */
  ran(ts) { if (this.cmdFrom == null) this.cmdFrom = (ts ? Date.parse(ts) : Date.now()) - LEAD; }
  /**
   * Tool results arrived at `ts`. A file a command named counts when it was written from that command's start up to
   * the turn's latest result: a later command may write it again without naming it (rerunning the script that makes it).
   */
  toolsDone(ts) { const at = (ts ? Date.parse(ts) : Date.now()) + 2000; for (const n of this.named) n.to = Math.max(n.to ?? 0, at); }
  closeText() { const last = this.items[this.items.length - 1]; if (last && last.kind === 'assistant') last.open = false; }
  /**
   * Files Claude Code saw a command change (its bashEditDiff): a script that writes a page under a path the command
   * itself never names. Only what can be shown is kept.
   */
  changed(files, ts) {
    if (!Array.isArray(files)) return;
    for (const f of files) if (typeof f === 'string' && path.isAbsolute(f) && previewKind(f)) this.fresh.set(f, ts || this.lastTs || new Date().toISOString());
  }
  /** A file the agent points at without having written it this turn (a question's option names it): offered with the rest. */
  offer(file) { if (path.isAbsolute(file) && previewKind(file) && !this.fresh.has(file)) this.fresh.set(file, this.lastTs || new Date().toISOString()); }
  /** Whether this session wrote the file, as far as its messages tell. */
  made(file) { return this.fresh.has(file) || this.groups.some(g => g.some(f => f.path === file)); }
  /**
   * Previewable files written since the last call become one item. The ones meant for you have `pic` and are shown as
   * pictures: what the agent showed, and pages and pictures it wrote itself into the project. The rest is only listed.
   * Files that are gone are left out.
   */
  flushWork() {
    const plans = this.planned.splice(0), made = plans.length ? (this.closeText(), [this.push({ kind: 'plans', ids: plans })]) : [];
    if (this.saved.size) { this.closeText(); made.push(this.push({ kind: 'saved', files: [...this.saved.values()] })); this.saved.clear(); }
    const files = [], shown = new Map();
    for (const { file, dirs, ts, spot } of this.shows.values()) {
      for (const d of path.isAbsolute(file) ? ['/'] : dirs) {
        const p = path.resolve(d, file); if (!previewKind(p)) continue;
        try { const st = fs.statSync(p); if (!st.isFile()) continue;
          const had = shown.get(p) || { ...fileEntry(p, st, ts), pic: true };
          if (spot) (had.spots ||= []).push(spot);
          shown.set(p, had); break; } catch {}
      }
    }
    files.push(...shown.values());
    const inside = f => { const r = this.cwd ? path.relative(this.cwd, f) : '..'; return !r.startsWith('..') && !path.isAbsolute(r); };
    for (const [file, ts] of this.fresh) {
      if (shown.has(file)) continue;
      try { const st = fs.statSync(file); if (st.isFile()) files.push({ ...fileEntry(file, st, ts), ...(this.direct.has(file) && inside(file) ? { pic: true } : {}) }); } catch {}
    }
    this.fresh.clear(); this.direct.clear(); this.shows.clear();
    // What commands made: a named file counts when it was last written while its command ran.
    for (const n of this.named) for (const file of n.files) {
      if (files.some(f => f.path === file)) continue;
      try { const st = fs.statSync(file); if (st.isFile() && st.mtimeMs >= n.from && st.mtimeMs <= (n.to ?? Infinity)) files.push(fileEntry(file, st, n.ts)); } catch {}
    }
    this.named = []; this.cmdFrom = null;
    if (!files.length) return made;
    this.closeText(); this.groups.push(files);
    return [...made, this.push({ kind: 'work', files })];
  }
  /** Everything previewable from the session: newest turn first, each file once. */
  work() {
    const seen = new Set(), out = [];
    for (let i = this.groups.length - 1; i >= 0; i--) for (const f of this.groups[i]) if (!seen.has(f.path)) { seen.add(f.path); out.push(f); }
    return out;
  }
  done(ms, ts) { const w = this.flushWork(); this.closeText(); return [...w, this.push({ kind: 'done', ms, ts })]; }
}

const TAIL = 6 * 1024 * 1024;

// What a long session made before the part that is read: only previewable files are looked for there, once, and
// remembered per file. Each later read continues from where the last one stopped.
const SHOWABLE = new RegExp(`\\.(?:${Object.keys(KINDS).join('|')})(?![\\w.-])`, 'i');
const early = new Map();   // transcript -> { upto, cwd, groups: newest first, [{path, ts}] }
function earlyWork(file, upto, cwd) {
  let had = early.get(file);
  if (had && had.cwd !== cwd) had = null;
  if (had && had.upto >= upto) return had.done;
  const from = had?.upto || 0, groups = had ? had.groups : [];
  const next = { upto: from, cwd, groups };
  next.done = (async () => {
    if (had) await had.done;
    const b = new Builder(0, cwd);
    const input = fs.createReadStream(file, { start: from }), rl = readline.createInterface({ input, crlfDelay: Infinity });
    let at = from;
    for await (const line of rl) {
      at += Buffer.byteLength(line) + 1;
      // Only messages that name a previewable file are parsed; the rest give the times commands ended and turns closed.
      if (line.includes('"type":"assistant"') && line.includes('"tool_use"') && SHOWABLE.test(line)) {
        let m; try { m = JSON.parse(line); } catch { m = null; }
        if (m?.message && !m.isSidechain && !m.isMeta && !m.error) b.assistant(m.message, m.timestamp, null, m.cwd);
      } else if (line.includes('"type":"assistant"') && /"name":"(?:Bash|PowerShell)"/.test(line) && !line.includes('"isSidechain":true')) {
        b.ran(/"timestamp":"([^"]+)"/.exec(line)?.[1]);   // a command that names nothing to show may still make what a later Read opens
      } else if (line.includes('"type":"user"')) {
        if (!line.includes('"isSidechain":true') && line.includes('"tool_result"')) {
          const ts = /"timestamp":"([^"]+)"/.exec(line)?.[1];
          b.toolsDone(ts);
          if (b.shows.size && line.includes('"is_error":true')) { let m; try { m = JSON.parse(line); } catch { m = null; } for (const r of [].concat(m?.message?.content || [])) if (r?.is_error) b.shows.delete(r.tool_use_id); }
          if (line.includes('"bashEditDiff"') && SHOWABLE.test(line)) { let m; try { m = JSON.parse(line); } catch { m = null; } b.changed(m?.toolUseResult?.bashEditDiff?.changedFiles, ts); }
        }
      } else if (line.includes('"turn_duration"')) b.flushWork();
      if (at > upto) break;   // the line the tail read starts inside is finished here
    }
    rl.close(); input.destroy();
    b.flushWork();
    for (const g of b.groups) groups.unshift(g.map(f => ({ path: f.path, ts: f.ts })));
    next.upto = at;
  })().catch(e => { console.error('[workwood] early previews:', String(e.message).split('\n')[0]); early.delete(file); });
  early.set(file, next);
  return next.done;
}
/** A history file was cut short (a rewind): what was read of its early part no longer holds. */
export const forgetEarly = file => { early.delete(file); };
/** Files from the early part of a long session that are still there, newest first. */
function earlyFiles(file) {
  const out = [];
  for (const g of early.get(file)?.groups || []) for (const { path: p, ts } of g) {
    try { const st = fs.statSync(p); if (st.isFile()) out.push(fileEntry(p, st, ts)); } catch {}
  }
  return out;
}

/** Reads the whole output of one step from a transcript: what the tool result for `id` said. */
export async function outputFromTranscript(file, id) {
  if (!file || !fs.existsSync(file) || !/^[\w-]+$/.test(id)) return null;
  const rl = readline.createInterface({ input: fs.createReadStream(file, { encoding: 'utf8' }), crlfDelay: Infinity });
  let found = null;
  for await (const line of rl) {
    if (!line.includes(id) || !line.includes('"tool_result"')) continue;
    let m; try { m = JSON.parse(line); } catch { continue; }
    for (const r of m.message?.content || []) if (r?.type === 'tool_result' && r.tool_use_id === id) found = resultText(r.content).replace(/^Exit code \d+\n?/, '');
    if (found != null) { rl.close(); break; }
  }
  return found == null ? null : found.length > FULL_CHARS ? found.slice(-FULL_CHARS) : found;
}

// How Claude Code names what stopped a turn, as the stop it is for you: signed out, a limit, or anything else.
export const ERRORS = {
  authentication_failed: 'auth', billing_error: 'limit', rate_limit: 'limit',
  invalid_request: 'error', server_error: 'error', unknown: 'error', max_output_tokens: 'error',
};

// What a question card was answered with, from its tool result: each question with its answer, or the words you
// wrote instead of answering. Claude Code keeps the answers in the result (and its text says them as "question"="answer").
// Declined or cancelled with nothing said: nothing to show. Each answer says which options it picked (`picks`, more than
// one when the question let you pick several) or nothing when you wrote your own, and the note you wrote beside a pick
// (`note`, from Claude Code's annotations); words said instead of answering keep
// the questions they stood in for (`asked`), so the thread can show what was asked.
const pickedOf = (q, a) => {
  const labels = (q?.options || []).map(o => o?.label).filter(Boolean);
  if (labels.includes(a)) return [a];
  if (!q?.multiSelect) return null;
  const parts = a.split(', ');
  return parts.length > 1 && parts.every(x => labels.includes(x)) ? parts : null;
};
function answersOf(questions, r, result) {
  const text = resultText(r.content);
  if (r.is_error) {
    const said = /and said: ([\s\S]+)$/.exec(text)?.[1]?.trim();
    const qs = questions.length ? questions : (result?.questions || []);
    return said ? { said, ...(qs.length ? { asked: qs.map(q => ({ q: q.question, head: q.header || null })) } : {}) } : null;
  }
  const given = result && typeof result.answers === 'object' && result.answers ? result.answers : {};
  const noteOf = q => { const n = result?.annotations?.[q]?.notes; return typeof n === 'string' && n.trim() ? { note: n.trim() } : {}; };
  if (!Object.keys(given).length) for (const [, q, a] of text.matchAll(/"((?:[^"\\]|\\.)*)"="((?:[^"\\]|\\.)*)"/g)) given[q] = a;
  const qs = questions.length ? questions : (result?.questions || []);
  const list = qs.map(q => ({ q: q.question, head: q.header || null, a: given[q.question] })).filter(x => x.a);
  for (const [q, a] of Object.entries(given)) if (!list.some(x => x.q === q) && a) list.push({ q, head: null, a: String(a) });
  return list.length ? { answers: list.map(x => { const a = String(x.a), picks = pickedOf(qs.find(q => q.question === x.q), a);
    return { ...x, a, ...(picks ? { picks } : {}), ...noteOf(x.q), ...(qs.find(q => q.question === x.q)?.multiSelect ? { multi: true } : {}) }; }) } : null;
}

// A slash command Claude Code ran by itself that failed — a /compact cut off by a limit, say — as the stop it is, with
// the command to run again to go on (not "continue": the command never ran). Streamed as a user message, saved as a system one.
export function failedCommand(m) {
  const t = m?.type === 'system' && m.subtype === 'local_command' ? m.content : m?.type === 'user' && typeof m.message?.content === 'string' ? m.message.content : null;
  const err = typeof t === 'string' ? /<local-command-stderr>([\s\S]*?)<\/local-command-stderr>/.exec(t)?.[1]?.trim() : null;
  if (!err) return null;
  const limit = /\blimit\b|rate.?limit|\b429\b/i.test(err) && !/context limit|size limit/i.test(err);
  const cmd = m.commandRun?.command || (/compact/i.test(err) ? 'compact' : null);
  return { reason: limit ? 'limit' : 'error', text: err, ...(cmd ? { redo: `/${cmd}${m.commandRun?.args ? ' ' + m.commandRun.args : ''}` } : {}) };
}

const textOfError = msg => (msg?.content || []).filter(b => b.type === 'text').map(b => b.text).join(' ').split('\n')[0] || 'something went wrong';

// The pull requests the answers linked to, and those the agent worked on with `gh` (viewed, checked, merged, asked of the
// API), in the order they were last named: the header shows the newest. A `gh pr view 12` names no repository unless it
// says -R; it is taken to be `repo`, the one the session's folder pushes to. The UI's sessionPrs() reads them the same way.
const PR_URL = /https:\/\/github\.com\/([\w.-]+)\/([\w.-]+)\/pull\/(\d+)/g;
const PR_API = /\brepos\/([\w.-]+)\/([\w.-]+)\/pulls\/(\d+)/g;
const PR_GH = /\bgh\s+pr\s+(?:view|checks|merge|ready|review|comment|edit|diff|checkout|close|reopen|update-branch)\b([^;&|\n]*)/g;
export function prRefs(cmd, repo) {
  const out = [], at = (i, u) => out.push([i, u]);
  for (const m of cmd.matchAll(PR_URL)) at(m.index, m[0]);
  for (const m of cmd.matchAll(PR_API)) at(m.index, `https://github.com/${m[1]}/${m[2]}/pull/${m[3]}`);
  for (const m of cmd.matchAll(PR_GH)) {   // a link in it is read above
    const rest = m[1], r = /(?:^|\s)(?:-R|--repo)[\s=]+([\w.-]+\/[\w.-]+)(?=\s|$)/.exec(rest)?.[1] || repo;
    const n = /(?:^|\s)#?(\d+)(?=\s|$)/.exec(rest.replace(/(?:^|\s)(?:-R|--repo|--json|--jq|-q|-t|--template|-b|--body|--title)[\s=]+('[^']*'|"[^"]*"|\S+)/g, ' '))?.[1];
    if (r && n) at(m.index, `https://github.com/${r}/pull/${n}`);
  }
  return out.sort((x, y) => x[0] - y[0]).map(x => x[1]);
}
export function prsIn(items, repo = null) {
  const seen = new Map(), add = u => { seen.delete(u); seen.set(u, 1); };
  for (const it of items) {
    if (it.kind === 'assistant' && typeof it.text === 'string') for (const [u] of it.text.matchAll(PR_URL)) add(u);
    if (it.kind === 'tools') for (const t of it.tools || []) if (typeof t.cmd === 'string') prRefs(t.cmd, repo).forEach(add);
  }
  return [...seen.keys()];
}

/** What you wrote mid-turn, from a transcript line, when it is that: not a background task's news or a subagent's hand-back. */
export function midTurn(m) {
  const a = m?.attachment;
  if (a?.type !== 'queued_command' || (a.commandMode && a.commandMode !== 'prompt')) return null;
  const text = typeof a.prompt === 'string' ? a.prompt : Array.isArray(a.prompt) ? a.prompt.filter(p => p?.type === 'text').map(p => p.text).join('\n') : '';
  if (/^\s*<agent-message\b/.test(text)) return null;
  return a.prompt || null;
}
/**
 * Reads a transcript file into items. Returns only the newest `limit` items. With `whole` every message is read, as a
 * conversation you open needs (what was said early is shown, and found); without it a very long file is read from its
 * end only, for callers that want just its latest state.
 */
export async function readTranscript(file, limit = 400, cwd = null, repo = null, whole = false) {
  const b = new Builder(0, cwd);
  if (!fs.existsSync(file)) return { items: [], context: null, total: 0, work: [] };
  const size = fs.statSync(file).size, start = !whole && size > TAIL ? size - TAIL : 0;
  const head = start > 0 ? earlyWork(file, start, cwd) : null;
  const rl = readline.createInterface({ input: fs.createReadStream(file, { encoding: 'utf8', start }), crlfDelay: Infinity });
  let skip = start > 0; // the first line of a tail read is cut in half (the early part reads it whole)
  let mode = null;      // Claude Code saves the permission mode with each message you write
  for await (const line of rl) {
    if (skip) { skip = false; continue; }
    // Most lines are bookkeeping and can be large; only parse the three kinds we draw.
    if (!line.includes('"type":"user"') && !line.includes('"type":"assistant"') && !line.includes('"turn_duration"') && !line.includes('"local_command"') && !line.includes('"queued_command"')) continue;
    let m; try { m = JSON.parse(line); } catch { continue; }
    if (m.isSidechain || m.isMeta) continue;
    if (m.type === 'user' && typeof m.permissionMode === 'string') mode = m.permissionMode;
    // A message you wrote while the agent worked, which it read between two steps, is saved as an attachment, not as a message.
    if (m.type === 'attachment') { const q = midTurn(m); if (q) { b.closeText(); b.user(q, m.timestamp); } continue; }
    if (m.type === 'user' && m.message) { b.closeText(); if (Array.isArray(m.message.content) && m.message.content.some(c => c?.type === 'tool_result')) b.toolsDone(m.timestamp); b.results(m.message.content, m.timestamp, { result: m.toolUseResult, denial: m.toolDenialKind }); b.user(m.message.content, m.timestamp, m.uuid || null); }
    // A turn Claude Code could not run (signed out, a limit, an API error) is saved as an answer of its own: it reads back as the stop it was.
    else if (m.type === 'assistant' && m.error && m.isApiErrorMessage) { b.closeText(); b.flushWork(); b.push({ kind: 'note', stop: ERRORS[m.error] || 'error', ts: m.timestamp, ...(ERRORS[m.error] === 'auth' || ERRORS[m.error] === 'limit' ? {} : { text: textOfError(m.message) }) }); }
    else if (m.type === 'assistant' && m.message) b.assistant(m.message, m.timestamp, typeof m.effort === 'string' ? m.effort : null, m.cwd);
    else if (m.type === 'system' && m.subtype === 'turn_duration') b.done(m.durationMs, m.timestamp);
    else if (m.type === 'system' && m.subtype === 'local_command') { const f = failedCommand(m); if (f) { b.closeText(); b.flushWork(); b.push({ kind: 'note', stop: f.reason, ts: m.timestamp, ...(f.redo ? { redo: f.redo } : {}), ...(f.reason === 'error' ? { text: f.text } : {}) }); } }
  }
  b.flushWork();
  let work = b.work();
  if (head) {
    await head;
    const seen = new Set(work.map(f => f.path));
    work = work.concat(earlyFiles(file).filter(f => !seen.has(f.path) && seen.add(f.path)));
  }
  const items = b.items.slice(-limit).map(({ open, ...it }) => it);
  return { items, context: b.context, total: b.items.length, cut: start > 0 || b.items.length > limit, work, model: b.model || null, effort: b.effort || null, mode, prs: prsIn(b.items, repo) };
}

/**
 * A helper's own history, which Claude Code saves beside the session's (<session>/subagents/agent-<id>.jsonl): what it was
 * asked, every step it took with its times, and all it answered. Found by the helper's id, else by the step that started it.
 */
export async function readHelper(sessionFile, { agent = null, tool = null } = {}) {
  if (!sessionFile) return null;
  const dir = path.join(sessionFile.replace(/\.jsonl$/, ''), 'subagents');
  const meta = async id => { try { return JSON.parse(await fs.promises.readFile(path.join(dir, `agent-${id}.meta.json`), 'utf8')); } catch { return null; } };
  let id = /^[\w-]+$/.test(agent || '') && fs.existsSync(path.join(dir, `agent-${agent}.jsonl`)) ? agent : null, m = id && await meta(id);
  if (!id && tool) {
    for (const f of await fs.promises.readdir(dir).catch(() => [])) {
      const k = /^agent-([\w-]+)\.meta\.json$/.exec(f)?.[1]; if (!k) continue;
      const x = await meta(k); if (x?.toolUseId === tool) { id = k; m = x; break; }
    }
  }
  if (!id) return null;
  let text; try { text = await fs.promises.readFile(path.join(dir, `agent-${id}.jsonl`), 'utf8'); } catch { return null; }
  const b = new Builder(), root = {}; b.subKeep = Infinity; b.steps.set('root', { item: {}, step: root });
  let ask = null, report = '';
  for (const line of text.split('\n')) {
    let l; try { l = JSON.parse(line); } catch { continue; }
    const c = l.message?.content;
    if (l.type === 'user') {
      if (ask == null && typeof c === 'string') ask = c;
      else if (ask == null && Array.isArray(c) && c.some(x => x.type === 'text')) ask = c.filter(x => x.type === 'text').map(x => x.text).join('\n');
      if (Array.isArray(c)) b.results(c, l.timestamp, { result: l.toolUseResult, denial: l.toolDenialKind });
    } else if (l.type === 'assistant' && l.message) {
      // newer Claude Code has a helper hand its report back with a tool: that is its answer, not a step
      const back = (c || []).find(x => x.type === 'tool_use' && x.name === 'SubagentHandback');
      b.sub(back ? { ...l.message, content: c.filter(x => x !== back) } : l.message, 'root', l.timestamp);
      const said = back ? Object.values(back.input || {}).filter(v => typeof v === 'string').sort((x, y) => y.length - x.length)[0] || '' : (c || []).filter(x => x.type === 'text').map(x => x.text).join('\n').trim();
      if (said) report = said;
    }
  }
  return { ask, report: m?.finished === false ? '' : report, model: root.model || m?.model || null,
    steps: (root.sub || []).map(({ id, group, verb, past, what, cmd, start, end, state }) => ({ id, group, verb, past, what: what || (cmd ? cmd.split('\n')[0].slice(0, 120) : ''), start, end, state })) };
}
