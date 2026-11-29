# Portfolio hub, slice 4 — Ideas, Partnership and the sheets (build report)

**Date:** 28 Nov 2026 · **Branch:** `claude/portfolio-hub-s4-ideas-partnership-sheets` (built in the session worktree branch `claude/portfolio-hub-s4-ideas-partnership-sheets-af7af7`, pushed under the prompt's name) · **Base:** `origin/main` `c938b0af` (PR #1130, slice 2, merged; `git fetch origin` was the first step). · **Spec:** `docs/specs/20261126_COMMAND_CENTER_PORTFOLIO_HUB_BUILD_SPEC_V1.md` (§2, §4 slice 4, §5, §6) and Amendments A to C; Amendment D (PH-43 to PH-53) committed here character for character with its `docs/README.md` row. · **The switch ships off.** Draft PR; not merged; CI not watched. · **Pictures:** `docs/audits/20261128_PORTFOLIO_HUB_SLICE4_PICTURES/`.

| | |
|---|---|
| **Stops** | None fired. PR #1130 is on `main` (ST-1). No item needed a server change (ST-2), changed a non-map file of the switch-off build (ST-3), or met a guard it could not satisfy (ST-4). No guard exception was added. |
| **Built** | §6.1 to §6.9: the Ideas tab, the Partnership tab, the result sheet, the agent's and the archetype's sheets, the band's halves as buttons, no "Shadow" for a book owner, PH-52, S3F-10, PH-30, and the copy pinned. Amendment D is committed with its index row. |
| **Tests** | Every §7 item (§3.2). Red first: 54 rows on `main`'s source, and the slice's suite could not load. |
| **At the code head `4c184a97`** | Full Linux suite exit 0 (40,290 passed, 0 failed). `lint:gate` exit 0. `test:rules` exit 0 (889). The switch-off build is byte-identical to `main` in 64 of 64 non-map files. The switch-on build carries the new tabs and sheets. Headless Edge at 320, 390, 834 and 1440, 48 frames: no overflow, every sheet on top. The one flag is today's strip line at 320. |
| **Review** | Three lenses, a refuter and planted bugs. Five majors, all fixed with rows: S4W-1, S4W-2, S4W-3, the refuter's S4R-1, and FC-1, which the full suite found. Five questions for the founder (§8). |
| **Smoke** | `claude/portfolio-hub-s3-smoke` is force-pushed as this branch's final head plus the flip's four edits and the docstring line (PH-42, PH-53). Its commit and Vercel preview URL are in the PR body. No PR; never merged. |

## 1. In plain terms

With the switch on (it ships off), a player with an idea book now sees:

- **The Ideas tab**, top to bottom:
  - **two doors**, "Work an idea" and "Explore", each drawn only where its surface is open to that player (PH-51). "Work an idea" is today's research door (the Shared Research sheet), for a player admitted to research. "Explore" opens the Search page's Explore tab, and is drawn only while Explore is open to everyone (`EXPLORE_MODE` `'on'`; it is `'off'` today, so nobody sees it yet);
  - **Being worked**: today's research door's own line, "Research in progress · last update … · 3 findings", with its "Continue" (and its error line with Retry when the read fails);
  - **In the portfolio**: each idea the book holds or is entering, as the Idea book's own idea detail (the line and sessions, the names with entry, now and line, the gap, the thesis, today's call), under its slot and names. Two columns on the desktop, one on the phone;
  - **Finished**: the Idea book's own History rows. A row opens the result;
  - **What each desk considered**: folded; opened, each desk's drafts exactly as the Idea book's Desks content draws them.
- **The Partnership tab**: today's Partnership panel, then **History**, the Idea book's finished ideas. No record counts.
- **The result sheet**: a finished idea's result (its five columns, "Not measurable" with its reasons, the idea and the last call), in a hub sheet over the page.
- **The band's two halves are buttons.** The agent's half ("Atlas") opens **the agent's sheet**: today's brief (its own "More" reads the full brief), "Worth exploring" (three of today's stories, and "Work an idea") for a research-admitted player only, and its desk in one line ("Atlas’s desk · Medium · Long") with "Open Ideas". The archetype's half ("Trend Follower") opens **the archetype's sheet**: who runs the short slot, its desk in one line, and "Open Setups". The split bar is still no control.
- **The daily brief** has moved from under the Overview's table into the agent's sheet.
- **No "Shadow" anywhere** a book owner can reach in the hub: the Deploy card says "Send Atlas into a game", the armory dialog's centre "Atlas · fitted preview", the Huddle sheet "Huddle with Atlas" ("your agent" when the agent has no usable name).
- **A sheet opened from the Loadout sheet** opens over it, and closing it lands back on the Loadout sheet, on the control that opened it (PH-52). That covers the armory, the agent record, the book of names, the traits and the Huddle's reconfirm. The exception is the Scouting Board: it takes the Loadout sheet's place, as in slice 3, so that its Deploy is admitted (S4W-1; Q-2).
- **A Retry** from the Deploy card inside the phone's Loadout sheet closes the sheet as the deploy starts (S3F-10).
- **The League door's "open on Loadout"** now opens the Loadout sheet once the book arrives (PH-30).

A player with no book, a read that has not answered, or a failed first read sees today's hub, unchanged, with today's words.

## 2. What changed, by file

Every read of the switch in a file that exists on `main` is a literal ternary (`COMMAND_CENTER_PORTFOLIO_HUB_ENABLED && … ? book : today`) or a statement guarded by it, so with the switch off each folds to `main`'s text. No prop, key or parameter was added to today's elements outside such a site. The new modules' top-level tables and contexts carry `/* @__PURE__ */`.

### 2.1 New files

| File | What it is |
|---|---|
| `src/components/CommandCenter/sections/BookIdeas.jsx` | The Ideas tab: `Doors` (each drawn only with its action, PH-51), `BeingWorked` (today's research door's line, Continue, error line, Retry and wait, in today's words; its Retry moves focus to "Work an idea" when the error row leaves, review C3's rule), `InThePortfolio` (each held or entering group's `IdeaPanel` under "{slot} · {names}", in columns of at least 340 px), `BookHistory` (the Idea book's `HistoryTab`, with the clicked row kept at click capture so the result sheet gives focus back to it), `Considered` (folded; each desk's drafts as `DeskSection` draws them). |
| `src/components/CommandCenter/BookSheets.jsx` | `BookResultSheet` (a `HubSheet` drawing the finished item's own fields in the Idea book's own parts and words), `BookAgentSheet` (the brief, "Worth exploring", the desk line and "Open Ideas"), `BookArchetypeSheet` (who runs the short slot, the desk line, "Open Setups"). |
| `src/components/CommandCenter/CommandCenterHub.bookSheets.jsdom.test.jsx` | The slice's suite (§3.2). |

### 2.2 Changed source

| File | Change |
|---|---|
| `BookLayout.jsx` (book only) | `BookPanel`'s Ideas and Partnership arms (the Setups arm and its stand-in untouched, slice 5's); `PartnershipBody`; `BookSheetsOf` (the three sheets, drawn by both bodies; their doors close the sheet and select the tab); `resultOpener`; the Loadout sheet drawn while it is open or is the sheet to go back to (`bookLoadoutShown`, PH-52); `retryClosing` (S3F-10); `settleLoadoutEntry` (PH-30); `bookSheetLapsed` (review S4W-2, S4W-3). |
| `BookBand.jsx` (book only) | `BookBandOpenContext`; `BandHalfButton` (an empty button stretched over the half's grid cells, named by `openHalf`, `aria-haspopup="dialog"`, inset focus ring, an instant pressed scrim); the chevron in `BandName`; the half's drawn name and status `aria-hidden` while it is a button. |
| `CommandCenterHub.jsx` | 20 switch sites (15 on `main`): the band's open scope around both stages, in either layout (the phone's pause site moved inside that arm); the PH-30 first tab (phone) and first area (wide) from the book scope's carried intent; `settleLoadoutEntry` and `bookSheetLapsed` in both shells' renders; `stories` and `onOpenExplore` on the book bodies. |
| `HubBookScope.jsx` (switch on only) | Takes the League door's one-shot intent at the scope's first render and carries it (`loadoutCarry`). |
| `hub/useHubSheets.js` | Four sites (PH-52): a sheet opened from a control inside the Loadout sheet (but the Scouting Board, review S4W-1) has that control as its opener and its shipped sheet's stack opener, and an entry naming the Loadout to go `back` to; `close` goes back to it with the Loadout's own opener. |
| `sections/DeploySection.jsx`, `HuddleSheet.jsx`, `Armory.jsx` | One site each (PH-50). The Deploy card's title, the Huddle sheet's eyebrow and the armory dialog's centre label name the agent by the band's rule. The title and eyebrow take the agent from the loadout scope's own read (the band's read); the centre label takes its own agent. The scope is read only while per-game loadouts are on, as `Armory.jsx` reads it, so their kill switch ships nothing of it (FC-1); with them off, the lines say "your agent". |
| `PhoneTabs.jsx` | One site: the daily brief is not drawn under the Overview's table in the book layout. |
| `hub/hubCopy.js` | `PORTFOLIO_HUB_COPY`: `band.openHalf`, `ideas`, `partnership`, `result`, `agentSheet`, `archetypeSheet`, `named`. |
| `hub/bookTabs.js` | Three sheet keys (`RESULT`, `AGENT`, `ARCHETYPE`); `WORTH_EXPLORING_LIMIT`; `BOOK_DESK_IDS`; `bookDeskOf`, `bookConsideredDesks`, `bookPortfolioGroups`, `bookFinishedOf`, `bookSheetOverLoadout`, `bookLoadoutShown`, `BOOK_SCOUTING_SHEET`. Still reads only its arguments. |
| `hub/bandModel.js` | `bandChevronOf`, `bandHalfAreasOf`. |
| `hub/hubFlags.js` | `exploreDoorOpen()` (`exploreMode() === 'on'`), through Explore's own accessor. |

`IdeaBookScreen.jsx` is unchanged. No flag file, fenced file, `api/` file or server route is touched; no Firestore, model or EODHD call is added (the stories and the research door are the reads ConnectedHub already makes for an admitted player).

### 2.3 Guards and tests changed

| File | Change |
|---|---|
| `src/theme/tokens.guard.test.js`, `motion.guard.test.js`, both baselines | The two new hub files, in the commit that introduced them. |
| `commandCenterHub.mount.guard.test.js` | Four permitted terminals (the Idea book's parts, style and copy modules, which the slice 3 row scans whole; Explore's flag module); their names; `HistoryTab` and `IdeaPanel` taken only by `sections/BookIdeas.jsx`; `HistoryTab` and `FinishedRow` moved from PAGE_ONLY to DRAWN; the intent's description. No exception added. |
| `portfolioHub.flagOffBundle.test.js` | Site counts (the hub 20, PhoneTabs 5, Armory 3), three new files with sites (DeploySection 1, HuddleSheet 1, useHubSheets 4), the two new modules, a row for `hubFlags.js`'s new export; the header now says the rows cannot see module order (review S4G-1). |
| `hubCopy.guard.test.js` | A slice 4 describe: every new string exactly, PH-50's lines and today's, and PH-4 with a real name; "Open Setups" beside "Setups" (Amendment B PH-31). |
| `src/config/agentFormFlags.test.js`, `perGameLoadoutFlags.test.js` | The two first-tab and first-area lines, whose off arm is today's read, pinned line for line. In the per-game census, the PH-50 title and eyebrow lines too (FC-1). |
| `src/components/AgentForm/agentForm.flagOffBundle.test.js` | The per-game kill switch's (build A2) row now covers `HuddleSheet.jsx` as well as `DeploySection.jsx` (FC-1). |
| `hub/bookTabs.test.js`, `hub/bandModel.test.js` | The new helpers. |
| `CommandCenterHub.bookLayout`, `bookBand`, `bookCeremony`, `bookLayoutHuddle` suites | The rows slices 2 and 3 pinned and slice 4 changes: the band's "not controls" rows (two buttons now; the bar still none), the PH-25 panel row, the Overview's order (no brief), the armory over the Loadout sheet (PH-52), the "Shadow" inventory (none left), the Huddle eyebrow; S3F-10's and the Scouting Board's rows beside App's deploy provider. Slice 1's parity rows (`portfolioSwitch`) are unchanged and pass. |

## 3. Tests and checks

**The code head is `4c184a97`.** Every check below ran there.

The first final run, at `6e112542`, failed one row of the full Linux suite (§7, FC-1). `4c184a97` fixes it, and the whole tail ran again: suite, `lint:gate`, `test:rules`, both builds and the browser.

The commit after the code head adds only this report, its pictures and a `docs/README.md` row. No test reads `docs/README.md` or `docs/audits/`: the only tests that read under `docs/` read five named spec and design files.

### 3.1 Red first

The slice's rows were written before its code. I ran them against `main`'s source (`c938b0af`), with the branch's tests on top: vitest exit 1, **54 rows failed** on assertions, 1,170 passed, across 14 files. The slice's own suite could not load, because `./BookSheets` does not exist on `main`.

| File | Red | Green |
|---|---|---|
| `CommandCenterHub.bookSheets.jsdom.test.jsx` | does not load (`./BookSheets` missing) | — |
| `hubCopy.guard.test.js` | 9 | 52 |
| `portfolioHub.flagOffBundle.test.js` | 9 | 20 |
| `CommandCenterHub.bookLayout.jsdom.test.jsx` | 7 | 108 |
| `hub/bookTabs.test.js` | 6 | 23 |
| `CommandCenterHub.bookBand.jsdom.test.jsx` | 5 | 66 |
| `src/theme/tokens.guard.test.js` | 4 | 392 |
| `src/theme/motion.guard.test.js` | 4 | 346 |
| `commandCenterHub.mount.guard.test.js` | 3 | 73 |
| `CommandCenterHub.bookLayoutHuddle.jsdom.test.jsx` | 2 | 4 |
| `hub/bandModel.test.js` | 2 | 40 |
| `CommandCenterHub.bookCeremony.jsdom.test.jsx` | 1 | 5 |
| `src/config/agentFormFlags.test.js` | 1 | 12 |
| `src/config/perGameLoadoutFlags.test.js` | 1 | 29 |

The review's rows (`16172800`, `6e112542`) were proven by planting the bug each one names (§3.4, §7), not by a red-first run.

### 3.2 The rows, by the prompt's §7

| §7 | Rows (suite: `CommandCenterHub.bookSheets.jsdom.test.jsx` unless named) |
|---|---|
| 1 Ideas | The five sections in order on the phone, the desktop, the tablet and stacked, and slice 3's stand-in gone. With no admission: no "Work an idea" and nothing being worked. The Explore door at `'on'` only (never at `'allowlist'`), and its action. "Work an idea" and Continue open today's research sheet, with focus given back. Being worked's error line, Retry and wait. The considered drafts, word for word the Idea book's. The empty portfolio. |
| 2 Partnership | Today's panel first, then History (the Idea book's finished ideas); no counts. |
| 3 The result sheet | From a Finished row and from a History row, on the phone, the desktop and stacked: on the overlay stack, its layer above the strip's and BottomNav's, the page inert, and Escape and Close giving focus back to the row. The real browser checks the point under it (§3.5). Its words match the Idea book's `ResultSheet`'s for every finished idea, including trimmed copies. |
| 4 The band's sheets | The agent's and the archetype's contents on four compositions. "Open Ideas" and "Open Setups" land on their tab. Escape gives focus back to the half. |
| 5 Worth exploring | Absent for a player not admitted, and for an admitted player with no story. At most three stories, each with its reporter. |
| 6 The brief | In the agent's sheet, with its own Retry; not under the Overview's table (here, and `bookLayout`'s Overview order row). |
| 7 The band | Two buttons ending "Open", their drawn words read once, at five compositions including 320. Each button stretched over its half's cells (`bandModel` for the cells). The bar still no control (`bookBand`, `bandModel`). The chevron rule (`bandModel`, and a one-word name). No book: no band button. |
| 8 No "Shadow" | The page, every tab, the Loadout sheet, the armory, the result and the two band sheets, at four compositions. With no book, today's "Shadow" strings stay. "your agent" when there is no usable name. The Huddle eyebrow (`bookLayoutHuddle`). Today's strings pinned (`hubCopy.guard`). |
| 9 PH-52, S3F-10, PH-30 | **PH-52:** the armory over the Loadout (Escape and Close) on three compositions; the agent record over it; a sheet opened from elsewhere replaces the open one; the Scouting Board takes the Loadout's place (`bookCeremony`); the S4R-3 focus rows (`bookCeremony`). **S3F-10:** a Retry from the card inside the Loadout sheet, inside App's deploy provider (`bookCeremony`), and its control. **PH-30:** the intent taken before the book arrives; the warm cache; a sheet already open; no intent; a first read with no book. **The lapses** (S4W-2, S4W-3, S4R-1, S4R-2), and no render warning. |
| 10 Slice 1's parity | `portfolioSwitch` is unchanged and passes. |
| 11 Bundle and guards | `portfolioHub.flagOffBundle.test.js`: every site count, both new modules, `hubFlags.js`. `tokens.guard`, `motion.guard` and `commandCenterHub.mount.guard` carry `BookIdeas.jsx` and `BookSheets.jsx`. |

The slice's suites in the final full run (Linux, `4c184a97`), all green:

| Suite | Passed | Failed | Skipped |
|---|---|---|---|
| `src/components/CommandCenter/CommandCenterHub.bookSheets.jsdom.test.jsx` (new) | 85 | 0 | 0 |
| `src/components/CommandCenter/CommandCenterHub.bookLayout.jsdom.test.jsx` | 115 | 0 | 0 |
| `src/components/CommandCenter/CommandCenterHub.bookBand.jsdom.test.jsx` | 71 | 0 | 0 |
| `src/components/CommandCenter/CommandCenterHub.bookCeremony.jsdom.test.jsx` | 10 | 0 | 0 |
| `src/components/CommandCenter/CommandCenterHub.bookLayoutHuddle.jsdom.test.jsx` | 8 | 0 | 0 |
| `src/components/CommandCenter/CommandCenterHub.portfolioSwitch.jsdom.test.jsx` (slice 1, unchanged) | 26 | 0 | 0 |
| `src/components/CommandCenter/hubCopy.guard.test.js` | 61 | 0 | 0 |
| `src/components/CommandCenter/commandCenterHub.mount.guard.test.js` | 76 | 0 | 0 |
| `src/components/CommandCenter/portfolioHub.flagOffBundle.test.js` | 29 | 0 | 0 |
| `src/components/CommandCenter/hub/bookTabs.test.js` | 29 | 0 | 0 |
| `src/components/CommandCenter/hub/bandModel.test.js` | 42 | 0 | 0 |
| `src/components/AgentForm/agentForm.flagOffBundle.test.js` | 24 | 0 | 0 |
| `src/config/agentFormFlags.test.js` | 13 | 0 | 0 |
| `src/config/perGameLoadoutFlags.test.js` | 31 | 0 | 0 |
| `src/theme/tokens.guard.test.js` | 396 | 0 | 0 |
| `src/theme/motion.guard.test.js` | 350 | 0 | 0 |

### 3.3 The checks at the code head (`4c184a97`)

| Check | Result |
|---|---|
| Full Linux suite (WSL, Node 20.20.2, `TZ=UTC`, `--maxWorkers=8`, under `flock`; lockfile `6d01297094c2`) | **exit 0** in 369 s. 1,729 test files; **40,290 rows passed, 0 failed**, 203 skipped, of 40,493. (At `6e112542`: exit 1, 40,288 passed and 1 failed, FC-1.) |
| `npm run lint:gate` (Linux) | **exit 0** (`eslint . --config eslint.gate.config.js --max-warnings 0`) |
| `npm run test:rules` (Linux, the emulator) | **exit 0**: 48 files, 889 rows passed |
| ESLint, gate config, on the 30 changed JS files (Windows) | exit 0, no warnings |
| **The switch-off build vs `main` `c938b0af`** | Built from LF `git archive` trees (`main`'s, then the head's unpacked over it; the branch deletes no file). Both builds exit 0, 125 files each with the same names. **64 of 64 non-map files are byte-identical**, `index.html` included. The one file that differs is the hub chunk's source map, which carries the source text. The same holds at `6e112542`: `4c184a97`'s new import in `HuddleSheet.jsx` moved no module. |
| The switch-on build (the head, with the switch flipped in the build tree only) | exit 0. The hub chunk holds `data-hub-book-ideas`, `data-hub-band-open`, "Worth exploring", "Your research partner", "Who runs your short slot" and "What each desk considered"; the switch-off build holds none of them. |

### 3.4 Planted bugs at the code head

I planted each bug in the worktree, ran its suites, and restored the file from the commit. A plant is killed only when vitest exits non-zero with named rows failing on assertions. The first six ran at `6e112542`; the files they touch are the same at `4c184a97`.

| Plant | Result |
|---|---|
| FC-1: the Huddle eyebrow reads the loadout scope unguarded (`4c184a97`) | killed by the A2 row |
| FC-1: the Deploy card's title reads it unguarded (`4c184a97`) | killed by the A2 row (as the suite's red at `6e112542` was) |
| S4R-1: the `back` clause removed from `bookSheetLapsed` | killed, 3 rows (the record over the Loadout on both sites, the desktop's armory over it) |
| S4R-2: the armory taken out of the lapse | survives alone: the phone's armory opens only inside the Loadout sheet, so the `back` clause lapses it first |
| S4R-2 as a pair: that plant plus the `back` clause removed | killed, 4 rows, including the phone's armory row |
| S4R-3 (M36): `close()` not restoring the Loadout's opener | killed, 2 rows (the armory and the record, then the board's deploy) |
| S4W-1: the board nests over the Loadout | killed, 5 rows |
| S4W-3: the result never lapses with its idea | killed, 2 rows |

The worktree was clean after every restore. The refuter's own plants at `16172800` (§7) covered the rest: every S4W-2 half, the 12 battery gaps, S4G-7 and the S4W-1 fix.

### 3.5 The real browser (§8)

**The harness.** The real hub, built from an LF archive of `4c184a97` with the switch flipped in that tree only. It runs on the Idea book's own B5 views (settledToday, an admitted player, three stories), with the strip and a BottomNav stand-in, in headless Edge (`--use-angle=d3d11`) at 320 × 568, 390 × 844, 834 × 1112 and 1440 × 900. At each width it walks:
- the Overview;
- the Ideas tab, then "What each desk considered" opened;
- the result sheet from a Finished row;
- Partnership;
- the agent's sheet and the archetype's sheet from the band's halves;
- the Loadout sheet;
- the agent record over it, then the armory over it.

**What it measures in each frame:**
- no sideways scroll of the page or the hub;
- no element past either edge;
- no element clipping its own text;
- the open sheet is the top layer at the bottom of the screen (over the strip and the nav), at its centre and at the bottom left;
- the sheet's dialog fits the screen.

For the band, a tap on each half's figure, name and status lands on that half's button, and the bar is under neither. For PH-52, the record and the armory paint over the Loadout sheet, and the record's close lands back on its button.

**Result: 48 frames.**
- No sideways scroll and nothing past an edge, at any width.
- Every sheet is on top at every point.
- Every band tap lands on its half.
- PH-52 holds at every width.
- No page error.

The one flag is at 320, in 9 frames: today's strip line "Speculator · No book · open market" is clipped. That is its own `text-overflow: ellipsis` (`data-hub-strip-line`), from before this slice, which changes no strip file. Pictures: `docs/audits/20261128_PORTFOLIO_HUB_SLICE4_PICTURES/` (31 files, with `measures.json`). The Ideas tab at 390 and 1440, the agent's sheet at 390 and Partnership at 390 are also in `Documents\claude-reports\`.

## 4. Which doors are drawn, for whom, and what decides it (PH-51)

| Door | Where | Drawn when | Decided by |
|---|---|---|---|
| Work an idea | Ideas tab, first | the player is admitted to research | ConnectedHub's research door (`useHubResearchAdmission` with `SHARED_RESEARCH_MODE`, `'allowlist'` on `main`: the cockpit verdict); its action opens today's Shared Research sheet |
| Explore | Ideas tab, second | Explore is open to everyone: `EXPLORE_MODE === 'on'` | `hub/hubFlags.js exploreDoorOpen()`. At `'allowlist'` Explore opens only for a player its own research read admits, a read the hub does not make, so no door; at `'off'` (`main`) nobody sees Explore. **So on `main` and on the smoke branch this door is never drawn.** Its action is `hub.setScreen('search')`, whose first tab at `'on'` is Explore. |
| Continue | Being worked | an open investigation | the research door's progress (today's) |
| Worth exploring (and its "Work an idea") | the agent's sheet | admitted to research, and the story selector holds at least one story | the same admission; `researchDoor.stories` |
| Read the full brief | the agent's sheet | always (the brief's own More) | today's `BriefSection`: the app has no other brief surface |
| Open Ideas, Open Setups | the two band sheets | always | the book layout's own tabs |
| A Finished or History row | Ideas, Partnership | every finished idea in the view | the result sheet |

## 5. S3F-10: what I found

The row was written first (`CommandCenterHub.bookCeremony.jsdom.test.jsx`, inside App's deploy provider with a real hold and a refusal the ceremony does not show). Without the fix (probed with `retryClosing` taken out): the Retry on the Deploy card inside the phone's Loadout sheet started the deploy (a second request), the root ceremony rose over the still-open Loadout sheet, and **the Loadout sheet was still open once the ceremony closed**. So the ceremony does run over an open sheet. The fix closes the Loadout sheet as the Retry starts, as the strip's Retry closes the phone armory; every other action of the card leaves the sheet open (the control row: Dismiss).

The review found the same defect through a second door (S4W-1): the Scouting Board, opened from that card, would have nested over the Loadout sheet, and its own Deploy was refused there. The board now takes the Loadout's place, as in slice 3 (§8).

## 6. What the design draws that has no built source, left out (PH-41, PH-11)

| The design draws | Why it is not drawn | What is drawn instead |
|---|---|---|
| "Saved. Your agent may draft from it at a close." (Ideas) | Spec §5: false while saved theses are off | Nothing |
| A worked item's chip ("From a story", "Your observation") and its quoted question | The research door holds one line for the open investigation, no item list | Today's door line and Continue |
| "Every idea, from the first question to its result." (the area's line) | The tab is named; the line describes more than the tab holds | Nothing |
| Each lane's count ("2", "3") | A count in the hub (PH-41) | Nothing |
| The desktop's three lanes side by side | The built idea detail needs about 340 px | The portfolio's ideas in two columns on the desktop |
| "What each desk considered at the last close" · "{n} drafts" | "At the last close" is not the view's claim; the count would be the hub's | "What each desk considered"; each desk's own tally (the server's) when opened |
| "Read the full brief" | No brief surface beyond the brief itself | The brief's own More |
| "Worth exploring": a "Story" / "Question" chip and a quoted prompt per item, and "Open Explore" | The selector's items carry a headline and a reporter; Explore is off | The headline and the reporter; "Work an idea", whose start view offers the same stories |
| The agent's desk: "Runs your medium and long ideas · 2 running" | A count, and words the view does not hold | The view's desk name and lane: "Atlas’s desk · Medium · Long" |
| The archetype's sheet: six archetype tiles, each with a stop line and a closed-test count, "Runs it now", "Change" | PH-11 (no control that cannot work; the archetype is fixed at book creation) and no source for the lines or counts | The archetype's name and "runs your short slot"; its desk line |
| Partnership: the standing research preference card (Inspect, Edit, Withdraw), "Whose ideas and setups did what" with its counts, the Ideas / Tests filter | Not built; the counts wait for slice 0b; a one-option filter does nothing | The built panel; History (every finished idea is an idea) |
| The split sheet and its presets | PH-11, PH-39 | The bar stays plain |

## 7. The review (BUILD_RULES §2)

Three lenses ran at `0d9f0746`, each on its own `git archive` snapshot, read-only on git:
- **S4G**: the switch off, the guards, conformance to the spec;
- **S4W**: the product's behaviour (sheets, focus, the overlay stack, the ceremony);
- **S4T**: a mutation battery of 72 planted bugs.

I fixed what they found in `7fff8533`, with rows for the battery's survivors in `16172800`. A **refuter** then ran at `16172800`. It tried to refute every finding and to break every fix, row and reading, with its own plants and scratch rows. I fixed what it found in `6e112542`. At `6e112542` I planted each of the refuter round's defects again (§3.4).

| id | Severity | Finding | Refuter | Disposition |
|---|---|---|---|---|
| S4W-1 | major | From the phone's Loadout sheet, the Scouting Board opened over it (PH-52's nesting). Its own Deploy was then refused, because the deploy provider admits the board's tap only while the hub's overlay depth is 1 (`DeployAttemptContext.jsx`). | CONFIRMED. With the real board, the tap deploys 0 times. No other sheet opened from the Loadout can start a deploy or a ceremony. | **Fixed** (`hub/bookTabs.js` `bookSheetOverLoadout`): the board takes the Loadout's place, as in slice 3. Rows in `bookCeremony`. Planted again at `6e112542`: killed by 5 rows. PH-52's letter is not met for the board: Q-2. |
| S4W-2 | major | The agent's, archetype's and result sheets kept the sheet slot through today's layout and reopened without a tap when the book came back. | CONFIRMED. Each half of the fix is killed by its own plant. No "Cannot update a component" warning. | **Fixed** (`BookLayout.jsx` `bookSheetLapsed`, called in each shell's render). Rows in `bookSheets`. |
| S4W-3 | major | The result sheet's slot outlived its idea, which a refresh had dropped, and reopened when the idea came back. | CONFIRMED. A key that is only stale during a refresh is not a regression: the previous read is kept. | **Fixed** (the same function). Planted again: killed by 2 rows. |
| S4W-4 | minor | A site flip (phone ↔ desktop) before the read answers spends the PH-30 intent. | Reading holds (code read): today's shells spend it the same way. | Reading (§8, R-6). |
| S4W-5 | nit | Each half's name is heard twice in browse mode, because the figures keep their image labels outside the half's button. | Reading holds. | Reading (§8, R-7). |
| S4G-1 | minor | The bundle test cannot see a new import that reorders the hub chunk's modules (what happened, and was fixed, in the first build). | CONFIRMED. | A note in the bundle test's header, plus the whole-build comparison at the code head as a cited step (§3.3). |
| S4G-2 | — | Cite the switch-off measurement at the head. | It failed as a disposition at `16172800`, because nothing had been cited yet. | Cited: §3.3, 64 of 64 at `6e112542` and at `4c184a97`. |
| S4G-3 | nit | `bookTabs.js` claimed to read only its arguments but read the DOM. | Fix holds. | **Fixed**: the predicate takes a boolean. |
| S4G-4 | nit | The Ideas tab's order follows the prompt's list ("What each desk considered" last), not the design, which puts it inside "Being worked". | CONFIRMED. The prompt contradicts itself ("as the design orders it", then a list). | The prompt's list is built: Q-3. |
| S4G-5 | nit | Two headings: the brief in the agent's sheet, and Partnership's "History" over HistoryTab's "Finished ideas". | The brief fix holds (nit S4R-4 below). | **Fixed** for the brief; Partnership's kept (§8, R-8). |
| S4G-6 | nit | `ARMORY_COPY.intro` ("…Shadow wears…") is drawn by the armory dialog when it has no per-game card. | Reading holds, conditional on the shipped flags. | Reading: unreachable while `PER_GAME_LOADOUT_ENABLED` is on (the Fable review's S3F-9) (§8, R-5). |
| S4G-7 | nit | The result's parity row had no item without a thesis or an end date. | Fix holds. Both of the refuter's plants are killed by the trimmed copies. | **Fixed**. |
| S4T | — | 72 mutants: 55 killed, 17 survived. Of the survivors, 12 are real gaps; M14 and M40 are proven equivalent; M27 and M36 were argued equivalent; M64 was killed outside the slice's rows. | All 12 gaps are re-planted on `16172800`, each killed by a named row. M27 is equivalent alone (`bookSheetLapsed` closes it first) and killed as a pair (3 rows). **M36's equivalence is refuted** at `16172800` (S4R-3). | Rows for the 12 (`16172800`); M36 is pinned (S4R-3). |
| S4R-1 | major | PH-52's `back` pointer outlived the book: an agent record or armory left open over the Loadout through today's layout brought the Loadout sheet back with no tap, on top. | (the refuter's own) | **Fixed** (`6e112542`): a sheet whose entry names the Loadout lapses with the book. Rows on both sites. Planted again: killed by 3 rows. |
| S4R-2 | row gap | Nothing pinned the armory's "the book comes back" half. | (the refuter's own) | Rows (`6e112542`). The phone's armory opens only from inside the Loadout sheet, so it now lapses twice (the `back` clause and its key). Planted as a pair: killed by 4 rows, including the phone's armory row. |
| S4R-3 | row gap | The battery's M36: after a sheet over the Loadout closes, a board deploy under the ceremony gave focus to the hub's shell, not to the strip's Loadout button. | (the refuter's own) | Rows (`6e112542`): the armory and the record. Planted again: killed by 2 rows. |
| S4R-4 | nit | The brief sat in two nested named regions. | (the refuter's own) | **Fixed**: the wrapper is a plain block. |
| FC-1 | major (a guard red) | Found by the full Linux suite at `6e112542`. `agentForm.flagOffBundle`'s per-game kill switch (build A2) found the loadout scope's context in `DeploySection.jsx`'s bundle. The PH-50 title read it inside the portfolio switch's ternary, which that bundle cannot fold, so with per-game loadouts killed the module would still ship. `HuddleSheet.jsx`'s eyebrow had the same read but was outside the row. Neither the lenses nor my targeted runs caught it; the full suite did. | — | **Fixed** (`4c184a97`): both read it only while `PER_GAME_LOADOUT_ENABLED` is on. The per-game census pins the two lines, and the A2 row covers `HuddleSheet.jsx` too. Each unguarded read, planted again: killed by the A2 row. No exception added. |

No lens found a switch-off defect at any head. S4G measured the switch-off build at `0d9f0746` (64 of 64), and the refuter measured it at `16172800` (64 hashed names, the same as main's).

## 8. Readings and questions

**Questions for the founder**

- **Q-1. The result sheet re-draws the Idea book's result.** It does not host the result itself.
  - The Idea book's `ResultSheet` (`IdeaBookScreen.jsx:470`) holds an effect and its own fixed overlay. The mount guard keeps it on the page's side, and this slice may not change that file beyond the folded option.
  - So `BookResultSheet` draws the finished item's own fields with the Idea book's own parts (`IdeaBookParts.jsx`) and words (`IDEA_BOOK_COPY`). A row compares its text with `ResultSheet`'s for every finished idea of the B5 scenes, plus copies trimmed of a thesis and an end date.
  - Should a later slice split a pure result body out of `ResultSheet`, so both draw one component?
- **Q-2. The Scouting Board does not return to the Loadout sheet.** Opened from the Loadout sheet, the board takes the sheet's place (S4W-1), so closing it lands on the strip's Loadout button, not on the Loadout sheet. That departs from PH-52's letter.
  - Nesting it would refuse its Deploy: the deploy provider admits the board's tap only at hub overlay depth 1.
  - Keep this, or change the provider's admission in a later slice?
- **Q-3. The Ideas tab's order.**
  - Built: the prompt's list (doors, Being worked, In the portfolio, Finished, What each desk considered).
  - The design and the Phase 0 audit's "Drawn" list put "What each desk considered" inside Being worked, before In the portfolio.
  - Which order?
- **Q-4. Today's Research panel is gone from the book's Ideas tab.** That panel is slice S6's card: the equipped list's idea, its status, its honest line about the agent and its Forge door. §6.1 says the tab replaces slice 3's stand-in, which was that panel. So a book owner no longer reaches the equipped list's idea from the hub (the Forge still holds it). Is that intended?
- **Q-5. "Worth exploring" stories are not tappable.**
  - Each story is its headline and reporter, with one door, "Work an idea", whose start view offers the same stories.
  - The design's "Open Explore" waits for Explore to open.
  - When Explore opens, should each story open it?

**Readings (built as read)**

- **R-1. PH-6, "History with the Ideas filter."** The view's history holds only finished ideas (`api/_utils/practiceField/bookView.js:1087`), so History filtered to Ideas is the whole of it. No filter control is drawn: a one-option control does nothing, and the Tests filter waits (spec §9).
- **R-2. The Explore door is never drawn on `main` or on the smoke branch.** `EXPLORE_MODE` is `'off'` there. Its rows mock the mode.
- **R-3. The "full brief" door is the brief's own More.** The app has no other brief surface.
- **R-4. The result's columns are the server's words.**
  - The result's "Process" column ("Followed the plan" and the like) comes from the view.
  - No hub string uses a §5-barred word, and none says the agent reads, learns from or uses ideas. `hubCopy.guard` pins both.
- **R-5. `ARMORY_COPY.intro`** ("…Shadow wears…") is unreachable while `PER_GAME_LOADOUT_ENABLED` is on, which the book layout assumes (S3F-9, carried to the flip).
- **R-6. A site flip spends the PH-30 intent.** A flip before the read answers spends it, as today's one-shot rule does (S4W-4).
- **R-7. The halves' names are heard twice.** In browse mode each half's name is heard twice: once from the figure's image label (slice 2's, which says more: the state and the armor), once from the button (S4W-5).
- **R-8. Partnership has two headings.** Partnership's "History" heading sits over HistoryTab's own "Finished ideas" heading (S4G-5, kept: the section is named for the tab's design).
- **R-9. The sheets' doors return focus to the band.** "Open Ideas" and "Open Setups" close their sheet, select the tab, and give focus back to the band's half (§7 item 4).
- **R-10. The branch name.** The session's worktree branch carries a suffix (`-af7af7`). It is pushed under the prompt's name.

## Summary for the direction chat

> **Portfolio hub slice 4 (Ideas, Partnership and the sheets): built, dark, draft PR on Hold.** Base `main` `c938b0af`; code head `4c184a97`. No stop fired.
>
> **What was built**
>
> - **The Ideas tab:** "Work an idea" and "Explore" (each only where it is open to that player; Explore is off, so never on `main`), Being worked, In the portfolio (two columns on the desktop), Finished, and What each desk considered (folded).
> - **The Partnership tab:** the built panel, then History.
> - **A result sheet** for a finished idea.
> - **The band's halves are buttons.** The agent's half opens a sheet with the brief, "Worth exploring" (admitted players only) and its desk. The archetype's half opens who runs the short slot and its desk.
> - **No "Shadow" for a book owner:** "Send Atlas into a game", "Atlas · fitted preview", "Huddle with Atlas".
> - **Carried items:**
>   - PH-52: a sheet opened from the Loadout sheet returns to it. The Scouting Board is the exception; Q-2.
>   - S3F-10: the ceremony did run over an open Loadout sheet; the sheet now closes on Retry.
>   - PH-30: the League door now opens the Loadout sheet.
>
> **Checks at the code head**
>
> - Full Linux suite exit 0 (40,290 passed, 0 failed); `lint:gate` exit 0; `test:rules` exit 0.
> - The switch-off build is byte-identical to `main`: 64 of 64 non-map files.
> - The switch-on build carries the new tabs and sheets.
> - Headless Edge at four widths: no overflow, every sheet on top.
>
> **Review**
>
> - Three lenses, a refuter and planted bugs. Five majors, all fixed with rows:
>   - the board's refused deploy;
>   - sheets reopening without a tap (three of these);
>   - a per-game kill-switch guard red, found by the full suite.
>
> **Questions**
>
> - Q-1: split a result body out of the Idea book's `ResultSheet`, so the hub need not re-draw it?
> - Q-2: the Scouting Board does not return to the Loadout sheet. Keep that?
> - Q-3: the Ideas order: the prompt's list or the design's?
> - Q-4: today's Research panel (the equipped list's idea) is no longer in the book's Ideas tab. Intended?
> - Q-5: should "Worth exploring" stories open Explore once it opens?
