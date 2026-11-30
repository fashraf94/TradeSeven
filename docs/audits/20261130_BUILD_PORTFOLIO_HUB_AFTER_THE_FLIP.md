# Build report: the portfolio hub, the cleanup after the flip

**Date:** 30 Nov 2026 · **Branch:** `claude/portfolio-hub-after-the-flip`, cut from `origin/main` `fc71c8ab` (PR #1136 merged; the switch on since PR #1135); `main` `360fc8d7` (PR #1137, Explore to the allowlist) merged in at `64024b5b` · **Code frozen at:** `5efe7b13` · **Run by:** Claude Code (Opus 5.5), a fresh local session.

**Preamble.**
- `git fetch origin` was the first step, and was run again before the final checks and before the push.
- **Step 0.** `COMMAND_CENTER_PORTFOLIO_HUB_ENABLED` is `true` on `main` (`src/config/commandCenterPortfolioFlags.js:33`). Practice Field B7 is **not** on `main`, and no branch for it was found. `main` moved once during the run (PR #1137, Explore's switch to the allowlist: four files, none of this branch's); it was merged in before the final checks, so the way back compares with the current `main`.
- **No stop was hit.** ST-1: the switch is on. ST-2: no guard exception was added. One guard list was widened, as a reading (R-8): the hub's purity guard rejected `hub/bandModel.js` importing `./bookTabs`, which Fix 6 needs; `bookTabs.js` is itself on that guard's list as pure, so its allowed imports for `bandModel.js` now name it (test 7's "guard lists updated"). ST-3: the agent's figure stays the same element across the book's arrival at every composition (§2, Fix 1). ST-4: the way-back build differs from `main`'s in **no** non-map file.
- No flag file, fenced file or server file changed. No fenced function is called or edited. No hub file gained an effect, timer, listener or observer, and the hub directory gained no CSS motion.
- The PR is a draft on Hold. It was not merged or marked ready, its CI is not watched, and no Vercel setting was changed.

| | Result |
|---|---|
| The fixes | All seven built, each with rows written failing first. The review added four more fixes (§5). |
| The band (PH-75) | Every catalogue name whole at 320, 360, 375, 390, 393, 430, 834 and 1024: no word broken, no hyphen, "short-term slot" on one row. **No character limit was needed.** |
| The band's height | 320: **204 px** (was 168); 390: **236 px** (was 191); 834: **236 px** (was 191). "Fundamental Investor" takes two lines up to 393: 221 / 256 px. The desktop: 182 px, unchanged. |
| The strip (PH-76) | Review kind: 320: 74.9 px (unchanged, two rows); 390: **54 px** (was 74.9; one row). |
| Full Linux suite at the head | Exit 0. 41,245 rows: 41,019 passed, **0 failed**, 226 skipped (1,745 files). |
| `test:rules` / `lint:gate` | 48 files, 889 of 889 / exit 0, 0 problems |
| The way back | With the literal and its value row at `false`: all **64 of 64** non-map build files byte-identical to `main`'s (`360fc8d7`). |
| The rollback, whole suite | With the literal and its value row at `false`, the full Linux suite at the head: exit 0, 41,245 rows, **0 failed**. |
| Real browser | 320, 390, 834, 1440: no sideways scroll, nothing cut off, every sheet on top; the problem list is word for word `main`'s (two known 320 readings from the fix round). |
| The review | Three lenses, a refuter, 47 planted bugs, 47 killed. 25 findings (21 from the lenses, 4 more from the refuter): 17 fixed, 4 put to you as questions, 3 recorded, 1 refuted. |
| For the founder | Five questions (§6). The one you will meet first: on a desktop window about 1300 px wide, "Fundamental" still breaks inside the word, as it does today. |

---

## 1. What a book owner now sees differently

- **The band, on a phone and on a tablet or narrow desktop window.** Each half now shows its name on the first line, its role on the second, then its figure, then its status line. The name and the role run across the half's full width, so "Diversifier" and "Trend Follower" are drawn whole. The role is drawn for every name: "runs your short-term slot" and "your research partner". "short-term slot" is never split across lines. Nothing is hyphenated.
- **The two figures stay level.** When one name takes two lines (for example "Fundamental Investor" at 390, in this harness's font), both figures still sit on the same row.
- **The desktop band keeps its layout.** Two small differences, both from the same break rules: the role's "short-term" no longer breaks at 1337–1360 px, and a long hyphenated agent name ("Mary-Kate Washington") now wraps between its words.
- **The "Needs you" strip.** For an open game, a review or the Huddle, the action is now a teal text action with a chevron ("Open Film Room ›") beside "Later", with no filled button and no glow. At 390 it shares the title's row, so the strip is one row. The first deployment keeps its hold button and its layout. What a screen reader hears is unchanged.
- **Ideas.** With nothing held, "In the portfolio" reads "Nothing held right now."
- **For a screen reader.** The desk's mark is no longer announced in Setups' "Runs your short-term slot" line, nor in the Ideas tab's "What each desk considered". The desk's name beside it still is.
- **A player with no book** sees no change. The entry card's second copy, which could never draw, is gone.

## 2. Each fix, and the row that pins it

Rows are under `src/components/CommandCenter/` unless a path is given. Each was run red against the code before its fix.

| # | What was done | The row |
|---|---|---|
| 1 (PH-75) | `BookBand.jsx`, `hub/bandModel.js`: off the desktop one grid holds both halves, `"atext xtext" "afig xfig" "astat xstat" "bar bar"` over two equal columns, so the names share the first row and the figures the second. The phone hero's box draws no box in the band (`bandBoxStyle()` is `display: contents`), and its figure's wrapper is placed in `afig` by one new switch site in `ShadowStage.jsx` (15 → 16): the figure is never moved in the tree. Names are drawn whole on the first line and the role on the second at every shape (`bandNameLines` and the off-screen role are gone). Each name or role line is `hyphens: none; overflow-wrap: break-word`. `bandKeepWhole` keeps a hyphenated word with the word after it as one inline block capped at the line's width, so "short-term slot" stays together and a hyphenated agent name still wraps between its words. The half buttons span rows 1 to 3 (`bandHalfAreasOf`). The desktop's grid is unchanged. | `CommandCenterHub.bookBand.jsdom.test.jsx`: the grid and every part's area at five compositions, the grid a grid and each part a box; the buttons' spans; name then role (and the role line's strut); shared baselines; the break rules and the kept run; a hyphenated agent name at 320, 390 and the desktop; the figure, its box and its cell the same nodes across the book's arrival at four compositions. `hub/bandModel.test.js`: sizes, `bandKeepWhole`, the spans. `bandNames.browser.test.js` (real browser, §4). |
| 2 (PH-76) | `sections/BookOverview.jsx`: for the open-game, review and Huddle kinds the action is today's ghost button in the design's teal, its words at 12.5 px bold, then a 13 px chevron hidden from screen readers. No fill, no glow, no leading icon. Its spoken name, handler, disabled state and phone target are today's. The title's flex basis is 120 px beside it (one row at 390); the first deployment keeps its hold and today's 150 px. | `CommandCenterHub.bookLayout.jsdom.test.jsx`: the text action at three kinds (teal, no fill, no glow, the chevron after the words, the words' size, beside Later, the handler); no teal without a handler; the hold kept for the first deployment with its basis. The every-kind row (spoken names word for word) passes unchanged. |
| 3 (PH-79) | `hub/hubCopy.js`: "Nothing held right now." | `hubCopy.guard.test.js`; `CommandCenterHub.bookSheets.jsdom.test.jsx` (the drawn words). |
| 4 (PH-81) | `sections/BookSetups.jsx`: the mark in its own `aria-hidden` wrapper. The review found the same mark in `sections/BookIdeas.jsx` ("What each desk considered") and it is hidden there too (B2). | `CommandCenterHub.bookSetups.jsdom.test.jsx` at every scene; `CommandCenterHub.bookSheets.jsdom.test.jsx` for the Ideas tab. The band sheets' rows already pinned theirs. |
| 5 (PH-82) | `PracticeField/IdeaBookEntry.jsx`: `IdeaBookEntryView` deleted; `IdeaBookEntry.twoCopies.test.js` deleted; the card suite's doubled run removed. `sections/ActivitySection.jsx`: inside the shell's scope the site draws nothing; outside it, today's card. | `PracticeField/IdeaBookEntry.jsdom.test.jsx`: the module's exports, four scope cases (one handed a book), outside the scope; the portfolio switch is pinned on there, so the rollback stays green (A1). `portfolioHub.flagOffBundle.test.js`: the default card, the card, the layer and the focus helper hashed to `main`'s text, and the whole module outside the read's re-export hashed too; that text is `main`'s file with only the deleted copy cut. Slice 1's parity rows pass unchanged. |
| 6 (R-4) | `hub/bookTabs.js` `BOOK_DESK_IDS` is the one table: `hub/bandModel.js` imports it (its `BAND_DESK_IDS` is gone), `sections/BookSetups.jsx` uses it (its `ARCHETYPE_DESK` is gone), and `bookTabForDesk` compares through it. | `hub/bookTabs.test.js`: from every hub file's parse, one desk-id table (any order or spacing), the agent desk's id nowhere else, and no bare archetype desk id in the five desk files; the behaviour unchanged. `hub/s4Modules.purity.guard.test.js`: `bandModel.js` may import `./bookTabs` (itself pure and guarded). |
| 7 (CF-16) | `hub/hubCopy.js`: `agentSheet.brief` ("Today’s brief", drawn nowhere) removed. The planted word in `hubCopy.s4.guard.test.js` stays: it is a barred word, not this string's pin. | `hubCopy.guard.test.js`: the sheet's keys, and no `brief`. |

**Test 7, site counts and guard lists:** `portfolioHub.flagOffBundle.test.js` SLICE3_FILES: `ShadowStage.jsx` 16 (was 15); `ActivitySection.jsx` 1. The mount guard's names drop `IdeaBookEntryView` and its takers row. The purity guard's list gains `./bookTabs` for `bandModel.js`.

## 3. The heights, and Fix 1's character limit

Measured in headless Edge (`--use-angle=d3d11`) on the harness: the real hub, the switch on as `main` ships it, the readers stubbed at the jsdom suites' seams, the book the server's own view of the B5 scene `settledToday`. The font is Segoe UI (the app's stack on this machine); a phone's SF Pro is narrower, so a phone may draw one line where this harness draws two.

**The band**

| Width | Composition | Figures | Before | Now | With "Fundamental Investor" |
|---|---|---|---|---|---|
| 320 | phone | 64 px | 168 | **204** | 221 |
| 360 | phone | 96 px | 198 (232 for a one-word name, whose role took three lines) | 236 | 256 |
| 375–393 | phone | 96 px | 191 (198 for a one-word name, whose role wrapped) | **236** | 256 |
| 430 | phone | 96 px | 191 | 236 | 236 |
| 834 | stacked | 96 px | 191 | **236** | 236 |
| 1024 | tablet | 96 px | 191 | 236 | 236 |
| 1440 | desktop | 144 px | 182 | 182 | 182 |

**Fix 1's character limit: none was needed.** Every catalogue name ("Trend Follower", "Speculator", "Contrarian", "Fundamental Investor", "Capital Preserver", "Diversifier") stays whole at all eight widths and at 1440: 54 of 54 cases clean with "Atlas" as the agent, and the committed browser rows' 96 pages clean with "Atlas" and with "Mary-Kate Washington". On `main` the same check flags 29 of 54 cases (for example "Diversi / fier" at 390 and "short- / term" from 320 to 393).

**The "Needs you" strip, review kind**

| Width | Before | Now |
|---|---|---|
| 320 | 74.9 px (title, then the actions) | 74.9 px (the same two rows) |
| 390 | 74.9 px (title, then the actions) | **54 px** (one row: the title on two lines beside the action) |
| 1440 | 46 px | 46 px |

Pictures, in `C:/Users/fashr/Documents/claude-reports/` (each with `main`'s beside it):
- `20261130_after_flip_band-320-diversifier.png`, `…band-390-diversifier.png`, `…band-1440-diversifier.png`;
- `20261130_after_flip_band-390-fundamental-investor.png`;
- `20261130_after_flip_strip-390-review.png`.
In the band pictures the bar's label still reads "Trend Follower’s desk": the harness overrides only the view's `archetype.name`, not the server's desk names.

## 4. The checks, at the frozen head

| Check | Where | Exit | Counts |
|---|---|---|---|
| Full Linux suite | WSL, `5efe7b13`, Node 20.20.2, `TZ=UTC`, 8 workers, under the suite lock | 0 | 41,245 rows: 41,019 passed, **0 failed**, 226 skipped; 1,745 files (8 min 44 s) |
| The same, under the rollback | WSL, `5efe7b13` with the literal and its value row at `false` | 0 | 41,245 rows: 41,019 passed, **0 failed** |
| `test:rules` | WSL, `5efe7b13` | 0 | 48 files, 889 passed |
| `lint:gate` | WSL, `5efe7b13` | 0 | 0 problems |
| The way back | LF archives of `5efe7b13` and `main` `360fc8d7`, the literal and its value row at `false`, `vite build` | 0 / 0 | 64 and 64 non-map files; **0 differ** |
| The planted-bug battery | WSL, `5efe7b13` | — | 47 of 47 killed; control exit 0 |
| The committed browser rows | headless Edge, the harness at `5efe7b13` | 0 | 7 of 7 (96 pages); against `main`: 6 red |
| Interim suite | WSL, `86487acf` (before the review) | 0 | 41,237 rows, 0 failed |

**The way back, step by step.** Two LF `git archive` trees (`5efe7b13` and `main` `360fc8d7`), each with the literal and its value row set to `false` by `sed`, each built with the repo's own `vite build`. Interim runs: 0 of 64 after fixes 3, 4, 6, 7 (`b177e8c3` against `fc71c8ab`), after fix 5 (`df28ccaa`), after fixes 1 and 2 (`86487acf`), and at the merge (`64024b5b` against `360fc8d7`).

**Real browser.**
- The committed `bandNames.browser.test.js`, against the harness: 7 of 7 (6 names × 8 widths × 2 agent names = 96 pages: the drawn names are the ones asked for, the composition per width, no word on two rows, "short-term slot" on one row, `hyphens: none`, each half's words inside its half, the two figures level, no sideways scroll). The same file against `main`'s harness: 6 red, as it should be. Without `HUB_BAND_URL` (CI) its browser rows skip and its catalogue census runs.
- The harness checks at 320, 390, 834 and 1440 (66 frames: every tab, the three sheets, the Loadout sheet and the armory over it, the header, the keyboard order): no sideways scroll, nothing past an edge, every sheet on top. The 13 frames flagged are flagged identically on `main`: R-3 and R-4 of the fix round (the 320 header's first line takes two lines; the 320 game strip's line ends in an ellipsis).
- A hyphenated agent name ("Mary-Kate Washington", "Jean-Luc Bartholomew") at 320, 360, 390, 834, 1300, 1366, 1440: nothing past its half; on the desktop's narrowest width (1300) a single word wider than its column ("Washington", 121 px in 113) breaks inside itself as the last resort.

## 5. The review

The branch passes the review threshold (27 files). Three lenses, each a reviewer on its own `git archive` snapshot of `86487acf`, read-only: (A) the switch-off guarantee, the censuses and the guard lists; (B) the rulings' letter, case by case; (C) test integrity. A refuter then tried to disprove every finding on its own snapshot, with its own harness of the reviewed head. The planted-bug battery ran last, in WSL, at the frozen head.

| Id | Finding | Refuter | What happened |
|---|---|---|---|
| A1 | The card suite's new scope rows read the shipped switch: the documented rollback turns 4 rows red | CONFIRMED | **Fixed:** the file pins the switch on (`582a5c19`); the whole suite under the rollback is green (§4). |
| A2 | Two comments still describe the deleted copy | CONFIRMED | **Fixed** (`hub/hubBookRead.js`, `HubBookScope.jsx`). |
| A3 | The catalogue census sat inside the browser skip | CONFIRMED | **Fixed:** it runs everywhere. |
| A4 | A dead argument to `bandBoxStyle()` | CONFIRMED | **Fixed.** |
| B1 | A hyphenated agent name was held on one line with the next word and ran out of its half; at 360 a tap on its end opened the archetype's sheet | CONFIRMED (main broke such names inside both words on phones) | **Fixed:** the kept run is an inline block capped at its line (`582a5c19`, `8cf5a340`). |
| B2 | "What each desk considered" still announced its mark (PH-81) | CONFIRMED (the mark is main's; PH-81 was not finished) | **Fixed.** |
| B3 | The 120 px basis squeezed the first deployment's title to three lines beside its hold | PARTLY: the squeeze confirmed by emulation; the comment's design attribution refuted on a plain reading | **Fixed:** the first deployment keeps 150 px; the comment now says the 120 is the build's own number. |
| B4 | The positions table's open-slot mark (the Idea book's own part) is still announced, and with no "looks" it is the only thing naming the desk | CONFIRMED, pre-existing | **Question** (Q-2). |
| B5 | On the desktop "Fundamental" breaks inside the word at hub widths 1080–1117 | CONFIRMED, pre-existing (main the same) | **Question** (Q-1). |
| B6 | The chevron rule lost its reason | PARTLY: real, kept on purpose | **Question** (Q-3). |
| B7 | Status lines and bar labels still break anywhere | REFUTED as a PH-75 defect (byte-equal to main; not names or roles) | Kept. |
| B8 | Rows cite a build report not yet in the tree | CONFIRMED | **Fixed** by this report. |
| C1 | The card's bite plant could not be seen by its row; the hash covered four functions only | CONFIRMED | **Fixed:** the whole module is pinned, and the bite runs through that pin. |
| C2 | The desk-id scan missed three escapes | CONFIRMED | **Fixed:** it parses every hub file. |
| C3 | No row checked that the grid is a grid, or that each part is a box | CONFIRMED (wider than reported) | **Fixed.** |
| C4 | No row drew an agent name with a hyphen | PARTLY ("Orion" is drawn) | **Fixed** with B1's rows. |
| C5 | The browser rows could pass without testing what they name | CONFIRMED | **Fixed** (§4). |
| C6 | PH-81 met only in Setups | PARTLY: the Ideas mark (= B2) fixed; the Overview's marks sit inside named buttons, except the open-slot row (= B4) | B2 fixed; the rest is Q-2. |
| C7 | The strip's teal checked on the button only | CONFIRMED | **Fixed:** the words' size and colour, and no teal without a handler. |
| C8 | Remount plants on PH-9 are killed by a worker crash before the assertion | PARTLY: the assertion does bite; printing the probe's diff runs out of memory. Exit 1 either way; the line is main's | Note: the battery judges by exit code. |
| C9 | The role line's strut was unchecked | CONFIRMED, pre-existing | **Fixed:** pinned. |
| R1 | At 375 the review title takes three lines beside the action (the strip 59 px, against 73 before) | (refuter's own) | **Question** (Q-4). |
| R2 | "The desktop is unchanged" is not literal: the role's "short-term" no longer breaks at 1337–1360, and a hyphenated agent name wraps differently | (refuter's own) | Recorded (§1). Both follow PH-75's break rules. |
| R3 | No row could see B1 | (refuter's own) | **Fixed** with B1's and C5's rows. |
| R4 | With a long hyphenated name the chevron fell onto a line of its own | (refuter's own) | **Fixed** (`5efe7b13`): it rides inside the run. |

**The planted bugs**, at `5efe7b13`: **47 plants, 47 killed, 0 survived, 0 with a broken anchor**, each judged by the run's exit code and named by its failing rows; the control run (no plant, every file the battery uses) exit 0. They cover every fix: the grid at both stages, the hero box, the figure's cell, the buttons' spans, the name cut to a word, hyphens, a break anywhere, the kept run's rule and its three styles (an ordinary span, no-wrap, uncapped), the chevron outside the run (R4), the grid not a grid and a part with no box (C3), names without the kept runs (C4), the strut (C9), the figure's edge, the top padding, the role's break rule (M1 to M13); the action's teal, kind, chevron, the chevron read, both title bases, teal with no handler, the words' colour, the hold lost, the action wired to Later (M14 to M20, C7); the empty words (M21); both Setups plants and the considered mark (M22, M23, B2); the card drawn from a handed book, a byte of the default card, a second copy exported, a module-level statement (M24 to M26, C1); the desk-id literals, a second table, a reordered table, a JSX attribute (M27 to M29, C2); the brief string (M30); a seventeenth switch site (M31). The scripts and the per-plant logs are in the session's scratchpad (`gen-mutants.mjs`, `wsl-battery.sh`, `runs/battery/`).

## 6. Readings and questions for the founder

**Readings taken:**
- **R-1.** PH-75's "name and role above its figure" is built as the whole name, then the role, at every shape. The old split of a two-word name over two lines, with the role read but not drawn, is gone, so the role is now drawn for every name.
- **R-2.** "short-term slot" is kept together, not only "short-term". A hyphenated word is kept with the word after it, which also applies to an agent's name ("Mary-Kate Washington").
- **R-3.** PH-81 is built across the hub's own files: Setups (as the prompt says) and the Ideas tab's "What each desk considered" (found by the review). The Idea book's own parts that the hub embeds are not the hub's files (Q-2).
- **R-4.** The strip's title basis is 120 px for the open-game, review and Huddle kinds, so the slim action shares its row at 390. This is the build's own number, measured in Edge. The first deployment keeps 150 px.
- **R-5.** The desktop keeps its layout (Fix 1). Its break rules changed with PH-75's, which is R2 of the review.
- **R-6.** `main` was merged in before the final checks (PR #1137), so the way back compares with the current `main`. B7 was not on `main`.
- **R-7.** The pictures are copied to `Documents/claude-reports` as the prompt asks; they are not committed.
- **R-8. A guard list widened, not a stop.** `hub/s4Modules.purity.guard.test.js` lists what each pure hub module may import, and it rejected `bandModel.js` importing `./bookTabs` for Fix 6's one table. I read that as test 7's "guard lists updated", not ST-2: `bookTabs.js` is on the same list as pure (it imports only `./composition`), so the purity the guard protects holds. The other reading is an ST-2 stop for that one import: Fix 6 would then leave `bandModel.js` its own `BAND_DESK_IDS`. The direction chat may want to rule on it.

**Questions:**
- **Q-1. On a desktop window about 1300–1337 px wide (the sidebar open), "Fundamental" breaks inside the word, as it does today.** The desktop's name column is narrower than the word there. Fix 1 says the desktop is unchanged, so no smaller size was built. A smaller desktop name size for names of more than 18 characters (20 px for 22) would keep it whole. Build it?
- **Q-2. Desk marks inside the Idea book's own parts.** The hub's own marks are all hidden now. The positions table's open-slot row (the Idea book's part, drawn in the Overview) still names its mark. With no "looks", that mark is the only thing naming the desk, so hiding it would lose information. Leave it, or ask the Practice Field chat for a parts option?
- **Q-3. The chevron.** Kept as built: at 390, tablet and stacked both halves show it when the archetype's name has two words, and neither does for a one-word name. The design's reason (two-line names) is gone. Keep, or always draw it off 320?
- **Q-4. The strip at 375.** The review title takes three lines beside the action (59 px, against 73 before). At 390 it is two lines. Keep, or move the action under the title below 390?
- **Q-5. A single-word agent name wider than its half** (20 wide letters on a phone; "Washington" at the desktop's narrowest) still breaks inside the word as the last resort. The alternatives are cutting it or letting it run into the other half. Keep the last resort?

---

## Summary for the direction chat

> **The cleanup after the flip: done, on a draft PR on Hold. Branch `claude/portfolio-hub-after-the-flip`, code frozen at `5efe7b13`.**
> - **The band:** on phones, tablets and narrow desktop windows each half now shows its name and role above its figure. Every catalogue name stays whole at every width checked; "short-term slot" never splits; nothing is hyphenated. No character limit was needed. Heights: 320 204 px (was 168), 390 236 (191), 834 236 (191). The desktop keeps its layout.
> - **The "Needs you" strip:** a teal text action with a chevron beside "Later"; the first deployment keeps its hold. At 390 the review strip is one row, 54 px (was 74.9).
> - **Also:** "Nothing held right now."; the desk mark hidden in Setups and in "What each desk considered"; the entry card's second copy deleted (the old card byte for byte); one desk-id table; the unused "Today's brief" string gone. Amendment G committed.
> - **Checks:** full Linux suite 41,245 rows, **0 failed**; the same with the switch rolled back, 0 failed; `test:rules` 889 of 889; `lint:gate` 0; the way back byte-identical to `main` in **64 of 64** non-map files; Edge at 320, 390, 834 and 1440 as clean as `main`.
> - **The review:** three lenses and a refuter; 17 of 25 findings fixed (one a rollback trap: four new rows went red under the two-line rollback; one a long hyphenated agent name running into the other half), 47 planted bugs, 47 killed.
> - **Five questions** (§6). First: on a desktop window about 1300 px wide, "Fundamental" still breaks inside the word, as today.
> - **The smoke branch** `claude/portfolio-hub-s3-smoke` is this branch's head; its Vercel preview link is in the PR's description (it is made from the commit that carries this report).
