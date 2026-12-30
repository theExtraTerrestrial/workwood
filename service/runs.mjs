// Live turns. Each message you send starts one Agent SDK query that resumes the
// session, streams what the agent does, and pauses whenever it needs you.
import { query } from '@anthropic-ai/claude-agent-sdk';
import { randomUUID } from 'node:crypto';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { execFile } from 'node:child_process';
import { gistOf } from './gist.mjs';
import { lookAt } from './now.mjs';
import { Builder, ERRORS, describeTool, failedCommand, learnWindow, parseNotification, windowFor, previewKind } from './transcript.mjs';
import { lastCwd } from './sources.mjs';
import { toolsFor } from './tools.mjs';
import { PLAN_NOTE } from './plans.mjs';
import { BROWSER_NOTE } from './browser.mjs';

export const runs = new Map(); // sessionId -> run
let liveSeq = 1_000_000;        // live items are numbered above anything read from a file

// When the last background task has ended, how long the session stays open for the turn it may wake the agent for.
const GRACE = +process.env.WORKWOOD_BG_GRACE || 8000;
const sleep = ms => new Promise(r => setTimeout(() => r(null), ms));
// How long a Stop may go unanswered (the turn still running) before Force stop is offered.
const STUCK_AFTER = +process.env.WORKWOOD_STUCK_AFTER || 8000;
// A request to Claude Code that it may never answer: given up on after a while, so a stop always returns.
const within = (p, ms = 3000) => Promise.race([Promise.resolve(p).catch(() => {}), sleep(ms)]);

// Told to every session Workwood runs, after Claude Code's own instructions: how to ask so the window can show what you made.
export const SHOW_NOTE = 'This session runs in Workwood, a window that shows your answers with pictures of what you made. '
  + 'Call the `show` tool for each page, picture, video or PDF you made or updated for the user to look at; other files you make are only listed. '
  + 'When you ask the user to choose between files you made (mockups, pages, images), set each option\'s `preview` to the path of its file '
  + 'and nothing else, so each option shows as that file to pick from; without it an option is plain text.\n\n'
  + 'Workwood draws charts inside your answer. When the shape of numbers is the point (a trend, a ranking, a split of five or more values), put a fenced code block '
  + 'with the language `chart` where it belongs in the text, holding only JSON:\n'
  + '{"type":"line","title":"Response time","unit":"ms","x":["Jan","Feb"],"series":[{"name":"Median","values":[120,null]}]}\n'
  + 'type is line (over time), bar (compare) or share (parts of a whole). At most four series, each with one value per x, null where one is missing. One unit per chart; use a '
  + 'second chart for another unit. "mark":{"x":"Feb","label":"New server"} notes when something changed. Say the finding in words as well. For a few numbers just say them, and for '
  + 'facts to look up use a Markdown table. Do not make a picture or a page of a chart unless asked.';
// A question option whose preview is the path of a file that can be shown: that file, absolute.
export function previewPath(preview, cwd) {
  let p = typeof preview === 'string' ? preview.trim().replace(/^`+|`+$/g, '').replace(/^file:\/\//, '') : '';
  if (!p || /\n/.test(p) || !previewKind(p)) return null;
  if (p === '~' || p.startsWith('~/')) p = path.join(os.homedir(), p.slice(1));
  p = path.resolve(cwd || '/', p);
  try { return fs.statSync(p).isFile() ? p : null; } catch { return null; }
}


// Asked by a helper, not by the agent itself: which one. Looked up when told, as the question can arrive before the step it is about.
function askedBy(r) { const by = r.builder.steps.get(r.pending.tool)?.by, x = by && r.builder.steps.get(by)?.step; return x ? { id: x.id, name: x.what } : null; }
export function publicRun(r) {
  if (!r) return null;
  return {
    status: r.status, activity: r.activity, startedAt: r.startedAt, profile: r.profile, context: r.context,
    pending: r.pending && { id: r.pending.id, kind: r.pending.kind, toolName: r.pending.toolName, input: r.pending.input, choices: r.pending.choices, helper: askedBy(r) },
    stopped: r.stopped, model: r.builder.model || null, effort: r.effort || null, mode: r.mode || null,
    bg: [...(r.bg?.values() || [])].map(({ file, size, ...t }) => t), lingering: !!r.lingering,
    stuck: !!(r.stuck && r.interrupted && r.q),
    queued: (r.held || []).map(h => ({ id: h.id, text: h.text, files: (h.attachments || []).map(a => a.name) })),
  };
}

// The tools a session plans others with; the service, which keeps the plans, gives them.
let planner = null;
export const planWith = f => { planner = f; };
// The browser's tools, given the same way.
let browsing = null;
export const browseWith = f => { browsing = f; };
// Where news of background work goes once its session was handed off (server.mjs): takes the note, or says false when the
// session is still the one that goes on.
let passOn = null;
export const passWith = f => { passOn = f; };

/**
 * Starts a turn. Resolves with the session id as soon as the session exists
 * (immediately for an existing session, after start-up for a new one).
 */
export function startTurn({ sessionId, cwd, profile, env, text, content = text, model, effort, mode, claude, emit, readable = [], held = [], transcript = null, thread = null, note = null }) {
  const existing = sessionId && runs.get(sessionId);
  // The session is still open for its background work: the message goes to the same Claude Code, as a new turn.
  if (existing?.lingering && existing.q) {
    if (model && model !== existing.builder.model) existing.q.setModel?.(model).catch(() => {});
    if (mode && mode !== existing.mode) { existing.mode = mode; existing.q.setPermissionMode?.(mode).catch(() => {}); }
    existing.resume(content);
    return Promise.resolve(sessionId);
  }
  if (existing && existing.status !== 'idle' && existing.status !== 'stopped') throw new Error('This session is still working.');

  const run = { sessionId: sessionId || null, cwd, profile, status: 'working', activity: 'Starting', startedAt: Date.now(),
    pending: null, stopped: null, model: model || existing?.model || null, effort: effort || existing?.effort || null, mode: mode || existing?.mode || null, context: existing?.context || null, q: null, builder: new Builder(liveSeq, cwd, { keepOutput: true }), tasks: new Map(),
    bg: new Map(), known: new Map(), lingering: false, turnOver: false };
  liveSeq += 100_000;
  if (existing?.context) run.builder.context = existing.context;   // so the prompt knows how full the context was as it went
  if (sessionId) runs.set(sessionId, run);

  const say = (type, data = {}) => { if (run.sessionId) emit(type, { sessionId: run.sessionId, ...data }); };
  const sayState = () => say('run', { run: publicRun(run) });
  run.notify = sayState;
  const sayItems = items => { for (const it of items) { const { open, ...rest } = it; say('item', { item: rest }); } };
  const turnOver = () => { if (!run.turnOver) { run.turnOver = true; emit('turn-end', { sessionId: run.sessionId }); } };
  // A new turn in the same open session: one you wrote, or one Claude Code started because background work moved on.
  const wakeUp = async activity => {
    run.lingering = false; run.status = 'working'; run.startedAt = Date.now(); run.activity = activity; run.turnOver = false;
    await readNotes(); sayState();
  };
  // While the agent waits for its helpers, that is what it is doing.
  const helpersWord = () => { let n = 0; for (const { step: x } of run.builder.steps.values()) if (x.group === 'agent' && !x.state && !x.bg && run.builder.steps.get(x.id)?.by == null) n++; return n ? n === 1 ? 'A helper is working' : `${n} helpers working` : null; };
  run.resume = more => { wakeUp(parseNotification(more?.[0]?.text) ? 'Background update' : 'Reading your message'); run.add(more, true); };
  // Claude Code is about to wake the agent for its background work. When the thread went on in a newer session, this one
  // sleeps on: the note is shown here and goes to that session, and the turn is refused before the model is asked.
  let passing = false;
  const beforePrompt = async ({ prompt }) => {
    const n = parseNotification(prompt);
    if (!n || !passOn?.(run.sessionId, prompt)) return {};
    passing = true; sayItems(run.builder.notify(n));
    return { decision: 'block', reason: 'The work goes on in a newer session, which gets this.' };
  };

  /* ---- background work: what still runs after its step returned ---- */
  const kindOf = (t, st) => st?.group === 'monitor' ? 'monitor' : /agent/.test(t.task_type || '') || st?.group === 'agent' ? 'agent' : 'shell';
  const outFile = (id, st) => st?.file && path.basename(st.file) === id + '.output' ? st.file
    : run.taskDir ? path.join(run.taskDir, id + '.output') : null;
  // a command the agent gave no description comes with its whole script as one: its start is name enough
  const oneLine = d => { d = String(d || '').replace(/\s+/g, ' ').trim(); return d.length > 70 ? d.slice(0, 69) + '…' : d; };
  function addBg(id) {
    const t = run.known.get(id) || {}, st = t.tool ? run.builder.steps.get(t.tool)?.step : null, had = run.bg.get(id);
    if (st?.file) run.taskDir ||= path.dirname(st.file);
    const e = { id, tool: t.tool || null, kind: kindOf(t, st), name: st?.what || oneLine(t.description) || 'Background task', cmd: st?.cmd || null,
      start: st?.start || had?.start || Date.now(), limit: st?.limit || null, sub: t.subagent_type || st?.kind || null,
      last: had?.last || null, events: had?.events || 0, tokens: had?.tokens || null, steps: had?.steps || null, fresh: had?.fresh || false };
    e.file = e.kind === 'agent' ? null : outFile(id, st);
    run.bg.set(id, e);
  }
  // where a task's output goes is known only once its step has returned; asked again until it is
  run.bgFile = e => {
    if (e.file || e.kind === 'agent') return e.file;
    const st = e.tool && run.builder.steps.get(e.tool)?.step;
    if (st?.file) run.taskDir ||= path.dirname(st.file);
    return (e.file = outFile(e.id, st));
  };
  function endBg(id) { const e = run.bg.get(id); if (!e) return; run.bg.delete(id); if (!run.bg.size) run.onQuiet?.(); }
  // Claude Code tells the agent about background work in notes it saves in the transcript (a monitor's events
  // reach the agent only that way); the conversation reads them from there as they are written.
  let tailAt = null, tailBuf = '', reading = Promise.resolve();
  const transcriptFile = () => run.sessionId && transcript ? transcript(run.sessionId) : null;
  try { const f = sessionId && transcript?.(sessionId); tailAt = f && fs.existsSync(f) ? fs.statSync(f).size : 0; } catch { tailAt = 0; }
  // A resumed session's shell starts where it was left, which may be a worktree: relative names in commands are read from there.
  if (sessionId && transcript) { const f = transcript(sessionId); if (f) lastCwd(f, null).then(d => { if (d && !run.builder.shellDir) run.builder.shellDir = d; }); }
  // One read at a time, and each begins after it was asked for: one already going may have looked before the note was
  // there, and the reply to it would then come first.
  function readNotes() { return reading = reading.catch(() => {}).then(async () => {
    const file = transcriptFile(); if (!file) return;
    let size; try { size = (await fsp.stat(file)).size; } catch { return; }
    if (size < tailAt) tailAt = 0;
    if (size === tailAt) return;
    const fh = await fsp.open(file, 'r');
    try { const buf = Buffer.alloc(Math.min(size - tailAt, 4 << 20)); await fh.read(buf, 0, buf.length, tailAt); tailAt += buf.length; tailBuf += buf.toString('utf8'); }
    finally { await fh.close(); }
    const lines = tailBuf.split('\n'); tailBuf = lines.pop();
    let changed = false;
    for (const line of lines) {
      if (!line.includes('<task-notification>') || !line.includes('"type":"user"')) continue;
      let m; try { m = JSON.parse(line); } catch { continue; }
      const c = m.message?.content, text = typeof c === 'string' ? c : Array.isArray(c) ? c.filter(b => b.type === 'text').map(b => b.text).join('\n') : '';
      const n = parseNotification(text); if (!n || given.has(m.uuid)) continue;   // one passed on to this session is shown already
      sayItems(run.builder.notify(n, m.timestamp));
      const e = run.bg.get(n.task);
      if (e && n.event) { e.events++; e.last = n.event; e.fresh = true; changed = true; }
    }
    if (changed) sayState();
  }); }
  // The end of what each background command has printed, for its line in the tray.
  async function readTails() {
    let changed = false;
    for (const e of run.bg.values()) {
      if (e.kind !== 'shell' || !run.bgFile(e)) continue;
      try {
        const st = await fsp.stat(e.file); if (st.size === e.size) continue; e.size = st.size;
        const fh = await fsp.open(e.file, 'r'), n = Math.min(st.size, 2048), buf = Buffer.alloc(n);
        try { await fh.read(buf, 0, n, st.size - n); } finally { await fh.close(); }
        const last = buf.toString('utf8').split('\n').map(l => l.trim()).filter(Boolean).pop() || null;
        if (last !== e.last) { e.last = last && last.slice(0, 300); changed = true; }
      } catch {}
    }
    if (changed) sayState();
  }
  run.timer = setInterval(() => { if (run.bg.size || run.status === 'working') { readNotes().catch(() => {}); readTails(); } }, 1000);

  // Which part of a chained command runs: looked at a few times a second, once it has taken a moment.
  const follows = new Map(); let looking = false;
  async function readParts() {
    if (looking) return; looking = true;
    try {
      const open = [...run.builder.steps.values()].filter(h => h.step.parts && !h.by && !h.step.wait && !h.step.end && (!h.step.state || h.step.state === 'bg')).map(h => h.step);
      if (!open.length && !follows.size) return;
      const now = performance.now(); for (const s of open) if (!since.has(s.id)) since.set(s.id, now);
      const got = await lookAt(run.pid, open.filter(s => now - since.get(s.id) > 250), follows);
      for (const s of got) sayItems(run.builder.touchStep(s.id, () => {}));
      const p = got.filter(s => !s.state).at(-1), part = p?.parts.find(x => x.s && !x.e);
      if (part && run.status === 'working' && !helpersWord()) { run.activity = `${part.v} ${part.w}`.trim(); sayState(); }
    } finally { looking = false; }
  }
  const since = new Map();   // step -> when it was first seen running
  run.looks = setInterval(() => { readParts().catch(() => {}); }, 300);

  // One card at a time: the browser can come to a new site while Claude Code asks about something else.
  let card = Promise.resolve();
  const inTurn = f => { const p = card.then(f); card = p.catch(() => {}); return p; };
  /** A question of Workwood's own, about the browser: 'site' (may it open this?) or 'hand' (the user is to take it). Resolves { allow, scope, text }. */
  run.ask = (kind, input, signal) => inTurn(() => new Promise(resolve => {
    if (!run.q || run.interrupted || signal?.aborted) return resolve({ allow: false });
    const id = randomUUID(), finish = r => {
      if (run.pending?.id !== id) return; run.pending = null; run.status = 'working'; sayState();
      resolve({ allow: r.behavior === 'allow', scope: r.scope || 'session', text: r.text || '' });
    };
    run.pending = { id, kind, toolName: 'browser', input, choices: [], suggestions: [], finish, tool: null };
    run.status = 'waiting'; run.activity = kind === 'site' ? 'Asking to open ' + input.host : 'Asking you to take the browser'; sayState();
    signal?.addEventListener('abort', () => finish({ behavior: 'deny' }));
  }));
  // The agent wants to use a tool or ask something: park the turn until the card is answered.
  const canUseTool = (toolName, input, { signal, suggestions, toolUseID }) => inTurn(() => new Promise(resolve => {
    if (signal?.aborted) return resolve({ behavior: 'deny', message: 'Cancelled.' });
    const kind = toolName === 'AskUserQuestion' ? (Array.isArray(input?.questions) && input.questions.every(q => q.question && Array.isArray(q.options)) ? 'question' : 'unknown')
      : toolName === 'ExitPlanMode' ? 'plan' : 'permission';
    const choices = kind === 'permission' ? permissionChoices(suggestions) : [];
    const finish = result => {
      if (run.pending?.id !== id) return; run.pending = null; run.status = 'working';
      // its clock starts once you let it run, not while it waited for you
      if (toolUseID) sayItems(run.builder.touchStep(toolUseID, st => { delete st.wait; if (result.behavior === 'allow') st.start = Date.now(); }));
      sayState(); resolve(result);
    };
    const id = randomUUID();
    run.pending = { id, kind, toolName, input, choices, suggestions: suggestions || [], finish, tool: toolUseID || null };
    run.status = 'waiting'; run.activity = describeTool(toolName, input).verb;
    // files its options point at are offered with what it made, even ones it did not write this turn
    // (only from the project or the folders it may read: a page is served with its neighbours)
    if (kind === 'question') {
      const inside = f => [cwd, ...readable].some(d => d && !path.relative(d, f).startsWith('..') && !path.isAbsolute(path.relative(d, f)));
      run.pending.shown = input.questions.map(q => q.options.map(o => { const f = previewPath(o?.preview, cwd); if (!f || !inside(f)) return null; run.builder.offer(f); return f; }));
    }
    if (kind !== 'permission') sayItems(run.builder.flushWork()); // what it made so far is usually what the question is about
    else if (toolUseID) sayItems(run.builder.touchStep(toolUseID, st => { st.wait = true; }));
    sayState();
    signal?.addEventListener('abort', () => finish({ behavior: 'deny', message: 'Cancelled.' }));
  }));

  // The input stays open for the whole turn: the agent can ask questions, and you can write to it while it works.
  // Claude Code folds such a message into the running turn between steps, or runs it as a turn of its own right after.
  let endTurn, ended = false; run.finished = new Promise(r => { endTurn = () => { ended = true; wake?.(); r(); }; });
  const inbox = [], given = new Set(); let wake = null;   // `given`: the ids of all messages Claude Code got from here
  run.sent = new Set();
  // What you write while it works waits here, where you can still take it back or change it, until the agent
  // finishes the step it is on; then Claude Code gets it, and reads it before its next step (or right after the turn).
  run.held = held.length ? held : existing?.held || [];   // left over from a turn you stopped: they still go
  const handOver = () => { const h = run.held.splice(0); for (const m of h) run.add(m.content); return h.length; };
  run.add = (more, fresh = false) => {
    const uuid = randomUUID(); run.sent.add(uuid); given.add(uuid);
    inbox.push({ type: 'user', message: { role: 'user', content: more }, parent_tool_use_id: null, uuid, priority: 'next' });
    wake?.();
    if (fresh) run.turnUid = uuid;   // a turn of its own; words added to a turn at work count with it
    sayItems(run.builder.user(more, new Date().toISOString(), uuid)); sayState();
  };
  // The prompt's id is chosen here, and Claude Code saves the message under it: a rewind names it.
  const uid = run.turnUid = randomUUID(); given.add(uid);
  async function* prompt() {
    yield { type: 'user', message: { role: 'user', content }, parent_tool_use_id: null, uuid: uid };
    while (!ended) {
      if (inbox.length) { yield inbox.shift(); continue; }
      await new Promise(r => { wake = r; }); wake = null;
    }
  }

  // A force stop ends the turn whatever Claude Code is doing, or not doing: the wait for its next word ends with it.
  const forced = new Promise(r => { run.forceEnd = () => r({ done: true }); });
  const started = new Promise((resolve, reject) => {
    (async () => {
      try {
        run.q = query({ prompt: prompt(), options: {
          cwd, env, resume: sessionId || undefined, canUseTool, additionalDirectories: readable,
          enableFileCheckpointing: true,   // a copy of each file before the agent edits it, so a rewind can undo the edits
          model: model || undefined, effort: effort || undefined,
          // what you picked; otherwise your own Claude Code setting decides
          permissionMode: run.mode || process.env.WORKWOOD_PERMISSION_MODE || undefined,
          ...(run.mode === 'bypassPermissions' ? { allowDangerouslySkipPermissions: true } : {}),
          pathToClaudeCodeExecutable: claude,
          // a session that continues others (a thread): its handoff, and the tool that searches the earlier sessions
          systemPrompt: { type: 'preset', preset: 'claude_code', append: [SHOW_NOTE, planner && PLAN_NOTE, browsing && BROWSER_NOTE, note, thread?.note].filter(Boolean).join('\n\n') },
          ...toolsFor({ bases: () => [run.builder.shellDir, cwd], from: () => [cwd, ...readable, os.tmpdir()], made: f => run.builder.made(f) }, thread?.earlier || null, planner?.(run, cwd), browsing?.(run, cwd)),
          settingSources: ['user', 'project', 'local'],
          hooks: { UserPromptSubmit: [{ hooks: [beforePrompt] }] },
          stderr: d => { if (process.env.WORKWOOD_DEBUG) process.stderr.write(d); },
          onProcessSpawned: pid => { run.pid = pid; },   // what a force stop ends, with all it started
        } });
        const stream = run.q[Symbol.asyncIterator]();
        let follows = false;   // a result said another turn follows: wait for it, but not for ever
        for (;;) {
          const next = Promise.race([stream.next(), forced]); next.catch(() => {});
          let got;
          if (follows) got = await Promise.race([next, sleep(60000)]);
          else if (run.lingering) {
            // the turn is over but work goes on in the background: wait for the next turn, or for it all to end
            got = await Promise.race([next, new Promise(r => { run.onQuiet = () => r('quiet'); if (!run.bg.size) r('quiet'); })]);
            run.onQuiet = null;
            if (got === 'quiet') got = await Promise.race([next, sleep(GRACE)]);
          } else got = await next;
          if (!got || got.done) break;
          follows = false;
          const m = got.value;
          if (run.lingering && !passing && !m.parent_tool_use_id && (m.type === 'assistant' || m.type === 'user' || (m.type === 'system' && m.subtype === 'init'))) await wakeUp('Background update');
          if (m.session_id && !run.sessionId) {
            run.sessionId = m.session_id; runs.set(run.sessionId, run);
            resolve(run.sessionId);
            sayItems(run.builder.user(content, new Date().toISOString(), uid));
            sayState();
          }
          // Claude Code says which mode it is in when a turn starts and whenever the mode changes (a plan approved, edits allowed)
          if (m.type === 'system' && (m.subtype === 'init' || m.subtype === 'status') && m.permissionMode && m.permissionMode !== run.mode) { run.mode = m.permissionMode; sayState(); }
          if (m.type === 'assistant' && !m.parent_tool_use_id) {
            if (m.error) { run.stopped = { reason: ERRORS[m.error] || 'error', text: textOf(m.message) }; continue; }
            sayItems(run.builder.assistant(m.message));
            if (run.builder.context) run.context = run.builder.context;
            const blocks = m.message.content || [];
            const tool = [...blocks].reverse().find(b => b.type === 'tool_use');
            if (tool) { const d = describeTool(tool.name, tool.input), g = d.group === 'run' && !tool.input?.description && gistOf(tool.input?.command || ''); run.activity = (d.group === 'agent' && helpersWord()) || (g ? `${g.v} ${g.w}` : d.what ? `${d.verb} ${d.what}` : d.verb); }
            else if (blocks.some(b => b.type === 'text')) run.activity = 'Writing';
            if (run.status === 'working') sayState();
          } else if (m.type === 'assistant') {
            sayItems(run.builder.sub(m.message, m.parent_tool_use_id));            // an agent's own steps, inside its step
            if (run.pending?.tool && (m.message.content || []).some(b => b.id === run.pending.tool)) { sayItems(run.builder.touchStep(run.pending.tool, st => { st.wait = true; })); sayState(); }
          } else if (m.type === 'user' && m.parent_tool_use_id) {
            sayItems(run.builder.results(m.message?.content, null, { result: m.tool_use_result }));
          } else if (m.type === 'system' && m.subtype === 'task_started') {
            // a command or agent Claude Code runs as a task can be stopped on its own
            run.known.set(m.task_id, { tool: m.tool_use_id || null, description: m.description, task_type: m.task_type, subagent_type: m.subagent_type });
            if (m.tool_use_id) { run.tasks.set(m.tool_use_id, m.task_id); sayItems(run.builder.touchStep(m.tool_use_id, st => { st.task = m.task_id; if (m.is_backgrounded) st.bg = true; })); }
            if (m.is_backgrounded || run.bg.has(m.task_id)) { addBg(m.task_id); sayState(); }
          } else if (m.type === 'system' && m.subtype === 'task_updated') {
            if (m.patch?.is_backgrounded && run.known.has(m.task_id)) {
              // moved there while its step ran: the step's end says so, whatever its result's words
              const tool = run.known.get(m.task_id).tool; if (tool) sayItems(run.builder.touchStep(tool, st => { st.bg = true; }));
              addBg(m.task_id); sayState();
            }
          } else if (m.type === 'system' && m.subtype === 'background_tasks_changed') {
            // the whole set of what runs in the background, whenever it changes
            const now = new Set((m.tasks || []).map(t => t.task_id));
            for (const t of m.tasks || []) { if (!run.known.has(t.task_id)) run.known.set(t.task_id, { tool: null, description: t.description, task_type: t.task_type, subagent_type: t.subagent_type }); if (!run.bg.has(t.task_id)) addBg(t.task_id); }
            for (const id of [...run.bg.keys()]) if (!now.has(id)) endBg(id);
            sayState();
          } else if (m.type === 'system' && m.subtype === 'task_progress') {
            const e = run.bg.get(m.task_id), u = m.usage || {};
            if (e) { e.tokens = u.total_tokens || e.tokens; e.steps = u.tool_uses ?? e.steps; e.last = m.description || e.last; sayState(); }
            if (m.tool_use_id) sayItems(run.builder.touchStep(m.tool_use_id, st => { st.tokens = u.total_tokens; st.count = u.tool_uses; st.doing = m.description; }));
          } else if (m.type === 'system' && m.subtype === 'task_notification') {
            if (m.tool_use_id) {
              run.tasks.delete(m.tool_use_id);
              // a command left running in the background has finished: its step ends now
              sayItems(run.builder.touchStep(m.tool_use_id, st => { delete st.task; if (m.status === 'stopped') st.stopped = true;
                if (m.usage?.total_tokens) { st.tokens = m.usage.total_tokens; st.count = m.usage.tool_uses; }
                if (st.state === 'bg' && !st.end) { st.end = Date.now(); const code = /exit code (\d+)/i.exec(m.summary || '')?.[1];
                  st.state = m.status === 'failed' || (code != null && +code !== 0) ? 'bad' : m.status === 'completed' ? 'ok' : 'stop'; if (code != null) st.code = +code; } }));
            }
            const e = run.bg.get(m.task_id), code = /exit code (\d+)/i.exec(m.summary || '')?.[1];
            // a background failure needs you even after the turn: the session shows as unread
            if (e && (m.status === 'failed' || (code != null && +code !== 0))) emit('bg-failed', { sessionId: run.sessionId });
            endBg(m.task_id); readNotes().catch(() => {}); sayState();
          } else if (m.type === 'system' && m.subtype === 'local_command') {
            const f = failedCommand(m); if (f && !run.stopped) run.stopped = f;
          } else if (m.type === 'user' && !m.parent_tool_use_id) {
            // a command that failed (a /compact stopped by a limit) holds the session like a turn that did
            const f = failedCommand(m); if (f && !run.stopped) run.stopped = f;
            run.builder.closeText(); run.builder.toolsDone();
            sayItems(run.builder.results(m.message?.content, null, { result: m.tool_use_result }));
            if (!run.interrupted) handOver();   // a stopped step's end is no step to hand a message to: the turn's end decides
            if (run.status === 'working') { run.activity = helpersWord() || 'Thinking'; sayState(); }
          } else if (m.type === 'result') {
            // Resuming a session with work left over from a closed Claude Code, it reports that work first, with a result
            // of its own that ran no turn. Your message has not been answered yet: that result does not end the turn.
            // A wake-up refused because the thread went on elsewhere ends the same way.
            if (m.origin?.kind === 'task-notification' && !m.num_turns) { passing = false; continue; }
            for (const [name, u] of Object.entries(m.modelUsage || {})) learnWindow(name, u.contextWindow);
            const win = Object.values(m.modelUsage || {}).map(u => u.contextWindow).filter(Boolean).sort((a, b) => b - a)[0];
            if (win && run.context) run.context = { ...run.context, window: win };
            // What the context holds now, as Claude Code counts it: after /compact the last reply's size is no longer it.
            const exact = await Promise.race([run.q.getContextUsage().catch(() => null), sleep(3000).then(() => null)]);
            if (exact?.rawMaxTokens) run.context = { ...run.context, used: exact.totalTokens, window: liveWindow(exact).rawMaxTokens };
            if (m.is_error && !run.stopped && !run.interrupted) run.stopped = { reason: /limit/i.test(m.result || '') ? 'limit' : 'error', text: m.result || 'The turn ended with an error.' };
            sayItems(run.stopped ? run.builder.flushWork() : run.builder.done(m.duration_ms, new Date().toISOString()));
            for (const u of m.user_message_uuids || []) run.sent.delete(u);
            // Stopped, with a message Claude Code is still to answer (sent with "Send now", or one it had already taken):
            // the same Claude Code goes on with it, and so does the conversation. Left alone, it would answer unseen.
            if (run.interrupted && !run.stopped && ((run.sendNow && run.held.length) || run.sent.size || inbox.length || m.queued_turn_count > 0)) {
              sayItems([run.builder.push({ kind: 'note', text: 'Interrupted' })]);
              run.interrupted = false; run.sendNow = false;
            }
            // Stopped with work left running in the background: as in Claude Code, only the turn stops. The session stays open
            // for that work (and the turn it may wake the agent for); what you wrote meanwhile waits, as after any stop.
            const kept = run.interrupted && !run.stopped && run.bg.size > 0;
            if (kept) { sayItems([run.builder.push({ kind: 'note', text: 'Interrupted' })]); run.interrupted = false; }
            // What you wrote meanwhile and the agent has not read yet runs as a turn of its own, straight away.
            const handed = run.stopped || run.interrupted || kept ? 0 : handOver();
            // The queue count leaves out a message Claude Code has already taken off its queue to run next (as it has after
            // /compact): one handed over that no result has answered yet still has a turn coming.
            const more = handed || Math.max(m.queued_turn_count ?? 0, run.sent.size, inbox.length);
            if (run.stopped || run.interrupted) break;
            if (more > 0) { follows = true; run.activity = 'Reading your message'; sayState(); continue; }
            if (!run.bg.size) break;
            // work left running in the background keeps the session open; the turn itself is over
            run.lingering = true; run.status = 'idle'; run.activity = null; run.endedAt = performance.now();
            sayState(); turnOver();
          }
        }
      } catch (e) {
        if (!run.stopped && !run.interrupted) run.stopped = { reason: /auth|login/i.test(e.message) ? 'auth' : 'error', text: String(e.message).split('\n')[0] };
        if (!run.sessionId) reject(new Error(run.stopped?.text || e.message));
      } finally {
        endTurn(); clearInterval(run.timer); clearInterval(run.looks); clearTimeout(run.stopWatch); run.stuck = false; await readNotes().catch(() => {});
        // Nothing reads what Claude Code says from here on, so it must not go on working: it is closed, with what it still ran.
        try { run.q?.close(); } catch {}
        run.pending?.finish({ behavior: 'deny', message: 'The turn ended.' }); run.pending = null; run.q = null; run.endedAt = performance.now(); run.lingering = false; run.bg.clear();
        // Only a limit or a lost sign-in holds the session for you to act on; any other error ends the turn, with a note saying what went wrong.
        run.status = run.stopped && run.stopped.reason !== 'error' ? 'stopped' : 'idle';
        run.activity = null;
        sayItems(run.builder.flushWork());
        sayItems(run.builder.endOpen(true));   // what still ran in the background ends with the session
        if (run.forced) sayItems([run.builder.push({ kind: 'note', text: 'Force stopped' })]);
        else if (run.interrupted) sayItems([run.builder.push({ kind: 'note', text: 'Interrupted' })]);
        else if (run.stopped) sayItems([run.builder.push({ kind: 'note', stop: run.stopped.reason, profile: run.profile, ts: new Date().toISOString(), ...(run.stopped.redo ? { redo: run.stopped.redo } : {}), ...(run.stopped.reason === 'error' && run.stopped.text ? { text: run.stopped.text } : {}) })]);
        sayState();
        turnOver();
        // "Send now": the step was cut short for a waiting message, which starts the next turn straight away.
        if (run.sendNow && run.held.length && run.sessionId && runs.get(run.sessionId) === run) {
          const [first, ...rest] = run.held; run.held = [];
          try { startTurn({ sessionId: run.sessionId, cwd, profile, env, text: first.text, content: first.content, model, effort: run.effort, mode: run.mode, claude, emit, readable, held: rest, transcript, thread, note }); }
          catch { run.held = [first, ...rest]; sayState(); }
        }
      }
    })();
    if (sessionId) {
      resolve(sessionId);
      sayItems(run.builder.user(content, new Date().toISOString(), uid));
      sayState();
    }
  });
  return started;
}

const textOf = message => (message?.content || []).filter(b => b.type === 'text').map(b => b.text).join(' ').trim();

// Extra buttons for a permission card, taken from what Claude Code itself suggests.
function permissionChoices(suggestions = []) {
  const out = [];
  suggestions.forEach((s, i) => {
    if (s.type === 'addRules' && s.behavior === 'allow' && s.rules?.length) {
      const rule = s.rules.map(r => r.ruleContent ? `${r.toolName}(${r.ruleContent})` : r.toolName).join(', ');
      out.push({ id: `session:${i}`, label: 'Allow for this session', code: rule });
      out.push({ id: `project:${i}`, label: 'Always allow in this project', code: rule });
    } else if (s.type === 'setMode' && s.mode === 'acceptEdits') {
      out.push({ id: `session:${i}`, label: 'Allow all edits this session' });
    }
  });
  return out;
}

/**
 * Changes the permission mode. A turn that is running takes it from its next step; a card already waiting
 * stays until you answer it. Either way the session's next turns start in it.
 */
export async function setMode(sessionId, mode) {
  const run = runs.get(sessionId);
  if (!run) return false;
  run.mode = mode;
  if (run.q) await run.q.setPermissionMode(mode);
  run.notify?.();
  return true;
}

/** Answers the card a turn is waiting on. */
export function answer(sessionId, { requestId, action, choice, answers, notes, text }) {
  const run = runs.get(sessionId), p = run?.pending;
  if (!p || p.id !== requestId) throw new Error('That question is no longer waiting.');
  const said = (text || '').trim();
  if (p.kind === 'site' || p.kind === 'hand') return p.finish({ behavior: action === 'allow' ? 'allow' : 'deny', scope: ['project', 'session:all', 'project:all'].includes(choice) ? choice : 'session', text: said });
  if (p.kind === 'question' && action === 'answer') {
    // a note written beside a pick goes as Claude Code's annotation, which the agent reads as "question"="pick" notes: …
    const annotations = Object.fromEntries(Object.entries(notes && typeof notes === 'object' ? notes : {})
      .filter(([q, n]) => answers?.[q] && typeof n === 'string' && n.trim()).map(([q, n]) => [q, { notes: n.trim() }]));
    return p.finish({ behavior: 'allow', updatedInput: { ...p.input, answers: answers || {}, ...(Object.keys(annotations).length ? { annotations } : {}) } });
  }
  if (action === 'allow') {
    let updatedPermissions;
    if (p.kind === 'plan' && choice === 'plan:ask') updatedPermissions = [{ type: 'setMode', mode: 'default', destination: 'session' }];   // approve, but ask before each edit
    else if (choice) {
      const [where, i] = choice.split(':'); const s = p.suggestions[+i];
      if (s) updatedPermissions = [{ ...s, destination: where === 'project' ? 'localSettings' : 'session' }];
    }
    const to = updatedPermissions?.find(u => u.type === 'setMode')?.mode;
    if (to) run.mode = to;   // the picker follows at once; Claude Code confirms it with its next status
    return p.finish({ behavior: 'allow', updatedInput: p.input, ...(updatedPermissions ? { updatedPermissions } : {}) });
  }
  // Declined, or answered in the user's own words.
  const message = said ? `The user did not approve this and said: ${said}` : p.kind === 'permission' ? 'The user denied this.' : 'The user declined to answer.';
  p.finish({ behavior: 'deny', message });
}

// Claude Code started with no message, asked one thing about itself, and closed: nothing is sent to the agent and no
// session is created.
async function probe({ cwd, env, claude }, ask) {
  let release; const held = new Promise(r => { release = r; });
  const q = query({ prompt: (async function* () { await held; })(), options: { cwd, env, pathToClaudeCodeExecutable: claude,
    settingSources: ['user', 'project', 'local'], stderr: () => {} } });
  let timer;
  try { return await Promise.race([ask(q), new Promise((_, no) => { timer = setTimeout(() => no(new Error('Claude Code did not answer.')), 20000); })]); }
  finally { clearTimeout(timer); release(); try { q.close?.(); } catch {} }
}
/** The slash commands and skills a session in this folder would have, as Claude Code itself reports them at start-up. */
export const listCommands = opts => probe(opts, q => q.supportedCommands());
/** The models this Claude Code offers the account it runs under, as its own /model menu lists them. */
export const listModels = opts => probe(opts, q => q.supportedModels());

/** Queues a message while the agent works; it goes to the agent when the step it is on ends. */
export function addToTurn(sessionId, msg) {
  const run = runs.get(sessionId);
  if (!run?.q || run.status !== 'working') throw new Error('This session is not working right now.');
  const id = randomUUID();
  run.held.push({ id, ...msg }); run.notify?.();
  return id;
}

/** Takes queued messages back, to edit them; those the agent already has stay with it. No ids: all of them. */
export function unqueue(sessionId, ids) {
  const run = runs.get(sessionId);
  if (!run?.held?.length) return [];
  const out = run.held.filter(h => !ids || ids.includes(h.id));
  run.held = run.held.filter(h => !out.includes(h)); run.notify?.();
  return out.map(h => ({ id: h.id, text: h.text, attachments: h.attachments || [] }));
}

/** Sends a queued message right away: what the agent waits on is moved to the background, or else cut short. */
export async function sendNow(sessionId, id) {
  const run = runs.get(sessionId), i = run?.held?.findIndex(h => h.id === id) ?? -1;
  if (i < 0) throw new Error('That message is no longer waiting.');
  if (!run.q) throw new Error('This session is not working right now.');
  run.held.unshift(...run.held.splice(i, 1));
  // A command or agent it is waiting on goes on in the background, as Ctrl+B does in Claude Code: its step returns at
  // once, and the message goes to the agent then. Only when nothing could be moved is the step cut short.
  const waited = run.pending ? [] : [...run.tasks].filter(([, task]) => !run.bg.has(task)).map(([tool]) => tool);
  let moved = false;
  for (const tool of waited) moved = await run.q.backgroundTasks(tool).catch(() => false) || moved;
  if (moved) { run.notify?.(); return; }
  run.sendNow = true; run.notify?.();
  await stop(sessionId);
}

/**
 * What fills a session's context, as Claude Code itself counts it. Asked of the running turn when there is one;
 * otherwise the session is opened without sending anything, asked, and closed again.
 */
const learn = u => { learnWindow(u?.model, u?.rawMaxTokens); return u; };
// Asked of a running session after a turn in auto mode that ran tools, Claude Code reports a smaller window than the
// model's own (400k for Opus 5.5, which holds a million; the same session asked at rest says a million, as does the
// turn's usage). So a live reading teaches nothing, and its window is never taken below what the model is known to hold.
const liveWindow = u => u?.rawMaxTokens ? { ...u, rawMaxTokens: Math.max(u.rawMaxTokens, windowFor(u.model, u.totalTokens)) } : u;
export async function contextOf({ sessionId, cwd, env, claude }) {
  const live = runs.get(sessionId)?.q;
  const within = p => { let t; return Promise.race([p, new Promise((_, no) => { t = setTimeout(() => no(new Error('Claude Code did not answer.')), 20000); })]).finally(() => clearTimeout(t)); };
  if (live) return within(live.getContextUsage()).then(liveWindow);
  let release; const held = new Promise(r => { release = r; });
  const q = query({ prompt: (async function* () { await held; })(), options: { cwd, env, resume: sessionId, pathToClaudeCodeExecutable: claude,
    settingSources: ['user', 'project', 'local'], stderr: () => {} } });
  try { return learn(await within(q.getContextUsage())); }
  finally { release(); try { q.close?.(); } catch {} }
}

/**
 * Puts the files the agent edited from one prompt on back as they were before it (Claude Code's own copies, taken
 * when checkpointing is on). The session is opened without sending anything and closed again. `before` is shown the
 * files about to change first. Edits made by shell commands are not covered.
 */
export async function rewindFilesOf({ sessionId, cwd, env, claude, uid, before = null }) {
  let release; const held = new Promise(r => { release = r; });
  const q = query({ prompt: (async function* () { await held; })(), options: { cwd, env, resume: sessionId, pathToClaudeCodeExecutable: claude,
    enableFileCheckpointing: true, settingSources: ['user', 'project', 'local'], stderr: () => {} } });
  let t;
  const within = p => Promise.race([p, new Promise((_, no) => { clearTimeout(t); t = setTimeout(() => no(new Error('Claude Code did not answer.')), 30000); })]);
  try {
    // first which files would change, so `before` can keep them as they are now; then the rewind itself
    const dry = await within(q.rewindFiles(uid, { dryRun: true }));
    if (!dry?.canRewind || !dry.filesChanged?.length) return { ...dry, filesChanged: [] };
    if (before) await before(dry.filesChanged);
    const done = await within(q.rewindFiles(uid));
    return done?.canRewind ? { ...done, filesChanged: dry.filesChanged } : { ...done, filesChanged: [] };
  } finally { clearTimeout(t); release(); try { q.close?.(); } catch {} }
}

/** Stops one command the agent is running, leaving the turn to carry on. */
export async function stopStep(sessionId, toolUseId) {
  const run = runs.get(sessionId), task = run?.tasks?.get(toolUseId) || (run?.bg?.has(toolUseId) ? toolUseId : null);
  if (!run?.q || !task) throw new Error('That command is no longer running.');
  await run.q.stopTask(task);
}

/** Moves one command or agent the turn waits on to the background: its step returns at once and the agent carries on. */
export async function backgroundStep(sessionId, toolUseId) {
  const run = runs.get(sessionId), task = run?.tasks?.get(toolUseId);
  if (!run?.q || !task || run.bg.has(task)) throw new Error('That step is no longer waited on.');
  if (!await run.q.backgroundTasks(toolUseId)) throw new Error('That step is no longer waited on.');
}

/** The end of what a background task has printed so far (its output file), up to `max` bytes. */
export async function taskOutput(sessionId, id, max = 64 * 1024) {
  const run = runs.get(sessionId), e = run?.bg && ([...run.bg.values()].find(t => t.id === id || t.tool === id));
  const file = e ? run.bgFile(e) : run?.builder.steps.get(id)?.step.file;   // one that has ended still has its file
  if (!file) return null;
  try {
    const st = await fsp.stat(file), n = Math.min(st.size, max), buf = Buffer.alloc(n), fh = await fsp.open(file, 'r');
    try { await fh.read(buf, 0, n, st.size - n); } finally { await fh.close(); }
    let text = buf.toString('utf8'); if (n < st.size) text = text.slice(text.indexOf('\n') + 1);
    return { text, size: st.size, cut: n < st.size };
  } catch { return { text: '', size: 0, cut: false }; }
}

/** The whole output of a step from the turn in memory, when it kept it. */
export const liveOutput = (sessionId, toolUseId) => runs.get(sessionId)?.builder.outputOf(toolUseId) ?? null;

/** Stops the turn. With `all`, also everything the agent left running in the background (a server Workwood started is not
 *  the agent's, and runs on); with a turn over and only that work left, stops just that. */
export async function stop(sessionId, { all = false, force = false } = {}) {
  const run = runs.get(sessionId);
  if (!run?.q) return;
  // a Stop it left unanswered: this one ends it for good
  if (force || run.stuck) return forceStop(run);
  if (all) for (const id of [...run.bg.keys()]) await within(run.q.stopTask(id));
  if (all && run.lingering) return;
  run.interrupted = true;
  if (run.pending) run.pending.finish({ behavior: 'deny', message: 'The user stopped the turn.', interrupt: true });
  // Claude Code may not answer at all (it has hung): the turn is then watched, and Force stop offered when it goes on.
  const q = run.q;
  if (!run.stopWatch) run.stopWatch = setTimeout(() => {
    run.stopWatch = null;
    if (run.q === q && run.interrupted && (run.status === 'working' || run.status === 'waiting')) { run.stuck = true; run.notify?.(); }
  }, STUCK_AFTER);
  await within(q.interrupt());
}

/**
 * Ends a turn Claude Code no longer answers: its process is closed with everything it started (commands, agents,
 * language servers), killed outright when it does not go. The conversation is kept; the next message resumes it.
 */
async function forceStop(run) {
  const q = run.q, pid = run.pid;
  run.forced = true; run.interrupted = true; clearTimeout(run.stopWatch);
  // Windows ends the tree from its top, so that goes first; elsewhere the tree is read first: once Claude Code is gone,
  // what it started has no parent left to be found by.
  const win = process.platform === 'win32';
  if (win && pid) await new Promise(r => execFile('taskkill', ['/PID', String(pid), '/T', '/F'], { windowsHide: true }, () => r()));
  const tree = pid && !win ? await processTree(pid) : [];
  try { q.close(); } catch {}
  run.forceEnd?.();
  if (!pid || win) return;
  const signal = sig => { for (const p of [pid, ...tree]) { try { process.kill(p, sig); } catch {} } };
  signal('SIGTERM');
  await sleep(2000);
  signal('SIGKILL');   // a process that is gone ignores it; one that would not go goes now
}

/** Every process under `pid`, its children's children too. */
function processTree(pid) {
  return new Promise(resolve => execFile('ps', ['-A', '-o', 'pid=,ppid='], (err, out) => {
    if (err) return resolve([]);
    const kids = new Map();
    for (const line of out.split('\n')) { const [p, pp] = line.trim().split(/\s+/).map(Number); if (p && pp) (kids.get(pp) || kids.set(pp, []).get(pp)).push(p); }
    const all = [], todo = [pid];
    while (todo.length) for (const k of kids.get(todo.pop()) || []) if (!all.includes(k)) { all.push(k); todo.push(k); }
    resolve(all);
  }));
}
