// The system's own notifications on this PC (the Windows toast and Action Center, or the desktop's on Linux and macOS).
// The service decides what is news and the page decides whether it is in front of you; this only shows it. A click
// brings the window to the front on that session. A newer one with the same tag replaces the older, so a busy
// session never stacks up. While a question waits, the taskbar button glows until the window is looked at.
const { ipcMain, Notification, app } = require('electron');
module.exports = (getWin, icon) => {
  const shown = new Map();   // tag -> Notification; kept so a click still reaches its handler
  const win = () => { const w = getWin(); return w && !w.isDestroyed() ? w : null; };
  ipcMain.handle('notify:show', (e, m) => {
    if (!m || !Notification.isSupported()) return false;
    const tag = String(m.tag || Math.random());
    shown.get(tag)?.close(); shown.delete(tag);
    const n = new Notification({ title: String(m.title || 'Workwood').slice(0, 120), body: String(m.body || '').slice(0, 300), icon });
    n.on('click', () => {
      const w = win(); if (!w) return;
      if (w.isMinimized()) w.restore();
      w.show(); w.focus();
      if (typeof m.session === 'string') w.webContents.send('notify:open', m.session);
    });
    n.on('close', () => { if (shown.get(tag) === n) shown.delete(tag); });
    shown.set(tag, n);
    if (shown.size > 50) shown.delete(shown.keys().next().value);
    n.show();
    return true;
  });
  ipcMain.handle('notify:attention', (e, on) => { const w = win(); if (w) w.flashFrame(!!on && !w.isFocused()); });
  app.on('browser-window-focus', (e, w) => w.flashFrame(false));
};
