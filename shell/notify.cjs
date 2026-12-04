// The system's own notifications on this PC (the Windows toast and Action Center, or the desktop's on Linux and macOS).
// The service decides what is news and the page decides whether it is in front of you; this only shows it. A click
// brings the window to the front on that session. A newer one with the same tag replaces the older, so a busy
// session never stacks up. While a question waits, the taskbar button glows until the window is looked at.
//
// On Windows a toast outlives its Notification: once it times out it sits in the Action Center, and a click there (or
// after Workwood restarted) no longer reaches a 'click' handler; Windows only started this program again, which
// brought the window up on whatever it showed. So a toast carries its session as a workwood:// link that Windows opens
// itself (`protocol`, set up in windows/main.cjs): it starts this program with the link, the running window gets it
// as a second instance (see `linkIn`) and opens that session.
//
// Its buttons are such links too (design/round84.html), for what you can decide from the toast alone: a permission
// (Allow, when what it runs or touches is shown whole, and Deny), a stop that moves to another profile (Wait /
// Continue on it), and a large context (Continue in a new session / Not now). A press is done by the page in the
// background (see deskAct in ui/app.js); the window stays where it is. Questions and plans are answered in the session.
const { ipcMain, Notification, app } = require('electron');
const { pathToFileURL } = require('node:url');
const SCHEME = 'workwood';
const ACTS = ['allow', 'deny', 'stay', 'go', 'handoff', 'later'];
const ID = /^[\w.-]{1,200}$/;
const SHOWN_WHOLE = 90;   // what a permission runs or touches, at most this long, is shown whole: Allow is offered
const linkFor = (session, act, req) => `${SCHEME}://session/${encodeURIComponent(session)}${act ? `?do=${act}${req ? '&req=' + encodeURIComponent(req) : ''}` : ''}`;
// What a workwood:// link among a program's arguments asks: { session, act, req }, or null.
const linkIn = args => {
  for (const a of args || []) {
    const m = /^workwood:\/\/session\/([^/?#]+)\/?(?:\?([^#]*))?$/i.exec(String(a));
    if (!m) continue;
    try {
      const session = decodeURIComponent(m[1]); if (!ID.test(session)) continue;
      const q = new URLSearchParams(m[2] || ''), act = q.get('do'), req = q.get('req');
      if (!act) return { session, act: null, req: null };
      if (!ACTS.includes(act) || ((act === 'allow' || act === 'deny') && !(req && ID.test(req)))) return { session, act: null, req: null };   // an odd button only opens
      return { session, act, req: act === 'allow' || act === 'deny' ? req : null };
    } catch {}
  }
  return null;
};
// The buttons a notification gets: [label, act, req?].
const buttonsFor = m => {
  if (!m.session) return [];
  if (m.kind === 'needs' && m.req) return [...(m.what && m.what.length <= SHOWN_WHOLE ? [['Allow', 'allow', m.req]] : []), ['Deny', 'deny', m.req]];
  if (m.kind === 'stopped' && m.auto) return [['Wait', 'stay'], [`Continue on ${String(m.auto).slice(0, 24)}`, 'go']];
  if (m.kind === 'context') return [['Continue in new session', 'handoff'], ['Not now', 'later']];
  return [];
};
const xml = s => String(s).replace(/[<>&"']/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;' })[c]);
const toast = (m, icon) => {
  const session = m.session && ID.test(m.session) ? m.session : null, buttons = session ? buttonsFor(m) : [];
  const what = m.kind === 'needs' && m.what ? String(m.what).slice(0, 120) + (m.what.length > 120 ? '…' : '') : '';
  return `<toast${session ? ` activationType="protocol" launch="${xml(linkFor(session))}"` : ''}><visual><binding template="ToastGeneric">`
    + `${icon ? `<image placement="appLogoOverride" src="${xml(pathToFileURL(icon).href)}"/>` : ''}<text>${xml(m.title)}</text>${m.body ? `<text>${xml(m.body)}</text>` : ''}${what ? `<text>${xml(what)}</text>` : ''}</binding></visual>`
    + (buttons.length ? `<actions>${buttons.map(([label, act, req]) => `<action content="${xml(label)}" activationType="protocol" arguments="${xml(linkFor(session, act, req))}"/>`).join('')}</actions>` : '')
    + '</toast>';
};

module.exports = (getWin, icon, { protocol = false } = {}) => {
  const shown = new Map();   // tag -> Notification; kept (even after a toast moves to the Action Center) so a click still reaches its handler
  const win = () => { const w = getWin(); return w && !w.isDestroyed() ? w : null; };
  const links = protocol && process.platform === 'win32';
  let last = { key: null, at: -Infinity };
  const twice = key => { const now = performance.now(), again = last.key === key && now - last.at < 3000; last = { key, at: now }; return again; };
  // To the front on this session.
  const open = session => {
    const w = win(); if (!w) return;
    if (w.isMinimized()) w.restore();
    w.show(); w.focus();
    if (typeof session !== 'string' || !session || twice('open ' + session)) return;
    w.webContents.send('notify:open', session);
  };
  // A toast's button: the page does it, and the window stays where it is.
  const act = ({ session, act, req }) => {
    const w = win(); if (!w || twice([act, session, req].join(' '))) return;
    w.webContents.send('notify:act', { session, act, req });
  };
  ipcMain.handle('notify:show', (e, m) => {
    if (!m || !Notification.isSupported()) return false;
    const tag = String(m.tag || Math.random());
    shown.get(tag)?.close(); shown.delete(tag);
    const n = { ...m, title: String(m.title || 'Workwood').slice(0, 120), body: String(m.body || '').slice(0, 300), session: typeof m.session === 'string' && ID.test(m.session) ? m.session : null };
    const note = new Notification(links ? { toastXml: toast(n, icon) } : { title: n.title, body: n.body, icon });
    if (!links) note.on('click', () => open(n.session));   // with links, Windows opens the toast's own link instead
    shown.set(tag, note);
    if (shown.size > 50) shown.delete(shown.keys().next().value);
    note.show();
    return true;
  });
  ipcMain.handle('notify:open', (e, session) => open(session));   // a button whose moment had passed opens its session
  ipcMain.handle('notify:attention', (e, on) => { const w = win(); if (w) w.flashFrame(!!on && !w.isFocused()); });
  app.on('browser-window-focus', (e, w) => w.flashFrame(false));
  // A workwood:// link Windows started this program with (see windows/main.cjs): a button, or a click to open.
  const take = l => { if (l.act) act(l); else open(l.session); };
  return { open, take };
};
Object.assign(module.exports, { SCHEME, linkIn, buttonsFor, toast });
