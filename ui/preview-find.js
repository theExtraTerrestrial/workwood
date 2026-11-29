// Find in a previewed page (Ctrl+F). Workwood adds this to a page it shows in the preview (never to the file): the page
// is a different site from the window, so this side finds the words and lights them; the window holds the find bar.
(() => {
  if (window.__wwFind || window.parent === window) return; window.__wwFind = 1;
  const P = window.parent, SKIP = 'script,style,template,noscript,textarea,select';
  const say = m => P.postMessage({ ww: 'find', ...m }, '*');
  let q = '', hits = [], cur = -1, dirty = false;

  // lit as a browser does: every match yellow, the current one orange, readable on light and dark pages alike
  const st = document.createElement('style');
  st.textContent = '::highlight(ww-find){background-color:#ffe14d;color:#000}::highlight(ww-find-now){background-color:#ff9632;color:#000}';
  (document.head || document.documentElement).appendChild(st);

  // Every shown piece of text, in page order, joined into one string so a match may cross <b>, <a> and the like.
  function search() {
    hits = []; dirty = false; if (!q || !document.body) return;
    const nodes = [], starts = []; let txt = '';
    const vis = new Map(), shown = el => { if (!vis.has(el)) vis.set(el, !el.closest(SKIP) && el.getClientRects().length > 0); return vis.get(el); };
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, { acceptNode: t => t.data && t.parentElement && shown(t.parentElement) ? 1 : 3 });
    while (w.nextNode()) { nodes.push(w.currentNode); starts.push(txt.length); txt += w.currentNode.data; }
    const at = pos => { let lo = 0, hi = starts.length - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (starts[m] <= pos) lo = m; else hi = m - 1; } return lo; };
    const re = new RegExp(q.trim().split(/\s+/).map(s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('\\s+'), 'giu');
    for (const m of txt.matchAll(re)) {
      if (!m[0].length) continue;
      const a = at(m.index), b = at(m.index + m[0].length - 1), r = document.createRange();
      r.setStart(nodes[a], m.index - starts[a]); r.setEnd(nodes[b], m.index + m[0].length - starts[b]);
      hits.push(r); if (hits.length >= 5000) break;
    }
  }
  function show(scroll) {
    const H = window.CSS?.highlights;
    if (H) { H.delete('ww-find'); H.delete('ww-find-now'); if (hits.length) { H.set('ww-find', new Highlight(...hits)); if (hits[cur]) H.set('ww-find-now', new Highlight(hits[cur])); } }
    const r = hits[cur];
    if (r && scroll) {
      const el = r.startContainer.parentElement, a = r.getBoundingClientRect();
      if (a.top < 0 || a.bottom > innerHeight || a.left < 0 || a.right > innerWidth) el?.scrollIntoView({ block: 'center', inline: 'nearest' });
    }
    say({ t: 'n', n: hits.length, i: hits.length ? cur + 1 : 0, q });
  }
  // the match to start from: the first one at or below the top of the view
  const firstInView = () => { const i = hits.findIndex(r => r.getBoundingClientRect().bottom >= 0); return i < 0 ? 0 : i; };

  new MutationObserver(() => { dirty = true; }).observe(document.documentElement, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['class', 'style', 'hidden', 'open'] });

  addEventListener('message', e => {
    const m = e.data; if (e.source !== P || !m || m.ww !== 'find') return;
    if (m.t === 'q') { q = m.q || ''; search(); cur = hits.length ? firstInView() : -1; show(true); }
    else if (m.t === 'step') {
      // the page changed since: find again, and step on from where the lit match was
      if (dirty) {
        const was = hits[cur]; search();
        const cmp = r => { try { return r.compareBoundaryPoints(Range.START_TO_START, was); } catch { return 1; } };
        const i = was ? hits.findIndex(r => cmp(r) >= 0) : -1;
        cur = i < 0 ? (m.dir > 0 ? hits.length - 1 : hits.length) : cmp(hits[i]) === 0 || m.dir < 0 ? i : i - 1;
      }
      if (hits.length) cur = ((cur + m.dir) % hits.length + hits.length) % hits.length;
      show(true);
    }
    else if (m.t === 'clear') { q = ''; hits = []; cur = -1; show(false); }
  });
  // Ctrl+F, F3 and Esc reach the find bar when you are working inside the page
  addEventListener('keydown', e => {
    const k = e.key.toLowerCase();
    if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && k === 'f') { e.preventDefault(); say({ t: 'key', key: 'f', sel: String(getSelection() || '').trim().slice(0, 200) }); }
    else if (e.key === 'F3' || ((e.ctrlKey || e.metaKey) && !e.altKey && k === 'g')) { e.preventDefault(); say({ t: 'key', key: 'next', shift: e.shiftKey }); }
    else if (e.key === 'Escape' && q) say({ t: 'key', key: 'Escape' });
  }, true);
  say({ t: 'ready' });
})();
