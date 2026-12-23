// What Workwood did, for finding out later why something went wrong: a line per event, with its time and the session it
// was about. Never what was written, run or read. One file a day, kept for a week. A report (Report a problem) is made
// from it: a text file, or with pictures a zip, that the user passes on; nothing is sent from here.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export const ACTIVITY_ROOT = path.join(os.homedir(), '.cache', 'workwood', 'activity');
const DAYS = 7, MOST = 4000;   // lines in a report
const HOMES = [os.homedir(), os.homedir().replaceAll('\\', '/')];
const short = id => String(id || '').slice(0, 8);
const fold = t => HOMES.reduce((s, h) => s.replaceAll(h, '~'), String(t));
/** One line, the home folder as ~, any key of an address left out. */
export const tidy = t => fold(t).replace(/([?&]token=)[^&\s]+/g, '$1…').replace(/\s+/g, ' ').trim().slice(0, 400);

let swept = '';
export function record(text, sessionId = null, at = new Date()) {
  const iso = at.toISOString(), day = iso.slice(0, 10);
  try {
    if (swept !== day) {
      fs.mkdirSync(ACTIVITY_ROOT, { recursive: true, mode: 0o700 });
      const from = new Date(at.getTime() - (DAYS - 1) * 864e5).toISOString().slice(0, 10);
      for (const f of fs.readdirSync(ACTIVITY_ROOT)) if (/^\d{4}-\d\d-\d\d\.log$/.test(f) && f.slice(0, 10) < from) fs.rmSync(path.join(ACTIVITY_ROOT, f), { force: true });
      swept = day;
    }
    fs.appendFileSync(path.join(ACTIVITY_ROOT, day + '.log'), `${iso}  ${(short(sessionId) || '-').padEnd(8)}  ${tidy(text)}\n`, { mode: 0o600 });
  } catch {}   // a full disk must not stop the work
}
/** The lines about these sessions and about Workwood itself; every line when no session is given. */
export function lines(ids = null) {
  let files = []; try { files = fs.readdirSync(ACTIVITY_ROOT).filter(f => f.endsWith('.log')).sort(); } catch {}
  const want = ids && new Set([...ids.map(short), '-']);
  const all = files.flatMap(f => { try { return fs.readFileSync(path.join(ACTIVITY_ROOT, f), 'utf8').split('\n').filter(Boolean); } catch { return []; } });
  return (want ? all.filter(l => want.has(l.slice(26, 34).trim())) : all).slice(-MOST);
}
/** The report as text. `thread`: the session and those it continues, newest first. */
export function reportText({ about = [], said = '', thread = [], pictures = [], conversation = null }) {
  return [about.join(' · '), ...(thread.length ? ['Session ' + thread[0], ...thread.slice(1).map(id => 'continues ' + id)] : []), 'Made ' + new Date().toISOString(),
    ...(said.trim() ? ['', '== What happened ==', said.trim()] : []), ...(pictures.length ? ['', '== Screenshots ==', ...pictures] : []),
    '', '== What Workwood did ==', ...(lines(thread.length ? thread : null).join('\n') || 'Nothing is recorded yet.').split('\n'),
    ...(conversation == null ? [] : ['', '== The conversation ==', fold(conversation) || 'Nothing in it yet.'])].join('\n') + '\n';
}

const TABLE = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
const crc = b => { let c = ~0; for (const x of b) c = TABLE[(c ^ x) & 255] ^ (c >>> 8); return ~c >>> 0; };
/** A zip of [name, bytes] pairs, stored as they are: pictures do not get smaller. */
export function zip(files, at = new Date()) {
  const time = at.getHours() << 11 | at.getMinutes() << 5 | at.getSeconds() >> 1, date = at.getFullYear() - 1980 << 9 | at.getMonth() + 1 << 5 | at.getDate();
  const out = [], dir = []; let pos = 0;
  for (const [name, data] of files) {
    const n = Buffer.from(name), h = Buffer.alloc(26);   // what the entry and the directory both say
    h.writeUInt16LE(20, 0); h.writeUInt16LE(0x800, 2); h.writeUInt16LE(time, 6); h.writeUInt16LE(date, 8);
    h.writeUInt32LE(crc(data), 10); h.writeUInt32LE(data.length, 14); h.writeUInt32LE(data.length, 18); h.writeUInt16LE(n.length, 22);
    const c = Buffer.alloc(14); c.writeUInt32LE(pos, 10);
    out.push(Buffer.from('PK\x03\x04'), h, n, data); dir.push(Buffer.from('PK\x01\x02\x14\x00'), h, c, n); pos += 30 + n.length + data.length;
  }
  const d = Buffer.concat(dir), e = Buffer.alloc(18);
  e.writeUInt16LE(files.length, 4); e.writeUInt16LE(files.length, 6); e.writeUInt32LE(d.length, 8); e.writeUInt32LE(pos, 12);
  return Buffer.concat([...out, d, Buffer.from('PK\x05\x06'), e]);
}
