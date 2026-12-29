// Handoffs: going on in a new session without losing the old one. A session is read from its history file into
// the facts no model may drop (every message you wrote, your answers, the files changed, the commands that failed)
// and a digest for a model to judge (where it is, what was decided, what was tried, what is open). The new session
// gets both, and a `recall` tool that searches the earlier sessions of the thread word for word.
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import readline from 'node:readline';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { query, tool } from '@anthropic-ai/claude-agent-sdk';
import { z } from 'zod';
import { midTurn } from './transcript.mjs';

export const HANDOFF_ROOT = path.join(os.homedir(), '.cache', 'workwood', 'handoffs');
export const MODELS = ['auto', 'haiku', 'sonnet', 'opus'];
export const EFFORTS = ['low', 'medium', 'high'];
export const OFFERS = [100000, 200000, 300000, 400000, 600000];
export const RECALL = 'mcp__workwood__recall';
// What the new session is told, as its first message, when you handed off without saying anything.
export const FIRST = 'Continue from the handoff in your instructions. In two or three short lines, say where things stand and what comes next; then wait for me.';

// A message you wrote while the agent worked is saved as an attachment: read as the message it was.
const lineOf = line => { let m; try { m = JSON.parse(line); } catch { return null; }
  const q = m.type === 'attachment' ? midTurn(m) : null;
  return q ? { type: 'user', uuid: m.uuid, timestamp: m.timestamp, message: { role: 'user', content: q } } : m; };
const MID = '"queued_command"';
const clip = (s, n) => { s = String(s ?? ''); return s.length > n ? s.slice(0, n - 1) + '…' : s; };
const one = s => String(s ?? '').replace(/\s+/g, ' ').trim();
const textOf = c => typeof c === 'string' ? c : Array.isArray(c) ? c.filter(b => b?.type === 'text' && b.text).map(b => b.text).join('\n') : '';
const OTHERS = /^\s*\[From the session "[^"\n]*" · [\w-]+ · written by its agent, not by the user\]/;   // message_session's mark
// Text in a user line that nobody typed: reminders, command wrappers, background notes, hook output.
const typed = t => {
  if (!t || !t.trim()) return null;
  if (t.includes('<task-notification>') || /^\s*(Caveat:|\[Request interrupted|This session is being continued)/.test(t)) return null;
  const cmd = /<command-name>\/?([^<\s]+)<\/command-name>/.exec(t);
  if (cmd) return /<local-command-stdout>/.test(t) ? null : ('/' + cmd[1] + ' ' + (/<command-args>([\s\S]*?)<\/command-args>/.exec(t)?.[1] || '')).trim();
  if (/^\s*</.test(t)) return null;
  return t.replace(/(?:^|\n+)Attached files:\n(?:- .+\n?)+$/, '').trim() || null;
};
// Files a shell command writes: Python's open(…, 'w') (also through a variable), writeFileSync, sed -i, tee and
// redirects. A guess from the words; the caller keeps only files that exist in the project.
const PATHISH = /^[\w.~/@+-]+$/;
export function writtenBy(cmd) {
  const out = new Set(), add = p => { if (p && PATHISH.test(p) && p !== '/dev/null' && !/^-/.test(p)) out.add(p); };
  const vals = new Map();
  for (const m of cmd.matchAll(/\b(\w+)\s*=\s*['"]([^'"\s]+)['"]/g)) vals.set(m[1], [...(vals.get(m[1]) || []), m[2]]);
  for (const m of cmd.matchAll(/\bopen\(\s*(?:['"]([^'"\s]+)['"]|(\w+))\s*,\s*['"][wax]/g)) m[1] ? add(m[1]) : (vals.get(m[2]) || []).forEach(add);
  for (const m of cmd.matchAll(/\b(?:writeFileSync|writeFile|appendFileSync)\(\s*['"]([^'"\s]+)['"]/g)) add(m[1]);
  for (const m of cmd.matchAll(/\bPath\(\s*['"]([^'"\s]+)['"]\s*\)\.write_(?:text|bytes)/g)) add(m[1]);
  // outside heredoc bodies: what the shell itself writes
  const sh = cmd.replace(/<<-?\s*['"]?(\w+)['"]?[^\n]*\n[\s\S]*?\n\s*\1\b/g, '');
  for (const seg of sh.split(/;|&&|\|\||\n/)) {
    const w = seg.trim().split(/\s+/);
    if (w[0] === 'sed' && w.some(x => /^-[a-zA-Z]*i/.test(x) || x === '--in-place')) {
      let i = 1, script = false;
      for (; i < w.length; i++) {
        if (w[i] === '-e' || w[i] === '-f') { i++; script = true; continue; }
        if (w[i].startsWith('-')) continue;
        if (!script) { script = true; if (/^'/.test(w[i]) && !/'$/.test(w[i].slice(1))) while (i + 1 < w.length && !/'$/.test(w[i])) i++; continue; }
        if (/^[|>]/.test(w[i])) break; add(w[i].replace(/^['"]|['"]$/g, ''));
      }
    }
    const tee = /\btee\s+(?:-a\s+)?(\S+)/.exec(seg); if (tee) add(tee[1]);
    for (const m of seg.matchAll(/(?:^|[\s;])(?:\d?>>?|&>)\s*(?!&)(['"]?)([^\s;&|<>()'"]+)\1/g)) add(m[2]);
  }
  return [...out];
}
const NOISE = /^\s*(at\s|\^+\s*$|[{}[\]),]+\s*$|(log|name|code|errno|syscall|path|cause|stack):|Node\.js v\d|throw\s|node:internal|triggerUncaught|[╔║╚═╗╝]+)/;
const ERRISH = /error|fail|cannot|can't|not found|no such|denied|refused|invalid|unexpected|missing|n't exist|not exist|timed out|assert/i;
// What a failed command said, shortened to the part that tells why: the first line that reads like an error and a few
// after it, without stack frames; else the last few lines.
export function errorOf(out, n = 4) {
  const ls = String(out || '').split('\n').map(l => l.trimEnd()).filter(l => l.trim() && !NOISE.test(l));
  const i = ls.findIndex(l => ERRISH.test(l));
  return (i < 0 ? ls.slice(-n) : ls.slice(i, i + n)).join('\n');
}
// A command whose last step only looks for something (which, grep, test…) exits 1 when it found nothing: not a failure.
const PROBE = /^(?:\S+=\S+\s+)*(which|grep|egrep|fgrep|rg|test|\[|diff|cmp|command\s+-v|type|pgrep)\b/;
const probing = cmd => { const segs = String(cmd).split(/;|&&|\|\||\||\n/).map(x => x.trim()).filter(Boolean); return PROBE.test(segs.at(-1) || ''); };
const COMMIT = /^\[[^\]\s]+(?: \([^)]*\))? ([0-9a-f]{7,40})\]/m;
const sh = promisify(execFile);

// A message that turns the agent around: worth a bigger model to follow.
const CORRECTION = /^(no\b|nope|not\b|don'?t|do not|stop|instead|actually|wrong|revert|undo|that'?s not|wait\b|rather\b)/i;

/**
 * One pass over a session's history. `facts`: what goes to the new session word for word. `digest`: the session as
 * lines a model can read, without the bulk of what tools printed. `stats`: how much went on, for picking a model.
 */
/** `stopAt`: a prompt's id; the conversation is read up to it, leaving it and all after it out (a handoff from an earlier point). */
export async function collect(file, cwd = null, stopAt = null) {
  const facts = { messages: [], answers: [], files: [], failed: [] }, lines = [], files = new Set();
  const asks = new Map(), cmds = new Map(), commits = [], fails = [], wins = new Map(); let step = 0;
  // a path a command wrote, kept when it is a file of the project that exists
  const shellFile = p => { if (!cwd) return; const abs = path.resolve(cwd, p.replace(/^~(?=\/)/, os.homedir())), r = path.relative(cwd, abs);
    if (r && !r.startsWith('..') && !path.isAbsolute(r) && fs.existsSync(abs) && fs.statSync(abs).isFile()) files.add(r); };
  const stats = { messages: 0, failed: 0, corrections: 0, chars: 0 };
  if (!file || !fs.existsSync(file)) return { facts, digest: '', stats };
  const rel = p => { if (!p) return ''; const r = cwd ? path.relative(cwd, p) : p; return r && !r.startsWith('..') ? r : p; };
  const rl = readline.createInterface({ input: fs.createReadStream(file, { encoding: 'utf8' }), crlfDelay: Infinity });
  for await (const line of rl) {
    if (!line.includes('"type":"user"') && !line.includes('"type":"assistant"') && !line.includes(MID)) continue;
    const m = lineOf(line); if (!m) continue;
    if (stopAt && m.uuid === stopAt) break;
    if (m.isSidechain || m.isMeta || !m.message) continue;
    const ts = m.timestamp || null, c = m.message.content;
    if (m.type === 'user') {
      if (Array.isArray(c) && c.some(b => b?.type === 'tool_result')) {
        for (const r of c) {
          if (r?.type !== 'tool_result') continue;
          if (asks.has(r.tool_use_id)) {
            const qs = asks.get(r.tool_use_id), given = m.toolUseResult?.answers, notes = m.toolUseResult?.annotations || {};
            if (given && typeof given === 'object') for (const [q, x] of Object.entries(given)) { const n = notes[q]?.notes, a = String(x) + (typeof n === 'string' && n.trim() ? ` (note: ${n.trim()})` : ''); facts.answers.push({ ts, q, a }); lines.push(`You answered "${one(q)}": ${one(a)}`); }
            else if (r.is_error) { const said = /and said: ([\s\S]+)$/.exec(textOf(r.content))?.[1]?.trim(); if (said) { facts.answers.push({ ts, q: qs.map(x => x.question).join(' / '), a: said }); lines.push(`You answered instead: ${one(said)}`); } }
            continue;
          }
          const cmd = cmds.get(r.tool_use_id);
          if (cmd == null) continue;
          const said = textOf(r.content), sig = one(cmd).slice(0, 80); step++;
          if (!r.is_error) { wins.set(sig, step); if (/\bgit\b[^\n]*\bcommit\b/.test(cmd)) { const h = COMMIT.exec(said)?.[1]; if (h) commits.push(h); } continue; }
          const code = +(/^Exit code (\d+)/.exec(said)?.[1] ?? -1), out = said.replace(/^Exit code \d+\n?/, '').trim();
          if (/^The user (doesn't want|denied|did not approve)|^\[Request interrupted/i.test(out)) continue;
          if (code === 1 && probing(cmd)) continue;
          const err = clip(errorOf(out), 600);
          stats.failed++; fails.push({ ts, cmd: clip(one(cmd), 300), err, sig, step });
          lines.push(`Failed: ${clip(one(cmd), 300)}\n  ${clip(err.replace(/\n/g, ' / '), 500)}`);
        }
        continue;
      }
      const said = typed(textOf(c));
      if (!said) continue;
      if (OTHERS.test(said)) { lines.push(`From another session's agent: ${clip(said, 4000)}`); continue; }   // not your words
      stats.messages++; if (CORRECTION.test(said)) stats.corrections++;
      facts.messages.push({ ts, text: said });
      lines.push(`You: ${said}`);
    } else {
      if (m.error || m.message.model === '<synthetic>') continue;
      for (const b of c || []) {
        if (b.type === 'text' && b.text?.trim()) lines.push(`Agent: ${clip(b.text.trim(), 4000)}`);
        else if (b.type === 'tool_use') {
          const i = b.input || {};
          if (b.name === 'AskUserQuestion') { asks.set(b.id, Array.isArray(i.questions) ? i.questions : []); lines.push(`Agent asked: ${(i.questions || []).map(q => one(q.question)).join(' / ')}`); }
          else if (b.name === 'ExitPlanMode') lines.push(`Agent proposed a plan: ${clip(one(i.plan), 1500)}`);
          else if (/^(Edit|MultiEdit|Write|NotebookEdit)$/.test(b.name)) { const f = rel(i.file_path || i.notebook_path); if (f) { files.add(f); lines.push(`${b.name === 'Write' ? 'Wrote' : 'Edited'} ${f}`); } }
          else if (b.name === 'Bash' || b.name === 'PowerShell') { cmds.set(b.id, i.command || ''); writtenBy(i.command || '').forEach(shellFile); lines.push(`Ran: ${clip(one(i.description ? `${i.description} (${i.command})` : i.command), 300)}`); }
          else if (b.name === RECALL) lines.push(`Looked back for: ${one(i.query)}`);
          else if (b.name === 'Agent' || b.name === 'Task') lines.push(`Ran an agent: ${one(i.description)}`);
        }
      }
    }
  }
  // what the session committed, file by file (catches what the guesses above miss)
  if (cwd) for (const h of commits) { try { const { stdout } = await sh('git', ['-C', cwd, 'show', '--name-only', '--format=', h]); stdout.split('\n').filter(Boolean).forEach(f => files.add(f)); } catch {} }
  facts.files = [...files];
  // failures: not those the same command later got past; the same error over and over once, with how often
  const byErr = new Map();
  for (const f of fails) {
    if ((wins.get(f.sig) || 0) > f.step) continue;
    const k = f.err || f.cmd, was = byErr.get(k);
    byErr.delete(k); byErr.set(k, { ts: f.ts, cmd: f.cmd, err: f.err, times: (was?.times || 0) + 1 });
  }
  facts.failed = [...byErr.values()];
  const digest = lines.join('\n');
  stats.chars = digest.length;
  return { facts, digest, stats };
}

/** The model a handoff is written by: the one picked, or for Auto, by how much went on (not by length alone). */
export function pickModel(pref, stats) {
  if (pref && pref !== 'auto') return pref;
  if (stats.messages >= 40 || stats.failed >= 15 || stats.corrections >= 8) return 'opus';
  if (stats.messages <= 6 && stats.failed <= 2 && stats.corrections <= 1 && stats.chars < 60000) return 'haiku';
  return 'sonnet';
}

// How much of the digest a model is given: well inside its window, with room for the answer.
const ROOM = { haiku: 360000, sonnet: 560000, opus: 560000 };
export function trimDigest(digest, model) {
  const max = ROOM[model] || ROOM.sonnet;
  if (digest.length <= max) return digest;
  const head = Math.floor(max * 0.2), tail = max - head;
  const left = digest.slice(head, digest.length - tail).split('\n').length;
  return digest.slice(0, head) + `\n[… ${left} lines of the middle left out; the user's own messages are all given separately …]\n` + digest.slice(-tail);
}

const WRITER = `You write handoffs between two sessions of the same piece of software work. The next session starts with nothing but your handoff, a list of what the user wrote, and a tool to search the old session word for word.
Read the session and write exactly these five sections, nothing before or after them. The first is for the user, who reads it as a card: plain words, no file names unless they matter to them. The other four are for the next session, as terse bullet points.
## Recap
Title: what happened in this session, in two to five words ("Faster on phones"), not what was asked.
- One to three bullets: what is done or was found out, the most important first, each a short sentence.
Question: the one question that waits for the user's answer, as the agent would ask it, or "none".
Goal: what the whole piece of work is for, in one sentence, over all its sessions.
Holds: the decisions the user most needs to remember, in one or two short sentences, or "none".
## Where it is
What state the work is in now, and what the agent was doing last.
## Decided
Decisions that still stand. When a decision was changed later, give only the final one and say it replaced an earlier one. Include preferences and constraints the user stated, even once.
## Tried
What was tried and did not work, and why it failed; what worked instead. This keeps the next session from repeating mistakes.
## Open
What is left to do or still undecided, including questions waiting for the user.
Name files, commands and exact values where they matter. Leave out what does not help the next session continue.`;

/** Runs the writer: one turn, no tools, saved nowhere. Resolves with { recap, sections }. */
export async function writeSections({ digest, previous, model, effort, cwd, env, claude, timeout = 6 * 60_000 }) {
  const prompt = (previous ? `The session below itself started from this handoff:\n<previous-handoff>\n${previous}\n</previous-handoff>\n\n` : '')
    + `The session:\n<session>\n${trimDigest(digest, model) || '(nothing happened in it yet)'}\n</session>\n\nWrite the handoff.`;
  const q = query({ prompt, options: { cwd, env, model, ...(effort ? { effort } : {}), maxTurns: 1, tools: [], persistSession: false, settingSources: [],
    systemPrompt: WRITER, pathToClaudeCodeExecutable: claude, stderr: d => { if (process.env.WORKWOOD_DEBUG) process.stderr.write(d); } } });
  let timer, text = '', err = null;
  const done = (async () => {
    for await (const m of q) {
      if (m.type === 'assistant' && !m.parent_tool_use_id) {
        if (m.error) err = textOf(m.message?.content) || m.error;
        else text += textOf(m.message?.content);
      } else if (m.type === 'result' && m.is_error && !err) err = m.result || 'The handoff could not be written.';
    }
  })();
  try { await Promise.race([done, new Promise((_, no) => { timer = setTimeout(() => no(new Error('Writing the handoff took too long.')), timeout); })]); }
  finally { clearTimeout(timer); try { q.close?.(); } catch {} }
  if (err && !text.trim()) throw new Error(String(err).split('\n')[0]);
  if (!text.trim()) throw new Error('The handoff came back empty.');
  return splitRecap(text);
}
/**
 * What the writer wrote, as the recap for the user ({ title, points, question, goal, holds }, null when it left it out)
 * and the sections for the next session.
 */
export function splitRecap(text) {
  const t = String(text).trim(), m = /^##\s*Recap\s*\n([\s\S]*?)(?=^##\s|$(?![\s\S]))/im.exec(t);
  if (!m) return { recap: null, sections: t };
  const field = k => { const v = one((new RegExp(`^\\W*${k}\\W*:\\**\\s*(.+)$`, 'im').exec(m[1])?.[1] || '')).replace(/^["“]|["”.]?$/g, x => x === '.' && k !== 'Title' ? '.' : ''); return /^(none|n\/a|-)?\.?$/i.test(v) ? null : v; };
  const points = m[1].split('\n').map(l => /^\s*[-*•]\s+(.+)$/.exec(l)?.[1]).filter(l => l && !/^\W*(Title|Question|Goal|Holds)\W*:/i.test(l)).map(one).slice(0, 4);
  const r = { title: field('Title')?.slice(0, 80) || null, points, question: field('Question'), goal: field('Goal'), holds: field('Holds') };
  return { recap: r.title || points.length ? r : null, sections: (t.slice(0, m.index) + t.slice(m.index + m[0].length)).trim() };
}

const when = ts => { const d = new Date(ts); return isNaN(d) ? '' : d.toISOString().slice(0, 16).replace('T', ' '); };
const MSG_CHARS = 3000, MSGS_CHARS = 60000;
/** The facts, as the part of the handoff written without a model. */
export function factsText(facts) {
  const out = [];
  // every message, word for word; a pasted wall of text is cut, and past the total the oldest give way
  let msgs = facts.messages.map(m => `- ${when(m.ts) ? when(m.ts) + ' — ' : ''}${m.text.length > MSG_CHARS ? m.text.slice(0, MSG_CHARS) + ' … [cut; recall finds the rest]' : m.text}`);
  let total = msgs.reduce((n, s) => n + s.length, 0), dropped = 0;
  while (total > MSGS_CHARS && msgs.length > 1) { total -= msgs[0].length; msgs.shift(); dropped++; }
  if (msgs.length) out.push('## Your messages, word for word\n' + (dropped ? `(${dropped} earlier ones left out for length; recall finds them)\n` : '') + msgs.join('\n'));
  if (facts.answers.length) out.push('## Your answers\n' + facts.answers.map(a => `- ${one(a.q)}: ${one(a.a)}`).join('\n'));
  if (facts.files.length) out.push('## Files changed\n' + facts.files.slice(0, 200).map(f => `- ${f}`).join('\n'));
  if (facts.failed.length) out.push('## Commands that failed\n' + facts.failed.slice(-30).map(f => `- \`${f.cmd}\`${f.times > 1 ? ` (${f.times} times)` : ''}\n  ${f.err.replace(/\n/g, '\n  ')}`).join('\n'));
  return out.join('\n\n');
}

/** What the new session is told, after Claude Code's own instructions, on every turn. */
export const noteFor = (h, n) => `This session continues ${n > 2 ? `${n - 1} earlier sessions` : 'an earlier session'} of the same work, a thread. `
  + `Below is the handoff written when the last one was handed off. The earlier sessions are kept: search them word for word with the recall tool `
  + `(${RECALL}) before retrying something that may have been tried, when you are not sure what was decided or why, or when the user refers to something from before.\n\n`
  + `<handoff>\n${h.sections}\n\n${h.facts}\n</handoff>`;

/* ---------- where handoffs are kept: one file per new session ---------- */
const fileFor = id => path.join(HANDOFF_ROOT, id + '.json');
export function readHandoff(id) { try { return JSON.parse(fs.readFileSync(fileFor(id), 'utf8')); } catch { return null; } }
export async function saveHandoff(id, h) { await fsp.mkdir(HANDOFF_ROOT, { recursive: true }); await fsp.writeFile(fileFor(id), JSON.stringify(h)); }
// A handoff nobody has gone on from yet: written for this session's next message, which begins the new session with it.
const waiting = new Map();
const waitFile = id => path.join(HANDOFF_ROOT, id + '.next.json');
export function readWaiting(id) {
  if (!waiting.has(id)) { let h = null; try { h = JSON.parse(fs.readFileSync(waitFile(id), 'utf8')); } catch {} waiting.set(id, h); }
  return waiting.get(id);
}
export async function saveWaiting(id, h) { await fsp.mkdir(HANDOFF_ROOT, { recursive: true }); await fsp.writeFile(waitFile(id), JSON.stringify(h)); waiting.set(id, h); }
export async function dropWaiting(id) { if (!readWaiting(id)) return false; waiting.set(id, null); await fsp.rm(waitFile(id), { force: true }); return true; }
/** The first line of what a handoff says about where things stood: what the session it was written from was about. */
export const topicOf = h => one((/## Where it is\s*\n([\s\S]*?)(?:\n##|$)/.exec(h?.sections || '')?.[1] || '').split('\n').map(l => l.replace(/^[-*•\s]+/, '')).find(Boolean) || '').slice(0, 140) || null;

/** How many messages you wrote in a session: counted once per size of its history file. */
const counts = new Map();
export async function countMessages(file) {
  let size; try { size = (await fsp.stat(file)).size; } catch { return 0; }
  const had = counts.get(file); if (had?.size === size) return had.n;
  let n = 0, first = null;
  const rl = readline.createInterface({ input: fs.createReadStream(file, { encoding: 'utf8' }), crlfDelay: Infinity });
  for await (const line of rl) {
    if (!(line.includes('"type":"user"') || line.includes(MID)) || line.includes('"tool_result"') || line.includes('"isMeta":true') || line.includes('"isSidechain":true')) continue;
    const m = lineOf(line); if (m?.type !== 'user') continue;
    const t = typed(textOf(m.message?.content)); if (!t || OTHERS.test(t)) continue;
    n++; if (!first && !t.startsWith(FIRST)) first = one(t).slice(0, 140);
  }
  counts.set(file, { size, n, first });
  return n;
}
/** What you first wrote in a session, once its messages were counted. */
export const firstMessage = file => counts.get(file)?.first || null;

/* ---------- recall: the earlier sessions, searched word for word ---------- */
const WORD = /[\p{L}\p{N}_.:/-]{2,}/gu;
// What people wrote ranks above the commands that happened to contain the words (scripts, mockup data), and a
// command is quoted short, around the match.
const WEIGHT = { you: 1, 'another session': 0.8, agent: 1, 'command failed': 0.8, 'agent ran': 0.5 }, CMD_CHARS = 300;
/**
 * Searches the given transcripts (newest session first) for the words of `q`: what you wrote, what the agent said,
 * the commands it ran and the errors they ended with. At most `max` excerpts, short, with who said them and when.
 */
export async function search(sessions, q, { max = 5, chars = 6000 } = {}) {
  const terms = [...new Set((String(q).toLowerCase().match(WORD) || []))].slice(0, 12), phrase = one(q).toLowerCase();
  if (!terms.length) return { hits: [], text: 'Give some words to look for.' };
  const hits = [];
  for (const [si, s] of sessions.entries()) {
    if (!s.file || !fs.existsSync(s.file)) continue;
    const cmds = new Map();
    const rl = readline.createInterface({ input: fs.createReadStream(s.file, { encoding: 'utf8' }), crlfDelay: Infinity });
    for await (const line of rl) {
      if (!line.includes('"type":"user"') && !line.includes('"type":"assistant"') && !line.includes(MID)) continue;
      const low = line.toLowerCase();
      if (!terms.some(t => low.includes(t)) && !line.includes('"tool_use"')) continue;
      const m = lineOf(line); if (!m) continue;
      if (m.isSidechain || m.isMeta || !m.message) continue;
      const c = m.message.content, found = [];
      if (m.type === 'user') {
        if (Array.isArray(c) && c.some(b => b?.type === 'tool_result')) {
          for (const r of c) if (r?.type === 'tool_result' && r.is_error && cmds.has(r.tool_use_id)) found.push(['command failed', `${cmds.get(r.tool_use_id)}\n${textOf(r.content)}`]);
        } else { const t = typed(textOf(c)); if (t) found.push([OTHERS.test(t) ? 'another session' : 'you', t]); }
      } else if (!m.error) for (const b of c || []) {
        if (b.type === 'text' && b.text) found.push(['agent', b.text]);
        else if (b.type === 'tool_use' && (b.name === 'Bash' || b.name === 'PowerShell')) { cmds.set(b.id, b.input?.command || ''); found.push(['agent ran', b.input?.command || '']); }
      }
      for (const [who, text] of found) {
        const lt = text.toLowerCase(), got = terms.filter(t => lt.includes(t));
        if (!got.length) continue;
        const score = (got.length / terms.length + (phrase.length > 3 && lt.includes(phrase) ? 1 : 0)) * WEIGHT[who];
        hits.push({ session: s, si, who, ts: m.timestamp || null, text, term: got[0], score });
      }
    }
  }
  // the best matches; among equals, the newest session and then the latest moment in it
  hits.sort((a, b) => b.score - a.score || a.si - b.si || String(b.ts).localeCompare(String(a.ts)));
  const top = hits.filter(h => h.score >= Math.min(1, (hits[0]?.score || 0))).slice(0, max);
  const per = Math.max(300, Math.floor(chars / Math.max(1, top.length)) - 80);
  const ex = h => {
    const n = h.who === 'you' || h.who === 'agent' ? per : Math.min(per, CMD_CHARS), t = h.text.replace(/\s+/g, ' ').trim();
    const at = Math.max(0, t.toLowerCase().indexOf(h.term)), a = Math.max(0, at - Math.floor(n / 3));
    return (a > 0 ? '…' : '') + t.slice(a, a + n) + (a + n < t.length ? '…' : '');
  };
  const text = top.length
    ? `${top.length} of ${hits.length} match${hits.length === 1 ? '' : 'es'} in the earlier sessions of this thread:\n\n` + top.map(h => `[${h.session.label}${h.ts ? ' · ' + when(h.ts) : ''} · ${h.who}]\n${ex(h)}`).join('\n\n')
    : `Nothing in the earlier sessions of this thread mentions ${terms.map(t => `"${t}"`).join(', ')}.`;
  return { hits: top, total: hits.length, text };
}

/** The recall tool for a session that continues others. `earlier()` gives the sessions to search, newest first. */
export const recallTool = earlier => tool('recall', 'Search the earlier sessions of this thread word for word: what the user wrote, what the agent said, the commands it ran and how they failed. '
    + 'This session continues them; your instructions hold the handoff that summarises them. Use it before retrying something that may already have been tried, '
    + 'when you are not sure what was decided or why, or when the user refers to something from before. Returns a few short quoted excerpts with who said them and when.',
  { query: z.string().describe('Words to look for: names, error text, file names, the subject of a decision.') },
  async ({ query: q }) => ({ content: [{ type: 'text', text: (await search(await earlier(), q)).text }] }),
  { annotations: { readOnlyHint: true } });
