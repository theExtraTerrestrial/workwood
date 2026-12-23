// Point in a previewed page: click something and say what to change. Workwood adds this to a page it shows in the preview
// (never to the file), as it does find: this side lights what is under the pointer, tells the window what was clicked with
// a picture of the spot, and draws the pins, yours and the spots the agent marked with its show tool.
(() => {
  if (window.__wwPoint || window.parent === window) return; window.__wwPoint = 1;
  const P = window.parent, say = m => P.postMessage({ ww: 'pt', ...m }, '*');
  let on = false, next = 1, hot = null, pins = [], went = '', acc = '#5449c4', raf = 0;

  // a layer of its own, which the page's styles cannot reach
  const host = document.createElement('ww-point'); host.style.cssText = 'all:initial;position:fixed;inset:0;z-index:2147483647;pointer-events:none;overflow:hidden';
  const root = host.attachShadow({ mode: 'closed' });
  root.innerHTML = `<style>*{box-sizing:border-box}.hl{position:absolute;border-radius:4px;box-shadow:0 0 0 2px var(--a),0 0 0 9999px rgb(20 20 40/.16)}.sp{position:absolute;border-radius:6px;box-shadow:0 0 0 2px var(--a),0 0 0 6px color-mix(in srgb,var(--a) 22%,transparent)}
.pn{position:absolute;min-width:24px;height:24px;margin:-24px 0 0 0;padding:0 7px;border-radius:12px 12px 12px 4px;background:var(--a);color:#fff;font:600 12px/24px system-ui,sans-serif;text-align:center;white-space:nowrap;box-shadow:0 0 0 2px #fff,0 2px 8px #0005}</style><div id="l"></div>`;
  const layer = root.getElementById('l'), put = () => { if (!host.isConnected) (document.body || document.documentElement).appendChild(host); };
  const box = (cls, r, pad = 0) => { const d = document.createElement('div'); d.className = cls; d.style.cssText = `left:${r.left - pad}px;top:${r.top - pad}px;width:${r.width + 2 * pad}px;height:${r.height + 2 * pad}px`; layer.append(d); };
  const label = (x, y, t) => { const d = document.createElement('div'); d.className = 'pn'; d.textContent = t; layer.append(d); const w = d.offsetWidth; d.style.left = Math.max(4, Math.min(x, innerWidth - w - 4)) + 'px'; d.style.top = Math.max(28, y) + 'px'; };

  const whole = e => !e || e === document.documentElement || e === document.body;
  // The way to an element, as a selector the agent can read in the page's source too
  function pathOf(e) {
    const out = [];
    for (; e && !whole(e); e = e.parentElement) {
      if (e.id && document.querySelectorAll('#' + CSS.escape(e.id)).length === 1) { out.unshift('#' + CSS.escape(e.id)); break; }
      const tag = e.localName, same = [...(e.parentElement?.children || [])].filter(x => x.localName === tag);
      const cls = [...e.classList].find(c => /^[A-Za-z][\w-]*$/.test(c)); out.unshift(tag + (cls ? '.' + cls : '') + (same.length > 1 ? `:nth-of-type(${same.indexOf(e) + 1})` : ''));
    }
    return out.join(' > ');
  }
  const words = e => (e.innerText || e.getAttribute?.('alt') || e.getAttribute?.('aria-label') || e.textContent || '').trim().replace(/\s+/g, ' ');

  // Where words stand, the nth time they are on the page
  function rangeOf(text, nth = 1) {
    const q = text.trim().split(/\s+/).map(s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('\\s*'); if (!q || !document.body) return null;
    const nodes = [], starts = []; let txt = '';
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, { acceptNode: t => t.data && t.parentElement && !t.parentElement.closest('script,style,template,noscript') && t.parentElement.getClientRects().length ? 1 : 3 });
    while (w.nextNode()) { nodes.push(w.currentNode); starts.push(txt.length); txt += w.currentNode.data; }
    const all = [...txt.matchAll(new RegExp(q, 'giu'))], m = all[nth - 1] || all[0]; if (!m) return null;
    const at = p => { let i = starts.findIndex(s => s > p); i = (i < 0 ? starts.length : i) - 1; return [nodes[i], p - starts[i]]; }, r = document.createRange(), [a, i] = at(m.index), [b, j] = at(m.index + m[0].length - 1);
    r.setStart(a, i); r.setEnd(b, j + 1); return r;
  }
  function find(p) {
    if (p.text) return rangeOf(p.text, p.nth);
    if (!p.sel) return document.documentElement;
    let e; try { e = document.querySelector(p.sel); } catch {}
    // the page has changed since: only what still reads the same is the same thing
    return e && (!p.words || words(e).slice(0, 60) === p.words.slice(0, 60)) ? e : null;
  }
  function draw() {
    raf = 0; layer.textContent = ''; if (!on && !pins.length) { host.remove(); return; }
    put(); host.style.setProperty('--a', acc);
    if (on && hot) box('hl', hot.getBoundingClientRect());
    for (const p of pins) {
      const e = find(p); if (!e) continue; const r = e.getBoundingClientRect(); if (!r.width && !r.height) continue;
      if (p.text) { box('sp', r, 4); if (p.note) label(r.left - 4, r.top - 8, p.note); }
      else label(r.left + r.width * p.x, r.top + r.height * p.y, String(p.n));
    }
  }
  const soon = () => { raf ||= requestAnimationFrame(draw); };
  addEventListener('scroll', soon, true); addEventListener('resize', soon);
  new MutationObserver(L => { if (pins.length && L.some(m => m.target !== host)) soon(); }).observe(document.documentElement, { subtree: true, childList: true, attributes: true, attributeFilter: ['class', 'style', 'hidden', 'open'] });

  /* A picture of the spot: the page as it stands, drawn by the browser from a copy of it. Scripts are left out, pictures and
     styles from the page's own folder are carried in; what comes from elsewhere is missing from it. No picture is no harm:
     the words and the way to the element are told as well. */
  const toData = b => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(b); });
  // (a page without a doctype drops the first element's own top margin; its copy, which is never such a page, is told to)
  async function picture(rect) {
    const W = innerWidth, H = innerHeight, doc = document.documentElement.cloneNode(true), live = [...document.documentElement.querySelectorAll('*')], copy = [...doc.querySelectorAll('*')], jobs = [];
    live.forEach((e, i) => { const c = copy[i]; if (!c) return;
      if (e.localName === 'canvas') { try { const m = document.createElement('img'); m.src = e.toDataURL(); m.setAttribute('style', `width:${e.clientWidth}px;height:${e.clientHeight}px`); c.replaceWith(m); } catch {} }
      else if (e.localName === 'img' && e.currentSrc && !e.currentSrc.startsWith('data:')) { c.removeAttribute('srcset'); jobs.push(fetch(e.currentSrc).then(r => r.blob()).then(b => b.size < 4e6 ? toData(b) : '').then(d => c.setAttribute('src', d)).catch(() => c.removeAttribute('src'))); }
      else if (/^(input|textarea)$/.test(e.localName)) c.setAttribute('value', e.value);
      if (e.scrollTop && !whole(e) && c.firstElementChild) c.firstElementChild.style.marginTop = -e.scrollTop + 'px'; });
    await Promise.race([Promise.all(jobs), new Promise(r => setTimeout(r, 1500))]);
    let css = ''; for (const s of document.styleSheets) try { for (const r of s.cssRules) css += r.cssText + '\n'; } catch {}
    doc.querySelectorAll('script,style,link,ww-point,iframe,video,noscript').forEach(e => e.remove());
    const st = document.createElement('style'); st.textContent = (document.compatMode === 'BackCompat' ? ':where(body,td,th)>:first-child{margin-block-start:0}\n' : '') + css.replace(/:root\b/g, 'html') + `\nhtml{display:flow-root;width:${W}px;margin-top:${-scrollY}px!important;margin-left:${-scrollX}px!important}*{animation:none!important;transition:none!important}`; doc.querySelector('head')?.append(st);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><foreignObject width="100%" height="100%">${new XMLSerializer().serializeToString(doc)}</foreignObject></svg>`;
    const im = new Image(); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); await im.decode();
    const w = Math.min(W, Math.max(640, rect.width + 160)), h = Math.min(H, Math.max(400, Math.min(rect.height, 700) + 160)), x = Math.max(0, Math.min(W - w, rect.left + rect.width / 2 - w / 2)), y = Math.max(0, Math.min(H - h, rect.top + Math.min(rect.height, 700) / 2 - h / 2));
    const c = document.createElement('canvas'), k = Math.min(1.5, 1400 / w); c.width = w * k; c.height = h * k; const g = c.getContext('2d'); g.scale(k, k);
    g.fillStyle = getComputedStyle(document.body).backgroundColor; if (/, 0\)$|transparent/.test(g.fillStyle)) g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.drawImage(im, -x, -y);
    g.strokeStyle = acc; g.lineWidth = 3; g.strokeRect(rect.left - x - 3, rect.top - y - 3, rect.width + 6, rect.height + 6);
    return c.toDataURL('image/jpeg', .85);
  }

  const under = e => { const t = document.elementFromPoint(e.clientX, e.clientY); return t === host ? null : t?.closest?.('svg') && t.localName !== 'svg' && !t.textContent.trim() ? t.closest('svg') : t; };
  addEventListener('pointermove', e => { if (!on) return; const t = under(e), was = hot; hot = whole(t) ? null : t; if (hot !== was) soon(); }, true);
  for (const k of ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'dblclick', 'auxclick']) addEventListener(k, e => { if (on) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
  addEventListener('click', async e => {
    if (!on) return; e.preventDefault(); e.stopImmediatePropagation();
    const t = under(e) || document.body, el = whole(t) ? null : t, r = (el || document.documentElement).getBoundingClientRect(), w = el ? words(el) : '', n = next;
    const hit = { n, sel: el ? pathOf(el) : '', words: w.slice(0, 120), more: w.length > 120, x: +((e.clientX - r.left) / (r.width || 1)).toFixed(3), y: +((e.clientY - r.top) / (r.height || 1)).toFixed(3) };
    set(false); say({ t: 'hit', ...hit });
    const spot = el ? { left: r.left, top: r.top, width: r.width, height: r.height } : { left: e.clientX - 20, top: e.clientY - 20, width: 40, height: 40 };
    let data = null; try { data = await Promise.race([picture(spot), new Promise(k => setTimeout(() => k(null), 5000))]); } catch {}
    say({ t: 'pic', n, data });
  }, true);
  addEventListener('keydown', e => { if (on && e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); set(false); say({ t: 'off' }); } }, true);
  // A finger that sweeps sideways, where nothing scrolls that way and the page did nothing with it: on the phone that is the next preview
  let s0 = null; const wide = e => { for (; e && e !== document; e = e.parentElement) if (e.scrollWidth > e.clientWidth + 1 && (whole(e) || /auto|scroll/.test(getComputedStyle(e).overflowX))) return true; return false; };
  addEventListener('touchstart', e => { s0 = e.touches.length === 1 && !on && !e.target.closest?.('input,textarea,select,canvas') ? { x: e.touches[0].clientX, y: e.touches[0].clientY, t: performance.now(), e: e.target } : null; }, { passive: true });
  addEventListener('touchend', e => { const a = s0; s0 = null; if (!a || on || e.defaultPrevented || (visualViewport?.scale || 1) > 1.02) return; const p = e.changedTouches[0], dx = p.clientX - a.x, dy = p.clientY - a.y;
    if (Math.abs(dx) > innerWidth * .18 && Math.abs(dx) > 2 * Math.abs(dy) && performance.now() - a.t < 700 && !wide(a.e)) say({ t: 'swipe', d: dx < 0 ? 1 : -1 }); }, { passive: true });
  let cur = null; function set(v) { on = v; hot = null; if (v && !cur) { cur = document.createElement('style'); cur.textContent = '*{cursor:crosshair!important}'; (document.head || document.documentElement).append(cur); } else if (!v && cur) { cur.remove(); cur = null; } soon(); }

  addEventListener('message', e => {
    const m = e.data; if (e.source !== P || !m || m.ww !== 'pt') return;
    if (m.acc) acc = m.acc;
    if (m.t === 'on') { next = m.n; set(true); } else if (m.t === 'off') set(false);
    else if (m.t === 'pins') { pins = m.pins || []; soon();
      const g = pins.find(p => p.go), key = g ? JSON.stringify(g) : ''; if (g && key !== went) { const f = find(g), el = f?.startContainer?.parentElement || f; el?.scrollIntoView?.({ block: 'center' }); } went = key; }
  });
  say({ t: 'ready' });
})();
