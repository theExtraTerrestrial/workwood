// Which profile a plan set to "Any profile" starts on (design/round151.html): the one with the most room, where room
// that resets soon counts for more, since what is left of it is lost then.
const H5 = 18_000, D7 = 604_800;   // the two windows, in seconds
export const BUSY = 10;            // what a session working on a profile is taken to still use of its 5 hours: readings come late
const part = (reset, len, now, least) => reset ? Math.min(1, Math.max(least, (reset - now) / len)) : 1;   // how much of the window is still to come

/** How much a profile has to give: its 7-day room for each part of the week left, less as its 5 hours fill up. */
export function roomOf(p, { h5, d7, busy = 0, now }) {
  const week = Math.max(0, d7 - (p.d7 ?? 0)) / part(p.r7, D7, now, .07);
  return week * Math.min(1, Math.max(0, h5 - (p.h5 ?? 0) - BUSY * busy) / h5 / part(p.r5, H5, now, .1));
}
/** The profiles, best first. `busy`: name -> sessions working on it. One whose limits are not known comes last. */
export function rank(profiles, { h5, d7, busy = () => 0, now }) {
  const l = profiles.map(p => ({ p, known: p.h5 != null || p.d7 != null, room: roomOf(p, { h5, d7, busy: busy(p.name), now }), used: (p.h5 ?? 0) + BUSY * busy(p.name) }));
  return l.sort((a, b) => b.known - a.known || b.room - a.room || a.used - b.used || a.p.name.localeCompare(b.p.name)).map(x => x.p);
}
