// A page shown small, as a picture of itself (under an answer, in the list of files). Workwood adds this at the page's
// start, before its own scripts (never to the file). A page that brings something of its own into view, by scrolling to
// it, focusing it or going to its #name, also scrolls every frame it stands in: the conversation around it would move
// away from its end, and the focus would leave the message box. Here such calls move nothing.
(() => {
  if (window.parent === window) return;
  const E = Element.prototype, none = () => {};
  E.scrollIntoView = E.scrollIntoViewIfNeeded = none;
  HTMLElement.prototype.focus = SVGElement.prototype.focus = none;
  // a page may choose what it shows by its #name: the name still changes and is told, only the scroll is left out
  window.navigation?.addEventListener('navigate', e => {
    if (!e.hashChange || !e.canIntercept) return;
    const oldURL = location.href, newURL = e.destination.url;
    e.intercept({ scroll: 'manual', focusReset: 'manual', handler: async () => { dispatchEvent(new HashChangeEvent('hashchange', { oldURL, newURL })); } });
  });
})();
