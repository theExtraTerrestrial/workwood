// Which part of a chained command runs now, told from the programs its shell has started. The shell is found by the
// command in its own arguments, and what it runs by the words of each part. Nothing is guessed: a program that fits no
// part changes nothing, and a command whose shell is not found is never said to be anywhere.
import { execFile } from 'node:child_process';
import { planOf } from './gist.mjs';

const plain = t => t.replace(/[^A-Za-z0-9]+/g, '');
const base = t => t.split(/[\\/]/).pop();

/** Every process, each with its parent and its arguments; empty where `ps` cannot say. */
export function processes() {
  if (process.platform === 'win32') return Promise.resolve([]);
  return new Promise(resolve => execFile('ps', ['-A', '-ww', '-o', 'pid=,ppid=,args='], { maxBuffer: 32 << 20 }, (err, out) => resolve(err ? [] :
    out.split('\n').map(l => /^\s*(\d+)\s+(\d+)\s+(.*)$/.exec(l)).filter(Boolean).map(m => ({ pid: +m[1], ppid: +m[2], args: m[3] })))));
}

export class Follow {
  constructor(step) {
    const plan = planOf(step.cmd); this.step = step; this.groups = plan?.groups || null; this.cur = -1; this.mine = new Set(); this.known = new Set(); this.shell = null;
    this.key = plain(step.cmd).slice(0, 80);
    for (const g of this.groups || []) g.set = new Set(g.words.map(base));
  }
  /** Looks at what runs; true when the step says something else than before. `taken`: the shells of other steps. */
  look(list, under, taken) {
    if (!this.groups) return false;
    if (this.shell && !list.some(p => p.pid === this.shell)) this.shell = null;
    if (!this.shell) {
      // the outermost one: a part of the command in brackets runs in a copy of the shell, with the same arguments
      const at = under.filter(p => !taken.has(p.pid) && plain(p.args).includes('eval' + this.key)), ids = new Set(at.map(p => p.pid)), top = at.find(p => !ids.has(p.ppid));
      if (!top) return this.rest();
      this.shell = top.pid; this.args = top.args;
    }
    taken.add(this.shell);
    const kids = [], walk = id => { for (const p of list) if (p.ppid === id) { if (p.args === this.args) walk(p.pid); else kids.push(p); } };
    walk(this.shell);
    const live = new Set(kids.map(p => p.pid)), here = [...this.mine].some(id => live.has(id)), fresh = kids.filter(p => !this.known.has(p.pid));
    for (const p of fresh) this.known.add(p.pid);
    if (here) { for (const p of fresh) this.mine.add(p.pid); return false; }
    let to = -1, best = 0;
    for (const p of fresh) {
      const words = p.args.split(/\s+/), names = new Set(words.slice(0, 3).map(base));
      this.groups.forEach((g, i) => {
        if (i < this.cur || i === this.cur && !g.multi) return;
        if (![...names].some(n => g.set.has(n) && !n.startsWith('-'))) return;
        const score = 1 + words.filter(w => g.set.has(base(w))).length; if (score > best) { best = score; to = i; }
      });
    }
    if (to < 0) return this.rest();
    this.mine = new Set(this.groups[to].away ? [] : fresh.map(p => p.pid)); this.cur = to;
    return this.say(this.groups[to].part);
  }
  // Between two programs, or past the last one seen: nothing is known to run. A loop goes on between its rounds.
  rest() { return this.shell && this.groups[this.cur]?.multi ? false : this.say(null); }
  say(k) {
    const { parts } = this.step, now = Date.now(); let changed = false;
    parts.forEach((p, i) => { if (p.s && !p.e && i !== k) { p.e = Math.max(p.s, now); changed = true; } });
    if (k != null) { const p = parts[k]; if (!p.s) { p.s = now; changed = true; } else if (p.e) { delete p.e; changed = true; } this.step.pos = k; }
    return changed;
  }
}

/** Brings the running steps up to date; returns those that changed. `follows` is kept between looks, by step id. */
export async function lookAt(pid, steps, follows) {
  for (const id of follows.keys()) if (!steps.some(s => s.id === id)) follows.delete(id);
  if (!pid || !steps.length) return [];
  const list = await processes(), kids = new Map(); for (const p of list) (kids.get(p.ppid) || kids.set(p.ppid, []).get(p.ppid)).push(p);
  const under = [], todo = [pid]; while (todo.length) for (const k of kids.get(todo.pop()) || []) { under.push(k); todo.push(k.pid); }
  const taken = new Set([...follows.values()].map(f => f.shell).filter(Boolean)), out = [];
  for (const s of steps) {
    if (s.state && s.state !== 'bg' || s.end) continue;   // it ended while the list was read
    let f = follows.get(s.id); if (!f) follows.set(s.id, f = new Follow(s)); taken.delete(f.shell);
    if (f.look(list, under, taken)) out.push(s);
  }
  return out;
}
