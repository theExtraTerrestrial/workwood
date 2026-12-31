# Workwood, in detail

Everything Workwood does, one feature at a time. The [README](../README.md) has the short version and how to install it.

## What works in this first version

- The sidebar has what is going on above the projects. "Needs you" is on top: sessions with a question, a plan or a
  command to approve, or that stopped, the longest waiting first. Its title and count stay when you
  scroll the list, and a click on it goes back to the top. Then come Finished (ended, and not yet looked at), Planned and
  Working; the last two are one line with a count until you open them. A session whose turn ended with a script of its
  own still running in the background counts as working, as the agent goes on when it ends; a server left running does
  not. Below are the projects, each with all its open sessions, where one of the above is only a small mark. Projects,
  Planned and Working fold with a click and stay as you left them; with the projects folded, the session you have open
  still shows. Projects keep their place; drag a heading to move one, and a new project joins at the top. A session leaves the sidebar
  when you mark it done (the Done button, the tick on its row when you point at it, or Ctrl+D), or by
  itself after 7 days untouched (Settings, "Clear quiet sessions"). Work it left
  running (a dev server, a background task) keeps it in until you mark it done;
  marked done, it leaves and the servers go on (on the Servers page). When the
  servers it started, or that run in its folder, are used by no other session in
  the inbox, the notice names them with Stop. Marking one done always offers Undo; several in a row are one
  notice ("3 sessions done") and one Undo. Notices share one place above the sidebar's foot, one at a time: a brief one
  covers a waiting update for a few seconds, and an edge behind it tells that something is there. New work in a done
  session brings it back. Sessions started in a terminal appear only while
  they are running or waiting. Ctrl+K finds any session by its name or project; History, at the
  foot of the sidebar, lists the ones that are done, each with Reopen. The compact sidebar has a
  bell for what needs you and a tile per project; a click lists the sessions. In both, a dot breathes
  slowly while a session works, and is a tick once it has finished.
  While a session is working in the app, a faint second line under its name says
  what it is doing, when Working is open.
- The agent's browser: an agent can open a page it made, or a website, and click and type there, while you watch it
  live in the side panel. Close the panel and a small picture stands above the message box while it browses, and
  leaves some 20 seconds after its last step there (Agent's browser in the ⋮ menu opens it again). A pointer shows where
  the agent goes, with a ring where it clicks. The pictures under it are the moments with something new to see: filling in
  a form is one, however many fields it has. The first
  time it goes to a site you are asked: allow it for the session, always in this project, or say no. Each address counts
  by itself, so a yes for a staging site is none for the live one. Settings, Computer use has the sites you allowed, and a
  switch to let it open any site without asking. Workwood does not ask again before a button that buys or deletes
  something, so allow a site with that in mind. Take over uses the browser yourself, to sign in for instance; the agent waits and
  sees nothing until you hand it back. Sign-ins are kept per project, apart from your own browser, and Settings clears them.
  On a phone, the page takes the phone's width while you have it. The agent can work in several tabs, click a point in the
  picture (a map, a drawing), and see which requests failed on a page you are building. It can give a site files of the
  project or ones you attached, never hidden ones such as `.env` or `.git`. What it downloads stands under its answer, where
  a click saves a copy; Workwood keeps downloads for 30 days. Websites cannot reach the servers on your computer through it.
- Planned sessions: work written down for later. A plan runs nothing and uses nothing until you start it. Ask an agent
  to plan work, in this project or another one; what it planned stands under its answer, each with Start. Or plan one
  yourself, on the Planned page. Opened, a plan is a page to read. Click the text, or Edit, to change it in the same place;
  Esc or Done goes back, what you change is kept, and Start sends it. In Up next it is locked until you press Not now. Each is for Soon or Later, and an agent can sort them when you ask (what matters, what has to
  finish first). A plan can ask for a git worktree of its own, made when it starts. The session it becomes says at its
  top which session it came from, and stands under that one in the same project, as does what still waits to start. Point
  at the session on top and press the arrow at its left to fold them to one line, such as "2 working · 1 up next". Agents plan with Workwood's
  `plan_sessions`, `planned_sessions` and `change_plan` tools; none of them starts one. With `remove_planned` an agent
  removes a plan it made itself, in that session or an earlier one of its thread, when you do not want it or it is no
  longer needed, and tells you so. Any other plan, one you wrote or changed too, it removes only when you say yes to it. So
  you can ask an agent to go through everything that is planned, and say which of those it names may go. Workwood does not
  check the words; the agent is told the rule and judges your answer. A plan in Up next, or one that a plan in Up next
  waits for, only you can remove, and a session an agent started removes only its own.
- Planning one yourself: the arrow beside the send button of a new session sets what the button does: Start now, Add to Up
  next or Plan. The button's icon shows which; for a plan, a switch in the box picks Soon or Later. Enter does the same as the
  button, and nothing is made before that. "Plan a session", on the Planned page, opens the same box set to Plan; "New
  session" opens it set to start.
  In an opened plan every change is kept as you make it, the profile, model and mode too; only the Start
  button, at the bottom beside them, starts it. In the sidebar the name Planned opens the page and its arrow unfolds the list. On the
  Wall the stack at the end of the row opens the same page as a panel, a plan opens as a window, and one saved there closes
  its window and offers Undo.
- Up next: planned sessions that start by themselves, in the order you drag them into on the Planned page. The next one
  starts when fewer sessions are working than "Sessions at once" in Settings, Sessions (3 to begin with). Every working session
  counts, yours too, and one with a background script still running; a server left running does not, nor does a
  session that waits for you. One starts at a time, nothing that runs is stopped, and one that has to wait for another
  or for its profile lets the next go first. A profile starts nothing new from the 5-hour and the 7-day usage you set
  there, and Up next pauses when no plan in it has one with room; after a reset it goes on by itself or when you press Go on. Hold keeps all of it from starting, and Not now takes one out. Starting by hand
  always works; at the number it says so first, for an ordinary new session too, and offers Up next instead.
- Any profile: with two or more, a plan can be set to it in the profile menu, instead of to one of them. Its profile is
  picked when it starts: the one with the most room, where a 7-day limit that resets soon is used first and one whose
  5 hours fill up, or where sessions work already, comes later. "Spread new plans over profiles" in Settings, Sessions (off
  to begin with) has new plans begin that way, and "Any profile may use" keeps a profile out of it. A session stays on the
  profile it started on, and the model is the plan's own.
- An agent may put a plan in Up next, or move one there, only when you say so, in your own words, in any message:
  "yes, queue the first two" is enough. A yes is for the sessions it was about, once each. Workwood does not check the
  words; the agent is told the rule and judges your answer. What a queued plan says is locked for agents. A session an
  agent started cannot queue, move or write to others until you have written in it yourself.
  With `up_next` an agent sees the order, how many work, your number, and why its plan has not started.
- Agents can also see your other sessions (`sessions`), read one (`read_session`; in another project only when you say
  so) and, with your yes, write to one (`message_session`). Such a message says which session it came from. Agents cannot
  answer another session's questions or permissions, and cannot write to one that may do more without asking than they may.
- Under an answer that planned sessions: Show on the Wall opens those it started beside it, and Bring the results back asks
  the session to read them and sum up. After you answer a session, or when it has finished, Next opens the next one that
  waits for you.
- A session in a git worktree is listed under the project the worktree was made
  from. Under the title, always in the same place, the header names the project,
  then the worktree (or the branch when there is none), then the pull request. A session whose agent
  moved into a worktree goes on there: each message you send, a handoff, and the
  terminal open it at the worktree's top, until the worktree is removed.
- The header's actions: Preview, muted when there is nothing to show, and Done
  (Ctrl+D) are always there and do not move. The rest is in ⋮, right after the
  title: Changes, Outline, Earlier sessions, Find, the chat / terminal switch,
  Serve, Open in VS Code, Open in a terminal window, Rename, and under More the
  session ID, Report a problem and Delete. A pin beside one moves it to the top
  of ⋮, where dragging changes the order; the first three also stand in the
  header, as icons. The title comes first: when it does not fit, the pins leave
  the header, then the names of Preview and Done, then Preview, which is then at
  the top of ⋮.
- A session's window on the Wall has the same header, smaller: Preview (in ⋮ when
  it is narrower than 440 px), Done, Make it large (or double-click the header)
  and Close, which only closes the window. Keep open, at the top of ⋮, stops
  another session from taking its place; a small pin under the title says so.
- The window has no title bar of its own: Minimise, Maximise and Close stand at the end of the top row (on a Mac,
  above the sidebar), and the empty part of that row moves the window. At its start a switch goes between Home and
  the Wall, in the same spot on both.
- Home: Workwood opens on it, and the switch at the top of the sidebar brings it back. The message box
  stays under it, so a new session starts there. "Pick up" shows the newest sessions, those waiting for you
  first. A command to approve or a short question is answered on its card; a command too long for the card, or an
  edit, has Review instead, which opens the session. Below are a row per profile with its 5-hour and 7-day limits
  (on hover: how fast each is being used, from the usage log Claudius and Workwood keep, and when that pace would
  reach the limit), the projects with changes
  not committed, and the pages and pictures the agents made lately. "Projects" has a card per project worked on
  this month. "Time" shows when you worked, per project or per profile: a day or a week as stretches of work you
  can step back through, or the last 30 days as a heatmap of your messages, where a day opens that day. Home opens
  with what it showed last time and updates it in place; only the very first time does it draw placeholders. A
  profile's row opens its settings. One theme is behind Home and
  the Wall, chosen with the picture at the top right or in Settings, Look: Dawn, Contour, Silk, Mist and
  Grid are calm, Plain is nothing at all, and Nebula, Constellation and Pond have your sessions in them. On the
  Wall it answers your pointer. In Constellation, a star chart, a click on a project opens its page, a profile is a
  line in the upper left, and the bar in the upper right chooses parchment, night, or as the theme.
  Two games are behind the game pad at the top right of Home and the Wall: Constellations, where you find a
  figure by drawing its lines without lifting the pen, and Pond. A new constellation comes the day after you
  found the last one; it waits as long as you like, and invented ones can be played at any time. Settings, Look,
  Games says whether new ones show on Home, or only the button, or nothing. The first time a theme shows on
  Home, and on the Wall, after Workwood starts, it comes to life for a moment; everything can be used meanwhile, and
  with Motion off it is simply there. If something in the theme
  looks old or out of place, Redraw paints it again from nothing: it is under the picture at the top right of the Wall,
  and in Settings, Look. Sessions stay plain unless you turn on "Behind sessions", and near a limit a
  soft light rises from the lower edge. A few times a year another theme may come by for some days; Home says
  so, and lets you keep your own.
- Under the message box: the profile the conversation runs on, its 5-hour or 7-day limit once that
  is 80% used (or both all the time: "Always show limits", in the profile menu and in Settings, Sessions), then model and effort, and how full the context is. Pressing the
  profile continues the conversation on another one from your next message.
- Limits: the profile menu lists every profile with its 5-hour and 7-day limits
  stacked, each bar marked with how far that window has run, and when it resets.
  A dot on the profile's name says that one of them is close to (amber) or at
  (red) a limit. Workwood reads the limits itself from Claude's usage endpoint,
  the one behind `/usage`: nothing is sent to Claude and no usage is spent. It
  reads every 5 minutes, after each turn for that turn's profile, and when you
  press the refresh button in the menu. Profiles are read one at a time, never
  side by side. A profile whose sign-in has lapsed is renewed first (see
  Profiles below); if that cannot be done, it keeps its last reading and the
  menu says why. Each reading is also written to the profile's `.usage` cache,
  where `claudius list` reads it too. On the Windows side the one account gets
  its limits the same way.
- Profiles: Workwood keeps them itself, in `~/.claude-profiles/<name>`, the same
  folders and files Claudius uses, so the two can be used side by side and see
  the same profiles, usage and history. Claudius is not needed to run
  Workwood; keep it for opening a profile in a terminal by hand. Workwood lists the
  profiles, picks the one with the most room (by Claudius's own rules), reads
  the session pool, and before a session runs on a profile wires it to the
  shared history in `~/.claude` (sessions, plans, plugins, prompt history),
  fills in the settings it lacks from the global ones, and copies over which
  projects you trusted. What was already in the profile is merged into the pool
  and kept as `<name>.pre-share.bak`, never deleted.
- Renewing a sign-in: a refresh token works once, so only one program may
  renew an account at a time. Workwood takes the two lock folders Claude Code
  itself uses for this (`<profile>/.oauth_refresh.lock` and `<profile>.lock`),
  and Claudius takes the same two, so Workwood, Claudius and Claude Code never
  renew the same account at once. Whoever gets the lock second reads the
  sign-in again and uses the renewed one instead of renewing it a second time.
  An account signed in to `~/.claude` is only ever renewed there.
- Live status: sessions working or waiting in this app, and sessions running in
  any terminal (these carry a terminal badge, and are locked while busy).
- Open a session to read its conversation. Very long ones show the recent part.
- Start a new session: New session at the top of the sidebar (or Ctrl+N in the window) opens a plain message box with your
  projects over it, and the + on a project the same with that project picked; what you had typed there stays. Home has a message box too. Pick a project and a profile, type, send.
- Send follow-up messages and stop a turn. The model and effort menus show what
  the session last ran on (read from its history, wherever it was run) and the
  next message uses the same unless you pick another; the choice is per session.
  Your default, taken from your Claude Code settings (the project's settings win over the profile's), wears a
  "Default" tag, and so does the default effort, on the line under the efforts that says what each does. A new session in a project starts on the model and effort the
  project's last session ran on: the model picker wears a dot, and a "Last session's · Use default" chip beside it (and
  the same at the top of the menu) goes back to your default.
  The context meter uses that model's window size.
  The model menu lists the models your Claude Code offers, as its own `/model` menu does: a row per family (Opus,
  Sonnet, Fable, Haiku) with its current version, always the newest, and the other versions a step further, under "Older versions"; picking one comes back, to set the effort.
  A new model shows up once Claude Code is updated (Settings, About). The star on a row makes it the profile's
  default: a family is saved as its alias (`"model": "opus"`), so the default follows new versions; an older version
  is saved as its id (`claude-opus-5-5`) and marked "Pinned". When what you picked differs from your default, "Make …
  the default" at the bottom of the menu saves the model and effort together. A default of `opus[1m]` is shown as
  plain Opus: a Claude 5 model has the million-token window anyway.
  On a profile's page in Settings, Model sets the same default: a family, which moves to each new version, or a
  version to stay on; "Let Claude Code choose" takes the setting out. A new session whose project last ran on an
  older version of the family your default follows starts on the newest.
- The permission mode (Ask, Accept edits, Plan, Auto) has its own picker next to
  the model; Shift+Tab in the message box cycles through them, as in Claude Code.
  A change applies at once, even mid-turn; a permission card already waiting stays
  until you answer it. It shows the session's real mode (from its history, or the
  profile's `permissions.defaultMode` for a new session), and "Make … the default"
  writes that setting into the profile's own Claude Code settings. Bypass is listed
  only once "Offer Bypass mode" is on in Settings, Sessions.
- Cards for questions, permissions and plans, and for a turn that stopped on a
  limit, a lost sign-in or an error (with "continue on another profile"). A permission has Allow once (Enter) and
  Deny (Esc); "Allow more" holds what Claude Code offers beyond that, for the session or always in the project, with
  the rule it adds. A plan has Approve and Keep planning, and "Approve, but ask before each edit" under More.
- Compact sidebar: in a window narrower than about 1000 pixels, or when a side
  panel would squeeze the conversation, the sidebar becomes a strip: a tile for each of Needs you, Finished, Planned and
  Working that has any, with its count, then a tile per project; hovering a tile shows its name. The button at the top of
  the sidebar, or B, switches between the two at any width.
- Writing while the agent works: a message sent mid-turn waits in a queue on
  top of the message box until the agent finishes the step it is on. Then the
  agent reads it before its next step, or runs it as the next turn. Until then,
  ↑ in an empty box (or the pencil) takes it back to change it, and "Send now"
  (or Ctrl Enter in an empty box, for the first one waiting) cuts the current
  step short and sends it at once. The send button stops the
  turn only while the message box is empty; Esc stops it either way and keeps
  what you typed (unless a menu, card or find bar is open: Esc closes that first).
  Above the message box, a line names what the agent runs in the background
  (servers are on the Servers page instead); a click opens it to a row per task
  with Output (Steps for an agent) and Stop, and closes it again.
  Stopping ends only the turn: what the agent left running in the background
  goes on, and has its own Stop. Under Interrupted a line says what still runs,
  with Stop them too; Shift+Esc stops the turn and all of it at once, and the
  tray has Stop all when two or more run. Servers Workwood started run on.
  When Claude Code does not answer a Stop (it has hung), the working line says so
  after a few seconds and offers Force stop; Stop and Esc then do the same. It
  closes Claude Code with everything it started (commands, agents, language
  servers), killing what will not go. The conversation is kept, and your next
  message carries on from it.
- Long conversations: marks along the right edge, one per turn, jump to that
  turn; Outline (in ⋮, or pinned to the header) opens an outline of the turns that you
  can search: every message, yours and the agent's, or only one of the two (All,
  You, Agent). A result leads to the message itself.
- Context: the figure under the message box opens what fills the agent's
  context, as Claude Code counts it, with two ways on: "Continue in a new
  session" (a handoff) and "Summarise to make room" (Compact).
- Handoff: a separate model reads the whole history and writes where the work
  is, what was decided, what was tried and failed, and what is open; every
  message you wrote, your answers, the files changed and the failed commands go
  along word for word. A new session starts from it, and the agent can search
  the earlier sessions with a `recall` tool. Auto (in Settings, Sessions) picks
  Haiku for short sessions, Sonnet for most and Opus for long or intricate ones;
  the model under the action changes it for one handoff. From 400k tokens (or ¾
  of a smaller window) a strip above the message box offers it; `/handoff`
  works any time, and words after it become the new session's first message.
- Threads: the sessions of a handoff read as one conversation, listed once in
  the sidebar by the newest, which also counts the servers and background work
  the earlier ones left running. When such work ends, the newest session gets
  the news and goes on with it; the earlier ones stay asleep. The one before shows above, dimmed; older ones wait behind a line. The outline groups the
  turns by session and searches all of them; picking an old turn shows its
  session on its own, with "Back to now".
- Each step is an item: an icon, what it does in a few plain words ("Edited app.css,
  then ran the tests"), its time and how it ended. A click shows the command itself.
- A command that chains several is an item for each part while it runs: the ones done
  have a tick, the one running is lit with its own clock, the ones to come are faint.
  Done, it is one line again; when a part fails, the items stay and show which one.
  (macOS and Linux, WSL too: Workwood looks at which program runs.)
- Files a shell command made (a screenshot, a page written by a script) get
  preview cards too, when the command names them.
- New session: the project menu also takes a typed folder or "Browse…".
- "Open at login" (Windows window): in Settings, General. The project folders are there too: a row each, with one
  to add another. Every folder inside them shows as a project.
- Compare: when the agent asks a question about things it made in the same
  turn, the options become pictures of them, and you pick by clicking one. Each
  option is matched to the file its wording names (or to the text the agent
  attached to the option). Two or three pictures sit in a row and four go two by
  two; with five or more, the options stay rows with a "view" link. An option
  with nothing to show stays a row under the pictures, and in a narrow window
  the pictures shrink into rows. The button in a picture's corner opens it large
  beside the question; there the tabs pick the option, a pick changes the tab,
  and "Side by side" shows up to three at once. If nothing can be matched by
  name, "Look at the files it made" opens the turn's files under their own names.
- Previews: pages, images, videos and PDFs the agent wrote appear as cards under
  its reply. A card opens the file at full width (beside the conversation while
  a question waits there); the header button opens it as a side panel. Either
  way you can step through everything the session made, switch between full
  width and side panel, or open it in your browser. N opens and closes the
  side panel, M switches it to full width and back, ← and → step through the files.
  Ctrl+F (or the magnifier in the preview's header) finds words in a previewed
  page, from the window or with the page focused: every match is lit, Enter and
  Shift+Enter (or F3) step through them, and Esc closes the bar. Text selected in
  the page is searched for straight away.
- The window opens where you left it, at the size you left it (and maximized,
  if it was).
- Links in replies open in your browser. A GitHub pull request or issue shows as
  a chip with its number (and its repository when it is not the session's), its
  icon coloured by what it is now: open, draft, merged or closed (asked of `gh`
  when the link appears and when you open the session; without `gh`, a plain
  chip). A port on this PC (`http://localhost:5173`, or `localhost:5173` on its
  own) shows as a port chip, green while something answers there and grey
  once nothing does. Any other address is a link. Pointing at one shows where
  it goes (and a pull request's title) with Copy; a right-click offers Open in
  browser and Copy link. The newest pull request the session's answers linked
  sits beside its title; +N beside it lists the others.
- Session actions, from the "…" on a session or a right-click:
  - Rename: saved in the session's history the way Claude Code's `/rename` does,
    so the name also shows in `claude --resume`.
  - Open in VS Code, and Open in terminal (resumes the session under its own
    profile in a new Windows Terminal tab; set `WORKWOOD_TERMINAL` to a command
    of your own, which is called with the folder and then the command to run).
  - Mark done: takes the session out of the sidebar in Workwood only (kept in
    `~/.config/workwood/state.json`). Nothing is deleted.
  - Delete: after a confirmation, removes the session's transcript and its
    subagents' transcripts from `~/.claude/projects`. This cannot be undone.
    A session that is working, or open in a terminal, cannot be deleted.
- Servers: a dev server and its companions (a worker, a queue) running in any
  of your projects' folders (a checkout or a worktree), whoever started them:
  Workwood, the agent, or you in a terminal. They stay out of the message box.
  - In a session, one press on Serve in ⋮ starts all the folder lists; the arrow
    in its row opens the list, to start one. While they run the row shows the first
    one's port and how many more, with a red dot when one stopped with an
    error. The list has this folder's servers, running or not, then those
    running elsewhere. Open opens the page; a row opens a drawer with what it
    is, its page, who uses it, Restart, Stop and the output Workwood holds.
  - The first start in a worktree runs its setup. When that fails, or a server
    stops with an error, it says why, and Ask the agent to fix it writes the
    message for you to send.
  - Where the agent served, its answer has the same rows, as they are now.
  - Servers, beside Settings at the foot of the sidebar, counts those running and opens a
    page with every folder that lists or runs servers, by project: each server
    once, the sessions that use its folder, Stop all or Serve. Stop unused
    stops those no session in the sidebar uses (never yours from a terminal).
    A project that lists none has Ask an agent to list them, which writes the
    message. Esc closes the drawer, then the page.
  - A server's front page shows small beside its name. Workwood asks for it once,
    when the port opens, and only of servers it or an agent started or the
    folder lists. A page that does not allow being shown inside another (Rails
    does not, unless told to) has a plain mark instead.
  - A group (Foreman, `bin/dev`) shows what it started under it. Stop asks
    first for one you started in a terminal, and stops the whole group. Workwood
    finds them by the ports they listen on and the folder they run in; a
    process with no port (a worker) counts when it runs beside one that listens
    or matches a Procfile line.
  - In the sidebar, a session's background chip shows a network icon when its
    servers (started by its agent, or from it in Workwood) are among what runs;
    the tooltip names them and their ports.
  - A project lists its servers in a `Procfile.dev` or `Procfile` (one
    `name: command` a line), and may add `.workwood/servers.json`:
    `{ "procfile": "Procfile.dev", "setup": "bin/worktree-setup",
    "teardown": "bin/worktree-teardown", "open": "web" }` (all optional; //
    comments allowed). Then Serve in ⋮ (the page, the
    session's menu in the sidebar, or `/serve [name…]`)
    runs them, each on a port of its own: a block of ten for each folder, the
    same every time, from 3100, given as `PORT` (use `$PORT` in the Procfile).
    They also get `WORKWOOD_WORKTREE`, `WORKWOOD_BRANCH` and
    `WORKWOOD_CHECKOUT`. The setup runs once per worktree before the first
    start (copy the shared dev database, pick a Redis namespace); when the
    worktree is removed, its servers stop and the teardown runs from the
    checkout it was made from. Workwood holds their output (in
    the drawer) and can restart them.
  - The agent in such a project is told to use `workwood serve` instead of
    starting servers itself: `workwood serve [name…]` starts them and waits
    until they are up, printing their addresses; `--status`, `--logs <name>
    [lines]`, `--restart [name…]` and `--stop [name…]` do the rest. Above the
    answer of the turn that started them, a line has the folder's servers as
    they are now; click it for a row each. Servers
    Workwood started keep running after the session; quitting Workwood asks
    first, then stops them.
- Terminal view: the chat / terminal switch (in ⋮, or pinned to the header) shows the session's
  real Claude Code terminal inside the window. It keeps running while you look
  at other sessions. A session has one owner at a time: the terminal waits for
  a chat turn to end (or you stop it), and sending a message in the chat closes
  an idle terminal. Leaving Claude Code (`/exit`) returns you to the chat.
  Ctrl+Shift+C copies the selection.
- Changes view: Changes in ⋮ (with the number of changed files; pinned, on the
  corner of its icon in the header) opens a read-only list of what differs from the project's last commit, new
  files included, and each file's diff. It shows only for projects that are git
  repositories, and updates as the agent works; the refresh button picks up
  changes made elsewhere.
- Skills: type "/" in the message box for the skills and commands this session
  has, filter by typing, and pick with Enter or Tab. The lightning button in the
  header lists them all by source (project, yours, plugin, built in); a click
  starts a message with one. The list is what Claude Code itself reports for the
  folder and profile; it is read without sending anything or creating a session.
- Attachments: the paperclip, a paste, or a drop onto the window adds files to
  the next message (up to 10, 20 MB each). Pictures are sent to the agent as
  pictures, and very large ones are scaled down first. A file that is already
  on disk is not copied: the message names its own path and the agent reads it
  from there (the Electron window only; Edge cannot tell where a file lives).
  Anything else, such as a pasted picture, is saved under
  `~/.cache/workwood/attachments`; copies are cleared after 30 days.
- Zoom: Ctrl + and Ctrl − (Cmd on macOS), or Ctrl with the mouse wheel, make the whole window bigger or smaller in
  browser steps from 50% to 200%; Ctrl+0 goes back to 100%. The size is kept for next time (Electron window; Edge
  zooms by itself).
- Dictation: the mic button (or Ctrl+Shift+Space, from anywhere) records, shows what it has heard so far while you
  speak, and puts the text in the message box after what you typed; nothing is
  sent until you press send. Escape discards the recording. Speech is turned
  into text on this machine by a Whisper model (about 240 MB, downloaded once on
  first use into `~/.cache/workwood/models`); no audio leaves it. English by
  default: pick another language in Settings; `WORKWOOD_STT_MODEL` names another model.
  With an NVIDIA graphics card (Linux or WSL), Settings offers "Better dictation":
  Whisper Large v3 Turbo on the card, more accurate and faster. Download gets it
  once (about 2.7 GB: the model, and NVIDIA's CUDA 13 and cuDNN 9 libraries from
  their PyPI packages, pinned and checked by hash, into `~/.cache/workwood/cuda`),
  then turns it on; a switch after that. If the card cannot be used, dictation
  says why and goes on with the standard model.
- Hover notes: every button and path has one, in Workwood's own style rather
  than the browser's: a name, sometimes a line on what it does, and its keys.
  Single keys (B, N, M, and ← → in a preview) work whenever you are not typing in a field or
  the terminal.
- Settings (the gear, bottom left, opens it): theme, the profile new sessions start on,
  when quiet sessions clear themselves, the dictation language, your profiles with their usage,
  the skills with what each is for, reports of when you worked, and versions.
- Settings, About: the versions of Workwood, Claude Code and the Agent SDK. Workwood looks for a newer Claude Code
  on npm (on the channel Claude Code follows, `autoUpdatesChannel`) when it starts and every three hours, and runs
  `claude update` when there is one: Claude Code started by Workwood does not update itself. When Claude Code's own
  updates are off (`autoUpdates` false in `~/.claude.json`, or `DISABLE_AUTOUPDATER` set), Workwood leaves it as it
  is, About says so and where, and "Update" runs `claude update` when you choose; the gear shows a dot meanwhile and
  opens on About, as it does when an update failed. A card above the gear tells of it too (with Update and Later,
  which hides it until the next version), and after Workwood updated Claude Code by itself, says to which version. New messages use the new Claude Code, a session already running
  keeps the one it started with. A newer Agent SDK is only noted: it comes with a
  Workwood update.
- Managing profiles: Settings, Profiles lists them with their limits; one opens on a page of its own.
  - "Add a profile" takes a name and runs Claude Code's own sign-in
    (`claude auth login`) for a new folder, in a terminal inside the dialog. The
    profile is listed once the sign-in has landed; if it does not finish,
    nothing is left behind.
  - "Sign in again" does the same for an existing profile. The old sign-in is
    set aside first and put back if the new one does not finish. For the
    profile `~/.claude` is signed in to, the new sign-in goes there too. A turn
    that stopped because a sign-in lapsed has the same button on its card.
  - The pencil renames a profile in place (Enter saves, Escape cancels); the bin
    removes one after asking. Removing deletes the profile's sign-in, settings
    and usage history; sessions and the shared history stay. The profile
    `~/.claude` is signed in to cannot be removed (switch with Claudius first),
    and a profile cannot be renamed or removed while a session is using it.
- Dark and light theme (Settings, Look).
- Your phone, on your home Wi-Fi (Settings, Phone; off until you turn it on). Scan the code with the
  phone's camera; a setup page walks it through trusting this PC (Workwood makes its own certificate
  authority, limited to home-network addresses) and opening the app. Each phone gets its own key, which
  Settings can revoke. Three buttons at the bottom: Home, New and Sessions.
  Home shows what waits for you (up to three, answered there), what is working, what finished since you
  looked, each profile's limits and the servers; the gear opens this phone's own settings (notifications,
  light or dark, its name). In Sessions, swipe a row to the left for Pin and Done, or all the way for Done,
  which can be undone; the search looks through every session. In a session, the line under the message box
  always shows the profile and its limits, the model and how full the context is; tap it to change them.
  ⋯ has the rest: continue in a new session, rename, pin, done. Previews fill the screen: swipe sideways for
  the next, and Point to tap something and say what to change. When the PC does not answer, the phone says so,
  shows what it last knew, and comes back by itself.
  Notifications (a session needs you, a turn ends, work stops, a limit clears, and
  three more that start off) go through the phone's push service, encrypted end to end. No account and
  no outside server; it works while this PC is on and Workwood is open. Inside WSL, the Windows window
  opens the port on Windows (Windows asks once) and passes connections through to the service. Set up
  once: pairing, certificates and notifications outlast restarts. Where the phone finds the PC by its
  name (DESKTOP-AX.local), the app opens there and keeps working when the router gives the PC another
  address; a phone that knows only the old address is marked in Settings, and Pair again makes a code
  that pairs it again as itself, keeping its name and notifications.
  A server on this PC that a reply or the servers' list links to (`localhost:5173`) opens on the phone at the
  PC's address: Workwood passes it through a port of its own (from 47453), and lets in only a paired
  phone's browser, so the server is not open to the rest of the Wi-Fi. Inside WSL the Windows window
  opens those ports too.
- **At the PC or away.** While you are at the PC, a notification that comes while you are using it
  (input in the last 10 seconds) is not sent at all: you are there. One that comes while the PC is
  quiet waits a minute, then goes. If you use the PC during that minute, or handle it there (you answer
  it, or open its session), it is never sent and its ring goes at once; one for the session already
  open in front of you is not sent. With no keyboard or mouse input
  anywhere on the PC for 5 minutes (or 2, or 15), or with the PC locked or asleep, you are away and
  notifications go at once. A mark in the sidebar's footer says which: Here, a ring running down to one
  that waits, or Away; click it for Away now or I'm here. Settings, Phone has the same switch, and can make it Don't send or Send
  at once while you are at the PC, and the phone's Home says whether the PC has you.
- **Finished means finished.** A turn that ends with a script still running in the background sends no
  notification yet: it comes once the script has ended and the agent has nothing left to do. Servers left running don't count.
- **Notifications on this PC.** The Workwood window shows the same news with the system's own
  notifications (the Windows toast and Action Center), whether or not a phone is paired. Nothing for
  what is in front of you: with Workwood behind other windows or minimised you hear of everything turned
  on; with it in front, only a session that needs you and is not the one showing. A click brings
  Workwood to the front on that session, and a newer one from a session replaces its older one. While a
  question waits, Workwood's taskbar button glows until you look at the window or it is answered. Settings,
  Notifications turns each kind on or off for this PC (a phone chooses its own) and sends a test. On
  Windows they need the Start-menu shortcut to carry Workwood's app ID; the window adds it when it
  starts. A browser tab and the Linux window under WSLg show none.

Not yet tried on a real machine: the macOS app.
On Windows, Workwood is installed from WSL only.
