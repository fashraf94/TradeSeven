# Build report: the portfolio hub draws Practice Field B7's fields (Amendment J PH-105 to PH-108)

**Run:** 3 Dec 2026. **Branch:** `claude/portfolio-hub-b7-fields`, cut from `main` `d4af2731` (the merge of #1145). **Code frozen at:** `bec68a55`. **`main` merged in:** `b8f1389c` (#1146), at `a213e704`, where the final checks ran. **Pushed head:** this report's commit on top (docs only). **PR:** [#1147](https://github.com/fashraf94/TradeSeven/pull/1147), draft, on Hold.

Commits, oldest first:

| Commit | What |
|---|---|
| `cef6e92d` | Amendment J, and PR #1145's build report, each with its `docs/README.md` row (PH-105). Docs only. |
| `907ffb94` | The change and its rows: PH-106, PH-107, PH-108, Fix 4. |
| `2fa67c37` | Test-only: one name row per case, and a census that caps every inline box up to the line's block. |
| `53607c24` | The review's fixes (B7F, §5): censuses read each surface under its own root; the use-text scan's "alone"; comments after PH-107; "short-term slot" in comments and row titles. |
| `7e237d32` | Test-only: the census header names no CSS property Tailwind would mint (R-12). |
| `bec68a55` | Test-only: the per-game switch's read census pins the two read lines PH-107 rewrote (§3, R-14). The code head. |
| `a213e704` | `origin/main` `b8f1389c` merged in (#1146, the Directions paper test round 2: experiment scripts, one `docs/README.md` row, two lines in the setupEvidence import guard under `api/`). Clean: the only file both sides touch is `docs/README.md`, at different rows. The final checks ran here (§4). |
| this commit | This report and its `docs/README.md` row. |

## Questions for the direction chat

Each is outside the letter of the build prompt and Amendment J, so each was built as written and is asked here (§5 gives each finding's evidence).

- **Q-1. The server's lower-case slot words in desk prose: in PH-108 or not?**
  - The server writes "the short-term idea" and "The medium-term idea" into desk calls and notes (`bookViewCopy.js` `IDEA_IN_DESK_WORDS`, used by `bookView.js`).
  - The hub draws that prose mid-sentence: Setups' call quote (`overflowWrap: 'anywhere'`), the result sheet's last call, the desk note. Nothing keeps those words whole, and no scene puts an idea into a desk's words, so no row reaches them.
  - PH-108 quotes the capitalised names, and Fix 3's method is a server line's " · " parts, so this build leaves them. The refuter calls it the one question with production reach.
  - If it is ruled in, a later build would keep each lower-case slot word whole inside server prose. That is presentation only: no word would change.
- **Q-2. Keep every " · " part whole, or only the parts that hold a slot word?**
  - Fix 3 says each part, and that is what was built. A part wider than its line can wrap inside its own box: a 20-code-point name in wide glyphs, or large text scaling. The " · " after it then begins the next line, where `main`'s plain text let it end the line.
  - No slot word breaks either way. Keeping only the slot-word parts would let the desk name flow as before.
- **Q-3. The Loadout sheet's identity row: bring it under the band's name rule?** It names the hub's own agent raw, with no 20-code-point rule, so it can differ from the band's name. It was never one of PH-107's six places.
- **Q-4. The bar's empty second line: hold its height?** It is an empty block with no height. In a book where no use has text, the bar sits 6.5 px lower than in one where some do. `BandStatus` holds an empty line's height. `main` drew no line for a missing `pct` either, so this is not a regression.

## Verdict

| Item | Result |
|---|---|
| PH-106, the bar's words | Each desk's line is the view's `use.text`, word for word ("All in use" where `main` composed "124% in use"); `inUse` is gone; fills follow `use.bar` |
| PH-107, the agent's name | The view's name, then the hub's, then "Your agent", in all six places the prompt names, and in the band's spoken names and the agent figure |
| PH-108, slot words whole | No slot word breaks at 320, 360 or 390 in headless Edge, two 20-letter names, five scenes, every surface. On `main` it breaks in the agent's sheet and the archetype's sheet at 320 |
| Fix 4, Fix 5 (PH-105) | Done |
| Limits | No server change, no flag file, no fenced file. No hub file gains an effect, timer, listener or observer; no guard exception. The hub composes no words around a server value. Not merged, not marked ready, CI not watched, no Vercel change, no smoke push |
| Full Linux suite, at the merge `a213e704` | Exit 0: 1,758 files, 41,632 rows, **0 failed**, 229 skipped (and at the code head `bec68a55`: exit 0, 41,598 rows, 0 failed) |
| `lint:gate`, at the merge | Exit 0 (and at `bec68a55`) |
| `test:rules`, at the merge | Exit 0, 889 of 889 (and at `bec68a55`) |
| The way back (switch off, this head vs `main`) | **64 of 64** non-map files byte-identical: at the merge against `main` `b8f1389c`, at `bec68a55` against `d4af2731`, and at the pushed head |
| Slice 1's parity rows | 26 of 26, at the merge and at `bec68a55` |
| Headless Edge | Both browser rows pass (2 of 2, every width, scene and surface). Pictures and readings at 320, 390 and 1440 (§6) |
| Review (B7F) | Three lenses and a refuter: 16 findings and one cross-lens question. 15 CONFIRMED, 1 PARTLY, 1 REFUTED. Ten fixed, four are the questions above, two are readings (R-3/R-4, R-13), one needed nothing |
| Planted bugs, one or more per new row | **25 of 25 killed** in jsdom, and M12 kills both browser rows too. Each of the 76 new rows is failed by at least one |

## 1. Step 0 and the stops

- **ST-1 (both earlier PRs on main):** clear. #1141 is on `main` as `2d8f2876`, #1145 as `d4af2731` (the base).
- **ST-2 (a field differs from B7's report):** clear. Each field read is as B7's report and the server's code give it: `split.parts[].use = { amount, of, pct, bar, text }` ("35% in use", "All in use", "0% in use"; `use` is null in the waiting scene); `agent = { name }`; the slot names "Short-term", "Medium-term", "Long-term" in `groups[].slotName`, `slotLabel` ("Short-term · 10 sessions"), `groups[].text`, `desks[].lane` ("Medium-term · Long-term") and `history.items[].slotLabel`. Every view this build's rows read is the server's own (`buildBookView` over the B5 scenes), never hand-written.
- **ST-3 (the way back):** clear. 64 of 64 non-map files byte-identical (§4). The way back caught two Tailwind mints from test text on the way (R-12); each was fixed before any push.
- **`main` moved during the build.**
  - #1146 merged after the branch was cut.
  - It adds no file under `src/`, and shares no file with this build except `docs/README.md`, at a different row.
  - It was merged in (`a213e704`), and the final checks (the full suite, `lint:gate`, `test:rules`, the way back) ran on the merge, because GitHub's CI runs on the PR's merge ref.
  - The pictures, the browser rows and the battery ran at the code head, before the merge. The merge changes no file they load.
- **Flake rule:** one flake.
  - `src/config/perGameLoadoutFlags.test.js` "nothing else under api/ or src/ reads it" failed once on Windows (11.5 s against the 5 s default). The WSL battery was running alongside it at the time.
  - It then passed alone three times (about 0.6 s each), passed in its whole file, and passed in the final full suite.
  - It is an existing row, not this build's.
  - The PH-107 rows' early timeouts were not a flake: they failed on a quiet machine too. They were fixed by one row per case (`2fa67c37`).

## 2. Changes by file

All paths under `src/components/CommandCenter/`. No server file, no flag file, no fenced file. No hub file gains an effect, timer, listener or observer; the motion guard and every guard's exceptions are unchanged.

| File | Change |
|---|---|
| `hub/bandModel.js` | PH-106: a part's use is `{ text, bar }`: the view's `use.text` as given (or null), the fill from `use.bar`; `pct` is no longer read. PH-107: `bandViewAgentNameOf(book)` (the view's `agent.name`, by the band's own name rule) and `bandAgentNameFor(book, hubName)` (the view's name, then the hub's, then null for the caller's fallback); `bandOf`, `bandRegionLabel` and `bandAgentFigureLabel` use it. PH-108: `LINE_PART_SEP` (" · ") and `linePartsOf(text)`. |
| `BookBand.jsx` | PH-106: the bar's second line is `{part.use.text}`, alone in its span; with no text the span is empty; a part with no use draws no line, as before (R-3). PH-108: `KeptPart` (an inline block capped at its line, its words kept by `Whole`) and `KeptParts` (a server line's parts, each kept, joined by the line's own " · "). `Whole` is exported. |
| `hub/hubCopy.js` | PH-106: `band.inUse` removed. Comments for PH-106/107. |
| `BookSheets.jsx` | PH-107: the agent's sheet's eyebrow by `bandAgentNameFor`. PH-108: the result's eyebrow, the desk line's name and lane kept by part; the archetype sheet's title kept by `Whole` (its dialog name stays the plain string). Fix 4 comments. |
| `sections/BookSetups.jsx` | PH-108: "Runs your short-term slot", the archetype's name and the slot name each kept. Comments say "short-term slot" (L1-4). |
| `sections/BookIdeas.jsx` | PH-108: the idea heading (`ideaHeading(slotName, namesText)`) kept by part. |
| `sections/DeploySection.jsx`, `HuddleSheet.jsx` | PH-107: the Deploy title and the Huddle eyebrow by `bandAgentNameFor`, the hub's name still read only under `PER_GAME_LOADOUT_ENABLED` (the A2 bundle's rule). Comments after PH-107 (L1-3). |
| `Armory.jsx` | PH-107: the armory's centre label by `bandAgentNameFor`. |
| `HubAgentForm.jsx` | PH-107: the agent figure's label passes the book to `bandAgentFigureLabel`. Comment after PH-107 (L1-3). |
| `CommandCenterHub.b7Fields.jsdom.test.jsx` (new) | PH-107 outside the band (25 rows: five cases at each site); PH-108's census at 320 with two 20-letter names over five scenes (10 rows), and the census's own bite row. |
| `slotWords.browser.test.js` (new) | PH-108 in headless Edge: 320, 360 and 390, five scenes, two 20-letter names, every surface (skipped without a page URL, as `bandNames.browser.test.js`). |
| `CommandCenterHub.bookBand.jsdom.test.jsx` | PH-106 rows (the bar's words in every scene at two sites, "All in use", no text, a pct that disagrees, a book worth nothing); PH-107 rows (the band's name line, spoken names, region and figure in each case at five sites); moved rows (§3). |
| `hub/bandModel.test.js` | PH-106/107/108 model rows; one moved row (§3). |
| `hubCopy.guard.test.js` | PH-106: no hub string says "in use"; every read of `use.text` is a JSX child alone. `inUse`'s pins removed. Fix 4 inputs. |
| `CommandCenterHub.bandPulse.jsdom.test.jsx`, `…bookLayoutHuddle…`, `…bookSheets…`, `…bookSetups…` | Moved rows (§3); row titles say "short-term slot" (L1-4). |
| `docs/specs/20261203_…_AMENDMENT_J.md`, `docs/audits/20261202_…_PAUSE_BEHIND_SHEETS.md`, `docs/README.md` | PH-105: Amendment J and #1145's report, committed byte for byte, each with its index row; and this report's row. |

## 3. The fixes and their rows

Every new and changed row was run against `main`'s source: the eight row files at the head, over an archive of `main`. On `main`, 57 of their 590 rows fail. That is every PH-106 row, every census row over the hub (the census's own bite row reads planted markup), the first case of every name row, and the model's and the guard's new rows. Rows that pass on `main` are rows where the new rule agrees with the old one (R-11); each has its own planted bug instead (§8). The browser rows fail on `main` too.

- **Fix 1 (PH-106), the bar's words.** `bookBand` "Amendment J PH-106" (16 rows): each desk's second line is its `use.text` exactly in every scene, on the phone and the desktop; "in use" appears only as often as the server wrote it; "All in use" for a desk above its share; a use with no text (null, absent, empty) draws an empty line and its fill still follows `use.bar`; a `pct` that disagrees changes nothing; a book worth nothing draws empty fills and empty lines. `bandModel` PH-106 row. Pictures: the head reads "All in use" where `main` composed "124% in use" (§6).
- **Fix 2 (PH-107), the name.** Five cases, in order: the view's name over the hub's; the view's name unusable by the rule (21 code points), so the hub's; no name in the view; an older view with no `agent`; neither usable, so the fallback. Every place the prompt names: the band's name line, the half's spoken name, the band region's name and the agent figure's label (`bookBand`, five sites); the agent's sheet's eyebrow (phone and desktop), the Deploy card's title and the armory's centre label (desktop: the phone draws neither), the Huddle sheet's eyebrow (phone and desktop) (`b7Fields`, 25 rows, one per site and case). `bandModel` rows for the rule and its order.
- **Fix 3 (PH-108), slot words whole.** In jsdom, at 320 with "Constantinopolitanus" and "Mary-Kate Washington" (each 20 code points), in five scenes: the band, the overview with each slot opened, every tab, the considered drafts, a finished idea's result, the agent's and the archetype's sheets. Every slot word must start a box of its own and every inline block up to its line's block must be capped at its line. Each surface is read under its own root and must be reached as the scene's view says (§5, L3-1 to L3-3). In headless Edge, the same surfaces at 320, 360 and 390: every slot word's own text on one row. On `main` the browser rows fail at 320: the agent's sheet breaks "Medium-" / "term" and the archetype's sheet breaks "short-term slot" across rows.
- **Fix 4, the slot names in comments and inputs.** Comments and example inputs say "Short-term", "Medium-term", "Long-term"; after the review, "short slot" says "short-term slot" in comments and row titles too (L1-4). The PH-68 guard's own planted inputs ("short slot", "Short slot") are kept: they are what it must catch.
- **Fix 5 (PH-105).** #1145's report and Amendment J are committed byte for byte, each with its index row (`cef6e92d`).
- **Slice 1's parity rows** (`CommandCenterHub.portfolioSwitch.jsdom.test.jsx`) pass in the full suite (§4).

**Moved rows.** After the change, 31 existing rows went red: 29 in the hub's own suites, and 2 in the per-game switch's read census, which only the full suite runs. Each was re-pointed, none weakened:

| Rows | Why | Re-pointed to |
|---|---|---|
| `bandPulse` "a long agent name takes it too…" (1), `bookBand` "a hyphenated agent name…" (3) | The band now draws the view's name, which was "Atlas" | The view names the agent the long name; after the review the hub's own agent is "Atlas" (L3-7), so the view's name is the one drawn |
| `bookLayoutHuddle` "with no usable agent name…" (2), `bookSheets` "with no usable agent name…" (1), `bandModel` "from the hub's agent read…" (1) | With no usable hub name, the view's "Atlas" now names the agent | The view built with `agentName: null` (no usable name in either) |
| `bookSetups` "'Runs your short-term slot' draws the built DeskMark…" (21 scenes) | The row walked leaf spans; a kept part adds a wrapper span | The row walks text nodes: as strong or stronger (the joined text still proves the mark carries none, each node is checked against `aria-hidden`) |
| `src/config/perGameLoadoutFlags.test.js` "every read, exact": `DeploySection.jsx` and `HuddleSheet.jsx` (2) | The census pins each read line's text, and PH-107 rewrote both lines (`bandAgentNameFor`, the view's name first) | The lines as they stand (`bec68a55`). The per-game switch is still read only there, still as a literal ternary, still inside the portfolio switch's arm. No flag's value or module changes. Found by the first full suite, not by the hub runs (R-14). |

## 4. Checks

Linux runs are in WSL: a fresh worktree of the commit, `TZ=UTC`, 8 workers, the full suite under `flock /tmp/pd-suite.lock`, Node v20.20.2, with the lockfile checked against the linked install. The final checks ran at the merge `a213e704` (`main` `b8f1389c` merged in, §1); the code head's own runs at `bec68a55` are kept beside them.

| Check | At | Exit | Counts |
|---|---|---|---|
| Full Linux suite, at the merge | `a213e704` | 0 | 1,758 files (1,742 passed, 16 skipped); 41,632 rows: 41,403 passed, **0 failed**, 229 skipped; 458 s. The 34 rows more than at `bec68a55` are #1146's (its `round2.test.js` 33 rows, all passed, and one guard row) |
| Full Linux suite, at the code head | `bec68a55` | 0 | 1,757 files (1,741 passed, 16 skipped); 41,598 rows: 41,369 passed, **0 failed**, 229 skipped; 501 s |
| Full Linux suite (the run before the census re-point) | `7e237d32` | 1 | 41,598 rows: 2 failed, the per-game switch's read census (§3, R-14) |
| `lint:gate` | `a213e704` (and `bec68a55`, `53607c24`, `7e237d32`) | 0 | `--max-warnings 0` |
| `test:rules` | `a213e704` (and `bec68a55`, `7e237d32`) | 0 | 48 files, 889 of 889 |
| Slice 1's parity rows (`CommandCenterHub.portfolioSwitch.jsdom.test.jsx`, in the full suite) | `a213e704` and `bec68a55` | 0 | 26 of 26 |
| The way back: the switch's literal and its value row set to false, an LF archive built with `vite build`, compared with `main`'s the same way | `a213e704` against `main` `b8f1389c`; `bec68a55` against `d4af2731`; the pushed head | 0 | 64 of 64 non-map files byte-identical as built. The same at `907ffb94` |
| The switch-on control: both built with the switch on | `907ffb94` vs `main` | 0 | 65 of 66 files identical after masking; only the `CommandCenterHub` chunk differs, so the change reaches the switch-on build. Since `907ffb94`, source changed only in comments (the harness built at the head is byte-identical) |
| The rows on `main`'s source (failing first) | `main` + the head's eight row files | 1 | 57 of 590 rows fail (§3) |
| Headless Edge, `slotWords.browser.test.js`, the harness at the head | harness of `907ffb94` = `7e237d32` = `bec68a55` | 0 | 2 of 2. Each covers 320, 360 and 390, five scenes and every surface, with each sheet waited for by its name |
| The same on `main`'s harness | `main` | 1 | 2 of 2 fail at 320: the agent's sheet's "Medium-term", the archetype's sheet's "short-term slot" |
| Headless Edge pictures and readings | the harness at the head | 0 | §6 |
| `bandNames.browser.test.js` (an earlier PR's) | head and `main` alike | 1 | 6 of 7 fail "the figures level" at 320, with the same numbers on both (R-10) |
| The planted-bug battery | `7e237d32` (M1–M24), `bec68a55` (M25) | 1 each | 25 of 25 killed; the control 590 of 590 (§8) |
| The browser planted bug (M12 on its own harness) | `bec68a55` + M12 | 1 | Both browser rows fail on "the archetype's sheet … short-term slot" |

## 5. The review (B7F)

The branch was 22 files against `main` when the review ran (1,163 lines added, 116 removed); at the code head it is 23 files (1,167 added, 119 removed), so the review was mandatory (BUILD_RULES §2: ten files or more). Three lenses, each on its own read-only `git archive` tree of `907ffb94`: L1 the spec and the limits, L2 the wiring, the switch-off build and layout, L3 the rows' integrity. Then one refuter, on a fourth tree, over every finding. No finding was a bug in what the hub draws today; four are questions (above), the rest were fixed or are pre-existing.

| Finding | Refuter | Disposition |
|---|---|---|
| L1-1 The Loadout sheet's identity row names the hub's own agent raw, not by the band's rule | CONFIRMED; outside PH-107's six places | Q-3 |
| L1-2 The server's lower-case slot words in desk prose ("the short-term idea") are drawn mid-sentence, nothing keeps them whole; no scene reaches them | CONFIRMED; "the one question with production reach" | Q-1 |
| L1-3 Comments in DeploySection, HuddleSheet and HubAgentForm still say the name is the hub's own | CONFIRMED | Fixed (`53607c24`) |
| L1-4 "short slot" still names the slot in comments and row titles | CONFIRMED | Fixed (`53607c24`): 14 places; the PH-68 guard's planted inputs kept |
| L1-5 The empty second line has no height; an invalid `bar` drops the use's text too | CONFIRMED (nit) | R-3, R-4; the server always writes a finite bar |
| L1-X Do the new imports of `BookBand` move modules between chunks? | REFUTED: `BookBand` was already in the hub's dynamic graph on `main` (`CommandCenterHub.jsx`, `ShadowStage.jsx`) | None; matches the switch-on control (only the hub chunk differs) |
| L2-1 A kept part wider than its line takes the line, so the " · " after it begins the next line | CONFIRMED (cosmetic; needs wide glyphs or text scaling; no slot word breaks) | Q-2 |
| L2-2 With no text in any use, the bar's labels row is 13 px shorter and the bar sits 6.5 px lower | CONFIRMED; not a regression (`main` drew no line for a null `pct` either) | Q-4 |
| L2-3 The result's eyebrow can read "Finished · null" | CONFIRMED; pre-existing (`hubCopy.js` composes it; only an idea with no `contract.slot`) | R-13 |
| L3-1 The censuses' "reached" checks for the tabs could not fail: the band's own "runs your short-term slot" sat under the same root | CONFIRMED | Fixed (`53607c24`): the band, each tab's panel and each sheet read under its own root |
| L3-2 A sheet that never opened still counted as reached | CONFIRMED | Fixed: each sheet found by its name (jsdom) or waited for by its name (browser); a missing root fails |
| L3-3 Conditional reach (finished ideas, considered drafts, the slot headers) never asserted | CONFIRMED | Fixed: the scene's own view says what must be drawn, and the row asserts it |
| L3-4 The structural rule passes some real breaks (a flex item narrower than its word), and does not say so | PARTLY: the gap is real; the header already said "while it fits its line" | The header now states the limits; the browser census is the proof |
| L3-5 The use-text scan's comment is wrong both ways; sibling words beside `use.text` passed | CONFIRMED | Fixed: a read must be its element's only child ("alone"); bite rows for siblings and a held variable; the comment says what the scan cannot see |
| L3-6 The new rows ran under the 5 s default; the name rows mounted the hub five times | CONFIRMED (risk) | Fixed (`2fa67c37`, before the review landed: the name rows had timed out once under load): one row per site and case; the census rows get 15 s |
| L3-7 The long-name rows gave the hub and the view the same name | CONFIRMED (nit) | Fixed: the hub's own agent is "Atlas" in those rows |
| L3-8 The browser row did not check the desks are named for the agent | CONFIRMED (nit) | Fixed: the agent's sheet's desk lines must carry the 20-letter name |

## 6. Pictures and readings in headless Edge

The harness is the real `CommandCenterHub` in the book layout, its readers stubbed at the jsdom suites' seams, the books the server's own views. Scene `sample` (the archetype's desk over its share: 124% of it, "All in use"); the view names the agent "Constantinopolitanus" (20 letters) and the hub's own agent is "Atlas", so the band must read the view's name. The harness built at the code head is byte-identical to the one these ran on (5 of 5 files, the same views).

| Reading | 320 | 390 | 1440 |
|---|---|---|---|
| The band's agent name | Constantinopolitanus | Constantinopolitanus | Constantinopolitanus |
| The region's spoken name | "Constantinopolitanus and Trend Follower" | same | same |
| The bar's second lines | "35% in use", "All in use" | same | same |
| The fills | 35.5697%, 100% | same | same |
| Slot words on the page / broken | 4 / 0 | 4 / 0 | 4 / 0 |
| Slot words with the agent's sheet open / broken | 6 / 0 | 6 / 0 | 6 / 0 |
| The agent's sheet's eyebrow | CONSTANTINOPOLITANUS | same | same |
| Sideways scroll, page errors | none, none | none, none | none, none |

The same page on `main`'s harness, with the hub's own agent also given the long name (so `main` draws it too): the archetype's line reads "124% in use" (the hub's own words around `pct`). At 320, the agent's sheet breaks "Medium-" / "term" across two rows; at 390 and 1440 nothing breaks.

Pictures, in `Documents\claude-reports`:

- `20261203_b7fields_band-320.png`, `20261203_b7fields_band-1440.png`: the band. The view's name, and "35% in use" / "All in use" under the bar.
- `20261203_b7fields_agent-sheet-320.png`: the agent's sheet at 320. "Constantinopolitanus’s desk ·" / "Medium-term · Long-term", each slot word whole.
- `20261203_b7fields_band-320_main.png`, `20261203_b7fields_agent-sheet-320_main.png`: the same on `main`. "124% in use"; "Medium-" / "term".

## 7. Readings taken

- **R-1.** Amendment J says PH-106 and PH-107 complete PH-76 and PH-77, where Amendment G's B7 ruling was PH-84. Read as written: the hub now draws B7's two fields as PH-76/77 asked once B7 shipped them.
- **R-2.** The fallback keeps its case. "your agent" stays lower-case mid-sentence (the Deploy title, the Huddle eyebrow). "Your agent" opens a line (the band, the agent's sheet, the armory's centre). PH-107's "then 'Your agent'" names the fallback rule, not a change of case.
- **R-3.** "With no text the second line is empty":
  - Where the view gives a use (a `bar`) with no text, the line is drawn as an empty span.
  - A desk the view gives no use at all (`use: null`, the waiting scene) draws no line, as before.
  - The empty line has no height (Q-4).
- **R-4.** The model no longer reads `pct`, and a use stands on its `bar` alone. Before, a use with no `pct` was no use (no fill, no line). Now its fill follows `bar` and its line is its `text`, or empty. An invalid `bar` still means no use, text included; the server always writes a finite bar.
- **R-5.** A slot word is one of the server's three slot names or the hub's own "short-term slot". A desk's own prose ("the clearest short-term leader") is not a slot word and is not changed. The server's lower-case "the short-term idea" is Q-1.
- **R-6.** The Idea book's own parts (PosTable's slot headers, the history rows, the open row's text) are not hub files and are unchanged. Each already draws its slot word at the start of a box of its own: the jsdom census passes there on `main`, and the browser census reads them.
- **R-7.** Fix 4 names "Short", "Medium" and "Long". After the review, the lower-case "short slot" in comments and row titles says "short-term slot" too (L1-4). The PH-68 guard's own planted inputs keep "short slot": they are what it must catch.
- **R-8.** Inside each kept part, a hyphenated word keeps the word after it (`Whole`, PH-75's rule), so a part wider than its line breaks between words before it breaks inside one.
- **R-9.** In the band, the single 20-letter word "Constantinopolitanus" breaks inside itself at every width ("Constantinopolitanu" / "s" at 320, "Constantinopolita" / "nus" at 1440). That is PH-75's `overflow-wrap: break-word` for a word wider than its half. The split label breaks "Constantinopolitanus’" / "s desk" after its apostrophe at 320. Neither is a slot word, and `main` draws both the same with the hub's own agent given that name (the `_main` pictures).
- **R-10.** `bandNames.browser.test.js` (Amendment G PH-75) fails its "figures level" check at 320 on this harness: the agent's figure 85 px from the top, the archetype's 113 (102 and 130 for "Fundamental Investor"). The six rows fail with the same numbers on `main`'s harness. This build does not cause it and does not touch it. It is worth its own look: either a harness difference or a change from an earlier PR.
- **R-11.** The 25 name rows outside the band are one row per site and case (L3-6). In the four later cases (the hub's name, the fallback) the new rule agrees with `main`'s, so those 20 rows pass on `main` by design. Their bites are planted bugs (§8: M18, M23 and M24).
- **R-12.** Tailwind reads test files, comments included, and mints CSS from any utility-looking word. The way back caught this twice, each time before a push:
  - display words in a census row's strings (`inline-grid`, `list-item`, `table-cell`) minted three classes before the first commit;
  - "text-wrap" in the census header's comment, added after the review, minted `.text-wrap` (fixed in `7e237d32`).
  Each time the only difference from `main` was `index.css`.
- **R-13.** Pre-existing, not touched: the result's eyebrow composes "Finished · " around the server's `slotLabel`, which is null for an idea with no `contract.slot`. It then reads "Finished · null" (L2-3). The Idea book's own result sheet draws "Finished · " there.
- **R-14.** The per-game switch's read census (`src/config/perGameLoadoutFlags.test.js`) pins the text of every line that reads the switch. That makes it a moved row when a read line changes, and the earlier hub slices re-pointed it in their own commits. It is a test of the switch's readers, not the switch's module, which is unchanged. The hub runs during the build did not include `src/config/`, so the first full suite found it.

## 8. Planted bugs

How the battery ran:

- Each bug was planted in a fresh WSL worktree of the code head (`7e237d32` for M1–M24, `bec68a55` for M25). The battery's eight row files and every source file they load are the same at both commits; `bec68a55` changes only `src/config/perGameLoadoutFlags.test.js`, which no battery run loads.
- Each run covered the build's eight row files: 590 rows, 8 workers, `TZ=UTC`.
- A bug is judged by the run's exit code and the names of the rows that failed. A plant that did not apply, or a run that loaded no rows, would print BROKEN; none did.
- The control run (nothing planted) passed 590 of 590.

| Bug | Planted | Rows failed (exit 1 each) |
|---|---|---|
| M1 | The bar draws `` `${use.text} in use` `` | 24: 21 of the bar's drawn rows (`bookBand`) and 3 of the copy guard's |
| M2 | The use line is drawn only when there is text | 5: the three "no text" rows, "a book worth nothing", and the guard's "alone" row |
| M3 | The model makes the text from `pct` | 25: 21 drawn rows, the guard's two "in use" rows, the model's two |
| M4 | A use needs `bar > 0` | 9: "a new book at 0%", the scenes whose desks hold 0% (three, at two sites), "a book worth nothing", the model's PH-106 row |
| M5 | The hub's name before the view's | 19: the first case at every site (`b7Fields` 5, `bookBand` 10, `bandPulse` 1), the model's 3 |
| M6 | The agent figure's label is not given the book | 1: the figure's own name row |
| M7 | The agent's sheet ignores the view | 2: its first case, phone and desktop |
| M8 | The Deploy title ignores the view | 1: the Deploy and armory row's first case |
| M9 | The armory's centre ignores the view | 1: the same row (its armory half) |
| M10 | The Huddle eyebrow ignores the view | 2: its first case, phone and desktop |
| M11 | The desk line's lane drawn bare | 10: every census row |
| M12 | The archetype sheet's title a plain string | 10: every census row; the browser rows too (planted on its own harness: both browser rows fail, each naming the archetype's sheet's "short-term slot") |
| M13 | The result's eyebrow a plain string | 4: the census rows of the two scenes with a finished idea |
| M14 | "Runs your short-term slot" in a plain span | 10: every census row |
| M15 | A kept part not capped at its line | 10: every census row |
| M16 | The census treats a box drawn as none as a box (test-side) | 1: the census's bite row |
| M17 | `inUse` back in the copy table | 2: the copy table's keys and the "in use" scan |
| M18 | The view's name taken raw, not by the rule | 13: the second case ("unusable") at every site (`b7Fields` 5, `bookBand` 6), the model's 2 |
| M19 | Lines split on "·", not " · " | 10: nine `bookSheets` rows that read those lines' words (the doubled spaces), and the model's PH-108 row. The census does not see it: no slot word moves |
| M20 | The Ideas heading drops its slot name | 10: the six census rows whose Ideas panel has no other slot word (the panel must draw one: L3-1's fix), and four `bookSheets` rows that read the heading |
| M21 | The band's agent half opens nothing | 58: every row that opens the agent's sheet (`b7Fields` 20, `bookSheets` 35, `bandPulse` 3); the census rows fail on the sheet's missing root (L3-2's fix) |
| M22 | A value drawn beside the use text | 23: 22 drawn rows and the guard's "alone" row (L3-5's fix) |
| M23 | No hub fallback after the view | 24: the later cases at every site (`b7Fields` 15, `bookBand` 6), the model's 3 |
| M24 | The hub's name taken raw after the view | 7: the "neither usable" cases where the caller passes the raw name |
| M25 | The view's missing name read as "" | 34: every case where the view holds an `agent` with no usable name (the second, third and fifth) at every site, the five PH-38 fallback rows, the fallback rows of `bookLayoutHuddle` and `bookSheets`, and the model's 5 |

**Coverage.** Of the 76 new rows, 71 were failed by M1–M24. The other five are the PH-38 fallback rows in `bookBand`, re-pointed to say "and no name in the view". M25 was added for them and fails all five. All 76 new rows are failed by at least one bug.

## 9. For the direction chat (paste-ready)

> **The hub draws Practice Field B7's fields (Amendment J PH-105 to PH-108): done, on draft PR [#1147](https://github.com/fashraf94/TradeSeven/pull/1147), on Hold.** Branch `claude/portfolio-hub-b7-fields`, code frozen at `bec68a55`, cut from `main` `d4af2731`; `main` `b8f1389c` (#1146) merged in at `a213e704`, where the final checks ran.
> - **Four questions:**
>   - **Q-1.** The server writes lower-case slot words into desk prose ("the short-term idea"). The hub draws that prose mid-sentence, nothing keeps those words whole, and no scene reaches them. PH-108 quotes the capitalised names and Fix 3 works by " · " parts, so they are left. In PH-108 or not? The refuter calls it the one question with production reach.
>   - **Q-2.** Every " · " part is kept whole, as Fix 3 says. A part wider than its line (wide glyphs, large text) wraps inside its box, and the " · " after it starts the next line. Keep every part, or only the parts that hold a slot word?
>   - **Q-3.** The Loadout sheet's identity row names the hub's own agent raw. It is outside PH-107's six places. Bring it under the band's rule?
>   - **Q-4.** When the view gives a use with no text, the bar's second line is empty and has no height, so the bar sits 6.5 px lower. Hold its height? `main` drew no line for a missing `pct` either.
> - **The change:**
>   - PH-106: each desk's line under the bar is the view's `use.text`, word for word: "35% in use", and "All in use" where `main` composed "124% in use". `inUse` is gone, the fills follow `use.bar`, and `pct` is not read.
>   - PH-107: the name is the view's `agent.name`, then the hub's agent's name, then "Your agent". That holds in the band (its name, spoken names, region and figure), the agent's sheet, the Deploy title, the armory's centre and the Huddle eyebrow.
>   - PH-108: each " · " part of a server line that holds a slot word is kept whole. That covers the agent's sheet's desk line, the archetype's sheet, Setups, the result's eyebrow and the Ideas headings. No word changes.
>   - Fix 4: comments, example inputs and row titles say "Short-term", "Medium-term", "Long-term" and "short-term slot".
>   - PH-105: Amendment J and #1145's report are committed byte for byte, each with its index row.
>   - No server change, no flag file, no fenced file. No hub file gains an effect, timer, listener or observer, and no guard gains an exception.
> - **Rows:**
>   - 76 new rows. Run against `main`'s source, 57 of the eight row files' 590 rows fail. Where the new rule agrees with `main`'s, a planted bug bites instead (R-11).
>   - 31 existing rows moved, none weakened (§3). Two of them are in the per-game switch's read census, found by the first full suite (R-14).
> - **Checks, at the merge:**
>   - full Linux suite: 41,632 rows, **0 failed**;
>   - `lint:gate` 0;
>   - `test:rules` 889 of 889;
>   - the way back: **64 of 64** byte-identical with `main`;
>   - slice 1's parity rows 26 of 26;
>   - **25 of 25** planted bugs killed, and every new row is failed by at least one.
> - **Headless Edge:**
>   - At 320, 360 and 390, with two 20-letter names, five scenes and every surface, no slot word breaks (2 of 2 browser rows).
>   - On `main` both rows fail at 320: "Medium-" / "term" in the agent's sheet, and "short-term slot" in the archetype's.
>   - Pictures in `Documents/claude-reports` (`20261203_b7fields_*`): the band at 320 and 1440 and the agent's sheet at 320, plus `main`'s band and agent's sheet at 320 (`_main`).
> - **Review (B7F):** three lenses and a refuter. 10 findings fixed; 4 are the questions; 2 are readings (R-3/R-4, R-13).
> - **Worth its own look:** `bandNames.browser.test.js` "the figures level" fails at 320 with the same numbers on this head and on `main` (R-10). It is not this build's.
> - **One flake:** an existing census row, once, under load (§1). **No smoke push.**
