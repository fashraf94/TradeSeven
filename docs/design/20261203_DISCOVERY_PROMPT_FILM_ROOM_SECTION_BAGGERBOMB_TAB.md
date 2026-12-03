Discovery prompt — the Film Room section and its BaggerBomb tab (read-only)
From: the Film Room chat (Fable), 3 Dec 2026 · For: a fresh local Claude Code session (Opus), fresh worktree from `main` · Branch: `claude/film-room-section-phase0`
Attach with this prompt: `Film Room Colour Back (standalone).html`, the Film Room's design of record.
Commit, on the branch: this prompt as `docs/design/20261203_DISCOVERY_PROMPT_FILM_ROOM_SECTION_BAGGERBOMB_TAB.md`, and the attachment as `docs/design/20261202_FILM_ROOM_SECTION_MOCKUP.html`.
What this is
The Film Room becomes its own section of the app, with two tabs: Ideas portfolio and BaggerBomb. The founder has accepted the design in the attachment.
The first build is the section's shell and the BaggerBomb tab. That tab is made from the tape that battles already write. It waits on no other chat. The Ideas portfolio tab waits on a view the Practice Field chat builds later, so in the first build it shows a plain "not yet" state.
This session finds out what the first build needs, so its spec is written from the code and not from the mock-up.
Read-only. No change to app code, flags, rules or indexes. No Firestore write, no model call, no EODHD call. You add three things: the report, one census script, and that script's test.
What the first build will hold
Read the attachment's frames named "BaggerBomb" first. In plain words:

* The section's home: the heading "Film Room", two tabs, and an "Earned" entry.
* The BaggerBomb tab: three sub-tabs, Behind, Close and Ahead, the score at the moment of a swap.
* Two tracks in each: "Its own swaps" and "Stall-rule swaps".
* A bar of ten on each track. Each swap fills one place: green and filled if it beat holding, red and hatched if it trailed.
* A track's page: a chart of the ten results, and a tile for each swap that opens that game's page at that pin.
* A breakdown when a bar is full, which splits the ten on a recorded fact and points to one setting: the tempo dial or a lean.
* A divider on a bar where the tempo or a lean changed.
* A strip of recent games, each a small picture of its two score lines. A tile opens the built game page.

Not in the first build: the "Equipped" row, any setup or variant, and everything on the Ideas portfolio tab.
Rules

1. `git fetch origin`. Fresh worktree from `origin/main`. Record HEAD.
2. Read `docs/BUILD_RULES.md` first. It is binding.
3. Never print a uid, an email, a battle id or a secret value, in the report, the script's output or the terminal.
4. You do not run the census against production. You write it and test it on fixtures. The founder runs it.
5. Do not create, edit or finish a battle to make data.
6. Give a `file:line` for every claim. Mark each claim VERIFIED (you read the code) or INFERRED.
7. If any step would write to production, or needs a secret you would have to read, STOP and report.
8. Open a draft PR with a Hold line. Do not watch, poll or fix CI. The founder merges nothing from this branch: the first build starts from it.

Part A — the section's place in the app

1. The navigation. `src/components/Navigation/BottomNav.jsx` and `DesktopSidebar.jsx` hold a "News" entry. What does it take to show "Film Room" in that place for a named list of players, and "News" for everyone else? Name the precedent: how Explore's allowlist switch gated its entry (PR #1137).
2. The router. `src/App.jsx` renders `FilmRoomRoute` when `screen === 'filmRoom'` and a battle is set. List every caller that opens it. For each, say what it should open once the section exists: the section's home, or that game's page.
3. The back label. `filmRoomBack.js` decides where "back" goes. What changes when a game's page is opened from the section's strip?
4. The switch. Propose the switch's name and its three values, following `FILM_ROOM_FLOW_MODE`. List every guard, census or inventory test that pins the Film Room's flags and would need a new row.

Part B — listing a player's games

1. The query. How does the app list one owner's finished battles today? Give the collection, the fields, the index and the rule.
2. Which have a tape. Which kinds of battle does the tape writer cover? What does a game without a tape look like to a reader?
3. The cost. For a player's last 10 and last 30 games: how many documents, and how many bytes at the sizes `tapeSize.js` allows, would a phone read to fill the tab from the tapes directly?
4. A server-built view. The Practice Field's book view and the Film Room's `debriefs` record are both built by the server and read by the owner. Describe the smallest such record that would hold what the tab shows, who would write it and when, and what it would cost. Recommend one of the two ways.

Part C — what a swap carries
For a row of the tape's `actions[]`, state exactly how each of these is computed from stored fields, and when it can't be:

1. Who made it: the agent, the stall rule, the platform, the game plan, or unrecorded (`EXIT_MECHANISMS`, `exitMakerOf`).
2. The score at that moment: which `checks[]` row is the right one for an action's `tickSeq`, and both totals on it. What a battle with no opponent score gives.
3. Whether it beat holding, and by how much: from `replay.holdPath` and `replay.swapPath`. Give the unit, the end point compared, and every coverage state that makes the answer unavailable or partial.
4. Whether it fell in the session's last hour.
5. The tempo in force at that tick, from the tags the tape keeps.
6. The leans equipped at that time. Is that recorded with the battle, or only on the agent as it stands today?
7. A battle of several days: does a swap's replay run to the end of its day or the end of the battle?

Part D — the census
Write `scripts/census-film-room-section.mjs` and `scripts/census-film-room-section.test.js`.

* Follow `scripts/census-film-room-b1.mjs` for the write-grep gate, the credential lookup, the sanitised error line and the usage line. Reads only. Counts only. Owners and battles are labelled by order of appearance, never by id.
* Test the gate and the counting core on fixture tapes. Do not run the script against production.

It prints:

1. taped battles, tape days and owners, as counts;
2. swaps in all, and by maker;
3. swaps by replay coverage: complete, partial, unavailable;
4. swaps with no opponent score at their check;
5. the gap between the two scores at each swap, as a distribution: the count within 10, 25, 50 and 100 points, and beyond;
6. for each of three provisional rules for "Close" (within 10, within 25, within 50): the six cells of Behind, Close and Ahead by "its own" and "stall rule", each with its count that beat holding and its count that trailed;
7. swaps a game: the least, the middle and the most;
8. swaps in the last hour, with how many beat holding;
9. the tempo values seen at swaps, as counts;
10. for each owner, by order of appearance: finished taped games, swaps, and the fullest of the six cells. This shows how long a bar of ten takes.

Part E — the settings a breakdown points to

1. The tempo dial and the leans: where each is set, where a battle reads each, and whether each reaches both the casual clone and the tiered battle.
2. The door. The Film Room's cards link "Set" to the Forge's dial. Name that door and what it needs to open at the dial, and at one lean.
3. When a setting changed. The design draws a divider on a bar at the swap where the tempo or a lean changed, and lists "A setting · Changed {date}" under Earned. Is a change's date recorded anywhere? If not, what is the smallest honest source: the tempo recorded on each tape, a lean's `equippedAt`, or a new record? Say who would own a new record.

Part F — what the section must remember

1. A bar and its number can be counted from the swaps. Confirm nothing needs storing for "Bar 2" and "First 10: beat holding 3".
2. "Breakdown ready" and its gold dot clear when the breakdown is opened. `filmRoomSeen.js` keeps a seen mark on the device. Is that enough, or does the mark need to follow the player across devices?
3. Can the first build keep no new store at all? List anything that forces one.

Part G — what can be reused

1. The game page's model and chart (`filmRoomFlow.js`, `FilmRoomFlow.jsx`): can the strip's small pictures be made from `flowOf` and `layoutOf`?
2. The kit and the copy module (`FilmRoomKit.jsx`, `filmRoomCopy.js`), and the copy inventory test.
3. The portfolio hub's parts: its tabs, its sub-tab chips and its tiles, built in the hub's slices. Which are shared components, and which are private to the hub?
4. The fixtures and the harness: the Sep 23 tape, `battleOf`, `readersOf`. What does a fixture of several games need?

Part H — the screens that exist
For Glance, Study, My cards, the deep dive and the tape: say what each is reached from today, and what reaches it once the section is on. The founder has ruled that the full tape stays behind one door on a game's page, and that the cards stay held back on the allowlist.
Part I — what the trader game will change
Read the trader v1 spec on `main` under `docs/specs/`. List every tape field in Part C that it renames, replaces or stops writing. The build will put those reads behind one adapter.
Part J — the build's size
Propose slices for the first build, each small enough for one session and one review, in the order they should land. Say which can run side by side.
The report
Write `docs/audits/20261203_PHASE0_FILM_ROOM_SECTION.md`:

1. In plain terms, half a page. The founder doesn't read code. Say what is ready, what is missing, and the one thing most likely to change the design.
2. Parts A to J, each opened by one plain sentence.
3. The founder's questions, numbered FQ-1 onward. Each has the choice, your recommendation and what it costs. Include at least:
   * where "Close" ends;
   * whether a swap with a partial replay fills a place;
   * whether a game with no tape appears in the strip;
   * phone reads or a server-built view;
   * where the date of a setting's change comes from.
4. The census: the exact command for the founder to run, and an empty table for its printed counts.
5. Found outside the task.

Print the branch, the HEAD, the PR's number and the report's path. Stop.
