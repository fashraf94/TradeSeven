# Portfolio hub, slice 5 — the Setups tab and the header (build report)

**Date:** 28 Nov 2026 · **Branch:** `claude/portfolio-hub-s5-setups` (built in the session worktree branch `claude/portfolio-hub-s5-setups-b68d59`, pushed under the prompt's name) · **Base:** `origin/main` `c938b0af` (PR #1130, slice 2, merged). `git fetch origin` was the first step, and again before the final checks: `main` had not moved, and slice 4 had not landed. · **Code head:** `00f526f3` (the commits after it add only this report, its pictures and its `docs/README.md` row). · **Spec:** `docs/specs/20261126_COMMAND_CENTER_PORTFOLIO_HUB_BUILD_SPEC_V1.md` (§4 slice 5, §5, PH-7, PH-11, PH-16), Amendments A to C, and Amendment D's PH-45 and PH-49 as the prompt quotes them (Amendment D itself is slice 4's to commit). · **The switch ships off.** Draft PR on Hold; not merged; CI not watched. · **Pictures:** `docs/audits/20261128_PORTFOLIO_HUB_SLICE5_PICTURES/`.

**Stops: none fired.** ST-1: PR #1130 is on `main` (`c938b0af`). ST-2: nothing needed a server field. ST-3: the switch-off build is byte-identical to `main` in every non-map file (§3.3). ST-4: no guard was loosened and no exception added; the one guard the first header design tripped (one `onOpenMenu=` in the hub file) was met by a different design (R-4).

**Three questions for the founder lead the report (§7.2).** Q-1 and Q-3 each touch a sentence of the prompt read as written: Q-1 the barred-word test against the desk's own words, Q-3 the "no second copy" rule against the idea card. Q-2 is the header check "on one line", which fails on a phone, as today's header already does.

| Question | Answer |
|---|---|
| What does a book owner see on Setups? | **The archetype desk's own page:** the heading line "Trend Follower’s desk: what it holds, what it wrote and what it considered.", "Runs your short slot · Trend Follower", the short slot's idea (its names, day and call in the view's words; an open slot as the built sentence), then the desk's note with its date and its drafts with their outcomes and reasons. No "Change", tests, "Up next", strategy cards or checks, and nothing on it is a control. |
| And in the header? | **Today's date, then the market state** where the account's name was: "Saturday, November 28 · Market closed". "Market open", "After hours" or "Market closed", from the hub's one render-time `getMarketState()` read (the games' own). No tick. |
| What does everyone else see? | **Today's hub and today's header, unchanged.** With the switch off, the build is byte-identical to `main` in all 64 non-map files. With the switch on, a player with no book keeps today's header, name and all. |
| Are the rules kept? | No flag file, no fenced file, no server change, no Firestore, model or EODHD call. No hub file gained an effect, timer, listener or observer; no CSS motion. `IdeaBookScreen.jsx` gained one switch-folded option through `ideaBookPartsOptions`, and nothing else. |
| Review | Three lenses (switch-off and conformance; wiring, lifecycle and accessibility; an 85-mutant battery), then a refuter (§6). No major finding. 16 lens findings (13 distinct defects) and 3 of the refuter's own: every one CONFIRMED, none REFUTED; every fix HOLDS (the refuter planted each defect back). 13 changed the code or its rows; the rest are readings or questions. |

## 1. In plain terms

With the switch on (it ships off), a player with an idea book sees two new things in the Command Center.

**The Setups tab is now the archetype desk's own page.** Top to bottom:
- **A heading line:** "Trend Follower’s desk: what it holds, what it wrote and what it considered." With no archetype name it reads
  "Your archetype’s desk: …", the band's fallback, which is also the server's own desk name.
- **Who runs the short slot:** "Runs your short slot · Trend Follower", in a card.
- **The short slot's idea,** in a card, in the view's words:
  - its slot, its names and its day, e.g. "Short · XOM · CVX · Day 2 of 10";
  - its call's word ("Hold" or "Exit");
  - the call itself as the desk wrote it, with who wrote it and when ("Trend Follower’s desk · after the close, 27 Nov").
  - It shows an Exit that code did not carry out, and the sale ("Sells at the next session’s first window."), when the view has them.
  - An entering idea reads "Buys at the next session’s first window."
  - A failed check reads the built sentence "Trend Follower’s desk could not complete today's check; nothing changed."
  - An open slot reads the built sentence, word for word: "Open. Trend Follower’s desk looks for an idea at tonight’s close." ("Open."
    when no desk looks tonight).
- **The desk's note,** with "written after the close, {date}".
- **What the desk considered:** "Ideas the desk passed on", the tally, and each draft with its names, its thesis, and its outcome and
  reason ("Refused: its line was outside the allowed range").

The note and the drafts are the Idea book's own Desks content, drawn exactly as the Idea book draws them. When the desk wrote nothing at
the last close (a paused book, the agent off), the page shows the heading, who runs the slot and the idea's names and day, nothing else. It
invents nothing.

There is no "Change", no tests, no "Up next", no strategy cards and no checks. Nothing on the page is a button or a link. The word "Setups"
stays the tab's name, and the page says no "Shadow". It uses no word spec §5 bars in its own text, but the desk's own words are drawn as
written, and in the test scenes they say "plan" once (Q-1).

**The header.** In the book layout the header's first line is today's date, as today's header writes it, then the market state where the
account's name was: "Friday, November 27 · Market open". It reads "After hours" outside the session on a trading day, and "Market closed"
on a weekend or a holiday. The state comes from the read the hub already makes at render, the same one the game rows use, so the two always
agree, and the date is that same read's. Nothing ticks: the line is as of the last time the hub read, which PH-49 accepts. On the phone the
account circle still shows the account's initial. The header itself never changes or remounts when the book arrives. On a phone the line
takes two lines, as today's header already does (Q-2).

**Everyone else sees today's hub, unchanged.** A player with no book, a read still loading, or a failed first read keeps today's header,
date and name. With the switch off (as shipped) the build is byte-identical to `main` in every non-map file (§3.3).

## 2. What changed, by file

### 2.1 Source

Every switch read is a literal ternary on `COMMAND_CENTER_PORTFOLIO_HUB_ENABLED` (so with the switch off each folds to today's code), or
sits in a module that nothing reaches with the switch off.

| File | Change |
|---|---|
| `src/components/CommandCenter/sections/BookSetups.jsx` (new) | The Setups panel. The heading line, from the band's rule for the archetype's name (`hub/bandModel.js` `bandArchetypeOf`, else `PORTFOLIO_HUB_COPY.band.archetypeFallback`). The "Runs your short slot · {archetype}" card. `ShortIdea` (:41): the archetype desk's own call row for the short slot (`view.desks`), with its day from the slot's group line (`view.groups`). The call is a `figure` with the quote and its `figcaption`. The entering and sale sentences read as the Idea book's Desks content draws them. Then the Idea book's own `DesksTab` for the archetype's desk, inside `IdeaBookPartsOptions.Provider value={{ deskHeadAndCalls: false }}` (:87), so it draws only the note and the drafts; not drawn when the desk wrote no note and considered no draft. On the desktop the panel is capped at 560 px. No control, effect, timer, listener or observer. |
| `src/components/CommandCenter/hub/bookHeader.js` (new, pure) | `bookMarketWordOf(market)` (:18): the header's word for the built market state's `state` (§4); null for anything else. |
| `src/components/CommandCenter/BookLayout.jsx` | The Setups arm (:153) draws `<BookSetups view={view} layout={layout} />` in place of slice 3's `SetupsBody` (removed, with its `DesksTab` import). The Ideas and Partnership arms are untouched. Comments updated. |
| `src/components/PracticeField/IdeaBookScreen.jsx` | Two switch sites in `DeskSection` (:394, :401): the desk's head (mark, name, lane) and its calls block are each `{SWITCH && use(IdeaBookPartsOptions)?.deskHeadAndCalls === false ? null : (block)}`. The screen never sets the option, so it draws as on `main`. Nothing else changed: no new function, no new prop. |
| `src/components/PracticeField/ideaBookPartsOptions.js` | The option documented (comment only). |
| `src/components/CommandCenter/hub/useHubReaders.js` | Three switch sites. The market state is read once, with its instant (:157, `const market = SWITCH ? { read: getMarketState(), at: Date.now() } : null;`), handed to the games (:158, `marketState: SWITCH ? market.read : getMarketState()`), and handed out with the sections (:240, `sections: SWITCH ? { …, market } : { … }`). With the switch off, the one read is today's. |
| `src/components/CommandCenter/CommandCenterHub.jsx` | One switch site in `useShared` (:272): in the book layout `dateText` is `COPY.header.eyebrow(the date of market.at, bookMarketWordOf(market.read) ?? '')`. The header element is not changed, wrapped or moved, so it never remounts. |
| `src/components/CommandCenter/HubHeader.jsx` | One switch site (:75): in the book layout the eyebrow passes no name, so the date-and-word line stands alone. The phone's account circle still takes the name's initial. |
| `src/components/CommandCenter/hub/hubCopy.js` | `PORTFOLIO_HUB_COPY.setups` (`heading`, `runsLabel`, `runsSep`, `callCap`) and `PORTFOLIO_HUB_COPY.header` (`marketOpen`, `afterHours`, `marketClosed`), new blocks at the end of the table. |

**Fenced files:** none touched (BUILD_RULES §1). **Fenced functions called:** none. **No flag file touched** (`commandCenterPortfolioFlags.js` is
unchanged). **No server change**, and no Firestore, model or EODHD call. The only read is the existing `GET /api/practice-field/book`; the
market state is the existing render-time `getMarketState()` call (`useHubReaders.js`), not a new one. No hub file gained an effect, timer,
listener or observer, and the hub directory has no CSS motion.

### 2.2 Tests and guard lists

| File | Change |
|---|---|
| `CommandCenterHub.bookSetups.jsdom.test.jsx` (new) | Tests 1 to 5 of the prompt, the parts' option, and the review's rows (§3.2). |
| `CommandCenterHub.bookHeader.jsdom.test.jsx` (new) | Test 6: each market state and its word at four sites; the no-book, still-loading, failed-read and switch-off cases keep today's header; the same header node and the same focus across the book's arrival; the date and the word of one render across midnight (review S5W-1); one read per readers render. |
| `hub/bookHeader.test.js` (new) | The mapping, state by state, and a census of every `state` that `getMarketState()` assigns, read from `marketSchedule.js`'s parse. A new state in the built source fails here first. |
| `hubCopy.guard.test.js` | A slice 5 describe: every new string exactly, with a real name and with the fallback. The relations: the runs line is the band's role capitalised, followed by the separator and the name; the heading's desk name is the server's `DESK_NAMES`; the caption equals `IDEA_BOOK_COPY.afterClose`. No barred word, "Shadow", "Change" or "Up next". Slice 3's key list gains `header` and `setups`. |
| `portfolioHub.flagOffBundle.test.js` | Site counts: the hub 15 → 16, `IdeaBookScreen.jsx` 3 → 5, `HubHeader.jsx` 1 and `useHubReaders.js` 3 (both new on the list). `BookSetups.jsx` and `bookHeader.js` join the "imported and unused: nothing" modules. A slice 5 describe: one `getMarketState()` call in `useHubReaders.js` with the switch on and one with it off; the readers' `sections` keys, parsed both ways (off: `main`'s five, in order; on: the same and `market`); no other touched file reads the market state; each with a plant that bites. |
| `commandCenterHub.mount.guard.test.js` | The takers row: `DesksTab` moves from `BookLayout.jsx` to `sections/BookSetups.jsx`, and the options scope is set by the Overview and the Setups panel. A new row: only `hub/useHubReaders.js` takes the market schedule, and it takes `getMarketState` alone (review S5G-2). The import matcher now also takes a specifier written with its extension (review S5R-2). `DRAWN`/`PAGE_ONLY` are unchanged, since the hub still draws `DesksTab`. |
| `hub/s4Modules.purity.guard.test.js` | `bookHeader.js` imports only `./hubCopy` and exports `bookMarketWordOf` alone. |
| `src/theme/tokens.guard.test.js`, `motion.guard.test.js`, both baselines | The two new hub files, in the commit that adds them (hazard 34). The motion baseline was spliced by hand. |
| `CommandCenterHub.bookLayout.jsdom.test.jsx` | Two slice 3 rows that looked for `[data-ib-desk="archetype"]` in the Setups tab now find the panel's idea section: the sample scene's desk wrote no note, so no Desks content is drawn. |

The branch diff, without this report and its pictures: 21 files, +1,251 −35. That is over BUILD_RULES §2's threshold, so the review of §6
was mandatory.

## 3. Tests and checks

All at the code head `00f526f3` unless named. The commits after it add only this report, its pictures and its `docs/README.md` row;
`docs/` is outside Tailwind's sources (`@source not "../docs"`), so they cannot change the build. The tests that list directories and
read `docs/` (39 files, and the tf-setup guard) were run again on Linux at the pushed head `3f62374c`: exit 0, 40 files, 2,009 of 2,009.

| Check | Where | Result |
|---|---|---|
| **Full suite** (`vitest run --maxWorkers=8`, `TZ=UTC`, under `flock /tmp/pd-suite.lock`) | WSL Ubuntu, a worktree of `~/pd-ci` at the commit, lockfile `6d01297094c2`, Node 20.20.2 | **exit 0**: 1,717 files passed, 14 skipped (1,731); **40,317 rows passed, 0 failed**, 203 skipped (40,520); 8 min 33 s (the build pair of §3.3 ran beside it). No flake. |
| Full suite at the first code head `4ab6945a`, before the review | the same | exit 0: 1,717 files passed, 14 skipped; 40,307 rows passed, 0 failed, 203 skipped; 8 min 28 s (two `vite build`s ran beside it) |
| `npm run lint:gate` | WSL, the same tree | **exit 0** |
| `npm run test:rules` (Firestore emulator) | WSL, the same tree, JDK 21 | **exit 0**: 48 files, 889 of 889 |
| The slice's 9 row files | Windows, the worktree (CRLF) | exit 0: 446 of 446 |
| The hub, Idea book, theme and config directories | Windows, at `4ab6945a` | 182 files, 4,747 passed, 2 failed, 4 skipped. The two reds: `shadowCpuQuoteIntegrityFlags.test.js`, the known Windows-only (CRLF) red slices 1 and 3 recorded; and `backingBetaFlags.test.js`, a collection-time timeout under load, which passed alone three times and passed in both full Linux suites. A flake, by the prompt's rule. |

### 3.1 Red first

Every new and changed row was written before the source and run against the unchanged tree (`c938b0af`'s source with the slice's tests):
**54 rows failed in 8 files, and the two new suites could not load** (`CommandCenterHub.bookSetups.jsdom.test.jsx`: `./sections/BookSetups`
did not exist; `hub/bookHeader.test.js`: `./bookHeader` did not exist). By file: the header suite 26 of 36, the bundle test 9, the copy
guard 6, the token and motion guards 4 each, the purity guard 2, `bookLayout` 2 and the mount guard 1. The header suite's 10 rows that
passed are the no-book, switch-off and one-read rows, which assert today's behaviour. The review's later rows were each proved by a planted
defect instead (§6).

### 3.2 The rows, by the prompt's test

| Prompt's test | Where | Rows |
|---|---|---|
| 1. Setups: the sections in order, phone and wide, held, entering and open | `bookSetups` suite | the full hub at the phone, desktop, tablet and stacked sites on `full` (held), `desksAdmit` (entering) and `newBook` (open): heading · runs · idea · the Desks content's note and drafts (when the desk wrote them), each exactly; the Desks content without its head and calls; the panel alone at p320, p390 and desk; the site's parts layout and the desktop's 560 px cap |
| 2. The open slot | `bookSetups` | the built sentence `OPEN_SLOT.desks`, word for word, with the desk's name; "Open." when no desk looks; the fallback desk name with no archetype |
| — the idea in every state | `bookSetups` | held (names, day, word, call, caption, as one figure), entering (with its full stop), Exit and review date (the sale as the Desks content draws it, compared with the built `DesksTab`'s own text), a sale with no call (agent off), an Exit not carried out, bought today, entered today |
| 3. A failed check and a paused desk | `bookSetups` | the failed sentence as the call and as the note, and the panel's every word in order; `paused` and `agentOff`: heading, runs, names and day, nothing more |
| 4. No barred word, no "Shadow" | `bookSetups` | every one of the 21 scenes at three layouts: every text node and label but the desk's own words (its note, call and drafts' theses) holds no barred word; nothing at all says "Shadow"; each of the desk's own words is drawn exactly once, as the view gives it, and only inside a quote; the scan bites (Q-1) |
| 5. Not drawn | `bookSetups` | every scene: no control (button, link, input, tab, `tabindex`), no React handler, no "Change", "Up next", "Testing now", playbook, strategy, tests or "Checked by code"; inside the hub at both sites; the handler scan bites |
| 6. The header | `bookHeader` suite, `hub/bookHeader.test.js` | the five built states at four sites, each with its word; an unknown state gives the date alone; the phone's circle keeps "F"; no book, loading, failed first read and switch off keep today's "… · Flash"; the same `<header>` and focus across the book's arrival; the date and the word of one render after midnight; one read per readers render |
| 7. Fall-through | `CommandCenterHub.portfolioSwitch.jsdom.test.jsx` | slice 1's parity rows, unchanged, green |
| 8. The switch off | `portfolioHub.flagOffBundle.test.js`, the guard lists | every new site counted and folded, both new modules empty, the one read, the `sections` keys; the token, motion and purity lists carry both new files |

### 3.3 The switch off: the build against `main`

`main` (`c938b0af`) and the code head were built in **one** LF tree: `main` extracted and built, then the head extracted over it (the branch
only adds and modifies files) and built again. Each build was written to the tree's gitignored `dist` and moved out of the tree before the
next. A first attempt that wrote `dist-main` inside the tree showed 117 differing files: Tailwind had scanned the first build's own output
and minted seven classes from it. That came from the method, not the branch, and the comparison below was redone.

Every build exits 0. There are 125 files on each side, and **0 of the 64 non-map files differ**, hashed names included:
- the hub chunk is `CommandCenterHub-rfjZHMm9.js` on both sides, the same name as slice 2 recorded;
- the CSS is `index-DXxojBT9.css` on both sides, byte for byte;
- `index.html` is `d8e6f19f…` on both sides.

One source map differs, `assets/CommandCenterHub-rfjZHMm9.js.map`. It names the same 87 sources, so no module enters the hub chunk. Its
source text differs for the five edited files the chunk holds: `hubCopy.js`, `useHubReaders.js`, `IdeaBookScreen.jsx`, `HubHeader.jsx` and
`CommandCenterHub.jsx`. Under ruling B3-9 a source map is not the shipped app.

The same comparison at the first code head `4ab6945a` also gave 0 of 64. The review's refuter also folded each touched file switch-off
at the fix head and compared it with `main`'s own: identical but for comments (§6.2).

### 3.4 The switch on

The same tree, with the switch set on in that copy only, builds with exit 0. The hub chunk changes (`CommandCenterHub-CCdXsV_u.js`) and the
build carries the panel and the header:

| Marker | Switch off | Switch on |
|---|---|---|
| `data-hub-book-setups` | 0 | 2 |
| `data-hub-setups` | 0 | 15 |
| "what it holds, what it wrote and what it considered" | 0 | 1 |
| "Runs your short slot" | 0 | 1 |
| `deskHeadAndCalls` | 0 | 3 |
| "Market open" / "After hours" / "Market closed" | 2 / 1 / 10 | 3 / 2 / 11 |

The switch-off counts of the market words are other screens' own strings.

## 4. The market states the built source gives, and the word for each

`src/utils/marketSchedule.js` `getMarketState()` gives five `state` values. The census row in `hub/bookHeader.test.js` reads them from the
function's parse, so a sixth fails that row until it has a word.

| `state` | When (ET, by the built source) | The header's word |
|---|---|---|
| `OPEN` | a trading day, 9:30 to the close (16:00, or 13:00 on an early-close day) | **Market open** |
| `PRE_MARKET` | a trading day, 9:20 to 9:30 | **After hours** (reading R-3) |
| `CLOSED_AFTERHOURS` | a trading day, before 9:20 or from the close | **After hours** |
| `CLOSED_WEEKEND` | Saturday, Sunday | **Market closed** |
| `CLOSED_HOLIDAY` | a market holiday (the 2026 table) | **Market closed** |

Anything else gives no word, and the header then shows the date alone. The value is the games' own read of the readers' render, and the date
is that read's instant, so the header and a live game's "in session" can never disagree, and a new day is never paired with an old word.
It is as of the readers' last render: the hub has no tick, as PH-49 accepts.

## 5. The browser checks and the pictures

**The harness.** The real `CommandCenterHub`, from an LF archive of `f97c9bcd`, with the switch set on in that copy only. `00f526f3`
changes only a comment in the source since then.
- The readers are stubbed at the seams the jsdom suites stub, and the book read answers the server's own view (`buildBookView` over the B5
  scenes, agent "Atlas").
- A stub of `marketSchedule.js` answers `?market=<state>`.
- The hub object wires the phone's menu as App does.
- The app's three style sheets are loaded. The desktop frame has App's 220 px sidebar offset, and a 64 px stand-in for BottomNav sits under
  the phone.
- Driven by headless Edge (playwright-core, d3d11), with animations and transitions off for the frames. Segoe UI draws the body text here,
  and JetBrains Mono the eyebrow. The harness lives in the session scratchpad.

**Measured at 320, 390, 834 and 1440,** on the held (`full`), entering (`desksAdmit`) and open (`newBook`) scenes, plus the longest archetype
name ("Fundamental Investor") and the Exit, failed and paused scenes at 390:
- no horizontal overflow, and no element past the viewport's right edge, in any frame;
- in the Setups panel, no text outside the panel's box and no clipped element, in any frame;
- the sections in order in every frame;
- the header row (the heading and its controls) is one row at every width;
- no page error.

**The header's first line** (the eyebrow: the date and the word):

| Width | The book layout ("Saturday, November 28 · Market open") | Today's ("… · Flash") | The longest date, "Wednesday, September 30 · Market closed" |
|---|---|---|---|
| 320 | 2 lines | 2 lines | 3 lines (today's longest, "… · Flash": 3) |
| 360 | 2 | 2 | 2 |
| 390 | 2 | 2 | 2 |
| 430 | 2 | **1** | 2 |
| 834 (stacked) | 1 | 1 | 1 |
| 1440 | 1 | 1 | 1 |

So the check "the header on one line" holds at 834 and 1440 and fails on every phone width, as today's header with the account's name
already does at 390 and under. At 430 the book layout's line needs two where today's fits one. At 390 the break falls after the "·", so the
word stays whole on the second line. Q-2.

**The pictures** are in `docs/audits/20261128_PORTFOLIO_HUB_SLICE5_PICTURES/`, 34 PNGs, with `measures.json`:
- `{320,390,834,1440}-setups-{full,desksAdmit,newBook}.png`: the Setups tab, held, entering and open;
- `{320,390,1440}-setups-fitFundamental.png`: the longest name;
- `390-setups-{exitCalled,failed,paused}.png`;
- `{320,390,834,1440}-header-{OPEN,CLOSED_AFTERHOURS,CLOSED_WEEKEND,today}.png`: the header in each word, and today's.

`390-setups-full.png` and `1440-setups-full.png` (the Setups tab on a held short slot) are also in `C:\Users\fashr\Documents\claude-reports\`,
as `20261128_PORTFOLIO_HUB_SLICE5_390-setups-full.png` and `20261128_PORTFOLIO_HUB_SLICE5_1440-setups-full.png`.

### 5.1 What the design draws that has no built source, left out

From the design of record's Setups tab (`ccp5-parts.jsx` `Setups5`, drawn by `ccp6-screens.jsx` `Phone6` and `Desktop6`):

| The design draws | Why it is not drawn |
|---|---|
| The "Setups" heading with its ring (`AreaHead`), and its line "What {archetype} is testing, what is up next, and the strategies in its playbook." | "Setups" stays the tab's name only, and the line names tests, "up next" and strategies, which this build does not have (PH-7, PH-11). The prompt's heading line takes its place. |
| "Change" beside who runs the short slot | PH-11: a control that can't work doesn't ship. The archetype is fixed when the book is made. |
| The armor mark in the "Runs your short slot" card | Its built source is the Idea book's `DeskMark` (`IdeaBookParts.jsx`), which is not a module the hub's mount guard lets it reach. Adding one is a guard change, and the prompt rules out guard exceptions (ST-4). |
| "{Archetype}’s tests · 3 running", the testing card with its plan drawing, and the test rows (`TestingCard`, `PlanDraw`) | PH-7, PH-11: no tests, no plan drawing |
| "Up next" (the archetype's pick, "Waiting for a valid setup") | PH-7: no "Up next" |
| "The playbook" and its strategy cards (`StratCard5`/`StratCard6`) | PH-7: no strategy cards |
| The desktop's two-column grid (the tests at 496 px, the rest beside them) | Only one column of content remains. On the desktop the panel is capped at 560 px, as the Idea book's own Desks tab is. |
| The phone header's short date ("Fri 27 Nov") | PH-49 keeps today's date as today's header draws it ("Friday, November 27"). Q-2. |

What the panel draws that the design's Setups tab does not: the short slot's idea, the desk's note and its drafts. These come from PH-7 and
the Idea book's built Desks content.

## 6. The review (BUILD_RULES §2)

The branch diff is 21 files and about 1,290 lines, over the threshold. The lenses ran at the code head `4ab6945a`, each on its own
`git archive` snapshot under the session scratchpad, read-only on git and on the worktree. Each plant was restored byte for byte, checked with
`cmp`.

- **S5G (the switch-off guarantee, the guards, conformance).**
  - Folded each touched file to its switch-off text against `main`'s, and checked the builder's build pair.
  - Planted 20 guard breaks; every one turned its guard red.
  - Checked every clause and PH ruling, challenged the readings, and scanned for Tailwind candidates (none).
- **S5W (switch-on wiring, lifecycle, accessibility).** In jsdom with console errors recorded, not silenced:
  - all 21 scenes at four sites, with no warning;
  - the header across arrive, refresh-fail, leave, return and owner change: the same node, the focus kept, the right words at every step;
  - the one read; the panel's structure for a screen reader.
- **S5T (planted bugs).** 85 mutants against the 9 row files (436 rows): 76 killed, 9 survived, 0 broken. Three of the survivors are
  equivalent, and the six real gaps now have rows.
- **The refuter,** on a snapshot of the fix head `f97c9bcd`:
  - took every finding and disposition, and planted each fixed defect back;
  - checked that the fixes broke nothing the lenses found sound: the switch-off fold against `main`, the single read, no remount, no
    control;
  - found three more (S5R-1 to S5R-3), fixed in `00f526f3`.
  - Verdict: **all 16 lens findings CONFIRMED, none REFUTED; every fix HOLDS.**

### 6.1 Every finding, and what happened to it

| Id | Severity | Finding | Disposition | Refuter |
|---|---|---|---|---|
| S5W-1 | minor | The header's date (every shell render) and its word (the readers' last render) could come from different renders: after midnight, a resize gave "Saturday, November 28 · After hours", a pairing the built state never makes | **Fixed** (`47b42d58`): the readers hand out the read with its instant (`{ read, at }`), and the date is that instant's. Row: Friday 23:59, then Saturday 00:01 across a resize, phone and desktop | CONFIRMED. HOLDS: three plants (the old date, no `at`, the whole old design) each fail both rows |
| S5W-2 = S5G-4 | nit | A failed check draws the built sentence twice (as the call and as the note), and the note's date is not drawn | Reading R-10: reused as built; the Idea book's Desks tab does the same | CONFIRMED; the reading is sound (the built `DesksTab` draws it twice too) |
| S5W-3 | nit | The call's caption was not tied to its words; Exit is drawn like Hold | **Fixed** (`47b42d58`): a `figure` with a `figcaption`. Exit: reading R-11 | CONFIRMED. HOLDS: the divs back, or the caption alone back, fail the held-idea row |
| S5W-4 | nit | The entering sentence had no full stop, where the Desks content draws one | **Fixed** (`47b42d58`) | CONFIRMED. HOLDS |
| S5W-5 | nit | The panel has no heading element; its one landmark covers the note and drafts only | Reading R-12: the Ideas and Partnership panels have none either; the tabpanel is named by its tab | CONFIRMED; the reading is sound |
| S5G-1 | minor | The idea card re-draws the Desks content's calls block (with the day): a second copy of a built part, and in two states it read differently | **Partly fixed** (`47b42d58`): the sale and the entering sentence now read as the built block's; the hub's sale copy is gone. **Q-3** for the card itself | CONFIRMED. HOLDS for the two states; S5R-1 refines the wording |
| S5G-2 = S5T-2 | minor | "No other hub file reads the market state" named four files; a read elsewhere passed every row | **Fixed** (`47b42d58`): a mount guard row, only `hub/useHubReaders.js` takes the market schedule | CONFIRMED. HOLDS: S5T's P01 fails it. S5R-2 found a gap |
| S5G-3 = S5T-3 | nit | The switch-off `sections` was checked by a regex; a leading `market` key passed | **Fixed** (`47b42d58`): its keys parsed both ways | CONFIRMED. HOLDS: a leading key and a `market: null` each fail it |
| S5T-1 | minor | The "no tick" jsdom row cannot see a timer (only Date is faked) | **Retitled** (`f97c9bcd`) to what it proves; "no timer" is the mount guard's activity scan, which killed the planted tick | CONFIRMED. HOLDS: the tick re-planted fails the activity row |
| S5T-4 | minor | A desk with drafts and no note was untested | **Row** (`f97c9bcd`) | CONFIRMED. HOLDS |
| S5T-5 | minor | The panel's layout was proved only on the panel alone | **Rows** (`f97c9bcd`): the hub's four sites, and the cap per layout | CONFIRMED. HOLDS: three plants each fail them |
| S5T-6 | nit | A whitespace archetype name: the server keeps it in the desk name, the band's rule trims it, so the heading and the desk name differ | Reading R-13, a server-side edge (§8) | CONFIRMED; the reading is sound |
| S5T-7 | nit | The whole-line `runs` copy had no caller | **Removed** (`f97c9bcd`); the guard pins the line from its parts | CONFIRMED. HOLDS |
| B15, B17, C02 | — | Survivors: `!open` dropped from the day and the names; `''` for `null` | Equivalent: an open group has no line or names; the eyebrow tests the name for truthiness | No reachable case found |
| S5R-1 | minor | The panel says the sale whenever the view has one; the Desks calls block only beside a call that did not fail (a review date with the agent off) | **Kept, with a row** (`00f526f3`): the sale is the view's own words, as the Idea book's table row and idea detail say it. Reading R-14 | (the refuter's own; its planted guard now fails the row) |
| S5R-2 | minor | A specifier written with its extension (`…/marketSchedule.js`) slipped past the one-reader row | **Fixed** (`00f526f3`): the mount guard's matcher takes it, with a row that bites | (the refuter's own; its plant now fails the row) |
| S5R-3 | nit | `hub/bookHeader.js`'s comment described the old `sections.market` | **Fixed** (`00f526f3`) | (the refuter's own) |

**Outside the slice's reach, stated by the refuter:** a re-export of `getMarketState` through another hub module, or a dynamic `import()`,
would still pass the one-reader row. That is the evasive class the mount guard's other one-reader rows share; it is noted, not chased.

### 6.2 What the lenses checked and found sound

- **Switch off.** Every difference against `main` in the touched files is:
  - a comment;
  - an unused import;
  - BookLayout's own Setups arm;
  - `IdeaBookScreen.jsx`'s two wraps, which compile the same;
  - or `const market = null;`, which Rollup drops.

  With the switch off, `sections` is `main`'s object. The refuter re-folded at the fix head: identical.
- **The one read.** `market.read` is the object handed to `liveGameRows`, so the header word cannot disagree with the games' phase.
  The BaggerBomb page uses only `games` and `deploy` and draws no header. A hub with no App object has no book scope.
- **The header's life.** Across arrive, refresh-fail (PH-23), leave, return and owner change, at four sites: the same `<header>` node, the
  focused control kept, the phone's "F" kept, the right words at every step.
- **The panel in the hub.** Across all 21 scenes at four sites:
  - nothing thrown and no React warning;
  - no duplicate id and nothing focusable;
  - the same drawing after a round trip through the tabs;
  - a desk row opening Setups with focus on the tab.
- **The guards bite.** S5G's 20 plants each turn their guard red:
  - a hex;
  - a raw transition and a CSS transition;
  - a new unlisted hub file;
  - copy written in place;
  - a barred word;
  - an effect;
  - `DesksTab` taken elsewhere;
  - `DeskMark` or `ideaBookCopy` imported;
  - an unfolded site;
  - a second read.

## 7. Readings and questions

### 7.1 Readings: how I read the letter where it left room (each stands unless you object)

- **R-1: the reuse rule.** The prompt says: "If the built `DesksTab` content already draws a section exactly as needed, reuse it." The built
  Desks content draws the note (with its date) and the drafts (each with its outcome and reason) exactly as needed. It also draws the call
  row, but without the day, and in the wrong order (note first, then calls), where the prompt's order is the idea, then the note. So:
  - the note and the drafts are the built `DesksTab`, reused whole;
  - its head and its calls are turned off by one switch-folded option on the parts' scope, `deskHeadAndCalls: false`;
  - the panel draws the heading, the runs line and the idea itself, from the view. The idea card follows the built calls row's fields and
    words (review S5G-1), and adds the day. See Q-3.

  The Desks content is not drawn when the desk wrote no note and considered no draft, so no empty region (an empty `<section>` named after
  the desk) is left.
- **R-2: the built open-slot sentence** is the desk's own sentence for its open slot: the view's `desks[…].calls[…].text`,
  `OPEN_SLOT.desks`. It reads "Open. Trend Follower’s desk looks for an idea at tonight’s close.", or "Open." when no desk looks tonight.
  The Setups tab is the desk's view, and this is what slice 3's Setups tab drew. The table row's sentence ("Short · open · Trend Follower’s
  desk looks tonight.") is the Overview's, and it repeats the slot's name, which the card already shows.
- **R-3: PRE_MARKET reads "After hours".** The built state gives five values; PH-49 names three words. PRE_MARKET (9:20 to 9:30 ET on a
  trading day) is neither open nor a closed day, so it takes "After hours", as the built source's own CLOSED_AFTERHOURS does before 9:20.
  A state the built source does not give shows the date alone. The hub never guesses.
- **R-4: the market state rides on the header's date, not a new prop.** In the book layout the shared `dateText` is "{date} · {word}",
  and the header leaves the name out. This keeps the header element unchanged, so it never remounts and a focused header button keeps its
  focus when the book arrives. It also leaves the phone's account circle with the account's initial.

  A first version wrapped the header in a context provider. That needed a second copy of the header element in the hub file, and a hub
  guard pins one `onOpenMenu=` there. So the header was rebuilt this way, and the guard was not loosened. Since review S5W-1, the date is
  the readers' read's own instant, so the date and the word are always of one render.
- **R-5: the caption is the Idea book's words, written in the hub's copy.** The hub may not import the Idea book's chrome copy
  (`ideaBookCopy.js` is not a hub terminal). So "{desk} · after the close, {date}" is a literal in `PORTFOLIO_HUB_COPY.setups`, which the
  copy guard pins equal to `IDEA_BOOK_COPY.afterClose`. The same goes for "Runs your short slot": the band's role, capitalised and pinned
  equal.
- **R-6: the archetype's name in "Runs your short slot · {archetype}"** takes the band's standalone fallback, "Your archetype", not its
  mid-sentence "your archetype". It stands after the separator as a name on its own, as the design draws it on its own line.
- **R-7: the desktop width.** The design's desktop Setups is a two-column grid, built around the tests card. With one column of content,
  the panel is capped at 560 px, as the Idea book's own Desks tab is.
- **R-8: the drafts' heading** is the built "Ideas the desk passed on", over every draft the desk considered, an admitted one included
  (the `desksAdmit` scene's first draft is "Admitted"). It is the Idea book's own wording, reused as built (§8).
- **R-9: the branch name.** The worktree's local branch is `claude/portfolio-hub-s5-setups-b68d59`. It is pushed as
  `claude/portfolio-hub-s5-setups`, the prompt's name.
- **R-10: a failed check** draws the built failed-check sentence twice: as the idea's call and as the desk's note. Each is the view's own
  word for its own part, and the built Desks content draws both, and no date for a failed note (reviews S5W-2, S5G-4).
- **R-11: the call's word** is drawn in the hub's own outlined tag for Hold and Exit alike, where the Idea book's `CallWord` draws Exit
  solid. The hub may not reach `CallWord`, and the sale line beneath an Exit says it sells (review S5W-3).
- **R-12: no heading element.** The heading line is a paragraph. The tab panel is named by its tab, as the Ideas and Partnership panels
  are (review S5W-5).
- **R-13: a blank archetype name** (whitespace only) would read "Your archetype’s desk" in the heading, by the band's rule, while the
  server's desk name keeps the whitespace. Today's names are the registry's display names, so this cannot happen now (review S5T-6; §8).
- **R-14: the sale is said whenever the view has one**, as the Idea book's table row and its idea detail say it. A review date's sale needs
  no desk, so with the agent off the card shows the names, the day and "Sells at the next session’s first window." The built Desks calls
  block says it only beside a call that did not fail (review S5R-1).

### 7.2 Questions for the founder

| # | Question | The fact | Recommendation |
|---|---|---|---|
| **Q-1** | **The desk's own words use a barred word. Are they outside spec §5's list?** | Test 4 says "no barred word … anywhere in the panel". The panel draws the desk's own words as written (PH-45; B6-3): its note, its call and its drafts' theses. The B5 scenes' call reads "One day against us is inside the plan." The hub's own words and the server's fixed sentences use no barred word, over every scene and layout. The rows scan around the desk's own words, and a row proves those are drawn exactly as the view gives them, and only inside a quote. | Rule them outside §5's list, as PH-31 did for the Huddle's "game plan": §5 governs the build's own words. The agent's own words are the desk's, and the desks' prompts (B6) are the Practice Field chat's lane. |
| **Q-2** | **The header's first line wraps on a phone. Keep today's date, or use a short date on the phone?** | The prompt's check asks for the header on one line. The header row is one row at every width. Its first line (the date and the word) is one line at 834 and 1440, and two lines at 320, 360, 390 and 430 (three at 320 for the longest date). Today's header, with the account's name, already takes two lines at 320 to 390, and at 430 fits one where the book layout's needs two. The design's phone header uses a short date ("Fri 27 Nov · Market open"); in the built header that would fit one line at 390 and 430, but not at 320, because the built header has the menu and bug buttons the design's does not. PH-49 says to keep today's date as today's header draws it, so I did. | Keep today's date (PH-49), and take the short date on the phone as a small follow-up if the walk finds two lines too heavy. |
| **Q-3** | **The idea card is drawn by the hub, following the built calls row. Accept it, or have the built row drawn?** | The prompt says "If the built DesksTab content already draws a section exactly as needed, reuse it. Do not write a second copy of a built part." The built calls block has no day, and the Desks content draws it after the note, where the prompt puts the idea first. Drawing the built block first would need either a second `DesksTab` (two regions named for the same desk, and three more option sites in `IdeaBookScreen.jsx`) or a reorder that duplicates its JSX there; the prompt allows only a switch-folded option in that file. So the card is the hub's, with the built row's fields and, since the review, its words (S5G-1). | Accept the card as built (R-1). If the founder wants one drawing, a later Practice Field change could export the calls row as its own part, and the hub would then draw that part, with the day passed in. |

## 8. Found outside the task (for separate tasking; nothing fixed)

1. **"Ideas the desk passed on" sits over admitted drafts.** The Idea book's Desks tab titles every draft the desk considered "Ideas the
   desk passed on", an admitted one included, and the strip says "passed on 2 drafts" where the tally says "3 drafts · 1 admitted". It is
   the Idea book's copy, reused as built here and now one tap from the desk row (review S5W). For the Practice Field chat.
2. **A whitespace archetype name** is kept by the server's `str()` in the desks' names ("  ’s desk") while the band and this panel trim it
   (review S5T-6). Unreachable today (the names are the registry's), but the two rules differ. For the Practice Field chat.
3. **The market calendar runs out on 31 Dec 2026** (`marketSchedule.js:12`, as the Phase 0 report recorded). From 1 Jan 2027 a holiday
   would read "After hours" or "Market open" in this header too.
4. **Known, unchanged:** `shadowCpuQuoteIntegrityFlags.test.js` fails on a Windows (CRLF) checkout and passes on LF, as slices 1 and 3
   recorded.

## 9. A summary to paste into the direction chat

> **Portfolio hub slice 5 (the Setups tab and the header): built, dark, draft PR on Hold.**
> - **Setups:** the archetype desk's own panel, from the view alone:
>   1. "Trend Follower’s desk: what it holds, what it wrote and what it considered.";
>   2. "Runs your short slot · Trend Follower";
>   3. the short slot's idea (names, day and call in the view's words; an open slot as the built sentence);
>   4. and 5. the desk's note and drafts, which are the Idea book's own Desks content with its head and calls turned off by one
>      switch-folded option.
>
>   No "Change", tests, "Up next", strategy cards, checks or controls.
> - **Header:** in the book layout, today's date, then "Market open", "After hours" or "Market closed" in place of the account's name. It
>   comes from the hub's one render-time `getMarketState()` read (the games' own) with that read's date. No tick, no new read. The header
>   never remounts.
> - **Switch off:** byte-identical to `main` in all 64 non-map files. With the switch on, a player with no book keeps today's header.
> - **Checks at the code head `00f526f3`:** the Linux suite 40,317 passed, 0 failed (exit 0); `lint:gate` 0; `test:rules` 889/889; the switch-off build 0 of 64 non-map files differ from `main`; the switch-on build carries the panel and the header. Headless Edge at 320, 390, 834 and 1440: no overflow, nothing cut, and the header row one row; its first line wraps on a phone (Q-2).
> - **Review:** three lenses (switch-off and conformance; wiring, lifecycle and accessibility; 85 mutants, 76 killed), then a refuter. 16
>   lens findings (13 distinct) and 3 of the refuter's own, no major; all CONFIRMED, none REFUTED; every fix HOLDS. 13 changed the code or
>   its rows; the rest are readings or questions.
> - **Questions (§7.2):**
>   - Q-1: the desk's own words say "plan" (the B5 call). Are they outside §5's list?
>   - Q-2: the header's first line wraps on a phone, as today's does. Keep today's date (PH-49), or use a short date on the phone?
>   - Q-3: the idea card is the hub's, following the built calls row with the day added, where the prompt says no second copy of a built
>     part. Accept it?
> - **Not done here:** the smoke branch (slice 4's), any Vercel setting, merging, CI.
