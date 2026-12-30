// A stand-in for the `claude` command, used only by the tests. It speaks the same
// line-by-line JSON protocol the Agent SDK expects and plays a short scripted
// turn chosen by a keyword in the message (MOCKUP, ASK, PERMISSION, EDIT, PLAN,
// LIMIT, AUTH, SLOW, STEPS, HOLD). It also records which account it was started under.
import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline';
import { randomUUID } from 'node:crypto';

const args = process.argv.slice(2);
const log = line => { if (process.env.FAKE_CLAUDE_LOG) fs.appendFileSync(process.env.FAKE_CLAUDE_LOG, line + '\n'); };
// Its version, and `claude update` to the next one: kept in a file in the sandbox home, which a test removes after.
const VERSION_FILE = path.join(process.env.HOME || '', '.fake-claude-version');
const version = () => { try { return fs.readFileSync(VERSION_FILE, 'utf8').trim() || '2.1.322'; } catch { return '2.1.322'; } };
if (args[0] === '--version') { console.log(version() + ' (Claude Code)'); process.exit(0); }
if (args[0] === 'update') {
  log('update from ' + version());
  if (process.env.FAKE_CLAUDE_UPDATE === 'fail') { console.error('Error: could not write to the install folder'); process.exit(1); }
  const was = version(); fs.writeFileSync(VERSION_FILE, '2.1.400');
  console.log(`Current version: ${was}\nSuccessfully updated from ${was} to version 2.1.400`); process.exit(0);
}
// The models it offers, as its /model menu has them. 2.1.400 knows a new Opus, which the opus alias then stands for.
const models = () => {
  const opus = version() === '2.1.400' ? ['claude-opus-5-6', 'Opus 5.6'] : ['claude-opus-5-5', 'Opus 5.5'];
  return [
    { value: 'default', resolvedModel: opus[0], displayName: 'Default (recommended)', description: opus[1] + ' · Best for everyday, complex tasks' },
    { value: 'opus', resolvedModel: opus[0], displayName: opus[1], description: 'For complex work and everyday tasks' },
    { value: 'sonnet', resolvedModel: 'claude-sonnet-5-5', displayName: 'Sonnet 5.5', description: 'Most efficient for simpler tasks' },
    { value: 'fable', resolvedModel: 'claude-fable-5-2', displayName: 'Fable 5.2', description: 'For your toughest challenges' },
    { value: 'haiku', resolvedModel: 'claude-haiku-5-5', displayName: 'Haiku 5.5', description: 'Fastest for quick answers' },
    { value: 'claude-fable-5-1', resolvedModel: 'claude-fable-5-1', displayName: 'Fable 5.1', description: 'Most capable for your hardest tasks', overflow: true },
    { value: 'claude-opus-4-8', resolvedModel: 'claude-opus-4-8', displayName: 'Opus 4.8', description: 'Opus 4.8', overflow: true },
  ];
};
if (args[0] === 'agents') { console.log(fs.readFileSync(process.env.FAKE_CLAUDE_AGENTS, 'utf8')); process.exit(0); }
// `claude auth login`, as Workwood runs it for a profile: asks for a code; "good" signs in, into the config folder.
if (args[0] === 'auth' && args[1] === 'login') {
  const dir = process.env.CLAUDE_CONFIG_DIR || path.join(process.env.HOME, '.claude'), name = path.basename(dir);
  log(`auth login config=${name}`);
  process.stdout.write('Sign in: \x1b]8;;https://claude.example/oauth/authorize?code=true&state=s1\x07https://claude.example/oauth/authorize?code=true&state=s1\x1b]8;;\x07\r\n');
  process.stdout.write('Open the page and paste the code: ');
  for await (const line of readline.createInterface({ input: process.stdin })) {
    if (line.trim() !== 'good') { process.stdout.write('That code did not work.\r\n'); process.exit(1); }
    const id = path.join(dir, '.claude.json');
    if (!fs.existsSync(id)) fs.writeFileSync(id, JSON.stringify({ oauthAccount: { emailAddress: `${name}@example.com`, accountUuid: '55555555-5555-4555-8555-' + String(name.length).padStart(12, '0'), organizationName: 'Test' } }));
    fs.writeFileSync(path.join(dir, '.credentials.json'), JSON.stringify({ claudeAiOauth: { accessToken: 'tok-' + name, refreshToken: 'rt-' + name, expiresAt: Date.now() + 3600e3, subscriptionType: 'max' } }));
    process.stdout.write('Login successful.\r\n'); process.exit(0);
  }
  process.exit(1);
}
if (args[0] === 'auth') process.exit(1);

// the SDK passes options as --name=value; a person typing would use --name value
const arg = name => { const eq = args.find(a => a.startsWith(name + '=')); if (eq) return eq.slice(name.length + 1); const i = args.indexOf(name); return i >= 0 ? args[i + 1] : null; };
const home = process.env.HOME, configDir = process.env.CLAUDE_CONFIG_DIR || null;
const identity = JSON.parse(fs.readFileSync(configDir ? path.join(configDir, '.claude.json') : path.join(home, '.claude.json'), 'utf8')).oauthAccount;
const sessionId = arg('--resume') || randomUUID();
const cwd = process.cwd();
// Typed into directly (the terminal view): a tiny prompt that answers each line, so the tests can see a real terminal at work.
if (process.stdin.isTTY && !args.some(a => a.startsWith('--input-format'))) {
  const w = t => process.stdout.write(t), dims = () => `${process.stdout.columns}x${process.stdout.rows}`;
  const root = path.join(home, '.claude', 'projects'), mine = d => path.join(root, d, sessionId + '.jsonl');
  const file = (() => { try { const d = fs.readdirSync(root).find(x => fs.existsSync(mine(x))); if (d) return mine(d); } catch {} return mine(cwd.replace(/[^A-Za-z0-9]/g, '-')); })();
  const add = o => fs.appendFileSync(file, JSON.stringify({ cwd, sessionId, timestamp: new Date().toISOString(), gitBranch: 'main', isSidechain: false, ...o }) + '\n');
  log(`terminal account=${identity.emailAddress} config=${configDir ? path.basename(configDir) : 'global'} resume=${arg('--resume') || 'no'}`);
  w(`Fake Claude Code, resumed ${sessionId}, ${dims()}\r\n> `);
  process.stdout.on('resize', () => w(`[size ${dims()}]\r\n> `));
  for await (const line of readline.createInterface({ input: process.stdin })) {
    const said = line.trim();
    if (said === '/exit') process.exit(0);
    if (said === 'crash') process.exit(3);
    if (said) {
      add({ type: 'user', uuid: randomUUID(), message: { role: 'user', content: said } });
      add({ type: 'assistant', uuid: randomUUID(), message: { id: 'msg_' + randomUUID(), type: 'message', role: 'assistant', model: 'claude-test', content: [{ type: 'text', text: 'TERMINAL REPLY to ' + said }], usage: { input_tokens: 50000, output_tokens: 1000 } } });
      w(`you said: ${said}\r\n`);
    }
    w('> ');
  }
  process.exit(0);
}
const persist = !args.includes('--no-session-persistence');   // a one-off run (the handoff writer) is saved nowhere
let mcp = []; try { mcp = Object.keys(JSON.parse(arg('--mcp-config') || '{}').mcpServers || {}); } catch {}
// The model it answers with: the one asked for, as Claude Code does; "claude-test" when none was.
const RAN_ON = (arg('--model') || 'claude-test').replace(/\[1m\]$/, '');
log(`session account=${identity.emailAddress} config=${configDir ? path.basename(configDir) : 'global'} resume=${arg('--resume') || 'no'} model=${arg('--model') || 'default'} effort=${arg('--effort') || 'default'} mode=${arg('--permission-mode') || 'default'}${persist ? '' : ' persist=no'}${mcp.length ? ' mcp=' + mcp.join(',') : ''}`);
if (arg('--resume')) log(`folder ${sessionId} ${cwd}`);   // where a resumed session was started
let mode = arg('--permission-mode') || 'default';   // changed mid-session by set_permission_mode

const out = o => process.stdout.write(JSON.stringify(o) + '\n');
// The shared history lives under ~/.claude whichever account is in use, as Claudius arranges. A resumed session goes on in
// the file it has, wherever it is filed, as Claude Code does when it is resumed from another folder (a worktree).
const filedAt = () => { const root = path.join(home, '.claude', 'projects');
  try { for (const d of fs.readdirSync(root)) { const f = path.join(root, d, sessionId + '.jsonl'); if (fs.existsSync(f)) return f; } } catch {}
  return path.join(root, cwd.replace(/[^A-Za-z0-9]/g, '-'), sessionId + '.jsonl'); };
const transcript = arg('--resume') ? filedAt() : path.join(home, '.claude', 'projects', cwd.replace(/[^A-Za-z0-9]/g, '-'), sessionId + '.jsonl');
// what you write is saved with the mode it was written in, as Claude Code does
const record = o => { if (!persist) return; fs.mkdirSync(path.dirname(transcript), { recursive: true }); fs.appendFileSync(transcript, JSON.stringify({ cwd, sessionId, timestamp: new Date().toISOString(), gitBranch: 'main', isSidechain: false, ...(o.type === 'user' && typeof o.message?.content === 'string' ? { permissionMode: mode } : {}), ...o }) + '\n'); };
const say = content => {
  const message = { id: 'msg_' + randomUUID(), type: 'message', role: 'assistant', model: RAN_ON, content, usage: { input_tokens: 50000, output_tokens: 1000 } };
  out({ type: 'assistant', message, parent_tool_use_id: null, session_id: sessionId, uuid: randomUUID() });
  record({ type: 'assistant', uuid: randomUUID(), message });
};
const text = t => say([{ type: 'text', text: t }]);
const finish = (result, extra = {}) => {
  out({ type: 'result', subtype: 'success', is_error: false, duration_ms: 1200, duration_api_ms: 900, num_turns: 1, result, session_id: sessionId, total_cost_usd: 0,
    usage: { input_tokens: 50000, output_tokens: 1000 }, modelUsage: { 'claude-test': { contextWindow: 200000 } }, permission_denials: [], uuid: randomUUID(), queued_turn_count: extra.is_error ? 0 : inbox.length, ...(turnUuid ? { user_message_uuids: [turnUuid] } : {}), ...extra });
  if (inbox.length && !extra.is_error) { const next = inbox.shift(); setTimeout(() => turn(flat(next.message.content), next.message.content, next.uuid), 150); }
  else if (extra.is_error) setTimeout(() => process.exit(1), 20);
  else idle = setTimeout(() => process.exit(0), bgAlive ? 600000 : 400);   // a message handed over as the turn ends still runs; work in the background keeps it open
};
let idle = null;
const stepDone = (id, r = {}) => out({ type: 'user', message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: id, content: 'ok', ...r }] }, parent_tool_use_id: null, session_id: sessionId, uuid: randomUUID() });
let hung = false;   // HANG: it answers nothing more
let stopTask = null, bgAlive = false, waitedOn = null, onInterrupt = null;   // a step that can be moved to the background; a turn that outlives an interrupt
const sys = (subtype, o = {}) => out({ type: 'system', subtype, ...o, session_id: sessionId, uuid: randomUUID() });
// a turn Claude Code starts by itself when background work moves on: the note it saves for the agent, then a reply
// (asked first, as Claude Code does, whether the hook on prompts lets it: refused, nothing is saved and no turn runs)
let promptHook = null;
const notice = async (inner, reply) => {
  if (reply && promptHook) {
    const request_id = randomUUID(), said = await new Promise(resolve => { waiting.set(request_id, resolve);
      out({ type: 'control_request', request_id, request: { subtype: 'hook_callback', callback_id: promptHook, input: { hook_event_name: 'UserPromptSubmit', session_id: sessionId, cwd, prompt: `<task-notification>\n${inner}\n</task-notification>` } } }); });
    if (said.decision === 'block') {
      log('wake refused');
      sys('init', { cwd, tools: [], mcp_servers: [], model: RAN_ON, permissionMode: mode, slash_commands: [], apiKeySource: 'none', output_style: 'default' });
      out({ type: 'result', subtype: 'success', is_error: false, duration_ms: 1, duration_api_ms: 0, num_turns: 0, result: 'UserPromptSubmit operation blocked by hook', session_id: sessionId, total_cost_usd: 0, usage: {}, modelUsage: {},
        permission_denials: [], uuid: randomUUID(), origin: { kind: 'task-notification' } });
      return;
    }
  }
  record({ type: 'user', uuid: randomUUID(), message: { role: 'user', content: `<task-notification>\n${inner}\n</task-notification>` }, origin: { kind: 'task-notification' } });
  if (!reply) return;
  sys('init', { cwd, tools: [], mcp_servers: [], model: RAN_ON, permissionMode: mode, slash_commands: [], apiKeySource: 'none', output_style: 'default' });
  text(reply);
  out({ type: 'result', subtype: 'success', is_error: false, duration_ms: 300, duration_api_ms: 200, num_turns: 1, result: reply, session_id: sessionId, total_cost_usd: 0,
    usage: { input_tokens: 50000, output_tokens: 100 }, modelUsage: {}, permission_denials: [], uuid: randomUUID(), queued_turn_count: 0 });
};
const result = (id, content, extra) => { const r = { type: 'user', uuid: randomUUID(), message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: id, content }] } };
  record({ ...r, ...(extra ? { toolUseResult: extra } : {}) }); out({ ...r, parent_tool_use_id: null, session_id: sessionId, ...(extra ? { tool_use_result: extra } : {}) }); };
const flat = c => typeof c === 'string' ? c : c.map(b => b.text || '').join('');

const waiting = new Map(); // request id -> resolve
const inbox = []; let hear = null;   // messages that arrive while a turn runs: handed to a turn that listens, or run as turns of their own
const ask = (toolName, input, suggestions = []) => new Promise(resolve => {
  const toolUseId = 'toolu_' + randomUUID().slice(0, 8), requestId = randomUUID();
  say([{ type: 'tool_use', id: toolUseId, name: toolName, input }]);
  // a question's answer comes back as its tool result, as Claude Code sends and saves it: the answers in toolUseResult,
  // and said in the text; declined, an error with the reason
  waiting.set(requestId, toolName !== 'AskUserQuestion' ? resolve : r => {
    const answers = r.behavior === 'allow' ? r.updatedInput?.answers || {} : null;
    const notes = r.updatedInput?.annotations || {}, result = answers ? { questions: input.questions, answers, ...(r.updatedInput?.annotations ? { annotations: notes } : {}) } : null;
    const content = answers ? `User has answered your questions: ${Object.entries(answers).map(([q, a]) => `"${q}"="${a}"${notes[q]?.notes ? ` notes: ${notes[q].notes}` : ''}`).join(', ')}. You can now continue with the user's answers in mind.` : r.message;
    const message = { role: 'user', content: [{ type: 'tool_result', tool_use_id: toolUseId, content, ...(answers ? {} : { is_error: true }) }] };
    out({ type: 'user', message, parent_tool_use_id: null, session_id: sessionId, uuid: randomUUID(), ...(answers ? { tool_use_result: result } : {}) });
    record({ type: 'user', uuid: randomUUID(), message, ...(answers ? { toolUseResult: result } : {}) });
    resolve(r);
  });
  out({ type: 'control_request', request_id: requestId, request: { subtype: 'can_use_tool', tool_name: toolName, input, tool_use_id: toolUseId, permission_suggestions: suggestions } });
});

// a helper asks to use a tool: its step is already told, only the permission is asked
const subAsk = (toolUseId, toolName, input) => new Promise(resolve => { const requestId = randomUUID(); waiting.set(requestId, resolve);
  out({ type: 'control_request', request_id: requestId, request: { subtype: 'can_use_tool', tool_name: toolName, input, tool_use_id: toolUseId, permission_suggestions: [] } }); });
// a tool the app itself gives (Workwood's): asked over the same line, answered by the app
let mcpN = 0;
const mcpCall = (method, params) => new Promise(resolve => { const requestId = randomUUID(); waiting.set(requestId, r => resolve(r.mcp_response || r));
  out({ type: 'control_request', request_id: requestId, request: { subtype: 'mcp_message', server_name: 'workwood', message: { jsonrpc: '2.0', id: ++mcpN, method, params } } }); });
let modeChanged = null, turnUuid = null;
// Claude Code asked mid-session after a turn whose tools auto mode judged reports a smaller window than the model's (400k
// for Opus 5.5): a prompt naming JUDGED_WINDOW makes the next readings say 100k, while the turn's usage still says 200k.
let judged = false;   // the client's uuid of the message this turn answers, echoed on its result
async function turn(prompt, said = prompt, uuid) {
  if (prompt.includes('JUDGED_WINDOW')) judged = true;
  turnUuid = uuid || null;
  record({ type: 'session-owner', accountUuid: identity.accountUuid });
  if (/\bMODEWAIT\b/.test(prompt)) {  // works until the mode is changed (or 5 s), then says which mode it is in
    record({ type: 'user', uuid: turnUuid || randomUUID(), message: { role: 'user', content: said } });
    say([{ type: 'tool_use', id: 'toolu_mw', name: 'Bash', input: { command: 'make slowly', description: 'Build slowly' } }]);
    await new Promise(r => { modeChanged = r; setTimeout(r, 5000); }); modeChanged = null; stepDone('toolu_mw');
    text('Mode now: ' + mode);
    return finish('ok');
  }
  if (/\bLISTEN\b/.test(prompt)) {     // works on something long, and takes what you write meanwhile into the same turn
    record({ type: 'user', uuid: turnUuid || randomUUID(), message: { role: 'user', content: said } });
    say([{ type: 'tool_use', id: 'toolu_long', name: 'Bash', input: { command: 'make everything', description: 'Build everything' } }]);
    await new Promise(r => setTimeout(r, 2500)); stepDone('toolu_long');   // time to write to it before the step ends, on a busy computer too
    const m = inbox.shift() || await new Promise(r => { hear = r; });
    record({ type: 'user', uuid: randomUUID(), message: { role: 'user', content: m.message.content } });
    text('Heard mid-turn: ' + flat(m.message.content));
    return finish('ok', { user_message_uuids: [m.uuid] });
  }
  if (/\bCHATTER\b/.test(prompt)) {    // a long reply, then a step, then three short replies with steps between: time to scroll up and be told of them
    // (TALL: the first of them is short and the next one long and a while later, so the thread grows after you went to look)
    record({ type: 'user', uuid: turnUuid || randomUUID(), message: { role: 'user', content: said } });
    const wait = ms => new Promise(r => setTimeout(r, ms));
    text(Array.from({ length: 40 }, (_, i) => `Chatter opening, paragraph ${i + 1}.`).join('\n\n'));
    await wait(1500);
    say([{ type: 'tool_use', id: 'toolu_chat', name: 'Bash', input: { command: 'make notes', description: 'Make notes' } }]);
    await wait(900); stepDone('toolu_chat');
    for (const n of [1, 2, 3]) {   // replies with a step between them: text that runs on is one reply
      await wait(/TALL/.test(prompt) ? 1500 : 250); text(/TALL/.test(prompt) ? Array.from({ length: n === 1 ? 2 : 60 }, (_, i) => `Tall reply ${n}, paragraph ${i + 1}.`).join('\n\n') : `Chatter reply ${n}.`);
      if (n < 3) { say([{ type: 'tool_use', id: 'toolu_chat' + n, name: 'Bash', input: { command: 'make more notes', description: 'Make more notes' } }]); await wait(150); stepDone('toolu_chat' + n); }
    }
    await wait(1200);
    return finish('ok');
  }
  if (/\bSTEPS\b/.test(prompt)) {      // one slow step: what you write meanwhile waits for its end, unless the step is moved to the background
    record({ type: 'user', uuid: turnUuid || randomUUID(), message: { role: 'user', content: said } });
    say([{ type: 'tool_use', id: 'toolu_slow', name: 'Bash', input: { command: 'make slowly', description: 'Build slowly' } }]);
    sys('task_started', { task_id: 'task_slow', tool_use_id: 'toolu_slow', description: 'Build slowly', task_type: 'local_bash' });
    const moved = await new Promise(r => { const t = setTimeout(() => { waitedOn = null; r(false); }, 4000); waitedOn = { tool: 'toolu_slow', move: () => { clearTimeout(t); waitedOn = null; r(true); } }; });
    if (!moved) {
      stepDone('toolu_slow'); sys('task_notification', { task_id: 'task_slow', tool_use_id: 'toolu_slow', status: 'completed', output_file: '', summary: 'Build slowly' });
      text('Steps done.');
      return finish('ok');
    }
    // in the background: the step returns at once, the turn goes on with what you wrote, and the build ends a moment later
    bgAlive = true;
    sys('task_updated', { task_id: 'task_slow', patch: { is_backgrounded: true } });
    sys('background_tasks_changed', { tasks: [{ task_id: 'task_slow', task_type: 'local_bash', description: 'Build slowly' }] });
    result('toolu_slow', 'Command was moved to the background with ID: task_slow. You will be notified when it completes.', { stdout: '', stderr: '', interrupted: false, backgroundTaskId: 'task_slow' });
    // a message sent with it comes right behind; moved by itself, the agent carries on alone
    const m = inbox.shift() || await Promise.race([new Promise(r => { hear = r; }), new Promise(r => setTimeout(() => { hear = null; r(null); }, 400))]);
    if (m) {
      record({ type: 'user', uuid: randomUUID(), message: { role: 'user', content: m.message.content } });
      text('Echo: ' + flat(m.message.content));
      finish('ok', { user_message_uuids: [m.uuid] });
    } else { say([{ type: 'tool_use', id: 'toolu_next', name: 'Read', input: { file_path: path.join(cwd, 'README.md') } }]); stepDone('toolu_next'); text('Carried on while it builds.'); finish('ok'); }
    setTimeout(() => {
      bgAlive = false;
      sys('task_notification', { task_id: 'task_slow', tool_use_id: 'toolu_slow', status: 'completed', output_file: '', summary: 'Background command "Build slowly" completed (exit code 0)' });
      sys('background_tasks_changed', { tasks: [] });
    }, 800);
    return;
  }
  if (/\bBGHOLD\b/.test(prompt)) {     // a server in the background, then a long step: stopping the turn cuts the step, the server runs on
    record({ type: 'user', uuid: turnUuid || randomUUID(), message: { role: 'user', content: said } });
    const dir = path.join(home, '.tasks', sessionId); fs.mkdirSync(dir, { recursive: true });
    const devOut = path.join(dir, 'task_bh.output'); fs.writeFileSync(devOut, 'ready\n');
    bgAlive = true;
    say([{ type: 'tool_use', id: 'toolu_bh', name: 'Bash', input: { command: 'npm run dev', description: 'Start the dev server', run_in_background: true } }]);
    sys('task_started', { task_id: 'task_bh', tool_use_id: 'toolu_bh', description: 'Start the dev server', task_type: 'local_bash', is_backgrounded: true });
    sys('background_tasks_changed', { tasks: [{ task_id: 'task_bh', task_type: 'local_bash', description: 'Start the dev server' }] });
    result('toolu_bh', `Command running in background with ID: task_bh. Output is being written to: ${devOut}.`, { stdout: '', stderr: '', interrupted: false, backgroundTaskId: 'task_bh' });
    const wOut = path.join(dir, 'task_bw.output'); fs.writeFileSync(wOut, 'watching\n');
    say([{ type: 'tool_use', id: 'toolu_bw', name: 'Bash', input: { command: 'npm test -- --watch', description: 'Watch the tests', run_in_background: true } }]);
    sys('task_started', { task_id: 'task_bw', tool_use_id: 'toolu_bw', description: 'Watch the tests', task_type: 'local_bash', is_backgrounded: true });
    const tasks = { task_bh: ['toolu_bh', 'Start the dev server', devOut], task_bw: ['toolu_bw', 'Watch the tests', wOut] }, left = new Set(Object.keys(tasks));
    const changed = () => sys('background_tasks_changed', { tasks: [...left].map(id => ({ task_id: id, task_type: 'local_bash', description: tasks[id][1] })) });
    changed();
    result('toolu_bw', `Command running in background with ID: task_bw. Output is being written to: ${wOut}.`, { stdout: '', stderr: '', interrupted: false, backgroundTaskId: 'task_bw' });
    stopTask = id => {
      if (!left.delete(id)) return;
      bgAlive = left.size > 0;
      sys('task_notification', { task_id: id, tool_use_id: tasks[id][0], status: 'stopped', output_file: tasks[id][2], summary: `Background command "${tasks[id][1]}" was stopped` });
      changed();
    };
    say([{ type: 'tool_use', id: 'toolu_bhfg', name: 'Bash', input: { command: 'make all', description: 'Build it all' } }]);
    const cut = await new Promise(r => { const t = setTimeout(() => { onInterrupt = null; r(false); }, 8000); onInterrupt = () => { clearTimeout(t); onInterrupt = null; r(true); }; });
    if (!cut) { stepDone('toolu_bhfg'); text('Held to the end.'); return finish('ok'); }
    out({ type: 'user', message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: 'toolu_bhfg', is_error: true, content: "The user doesn't want to proceed with this tool use. The tool use was rejected." }] }, parent_tool_use_id: null, session_id: sessionId, uuid: randomUUID() });
    out({ type: 'result', subtype: 'error_during_execution', is_error: true, duration_ms: 500, num_turns: 1, session_id: sessionId, result: '', errors: [], usage: {}, modelUsage: {}, permission_denials: [], uuid: randomUUID(), queued_turn_count: 0 });
    idle = setTimeout(() => process.exit(0), 600000);   // as Claude Code does, the server goes on after the interrupt
    return;
  }
  if (/\bHOLD\b/.test(prompt)) {       // a long step (4 seconds, or `HOLD 60s`) that is no task: it can only be cut short, and Claude Code stays open for what comes next
    record({ type: 'user', uuid: turnUuid || randomUUID(), message: { role: 'user', content: said } });
    say([{ type: 'tool_use', id: 'toolu_hold', name: 'Bash', input: { command: 'make all', description: 'Build it all' } }]);
    const cut = await new Promise(r => { const t = setTimeout(() => { onInterrupt = null; r(false); }, (/\bHOLD (\d+)s\b/.exec(prompt)?.[1] || 4) * 1000); onInterrupt = () => { clearTimeout(t); onInterrupt = null; r(true); }; });
    if (!cut) { stepDone('toolu_hold'); text('Held to the end.'); return finish('ok'); }
    const rejected = { role: 'user', content: [{ type: 'tool_result', tool_use_id: 'toolu_hold', is_error: true, content: "The user doesn't want to proceed with this tool use. The tool use was rejected." }] };
    out({ type: 'user', message: rejected, parent_tool_use_id: null, session_id: sessionId, uuid: randomUUID() }); record({ type: 'user', uuid: randomUUID(), message: rejected });
    out({ type: 'user', message: { role: 'user', content: [{ type: 'text', text: '[Request interrupted by user for tool use]' }] }, parent_tool_use_id: null, session_id: sessionId, uuid: randomUUID() });
    out({ type: 'result', subtype: 'error_during_execution', is_error: true, duration_ms: 500, num_turns: 1, session_id: sessionId, result: '', errors: [], usage: {}, modelUsage: {}, permission_denials: [], uuid: randomUUID(), queued_turn_count: inbox.length });
    if (inbox.length) { const next = inbox.shift(); setTimeout(() => turn(flat(next.message.content), next.message.content, next.uuid), 0); }
    else idle = setTimeout(() => process.exit(0), 3000);
    return;
  }
  if (/\bFINDWORDS\b/.test(prompt)) {   // words to find: one across a bold, one also in a command's output
    record({ type: 'user', uuid: turnUuid || randomUUID(), message: { role: 'user', content: said } });
    text('The client opens one **web**socket and never reopens it.');
    say([{ type: 'tool_use', id: 'toolu_load', name: 'Bash', input: { command: 'npm run load', description: 'Load the server' } }]);
    const res = { type: 'user', uuid: randomUUID(), message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: 'toolu_load', content: 'read ECONNRESET at TCP.onStreamRead\nlost 14 of 20000 messages' }] } };
    record(res); out({ ...res, parent_tool_use_id: null, session_id: sessionId });
    text('Under load the server cuts the connection with ECONNRESET.');
    return finish('ok');
  }
  if (/\bCOMMANDS\b/.test(prompt)) {   // a command that works, one that fails, then one that runs until you stop it on its own
    record({ type: 'user', uuid: turnUuid || randomUUID(), message: { role: 'user', content: said } });
    say([{ type: 'tool_use', id: 'toolu_ok', name: 'Bash', input: { command: 'npm ci', description: 'Install what it needs' } }]);
    stepDone('toolu_ok', { content: 'added 3 packages' });
    say([{ type: 'tool_use', id: 'toolu_fail', name: 'Bash', input: { command: 'node --test tests/ 2>&1 | grep "<fail>"', description: 'Run the tests' } }]);
    await new Promise(r => setTimeout(r, 300));
    const failed = { type: 'user', uuid: randomUUID(), message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: 'toolu_fail', is_error: true,
      content: 'Exit code 1\n' + Array.from({ length: 20 }, (_, i) => `line ${i + 1}`).join('\n') + '\nfail 2' }] } };
    record(failed); out({ ...failed, parent_tool_use_id: null, session_id: sessionId });
    say([{ type: 'tool_use', id: 'toolu_serve', name: 'Bash', input: { command: 'make serve', description: 'Serve the site', timeout: 600000 } }]);
    out({ type: 'system', subtype: 'task_started', task_id: 'task_serve', tool_use_id: 'toolu_serve', description: 'Serve the site', is_backgrounded: false, session_id: sessionId, uuid: randomUUID() });
    await new Promise(r => { stopTask = r; });
    out({ type: 'system', subtype: 'task_notification', task_id: 'task_serve', tool_use_id: 'toolu_serve', status: 'stopped', output_file: '', summary: '', session_id: sessionId, uuid: randomUUID() });
    stepDone('toolu_serve', { is_error: true, content: 'Exit code 143\nTerminated' });
    text('Commands done.');
    return finish('ok');
  }
  if (/\bCHAPTERS\b/.test(prompt)) {   // a long reply, then chapters of steps, each with a few words before it, taller together than the window
    record({ type: 'user', uuid: turnUuid || randomUUID(), message: { role: 'user', content: said } });
    const wait = ms => new Promise(r => setTimeout(r, ms));
    text(Array.from({ length: 40 }, (_, i) => `The plan, paragraph ${i + 1}.`).join('\n\n'));
    await wait(1200);
    say([{ type: 'tool_use', id: 'toolu_c0', name: 'Bash', input: { command: 'make ready', description: 'Get ready' } }]); stepDone('toolu_c0');   // text that runs on is one reply
    for (let c = 1; c <= 4; c++) {
      text(`Chapter ${c} begins.`); await wait(400);
      for (let i = 1; i <= 14; i++) { const id = `toolu_c${c}_${i}`; say([{ type: 'tool_use', id, name: i % 2 ? 'Bash' : 'Read', input: i % 2 ? { command: 'make ' + id, description: `Part ${c}.${i}` } : { file_path: path.join(cwd, id + '.md') } }]); stepDone(id); }
      await wait(500);
    }
    return finish('ok');
  }
  if (/\bMANYSTEPS\b/.test(prompt)) {   // tests in the background, then a stretch of many quick steps, one that fails, and one that runs until you stop it
    record({ type: 'user', uuid: turnUuid || randomUUID(), message: { role: 'user', content: said } });
    const pause = ms => new Promise(r => setTimeout(r, ms)), bash = (id, description, more = {}) => say([{ type: 'tool_use', id, name: 'Bash', input: { command: 'make ' + id, description, ...more } }]);
    text('First the tests, in the background.');
    bash('toolu_all', 'Run the whole suite', { run_in_background: true });
    sys('task_started', { task_id: 'task_all', tool_use_id: 'toolu_all', description: 'Run the whole suite', task_type: 'local_bash', is_backgrounded: true });
    sys('background_tasks_changed', { tasks: [{ task_id: 'task_all', task_type: 'local_bash', description: 'Run the whole suite' }] });
    result('toolu_all', 'Command running in background with ID: task_all.', { stdout: '', stderr: '', interrupted: false, backgroundTaskId: 'task_all' });
    await pause(1200);
    text('Now every view.');
    for (let i = 1; i <= 6; i++) { say([{ type: 'tool_use', id: 'toolu_v' + i, name: 'Read', input: { file_path: path.join(cwd, `view-${i}.md`) } }]); stepDone('toolu_v' + i); }
    bash('toolu_con', 'Check the contrast'); stepDone('toolu_con', { is_error: true, content: 'Exit code 1\ncontrast 3.9, needs 4.5' });
    for (let i = 1; i <= 4; i++) { bash('toolu_p' + i, 'Picture view ' + i); stepDone('toolu_p' + i); }
    bash('toolu_long', 'Open every page'); sys('task_started', { task_id: 'task_long', tool_use_id: 'toolu_long', description: 'Open every page', task_type: 'local_bash', is_backgrounded: false });
    await new Promise(r => { stopTask = r; });
    sys('task_notification', { task_id: 'task_long', tool_use_id: 'toolu_long', status: 'stopped', output_file: '', summary: '' });
    stepDone('toolu_long', { is_error: true, content: 'Exit code 143\nTerminated' });
    await pause(1500);
    sys('task_notification', { task_id: 'task_all', tool_use_id: 'toolu_all', status: 'completed', output_file: '', summary: 'Background command "Run the whole suite" completed (exit code 0)' });
    sys('background_tasks_changed', { tasks: [] });
    text('Every view is checked.'); return finish('ok');
  }
  if (/\bCHAIN\b/.test(prompt)) {   // a chained command, really run as Claude Code's shell runs it: CHAIN <folder>; `npm <words>` there goes on once a file of that name holds its exit code
    record({ type: 'user', uuid: turnUuid || randomUUID(), message: { role: 'user', content: said } });
    const gates = /CHAIN (\S+)/.exec(prompt)[1], bin = path.join(gates, 'bin'); fs.mkdirSync(bin, { recursive: true }); fs.writeFileSync(path.join(gates, 'app.css'), 'a\n');
    fs.writeFileSync(path.join(bin, 'npm'), `#!/bin/sh\nwhile [ ! -e "${gates}/$*" ]; do sleep 0.05; done\necho "npm $* said this"\nexit $(cat "${gates}/$*")\n`, { mode: 0o755 });
    const command = `cd ${gates} && sed -i 's/a/b/' app.css && npm test && npm run build && npm run publish`;
    const { spawn } = await import('node:child_process');
    say([{ type: 'tool_use', id: 'toolu_chain', name: 'Bash', input: { command } }]);
    sys('task_started', { task_id: 'task_chain', tool_use_id: 'toolu_chain', description: command, task_type: 'local_bash', is_backgrounded: false });
    const got = await new Promise(r => { let t = ''; const sh = spawn('/bin/bash', ['-c', `true && eval '${command.replace(/'/g, `'\\''`)}' < /dev/null`], { cwd, env: { ...process.env, PATH: bin + ':' + process.env.PATH } });
      sh.stdout.on('data', d => { t += d; }); sh.on('close', code => r({ code, t })); });
    stepDone('toolu_chain', got.code ? { is_error: true, content: `Exit code ${got.code}\n${got.t}` } : { content: got.t });
    text('Chain done.'); return finish('ok');
  }
  if (/^TOOL /.test(prompt)) {   // calls one of Workwood's own tools for real, and answers with what it said: TOOL <name> <its input as JSON>
    const [, name, args] = /^TOOL (\w+) ?([^]*)$/.exec(prompt), { thenWait = 0, ...input } = JSON.parse(args || '{}');   // thenWait: how long it works on after the tool, in ms
    record({ type: 'user', uuid: turnUuid || randomUUID(), message: { role: 'user', content: said } });
    say([{ type: 'tool_use', id: 'toolu_ww', name: 'mcp__workwood__' + name, input }]);
    await mcpCall('initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'fake', version: '1' } });
    const r = await mcpCall('tools/call', { name, arguments: input });
    result('toolu_ww', r.result?.content || JSON.stringify(r)); text((r.result?.isError ? 'ERR ' : '') + (r.result?.content?.[0]?.text || JSON.stringify(r)));
    if (thenWait) await new Promise(r => setTimeout(r, thenWait));
    return finish('ok');
  }
  if (/\bPLANS\b/.test(prompt)) {   // plans two sessions with Workwood's own tool, for real: the call goes to the service and back
    record({ type: 'user', uuid: turnUuid || randomUUID(), message: { role: 'user', content: said } });
    const input = { sessions: [{ title: 'Gift wrapping', message: 'Add gift wrapping to checkout.', why: 'Asked for twice', worktree: 'gift wrap' }, { title: 'Launch banner', message: 'Add a banner for the launch.', when: 'later', project: 'beta', after: 'Gift wrapping' }] };
    say([{ type: 'tool_use', id: 'toolu_plan', name: 'mcp__workwood__plan_sessions', input }]);
    await mcpCall('initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'fake', version: '1' } });
    const r = await mcpCall('tools/call', { name: 'plan_sessions', arguments: input });
    result('toolu_plan', r.result?.content || JSON.stringify(r)); text('Both are planned.');
    return finish('ok');
  }
  if (/\bBACKGROUND\b/.test(prompt)) {   // an agent with steps of its own, then a dev server and a monitor left running after the turn
    record({ type: 'user', uuid: turnUuid || randomUUID(), message: { role: 'user', content: said } });
    const dir = path.join(home, '.tasks', sessionId); fs.mkdirSync(dir, { recursive: true });
    say([{ type: 'tool_use', id: 'toolu_fg', name: 'Agent', input: { description: 'Map the code', subagent_type: 'Explore', prompt: 'Find the readme.' } }]);
    sys('task_started', { task_id: 'task_fg', tool_use_id: 'toolu_fg', description: 'Map the code', task_type: 'local_agent', subagent_type: 'Explore', is_backgrounded: false });
    out({ type: 'assistant', message: { id: 'msg_s', type: 'message', role: 'assistant', model: 'claude-test', content: [{ type: 'tool_use', id: 'toolu_s1', name: 'Read', input: { file_path: path.join(cwd, 'README.md') } }] }, parent_tool_use_id: 'toolu_fg', session_id: sessionId, uuid: randomUUID() });
    out({ type: 'user', message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: 'toolu_s1', content: 'readme' }] }, parent_tool_use_id: 'toolu_fg', session_id: sessionId, uuid: randomUUID() });
    sys('task_progress', { task_id: 'task_fg', tool_use_id: 'toolu_fg', description: 'Reading README.md', usage: { total_tokens: 21000, tool_uses: 1, duration_ms: 300 } });
    await new Promise(r => setTimeout(r, 200));
    result('toolu_fg', [{ type: 'text', text: 'Found it in README.md.\nIt has a title and one line.\nagentId: a1 (internal)' }], { totalTokens: 22000, totalToolUseCount: 1 });
    sys('task_notification', { task_id: 'task_fg', tool_use_id: 'toolu_fg', status: 'completed', output_file: '', summary: 'Found it in README.md.' });
    bgAlive = true;
    const devOut = path.join(dir, 'task_dev.output'); fs.writeFileSync(devOut, 'starting\nready on http://localhost:4310\n');
    say([{ type: 'tool_use', id: 'toolu_dev', name: 'Bash', input: { command: 'npm run dev', description: 'Start the dev server', run_in_background: true } }]);
    sys('background_tasks_changed', { tasks: [{ task_id: 'task_dev', task_type: 'local_bash', description: 'Start the dev server' }] });
    sys('task_started', { task_id: 'task_dev', tool_use_id: 'toolu_dev', description: 'Start the dev server', task_type: 'local_bash', is_backgrounded: true });
    result('toolu_dev', `Command running in background with ID: task_dev. Output is being written to: ${devOut}. You will be notified when it completes.`, { stdout: '', stderr: '', interrupted: false, backgroundTaskId: 'task_dev' });
    fs.writeFileSync(path.join(dir, 'task_mon.output'), '');
    say([{ type: 'tool_use', id: 'toolu_mon', name: 'Monitor', input: { description: 'Watch the tests', command: 'tail -f test.log', timeout_ms: 600000 } }]);
    sys('task_started', { task_id: 'task_mon', tool_use_id: 'toolu_mon', description: 'Watch the tests', task_type: 'local_bash', is_backgrounded: true });
    sys('background_tasks_changed', { tasks: [{ task_id: 'task_dev', task_type: 'local_bash', description: 'Start the dev server' }, { task_id: 'task_mon', task_type: 'local_bash', description: 'Watch the tests' }] });
    result('toolu_mon', 'Monitor started (task task_mon, expires in 600s unless the source ends first). You will be notified on each event.', { taskId: 'task_mon', timeoutMs: 600000, persistent: false });
    text('Started.');
    finish('ok');
    // later: the monitor sees a line, the dev server fails, and the monitor runs until it is stopped
    stopTask = id => {
      if (id !== 'task_mon') return;
      bgAlive = false;
      sys('task_notification', { task_id: 'task_mon', tool_use_id: 'toolu_mon', status: 'stopped', output_file: path.join(dir, 'task_mon.output'), summary: 'Monitor "Watch the tests" stopped' });
      sys('background_tasks_changed', { tasks: [] });
      notice('<task-id>task_mon</task-id>\n<tool-use-id>toolu_mon</tool-use-id>\n<status>killed</status>\n<summary>Monitor "Watch the tests" stopped</summary>');
    };
    setTimeout(() => {
      fs.appendFileSync(path.join(dir, 'task_mon.output'), 'FAIL parser test\n');
      notice('<task-id>task_mon</task-id>\n<summary>Monitor event: "Watch the tests"</summary>\n<event>FAIL parser test</event>', 'Saw a failing test.');
    }, 900);
    setTimeout(() => {
      fs.appendFileSync(devOut, 'Error: port in use\n');
      sys('task_notification', { task_id: 'task_dev', tool_use_id: 'toolu_dev', status: 'failed', output_file: devOut, summary: 'Background command "Start the dev server" failed with exit code 1' });
      sys('background_tasks_changed', { tasks: [{ task_id: 'task_mon', task_type: 'local_bash', description: 'Watch the tests' }] });
      notice(`<task-id>task_dev</task-id>\n<tool-use-id>toolu_dev</tool-use-id>\n<output-file>${devOut}</output-file>\n<status>failed</status>\n<summary>Background command "Start the dev server" failed with exit code 1</summary>`, 'The dev server stopped: the port is in use.');
    }, 5000);   // long enough for a test on a busy computer to open the tray and its row first
    return;
  }
  if (/\bHELPERS\b/.test(prompt)) {   // three helpers at once, one asking to run a command; then a script and a test watcher left running
    record({ type: 'user', uuid: turnUuid || randomUUID(), message: { role: 'user', content: said } });
    const wait = ms => new Promise(r => setTimeout(r, ms)), dir = path.join(home, '.tasks', sessionId), subs = path.join(transcript.replace(/\.jsonl$/, ''), 'subagents');
    fs.mkdirSync(dir, { recursive: true }); fs.mkdirSync(subs, { recursive: true });
    const H = [['toolu_h1', 'Measure on a slow phone', 'claude-sonnet-5-6', 'Open the product grid as a slow phone would.\nSay how long it takes until the first photo shows.'], ['toolu_h2', 'Look for slow code', 'claude-opus-5-6', 'Find what does more work than it must.'], ['toolu_h3', 'Check the photo sizes', 'claude-haiku-5-5', 'List every photo with its size.']];
    const sub = (h, type, message) => { const [id, , model] = H[h], m = type === 'assistant' ? { id: 'msg_' + randomUUID(), type: 'message', role: 'assistant', model, ...message } : { role: 'user', ...message };
      fs.appendFileSync(path.join(subs, `agent-a${h + 1}.jsonl`), JSON.stringify({ type, isSidechain: true, agentId: 'a' + (h + 1), timestamp: new Date().toISOString(), message: m }) + '\n');
      if (m.content[0]?.name !== 'SubagentHandback' && typeof m.content !== 'string') out({ type, message: m, parent_tool_use_id: id, session_id: sessionId, uuid: randomUUID() }); };
    const step = (h, k, name, input) => sub(h, 'assistant', { content: [{ type: 'tool_use', id: `toolu_h${h + 1}s${k}`, name, input }] }), over = (h, k, text = 'ok') => sub(h, 'user', { content: [{ type: 'tool_result', tool_use_id: `toolu_h${h + 1}s${k}`, content: text }] });
    const end = (h, report, tokens, count) => { const [id, name] = H[h]; sub(h, 'assistant', { content: [{ type: 'tool_use', id: `toolu_back${h}`, name: 'SubagentHandback', input: { message: report } }] });
      result(id, [{ type: 'text', text: report }], { agentId: 'a' + (h + 1), totalTokens: tokens, totalToolUseCount: count }); sys('task_notification', { task_id: 'a' + (h + 1), tool_use_id: id, status: 'completed', output_file: '', summary: name }); };
    say([{ type: 'text', text: "I'll look at it from three sides at once." }]);
    say(H.map(([id, name, , ask]) => ({ type: 'tool_use', id, name: 'Agent', input: { description: name, subagent_type: 'Explore', prompt: ask } })));
    H.forEach(([id, name, model, ask], h) => { fs.writeFileSync(path.join(subs, `agent-a${h + 1}.meta.json`), JSON.stringify({ agentType: 'Explore', description: name, toolUseId: id, model, finished: true })); sub(h, 'user', { content: ask });
      sys('task_started', { task_id: 'a' + (h + 1), tool_use_id: id, description: name, task_type: 'local_agent', subagent_type: 'Explore', is_backgrounded: false }); });
    step(0, 1, 'Read', { file_path: path.join(cwd, 'package.json') }); step(1, 1, 'Grep', { pattern: 'ProductGrid' }); step(2, 1, 'Glob', { pattern: 'photos/**' });
    await wait(500); over(2, 1); step(2, 2, 'Bash', { command: 'du -a photos', description: 'a list of their sizes' });
    await wait(400); over(0, 1); over(1, 1); step(1, 2, 'Read', { file_path: path.join(cwd, 'Grid.tsx') });
    await wait(300); over(2, 2); end(2, '212 photos are four times larger than shown.\n\nTogether they are **410 MB**. At the right size they would be about 38 MB.', 12000, 2);
    step(0, 2, 'Bash', { command: 'npx lighthouse http://localhost:5173/products', description: 'a speed check' });
    await subAsk('toolu_h1s2', 'Bash', { command: 'npx lighthouse http://localhost:5173/products', description: 'Measure the page' });
    over(1, 2); step(1, 3, 'Read', { file_path: path.join(cwd, 'Filters.tsx') }); await wait(/\bSLOWLY\b/.test(prompt) ? 2500 : 300);
    over(1, 3); end(1, 'Every filter change draws all 240 cards again.', 63000, 3); over(0, 2); end(0, '3.8 seconds until the first photo.\n\nPhotos are 2.9 of it.', 41000, 2);
    bgAlive = true;
    const shr = path.join(dir, 'task_shr.output'), all = () => [['task_shr', 'Shrink the photos'], ['task_tw', 'Watch the tests']].filter(([id]) => left.has(id)).map(([task_id, description]) => ({ task_id, task_type: 'local_bash', description })), left = new Set(['task_shr', 'task_tw']);
    fs.writeFileSync(shr, 'bowl-1.jpg 1.4 MB\n53 of 212 photos\n');
    say([{ type: 'tool_use', id: 'toolu_shr', name: 'Bash', input: { command: 'node scripts/shrink.mjs photos/', description: 'Shrink the photos', run_in_background: true } }]);
    sys('task_started', { task_id: 'task_shr', tool_use_id: 'toolu_shr', description: 'Shrink the photos', task_type: 'local_bash', is_backgrounded: true });
    result('toolu_shr', `Command running in background with ID: task_shr. Output is being written to: ${shr}.`, { stdout: '', stderr: '', interrupted: false, backgroundTaskId: 'task_shr' });
    say([{ type: 'tool_use', id: 'toolu_tw', name: 'Monitor', input: { description: 'Watch the tests', command: 'npm test -- --watch', timeout_ms: 600000 } }]);
    sys('task_started', { task_id: 'task_tw', tool_use_id: 'toolu_tw', description: 'Watch the tests', task_type: 'local_bash', is_backgrounded: true });
    sys('background_tasks_changed', { tasks: all() });
    result('toolu_tw', 'Monitor started (task task_tw).', { taskId: 'task_tw', timeoutMs: 600000, persistent: false });
    for (const e of ['210 passed, 2 failed', '212 passed', '212 passed']) notice(`<task-id>task_tw</task-id>\n<summary>Monitor event: "Watch the tests"</summary>\n<event>${e}</event>`);
    text('Two things made it slow: photos four times larger than shown, and a grid that drew every card at every filter change.');
    finish('ok');
    const close = (id, tool, name, status, text) => { if (!left.delete(id)) return; if (!left.size) bgAlive = false;
      sys('task_notification', { task_id: id, tool_use_id: tool, status, output_file: '', summary: `Background command "${name}" ${status}` }); sys('background_tasks_changed', { tasks: all() });
      notice(`<task-id>${id}</task-id>\n<tool-use-id>${tool}</tool-use-id>\n<status>${status}</status>\n<summary>Background command "${name}" ${status}</summary>`, text); };
    stopTask = id => id === 'task_shr' ? close(id, 'toolu_shr', 'Shrink the photos', 'stopped') : close(id, 'toolu_tw', 'Watch the tests', 'stopped');
    if (/\bENDS\b/.test(prompt)) setTimeout(() => { fs.appendFileSync(shr, '212 of 212 photos\n'); close('task_shr', 'toolu_shr', 'Shrink the photos', 'completed', 'All 212 photos are done.'); }, 2500);
    return;
  }
  if (/\bHELPERBG\b/.test(prompt)) {   // a helper left running after the turn; it ends once the file helper-ends is in the project, and its report wakes the agent
    record({ type: 'user', uuid: turnUuid || randomUUID(), message: { role: 'user', content: said } });
    bgAlive = true;
    say([{ type: 'tool_use', id: 'toolu_hb', name: 'Agent', input: { description: 'Read the parser', prompt: 'Read it', subagent_type: 'Explore', run_in_background: true } }]);
    sys('background_tasks_changed', { tasks: [{ task_id: 'task_hb', task_type: 'local_agent', description: 'Read the parser' }] });
    sys('task_started', { task_id: 'task_hb', tool_use_id: 'toolu_hb', description: 'Read the parser', task_type: 'local_agent', subagent_type: 'Explore', is_backgrounded: true });
    result('toolu_hb', 'Async agent launched successfully.\nagentId: task_hb', { isAsync: true, agentId: 'task_hb' });
    text('A helper reads the parser.'); finish('ok');
    const go = path.join(cwd, 'helper-ends'), look = setInterval(() => {
      if (!fs.existsSync(go)) return;
      clearInterval(look); fs.rmSync(go); bgAlive = false;
      sys('task_notification', { task_id: 'task_hb', tool_use_id: 'toolu_hb', status: 'completed', output_file: '', summary: 'Agent "Read the parser" completed' });
      sys('background_tasks_changed', { tasks: [] });
      notice('<task-id>task_hb</task-id>\n<tool-use-id>toolu_hb</tool-use-id>\n<status>completed</status>\n<summary>Agent "Read the parser" completed</summary>\n<result>It has two parts.</result>', 'The old agent goes on.');
    }, 50);
    return;
  }
  if (/\bQUIETBG\b/.test(prompt)) {   // one server left running after the turn, quiet until it is stopped
    record({ type: 'user', uuid: turnUuid || randomUUID(), message: { role: 'user', content: said } });
    const dir = path.join(home, '.tasks', sessionId); fs.mkdirSync(dir, { recursive: true });
    const devOut = path.join(dir, 'task_q.output'); fs.writeFileSync(devOut, 'ready\n');
    bgAlive = true;
    // NONAME: a script without a description, which Claude Code then gives as the description
    const script = /\bNONAME\b/.test(prompt) ? Array.from({ length: 9 }, (_, i) => `node --test tests/part-${i}.test.mjs > /tmp/part-${i}.log 2>&1; echo "exit $?"`).join('\n') : null, desc = script || 'Start the dev server';
    say([{ type: 'tool_use', id: 'toolu_q', name: 'Bash', input: { ...(script ? { command: script } : { command: 'npm run dev', description: desc }), run_in_background: true } }]);
    sys('task_started', { task_id: 'task_q', tool_use_id: 'toolu_q', description: desc, task_type: 'local_bash', is_backgrounded: true });
    sys('background_tasks_changed', { tasks: [{ task_id: 'task_q', task_type: 'local_bash', description: desc }] });
    result('toolu_q', `Command running in background with ID: task_q. Output is being written to: ${devOut}.`, { stdout: '', stderr: '', interrupted: false, backgroundTaskId: 'task_q' });
    text('Started.');
    finish('ok');
    stopTask = id => {
      if (id !== 'task_q') return;
      bgAlive = false;
      sys('task_notification', { task_id: 'task_q', tool_use_id: 'toolu_q', status: 'stopped', output_file: devOut, summary: 'Background command "Start the dev server" was stopped' });
      sys('background_tasks_changed', { tasks: [] });
      if (script) notice(`<task-id>task_q</task-id>\n<tool-use-id>toolu_q</tool-use-id>\n<status>stopped</status>\n<summary>Background command "${script.replace(/&/g, '&amp;').replace(/>/g, '&gt;')}" was stopped</summary>`);
    };
    return;
  }
  if (/\bQUEUE\b/.test(prompt)) {      // does not look up until the turn is over: what you write runs as the next turn
    record({ type: 'user', uuid: turnUuid || randomUUID(), message: { role: 'user', content: said } });
    say([{ type: 'tool_use', id: 'toolu_busy', name: 'Bash', input: { command: 'make part', description: 'Build one part' } }]);
    await new Promise(r => setTimeout(r, 900));
    text('First part done.');
    return finish('ok');
  }
  // /compact on a session set up to fail it, on any profile but "other": Claude Code says the command failed, in the
  // stream and in the history, and the turn ends as if it went well — the limit is only in what the command said.
  if (prompt.trim() === '/compact' && (configDir ? path.basename(configDir) : '') !== 'other' && fs.existsSync(transcript) && fs.readFileSync(transcript, 'utf8').includes('COMPACT_FAILS')) {
    const err = '<local-command-stderr>Error during compaction: You\'ve hit your 5-hour limit · resets 2:40pm</local-command-stderr>';
    record({ type: 'system', subtype: 'local_command', content: err, level: 'info', isMeta: false, uuid: randomUUID(), commandRun: { command: 'compact', args: '' }, commandOutcome: { kind: 'failed' } });
    out({ type: 'user', message: { role: 'user', content: err }, parent_tool_use_id: null, session_id: sessionId, uuid: randomUUID() });
    out({ type: 'result', subtype: 'success', is_error: false, duration_ms: 300, duration_api_ms: 0, num_turns: 0, result: '', session_id: sessionId, total_cost_usd: 0,
      usage: {}, modelUsage: {}, permission_denials: [], uuid: randomUUID(), queued_turn_count: 0 });
    idle = setTimeout(() => process.exit(0), 400);
    return;
  }
  if (prompt.trim() === '/compact') {  // a while summarising; its closing frames come once the next message has already left the queue
    await new Promise(r => setTimeout(r, 900));
    sys('compact_boundary', { compact_metadata: { trigger: 'manual', pre_tokens: 50000 } });
    out({ type: 'user', message: { role: 'user', content: '<local-command-stdout>Compacted </local-command-stdout>' }, parent_tool_use_id: null, session_id: sessionId, uuid: randomUUID() });
    await new Promise(r => setTimeout(r, 150));
    const next = inbox.shift();
    out({ type: 'result', subtype: 'success', is_error: false, duration_ms: 1000, duration_api_ms: 0, num_turns: 0, result: '', session_id: sessionId, total_cost_usd: 0,
      usage: {}, modelUsage: {}, permission_denials: [], uuid: randomUUID(), queued_turn_count: inbox.length });
    if (next) setTimeout(() => turn(flat(next.message.content), next.message.content, next.uuid), 150);
    else idle = setTimeout(() => process.exit(0), 400);
    return;
  }
  record({ type: 'user', uuid: turnUuid || randomUUID(), message: { role: 'user', content: said } });
  // the handoff writer: reads the session it was given and answers with the recap and the four sections (HANDOFF_FAILS: a limit instead)
  if (prompt.includes('<session>') && /Write the handoff\.$/.test(prompt.trim())) {
    log('writer ' + (prompt.includes('<previous-handoff>') ? 'with previous ' : '') + 'saw ' + JSON.stringify((prompt.match(/You: [^\n]*/g) || []).map(l => l.slice(5))));
    if (prompt.includes('HANDOFF_FAILS')) { out({ type: 'assistant', error: 'rate_limit', message: { id: 'm', type: 'message', role: 'assistant', model: '<synthetic>', content: [{ type: 'text', text: "You've hit your 5-hour limit" }] }, parent_tool_use_id: null, session_id: sessionId }); return finish("You've hit your 5-hour limit", { is_error: true }); }
    await new Promise(r => setTimeout(r, /HANDOFF_SLOW/.test(prompt) ? 1500 : 100));
    text('## Recap\nTitle: The parser in two\n- The parser is two parts now.\nQuestion: Shall I write the tests next?\nGoal: A parser that is easy to change.\nHolds: The old API stays.\n## Where it is\n- The parser is split in two.\n## Decided\n- Keep the old API.\n## Tried\n- Caching the tokens: slower, dropped.\n## Open\n- Tests for the new half.');
    return finish('ok');
  }
  if (/\bLIMIT\b/.test(prompt)) {
    out({ type: 'assistant', error: 'rate_limit', message: { id: 'm', type: 'message', role: 'assistant', model: '<synthetic>', content: [{ type: 'text', text: 'You have reached your 5-hour limit.' }] }, parent_tool_use_id: null, session_id: sessionId });
    return finish('You have reached your 5-hour limit.', { is_error: true });
  }
  const scene = process.env.FAKE_CLAUDE_SCENES && JSON.parse(fs.readFileSync(process.env.FAKE_CLAUDE_SCENES, 'utf8'))[prompt.trim()];
  if (scene) {   // the website's pictures (site/shots.mjs): a turn told step by step, by the message that starts it
    let n = 0;
    for (const [kind, a, b, c] of scene) {
      const id = `toolu_sc${++n}`;
      if (kind === 'say') text(a);
      else if (kind === 'write') { const f = path.join(cwd, a); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, b); say([{ type: 'tool_use', id, name: 'Write', input: { file_path: f, content: b } }]); result(id, 'ok'); }
      else if (kind === 'tool') { say([{ type: 'tool_use', id, name: a, input: b }]); result(id, c || 'ok'); }
      else if (kind === 'ask') await ask(a, b, c || []);
      else if (kind === 'hold') return say([{ type: 'tool_use', id, name: a, input: b }]);   // still at it
    }
    return finish('ok');
  }
  if (/\bBREAK\b/.test(prompt)) {
    out({ type: 'assistant', error: 'server_error', message: { id: 'm', type: 'message', role: 'assistant', model: '<synthetic>', content: [{ type: 'text', text: 'API Error: 500 Internal server error' }] }, parent_tool_use_id: null, session_id: sessionId });
    return finish('API Error: 500 Internal server error', { is_error: true });
  }
  if (/\bORPHANED\b/.test(prompt)) {   // resumed with background work a closed Claude Code left behind: reported first, with a result that ran no turn
    sys('task_notification', { task_id: 'task_old', tool_use_id: 'toolu_old', status: 'stopped', output_file: '', summary: 'Orphaned by a previous Claude Code process exit and reported in an aggregate summary.' });
    out({ type: 'result', subtype: 'success', is_error: false, num_turns: 0, duration_ms: 80, duration_api_ms: 0, origin: { kind: 'task-notification' }, queued_turn_count: 0, session_id: sessionId, uuid: randomUUID() });
  }
  if (/\bAUTH\b/.test(prompt)) {
    out({ type: 'assistant', error: 'authentication_failed', message: { id: 'm', type: 'message', role: 'assistant', model: '<synthetic>', content: [{ type: 'text', text: 'OAuth session expired and could not be refreshed' }] }, parent_tool_use_id: null, session_id: sessionId });
    return finish('Failed to authenticate', { is_error: true });
  }
  if (/\bSNIPPETS\b/.test(prompt)) {   // a question whose options carry their own text to look at
    const r = await ask('AskUserQuestion', { questions: [{ question: 'Which layout?', header: 'Layout', multiSelect: false, options: [
      { label: 'Stacked', description: 'One column.', preview: '+-------+\n| top   |\n| below |\n+-------+' },
      { label: 'Split', description: 'Two columns.', preview: '+----+----+\n| a  | b  |\n+----+----+' }] }] });
    text('PICKED ' + JSON.stringify(r.updatedInput?.answers || r.message));
    return finish('ok');
  }
  if (/\bASK\b/.test(prompt) && !/\bMOCKUP\b/.test(prompt)) {
    const input = { questions: [
      { question: 'Which direction should I take?', header: 'Direction', multiSelect: false, options: [{ label: 'Light', description: 'Minimal.' }, { label: 'Dark', description: 'Matches the dashboard.' }] },
      { question: 'What else should it include?', header: 'Scope', multiSelect: true, options: [{ label: 'Tests', description: 'Update specs.' }, { label: 'Docs', description: 'Update the readme.' }, { label: 'Mobile', description: 'Small screens.' }] }] };
    const r = await ask('AskUserQuestion', input);
    return r.behavior === 'allow' ? (text('ANSWERS ' + JSON.stringify(r.updatedInput.answers) + (r.updatedInput.annotations ? ' NOTES ' + JSON.stringify(r.updatedInput.annotations) : '')), finish('ok')) : (text('DECLINED ' + r.message), finish('ok'));
  }
  if (/\bPERMISSION\b/.test(prompt)) {
    const r = await ask('Bash', { command: 'touch probe.txt', description: 'Create an empty probe file' },
      [{ type: 'addRules', rules: [{ toolName: 'Bash', ruleContent: 'touch probe.txt' }], behavior: 'allow', destination: 'localSettings' }]);
    text(r.behavior === 'allow' ? 'RAN ' + JSON.stringify(r.updatedPermissions || null) : 'DENIED ' + r.message);
    return finish('ok');
  }
  if (/\bHUGE\b/.test(prompt)) {
    const r = await ask('Write', { file_path: path.join(cwd, 'huge.rb'), content: Array.from({ length: 400 }, (_, i) => `line ${i + 1} ` + 'x'.repeat(i % 7 ? 20 : 300)).join('\n') }, []);
    text(r.behavior === 'allow' ? 'WROTE' : 'DENIED ' + r.message);
    return finish('ok');
  }
  if (/\bWRITES\b/.test(prompt)) {   // writes a file with the Write tool, and keeps a copy of it from before, as checkpointing does
    const f = path.join(cwd, /\bWRITES\s+(\S+)/.exec(prompt)?.[1] || 'draft.md');
    const before = fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : null;
    say([{ type: 'tool_use', id: 'toolu_w' + Date.now(), name: 'Write', input: { file_path: f, content: 'written for: ' + prompt } }]);
    fs.writeFileSync(f, 'written for: ' + prompt);
    fs.appendFileSync(transcript + '.copies', JSON.stringify({ uid: turnUuid, path: f, before }) + '\n');
    text('Wrote ' + path.basename(f));
    return finish('ok');
  }
  if (/\bEDIT\b/.test(prompt)) {
    const r = await ask('Edit', { file_path: path.join(cwd, 'app.rb'), old_string: 'validates :name', new_string: 'validates :name, presence: true\nbefore_save :tidy' },
      [{ type: 'setMode', mode: 'acceptEdits', destination: 'session' }]);
    text(r.behavior === 'allow' ? 'EDITED ' + JSON.stringify(r.updatedPermissions || null) : 'DENIED ' + r.message);
    return finish('ok');
  }
  if (/\bPLAN\b/.test(prompt)) {
    const r = await ask('ExitPlanMode', { plan: '## Plan\n\n1. Read the parser.\n2. Split it in two.\n3. Add tests.' });
    text(r.behavior === 'allow' ? 'PLAN APPROVED' + (r.updatedPermissions ? ' ' + JSON.stringify(r.updatedPermissions) : '') : 'PLAN REJECTED ' + r.message);
    return finish('ok');
  }
  if (/\bSCREENSHOT\b/.test(prompt)) {   // a command makes the files: nothing is written with the Write tool
    const dir = path.join(cwd, 'shots'); fs.mkdirSync(path.join(dir, 'out'), { recursive: true });
    const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAYAAABytg0kAAAAFElEQVR4nGP8z8Dwn4GBgYGJAQoAHxcCAr7WqXkAAAAASUVORK5CYII=', 'base64');
    fs.writeFileSync(path.join(dir, 'before.png'), png); fs.utimesSync(path.join(dir, 'before.png'), new Date(Date.now() - 3600e3), new Date(Date.now() - 3600e3));
    say([{ type: 'text', text: 'Taking a screenshot.' }, { type: 'tool_use', id: 'toolu_shot', name: 'Bash', input: { command: 'cd shots && S=out && capture --compare before.png $S/home.png && report > report.html', description: 'Take a screenshot' } }]);
    fs.writeFileSync(path.join(dir, 'out', 'home.png'), png); fs.writeFileSync(path.join(dir, 'report.html'), '<h1>Report</h1>');
    const result = { type: 'user', uuid: randomUUID(), message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: 'toolu_shot', content: 'ok' }] } };
    record(result); out({ ...result, parent_tool_use_id: null, session_id: sessionId });
    text('The screenshot is ready.');
    return finish('ok');
  }
  if (/\bVARIANTS\b/.test(prompt)) {
    // versions in folders of their own, both index.html, told apart by their folder and title; written in the other order
    const page = (title, h) => `<!doctype html><title>${title}</title><h1>${h}</h1>`;
    const files = [['v2/index.html', page('Checkout &mdash; tall header', 'Tall one')], ['v1/index.html', page('Checkout &mdash; compact header', 'Compact one')]];
    say(files.map(([name, body], i) => {
      const f = path.join(cwd, 'variants', name); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, body);
      return { type: 'tool_use', id: 'toolu_v' + i, name: 'Write', input: { file_path: f, content: body } };
    }));
    record({ type: 'user', uuid: randomUUID(), message: { role: 'user', content: files.map((f, i) => ({ type: 'tool_result', tool_use_id: 'toolu_v' + i, content: 'ok' })) } });
    const r = await ask('AskUserQuestion', { questions: [{ question: 'Which header do you want?', header: 'Header', multiSelect: false,
      options: [{ label: 'Compact', description: 'One row.' }, { label: 'Tall', description: 'Two rows.' }] }] });
    text('PICKED ' + JSON.stringify(r.updatedInput?.answers || r.message));
    return finish('ok');
  }
  if (/\bPOINTED\b/.test(prompt)) {
    // pages it did not write with a tool (a script made them), named only by the options' previews; one outside the project is not offered
    fs.mkdirSync(path.join(cwd, 'designs'), { recursive: true });
    fs.writeFileSync(path.join(cwd, 'designs', 'first.html'), '<h1>Calm page</h1>'); fs.writeFileSync(path.join(cwd, 'designs', 'second.html'), '<h1>Loud page</h1>'); fs.writeFileSync(path.join(home, 'secret.html'), '<h1>Not yours</h1>');
    const r = await ask('AskUserQuestion', { questions: [{ question: 'Which one?', header: 'Pick', multiSelect: false,
      options: [{ label: 'Calm', description: '', preview: 'designs/first.html' }, { label: 'Loud', description: '', preview: `\`${path.join(cwd, 'designs', 'second.html')}\`` },
        { label: 'Neither', description: '', preview: path.join(home, 'secret.html') }] }] });
    text('PICKED ' + JSON.stringify(r.updatedInput?.answers || r.message));
    return finish('ok');
  }
  if (/\bMOCKUP\b/.test(prompt)) {
    // writes two pages that share a stylesheet, and a picture; MOCKUP ASK then stops to ask about them
    // MOCKUP OUTSIDE writes them outside the project, where only this session may show them from
    const dir = /\bOUTSIDE\b/.test(prompt) ? fs.mkdtempSync(path.join(fs.realpathSync(process.env.TMPDIR || '/tmp'), 'ww-out-')) : path.join(cwd, 'mockups'); fs.mkdirSync(dir, { recursive: true });
    const page = name => `<!doctype html><link rel="stylesheet" href="style.css"><h1>${name} direction</h1><img src="shot.png">`;
    const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAYAAABytg0kAAAAFElEQVR4nGP8z8Dwn4GBgYGJAQoAHxcCAr7WqXkAAAAASUVORK5CYII=', 'base64');
    const files = [['light.html', page('Light')], ['dark.html', page('Dark')], ['style.css', 'h1{color:rgb(1, 2, 3)}'], ['shot.png', png]];
    say([{ type: 'text', text: 'Building the mockups.' }, ...files.map(([name, body], i) => {
      fs.writeFileSync(path.join(dir, name), body);
      return { type: 'tool_use', id: 'toolu_w' + i, name: 'Write', input: { file_path: path.join(dir, name), content: typeof body === 'string' ? body : '' } };
    })]);
    record({ type: 'user', uuid: randomUUID(), message: { role: 'user', content: files.map((f, i) => ({ type: 'tool_result', tool_use_id: 'toolu_w' + i, content: 'ok' })) } });
    if (/\bOUTSIDE\b/.test(prompt)) {   // outside the project only what the agent shows gets a picture
      say(['light.html', 'dark.html', 'shot.png'].map((name, i) => ({ type: 'tool_use', id: 'toolu_s' + i, name: 'mcp__workwood__show', input: { file: path.join(dir, name) } })));
      record({ type: 'user', uuid: randomUUID(), message: { role: 'user', content: [0, 1, 2].map(i => ({ type: 'tool_result', tool_use_id: 'toolu_s' + i, content: 'Shown.' })) } });
    }
    if (/\bASK\b/.test(prompt)) {
      const r = await ask('AskUserQuestion', { questions: [{ question: 'Which mockup?', header: 'Pick', multiSelect: false, options: [{ label: 'Light', description: '', preview: path.join(dir, 'light.html') }, { label: 'Dark', description: '', preview: path.join(dir, 'dark.html') }] }] });
      text('PICKED ' + JSON.stringify(r.updatedInput?.answers || r.message));
    } else text('Both directions are ready.');
    return finish('ok');
  }
  if (/\bSERVE\b/.test(prompt)) {   // runs `workwood serve …` (the words after SERVE) in its folder, as the agent would, and says what it printed
    record({ type: 'user', uuid: turnUuid || randomUUID(), message: { role: 'user', content: said } });
    const words = prompt.split(/\s+/).slice(prompt.split(/\s+/).indexOf('SERVE') + 1);
    say([{ type: 'tool_use', id: 'toolu_serve', name: 'Bash', input: { command: 'workwood ' + words.join(' '), description: 'Start the servers' } }]);
    const { execFile } = await import('node:child_process');
    const got = await new Promise(r => execFile('workwood', words, { cwd, env: process.env }, (e, so, se) => r({ code: e ? e.code : 0, text: so + se })));
    result('toolu_serve', got.text, { stdout: got.text, stderr: '', interrupted: false });
    text(`Served (${got.code}): ${got.text}`);
    return finish('ok');
  }
  if (/\bAGENTSERVER\b/.test(prompt)) {   // a server started with a background command, as Claude Code's shell runs it: AGENTSERVER <port>
    record({ type: 'user', uuid: turnUuid || randomUUID(), message: { role: 'user', content: said } });
    const port = /AGENTSERVER (\d+)/.exec(prompt)[1], command = `python3 -m http.server ${port}`;
    const dir = path.join(home, '.tasks', sessionId); fs.mkdirSync(dir, { recursive: true });
    const { spawn } = await import('node:child_process');
    const sh = spawn('/bin/bash', ['-c', `source /dev/null && eval '${command}' < /dev/null`], { cwd, stdio: 'ignore', detached: true });   // stopped as a tree, as Claude Code does
    bgAlive = true;
    say([{ type: 'tool_use', id: 'toolu_web', name: 'Bash', input: { command, description: 'Run the site', run_in_background: true } }]);
    sys('task_started', { task_id: 'task_web', tool_use_id: 'toolu_web', description: 'Run the site', task_type: 'local_bash', is_backgrounded: true });
    sys('background_tasks_changed', { tasks: [{ task_id: 'task_web', task_type: 'local_bash', description: 'Run the site' }] });
    fs.writeFileSync(path.join(dir, 'task_web.output'), '');
    result('toolu_web', `Command running in background with ID: task_web. Output is being written to: ${path.join(dir, 'task_web.output')}.`, { stdout: '', stderr: '', interrupted: false, backgroundTaskId: 'task_web' });
    text('Running.');
    finish('ok');
    stopTask = id => {
      if (id !== 'task_web') return;
      bgAlive = false; try { process.kill(-sh.pid); } catch {}
      sys('task_notification', { task_id: 'task_web', tool_use_id: 'toolu_web', status: 'stopped', output_file: path.join(dir, 'task_web.output'), summary: 'Stopped' });
      sys('background_tasks_changed', { tasks: [] });
    };
    process.on('exit', () => { try { process.kill(-sh.pid); } catch {} });
    return;
  }
  if (/\bHANG\b/.test(prompt)) {
    // As a real Claude Code once did: it takes the turn, then answers nothing (not Stop either), stays when its input
    // closes or it is told to go, and has started something that will not go either (a language server).
    hung = true;
    const { spawn } = await import('node:child_process');
    const kid = spawn(process.execPath, ['-e', "process.on('SIGTERM', () => {}); setInterval(() => {}, 1e6)"], { stdio: 'ignore' });
    log('hang child ' + kid.pid);
    process.on('SIGTERM', () => log('ignored SIGTERM'));
    say([{ type: 'tool_use', id: 'toolu_hang', name: 'Bash', input: { command: 'sleep 600', description: 'Wait for ever' } }]);
    return;
  }
  if (/\bSLOW\b/.test(prompt)) {
    say([{ type: 'tool_use', id: 'toolu_slow', name: 'Bash', input: { command: 'sleep 600', description: 'Wait a long time' } }]);
    return; // stays busy until interrupted
  }
  say([{ type: 'tool_use', id: 'toolu_read', name: 'Read', input: { file_path: path.join(cwd, 'README.md') } }]);
  text('Echo: ' + prompt);
  finish('ok');
}

let started = false;
readline.createInterface({ input: process.stdin }).on('close', () => { if (!hung) setTimeout(() => process.exit(0), 50); }).on('line', line => {
  let m; try { m = JSON.parse(line); } catch { return; }
  if (hung) { log('ignored ' + (m.request?.subtype || m.type)); return; }
  if (process.env.FAKE_CLAUDE_TRACE) log('IN ' + line.slice(0, 300));
  if (m.type === 'control_request') {
    const ok = (response = {}) => out({ type: 'control_response', response: { subtype: 'success', request_id: m.request_id, response } });
    if (m.request.subtype === 'initialize') promptHook = m.request.hooks?.UserPromptSubmit?.[0]?.hookCallbackIds?.[0] || null;
    if (m.request.subtype === 'initialize' && m.request.appendSystemPrompt) log('appended ' + m.request.appendSystemPrompt);
    if (m.request.subtype === 'initialize' && m.request.sdkMcpServers?.length) log(`mcp ${[].concat(m.request.sdkMcpServers).join(',')} allowed=${arg('--allowedTools') || ''}`);
    if (m.request.subtype === 'initialize') return ok({ commands: [
      { name: 'mockup', description: 'Build standalone mockups to compare side by side (project)', argumentHint: '' },
      { name: 'teach', description: 'Teach a new skill or concept. (user)', argumentHint: '' },
      { name: 'tools:lint', description: '(tools) Lint the changed files', argumentHint: '<path>' },
      { name: 'on-' + path.basename(process.env.CLAUDE_CONFIG_DIR || 'global'), description: 'Which profile folder this was read from', argumentHint: '' },
      { name: 'code-review', description: 'Review the current diff for bugs', argumentHint: '', builtin: true },
      { name: 'compact', description: 'Free up context by summarizing the conversation so far', argumentHint: '', builtin: true },
      { name: '__internal', description: 'Not for people', argumentHint: '', builtin: true },
      { name: 'extra-usage', description: 'Renamed to /usage-credits', argumentHint: '', builtin: true },
    ], agents: [], output_style: 'default', available_output_styles: ['default'], models: models(), account: {} });
    if (m.request.subtype === 'get_context_usage') return ok({ model: 'claude-test', totalTokens: 51000, maxTokens: 167000, rawMaxTokens: judged ? 100000 : 200000, percentage: 26, categories: [
      { name: 'Messages', tokens: 30000, kind: 'used' }, { name: 'System tools', tokens: 16000, kind: 'used' }, { name: 'System prompt', tokens: 5000, kind: 'used' },
      { name: 'Free space', tokens: 116000, kind: 'free' }, { name: 'Autocompact buffer', tokens: 33000, kind: 'buffer' }], mcp_tools: [] });
    if (m.request.subtype === 'rewind_files') {   // the copies kept for the prompt named and every prompt after it
      const order = fs.existsSync(transcript) ? fs.readFileSync(transcript, 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l)).filter(x => x.type === 'user').map(x => x.uuid) : [];
      const from = order.indexOf(m.request.user_message_id), later = new Set(from < 0 ? [] : order.slice(from));
      const copies = fs.existsSync(transcript + '.copies') ? fs.readFileSync(transcript + '.copies', 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l)).filter(c => later.has(c.uid)) : [];
      log(`rewind files ${copies.length}${m.request.dry_run ? ' dry' : ''}`);
      if (from < 0) return ok({ canRewind: false, error: 'No such message.' });
      if (!m.request.dry_run) for (const c of copies.reverse()) { if (c.before == null) fs.rmSync(c.path, { force: true }); else fs.writeFileSync(c.path, c.before); }
      return ok({ canRewind: true, filesChanged: [...new Set(copies.map(c => c.path))], insertions: 0, deletions: 0 });
    }
    if (m.request.subtype === 'set_permission_mode') { mode = m.request.mode; log('mode ' + mode); ok(); sys('status', { status: null, permissionMode: mode }); modeChanged?.(); return; }
    if (m.request.subtype === 'stop_task') { ok(); log('stopped task ' + m.request.task_id); const f = stopTask; if (f?.length) f(m.request.task_id); else { stopTask = null; f?.(); } return; }
    if (m.request.subtype === 'background_tasks') { const w = waitedOn, hit = !!w && (!m.request.tool_use_id || m.request.tool_use_id === w.tool); log('background ' + (m.request.tool_use_id || 'all') + (hit ? '' : ' none')); ok({ backgrounded: hit }); if (hit) w.move(); return; }
    if (m.request.subtype === 'interrupt' && onInterrupt) { ok(); log('interrupted'); onInterrupt(); return; }
    if (m.request.subtype === 'interrupt') { ok(); log('interrupted'); out({ type: 'result', subtype: 'error_during_execution', is_error: true, duration_ms: 500, num_turns: 1, session_id: sessionId, result: '', usage: {}, modelUsage: {}, uuid: randomUUID() }); return setTimeout(() => process.exit(0), 20); }
    return ok();
  }
  if (m.type === 'control_response') {
    const r = m.response, resolve = waiting.get(r.request_id);
    if (resolve) { waiting.delete(r.request_id); resolve(r.response || { behavior: 'deny', message: r.error || 'error' }); }
    return;
  }
  if (m.type === 'user' && started && idle) { clearTimeout(idle); idle = null; const c = m.message.content; return turn(flat(c), c, m.uuid); }
  if (m.type === 'user' && started) { if (hear) { const h = hear; hear = null; h(m); } else inbox.push(m); return; }
  if (m.type === 'user' && !started) {
    started = true;
    out({ type: 'system', subtype: 'init', session_id: sessionId, cwd, tools: [], mcp_servers: [], model: 'claude-test', permissionMode: mode, slash_commands: [], apiKeySource: 'none', output_style: 'default', uuid: randomUUID() });
    const c = m.message.content;
    if (Array.isArray(c) && c.some(b => b.type === 'image')) log(`pictures=${c.filter(b => b.type === 'image').length} readable=${args.filter((a, i) => a.startsWith('--add-dir') ).length ? 'yes' : 'no'}`);
    turn(typeof c === 'string' ? c : c.map(b => b.text || '').join(''), c, m.uuid);
  }
});
