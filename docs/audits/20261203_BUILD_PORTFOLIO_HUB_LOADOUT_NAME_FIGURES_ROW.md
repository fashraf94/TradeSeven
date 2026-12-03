# Build report: the portfolio hub's Loadout name and the figures row (Amendment K)

**Run:** 3 Dec 2026. **Branch:** `claude/portfolio-hub-loadout-name-figures-row`, cut from `main` `7cf13573` after `git fetch origin`; a second fetch before the final checks found `main` unchanged. **Code frozen at:** `e0170ba1`. **Final suite, lint, rules, way back and switch-on control at:** `2b3e2a1e` (everything but this report). **Pushed head:** this report's commit (docs only). **PR:** draft, on Hold.

Commits, oldest first:

| Commit | What |
|---|---|
| `2735cf6c` | Amendment K, committed character for character, with its `docs/README.md` row. Docs only. |
| `acee6afa` | Fix 1 (PH-113): the Loadout sheet's identity row by PH-107's rule, from the book layout only; its 18 rows. |
| `e0170ba1` | Fix 2 (PH-115), test only: "the figures level" reads the agent's figure box. The code head. |
| `2b3e2a1e` | Fix 3: the R-10 diagnosis, copied unchanged, with its `docs/README.md` row. Docs only. |
| this commit | This report and its `docs/README.md` row. Docs only. |

## Verdict

| Item | Result |
|---|---|
| ST-1, #1147 on `main` | Clear: `afb81dcc` is on `main` (`7cf13573`) |
| ST-2, the Loadout sheet's identity row | Clear. The row opens from both places: the book layout's Loadout sheet and today's Loadout tab and area. The change sits only in the book layout's sheet, so today's hub draws exactly what it drew |
| ST-3, the way back | Clear: **64 of 64** non-map files byte-identical with `main`, at `2b3e2a1e` (and at `acee6afa`, run early). With the switch on, only the hub chunk differs from `main` |
| Fix 1, PH-113 | Opened from the book layout, the sheet names the agent by the view's `agent.name`, then the hub's, then the row's own "Your agent". Without a book, nothing changes |
| Fix 2, PH-115 | "The figures level" compares the agent's figure box with the archetype's figure: one box, the same top, the same size, middles within 1 px. Test only; the hub gains no attribute |
| Fix 3 | The diagnosis committed byte for byte (SHA-256 `db88b613…bf2b4`), with its index row |
| PH-111, PH-112, PH-114 | Rulings on what #1147 built; nothing to change |
| Limits | No server change, no flag file, no fenced file. No hub file gains an effect, timer, listener, observer or data attribute. No guard exception. The hub composes no new words. Not merged, not marked ready, CI not watched, no Vercel change, no smoke push |
| Full Linux suite, at `2b3e2a1e` | Exit 0: **41,806 passed, 0 failed**, 229 skipped (42,035 rows, 1,769 files) |
| `lint:gate`, at `2b3e2a1e` | Exit 0 |
| `test:rules`, at `2b3e2a1e` | Exit 0: **889 of 889** (48 files) |
| Slice 1's parity rows | **26 of 26** pass, unchanged |
| Both band browser files, headless Edge (PH-116) | `bandNames.browser.test.js`: exit 0, **7 of 7** (six name rows × 96 pages, and the catalogue row). `slotWords.browser.test.js`: exit 0, **2 of 2** |
| Planted bugs | **12 of 12 killed**: 9 for Fix 1's rows (jsdom; control 18 of 18), 3 for Fix 2's row (headless Edge). Every new row is failed by at least one |
| Review | Not required: 7 files, 393 lines changed (BUILD_RULES §2: ten files or 1,500 lines) |

## 1. Step 0 and the stops

- **`git fetch origin`** ran first. `main` was `7cf13573`; #1147 (`afb81dcc`) is on it. **ST-1 clear.**
- **The Loadout sheet's identity row** (all VERIFIED, read at `7cf13573`):
  - The row is `panels/LoadoutPanel.jsx:153-157` (`data-hub-loadout-identity`). Its name is `identity.name || COPY.loadout.agentFallback` (`:150`): the hub's own agent's name as stored (`hub/selectors/loadout.js:175`, `nonEmpty(agent.name)`), else "Your agent".
  - **It opens from both places.**
    - The book layout: `BookLoadoutSheet` (`BookLayout.jsx`) draws today's Loadout area whole through `AreaBody`. It is opened by the strip's status button on the phone (`CommandCenterHub.jsx:592`) and the Deploy card's loadout line on the wide compositions (`:755`).
    - Today's hub (no book): the phone's Loadout tab (`PhoneTabs.jsx:166`) and the wide compositions' Equipped Archetype area (`panels/AreaPanel.jsx`), each through the same `AreaBody` and `LoadoutPanel`.
- **ST-2 clear.** The name is changed in `BookLoadoutSheet` alone, which renders only in the book layout. `LoadoutPanel.jsx` is unchanged, so the row with no book draws exactly what `main` draws. The no-book rows prove it on both shells (§3), and the planted bug F7 (the rule applied inside `LoadoutPanel`) turns them red.
- **The per-game switch.** The identity row does not read `PER_GAME_LOADOUT_ENABLED`, and the change reads no per-game context. `BookLayout.jsx`'s one read line is unchanged, so the read census in `src/config/perGameLoadoutFlags.test.js` did not move (R-14 of #1147 not triggered).
- **ST-3 clear.** The way back: 64 of 64 non-map files byte-identical, run early at `acee6afa` and again at `2b3e2a1e` (§4).
- **Flakes:** none. No row failed in any run except the planted-bug runs, where failing was the point.
- **The suite lock.** `/tmp/pd-suite.lock` was checked (`flock -n`) before every headless Edge run and found free each time: 16:18:59, 16:20:46, 16:22:36 and 16:28:44 UTC. No Edge run overlapped this session's full suite. The full suite itself ran under `flock`.

## 2. Changes by file

| File | Change |
|---|---|
| `src/components/CommandCenter/BookLayout.jsx` | Fix 1. `namedLoadoutSections(sections, book)` (`:249-253`): a copy of the hub's sections whose `loadout.identity.name` is `bandAgentNameFor(book, identity.name)`; a loadout with no identity is handed on as it is. `BookLoadoutSheet` hands it to `AreaBody` (`:268`), with the book from `HubBookReadContext`. One import (`:38`). No new effect, state, attribute, words or module-level statement |
| `src/components/CommandCenter/CommandCenterHub.b7Fields.jsdom.test.jsx` | Fix 1's 18 rows (`:193-252`): five cases × two shells from the book layout, four names × two shells with no book. The header names PH-113 |
| `src/components/CommandCenter/bandNames.browser.test.js` | Fix 2 (`:85-96`, `:127-135`): the agent's figure box read by `[data-hub-stage] :has(> [data-hub-agent-form])`, one of it, the same top and size as the archetype's figure, middles within 1 px. Every other check unchanged. The header names PH-115 |
| `docs/specs/20261203_COMMAND_CENTER_PORTFOLIO_HUB_SPEC_V1_AMENDMENT_K.md` (new) | Amendment K, character for character (R-1) |
| `docs/audits/20261203_DIAGNOSIS_PORTFOLIO_HUB_FIGURES_LEVEL_320.md` (new) | The diagnosis, byte for byte |
| `docs/audits/20261203_BUILD_PORTFOLIO_HUB_LOADOUT_NAME_FIGURES_ROW.md` (new) | This report |
| `docs/README.md` | Three index rows: Amendment K, the diagnosis, this report |

No fenced function is called or edited. `bandAgentNameFor` (`hub/bandModel.js:65`) is the hub's own, unchanged.

## 3. The fixes and their rows

**Fix 1 (PH-113): the Loadout sheet's name.**

- **The change.** Opened from the book layout, the identity row's name is `bandAgentNameFor(book, hubName)`:
  - the view's `agent.name`, by the band's rule;
  - then the hub's own agent's name, by the same rule. That is the name the row already held (`loadout.identity.name`, R-2);
  - then null, so `LoadoutPanel` draws its own fallback in its own case, "Your agent".
  The record button's spoken name follows the drawn name (R-3).
- **Rows from the book layout, failing first.** PH-107's five cases, each on the phone (the strip's "Open loadout") and the desktop (the Deploy card's loadout line), read inside the sheet named "Loadout": the identity row's drawn name, exactly, and its record button's name.
  1. The view's name over the hub's: "Nova".
  2. The view's name unusable (21 code points), so the hub's: "Atlas".
  3. No name in the view: "Atlas".
  4. An older view with no `agent`: "Atlas".
  5. Neither usable (the hub's name 21 code points): "Your agent".
  The hub's name is given as `"  Atlas  "`, so a row that draws it as stored (`main`) and one that takes it by the rule (trimmed) differ in every case (R-6). On `main`'s source **all 10 fail**: `main` draws `"  Atlas  "` in cases 1 to 4 and the 21-letter name in case 5.
- **Rows without a book.** Today's Loadout tab (phone) and area (desktop), the read answering with no book: "Atlas"; `"  Atlas  "` as stored; a 21-code-point name as stored; a blank name, "Your agent". All 8 pass on `main` and at the head: they pin that nothing changed. The planted bugs F7, F8 and F9 turn them red (§5).
- **The suites around the sheet.** Every hub suite that opens the Loadout sheet or the record button, with the switch-off bundle census, the mount guard, the copy guard and both flag-read censuses: 21 files, 1,074 rows, exit 0 (Windows, before the commit). No existing row moved.

**Fix 2 (PH-115): the figures row.** Test only.

- `bandFacts()` reads the agent's figure box with the selector `BandPulse.jsx:47` already uses, scoped to the band, and counts the matches.
- The row asserts: one such box; its rounded top equals the archetype figure's; its rounded width and height equal the archetype figure's; their vertical middles are within 1 px (R-4, R-5). Every other check in the row is unchanged.
- **At the head, in headless Edge:** exit 0, 7 of 7. That is all six names × eight widths × two agents (96 pages a row), and the catalogue row.
- **Planted bugs**, each turning all six name rows red at 320, the first width:
  - B1, the agent's figure box 1 px lower (`top: 1` in `BookBand.jsx` `bandFigureCellStyle`, rebuilt): "expected 114 to be 113" (131 vs 130 for "Fundamental Investor").
  - B2, the box 1 px larger each way (`figure + 1`, rebuilt): "expected [77, 77] to deeply equal [76, 76]".
  - B3, the row pointed back at `[data-hub-agent-form]` (test-side): "expected 85 to be 113" (102 vs 130), the same numbers as on `main` (the diagnosis).

**Fix 3.** `C:\Users\fashr\Documents\claude-reports\20261203_figures_level_320_finding.md` copied with `cp`, checked with `cmp` and SHA-256 (`db88b613…bf2b4`), LF as written; the staged blob compared with the source byte for byte. Its index row sits after the B7 fields report's.

**Slice 1's parity rows** (`CommandCenterHub.portfolioSwitch.jsdom.test.jsx`): 26 of 26 pass in the final suite at `2b3e2a1e`. The branch does not touch the file.

## 4. Checks

Linux runs are in WSL: a detached worktree of `~/pd-ci` at the commit, `node_modules` linked to a real install of the same lockfile (`6d01297094c2`), Node v20.20.2, `TZ=UTC`, 8 workers, the full suite under `flock /tmp/pd-suite.lock`.

| Check | At | Exit | Counts |
|---|---|---|---|
| Full Linux suite | `2b3e2a1e` | 0 | 1,769 files: 1,753 passed, 16 skipped. 42,035 rows: 41,806 passed, 0 failed, 229 skipped. 392 s (16:35:20 to 16:41:54 UTC). Within it: the B7 fields file 54 passed (the 18 PH-113 rows among them); the per-game read census 32; the switch-off bundle census 40; the mount guard 81. The two band browser files skip their page rows without a harness address (1 passed, 6 skipped; 2 skipped); they ran in headless Edge below |
| `lint:gate` | `2b3e2a1e` | 0 | `--max-warnings 0` |
| `test:rules` | `2b3e2a1e` | 0 | 48 files, 889 of 889, 184 s |
| The way back: the switch's literal and its value row set to `false`, an LF archive built with `vite build`, the same for `main` | `2b3e2a1e` against `main` `7cf13573` | 0, 0 | 125 files each, the same names. **64 of 64** non-map files byte-identical; the 61 maps identical too |
| The way back, early | `acee6afa` against `main` `7cf13573` | 0 | 64 of 64 non-map files byte-identical (125 files each) |
| The switch-on control: both built as they ship (switch on), so the change is shown to reach the build | `2b3e2a1e` against `main` `7cf13573` | 0, 0 | 129 files each, 66 non-map. With vite's 8-character hashes masked in names and contents, **65 of 66** are identical; the one that differs is the hub chunk `CommandCenterHub-*.js` (296,254 bytes against 296,097). Unmasked, 59 names differ, because a chunk's hash moves when a chunk it imports changes |
| `bandNames.browser.test.js`, headless Edge, the harness built at the head | `e0170ba1` | 0 | 7 of 7 (84 s) |
| `slotWords.browser.test.js`, headless Edge, the same harness | `e0170ba1` | 0 | 2 of 2 (297 s) |
| `bandNames.browser.test.js`, B1, B2, B3 | the head + each bug | 1 each | 6 of 7 fail each (the catalogue row passes) |
| The PH-113 rows on `main`'s source | `acee6afa`'s rows over `main` | 1 | 10 of 18 fail: every book-layout row |
| The planted-bug battery (jsdom) | `2b3e2a1e` + each bug | 1 each | 9 of 9 killed; the control 18 of 18 |
| Hub suites around the sheet (Windows) | the Fix 1 tree | 0 | 21 files, 1,074 rows |

The harness is the B7 fields and R-10 diagnosis harness, copied file by file: the real `CommandCenterHub` in the book layout, its readers stubbed at the jsdom suites' seams, the books the server's own views. The harness for this head and for `main` was each built from an LF `git archive`. No file under `src/` changed after `e0170ba1`, so the harness built there is the final head's.

## 5. Planted bugs

**Fix 1's rows (jsdom).** Each bug was planted in an LF snapshot of `2b3e2a1e`, the 18 PH-113 rows run, and the file restored. A bug is judged by the run's exit code and the names of the rows that failed; every run ran all 18 rows (a plant that did not apply would print BROKEN; none did). The control passed 18 of 18.

| Bug | Planted | Rows failed (exit 1 each) |
|---|---|---|
| F1 | The sheet hands `AreaBody` the hub's sections as they are (the fix undone) | 10: every book-layout row |
| F2 | The hub's name before the view's | 2: case 1, phone and desktop |
| F3 | The view's name taken raw, not by the rule | 2: case 2 |
| F4 | No hub name after the view's | 6: cases 2, 3, 4 |
| F5 | The hub's name taken raw after the view's | 8: cases 2 to 5 |
| F6 | The sheet's fallback in the band's mid-sentence case ("your agent") | 2: case 5 |
| F7 | The band's rule applied inside `LoadoutPanel`, so today's Loadout changes too | 4: no book, the spaced name and the 21-code-point name |
| F8 | The identity reads the wrong field of the hub's agent | 12: book cases 2 to 4; no book, every name but the blank one |
| F9 | The row's own fallback lower-cased | 4: book case 5; no book, the blank name |

Each of the 18 rows is failed by at least one: case 1 by F1 and F2; cases 2 to 4 by F1, F4, F5 and F8 (case 2 by F3 too); case 5 by F1, F5, F6 and F9; with no book, the plain name by F8, the spaced and the long names by F7 and F8, the blank name by F9.

**Fix 2's row (headless Edge).** B1, B2 and B3 (§3): each turns all six name rows red.

## 6. Pictures and readings

Headless Edge (`--use-angle=d3d11`), 320 × 640, device pixel ratio 2, scene `sample`. The view names the agent "Constantinopolitanus"; the hub's own agent is "Atlas". The Loadout sheet is opened from the book layout by the strip's "Open loadout", and its identity row scrolled into view. Pictures are in `C:\Users\fashr\Documents\claude-reports\`.

| Reading | The head | `main` |
|---|---|---|
| The band's agent name | Constantinopolitanus | Constantinopolitanus |
| The Loadout sheet's identity row | **Constantinopolitanus** | Atlas |
| Its record button's name | "Open the agent record for Constantinopolitanus" | "Open the agent record for Atlas" |
| The row's box | top 314, 44 px high, 19 to 301 | the same |
| Sideways scroll, page errors | none, none | none, none |

- `20261203_loadout_sheet_320_head.png`: the sheet at the head. The identity row reads "Constantinopolitanus" beside "Agent record", as the band does.
- `20261203_loadout_sheet_320_main.png`: the same page on `main`. The row reads "Atlas".

## 7. Readings taken

- **R-1.** Amendment K is committed as the quoted block, with its `> ` markers, as Amendment J was by #1147. Every other character is the prompt's; the two " · " are U+00B7, checked byte by byte.
- **R-2.** "The hub's agent's name" for this row is the name the row already held: `loadout.identity.name`, from the hub's own agent read. The per-game scope's name (which the Deploy title and the Huddle eyebrow read under `PER_GAME_LOADOUT_ENABLED`) is not read here, so no per-game read is added.
- **R-3.** The record button's spoken name ("Open the agent record for …") takes the same name as the row: one source for the drawn and the spoken name (BUILD_RULES §9). These are the row's own words around the agent's name, as before; no new words.
- **R-4.** PH-115's "centres" are read as the vertical middles. The two figures stand side by side, so their horizontal centres differ by design; level means the same vertical middle.
- **R-5.** Tops and sizes are compared rounded to the pixel, as the row compared tops before; the middles unrounded, within 1 px. One more assertion: exactly one element matches the figure box's selector, so it cannot silently read another element.
- **R-6.** Fix 1's rows give the hub's name with spaces round it, so each case tells the rule's trimmed name from `main`'s name as stored. The rule trims as the server's does. Case 5's hub name is 21 code points rather than blank, so the fallback row fails on `main` too. With a plain "Atlas" four of the five cases would agree with `main` and pass there.
- **R-7.** "Write each for the phone and the desktop if the sheet opens on both": it does. The phone opens it from the strip's status button, the desktop from the Deploy card's loadout line.
- **R-8.** The full suite, `lint:gate` and `test:rules` ran at `2b3e2a1e`: every commit but this report's. This report's commit adds only `docs/` files, and no test reads `docs/README.md` or the audits folder. The way back and the switch-on control ran at `2b3e2a1e` too: `docs/` is not built and not scanned for styles, so the pushed head builds the same.
- **R-9.** PH-111, PH-112 and PH-114 rule that what #1147 built stands. Nothing is built for them.
- **R-10.** The review was not run. The branch is 7 files and 393 lines against `main`, under BUILD_RULES §2's threshold.

## 8. For the direction chat (paste-ready)

> **Portfolio hub, the Loadout name and the figures row (Amendment K): built.** Draft PR on Hold, branch `claude/portfolio-hub-loadout-name-figures-row`. Report: `docs/audits/20261203_BUILD_PORTFOLIO_HUB_LOADOUT_NAME_FIGURES_ROW.md`.
>
> - **Stops:** ST-1, ST-2 and ST-3 all clear. #1147 is on `main`; the identity row opens from the book layout and from today's hub, and only the book layout's sheet changed.
> - **Fix 1 (PH-113):** opened from the book layout, the Loadout sheet's identity row names the agent by PH-107's rule: the view's name, then the hub's own agent's name, then "Your agent". The record button's spoken name follows it. Without a book, today's hub draws exactly what `main` draws. One source file, `BookLayout.jsx`.
>   - 18 new rows. PH-107's five cases on the phone and the desktop all fail on `main`, 10 of 10.
>   - Four no-book names on both shells pass on `main` and at the head.
> - **Fix 2 (PH-115), test only:** "the figures level" reads the agent's figure box. It is green in headless Edge at every width, for all six names and both agents (7 of 7). A box 1 px lower, a box 1 px larger, or the row pointed back at the drawing each turn it red.
> - **Fix 3:** the R-10 diagnosis committed byte for byte, with its index row.
> - **Checks at `2b3e2a1e`** (the pushed head's code; the head adds this report only):
>   - full Linux suite exit 0, 41,806 passed, 0 failed;
>   - `lint:gate` exit 0;
>   - `test:rules` exit 0, 889 of 889;
>   - Slice 1's parity rows 26 of 26;
>   - the way back 64 of 64 non-map files byte-identical with `main`;
>   - switch on, only the hub chunk differs from `main`.
>
>   12 of 12 planted bugs killed. No flakes.
> - **Picture at 320** (in `claude-reports`): from the book layout, the sheet reads "Constantinopolitanus", as the band does; `main` reads "Atlas".
> - **Readings to rule on:**
>   - R-2: the hub's name is the one the row already held; no per-game read was added.
>   - R-4: "centres" is read as the vertical middles.
>   - R-6: the rows give the hub's name with spaces around it, so they tell the rule from `main`.
>   - R-8: the suite ran at `2b3e2a1e`, not at the docs-only head.
