# Build report: the portfolio hub's pulse slice (Amendment H)

**Run date:** 2 Dec 2026 · **Model:** Opus · **Branch:** `claude/portfolio-hub-the-pulse`, cut from `origin/main` `7dbb51ec` and pushed by refspec from the session's worktree branch · **Code frozen at:** `843ca293` (this report's commit follows it) · **Draft PR:** on Hold, its body opening "Hold: the direction chat clears this after the build report."

**Preamble:** `git fetch origin` was the first step (2 Dec): `origin/main` = `7dbb51ec`, the merge of PR #1140 (the cleanup after the flip). Fetched again before the final checks: unchanged, so no merge was needed.

| | Verdict |
|---|---|
| **Stops** | **ST-2: Fix 7 is not built.** Practice Field B7 is not on `main`. The view's split parts carry `use { amount, of, pct, bar }` with no `text`, and the view has no `agent { name }` (`api/_utils/practiceField/bookView.js:955-961`, VERIFIED). The "B7" commits on `main` are Shared Research's B7a and B7b, not the Practice Field's. **ST-4:** on the desktop the figures are PH-86's 172 px from a 1190 px hub (a 1410 px window with the sidebar open). On a narrower desktop hub they are the largest size, in 4 px steps, that leaves each name column 140 px, and never under today's 144 px (§3). ST-1, ST-3, ST-5: none. |
| **Built** | Fixes 1 to 6 (PH-85 to PH-93). Every new row was written failing first: run against `main`'s code, each fails or cannot load. |
| **Checks at the frozen head** | Full Linux suite: 41,382 rows, **0 failed**. The same suite with the switch rolled back: **0 failed**. `lint:gate`: exit 0. `test:rules`: 889 of 889. **The way back: 64 of 64 non-map files byte-identical to `main`.** Planted bugs: **101 of 101 killed**. |
| **Review** | Two lenses and a refuter, each on its own `git archive` snapshot, plus the battery as the third lens. 4 important defects were found and fixed, among them a timing page that admitted no one and a motion guard wider than PH-88. The way-back check also caught Tailwind minting CSS from the guard's test strings. One finding was refuted (§7). |
| **Smoke** | `claude/portfolio-hub-s3-smoke` force-pushed to this branch's head. Its Vercel preview link and the timing page's address on it are in the PR's description and the session's final message. **Today that preview admits no one, to the timing page or to the band.** Its Preview environment has no Practice Field player list (§5, Q-7). |

## 1. In plain terms: what a book owner now sees differently

- **On a phone, a tablet or a narrow window, each half of the band is centred.** Atlas's name, role, figure and status line sit down the middle of the left half, and the archetype's down the middle of the right. Nothing crosses the middle.
- **Both figures are bigger:** 116 px on a phone (76 under 360) and 172 px on a wide desktop. The agent's figure, bare Shadow, used to light about half its box. It is now drawn to fill its box as fully as the archetype's armour fills its own: within 4% of each of the six archetypes' visible width, measured.
- **The pulse.** Every 10 seconds, starting about a second after the band appears:
  - a soft round light swells and fades behind both figures;
  - a light runs down a thin line at each edge of the screen (the design's two side filaments), each joined to its figure, and on the phone to the split bar, by a short tick.

  Outside market hours the same beat is drawn at 0.3 of its strength. There is no colour yet. The pulse stops entirely for a player who asks for reduced motion, and holds still while any sheet is open or the deploy ceremony covers the page.
- **Both chevrons always,** at every width, for every name.
- **On the desktop, "Fundamental Investor" is drawn at 18 px** (every other name at 22), so no catalogue name breaks inside a word, at a 1300 px window included.
- **Below 390 px (for example a 375 iPhone),** the "Needs you" strip puts its action and "Later" on their own row under the title.
- **Nothing else changes.** A player with no book sees today's hub. The archetype's figure stays a still on phones until the founder's timing decides.

## 2. Each fix, and the row that pins it

| Fix | What was built (file:line at the head) | Rows |
|---|---|---|
| 1, centred halves (PH-85) | `BookBand.jsx:189` BandName, centred off the desktop. `:216` BandStatus, one centred run with its dot inline (a wrapped line keeps its dot). `:127` `bandFigureCellStyle` and the archetype's figure box, `justifySelf: 'center'`. The desktop keeps names beside the figures. The agent's figure is the same element across the book's arrival. | `CommandCenterHub.bookBand.jsdom` "the band's grid … (PH-75)" (centring per composition, desktop unchanged) and "the hero's figure becomes the band's agent figure without a remount" (same element, centred cell). Headless Edge: 132 cases (6 names × 11 widths × 2 agent names); names whole, nothing across the middle, every part centred within 8 px. |
| 2, bigger figures (PH-86) | `hub/bandModel.js:201` `bandSizesOf`: 76, 116 and 172 px. `:186` `bandDeskFigure` (ST-4). `:232` `BAND_AGENT_FILL` and `:238` `bandAgentDrawSize`: the agent's form is drawn at its box times the book's archetype's fill. `BookBand.jsx:139` `bandSheetCss` keeps it to its box with a radial fade to nothing at the edge, then the clip. Used at `ShadowStage.jsx:183` and `:328`, inside the switch's arms. The archetype's figure stays a still on phones. | `bandModel.test` "the shape …" (the sizes; the desktop formula at 16 widths; every width from 1080 to 1300 keeping 140 px of name column) and "the agent's drawn size". `bookBand.jsdom` "the two halves in the design's order …" (box and drawn sizes per composition; the sheet). `bandPulse.jsdom` "the desktop's figures on a narrow desktop hub". |
| 3, the pulse (PH-87) | `BandPulse.jsx` (new): `:58` its sheet and `:116` the filaments, lights and ticks. Drawn by `BookBand.jsx:385`, with the beat from `bandBeatOf` (`bandModel.js:250`) over the render's market read. It is held while the figures are paused or any sheet is open, and absent under reduced motion. The wiring is the band scope's `market`, `sheetOpen` and `width`, added at `CommandCenterHub.jsx:503` and `:792` inside the switch's arms. | `CommandCenterHub.bandPulse.jsdom`: the open beat at every composition; the faint beat (closed, after hours, before the open, a holiday, no read); the beat following the render's read; absent under reduced motion; the media query; held behind the agent's and the archetype's sheets and behind the armory; covers nothing; the keyframes' names and properties; the halo's curve; nothing for a player with no book. `bookCeremony.jsdom`: held behind the deploy ceremony. |
| 3, the guard (PH-88) | `commandCenterHub.mount.guard.test.js:1334` `MOTION_ANY`, `:1348` `PULSE_FILE`, `:1377` `sheetMotionProblems`, `:1408` `pulseMotionProblems` (§4). | Four rows (`:1465` to `:1496`): no motion in any other hub file; the exception is exactly one file; the rendered sheet for every argument; the rows bite (24 plants in the pulse's file, 20 in another hub file). |
| 4, the timing page (PH-89) | New files: `src/screens/HubBandTiming.jsx` (`:154`; the gate at `:156`), `hubBandTimingVerdict.js` (`:48` the reading, `:75` the verdict) and `hubBandTimingPulse.js`. `App.jsx:79` and `:10329`, both literal switch sites. The archetype's phone mode is `BAND_ARCHETYPE_PHONE = 'still'` (`hub/hubFlags.js:94`), read at `BookBand.jsx:387`. | `HubBandTiming.jsdom`: the gate on the real Idea book read (signed out, checking, 404, 500, network failure, no book, admitted); no archetype figure; both figures live at the band's sizes; the pulse equal to the hub's; the run, its reading, one-figure and short runs; App's lines. `hubBandTimingVerdict.test`: each threshold from both sides. `hubFlags.test`: the setting's pin and its one reader. `bandPulse.jsdom`: 'half' and 'live' draw the archetype moving on the phone, and the wide compositions stay live. |
| 5, names whole on the desktop (PH-90) | `bandModel.js:219` `bandNameSizeOf`: on the desktop, a name over 18 code points takes 18 px. | `bandModel.test` "a long name's size". `bandPulse.jsdom` "a long name's size on the desktop". Edge: every catalogue name whole at 1024, 1100, 1300, 1320 to 1440, and on every phone width. |
| 6, chevrons and the strip (PH-91, PH-92) | Both chevrons always (`bandChevronOf` deleted). `sections/BookOverview.jsx:57` `NEEDS_YOU_ROW_BELOW = 390` and `needsYouRowBelow`, with the width passed down from the phone body. | `bandPulse.jsdom` "both halves draw their chevron …". `bookSheets.jsdom` (two chevrons at 320; a one-word name). `bookLayout.jsdom`: the strip's three rows. |
| 7, B7's fields | Not built (ST-2). | — |
| Slice 1's parity | — | The no-book rows of `bookBand.jsdom` and `bandPulse.jsdom`, and the whole existing suite, 0 failed (§6). |

## 3. The band's heights, and what ST-4 set

All measured in headless Edge (`--use-angle=d3d11`, Segoe UI, the app's stack on this machine; a phone's SF Pro is narrower) on the harness: the real hub, readers stubbed at the jsdom suites' seams, and the server's own view of the B5 scene `settledToday`.

| Window | Composition | Figures | Before (cleanup) | Now | With "Fundamental Investor" |
|---|---|---|---|---|---|
| 320 | phone | 76 px | 204 | **216** | 233 |
| 360 to 393 | phone | 116 px | 236 | 256 | 276 |
| 390 | phone | 116 px | 236 | **256** | 276 |
| 834 | stacked | 116 px | 236 | **256** | 256 |
| 1024, 1100 | tablet | 116 px | 236 | 256 | 256 |
| 1300 (hub 1080) | desktop | 144 px (ST-4) | 195 | 195 | 223 |
| 1440 (hub 1220) | desktop | 172 px | 182 | **210** | 210 |

**ST-4, measured.**
- **Why a smaller desktop figure.** Each pixel a desktop figure gains comes out of its name column. At a 1080 px hub (1300 window) with two 172 px figures, the name columns are 85 px, and "Fundamental" breaks inside the word even at 16 px.
- **The rule.** `bandDeskFigure` (`bandModel.js:186`) gives the largest size, in 4 px steps, that leaves each name column 140 px: 144 up to a 1140 hub, 148 at 1146, 156 at 1160, 164 at 1180, and 172 from 1190. Never under today's 144.
- **The first attempt, and what the review found.** It stepped from 148 to 172 at a 1140 hub. Reviewer B showed the archetype's chevron then fell onto a row of its own, and "Bartholomew" broke where `main` draws it whole (B2).
- **Against `main` at 1300 to 1440 windows:** the head is now never worse, and better at 1300 to 1380 (PH-90's 18 px). One difference remains: after an agent name of 11 or more wide letters ("Bartholomew"), the agent's chevron falls to the next row from 1366 up to 1440. The name stays whole. `main` fits it from about 1400. At 1440 the column is 1 px short (Q-2).

**PH-86's fill, measured at 1440** (both figures live; composited lit width over the band's own background):

| Book's archetype | Agent's visible width | Archetype's | Difference |
|---|---|---|---|
| Trend Follower | 139 | 142 | 2.1% |
| Contrarian | 133 | 138 | 3.6% |
| Speculator | 117 | 117 | 0.0% |
| Capital Preserver | 132 | 132 | 0.0% |
| Diversifier | 128 | 127 | 0.8% |
| Fundamental Investor | 128 | 130 | 1.5% |

Before this slice, bare Shadow lit 68 of a 144 px box against the armoured forms' 98 to 119. The phone (390) was judged by eye: on a phone the archetype is a still, and the measuring script could not read a still's canvas.

**No other size or name-size limit was needed.** All 132 phone, tablet and stacked cases and every desktop width are clean, apart from PH-93's last resort: a 20-letter one-word agent name breaks inside the word, as ruled.

## 4. Exactly what the motion guard now allows

**One file, `src/components/CommandCenter/BandPulse.jsx`, and two keyframes, `hubBandHalo` and `hubBandLight`.** Inside that file, and nowhere else:
- `@keyframes hubBandHalo` and `@keyframes hubBandLight`, written as literals (no stop through `${…}`). The halo sets only `opacity`; the light sets `opacity` and `transform`.
- `animation:` declarations whose every comma-separated item names one of those two, or `none`. Their times may come from the timing table (`${period}ms`).
- `animation-play-state:` set to `paused`, `running` or `${state}`. No other animation property.

**Still failed in that file:**
- any other keyframes, in any case, with any vendor prefix or a quoted name;
- any other animation property or value, read across line breaks;
- any transition;
- an import other than `react`, `./hub/bandModel` and `./hub/hubStyle` (so no framer and no style sheet);
- a class, an inline style or a ref on any element it draws;
- SMIL, a Web Animations call, framer's frame and imperative hooks, or a camel-case or quoted motion key;
- any timer, listener, observer or effect (the activity scan gives the file no allowance).

The file's raw text is read, comments included, so a `//` line inside the CSS template is seen.

**Still failed in every other hub file:** everything the guard failed before, plus:
- CSS longhands in any case or prefix (`animation-name:`, `TRANSITION:`);
- quoted or computed motion keys;
- keyframes in any case or prefix;
- SMIL, Web Animations calls and framer's frame hooks;
- Tailwind's motion utilities: the animate utilities (arbitrary values included) and the transition, duration, easing and delay utilities;
- a style sheet import;
- a style written through a ref.

**Ruled out of scope, not patterned:** deliberate obfuscation, such as a CSS escape inside an identifier. A static guard cannot follow every encoding; that is review's job (reading R-14).

## 5. How the founder uses the timing page

**Before step 1, the smoke preview needs the player list.**
- **What the listing shows.** `vercel env ls` (names and environments only, read 2 Dec) lists `PRACTICE_FIELD_PLAYER_UIDS` for Production only. The smoke branch's Preview carries only `MANDATE_FOUNDER_UIDS`, the founder list.
- **The effect.** The Idea book route, at the shipped mode 'allowlist', admits only a uid on the player list (`api/_utils/practiceField/mode.js` `practiceFieldAdmits`), so on the preview it admits no one. The page then says "This page isn't open on this account.", and the hub draws no band.
- **Who fixes it.** This build changes no Vercel setting. The fix is yours: add `PRACTICE_FIELD_PLAYER_UIDS` to Preview, scoped to the branch `claude/portfolio-hub-s3-smoke`, then redeploy that preview (Q-7). Alternatively, once this PR merges, the same page is at `/?hubBandTiming=1` on production.

1. On your iPhone, open the timing page's address on the smoke preview (it is in the PR's description: the preview's address followed by `/?hubBandTiming=1`) in Safari, signed in as yourself. Keep Reduce Motion off; the page says so if it is on.
2. Tap **Start the 60-second timing** and leave the phone still, screen on, for the minute.
3. Read the verdict (live, half rate or still) and paste the grey line under it into the direction chat. The verdict becomes one line, `export const BAND_ARCHETYPE_PHONE = '<verdict>';` in `src/components/CommandCenter/hub/hubFlags.js`, in its own PR.

The page was run once in headless Edge on this laptop, which proves it works but says nothing about the phone: 60.0 fps, p95 6.90 ms, 0% late over 60 s, verdict "live". Pictures: `20261202_pulse_timing-page-390.png` and `…-reading.png`.

## 6. The checks, at the frozen head `843ca293`

| Check | Where | Exit | Counts |
|---|---|---|---|
| Full suite, `--maxWorkers=8`, `TZ=UTC` | WSL worktree of `~/pd-ci` at the head (lock `6d01297094c2`, Node 20.20.2) | 0 | 9,759 files; 41,382 rows; 41,155 passed; **0 failed**; 227 skipped |
| The same suite under the documented rollback (the switch's literal and its value row at false) | WSL | 0 | 41,382 rows; **0 failed** |
| `lint:gate` | WSL | 0 | — |
| `test:rules` | WSL (JDK 21) | 0 | 48 files, 889 of 889 |
| The way back: the switch's literal and its value row at false, one tree at this head and one at `main` `7dbb51ec`, each built | Windows, LF `git archive` trees | 0 / 0 | **64 of 64 non-map files byte-identical** |
| `vite build` with the switch on (as shipped) | Windows, LF archive of the head | 0 | The timing page is its own lazy chunk |
| Planted bugs (§7) | Windows, its own snapshot | — | **101 of 101 killed**; control run 612 of 612 green |
| Headless Edge at 320, 360, 390, 430, 834, 1300 and 1440 | the harness | — | 123 frames: no sideways scroll; every sheet on top; the pulse held under the sheet at all 7 widths. Three flags remain. The 320 strip line's ellipsis and the 320 header's two lines are the same on `main` (pre-existing, R-3 and R-4 of the fix round). At 360 the agent's enlarged drawing box reaches 1.5 px past the screen's left edge, fully masked there, so nothing is drawn or cut (reading R-12). |

The Windows-only reds of a targeted run (four files this branch never touches) are CRLF reds and do not occur on Linux. The `gemmaClient` body-read row failed once in the preliminary Linux run under load (a recorded flake); it passed in the final run.

## 7. The review's findings, and what happened to each

The branch is past the review threshold (30 files, 1,874 lines). The review was run per BUILD_RULES §2:
- **Lens A:** the switch-off guarantee, the guards, and whether the motion-guard exception is no wider than PH-88.
- **Lens B:** the rulings' letter, in a real browser.
- **A refuter.**
- **Test integrity:** the planted-bug battery.

Each lens and the refuter worked read-only on its own `git archive` snapshot.

| # | Finding | Refuter | Disposition |
|---|---|---|---|
| A1 / B1 (important) | The timing page read the Idea book hook's `{ read, refresh }` as the read itself, so it never left "Checking…" for anyone. Its test mocked the hook with the wrong shape. | CONFIRMED | Fixed (`HubBandTiming.jsx:156`). The test now runs the real hook, with only the route and the identity stubbed. |
| A2 (important) | The guard judged an `animation:` value by its first token, and `${…}` hid more. | CONFIRMED | Fixed: every comma item is checked, and interpolation is limited to times. The refuter's NEW-2 (a second animation after a line break) is fixed too. |
| A3 (important) | Framer, `useAnimationFrame`, Web Animations through a ref, SMIL, a utility class, a quoted key and a style sheet import passed in the pulse's file. | CONFIRMED | Fixed: imports pinned; no class, style or ref; patterns added. |
| A4 (important, a pre-existing gap made load-bearing) | Hyphenated CSS longhands, quoted keys, upper case, utilities and SMIL passed in other hub files. | CONFIRMED | Fixed, with the refuter's NEW-3 (Tailwind's transition utilities, an arbitrary animate value, a style sheet import, a style through a ref, a computed key). |
| A5 (nit) | `@KEYFRAMES`, `ANIMATION:`, a quoted keyframes name, `@-moz-keyframes`, and a `//` line inside the template. | CONFIRMED | Fixed (case-insensitive; raw text read). |
| A6 (nit) | `BandPulse.jsx` and App's two sites were missing from the switch-off bundle census. | PARTLY (nothing slipped through) | Added. |
| A7 (nit) | A stranded doc comment in `BookOverview.jsx`. | CONFIRMED | Fixed. |
| A8 (question) | The timing page holds a second copy of the pulse's keyframes, outside the hub. | CONFIRMED, as a question | Kept and pinned equal; put to the founder (Q-5). |
| A9 | Rows over 5 s under load. | Not reproduced | Environment (the reviewer's own loop); passes alone. |
| B2 (important) | The 172 px step at a 1140 hub put the chevron alone and broke an 11-letter agent name. | PARTLY (at 1300 `main` does the same) | Fixed by the width rule (§3); the remaining agent-chevron case is Q-2. |
| B3 (important) | The page offered a run, and a verdict, with one figure drawn. | CONFIRMED | Fixed: Start only when the archetype has a figure, and no verdict when under 95% of frames drew both. |
| B4 (nit) | On the phone the filaments stopped one screen down (the root scrolls). | CONFIRMED | Fixed: they now end 10 px above the tab panel's foot (an anchor), adding no scroll. |
| B5 (nit) | A wrapped status line left its dot at the half's edge. | CONFIRMED | Fixed. |
| B6 (nit) | The halo's easing per segment, and the light's fixed 2 s run. | PARTLY | Halo fixed: the design's whole-run ease-out, peak at 181 ms, the stops within 0.003 of its curve. The light's run is Q-6. |
| B7 (nit) | The page's words under reduced motion. | CONFIRMED | Fixed. |
| B8 (questions) | p95 is the engine's work per frame; half rate is judged from a live run; the gate admits the whole list. | CONFIRMED, as questions | R-9, R-10, Q-3, Q-4. |
| B9 | "On the desktop the figures never pause behind the book's armory sheet." | **REFUTED** | On the desktop the armory opens as `HUB_SHEETS.ARCHETYPE`, which the wide shell checks. The desktop row passes, and goes red when that check is removed. |
| Way back (found by the check) | Tailwind scans every file under `src/`, tests and comments included. Utility classes written into the guard's plants minted five CSS rules into every build's style sheet, re-hashing every chunk. | — | Fixed: the plants' classes are built at run time. 64 of 64 again. |

**The planted bugs:** 101 plants against the new rows, each one exact replacement judged by the run's exit code and its failing rows. **101 killed, 0 survived, 0 broken, 0 load failures.** The control run was 612 of 612 green. They cover:
- every size, step and threshold;
- centring, chevrons and the status dot;
- the sheet's fade and clip;
- the pulse's timings, strength, pause, reduced motion and placement;
- the shells' wiring;
- the strip;
- the timing page's gate, figures, copy and run;
- every verdict threshold and the two-figure rule;
- App's two sites;
- the guard against real-file plants.

At the first run one survived: the pulse ignoring the figures' own pause. No row checked the pulse behind the ceremony. The ceremony row was added, and the plant then died.

## 8. Readings, and questions for the founder

**Readings taken:**
- **R-1.** ST-2's "B7": the commits named B7 on `main` are Shared Research's. The prompt's Fix 7 cites "PH-76, PH-77 of Amendment G"; Amendment G's ruling on B7's fields is PH-84.
- **R-2.** ST-4 is applied by the hub's width, as in §3, never under today's 144 px. "The largest size that fits" is read per width, so a wide desktop keeps PH-86's 172.
- **R-3.** PH-90's size by length also applies to a long agent name on the desktop ("Mary-Kate Washington" at 18 px).
- **R-4.** PH-86's fill is per archetype (`BAND_AGENT_FILL`), because the armoured forms differ by 20%. The agent's form is drawn larger and faded to nothing at its box's edge. A hard clip drew a visible square once the larger drawing crossed the engine's 160 px glow threshold.
- **R-5.** PH-87's pause is the figures' own (the ceremony and the armory) plus any open sheet, PH-87's letter. The figures still pause only where they did.
- **R-6.** The filaments and ticks are placed by CSS anchor positioning (Safari 26 and Chrome 125 onward) because nothing may measure. Where a browser lacks it they are not drawn, and the halos beat alone (Q-1).
- **R-7.** On the phone the filaments run to 10 px above the tab panel's foot; on the desktop to the page's foot, as the design draws each. They pass under the sticky tab row.
- **R-8.** Not built, as PH-87 and PH-88 exclude them: the design's share-bar brightening (a `filter`) and the rings on rows an agent touched (a coloured beat). The neutral beat is translucent white from the scrim token (there is no ink triplet; the design's ink is near-white).
- **R-9.** The timing page's "95th-percentile frame time" is the engine's own work per frame (every render and copy of both figures), the lab's measure and PH-15's 8 ms. A frame interval can never be 8 ms at 60 Hz. The compositor's work for the pulse, the fade and the glow shows only in the frames per second.
- **R-10.** PH-15 says "otherwise half rate; otherwise still" without half rate's own condition. The page uses the rule's record (the agent form S0 report §8): a steady 30 fps with 5% or fewer gaps over 50 ms, read from the same live run.
- **R-11.** The page's gate is the Idea book's own read (the Practice Field player list), the existing allowlist check; no route was added. Its address is given to the founder alone. A listed player who found it could time their own phone, which is harmless. "Nothing else gains an effect, timer, listener or observer" is read as the hub: the page, outside the hub, uses a timeout, a one-second interval and the engine's frame subscription for its run, as the lab does.
- **R-12.** The band is no longer a positioned box (the filaments are placed against the hub's root) and clips with `overflow: clip`. At 360 the agent's enlarged drawing box reaches 1.5 px past the screen's left edge, fully masked: no paint, no scroll.
- **R-13.** PH-94 and PH-95 needed nothing here: PH-94 is the Practice Field chat's, and PH-95 accepts what is already on `main`.
- **R-14.** Deliberate obfuscation in CSS (an escape inside an identifier) is left to review, not to more patterns (§4).

**Questions:**
- **Q-1.** The side filaments need iOS 26 or later on the iPhone (CSS anchor positioning). On an older iOS the halos still beat, but no filaments are drawn. Which iOS is your phone on?
- **Q-2.** After an agent name of 11 or more wide letters, the agent's chevron falls to the next row at 1366 to 1440 px windows (the name stays whole; `main` fits it from about 1400). Keep 172 px figures at 1440, or keep that chevron beside the name, which means 164 px figures at 1440 and 172 from a 1450 window?
- **Q-3.** Half rate's condition (a steady 30 fps, 5% or fewer gaps over 50 ms) was taken from the rule's record. Confirm it?
- **Q-4.** The page's gate admits everyone on the Practice Field list. A founder-only gate would need a server answer the client does not have today, which is a server change. Keep it as it is?
- **Q-5.** The timing page holds a copy of the pulse's keyframes outside the hub, pinned equal to the hub's by a test, because nothing outside the hub may import from it. Is that within PH-88's "one named hub file"?
- **Q-6.** The light runs 2 s down each filament at every length. The design scales its run with the filament's length (about 1.7 s on a phone screen), which would need a measurement PH-88 rules out. Keep 2 s?
- **Q-7.** PH-83 keeps the smoke branch "because its Preview carries the allowlist". Today it carries only the founder list (`MANDATE_FOUNDER_UIDS`, scoped to that branch); the Practice Field player list is Production only. So on the smoke preview the timing page is closed to you and the hub draws no band (§5).
  - Add `PRACTICE_FIELD_PLAYER_UIDS` to Preview, scoped to `claude/portfolio-hub-s3-smoke`, and redeploy?
  - Or time the phone on production after the merge?
  - Related, seen in the same listing: `MANDATE_FOUNDER_UIDS` is listed only for that Preview, not for Production. If that is not intended, the founder's own endpoint in Production admits no one.

**Pictures** (in `C:/Users/fashr/Documents/claude-reports/`, each beside `main`'s): `20261202_pulse_band-390-diversifier.png`, `…band-1440-diversifier.png`, `…band-390-fundamental-investor.png`, `…band-390-diversifier-midbeat.png` and `…strip-375-review.png` (each with `_main`), plus the timing page's two. They are not committed.

---

## Summary for the direction chat

> **The pulse slice: done, on a draft PR on Hold.** Branch `claude/portfolio-hub-the-pulse`, code frozen at `843ca293`.
> - **The band:** on phones, tablets and narrow windows each half is centred, and both chevrons always show. The figures are 116 px on a phone (76 under 360) and 172 px on a wide desktop. On a desktop narrower than a 1410 px window (sidebar open) they are the largest size that keeps names whole, never under today's 144 (ST-4). The agent's form now fills its box as fully as the archetype's: within 4% of each archetype, measured. Heights: 320 216 px, 390 256, 834 256, 1440 210.
> - **The pulse:** the design's two side filaments, a neutral beat from both agents every 10 s (fainter outside market hours) and a halo behind each figure. No colour. None under reduced motion. It holds behind any sheet and the deploy ceremony. The hub's motion guard allows exactly `BandPulse.jsx` and its two keyframes (opacity and transform only) and fails every other motion it was tried with: 44 planted evasions.
> - **The timing page:** `/?hubBandTiming=1`, for listed players. Sixty seconds on your phone gives the frames per second, the 95th-percentile frame time and PH-15's verdict. The verdict becomes one line, `BAND_ARCHETYPE_PHONE` (now `'still'`). **On the smoke preview it is closed to you today,** and so is the band: that Preview has no Practice Field player list, only the founder list. Your call (Q-7): add the list to Preview for the smoke branch and redeploy, or time the phone on production after the merge.
> - **Also:** "Fundamental Investor" at 18 px on the desktop, so no catalogue name breaks; the "Needs you" strip's actions on their own row below 390. Amendment H committed. **Fix 7 not built: Practice Field B7 is not on `main` (ST-2).**
> - **Checks:** full Linux suite 41,382 rows, **0 failed**; the same with the switch rolled back, 0 failed; `test:rules` 889 of 889; `lint:gate` 0; the way back **64 of 64** byte-identical; planted bugs **101 of 101** killed.
> - **The review:** two lenses and a refuter. Four important defects fixed: a timing page that admitted no one, a motion guard wider than PH-88, desktop names squeezed by the 172 px step, and a verdict possible with one figure drawn. One finding refuted. The way-back check also caught test strings minting Tailwind CSS, now fixed.
> - **Seven questions** (§8). First: the side filaments need iOS 26 or later on your iPhone. Which iOS is it on?
> - **The smoke branch** `claude/portfolio-hub-s3-smoke` is this branch's head. Its preview link and the timing page's address are in the PR's description.
