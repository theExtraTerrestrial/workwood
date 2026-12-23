// What each turn took of its profile's 5-hour limit. Claude gives no figure per turn, so it is the difference between the
// reading before it and the one after: a whole percent, and shared when other work ran on the profile in between.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';

const FILE = path.join(os.homedir(), '.cache', 'workwood', 'costs.json'), KEEP = 4000;
let costs = new Map();   // the message's id -> { h5, r5, profile, shared }
try { costs = new Map(Object.entries(JSON.parse(fs.readFileSync(FILE, 'utf8'))).filter(([, c]) => c && c.h5 >= 0)); } catch {}

/** The two readings of one turn as its cost, or null when they cannot be compared: one is missing, or the window began anew between them. */
export function costOf(before, after, shared = false) {
  if (before?.h5 == null || after?.h5 == null || !(after.at > before.at)) return null;
  // a window's reset time moves by seconds from one reading to the next; a new window is hours apart
  if (!before.r5 || !after.r5 || Math.abs(before.r5 - after.r5) > 600 || after.h5 < before.h5) return null;
  return { h5: Math.round(after.h5 - before.h5), r5: after.r5, ...(shared ? { shared: true } : {}) };
}
export function setCost(uid, cost) {
  costs.delete(uid); costs.set(uid, cost);
  while (costs.size > KEEP) costs.delete(costs.keys().next().value);
  try { fs.mkdirSync(path.dirname(FILE), { recursive: true }); fs.writeFileSync(FILE + '.tmp', JSON.stringify(Object.fromEntries(costs))); fs.renameSync(FILE + '.tmp', FILE); } catch {}
}
/** The costs known for these messages. */
export const costsFor = uids => Object.fromEntries(uids.filter(u => costs.has(u)).map(u => [u, costs.get(u)]));
