# Fix report: the portfolio hub, the round before the flip

**Date:** 29 Nov 2026 (the runs' clocks read 30 Nov UTC) · **Branch:** `claude/portfolio-hub-before-the-flip`, cut from `origin/main` `424733fb` (PR #1132 merged), `main` `df65ffcb` (PR #1133, Shared Research B7a) merged in at `ba2ac6e1` · **Code frozen at:** `ba2ac6e1` · **Run by:** Claude Code (Opus 5.5), a fresh local session.

**Preamble.**
- `git fetch origin` was the first step.
- Step 0 passed: PR #1132 is on `main` (`424733fb` is its merge). No stop was hit (ST-1 to ST-5). ST-5 did not trigger: "Trend Follower" fits at 64 px from 320 to 359 px. "Fundamental Investor" breaks at 320 even at today's 52 px, so that break is not this round's (§5).
- The switch is not flipped on this branch.
- No file outside the hub, its tests, the two flag censuses and the docs changed. No flag file, fenced file, server file, Firestore, model or EODHD call. No guard exception.
- `IdeaBookScreen.jsx` is untouched.

| | Result |
|---|---|
| The fixes | All eleven built, each with a row written failing first. One reading was reversed by the review: the Partnership tab now draws History alone (§2, Fix 8). |
| The flip, proved | With the flip's four edits: the full Linux suite 40,960 rows, **0 failed**; `test:rules` 889/889. |
| The control | The literal alone turns **exactly three** rows red, the three the review expected (§3). |
| Switch off | Every non-map file of the production build byte-identical to `main`'s (`df65ffcb`): 64 of 64. |
| Checks at the head | Full Linux suite 0 failed (40,960); `lint:gate` exit 0; `test:rules` 889/889. |
| Real browser | 320, 390, 834, 1440: no sideways scroll, nothing past an edge, every sheet on top, the header one row. |
| For the founder | Five questions (§7). The one he will see first: at 390 the 96 px figures break "Trend Follower" as "Followe / r". |

---

## 1. What a book owner now sees differently

- **The header.** On a phone the first line is the design's short date, for example "SUN 29 NOV · MARKET OPEN", on one line at 390. The desktop and tablet keep today's long date. The word is "Market open" during the session and "Market closed" at every other time; "After hours" is gone.
- **The band.** Both figures are larger: 96 px on a phone (64 px under 360), 144 px on the desktop. The archetype's half says "runs your short-term slot".
- **The archetype's sheet.** Titled "Who runs your short-term slot". Under the title it shows the archetype's name alone, and "Trend Follower's desk" with no lane after it. The three repeats are gone.
- **Setups.**
  - "Runs your short-term slot · Trend Follower" now carries the desk's ringed mark.
  - The call's word is the Idea book's own: Exit solid, Hold outlined.
  - Its caption is the Idea book's own words.
- **Ideas.** An idea that settled today is listed once, under "Finished ideas". "In the portfolio" lists held and entering ideas only.
- **Pressing a finished idea's row**, on Ideas or Partnership, darkens it at once, as the Overview's rows do.
- **Partnership.** No "isn't part of this release" line and no "History" heading. "Finished ideas" is the only heading. A Huddle member's "Game plan" and "Recent plans" are not drawn here either; today's plan is still one tap away on the Huddle chip by the band (§7 Q-2).
- **For a screen reader:**
  - each half of the band is heard once, by its button;
  - the figures' image names and the sheets' desk marks are hidden while the halves are buttons.
- **A player with no book** sees no change.

## 2. Each fix, and the row that pins it

Rows are under `src/components/CommandCenter/` unless a path is given. Each was run red against the code before its fix, or, for Fix 11, against planted reversions, before the fix went in. Two rows pass before and after by design, so planted bugs prove them instead: Fix 4's shared-baseline row (M7c) and Fix 10's guide self-check (M21).

| # | What was done | The row |
|---|---|---|
| 1 (CF-1) | (a) `HubBookScope.jsx`: the scope takes the League door's intent only while `PER_GAME_LOADOUT_ENABLED && AGENT_FORM_ARMORY_ENABLED` (a literal ternary, `: false`). Its line was added to `src/config/agentFormFlags.test.js` and to `src/config/perGameLoadoutFlags.test.js` CLIENT_READS. (b) `hub/useHubReaders.s4.integration.jsdom.test.jsx` now pins the portfolio switch off in its own mock, as the S3 suite does. | (a) `CommandCenterHub.loadouts.jsdom.test.jsx`, the new "kill switch, the portfolio switch on" rows at both sites. The suite's portfolio mock is a getter on the live value. Red before the fix: the phone opened on Loadout. (b) Run with the literal flipped: the old copy of the s4 suite is red, the pinned copy green. |
| 2 (PH-61, PH-65) | `hub/hubDate.js` `formatHubShortDate`, built from en-US parts in ET, with its formatter made inside the call (nothing ships with the switch off). The phone header's prop, a new literal-ternary site in `CommandCenterHub.jsx`, uses the same instant as the word (`sections.market.at`). `hub/bookHeader.js`: OPEN reads "Market open"; the other four built states read "Market closed". `afterHours` is removed from the copy. | `hub/hubDate.test.js`: the short date, September as "Sep", ET and DST, and agreement with the long date across a year. `hub/bookHeader.test.js`: the census, where every built state gives one of the two words and only OPEN gives "Market open". `CommandCenterHub.bookHeader.jsdom.test.jsx`: the phone's short date, the wide date, both words, and the midnight row on both sites. `hubCopy.guard.test.js`: the table holds two words. The bundle row's hub site count goes from 21 to 22. |
| 3 (PH-68) | `hub/hubCopy.js`: `band.archetypeRole`, `archetypeSheet.title` and `setups.runsLabel` say "short-term slot". The half button's spoken name follows. | `hubCopy.guard.test.js` "PH-68": the four strings word for word, and a scan of every string literal, template part and JSX text in every hub file and copy table for "short slot" (0 hits; the scan's own plants bite). `portfolioHub.flagOffBundle.test.js` now checks for "short-term slot". |
| 4 (PH-69) | `hub/bandModel.js` `bandSizesOf`: 64 / 96 / 144 px; nothing else moves. | `CommandCenterHub.bookBand.jsdom.test.jsx`: the size and box per composition; the shared baselines (the same top padding and the same two line heights, top-aligned); the same figure element across the book's arrival at 96 / 144 px. `hub/bandModel.test.js`: the sizes. The pixels were measured in Edge (§5). |
| 5 (Q-1) | `sections/BookSetups.jsx`: the call's word is the built `CallWord`; the caption is `IDEA_BOOK_COPY.afterClose`; the runs line carries the built `DeskMark`, given the desk's name (drawn only when the view has the archetype's desk). `setups.callCap` and its equality pin are removed. The mount guard gains `IDEA_BOOK_TAKERS`, which names the hub files that take each part, style value and word. | `CommandCenterHub.bookSetups.jsdom.test.jsx`: the word's markup equals `CallWord`'s, Exit is solid and Hold is not, the caption equals `afterClose`, and every scene's runs line has a named mark. `commandCenterHub.mount.guard.test.js`: the per-file taker row; a planted import in an unlisted file fails it, and so does a namespace import. |
| 6 (CF-5) | `BookLayout.jsx` `BOOK_PRESS_CSS` gains `[data-hub-book-history] .ib-tap:active`, in the one existing press style: no transition, no scale. | `CommandCenterHub.bookLayout.jsdom.test.jsx`: the exact style with three scopes; every Finished row on Ideas and Partnership, at both sites, is reached; no Idea book motion style is loaded. |
| 7 (PH-73) | `hub/bookTabs.js` `bookPortfolioGroups` keeps only the `entering`, `holding` and `selling` states (selling: still held, sold at the next window). | `hub/bookTabs.test.js`: settledToday's settled slot is not listed. `CommandCenterHub.bookSheets.jsdom.test.jsx`: the settled idea is one Finished row and absent from the portfolio, at both sites; for all 21 scenes, the portfolio's states are exactly the view's held and entering groups. |
| 8 (PH-64) | `BookLayout.jsx` `PartnershipBody` draws History alone, in a `section` named "History" with no visible heading. Neither today's Partnership panel (the reserved line) nor the Huddle game plan is drawn. | `CommandCenterHub.bookSheets.jsdom.test.jsx`: no reserved line, no heading element, "Finished ideas" once, the section's spoken name, History first; and a Huddle member's plan (ready, loading, error) not drawn. `CommandCenterHub.bookLayout.jsdom.test.jsx`: the tab row flipped to "no reserved line". |
| 9 (PH-74) | `BookSheets.jsx`: `DeskLine` takes `lane`, which the archetype's sheet turns off; that sheet's role line is removed. The agent's sheet keeps its lane. | `CommandCenterHub.bookSheets.jsdom.test.jsx`, the archetype's sheet at four compositions: the name alone, the role once (in the title), the desk line exactly "Trend Follower's desk", and the name twice in the whole sheet. |
| 10 (CF-9, R-2) | The guard's message is built from its own lists. It names the six parts the hub draws and the four modules scanned whole (`IdeaBookParts.jsx`, `ideaBookStyle.js`, `ideaBookCopy.js`, `ideaBookPartsOptions.js`; the prompt said three, and the scan reads four). Its part list is pinned to what the hub's files really take. The three stale comments are updated: the bookLayout test's Setups comment, the takers row's title, and the screen terminal's description. | `commandCenterHub.mount.guard.test.js`: the list equals the hub's real imports from the screen, each name is in DRAWN, and the message holds both lists. |
| 11 (R-7) | `HubAgentForm.jsx`: in the band, while the halves are buttons, the figure's label is `null` (AgentForm's own decorative rule), inside its existing switch-folded expression. `BookBand.jsx`: the archetype figure's box is `aria-hidden` while the halves are buttons. `BookSheets.jsx`: the desk mark sits in its own `aria-hidden` wrapper. `BookBandOpenContext` moved to `hub/hubBookRead.js` (BookBand re-exports it), and `bandOpensOf` to `hub/bandModel.js`, so the hero's figure can read them without a cycle. | `CommandCenterHub.bookBand.jsdom.test.jsx`: each name heard once at five compositions; outside a shell both figures keep their names and the still state. `CommandCenterHub.bookSheets.jsdom.test.jsx`: the hidden node is the mark's wrapper, never the desk line. `hub/bandModel.test.js`: `bandOpensOf` only with both handlers. |

Test #12 (fall-through): slice 1's parity rows (`CommandCenterHub.portfolioSwitch.jsdom.test.jsx`) pass unchanged. Test #13 (switch off): the bundle rows' counts (the hub file 22), the guard lists and the whole-build comparison (§4).

## 3. The flip, proved

In a WSL worktree of `ba2ac6e1` (Node 20.20.2, `TZ=UTC`, 8 workers, under the suite lock), the flip's four edits were applied by a script: the literal to `true`, the value row to `true`, the guard row turned around, and the dark-by-design entry removed.

- **Full Linux suite: 40,960 rows, 40,757 passed, 0 failed, 203 skipped** (6 min 20 s).
- **`test:rules`: 48 files, 889 passed.**

**The control** (a second tree, the literal alone): 40,754 passed, **3 failed**, the three the review expected:
1. `src/config/commandCenterPortfolioFlags.test.js`: "holds the shipped value (the flip PR moves this literal with the flag's)";
2. `src/config/flagPinGuard.test.js`: "every pinned flag matches its live value; a contradiction names the fix and the intent";
3. `src/config/flagPinGuard.test.js`: "DARK_BY_DESIGN lists only real, currently-dark flags, each with a note".

`test:rules` with the literal alone: 889 passed.

Both scratch trees are removed. Nothing from them is committed.

## 4. The checks

| Check | Where | Exit | Counts |
|---|---|---|---|
| Full Linux suite, switch off | WSL, `ba2ac6e1` | 0 | 40,960 rows: 40,757 passed, 0 failed, 203 skipped |
| `test:rules` | WSL, `ba2ac6e1` | 0 | 48 files, 889 passed |
| `lint:gate` | WSL, `ba2ac6e1` | 0 | 0 problems |
| The flip's four edits: suite / rules | WSL | 0 / 0 | 0 failed / 889 passed |
| The literal alone: suite / rules | WSL | 1 / 0 | 3 failed (§3) / 889 passed |
| Switch-off build vs `main` `df65ffcb` | LF archives, `vite build` | 0 / 0 | 64 and 64 files; **0 non-map files differ** |
| The same, earlier in the round | at `7f453d63` (after Fix 2) and `fe8aaced` (after Fix 11), vs `424733fb` | 0 | 0 of 64 each time |
| Switch-on build | the literal flipped in the archive | 0 | "short-term slot", the History press scope and the desk-mark wrapper are in the hub chunk; "short slot" is in no file; "After hours" is only in the battle screen's own quote reading (`Research/BattleResearch/readings.js`), not the hub |
| Interim suite | WSL, `76b293e4`, before the review fixes | 0 | 40,754 rows, 0 failed |

One Windows-only note: a run of the whole `src/components/CommandCenter` directory on Windows timed out different 5-second rows on each pass (7 of 3,714). All 270 rows of those files passed when run alone. The year-long date row was one of them (7.8 s under load), so it now checks every fifth hour, which still reaches every hour of the day. The Linux runs above had no timeouts.

## 5. The band's new heights

Measured in headless Edge (`--use-angle=d3d11`) on the harness: the real hub, the switch on in an LF archive of `ba2ac6e1`, over the B5 views.

| Width | Shape | Figures | Band height now | Before (slice 2's report) |
|---|---|---|---|---|
| 320 | 320 | 64 px | **168 px** | 154 |
| 390 | 390 | 96 px | **191 px** | 171 |
| 834 (stacked) | 390 | 96 px | 191 px | 171 |
| 1440 | desktop | 144 px | **182 px** | 158 |

- At 320, 390, 834 and 1440 the two name blocks' first and second lines share their tops to 0.5 px.
- No name meets the other name or a figure.
- Nothing is cut.

**At 390, "Trend Follower" breaks inside "Follower"** ("Followe / r"; picture `band-390.png`). The name's column is about 62 px wide. Q-1 asks about it.

## 6. The review's findings, and this round's own review

### 6.1 The Fable cumulative review, CF-1 to CF-18

| Id | What happened |
|---|---|
| CF-1 | **Done** (Fix 1). The flip is proved (§3). |
| CF-2 | Ruled: PH-67. The flip does not wait for it. The first-paint fix is the Practice Field's, wanted before 2 Dec. |
| CF-3 | For the flip PR: the pin row for the four needed switches, and the docstring. |
| CF-4 | Ruled: PH-66 waives the phone timing for the flip. The archetype's figure stays a still on phones. |
| CF-5 | **Done** (Fix 6). |
| CF-6 | **Done** (Fix 7, PH-73). |
| CF-7 | **Done** (Fix 8, PH-64). |
| CF-8 | **Done** (Fix 9, PH-74). |
| CF-9 | **Done** (Fix 10). |
| CF-10 | Note for the Practice Field chat (the hub's three copied drawings). Unchanged. |
| CF-11 | After the flip: the entry card's second copy is deleted. |
| CF-12 | After the flip: the 2027 market calendar, before 31 Dec. |
| CF-13 | Note for the Practice Field chat (a view version bump). Unchanged. |
| CF-14 | After the flip: measure, then pause the figures behind any sheet. |
| CF-15 | Note: the founder checks the research and Explore lists. |
| CF-16 | After the flip: the unused "Today's brief" string. |
| CF-17 | Note: tab state on return. Unchanged. |
| CF-18 | The smoke branch's Preview, by name: `PRACTICE_FIELD_PLAYER_UIDS` is set for `claude/portfolio-hub-s3-smoke`. `COCKPIT_ALLOWLIST_UIDS` did not appear in that branch's Preview listing; it shows Production only. So on the preview the book layout can show, but "Work an idea" and research admission will admit no one. |

The review's §4 items outside the CF list:
- PH-59 is settled by PH-72: a story stays text.
- S3F-8: the "Needs you" strip is kept by PH-71.
- The four copies of the archetype desk's id are left for after the flip.
- S3F-9 and S3F-15 (the docstring and the "ships off" comment) belong to the flip PR.

### 6.2 This round's own review

The round passes the review threshold (32 files). Three lenses, each a reviewer on its own git-archive snapshot, read-only: the switch-off guarantee and the censuses, the rulings' letter for every case, and test integrity. A refuter then tried to disprove every finding. The planted-bug battery ran last, on its own snapshot of the frozen head.

| Id | Finding | Verdict | What happened |
|---|---|---|---|
| D1 | Partnership kept the Huddle game plan's "Game plan" and "Recent plans" headings for a Huddle member, against PH-64's "only visible heading" | CONFIRMED; the refuter rejected the builder's disposition | **Fixed:** the letter is built (History alone). The looser reading is Q-2. |
| T1 | The desk-mark rows would pass if the whole desk line were hidden | CONFIRMED | **Fixed:** the rows pin the mark's own wrapper and an unhidden line. |
| T2 | `bandOpensOf` had no unit row | CONFIRMED | **Fixed:** a unit row with partial handler sets. |
| T3 | The figure's "still" state outside a shell was unpinned | CONFIRMED | **Fixed:** a reduced-motion mount outside a shell. |
| T4 | The per-scene rows had dead early returns | CONFIRMED | **Fixed:** removed; every scene must build. |
| D2 | The band region's name says both names before each button says its own | CONFIRMED | Question (Q-4). |
| D3 | The figures' moving or still state is no longer spoken | CONFIRMED | Recorded: the cost of R-7 (Q-4). |
| D4 | With the only filled slot settled today, "No ideas in the portfolio yet." sits over the idea under Finished | CONFIRMED (no scene produces it) | Question (Q-3). |
| D5 | A market state the source does not give shows the date alone | REFUTED: unreachable | All five built states are mapped; kept. |
| S3 | HubBookScope's fold is pinned by text and a jsdom row, not a bundle row | CONFIRMED, low | Recorded. The scope is drawn only with the switch on. |
| S6 / T6 | The taker scans see `import … from` only: a part can be re-exported through a listed file, or written `import{X}from` | CONFIRMED, pre-existing | Named here as an evasive class, not patched this round. |
| S7 | The guard's PARTS_MODULES is a hand list | CONFIRMED, low | Recorded. |
| S8 | With the switch on, `formatHubShortDate` ships in the main bundle (hubDate.js is there) | CONFIRMED as fact | Recorded; no test pins it. |
| T5 | A layout row's `[aria-hidden]` selector cannot fail in jsdom | CONFIRMED | Recorded: the row's proof is that no image name is exposed. |
| T7 | The "short slot" scan misses text split across lines, concatenation, and the Idea book's own modules | CONFIRMED, no hits | Recorded. |
| B1 | The 390 break of "Follower" | CONFIRMED; no style-only change keeps it whole | Q-1. |

The switch-off lens found no leak: every non-test change folds or is tree-shaken, no import moves a module earlier, and the 22 sites and both censuses match the source.

**The planted bugs**, at `ba2ac6e1`: **31 plants, 31 killed, 0 survived, 0 with a broken anchor**, each judged by the run's exit code. They cover every fix: the scope's take (M1), the header's words, date and instant (M2 to M5), "short slot" in copy and in JSX text (M6, M6b), the three sizes and the shared top (M7 to M7c), CallWord, the caption and the named mark (M8 to M10), the press (M11), the portfolio's states both ways (M12, M12b), Partnership's reserved line, game plan and spoken name (M13 to M14), the lanes and the role line (M15 to M16), the figures' names both ways and the desk marks (M17 to M19), the refuter's three (T1 to T3), and the guard's taker row and message (M20, M21).

Earlier in the round, each fix's rows were also run red before the fix went in (§2), and Fix 11's against three plants.

## 7. Readings and questions for the founder

**Readings taken:**
- **R-1.** A market state the built source does not give shows the date alone, against PH-65's "every other time". No such state exists today (D5).
- **R-2.** Fix 10 names four modules scanned whole, where the prompt said three. The scan reads four (`ideaBookPartsOptions.js` too), and the message says what the scan does.
- **R-3.** The 320 header's first line ("Sun 29 Nov · Market open") still takes two lines at 320. The header row stays one row. At 390 and wider it is one line. The review predicted this.
- **R-4.** The 320 strip's line "Speculator · No book · open market" is cut by today's strip ellipsis, exactly as in slice 4's run. It is not this round's.

**Questions:**
- **Q-1. The band at 390 breaks "Trend Follower" as "Followe / r"** (PH-69's 96 px).
  - 94 px fits at 390 and 78 px at 360, the narrowest width of that shape. 64 px fits at 320.
  - 94 against 96 is inside the difference between this harness's font and a phone's, so please look on your phone first.
  - "Fundamental Investor", the catalogue's longest name, breaks at every size, today's 76 px included.
  - Keep 96, or take 94?
- **Q-2. Partnership for a Huddle member.** As built, the tab is History alone (PH-64's letter), and "Recent plans" is no longer shown anywhere in the book layout. To bring it back above History: `{sections.huddlePartnership ? <AreaBody area={HUB_AREAS.PARTNERSHIP} sections={sections} actions={actions} /> : null}` in `PartnershipBody`; the Huddle row in `CommandCenterHub.bookSheets.jsdom.test.jsx` flips with it. I recommend the letter as built.
- **Q-3.** When a book's only filled slot settled today, "In the portfolio" reads "No ideas in the portfolio yet." over the idea under Finished ideas. Keep, or new words?
- **Q-4.** For a screen reader, the band's region is named "Atlas and Trend Follower", then each half's button says its name again. The figures' "still" or "moving" is no longer spoken. Keep as built?
- **Q-5.** The same desk mark is a named image in Setups (Fix 5) and hidden in the band sheets (Fix 11), as each ruling says. One rule for both?

---

## Summary for the direction chat

> **The round before the flip: done, on draft PR (link in the PR list), branch `claude/portfolio-hub-before-the-flip` at its final head.**
> - All eleven fixes are built, each with a row that failed first. Amendment F and the cumulative review are committed.
> - **The flip is proved:** with its four edits, the full Linux suite has 40,960 rows and 0 failed, and the rules suite is 889/889. The literal alone turns exactly the three expected rows red.
> - With the switch off, the build is byte-identical to `main` (64 of 64 files).
> - The review (three lenses, a refuter, planted bugs) changed one thing: Partnership is now History alone, by PH-64's letter, so a Huddle member's "Recent plans" is not on that tab (Q-2).
> - **Look at on the phone:** at 390 the 96 px figures break "Trend Follower" as "Followe / r" (94 px fits) (Q-1).
> - Three smaller questions: Q-3 to Q-5.
> - The smoke branch is re-pushed for the walk.
