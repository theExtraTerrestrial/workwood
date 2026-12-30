# Working on Workwood

## Work in a worktree

Several sessions often work on Workwood at once. Unless the user says otherwise, each session makes its changes in its
own git worktree, never in the main checkout:

- Before the first edit, move into a new worktree on a new branch named for the feature (the `EnterWorktree` tool, or
  `git worktree add .claude/worktrees/<name> -b <name>` and work from there). Reading and answering questions need none.
- A new worktree has no `node_modules`. Link the main checkout's instead of installing again:
  `ln -s ../../../node_modules node_modules` from the worktree's top (`.claude/worktrees/<name>`). Tests then run there
  as usual with `npm test`.
- Never run `npm install`, `npm ci` or `npm uninstall` through that link. The folder is shared by the running Workwood
  and every other worktree, and npm makes it match this branch's `package.json`, removing what `main` or another
  branch needs (the running Workwood then fails on a missing package).
- A feature that adds, removes or changes a dependency gets its own `node_modules`: remove the link (`rm node_modules`,
  never with `-r`), then `npm install` in the worktree. After merging it, run `npm install` in the main checkout so the
  running Workwood has the new package.
- The Workwood the user is running comes from the main checkout, so changes show in it only after they are merged.
  Previews of pages in the worktree (design rounds) work as they do in the main folder.
- When the feature is done and its tests pass, say so and offer to merge it into `main` and clean up. Only on a yes:
  commit in the worktree, rebase it on `main` (other sessions may have merged meanwhile; rerun the tests after),
  merge with a fast-forward, push `main` to GitHub (`git push origin main`), then remove the worktree
  (`git worktree remove`) and delete its branch. Never merge or remove a worktree without asking. If the push is
  refused because `origin/main` moved, pull with a rebase (`git pull --rebase origin main`), rerun the tests, and push
  again; never force-push.

## Versions

Workwood follows Semantic Versioning (MAJOR.MINOR.PATCH) in `package.json`; Settings, About shows it. Every merge
into `main` raises it, in its last commit, in both `package.json` and `package-lock.json` (by hand: `npm version`
would run npm through the shared `node_modules` link).

- PATCH (0.2.0 → 0.2.1) is the default: fixes, small changes, docs, tests.
- Weigh the change. A new feature someone would notice, or a clear change in how something works, fits MINOR
  (0.2.1 → 0.3.0); something that breaks how Workwood is installed, set up or used, or drops a feature, fits MAJOR.
  When it seems more than a patch, say which and why when offering to merge, and ask; raise it so only on a yes,
  otherwise raise PATCH. The user may also say up front that a change is MINOR or MAJOR.
- A MINOR or MAJOR release is tagged on the merged commit (`git tag -a v0.3.0 -m "<what is new>"`) and the tag is
  pushed with `main` (`git push origin main v0.3.0`). Patches are not tagged.

## Styles

`ui/css` has a file per component, and `ui/css/README.md` the few rules that keep them apart. In short: a name (class or
id) belongs to one file, which lists it in its first line, and only that file styles it; every selector goes through a
name its file owns. A new component gets a new file with a readable name of its own. `npm test -- styles` checks all of
it in a second. A clash is fixed by giving things their own names, not by a test for that spot.

## Tests

The tests are in files by area, which run side by side, each with its own home, service, ports and browser page
(`tests/harness.mjs`). A full run takes under two minutes and keeps the computer busy, and other sessions run theirs too:

- While working, run only the files your change touches: `npm test -- wall themes`. Run the whole suite
  (`npm test`) once, before offering to merge, and again after a rebase that brought in other changes.
- `service` is the service without a window; `conversation` a turn, its cards and new sessions; `reading` answers,
  attachments, dictation, reading aloud, find and rewind, Home and Reports; `window` the sidebar, the header, threads,
  limits and Settings; `wall` the Wall and notifications; `themes` backgrounds and games; `servers`; `phone`; `styles` reads the style files.
- A new test goes in the file of its area and sets up what it needs itself: it cannot count on another file, and should
  not on the test above it. Ports come from `sb.ports` (a hundred that are this file's alone), never a fixed number.
- Wait for the thing itself (`until`, `waitForSelector`), not for a time. To get past an animation use
  `Scenes.pass(seconds)`; to prove that nothing comes, check several cases and wait once at the end.

## A test that fails now and then

- A failing test (`phone`, `copy` and `uninstall` aside) leaves its evidence in `<tmp>/workwood-test-failures/<run>/<test>/` (the fake
  agent's log, the service's events and stderr, and any step of the clock; a window test adds a Playwright trace and a
  screenshot). Read that first.
- This computer's clock steps back up to a second now and then (WSL). Code that decides by how long something took, or
  which of two things came first, uses `performance.now()` or a counter, never two `Date.now()` readings. Dates that are
  shown or saved stay on `Date.now()`.
- Use `npm run test:stress -- "<part of a test's name>" [runs] [--before N]` only when the evidence is missing or does
  not explain the failure, and to confirm a fix. It is never part of `npm test`.
