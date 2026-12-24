// The window has no title bar of its own (design/round130.html): the page's top row is where you take hold of it, and
// the system's own buttons lie over that row's end, so snapping and the layout menu on Maximise work as ever. The page
// keeps clear of them, and says whether they lie on something dark (see "the window's own buttons" in ui/app.js).
const { ipcMain } = require('electron');
const mac = process.platform === 'darwin', HEIGHT = 50;

/** What a window is made with. The grey reads on dark and on light, until the page says which it is. */
const options = mac ? { titleBarStyle: 'hidden', trafficLightPosition: { x: 14, y: 16 } }
  : { titleBarStyle: 'hidden', titleBarOverlay: { color: '#00000000', symbolColor: '#8a94a1', height: HEIGHT } };

/** Follows the page's colours and its zoom: the row grows with the page, the system's buttons would not. */
function track(win) {
  let ink = '#8a94a1', factor = 1;
  const set = () => { if (!mac && !win.isDestroyed()) win.setTitleBarOverlay({ color: '#00000000', symbolColor: ink, height: Math.round(HEIGHT * factor) }); };
  ipcMain.on('bar:get', e => { e.returnValue = process.platform; });
  ipcMain.on('bar:dark', (e, dark) => { ink = dark ? '#e9edf2' : '#1c232c'; set(); });
  return { zoomed(f) { factor = f; set(); } };
}
module.exports = { options, track };
