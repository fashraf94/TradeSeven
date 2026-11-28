# Portfolio hub, slice 2 — the two-agent band and the split bar (build report)

**Date:** 28 Nov 2026 · **Branch:** `claude/portfolio-hub-s2-band-and-split` (built in the session worktree branch `claude/portfolio-hub-s2-band-split-1de339`, pushed under the prompt's name) · **Base:** `origin/main` `0c6dd114` (fetched again at the end: `main` had not moved). · **Spec:** `docs/specs/20261126_COMMAND_CENTER_PORTFOLIO_HUB_BUILD_SPEC_V1.md` (§4 slice 2, §5) and its Amendment C (PH-35 to PH-42), committed here character for character with its `docs/README.md` row. · **The switch ships off.** Draft PR; not merged; CI not watched. · **Pictures:** `docs/audits/20261128_PORTFOLIO_HUB_SLICE2_PICTURES/`.

| Question | Answer |
|---|---|
| What does a book owner see with the switch on? | **The two-agent band** where today's hero was: their agent at the left (its figure, its name, its desk's line), the archetype the book runs under at the right (its figure in its armor, its name, its desk's line), and **the split bar** under them (between them on the desktop). Under the band, slice 3's four tabs and the Overview. On the desktop the band runs across the hub and the Deploy card sits beside the tabs and panel. |
| What does everyone else see? | **Today's hub, unchanged.** With the switch off the switch-off build is byte-identical to `main` in all 64 non-map files (§3.3). With the switch on, a player with no book gets today's hero. |
| Are the rules kept? | No flag file, no fenced file, no server change, no Firestore, model or EODHD call. No hub file gained an effect, timer, listener or observer; no CSS motion; no pulse. `IdeaBookScreen.jsx` is not touched. No guard exception. |
| Review | Three lenses (the switch-off guarantee and conformance, the switch-on wiring and lifecycle, a 91-mutant battery), then a refuter on every finding (§6). No major finding. Of 16 findings the refuter CONFIRMED 15 and REFUTED 1. Seven are fixed, each with a row; the rest are readings or questions. The two fixes it found unguarded now have rows that a planted defect fails. |
| Anything for you? | **Seven questions (§7.2).** None blocks the walk. The 320 px height (Q-2), "in use" (Q-3) and the hold's percentage (Q-7) are the ones the founder will see. |

## 1. In plain terms

With the switch on (it ships off), a player with an idea book sees **the two-agent band** at the top of the Command Center, where today's Shadow hero was:

- **At the left, their own agent:** its live figure, its name ("Atlas"), "your research partner", and a status line that is that desk's own line from the book ("held 6"). A player whose agent has no usable name sees "Your agent".
- **At the right, the archetype the book runs under:** its figure in its armor, its name ("Trend Follower", from the book, never the agent's battle archetype), "runs your short slot" (read aloud for a two-word name on the phone, where there is no room to draw it), and that desk's own line ("held 2"). With no name it reads "Your archetype". On a phone this figure is a still, so the phone draws one live figure, as today.
- **The split bar** under the two halves (between them on the desktop): three segments, the agent's desk, cash and the archetype's desk, each as wide as its share of the book, each desk filled to how much of it is in use. Under them, the server's own words: "Atlas’s desk 70%" and "71% in use", "Cash 10%", "Trend Follower’s desk 20%" and "124% in use". A desk above 100% shows a full bar that stops at its segment's edge.
- **Nothing in the band is a button yet.** The agent's and the archetype's sheets come in slice 4.
- **No "Shadow" anywhere in the band**: not in a word, a region's name or a figure's screen-reader name.
- Under the band: the four tabs and the Overview, as slice 3 built them. On the desktop the band runs across the whole hub and the Deploy card sits beside the tabs and panel under it. At the stacked width the Deploy card keeps its place above the tabs.
- The agent's figure is the same figure as today's hero: when the book arrives (after today's hub has drawn for a moment, PH-9), the figure stays and only the words and the layout around it change.
- Behind the phone's armory sheet, the desktop's armory dialog and the deploy ceremony, both figures pause.

A player with no book, a read that has not answered, or a failed first read sees today's hub, unchanged.

## 2. What changed, by file

### 2.1 Source

Every switch read is the literal ternary `COMMAND_CENTER_PORTFOLIO_HUB_ENABLED && use(HubBookReadContext)?.layout === HUB_LAYOUTS.BOOK ? book : today`, so with the switch off each folds to today's. No prop, key or parameter was added to an existing element outside such a site; the new modules' top-level tables carry `/* @__PURE__ */`.

| File | Change |
|---|---|
| `src/components/CommandCenter/hub/bandModel.js` (new, pure; imports only `./composition` and `./hubCopy`) | The band's data from the view and the hub's agent read: the agent's name by the server's own `plainGivenName` rule (`bandAgentName`, :31; 20 code points, no format or invisible-only text), the archetype from `view.archetype` (:50), each desk's status line matched by desk id (:59, :62), the split by `key` with a part missing or unreadable as no split (:83), the region and figure labels (:109, :115), the three shapes and their sizes (:120 to :159). |
| `src/components/CommandCenter/BookBand.jsx` (new) | The band's parts: the style helpers for the section, the box, the row and the figure cell (:47 to :72), the off-screen live region (`BandLive`, :77), the two-line names (`BandName`, :91), the status lines (`BandStatus`, :115), the archetype's figure (`BandArchetypeFigure`, :137: a still until its form reports live, an empty box for no code or a code the form does not know), the split bar (`BandBar`, :172), and the two pieces the stage draws (`BandAgentText`, :214; `BandRest`, :223, which ends with the live region). |
| `src/components/CommandCenter/ShadowStage.jsx` | 15 switch reads (the bundle row counts them). Wide stage: the region's name (:163), the section's style (:165), today's name line not drawn (:171), the row and the figure cell (:178, :179), the agent figure's size (:181), today's status line moved into the band (:185, :189). Phone armory stage: the region's name (:307), the section's style (:311), the hero box's layout and size (:319, :320, :324), the name block (:327) and the band's rest in place of the three summary lines (:346). |
| `src/components/CommandCenter/HubAgentForm.jsx` | One switch read (:92): in the book layout the figure's label is the band's (`bandAgentFigureLabel`, the hub's own agent's name, no "Shadow"). |
| `src/components/CommandCenter/CommandCenterHub.jsx` | The phone's `selectedArea` book site removed (:488, §6.5: it only served the hero); the wide one kept (:659 to :669, review S2G-1: it also clears today's connector the moment the band arrives). 16 switch reads become 15. Slice 3's pause behind the phone's armory sheet (:492) is unchanged: the band's two figures are inside the stage it pauses (PH-40). Comments updated. |
| `src/components/CommandCenter/BookLayout.jsx` | The desktop and tablet book grids: the band across the hub, then the panel beside Deploy (`'"stage stage" "panel side"'`, :241, :249; 28 px between the panel and the 360 px card, an 18 px step under the band). The stacked grid is unchanged (PH-36). |
| `src/components/CommandCenter/hub/hubCopy.js` | `PORTFOLIO_HUB_COPY.band` (:736): the region label, the two fallbacks (and the archetype's mid-sentence form), the two roles, the two figure labels, "in use". |

### 2.2 Tests and guard lists

| File | Change |
|---|---|
| `CommandCenterHub.bookBand.jsdom.test.jsx` (new) | The band's rows (tests 1 to 6 and 10 of the prompt, and the review's): the halves and their order at five sites, the grid areas, the hub's agent's name over the view's, the roles, the fallbacks, the split bar's cases, not controls (with a React handler scan and its planted control), no "Shadow" over seven scenes, the one live region (off screen, last), the pause behind the armory, reduced motion, the same figure across the book's arrival, no book, the connector. |
| `CommandCenterHub.bookCeremony.jsdom.test.jsx` (new) | Both band figures pause behind the deploy ceremony and run again after it, phone and desktop, inside App's deploy provider with a real hold (review S2T). |
| `hub/bandModel.test.js` (new) | The model's rows, including agreement with the server's `plainGivenName` over 31 names. |
| `CommandCenterHub.bookLayout.jsdom.test.jsx` | Slice 3's rows that pinned the hero moved to the band: the hero's three summaries are gone; the "Shadow" inventory keeps the Deploy card's, the armory dialog's and the Huddle sheet's strings and drops the hero's three; the grid templates and gaps. |
| `CommandCenterHub.bookLayoutHuddle.jsdom.test.jsx` | The Huddle chip sits after the band, outside it, once (PH-32). |
| `hubCopy.guard.test.js` | The `band` key; its strings exactly; the agent's role equal to today's `HUB_COPY.shadow.role`; PH-4 with a real name. |
| `portfolioHub.flagOffBundle.test.js` | Site counts (ShadowStage 15, the hub 15, HubAgentForm 1); `BookBand` and `bandModel` in the modules list; nothing in the switch-off bundle imports either. |
| `hub/s4Modules.purity.guard.test.js`, `src/theme/tokens.guard.test.js`, `motion.guard.test.js`, both baselines, `AgentForm.s1.jsdom.test.jsx` | The two new files on the purity list (bandModel), the token and motion lists and baselines (0 each), and the AgentForm drawers census (BookBand, 0 framing asks). |

## 3. Tests and checks

All at the code head `dc92b8de`. The commits after it add only this report, its pictures and its `docs/README.md` row; `docs/` is outside Tailwind's sources (`@source not "../docs"`), so they cannot change the build.

### 3.1 Red first

The prompt's rows were written before the source: run against `main`'s source with the branch's tests (a snapshot tree), **85 rows failed in 9 files, and `bandModel.test.js` could not load** (its module did not exist). Four band rows passed on `main`, each as it should: the two no-book rows (they assert today's hero), the planted-scan control (it plants its own "Shadow"), and the missing-part row (it asserts no bar). The review's later rows were each proved by a planted defect instead (§6).

### 3.2 The suites

| Check | Where | Result |
|---|---|---|
| Full suite (`vitest run --maxWorkers=8`, `TZ=UTC`, under `flock /tmp/pd-suite.lock`) | WSL Ubuntu, a worktree of `~/pd-ci` at `dc92b8de`, lockfile `6d01297094c2`, Node 20.20.2 | **exit 0**: 1,714 files passed, 14 skipped (1,728); 40,165 rows passed, 0 failed, 203 skipped (40,368); 6 min 5 s. No flake. (The same suite at `1f637edf`, before the refuter's two rows: exit 0, 40,160 passed.) |
| `npm run lint:gate` | WSL, same tree | **exit 0** |
| `npm run test:rules` (Firestore emulator) | WSL, same tree, JDK 21 | **exit 0**: 48 files, 889 rows |
| The slice's 13 test files | Windows, the worktree (CRLF) | **exit 0**: 1,145 rows |

### 3.3 The switch off: the build against `main`

One LF tree: `main` (`0c6dd114`) extracted and built, then the head (`1f637edf`, and again `dc92b8de`) extracted over it (the branch only adds and modifies files, so the tree is exactly the head's) and built again, so both builds see the same paths. Every build exits 0; 125 files each; **of the 64 non-map files, 0 differ**, at both heads. One source map differs (`assets/CommandCenterHub-rfjZHMm9.js.map`, the sources it names). No band marker is in the switch-off build.

### 3.4 The switch on

The code head plus the flip's edits (§3.5; `95c92ec9` on `dc92b8de`) built with the switch on: exit 0, and the band is in its `CommandCenterHub` chunk (`data-hub-band-name`, `data-hub-band-bar`, `data-hub-band-figure`, `data-hub-band-live`, "in its armor", "runs your short slot").

### 3.5 The smoke branch

`claude/portfolio-hub-s3-smoke` (the name PH-42 keeps) is this head plus the flip's four edits and the docstring line, composed by git plumbing: `src/config/commandCenterPortfolioFlags.js` (the literal and the docstring line), `commandCenterPortfolioFlags.test.js` (the value row, the guard row turned around), `src/config/flagPinGuard.test.js` (the `DARK_BY_DESIGN` entry removed); 3 files, +4 −6, the same edits as the previous smoke. No PR; never merged. The pushed smoke commit sits on this branch's last commit (this report); its sha and the Vercel preview's address are in the PR description. The preview admits no player to the book until Preview has the allowlists (Q-5).

## 4. Heights and the first screen

Measured in headless Edge (d3d11) on a Vite harness of the head's source with the switch on, the server's own view of the B5 scenes, the app's fonts loaded (JetBrains Mono for the bar's labels, confirmed by CDP; body text in the app's stack, which draws Segoe UI here since Inter is not installed). Pictures for every row are in `docs/audits/20261128_PORTFOLIO_HUB_SLICE2_PICTURES/`, with `measures.json`.

| Viewport | Composition (hub width) | Band height | Design | Bar | Notes |
|---|---|---|---|---|---|
| 320 | phone (320) | **154** | 147 | 51 | "Trend Follower’s desk 20%" wraps in its 126 px column, so the bar is 51, not 44 (Q-2) |
| 360 | phone (360) | 178 | — | 44 | "your research partner" wraps to a third line in its 66 px column |
| 375 | phone (375) | 171 | — | 44 | |
| 390 | phone (390) | **171** | 171 | 44 | as designed |
| 834 | stacked (613) | 171 | — | 44 | the Deploy card at y 272, the tabs at y 547, **the book line starts at y 607.6** (PH-36) |
| 1300 | tablet (1079) | 171 | — | 44 | |
| 1440 | desktop (1219) | 158 | — | 44 | the band across 1,163 px; the tabs at y 257, the book line at y 318 |

The longest names (B5's `WARRENBUFFETTWANNABE`, "Fundamental Investor", "Capital Preserver") wrap, never cut: 187 at 320, 201 at 390, 175 at 1440. At every width and scene (the full book and the entering slot): no horizontal overflow, nothing past the right edge, no text outside the band, no clipped text, the two names never meet, the bar's labels never overlap, no page error.

**The first phone screen at 390** (the strip's top at 716): the band, the split bar, the tab row, the book line, "Needs you" and the desk rows are whole; the positions table starts at 586 and is cut by the strip. **At 320** (the strip at 440): the band, the bar, the tab row and the book line are whole; "Needs you" starts at 391 and is cut by the strip.

## 5. What the design draws that has no built source, left out (PH-41)

The design of record's final band is `Band6` (`ccp6-parts.jsx`) in the `Phone6` and `Desktop6` frames (`ccp6-screens.jsx`). Each part below is drawn there and not here.

| The design draws | Why it is not drawn | What the band draws instead |
|---|---|---|
| The pulse: the two side filaments (`Rails`), the beats and their colours, the replay control | PH-3: no pulse in this build. The design's pulse needs timers, observers and animation, which the hub's guards forbid | Nothing |
| A halo behind each figure (`data-pl="halo"`), lit by the pulse or by the still version's `hold` | Part of the pulse and its still state (PH-3) | Nothing. The band's own light is the design's two radial washes, teal at the left and gold at the right |
| A chevron beside a name (at 390 with a two-word archetype name, and on the desktop) | It marks a tap target. The figures open sheets only in slice 4 (PH-37) | Nothing |
| Each half as a button ("… Open"), and the bar as a button ("Open the split") | PH-37, PH-39: not controls in this slice | Plain text and figures. Nothing in the band is focusable |
| The split sheet and its three presets | PH-11, PH-39 | Nothing |
| "all in use" in place of the percent at 100% or more | A switch the hub would compute at 100% (PH-39, PH-41) | The server's percent as given, for example "124% in use", with a full bar |
| The status words "2 ideas running · 2 being worked" and "3 setups running" (and the spec's "{n} ideas running · {m} entering", "Day {d} of {n}") | They would be counted in the hub. The prompt's §6.1 rules the desk's own strip text instead | Each desk's own strip text from the view, matched by its desk id ("held 6", "admitted XOM, CVX · passed on 2 drafts"); nothing on a day the strip has no line for that desk |
| The bar's bare names ("Atlas 70%", "Trend Follower 20%") | Every word in the bar is the server's (PH-39), and the server names the parts as desks | "Atlas’s desk 70%", "Trend Follower’s desk 20%", "Cash 10%" |
| The names stepping down together when either would not fit (a `ResizeObserver` and a layout effect measure them) | The hub may hold no observer or effect, and the guard allows no exception (ST-5) | One size per shape (16 px at 390, 13.5 px at 320, 22 px on the desktop). A name too long for its column wraps, never cut |
| The header's day and "Market open" / "After hours" eyebrow (PH-16) | Spec §4 places it in no slice; slice 2's list does not name it (R-11, Q-1) | Today's header |

## 6. The review (BUILD_RULES §2)

The branch diff (without this report and its pictures) is 22 files and about 1,700 lines, over the review threshold. Three lenses ran at `07e29ae6`, each on its own `git archive` snapshot under the session scratchpad, read-only on git and on the worktree; the mutating lens ran last, on its own tree. Then a refuter took every finding and every disposition, on its own snapshot of `1f637edf`, and tried to refute each with a repro.

- **S2G, the switch-off guarantee, the guards and conformance.** Folded the base and the head to their switch-off text, planted four guard breaks (all caught), scanned 7 scenes × 5 sites for §5's barred words and "Shadow" (35/35 clean), and checked every PH ruling.
- **S2W, switch-on wiring and lifecycle.** In jsdom and headless Edge: the same figure across the book's arrival, departure and return; the pause behind the armory and the ceremony; one live region; no control; layout from 320 to 1440.
- **S2T, the mutant battery.** 91 mutants over the seven changed source files: 76 killed, 15 survived, 0 broken; every kill was an assertion failure in a named row. 14 survivors got rows, and each was planted again at `1f637edf` and killed. One (S09) is equivalent.
- **The refuter.** Of the 16 distinct lens findings it **CONFIRMED 15 and REFUTED 1** (S2W-1). Two dispositions **FAILED**: two fixes had no guard that could fail (S2W-3's percentage, S2W-6 at the tablet and stacked widths). Both now have rows, each planted and killed at `dc92b8de`. It corrected one reading's wording (S2W-3's region replacement) and could not refute S09's equivalence.

### 6.1 Every finding, and what happened to it

| Id | Severity | Finding | Disposition | Refuter |
|---|---|---|---|---|
| S2G-1 = S2W-4 | minor | Today's dotted connector stayed in the band after the book arrived: the wide `selectedArea` null site had gone with the hero's | **Fixed.** The wide site is restored (`CommandCenterHub.jsx:669`). Rows: the connector leaves in the same render the band arrives, at desktop, tablet and stacked, with a rect stub | CONFIRMED, but narrower than stated: one stale frame, clipped by the band's `overflow: hidden`, cleared by the stage's resize. HOLDS: the plant fails the row at three sites |
| S2G-2 | minor | The bundle row missed a band export used outside a switch site | **Fixed.** Nothing in the switch-off bundle imports `BookBand` or `bandModel` | CONFIRMED. HOLDS: a planted `data-x={bandSizesOf(…)}` fails only the new row |
| S2G-3 | minor | "in use" is the hub's word beside the server's percent (PH-39) | Question Q-3 (R-3) | CONFIRMED. HOLDS. The conflict sits inside the spec: §5's table calls "83% in use" the server's text, but the view's `use` is only `{pct, bar}` |
| S2G-4 | minor | The band's agent name and the desks' names come from two sources (BUILD_RULES §9) | Question Q-4 | CONFIRMED (loading and error reads keep "Your agent" beside "Atlas’s desk"). HOLDS: binding them needs a server field |
| S2G-5 = S2W-2 | minor | 154 px at 320 against the design's 147 | Question Q-2, with the numbers (§4) | CONFIRMED. HOLDS |
| S2G-6 | minor | Today's status words sit off screen inside the band | Reading R-9 | CONFIRMED. HOLDS. It adds that in the book layout no hold percentage is drawn anywhere (the hub spec's §5.5 wants it visible): Q-7 |
| S2G-7 | minor | The header, the phone timing and the report's contents have no home | R-11, R-13, this report | CONFIRMED. HOLDS |
| S2G-8 | nit | The status lines are strip text, not §5's short-slot state | Reading R-2; question Q-6 | CONFIRMED. HOLDS: the prompt's line and §5's table conflict, so the conflict is a question |
| S2G-9 | nit | `band.agentRole` duplicated `HUB_COPY.shadow.role` | **Fixed.** The copy guard pins the two equal | CONFIRMED. HOLDS: changing today's role alone fails the equality row |
| S2G-10 | nit | The region label's fallbacks kept their capital mid-sentence | **Fixed.** `archetypeFallbackMid` | CONFIRMED. HOLDS: planting the capital back kills three rows |
| S2G-11 | nit | `BookBand.jsx` exports style helpers from a component file: 4 `react-refresh/only-export-components` errors under `eslint .` | Not changed. `lint:gate`, the gate CI runs, passes | CONFIRMED. HOLDS: `ShadowStage.jsx` and `main`'s `BookLayout.jsx` already error the same way |
| S2G-12 | nit | On the desktop the Deploy card sits beside the tab row; Desktop6 draws the tab row full width | PH-35's letter; for the walk | CONFIRMED. HOLDS |
| S2W-1 | minor | The band works only while both agent-form flags are on, and nothing pins that | Was: carried to the flip | **REFUTED.** The band suite reads the real flag modules, so a rollback already reddens it: with `AGENT_FORM_ARMORY_ENABLED` false, 38 band rows fail; with `AGENT_FORM_HUB_ENABLED` false, 27 (refuter's repro, run again by the builder). Nothing is carried |
| S2W-3 | nit | (a) The hold's percentage drew inside the off-screen live region; (b) the region's element is replaced when the book arrives | (a) **Fixed.** The band's status line gets no `holdPhase` or `progress`. (b) Reading R-9 | (a) CONFIRMED. **FAILED: no guard.** Planting it back passed every book suite. Now a connected row holds the deploy halfway on phone and desktop and finds the phase and no percentage; the plant kills it. (b) CONFIRMED. HOLDS as a reading, but the region is replaced at **every** change of layout, not once per page load; R-9 now says so |
| S2W-5 | nit | The not-controls row's `[onclick]` cannot see React's handlers | **Fixed.** A `__reactProps$` handler scan, plus a row that proves it sees a planted handler | CONFIRMED. HOLDS: a planted `onClick` on the bar fails all five sites |
| S2W-6 | nit | The off-screen live region came before the names in reading order | **Fixed.** `BandLive` is the band's last part, asserted by the live-region row | CONFIRMED. **FAILED: partial guard.** The row ran on phone and desktop only, so the tablet and stacked branch could regress. It now runs at all five sites; that plant kills the tablet and stacked rows |
| S2T (14) | — | Survivors M13b, M14, M14b, M14c, M21, B11, B12b, B15, B22, B22b, B23, B24, B28, S08b | **Rows**, each planted again and killed (S08b by the new `CommandCenterHub.bookCeremony.jsdom.test.jsx`) | HOLDS: all 14 killed again |
| S09 | — | The phone armory scope's `open` book site, reverted to today's | Equivalent while the render-time close of the archetype sheet in the book layout stands (`CommandCenterHub.jsx:453`) | Equivalence **not refuted**. The state is reachable, but React throws that render pass away before any child draws the armory open. Removing :453 alone, or with S09, is killed by an existing row |

**Outside the slice (nothing fixed):** when the book's arrival closes the phone armory in the hero's box, focus falls to `BODY`. `main` does the same (S2W, run on the base).

### 6.2 What the lenses checked and found sound

- The switch sites: ShadowStage 15, the hub 15, HubAgentForm 1, each a literal ternary. With the switch off the base and the head fold to the same text, apart from comments, imports and wrappers that compile the same. No default changed and no prop was added outside a site.
- The same figure: the same `[data-hub-agent-form]` node, the same WebGL canvas and the same stage section across arrive, leave and return at 390, 320, 834, 1100 and 1440. The refuter confirmed it with the real AgentForm at 320, 390 and the desktop.
- The pause: behind the phone's armory sheet the engine reports both views paused and draws one; the desktop does the same behind the armory dialog; both pause behind the deploy ceremony.
- One `aria-live` region in the whole page at every composition; no control, `tabindex`, link or React handler in the band; no "Shadow" in any reachable state.
- No hub file reads the window or holds a measure, timer, effect, listener or observer; the only global read is `hasWebGL()`, as `HubAgentForm` already makes.
- The guard lists (token, motion, both baselines, purity, the bundle's modules, the AgentForm drawers census) carry both new files; no guard was loosened and no exception was added.

## 7. Readings and questions

### 7.1 Readings: how I read the letter where it left room (each stands unless you object)

- **R-1 The same element.** The band is drawn inside today's stage (`ShadowStage` on the wide sites, `PhoneArmoryStage` on the phone). So the agent's figure, today's `HubAgentForm`, keeps its place in the tree and never remounts when the book arrives, leaves or returns. Only its size, its label and the words around it change (PH-9's one switch per page load). This holds at the phone, desktop, tablet and stacked widths: in jsdom it is the same probe instance, and in headless Edge the same node and the same WebGL canvas.
- **R-2 The status lines are the desk's own strip text.** Each half's status is the view's strip line whose `desk` is that half's desk id (`shadow` for the agent, `archetype` for the archetype), as §6.1 rules. A desk with no line today draws an empty line that keeps its height.
  - This is not spec §5's short-slot state ("Day d of n", "{n} names entering"). The view carries only `state` and a numeric `day`, so that line would have to be counted in the hub (PH-41). Question Q-6.
  - Three effects for the walk: a new book's archetype half has no status; the "failed" scene reads the server's fragment "could not complete today's check; nothing changed."; and the statuses repeat the desk rows just below them.
- **R-3 "in use".** Under each desk, the bar's second line is the server's `use.pct` followed by "in use", a hub string (`PORTFOLIO_HUB_COPY.band.inUse`). PH-39 says every word and figure is the server's. The view's `use` carries no label, and PH-2 names the value "In use". Question Q-3.
- **R-4 No amounts.** §6.2 says to use the `short` amounts where the design does. The design's band and bar draw no dollar amounts, so none is drawn.
- **R-5 The server's part names.** The bar names the parts as the server does ("Atlas’s desk 70%"), not by the design's bare names ("Atlas 70%"), because every word in the bar is the server's (PH-39).
- **R-6 Tablet and stacked take the phone's shape.** The band has three shapes: the desktop's (120 px figures, the bar between the halves), the phone's at 390 (76 px figures), and the phone's under 360 (52 px figures). The wide site's tablet and stacked compositions take the 390 shape, with the bar under the halves, since the design draws no band at those widths.
- **R-7 The archetype figure's empty box.** With no archetype, or one whose code the agent form does not know, the archetype's figure box keeps its size and draws nothing, because no figure has a source. The name reads "Your archetype".
- **R-8 The desktop armory pause.** PH-40 names the phone's armory sheet. On the desktop, today's hero already pauses behind the armory dialog, and the band's two figures pause there too, so the rule reads the same at every width. Both figures also pause behind the deploy ceremony, as today's hero does (R-S7-5).
- **R-9 The live region.** Today's status line is the hub's one `aria-live` region; it carries the hold's phases and the deploy's words.
  - In the book layout it stays, off screen, as the band's last part, so a screen reader meets both names, both desks' lines and the bar first (review S2W-6).
  - It carries no hold percentage (review S2W-3). The hold control draws its own fill, and the book layout draws the percentage nowhere: question Q-7.
  - Its element is replaced at each change of layout (today to book, and back), because it moves under the band. A phase change in that same commit would not be announced. One element kept across both layouts would need one tree position in both, and today's line sits first in the figure cell, where "last in the band" rules it out.
- **R-10 A two-word name off the desktop.** At 390 and 320 a two-word name takes both lines (the design's "Trend / Follower"). Its role ("runs your short slot") is read aloud but not drawn, as the design draws no role there.
- **R-11 The header is not built.** §6.3 builds the header only if spec §4 places PH-16 in slice 2. §4's slice 2 list does not name it, and no other slice does either. Today's header stays. Question Q-1.
- **R-12 The agent-form flags.** The band is drawn by the armored hero's stages, so it needs `AGENT_FORM_HUB_ENABLED` and `AGENT_FORM_ARMORY_ENABLED`, both true on `main`. Nothing new pins that: the band suite reads the real flag modules. A rollback of either flag fails it (38 rows for the armory flag, 27 for the hub form flag), so the rollback PR would see it (review S2W-1, refuted).
- **R-13 The phone timing measure** in spec §4 slice 2 ("two live figures on the founder's phone") is not done. The prompt does not ask for it, and the phone draws one live figure, since the archetype is a still (PH-15).
- **R-14 The Tailwind trap.** Tailwind v4 scans every file in the project, tests included. A utility-like word in a test comment therefore mints CSS, which changes the switch-off build's CSS hash and every chunk that names it. The build comparison caught one: "flex-grow" in a comment changed 117 files. The comment was reworded, and the comparison went back to 0 non-map files changed. It was run again at the final head (§3.3).
- **R-15 The branch name.** The worktree's local branch is `claude/portfolio-hub-s2-band-split-1de339`. It is pushed as `claude/portfolio-hub-s2-band-and-split`, the prompt's name.

### 7.2 Questions for the direction chat

- **Q-1 PH-16's owner.** No §4 slice holds the header's date and market state. Which slice builds them?
- **Q-2 The 320 height and the bar's names.** The band is 154 px at 320 against the design's 147, because the server's "Trend Follower’s desk 20%" wraps in its column. At 390 it is 171, as designed. Reaching 147 means cutting the server's text or drawing the design's bare names. Keep the server's text at 154?
- **Q-3 "in use".** Keep the hub's "in use" after the server's percent, or draw the percent alone? The spec's own §5 table calls "Atlas 70% · 83% in use" the server's text.
- **Q-4 Two sources for the agent's name.** The band names the hub's own agent (PH-38), while the bar and the desk rows name the server's desks ("Atlas’s desk"). After a rename, or while the agent read is slow or fails, the two disagree: "Orion" over "Atlas’s desk", or "Your agent" beside "Atlas’s desk". Binding them needs a field in the view, which is a server change. Accept this, or add the field in a later slice?
- **Q-5 Preview's allowlists.** `PRACTICE_FIELD_PLAYER_UIDS` and `COCKPIT_ALLOWLIST_UIDS` are set for Production only, so the smoke preview admits no player to the book. Set them for the smoke branch's Preview, or smoke on a local build?
- **Q-6 The status lines.** The prompt's §6.1 rules each desk's strip text; spec §5's table rules the short slot's state from the view's short group. I built the prompt's. Keep it, or move to §5's state in a later slice, once the view carries the words?
- **Q-7 The hold's percentage in the book layout.** Today the hold's percentage sits, visible, beside the hero's status line (the Command Center hub spec's §5.5, as `HUB_COPY.shadow.holdPercent` cites it). In the book layout that line is off screen, so only the hold control's own fill shows the charge. Is the fill enough, or should the band draw the percentage somewhere visible?

## 8. A summary to paste into the direction chat

> **Portfolio hub slice 2 (the two-agent band and the split bar): built, dark, draft PR on Hold.**
> - **What:** in the book layout the design's two-agent band replaces today's hero at every width. The agent sits at the left (the hub's own agent's name, today's figure, the same element), the archetype at the right (the view's `archetype.name`, its figure in its armor, a still on the phone), and each desk's own strip line sits under its name. The split bar draws from the view's `split` by key: share widths, use fills, the server's words. The desktop grid is the design's: the band across the hub, then the panel beside Deploy. Nothing in the band is a control, and no "Shadow" appears in it.
> - **Switch off:** byte-identical to `main` in all 64 non-map files. With the switch on, a player with no book keeps today's hero.
> - **Checks at the code head `dc92b8de`:** Linux suite 40,165 passed, 0 failed (exit 0); lint:gate 0; test:rules 889/889; the switch-on build carries the band.
> - **Review:** three lenses (switch-off and conformance; wiring and lifecycle; 91 mutants, 76 killed), then a refuter: 15 CONFIRMED, 1 REFUTED, no major. Seven fixes, each with a row; 14 of the 15 mutant survivors have rows, and the fifteenth (S09) is equivalent.
> - **Heights:** 171 at 390 (design 171), **154 at 320 (design 147)**, 158 on the desktop. At 834 the book line starts at y 608. Nothing is cut or overflows. The first phone screen at 390 shows the band, the bar, the tabs, the book line, Needs you and the desk rows.
> - **Questions (§7.2):** Q-1 which slice owns the header (PH-16); Q-2 the 154 at 320 (the server's "Trend Follower’s desk 20%" wraps); Q-3 the hub's "in use" after the server's percent; Q-4 two sources for the agent's name; Q-5 Preview lacks `PRACTICE_FIELD_PLAYER_UIDS` and `COCKPIT_ALLOWLIST_UIDS`, so the smoke preview shows today's hub; Q-6 strip text versus §5's short-slot state; Q-7 no visible hold percentage in the book layout.
> - **Smoke:** `claude/portfolio-hub-s3-smoke` (head + the flip's edits; no PR); its preview address is in the PR description.
