# The styles

One file per component. `tests/styles.test.mjs` holds the files to these rules (`npm test -- styles`, a second).

- **A name has one owner.** A file's first line, `/* owns: ... */`, lists its names: classes as they are, ids with `#`.
  Only that file styles them. When a name is taken the check says by whom: pick another, readable one.
- **A name means one thing in its file too.** No line may be overridden by a later rule for the same name: that is a
  second thing by the same name, which gets its own, or what a redesign left behind, which goes. Restyling something
  means changing its rule, not adding one below it.
- **Every selector goes through a name its file owns.** Short words for parts and states (`.t`, `.on`, `.hot`) belong to
  nobody and are only used under or on an owned name: `.hstrip .t`, never `.t`.
- **How it looks elsewhere is its own business.** `.main.home .composer` stands in `composer.css`: the last named thing
  in a selector says which file it goes in.
- **Shared controls** (buttons, tiles, menus, switches) are in `controls.css`. Another file may adjust one under a name
  of its own (`.hstrip .ib`), never by itself (`.ib`).
- **Nothing reaches into a holder.** `.composer b` would style every component in the composer; name the part, or use `>`.
- **States of the whole page** are called `page-...` (`page-phone`, `page-bar`) and are in `page.css`.
- **A new component** gets a file here and a line in `ui/app.css`, the list. `page.css` and `controls.css` come first; of two
  rules that weigh the same, the later file wins.
