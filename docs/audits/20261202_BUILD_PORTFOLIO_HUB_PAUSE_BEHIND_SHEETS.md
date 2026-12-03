# Build report: the band's figures pause behind every sheet (Amendment I PH-96)

**Run:** 2 Dec 2026. **Branch:** `claude/portfolio-hub-pause-behind-sheets`, cut from `main` `f84c8697` (the merge of #1144) after `git fetch origin`. **Head:** `8330af2c`, two commits: the change (`39c09612`) and the rows for three more sheets (`8330af2c`, test-only; see R-6). **PR:** [#1145](https://github.com/fashraf94/TradeSeven/pull/1145), draft, on Hold.

## Two questions for the direction chat

- **Q-1. The desktop's site is a new switch ternary, not an existing arm. Keep it?**
  - The brief said "inside the switch's existing arms". The phone's site (`CommandCenterHub.jsx:513`) is inside one. The desktop's (`:720`) is not: it is the stage element both hubs share, outside any arm.
  - So the book layout's pause there is a new literal ternary on the switch and the book layout, with today's pause as its off arm, word for word. It is the same shape `selectedArea` uses seven lines above (`:713`).
  - Cost: one more switch site (the bundle guard's count, 22 → 23) and one pinned line moved (`agentFormFlags.test.js`).
  - It folds away: with the switch off the build is byte-identical to `main` (64 of 64 files).
  - The alternatives are worse:
    - read the book layout without the switch, which puts that read into the switch-off build, so the way back fails;
    - split the stage element into both arms, which duplicates the stage.
- **Q-2. Commit this report to the branch?**
  - The branch is nine files, one under the ten-file review threshold (BUILD_RULES §2). BUILD_RULES §8 names exactly this creep on a small task.
  - So this report is kept outside the branch: in the PR's body and in Documents\claude-reports.
  - Committing it to `docs/audits/` with its `docs/README.md` row makes 10–11 files, and the review becomes mandatory.

## Verdict

| Item | Result |
|---|---|
| The change | In the book layout, both band figures now pause while any sheet is open, as well as behind the cover and the deploy ceremony. This holds on the phone and on the desktop. They move again once the last sheet closes. |
| The armory's own centre figure | Stays live. Behind the armory the engine draws one view: the centre. |
| A player with no book | Today's hub, unchanged. |
| Motion guard; effects, timers, listeners, observers | Motion guard unchanged. No effect, timer, listener or observer added. |
| Every sheet the book layout opens | 13 on each shell. Each has a row on the phone and the desktop (§2). |
| Full Linux suite, at `8330af2c` | Exit 0: 1,754 files, 41,494 rows, **0 failed**, 227 skipped |
| `lint:gate`, at `8330af2c` | Exit 0 |
| `test:rules`, at `8330af2c` | Exit 0, 889 of 889 |
| The way back (switch off, this head vs `main`) | **64 of 64** non-map files byte-identical, at `39c09612`. The second commit changes no file the build reads. |
| Headless Edge, 390 and 1440 | **Pass.** Behind each of the 12 sheets the harness reaches, both figures pause. On the Loadout that four of them close back onto, they stay paused. They move again once the last sheet closes. The Scouting Board is jsdom-only (§5). |
| Planted bugs, one per new row | **29 of 29 killed**, each failing exactly its named rows |

## 1. What changed (file:line at the head)

- **`CommandCenterHub.jsx:513` (the phone):**
  - The book layout's pause is now `coverOpen || sheet.sheet !== null`. It was `… || sheet.sheet === BOOK_SHEETS.ARMORY`.
  - The line sits inside the switch's existing arm, so today's arm (`coverOpen`) is untouched.
- **`CommandCenterHub.jsx:720` (the desktop):**
  - New: `COMMAND_CENTER_PORTFOLIO_HUB_ENABLED && use(HubBookReadContext)?.layout === HUB_LAYOUTS.BOOK ? coverOpen || sheet.sheet !== null : <today's>`.
  - Today's pause, the armory-only one, is the off arm word for word (Q-1).
  - The comments at `:498-499` and `:703-704` say so.
- **The pause holds only drawing.** `paused` reaches AgentForm alone, where "the view holds its frame and the loop stops for it" (`AgentForm.jsx:19`). The hold's ring and fill and the response beat are wired separately.
- **Stale comments now say the archetype's phone figure moves, and that the figures pause behind any sheet:**
  - `hub/bandModel.js:144`;
  - `BookBand.jsx:255-257`;
  - also `BookBand.jsx:20-21` and `:383-384` (R-4).
- **Two guards updated in place, as each asks when a site changes on purpose:**
  - `src/config/agentFormFlags.test.js:111-112` pins the desktop line's new shape;
  - `portfolioHub.flagOffBundle.test.js:273-276` counts the hub file's new switch site, 22 → 23. Its bundle comparison still holds with the switch off.

## 2. Rows

- **How "every sheet" was counted.**
  - The hub has 14 sheet keys: five of the book layout's own (`hub/bookTabs.js:55`) and nine of today's (`hub/useHubSheets.js:48`).
  - The book layout opens 13 of them on each shell:
    - On the phone the armory is the book layout's `bookArmory`. Today's `archetype` key is closed at once in the book layout (`CommandCenterHub.jsx:468`).
    - On the desktop the armory is `archetype`. `bookArmory` is never opened there: only the phone's body opens it (`BookLayout.jsx:318`, in `BookPhoneBody`).
  - Four of the 13 open over the Loadout sheet and close back onto it (PH-52): the armory, the agent's record, the book picker and the traits sheet.
- **`CommandCenterHub.bandPauseSheets.jsdom.test.jsx`** (new, 26 rows):
  - **`:221-257`** covers 12 sheets on each shell: the agent's, the archetype's, Loadout, the armory, the agent's record, the book picker, the traits sheet, a finished idea's result, Game history, All activity, research and the Huddle. Each row checks:
    - both figures live at rest;
    - both paused behind the sheet, and the same two elements (no remount);
    - behind the armory, one live figure, which is the sheet's centre;
    - for the four over the Loadout: still paused on the Loadout sheet after the first close;
    - both moving again once the last sheet closes.
  - **`:259-269`** covers a player with no book: Game history open, and the hero is not paused (today's behaviour).
  - **The close step names the sheets it closes.** The record's, book's and traits sheets keep their dialog through an exit animation, which jsdom never finishes. So the rows do not count dialogs. They allow the one just closed to linger, and no other.
- **`CommandCenterHub.bookCeremony.jsdom.test.jsx:371-396`:** the Scouting Board, on the phone and the desktop. The board needs the deploy provider that this suite mounts.
- **Moved rows.** The armory closes back onto the Loadout sheet (PH-52), and the Loadout is a sheet too. So the figures now stay paused until it closes. Three rows that expected "live after one Escape" now close both sheets:
  - `CommandCenterHub.bookBand.jsdom.test.jsx:691`;
  - `CommandCenterHub.bookBand.jsdom.test.jsx:724`;
  - `CommandCenterHub.bookLayoutHero.jsdom.test.jsx:94`.

  No other existing row moved. A dry run of the change alone on `main` turned five rows red: these three and the two guards above.
- **Reduced motion:** the existing rows are unchanged and pass (`CommandCenterHub.bookBand.jsdom.test.jsx`, reduced-motion row).
- **Slice 1's parity rows** (`CommandCenterHub.portfolioSwitch.jsdom.test.jsx`) pass in the full suite.

## 3. Planted bugs: 29, one per new row, each run on its own file, at `8330af2c`

| Plant | Rows that failed |
|---|---|
| Exclude one sheet's key at the phone's site (12 plants) | That sheet's phone row. The Loadout plant also fails the four phone rows that close back onto the Loadout. |
| Exclude one sheet's key at the desktop's site (12 plants; the desktop armory's key is `archetype`) | That sheet's desktop row. The Loadout plant also fails the four desktop rows that close back onto the Loadout. |
| Drop the book-layout check at the phone's site | The phone no-book row |
| Drop the book-layout check at the desktop's site | The desktop no-book row |
| Pause the armory's centre figure (`Armory.jsx:282`) | Both armory rows |
| Exclude `scouting` at each site (2 plants) | That shell's Scouting Board row |

All 29 were killed, each failing exactly the rows named above and no other. Control: both target files unplanted, 38 of 38 passed. The battery's tree was clean afterwards.

## 4. Checks

- **Full Linux suite** (WSL, `--maxWorkers=8`, `TZ=UTC`, under the suite lock), at `8330af2c`: exit 0; 1,754 files, 41,494 rows, 41,267 passed, **0 failed**, 227 skipped. That is 28 more rows than the dry run on `main`: the 26 new rows and the two board rows. The first push's head, `39c09612`, had also passed, at 41,488 rows.
- **`lint:gate`**, at `8330af2c`: exit 0.
- **`test:rules`**, at `8330af2c`: exit 0; 48 files, 889 of 889.
- **The way back**, at `39c09612`:
  - the switch's literal and its value row set to false, in LF archive trees of this head and of `main`;
  - exit 0 / 0; **64 of 64** non-map files byte-identical;
  - the second commit changes no file the build reads.
- **Control, the switch left on.**
  - 65 of 66 non-map files are identical once hashes are masked.
  - The hub chunk differs in exactly two `paused:` expressions: the phone's and the desktop's.
  - It also has a consistent rename of five module-level aliases by the minifier, with 0 inconsistent; with the renames undone the chunk equals `main`'s.

## 5. Headless Edge (the real hub, readers stubbed; engine-read), at `8330af2c` against `main`

"Paused" and "moving" are read from the figures' engine. The harness now also stubs a ready Huddle (`?huddle=1`) and a traits slot (`?traits=1`), so it reaches 12 of the 13 sheets. The Scouting Board is the one it cannot reach: the board needs the deploy provider and its own reads, which the harness does not mount. Its evidence is the two jsdom rows.

| | This head, 390 and 1440 | `main`, 390 and 1440 |
|---|---|---|
| At rest | 2 views drawn every frame, at 60 fps | the same |
| Behind the agent's, archetype's, Loadout, research and Huddle sheets | 0 frames; the engine holds both figures paused; loop stopped | 2 views every frame, 0 paused |
| Behind the agent's record, the book picker and the traits sheet (each over the Loadout) | 0 frames; both paused; loop stopped | 2 views every frame, 0 paused |
| Back on the Loadout after each of those three and the armory | 0 frames; both paused | 2 views every frame, 0 paused |
| Behind the armory | 1 view every frame (its centre); both band figures paused | the same |
| Behind a finished idea's result, Game history, All activity | Both paused (0 frames) | 0 paused |
| After each sheet closes | 2 views every frame again (58–60 fps) | 2 views every frame |
| Reduced motion, at rest and behind a sheet | 0 frames; both boxes "still"; no pulse | the same |
| Page errors | None. One console 404 at 390 is the harness's missing favicon, also on `main`. | |

For the result, Game history and All activity rows, the band is scrolled off screen while the sheet is open (the opener sits low on the page). The off-screen band draws nothing on either build, so the evidence there is the engine's paused count: 2 at this head, 0 on `main`.

## 6. Readings

- **R-1. The desktop's site:** now Q-1, at the top.
- **R-2. The Scouting Board's rows are in the ceremony suite**, which mounts the deploy provider the board needs. The other sheets' rows are in the new file.
- **R-3. Four sheets close back onto the Loadout sheet** (the armory, the record, the book picker, the traits sheet). So "resume on close" means once the last sheet closes. Three existing armory rows say so now.
- **R-4. Two more stale comment lines** in `BookBand.jsx` said the same as the two named: `:20-21`, "On the phone the archetype's figure is a still", and `:383-384`, "paused (the deploy's ceremony, the armory)". They are updated too. Comment-only.
- **R-5. The report and the review threshold:** now Q-2, at the top.
- **R-6. The first push missed three sheets.**
  - #1145 was first pushed at `39c09612` with rows for ten sheets per shell.
  - A last count of the sheet keys found three more that the Loadout sheet opens: the agent's record, the book picker and the traits sheet.
  - The code already paused behind them (`sheet.sheet !== null`). Their rows, plants and Edge readings are in the second commit, `8330af2c`, which is test-only.

## Summary for the direction chat

> **The band's figures pause behind every sheet: done, on draft PR [#1145](https://github.com/fashraf94/TradeSeven/pull/1145), on Hold.** Branch `claude/portfolio-hub-pause-behind-sheets` @ `8330af2c`, cut from `main` `f84c8697`.
> - **Two questions:**
>   - **Q-1.** The desktop's site sat outside any switch arm, so it is a new literal ternary on the switch, the same shape as `selectedArea` seven lines above (`:713`). It folds away (the way back is 64 of 64), at the cost of one more switch site (22 → 23) and one pinned line. Keep it?
>   - **Q-2.** The branch is nine files, one under the review threshold (BUILD_RULES §2, §8), so this report is outside it, in the PR body and Documents. Commit it to `docs/audits` (10–11 files, review required), or keep it out?
> - **The change:**
>   - In the book layout both band figures pause while any sheet is open, beside the cover and the deploy ceremony, on the phone and the desktop. They move again once the last sheet closes.
>   - The armory's own centre figure stays live.
>   - A player with no book sees today's hub.
>   - The two stale comments say the archetype's phone figure moves, and so do two more lines like them.
> - **Rows:**
>   - The book layout opens 13 sheets on each shell (14 keys; the phone's `archetype` is closed at once in the book layout, and the desktop never opens `bookArmory`). Each has a row on both shells, plus a no-book row on each: 28 new rows.
>   - Three armory rows moved: the armory closes back onto the Loadout sheet, so the figures stay paused until that closes too.
>   - The first push missed three of the Loadout's sheets (record, book picker, traits). They are added in a test-only second commit (R-6).
> - **Checks:**
>   - full Linux suite: 41,494 rows, **0 failed**;
>   - `lint:gate` 0;
>   - `test:rules` 889 of 889;
>   - the way back: **64 of 64** byte-identical with `main`;
>   - with the switch on, the only change in the build is the two pause expressions (plus the minifier's consistent renaming of five aliases);
>   - **29 of 29** planted bugs killed, one per new row.
> - **Headless Edge, 390 and 1440:**
>   - Behind each of the 12 sheets the harness reaches, the engine holds both figures paused. On `main` they keep drawing behind 8 of the 12 and are unpaused behind 11 (behind the other three the band is off screen on both builds).
>   - The Scouting Board is the one it cannot reach (it needs the deploy provider), so its evidence is jsdom only.
>   - Behind the armory the one figure drawn is its centre.
>   - Back on the Loadout the figures stay paused; after each close both move again.
>   - Reduced motion draws nothing, as before. No page error.
> - **No smoke push.**
