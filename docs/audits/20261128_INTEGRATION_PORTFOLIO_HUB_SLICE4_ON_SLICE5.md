# Portfolio hub, slice 4 onto slice 5 — integration report

**Date:** 28 Nov 2026 · **Branch:** `claude/portfolio-hub-s4-ideas-partnership-sheets`, slice 4's PR #1132 (worked in the session worktree branch `claude/portfolio-hub-s4-s5-integration-13c33a` and pushed under the PR's branch name; no new PR) · **`git fetch origin`** was the first step, and again before the push: `main` had not moved. · **`main`:** `1656fd5e`, PR #1131 (slice 5) merged. · **Slice 4 before this run:** `c12df71c` (code head `4c184a97`). · **Spec:** `docs/specs/20261126_COMMAND_CENTER_PORTFOLIO_HUB_BUILD_SPEC_V1.md` and Amendments A to E (E committed here). · **The switch ships off.** The PR stays a draft; it is not merged, not marked ready, and CI was not watched. · **Pictures:** `docs/audits/20261128_PORTFOLIO_HUB_SLICE4_ON_SLICE5_PICTURES/`.

| | |
|---|---|
| **Stops** | None fired. ST-1: slice 5 is on `main` (PR #1131 merged at `1656fd5e`), and slice 4's PR #1132 is an open draft at `c12df71c`, whose one commit after the code head `4c184a97` touches `docs/` only. ST-2: every conflict was settled by keeping both slices' work. ST-3: the full Linux suite exits 0, with no failure anywhere. ST-4: the switch-off build is byte-identical to `main` in 64 of 64 non-map files. |
| **The merge** | `b945fa76` brings `origin/main` in. 11 files conflicted, and each was settled by keeping both sides (§1). The switch sites were recounted from the merged source: the hub file 21, `PhoneTabs.jsx` 5, `IdeaBookScreen.jsx` 5 (§2). |
| **Where the slices meet** | Seven meeting points checked on the merged code. Each has a row, 33 runs in all, in `CommandCenterHub.bookSheets.jsdom.test.jsx`. 14 planted defects, every one killed on its own row (§3). |
| **Amendment E** | Committed character for character as `docs/specs/20261128_COMMAND_CENTER_PORTFOLIO_HUB_SPEC_V1_AMENDMENT_E.md` (`606953b9`), with its `docs/README.md` row. |
| **Checks** | At the code head `a9e43c0b` (§4):<br>• the full Linux suite exits 0: 40,475 passed, 0 failed;<br>• `lint:gate` exits 0;<br>• `test:rules` exits 0: 889 of 889;<br>• the switch-off build is byte-identical to `main` in 64 of 64 non-map files;<br>• the switch-on build carries both slices;<br>• headless Edge at four widths, 64 frames: no horizontal overflow, every sheet on top. The one flag is today's strip line at 320, which predates slice 4.<br>The suite and the build pair ran again at the pushed head (§4.5). |
| **Refuter** | One pass over the merge, against both parents: nothing was dropped or doubled. One minor finding (R-1), and I repeated its plant. A guard premise of slice 5's no longer holds now that slice 4 opened the Idea book's parts and copy to the hub. No behaviour changed; it is Q-1. Three nits, left for the fix round (§5). |
| **Smoke** | `claude/portfolio-hub-s3-smoke` is force-pushed as the pushed head plus the flip's four edits and the docstring line. No PR, never merged. Its commit and Vercel preview URL are in the session's final message. Vercel's Preview environment has neither `PRACTICE_FIELD_PLAYER_UIDS` nor `COCKPIT_ALLOWLIST_UIDS` (Q-2). |

## 1. What conflicted, and how each was settled

`git merge --no-ff origin/main` into `c12df71c`. Since the two slices' common base `c938b0af`, `main` held only slice 5's seven commits. Twelve files were touched by both slices, and eleven of them conflicted. `hub/hubCopy.js` merged cleanly, with both slices' blocks.

| File | The conflict | How it was settled |
|---|---|---|
| `BookLayout.jsx` | Two import blocks. Slice 4 kept `DesksTab` and added its sheets' imports; slice 5 removed `DesksTab` and added `BookSetups`. The Setups arm itself merged cleanly: slice 5's `<BookSetups view={view} layout={layout} />` (:212) replaced slice 3's stand-in, which slice 4 had left alone. | Slice 4's imports (`bookFinishedOf`, `bookLoadoutShown`, `DISPLAY_ACTIONS`, `finishedKeyOf`, `BookIdeas`, `BookHistory`, the three sheets) and slice 5's `BookSetups`. The `DesksTab` import goes, because slice 5 removed the stand-in that took it. Two header comments, which the textual merge left describing slice 3's stand-ins, now name the merged arms (comment only, :13–15, :30). |
| `CommandCenterHub.jsx` | The import block after `BOOK_SHEETS`. | Slice 4's `BookLayout` line (the wider name list) and its `BookBand` and `hubFlags` imports (:194–199), then slice 5's comment and `bookMarketWordOf` (:200–203). Slice 5's `BookLayout` line was a subset of slice 4's, so it was dropped. Every site from both slices merged cleanly, including slice 5's header site in `useShared` (:276). |
| `commandCenterHub.mount.guard.test.js` | (a) the permitted terminals: slice 5 rewrote the options scope's description, and slice 4 added four terminals after it; (b) the slice 3 takers row: `DesksTab`'s taker. | (a) Slice 5's description (:690) and slice 4's four terminals with their comment (:691–700). (b) `DesksTab` is taken by `sections/BookSetups.jsx` (slice 5, :1539), and `HistoryTab` and `IdeaPanel` by `sections/BookIdeas.jsx` (slice 4, :1541). No Idea book part is taken by two hub files, so no takers row names two. Slice 5's one-reader row for the market schedule, its specifier fix and slice 4's `DRAWN`/`PAGE_ONLY` moves merged cleanly. |
| `portfolioHub.flagOffBundle.test.js` | Four blocks: the site table's head, its rows, the new modules, and the names the switch-off bundle must not hold. | Every count recounted from the merged source (§2), not added. Both slices' rows and modules. The name list is the union: slice 4's 24 names, plus slice 5's three that slice 4 lacked (`bookMarketWordOf`, `BookSetups`, `deskHeadAndCalls`). Slice 4's module-path row and slice 5's module-path row both stay. |
| `hubCopy.guard.test.js` | (a) slice 3's row of `PORTFOLIO_HUB_COPY`'s top-level keys; (b) the two slices' describes, written at the same place. | (a) The key list holds both slices' keys: `agentSheet`, `archetypeSheet`, `band`, `deskRowLabel`, `header`, `ideas`, `loadoutSheet`, `named`, `needsYou`, `partnership`, `result`, `setups`, `tabs` (:719). (b) Slice 4's describe, then slice 5's, each whole. |
| `CommandCenterHub.bookLayout.jsdom.test.jsx` | The title of slice 3's "each tab draws its panel" row, which both slices renamed. | One title naming both: "the Overview, slice 4's Ideas, the archetype desk's Setups panel (slice 5), slice 4's Partnership". The row's body merged cleanly. It holds slice 4's Ideas and Partnership assertions and slice 5's Setups one. |
| `src/theme/tokens.guard.test.js`, `tokenGuardBaseline.json`, `motion.guard.test.js`, `motionGuardBaseline.json` | Each slice appended its two new files at the same place. | Both slices' four files: `sections/BookIdeas.jsx`, `BookSheets.jsx`, `sections/BookSetups.jsx`, `hub/bookHeader.js`. The motion baseline needed the closing brace between the two slices' entries. Both baselines parse. |
| `docs/README.md` | Each slice's build report row, at the same place. | Both rows. Amendment E's row was added in its own commit. |

Line endings: the worktree checks out CRLF (`core.autocrlf=true`). Every resolved file kept its own line endings, with no mixed file, and the blobs are LF.

Every `describe` and `it` title of every test file either slice touched was counted at the base, at both slices and at the merge. For each title, merged = slice 4 + slice 5 − base, with one exception: the bookLayout row renamed above. So no row was dropped or doubled. The full suites agree. Slice 4's final run held 40,493 rows and slice 5's 40,520, so the base held 40,368 if each slice only added rows. The merge at `606953b9` ran 40,645 rows, which is 40,493 + 40,520 − 40,368, across 1,732 files: the base's 1,728, plus slice 4's one new test file and slice 5's three.

## 2. The switch sites, recounted

Counted on the merged source the way the bundle test counts them (a conditional or `if` whose test reads `COMMAND_CENTER_PORTFOLIO_HUB_ENABLED` first, not looking inside a counted site). The bundle test now pins the merged column.

| File | Base `c938b0af` | Slice 4 `c12df71c` | Slice 5 `1656fd5e` | **Merged** |
|---|---|---|---|---|
| `CommandCenterHub.jsx` | 15 | 20 | 16 | **21** |
| `PhoneTabs.jsx` | 4 | 5 | 4 | **5** |
| `ShadowStage.jsx` | 15 | 15 | 15 | **15** |
| `HubAgentForm.jsx` | 1 | 1 | 1 | **1** |
| `Armory.jsx` | 2 | 3 | 2 | **3** |
| `sections/ActivitySection.jsx` | 1 | 1 | 1 | **1** |
| `PracticeField/IdeaBookScreen.jsx` | 3 | 3 | 5 | **5** |
| `sections/DeploySection.jsx` | 0 | 1 | 0 | **1** |
| `HuddleSheet.jsx` | 0 | 1 | 0 | **1** |
| `hub/useHubSheets.js` | 0 | 4 | 0 | **4** |
| `HubHeader.jsx` | 0 | 0 | 1 | **1** |
| `hub/useHubReaders.js` | 0 | 0 | 3 | **3** |

The new modules that must leave nothing in the switch-off graph are both slices' four: `sections/BookIdeas.jsx`, `BookSheets.jsx`, `sections/BookSetups.jsx` and `hub/bookHeader.js`.

## 3. Where the two slices meet

Each meeting point was read on the merged code, then given a row in `CommandCenterHub.bookSheets.jsdom.test.jsx`, in a new describe at its end (:992). Each row was then run against planted defects. A plant counts as killed only when vitest exits non-zero and that row's own runs fail on assertions. Each planted file was restored byte for byte, and `git status` was clean after every plant.

| # | What I found | The row (runs) | Plants, and the rows each failed |
|---|---|---|---|
| 1 | **The archetype's sheet opens Setups.** "Open Setups" (`door(BOOK_TABS.SETUPS)`, `BookLayout.jsx:285`) closes the sheet and selects Setups. The panel drawn is slice 5's `BookSetups`, with the desk's note and drafts. Focus goes back to the band's archetype half, the sheet's opener. | 1 (4 compositions) | Setups arm drawing a stand-in: rows 1–4. "Open Setups" selecting Ideas: row 1. |
| 2 | **A desk row opens Setups.** The Overview's archetype desk row (`bookTabForDesk`, `focusing`) lands on slice 5's panel, with focus on the Setups tab. | 2 (4) | A desk row moving no focus: row 2. The stand-in arm: rows 1–4. The Overview taking Setups' option (its desk rows lose their "Open Setups" names): rows 2 and 4. |
| 3 | **No "Shadow" for a book owner.** Slice 4's scan (`shadowHits`) run over slice 5's Setups panel and the header, then with each band sheet open over Setups. Two scenes: `settledToday`, and `desksAdmit`, where the desk wrote a note and drafts. The row first checks that what the scan covers is drawn: the panel's heading, the runs line, the idea, the desk's drafts, and the header's "· Market open". Nothing says "Shadow". | 3 (5 compositions, 320 included, × 2 scenes) | A label on the panel saying "Shadow": row 3. The header's word saying "Shadow": row 3. |
| 4 | **The parts' options do not leak.** Slice 5's option is set only inside `BookSetups`' own provider. Slice 4's "What each desk considered" draws its drafts itself (`DeskConsidered` in `sections/BookIdeas.jsx`) and never uses `DeskSection`, so no option can reach it. The row says that much, not more. The row pins three things. (a) Setups draws the Desks content without its head and calls, and its note and drafts match the screen's own text. (b) The Ideas tab's considered drafts keep the desk's name, draw no calls, and match the screen's drafts. (c) The Idea book's own screen keeps its head and calls, and the Overview keeps its Cash row off. | 4 (phone, desktop) | Setups setting no option: row 4. The Overview taking Setups' option (its Cash row comes back): rows 2 and 4. The option read loosely, so it reaches a host that sets none: row 4. |
| 5 | **The header with the band.** In the book layout the header's first line is the date and "Market open", the band's two halves are buttons, no element has a positive `tabindex`, and the keyboard order is the header's controls, then the agent's half, the archetype's half, then the tabs. The real browser walked the same order at all four widths (§4.4). | 5 (5 compositions) | The book header keeping the name: rows 3, 5, 6 and 7. The halves taken out of the keyboard order: row 5. |
| 6 | **The brief.** It is only in the agent's sheet: on no tab, not under the Overview's table, not in the header. Slice 5's header change did not bring it back. | 6 (4) | The brief back under the Overview's table: row 6. |
| 7 | **The book leaving and returning.** Setups selected, a band sheet open; a read takes the book away, then brings it back. While it is away there is no sheet and today's header ("… · Flash"). When it returns, nothing reopens, nothing is inert, and the header shows the date and "Market open" again. It is the same `<header>` element throughout. | 7 (phone and desktop, × the archetype's and the agent's sheets) | Book sheets that never lapse: row 7. Today's header losing the name whenever the switch is on: row 7. |

All 33 runs pass on the merged code. The 14 plants: 14 killed, none survived, none broken.

## 4. The checks

The commits this run adds to the branch:
- `b945fa76`, the merge;
- `606953b9`, Amendment E and its row;
- `a9e43c0b`, the meeting rows, which is the **code head**;
- then this report, its pictures and its README row.

`main` did not move during the run (`git fetch origin` before the push: `1656fd5e`).

### 4.1 At the code head `a9e43c0b`

| Check | Where | Result |
|---|---|---|
| Full suite (`vitest run --maxWorkers=8`, `TZ=UTC`, under `flock /tmp/pd-suite.lock`) | WSL Ubuntu, a worktree of `~/pd-ci` at the commit, lockfile `6d01297094c2`, Node 20.20.2 | **exit 0** in 372 s: 1,732 files, **40,475 passed, 0 failed**, 203 skipped (40,678). |
| The same, at the merge's docs head `606953b9`, before the meeting rows | the same | exit 0 in 387 s: 1,732 files, 40,442 passed, 0 failed, 203 skipped (40,645). |
| `npm run lint:gate` | the same | **exit 0** |
| `npm run test:rules` (the Firestore emulator) | the same, JDK 21 | **exit 0**: 48 files, 889 of 889 |
| The meeting rows | Windows, the worktree | 33 of 33 |
| The hub, Idea book, theme and config directories (after the conflicts were settled) | Windows, the worktree (CRLF) | 4,882 passed, 2 failed, 4 skipped. The two reds are both in `src/config`. `shadowCpuQuoteIntegrityFlags.test.js` is the known Windows-only (CRLF) red that slices 1, 3 and 5 recorded. `backingBetaFlags.test.js` timed out under load (a stack-trace error); it passed alone three times and in both full Linux suites. A flake, by the prompt's rule. |

### 4.2 The switch off: the whole build against `main`

`main` `1656fd5e` and the code head were built in one LF tree from `git archive`. `main` was extracted and built, then the head was extracted over it (the branch deletes no file against `main`) and built again. Each `dist` was moved out of the tree before the next build. Both builds exit 0, with 125 files on each side and the same names.

- **0 of 64 non-map files differ.** `index.html` is `d8e6f19fce90…` on both sides, the hub chunk `CommandCenterHub-rfjZHMm9.js`, the CSS `index-DXxojBT9.css`.
- One source map differs, `CommandCenterHub-rfjZHMm9.js.map`, which carries the source text (ruling B3-9).
- The same holds at `606953b9`.
- The new rows' text under `src/` minted no CSS.

### 4.3 The switch on

The same tree with the switch set on in that copy only builds with exit 0 (`CommandCenterHub-CJJDTdcz.js`). It carries both slices, and the switch-off build carries none of them:

| Marker | Slice | Switch off | Switch on |
|---|---|---|---|
| `data-hub-book-ideas` | 4 | 0 | 9 |
| `data-hub-band-open` | 4 | 0 | 2 |
| "Worth exploring" · "Your research partner" · "Who runs your short slot" · "What each desk considered" | 4 | 0 each | 1 each |
| `data-hub-book-setups` · `data-hub-setups` | 5 | 0 · 0 | 2 · 15 |
| "what it holds, what it wrote and what it considered" · "Runs your short slot" | 5 | 0 · 0 | 1 · 1 |
| `deskHeadAndCalls` | 5 | 0 | 3 |
| "Market open" · "After hours" · "Market closed" in the hub chunk | 5 | 0 · 0 · 0 | 1 · 1 · 1 |

### 4.4 The real browser

**The harness** is slice 4's, extended for the merge:
- the real `CommandCenterHub`, built from an LF archive of `a9e43c0b` with the switch on in that tree only;
- the readers stubbed at the jsdom suites' seams, over the Idea book's B5 views (agent "Atlas", an admitted player, three stories);
- slice 5's `?market=` stub of the market schedule (here `OPEN`);
- the app's three style sheets, the desktop's 220 px sidebar offset, and a 64 px BottomNav stand-in on the phone;
- headless Edge (`--use-angle=d3d11`), with animations and transitions off for the frames.

**At 320 × 568, 390 × 844, 834 × 1112 and 1440 × 900, it walks:**
- the Overview;
- Ideas, then "What each desk considered" opened;
- the result sheet from a Finished row;
- Partnership;
- the agent's sheet;
- the archetype's sheet, then its "Open Setups" onto slice 5's panel;
- the Loadout sheet, the agent record over it and the armory over it;
- Setups on the `desksAdmit` scene, where the desk's note and drafts are drawn.

In each frame it checks for a sideways scroll, an element past either edge, text clipped by its own box, and an open sheet that is not the top layer at the bottom, centre and bottom left. It also checks:
- the band taps;
- the header's first line, and its row;
- the keyboard order from the top of the page.

**Result: 64 frames.**
- No sideways scroll and nothing past an edge, at any width.
- Every sheet is on top at every point, and every band tap lands on its half.
- PH-52 holds: the record and the armory paint over the Loadout sheet, and the record's close lands back on its button.
- "Open Setups" closes the sheet, selects Setups, draws slice 5's panel and gives focus back to the archetype's half, at every width.
- The keyboard order is the header (two stops on the phone, one on the wide layouts), the agent's half, the archetype's half, then the tabs, at every width.
- The header reads "Saturday, November 28 · Market open", its row is one row at every width, and its first line takes 2 lines at 320 and 390 and 1 at 834 and 1440 (R-7).
- No page error.
- The one flag, in 11 frames at 320: today's strip line "Speculator · No book · open market" ends in its own ellipsis (`data-hub-strip-line`), as slice 4 recorded. Neither slice changed a strip file.

The pictures are in `docs/audits/20261128_PORTFOLIO_HUB_SLICE4_ON_SLICE5_PICTURES/`: 48 frames at the four widths, four whole-page views at 390, and `measures.json`. Six are also in `C:\Users\fashr\Documents\claude-reports\`, named `20261128_PORTFOLIO_HUB_SLICE4_ON_SLICE5_<frame>.png`: the Overview, Ideas, Setups and Partnership at 390, the Overview at 1440, and the archetype's sheet at 390.

### 4.5 The pushed head

The commit after the code head adds only this report, its pictures and its `docs/README.md` row. Tailwind does not scan `docs/`, so they cannot change the build, but some tests read `docs/`. So the full suite and the build pair ran again at that commit, `cbec7dab`, before the push:
- **The full Linux suite** (the same setup as §4.1): **exit 0** in 383 s. 1,732 files; **40,475 passed, 0 failed**, 203 skipped (40,678), the same as at the code head.
- **The switch-off build against `main` `1656fd5e`:** both builds exit 0, 125 files each with the same names, **0 of 64 non-map files differ**, and `index.html` is `d8e6f19fce90…` on both sides. The one difference is the hub chunk's source map.

The commit after `cbec7dab` changes only this section, to record these results.

## 5. What the merge changed in either slice

No behaviour of either slice changed. With the switch on, the merged hub draws what slice 4 drew, with slice 5's Setups panel and header in place of slice 3's Setups stand-in and today's header. With the switch off it is `main`. These things did change:

1. **A guard premise of slice 5's no longer holds (the refuter's R-1, CONFIRMED; I repeated its plant).**
   - **Slice 5's premise.** Slice 5 built three things the way it did because the hub's mount guard would not let the Setups panel reach the Idea book's `DeskMark`, `CallWord` or `ideaBookCopy.js`:
     - it left out the armor mark in "Runs your short slot" (its report's §5.1);
     - it wrote the call's caption as the hub's own literal, pinned equal to `IDEA_BOOK_COPY.afterClose` (R-5);
     - it drew Exit in the hub's outlined tag where `CallWord` draws it solid (R-11).

     Its review also recorded that importing `DeskMark` or `ideaBookCopy` turned a guard red.
   - **What slice 4 changed.** It made `IdeaBookParts.jsx`, `ideaBookStyle.js` and `ideaBookCopy.js` permitted terminals, and added their exports to the names row. That row checks names across the whole hub directory, not per file.
   - **The result on the merged tree.** `import { DeskMark } from '../../PracticeField/IdeaBookParts'`, drawn in `sections/BookSetups.jsx`, passes the mount, token and motion guards (831 of 831). The refuter also took `CallWord` and `IDEA_BOOK_COPY.afterClose` into the panel and passed every guard (942 of 942). So any hub file may now take those parts.
   - **Status.** Nothing is drawn differently. PH-54 (R-5, R-11) and PH-62 were ruled on the old premise. No guard was changed here (§2 of the prompt: no guard exception, fix nothing else). Q-1 asks the founder.
2. **Comments.**
   - `BookLayout.jsx`'s header described slice 3's stand-ins after the textual merge. Two of its lines now name the merged arms.
   - The bundle test's site table gained one comment line saying the counts were recounted (it cites PH-63, which landed in the next commit, `606953b9`; the refuter's R-3, history only).
   - Three older comments that predate the merge still describe slice 3 (the refuter's R-2): `CommandCenterHub.bookLayout.jsdom.test.jsx:478–479`, already stale on `main`; the slice 3 takers row's title; and the `IdeaBookScreen.jsx` terminal's description in the mount guard, which lists four parts while the hub now takes six. Left as they are, for the fix round.
3. **One row renamed.** The bookLayout suite's "each tab draws its panel" row, which both slices had renamed, carries one title naming both. Its body is the union.
4. **Two copies of the archetype desk's id** (the refuter's R-4, nit). `BookSetups.jsx` has its own `ARCHETYPE_DESK = 'archetype'` and finds the desk inline. Slice 4's `hub/bookTabs.js` has `BOOK_DESK_IDS.archetype` and `bookDeskOf`. Both are right. Noted for the fix round.
5. **What the merge did not change.**
   - The Ideas tab's "What each desk considered" draws as slice 4's report and pictures show it: it never used `DeskSection`, so slice 5's option cannot reach it (row 4 pins its text).
   - The module order of the hub chunk: the switch-off build keeps `main`'s hashed names (`CommandCenterHub-rfjZHMm9.js`, `index-DXxojBT9.css`).
   - Slice 4's 320 strip-line flag stays as slice 4 recorded it.

## 6. Readings and questions

**Readings (built as read; each stands unless you object)**

- **R-1. The branch.** The session's worktree branch is `claude/portfolio-hub-s4-s5-integration-13c33a`. It was reset to slice 4's pushed head `c12df71c` before the merge, and is pushed as `claude/portfolio-hub-s4-ideas-partnership-sheets` (a fast-forward, no force).
- **R-2. Amendment E, character for character.** It is committed as the prompt's block, with its `>` quote marks, the way Amendment D was committed.
- **R-3. Meeting point 4's "do not leak".** For the Ideas tab this holds by construction (`DeskConsidered` draws its own drafts). The row pins the drawn text, and makes no claim that a provider is absent.
- **R-4. Meeting point 5's keyboard order.** Read as the relative order of the tab stops: every header control, then the agent's half, the archetype's half, then the tabs, with no positive `tabindex`. On the phone the strip's controls come after the panel's, as today.
- **R-5. Meeting point 7's "the header returns to today's and back".** Read as the header's first line, "… · Flash" while the book is away and "… · Market open" when it returns, on the same `<header>` element throughout.
- **R-6. The rows' home.** The seven rows sit in slice 4's sheets suite, because they use its harness: the book read, the band, the sheets, and a market state mocked as open.
- **R-7. The phone header at 390.** In the harness the first line wraps at 320 and 390, as slice 5 recorded. At 390 it breaks inside "Market open" ("MARKET / OPEN"), where slice 5's harness broke after the "·". The two harnesses differ only in their stubs; the header is slice 5's code. PH-61's short date, which the fix round builds, takes both cases away.

**Questions for the founder**

- **Q-1. Slice 5's three "cannot reach it" choices.** The mount guard now lets any hub file take the Idea book's `DeskMark`, `CallWord` and `IDEA_BOOK_COPY` (§5 item 1). Should the fix round draw the armor mark in "Runs your short slot", draw Exit with `CallWord`, and take the caption from `IDEA_BOOK_COPY.afterClose`? And should a per-file taker row pin which hub files may take these parts? Or keep them as built under PH-54 and PH-62?
- **Q-2. The smoke preview admits nobody.** Vercel's Preview environment has neither `PRACTICE_FIELD_PLAYER_UIDS` nor `COCKPIT_ALLOWLIST_UIDS`; both are Production only. So the merged hub on the smoke preview shows today's hub to every account. Adding them to Preview, ideally scoped to `claude/portfolio-hub-s3-smoke`, is your call. Nothing was changed.

## Summary for the direction chat

> **Portfolio hub, slice 4 onto slice 5: merged on slice 4's branch, dark, PR #1132 still a draft on Hold.** `main` `1656fd5e` (slice 5) brought in; code head `a9e43c0b`. No stop fired.
>
> **The merge**
>
> - 11 files conflicted. Every one was settled by keeping both slices' work:
>   - `BookLayout.jsx`: slice 4's Ideas and Partnership arms and sheets, beside slice 5's Setups arm, which draws `BookSetups`;
>   - the hub file: slice 4's sites and slice 5's header site;
>   - the guards, the copy table's pins and the README: both slices' rows.
> - The switch sites were recounted from the merged source: the hub file 21, `PhoneTabs.jsx` 5, `IdeaBookScreen.jsx` 5.
> - Nothing was dropped or doubled. Every test title of both slices is there once, and the suite's row count is exactly both slices' added rows.
>
> **Where the slices meet**
>
> Seven rows, 33 runs, 14 planted defects, all killed:
> 1. The archetype's sheet's "Open Setups" lands on slice 5's panel, with focus back on the band's half.
> 2. A desk row lands there, with focus on the tab.
> 3. No "Shadow" in the Setups panel or the header at any composition.
> 4. Slice 5's option turns off the desk's head and calls in Setups only. "What each desk considered" and the Overview's Cash row are unchanged.
> 5. The header shows the date and "Market open"; the band's halves are buttons; the keyboard runs header, band, tabs.
> 6. The brief is in the agent's sheet only.
> 7. A sheet open over Setups never reopens when the book leaves and returns, and the header goes to today's and back on the same element.
>
> **Amendment E** is committed character for character, with its index row.
>
> **Checks at the code head**
>
> - The Linux suite exits 0: 40,475 passed, 0 failed.
> - `lint:gate` exits 0; `test:rules` 889 of 889.
> - The switch-off build is byte-identical to `main` in 64 of 64 non-map files.
> - The switch-on build carries both slices.
> - Headless Edge at four widths, 64 frames: no overflow, every sheet on top. The one flag is today's strip line at 320.
>
> **Refuter:** nothing dropped or doubled. One minor finding, now Q-1.
>
> **Questions**
>
> - **Q-1.** Slice 4 opened the Idea book's parts and copy to every hub file, so slice 5's reasons for leaving out the armor mark, drawing Exit like Hold and writing its own caption no longer hold. Should the fix round draw the built parts and add a per-file taker row, or keep them as built under PH-54 and PH-62?
> - **Q-2.** The smoke preview admits nobody: Vercel Preview lacks `PRACTICE_FIELD_PLAYER_UIDS` and `COCKPIT_ALLOWLIST_UIDS`. Adding them is your call.
