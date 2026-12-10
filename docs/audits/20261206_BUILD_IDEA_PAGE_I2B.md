# The idea's page, slice I2b: Astra's findings and the open rulings, before the mount — build report

**Branch:** `claude/idea-page-i2b-before-mount` · **Base:** `main` at `75d5e18a` for Amendment D; `main` at `a07094a9`, merged in, for Amendment E · **Code:** frozen at `37f3415b` for Amendment D, and at `9e44d165` after Amendment E. Each build's report and pictures follow in a docs commit that touches only `docs/`.
**Prompts:** `docs/specs/20261206_FILM_ROOM_IDEA_PAGE_RUNNING_STATE_SPEC_V1_1_AMENDMENT_D.md` (Amendment D, the Film Room chat, 6 Dec 2026), then `docs/specs/20261209_FILM_ROOM_IDEA_PAGE_RUNNING_STATE_SPEC_V1_1_AMENDMENT_E.md` (Amendment E, its rulings on this report, 9 Dec 2026)
**Rulings:** `docs/specs/20261206_FILM_ROOM_IDEA_PAGE_I2_RULINGS_IQ63_73.md` (IQ-63 to IQ-73, after Amendment C)
**Status:** draft PR on Hold. The founder merges after the Film Room chat and Astra have read this report, and the Film Room the section "After Amendment E".

**How to read it.**
- "After Amendment E", next, reports the four changes Amendment E asked for, and their checks, at `9e44d165`. It begins with the one place where the build did not meet the amendment.
- Sections 1 to 8 and 10 report Amendment D's build at `37f3415b`. Where Amendment E changed what they describe, a line marked **Since Amendment E** says so.
- §4's pictures, §8's rulings and §9, "For the mount", are brought up to `9e44d165`.

## After Amendment E

**Prompt:** `docs/specs/20261209_FILM_ROOM_IDEA_PAGE_RUNNING_STATE_SPEC_V1_1_AMENDMENT_E.md` (Amendment E, the Film Room chat, 9 Dec 2026), committed verbatim. It rules on IQ-74 to IQ-84 (IF-1 to IF-11) and asks for four small changes: IF-2, IF-4, IF-5 and IF-6. **Code:** frozen at `9e44d165`. This section's citations are to that commit.

### First: sample 1's names at 390 now end 0.8 px past the first screen, with the design's bars

The amendment asked for a re-measure at 390: "it was within, and should stay within". It does not stay within. It was built as ruled and not tuned. The final shoot read:

| Sample 1 at 390 × 844 | Chart part ends | Names end | Against the first screen's 785 px |
|---|---|---|---|
| Under Amendment D (`37f3415b`), with the design's bars | 685.6 | 734.8 | both within |
| **Now, with the design's bars** | 736.6 | **785.8** | chart within; **names 0.8 px past** |
| Now, without the bars | 654.6 | 703.8 | both within |

- **The measure is the one §9 has always given for the mount.** The design's bars are the back link and the hub's header, 82 px (`shoot.mjs:95`). The first screen is the window less the design's bottom navigation, 59 px (`:94`). The 82 px is the shoot adding the design's figure by arithmetic, not a page drawn under real bars.
- **What moved them** is the link, which IF-4 now draws at 390. It is 44 px tall (IF-5), after the phone layout's 7 px gap under the legend: 51 px in all. Every part above the legend stands where it stood. The names, "Last night", the panel, the foot and the page's height each moved 51 px.
- **At 320** (ID-5, still the founder's decision), the chart part ends at 625.6 px without the bars and 707.6 with them, against 509. The names end at 670.9 and 752.9. Under Amendment D the chart part ended at 607.1 and 689.1: the link is now 18.5 px taller.
- **How to keep the names within** is IQ-85, below. Nothing of it is built.

### The four changes, as built

- **IF-2, the apostrophes.**
  - The builder's two lines that held a straight apostrophe now hold the curly ’:
    - the thesis label, "If it doesn’t" (`build-sample-views.mjs:90`);
    - "{desk} could not complete that night’s check." (`:114`).
  - `NEW_LINES` is now exported (`:72`), so a row reads every line it can write.
  - `--write` re-wrote the samples, and **two changed**. The other ten kept their bytes.
    - `ideaView.09.thesis-in-full.json`: the thesis label, "If it doesn't" to "If it doesn’t".
    - `ideaView.11.three-night-kinds.json`: the failed night, "Pellow’s desk could not complete that night's check." to "Pellow’s desk could not complete that night’s check."
- **IF-4, where the link shows.** The one rule that draws it now has the wide layout's edge as its query, below 900 px (`ideaPageStyle.js:113-116`), where it had the narrow layout's. It is drawn on the narrow and the phone layouts. On the wide layout, where the panel stands beside the chart, it draws nothing.
- **IF-5, its tap area.** It has 13.25 px of padding above and below its one line of words: 12.5 px type at a line height of 1.4, so 17.5 px. That makes 44 px (`IdeaPageChart.jsx:218`). Its words, its name and its four attributes are unchanged: its name is still the chosen pin's fact.
- **IF-6, forced colours.**
  - **Empty pieces** of the foot's bar are drawn in `Canvas`, inside a 1 px `CanvasText` border. A margin of −1 px keeps the border from taking room, so every piece keeps its place (`ideaPageStyle.js:152`).
  - **Filled pieces** are unchanged, in `CanvasText` (`:151`).
  - **The chosen pin's span** takes `Highlight`, like its ring (`:149`). Its rule outranks the chart's strokes rule and stands after it, so it is the one a browser draws.

### The rulings ratified as built

- **No change needed:** IF-1 (IQ-74), IF-3 (IQ-76), IF-7 (IQ-80), IF-8 (IQ-81), IF-9 (IQ-82) and IF-10 (IQ-83). The spec's file is not edited (IF-8).
- **IF-11 (IQ-84)** is now a check at the mount, in §9.
- §8 gives each question its ruling.

### The commits

| Commit | What it did |
|---|---|
| `7d4286b2` | Merged `origin/main` at `4f67a9f2` (the E1 desk audit), before Amendment E. No file in common with this branch |
| `aa334947` | Amendment E, verbatim |
| `2c8af23b` | IF-2: the builder's curly apostrophes, samples 9 and 11 re-written, the builder's two new rows |
| `9bdbab55` | IF-4 to IF-6: the link's query and tap area, the forced pieces and span; the page's rows and the shoot's checks |
| `f3c56e05` | Merged `origin/main` at `a07094a9` (the E2 exam and the bench's big-move picks). No file in common |
| `6590a4db` | The review's EL1 and EL3: the apostrophe row probes past each line's own edges; the shoot's forced pieces must differ by their grounds |
| `9e44d165` | The refuters' points: the probe's comment says what a fixed probe reaches; the shoot's header names the grounds check |

The report and the re-taken pictures follow in one docs commit, which touches only `docs/`.

**The files Amendment E changed**, against `36c2aa31`:

| File | Lines |
|---|---|
| `docs/specs/20261209_FILM_ROOM_IDEA_PAGE_RUNNING_STATE_SPEC_V1_1_AMENDMENT_E.md` | +68, new |
| `scripts/idea-page/build-sample-views.mjs` | +6 −4 |
| `scripts/idea-page/build-sample-views.test.js` | +51 −2 |
| `src/components/IdeaPage/__fixtures__/ideaView.09.thesis-in-full.json`, `ideaView.11.three-night-kinds.json` | one line each |
| `src/components/IdeaPage/ideaPageStyle.js` | +15 −9 |
| `src/components/IdeaPage/IdeaPageChart.jsx` | +5 −3 |
| `src/components/IdeaPage/IdeaPage.jsdom.test.jsx` | +62 −14 |
| `scripts/idea-page/harness/shoot.mjs` | +52 −11 |

No file of the hub, the Practice Field or the app changed.

### The rows

| File | At `36c2aa31` | Gone | New | Now | Changed |
|---|---|---|---|---|---|
| `IdeaPage.jsdom.test.jsx` | 415 | 2 | 3 | 416 | 2 |
| `build-sample-views.test.js` | 70 | | 2 | 72 | 1 |
| `ideaPageModel.test.js` | 473 | | | 473 | |
| `ideaPageSpread.test.js` | 66 | | | 66 | |

The census matched each row's block by its full name, as in §6.1. No row that kept its name and block reads a new or changed helper. The folder holds 1,027 rows, all passing.

- **Gone: two names, both renamed. The rows run on.**
  - IE-8's row is now "IE-8, IF-6: …", with the empty pieces' new drawing (`IdeaPage.jsdom.test.jsx:2125`).
  - IE-9's row is now "IE-9, IF-4: the link is drawn below 900 px …" (`:2180`).
- **New in the page's file: IF-5's row** (`:2192`). It checks:
  - the link's padding, type and line height, which sum to 44 px;
  - that nothing in its own style sets a minimum or maximum height, or a margin;
  - its four attributes alone, and its words as the chosen pin's fact.
- **Changed in the page's file:**
  - **Row 6's stylesheet guard** (`:1253`). The link's rule may stand only under the wide layout's edge. The forced rule alone may write a line or a margin, and then only on the empty pieces. Its seven new plants are:
    - Amendment D's query back;
    - a query up to 1280;
    - the link hidden under the right query, by `display` or by `visibility`;
    - another container's query;
    - a forced margin on a ring;
    - the span's rule with a `display` beside it.
  - **ID-15's row** (`:1939`). It checks the span's own rule, and that its weight outranks the strokes' rule, with a control.
- **New in the builder's file: two IF-2 rows** (`build-sample-views.test.js:319`, `:337`). One reads every line `NEW_LINES` can write, with planted controls. The other reads the two re-written samples, and every string of every sample, for a straight apostrophe.
- **Changed in the builder's file: IE-4's row** (`:286`), for the curly apostrophe.

### The battery

**21 mutants, B342 to B362.** Each was written for one or more of the 8 new or changed rows, and counts as killed only when each of those rows fails. They ran on two LF trees of `f3c56e05`. The builder's six then ran again on a tree of `9e44d165`.

| Mutants | Change | What they plant |
|---|---|---|
| B342 to B346, B362 | IF-2 | A straight apostrophe: in "that night's check", in the thesis label, in a legend entry, in a third arm of "Held through", past a move of −1, and past nine further pins. B362 is the lens's P6 |
| B347 to B349 | IF-4 | Amendment D's 340 px query back; a query widened past 900; the link drawn at every width |
| B350 to B353 | IF-5 | Padding of 4 px; padding cut below; a line height of 1.2; an `aria-label` |
| B354 to B356 | IF-6, the span | Its rule removed; its selector cut, so the strokes' rule outranks it; the span in `CanvasText` |
| B357 to B361 | IF-6, the pieces | `GrayText` back; no −1 px margin; a 2 px line; a line on filled pieces too; a margin in the piece's own style |

**The verdicts.**
- **The first run:** 19 of 20 killed. **B346 survived:** the IF-2 row called each line with 0, 1, 2 and −1 alone, so it never read a move below −1. That is the review's EL1.
- **After the fix:** once the row's probe was widened, B346 died, and so did the lens's P6, added as B362. At `9e44d165` the builder's six were all killed.
- **B347 to B361** ran at `f3c56e05`. Every file of the page's folder is byte-identical at `9e44d165`, by blob hash, so their verdicts stand.

**21 of 21 killed. Each of the 8 rows fails under at least one mutant.**

### The review

One lens read the diff from `36c2aa31` to `f3c56e05`, on its own snapshot tree. It filed four findings and no defect in the code. Each finding went to its own refuter, asked to show it wrong. None was refuted.

| # | Finding | Refuter | What followed |
|---|---|---|---|
| EL1 | The IF-2 row called each line with 0, 1, 2 and −1 alone. So a straight apostrophe on a branch past those passed every row: the lens's plant, "it's late" past nine further pins, left 72 of 72 green | **Confirmed in part, a nit.** The probe reaches every branch of today's lines, so the row does what IF-2 asks today. Its comment claimed more than any fixed probe can | The probe now reaches past each line's own edges: small and large values, whole and part, either side of 0. It has two planted controls for exactly that case, and its comment says what a fixed probe reaches (`build-sample-views.test.js:295-303`). B346 and B362 die |
| EL2 | Sample 1's names at 390, with the design's bars, end 0.8 px past the first screen. The shoot records the first screen but never faults on it | **Confirmed in part.** The real shoot reads exactly 785.8 against 785, and the 51 px is all the link and its gap. The shoot was never asked to fault on the first screen, and 320 is past it by ruling (ID-5). So the gap is the report's §9 line, not the rows | Reported first in this section, with §9 updated and IQ-85 asked. Nothing built |
| EL3 | The shoot's "drawn alike" check could not fire on its own. Once each piece was drawn as ruled, the two kinds' drawings always differed by their lines, so it never tested that the two kinds differ | **Confirmed, a nit.** Only a hand-made string, which no browser returns, made it fire alone | The check now compares the grounds alone, and also faults when the palette's ground and text colours are one colour (`shoot.mjs:784-785`). It fires alone on such a palette, and plant 3 below shows it live |
| EL4 | The empty pieces' 1 px line fills the bar's gaps: neighbours' lines overlap by 0.5 px. At 320, on 60-piece bars, the empty run may look heavier than the filled one | **Confirmed in part, informational.** The geometry holds, measured at 390. At 320 it is computed: on 60-piece bars, inside the 6 px band, the empty run carries 0.58 of ink against the filled run's 0.42. Within IF-6's letter. An inset line would leave no ground at 1.08 px and break IF-6 | Nothing built. IQ-86 |

**EL3's refuter added one point.** Neither the old check nor the new one would catch two grounds that are close rather than equal, which was B3's worry under Amendment D. Under the ruled drawing, the two grounds are the palette's own text and ground colours: 21:1 in the shoot's palette.

**The lens also checked, and found nothing:**
- Ten planted defects, each red by the rows. Among them were the span's rule without `!important`, and an extra forced `Highlight` rule on the chart's paths.
- The span rule's weight against the strokes rule: (0,3,1) against (0,2,2), both `!important`.
- The −1 px margin in the bar's flex geometry, and the shoot's 0.02 px tolerance against the browser's 1/64 px.
- The link as a flex item: a block whatever its `display`, as wide as its words, 44 px tall.
- Tailwind: 77 new words in the reviewed files mint no CSS, while the controls `block` and `border` do.

### The shoot's new readings

The shoot ran in full at `f3c56e05`, and again at the frozen head `9e44d165` after its grounds check changed (EL3).
- Both ended with **"faults: 0"** and exit code 0, with no request refused.
- Their measures are identical, but for the time each ran.
- The pictures in §4 are from the run at `9e44d165`.

- **IF-4, where the link shows.** It is drawn on each of the seven samples with pins at 320 and at 390, and on none at 1280.
- **IF-5, its height.** It is 44 px tall on 13 of those 14 pages. On sample 9 at 320 it is 61.5 px, because its fact wraps to two lines there: 2 × 17.5 px, plus 26.5 px of padding. The shoot's check is 44 px or more (`shoot.mjs:758`).
- **The taps.** At both sizes, on sample 10, the shoot brings the link into view and taps it in its padding, 3 px under its top edge (`:562-563`). Each tap moved the history from 2 entries to 3, and the fragment to `#_r_0_`, the panel's id.
  - **At 390**, the panel's top moved from 880 px, below the 844 px window, to 537 px.
  - **At 320**, it moved from 836.2 px, below the 568 px window, to 261.2 px.
- **IF-6, forced colours.** Edge emulated forced colours: the text colour read rgb(0, 0, 0), the ground colour rgb(255, 255, 255), and the chosen item's colour rgba(5, 0, 73, 0.8).
  - **The pieces.** The foot's bar has 19 filled pieces in the text colour, with no line, and 41 empty ones in the ground colour, inside a solid 1 px line of the text colour.
  - **The pieces' boxes.** The shoot reads each piece's box with the palette forced and not.
    - Each filled piece's box is unchanged.
    - Each empty piece's box reaches 1 px past its own on every side: 2.25 × 6 px becomes 4.25 × 8. So no piece moved.
    - Pieces stand 1.5 px apart, so two empty neighbours' lines overlap by 0.5 px. The empty pieces read as a row of joined cells (§4's picture; EL4).
  - **The span** is drawn in the chosen item's colour, as the ring's outline is. The chart's other strokes, 8 now that the span is read apart, and its inks are in the text colour. The guide is at full strength.

**The new checks are live.** Three planted runs:

| Plant | At | What it plants | Faults |
|---|---|---|---|
| 1 | `f3c56e05` | Amendment D's 340 px query, padding of 4 px, the span in `CanvasText`, no −1 px margin | **16**: the link not drawn on the seven pages at 390; the link under 44 px on the seven at 320 (25.5 px, and 43 px on sample 9, whose words wrap); the empty pieces' line moving the pieces; the span's colour |
| 2 | `f3c56e05` | Empty pieces drawn like filled ones | **3**: the pieces not drawn as ruled; the two kinds alike; the empty pieces not reaching past their boxes |
| 3 | `9e44d165` | Empty pieces in `CanvasText`, their line and margin kept | **2**: the pieces not drawn as ruled; a filled piece and an empty piece sharing a ground colour |

**Against the shoot at `37f3415b`,** every line of the shoot's output is the same, except:
- the forced palette's line: 8 strokes now, with the span read apart;
- the seven samples with pins at 390: each page 51 px taller, the link drawn;
- the same seven at 320: each page 18 or 19 px taller, which is the link's 18.5 px, rounded;
- sample 1's first-screen lines;
- the taps.

### The checks

All at the frozen code head `9e44d165`, with `origin/main` at `a07094a9` merged in.

| Check | How | Result |
|---|---|---|
| **The full suite, on Linux** | WSL Ubuntu, CI's Node 20.20.2, `TZ=UTC`, 8 workers, on an install of the same lockfile (`6d01297094c2`), from a worktree of the commit | **1,789 files passed, 16 skipped. 44,178 rows passed, 230 skipped, 0 failed.** Exit code 0, in 440 s. The page's four files ran whole: 416, 473, 66 and 72 rows, all passing. The hub's guards are in it |
| **`lint:gate`** | `eslint . --config eslint.gate.config.js --max-warnings 0`, on Linux, on the same worktree | Exit code 0, with no output |
| **`--check`, by hand** | `node scripts/idea-page/build-sample-views.mjs --check`, in a clean tree | It printed `All 12 sample views match.` and exited with code 0 |
| **`vite build` against `main`** | `main` at `a07094a9`, and `9e44d165`, each from an LF archive in the same folder | 129 files each, **every one byte-identical** by MD5 |
| **The build's control** | `9e44d165` with one comment appended to the page's test file, naming `skew-y-6` and `mix-blend-difference` | Both were minted into the stylesheet, from 36,972 to 37,156 bytes, and 120 of the 129 files differ |
| **The battery** | Above | 21 of 21 killed |
| **The shoot** | Above | 36 pages, "faults: 0", at `f3c56e05` and at `9e44d165`. Three planted runs gave 16, 3 and 2 faults |
| **The committed files** | Every blob of the files Amendment E changed, read from git | No carriage return, and no escaped Unicode sequence where a character belongs |

The page's code did not change after these checks.

### Questions for the Film Room chat, after Amendment E

**IQ-85 (IF-4, IF-5): sample 1's names at 390, 0.8 px past the first screen with the design's bars.**
- **Built as ruled:** the link at 390, 44 px tall by padding. With the design's 82 px of bars, sample 1's names end at 785.8 px, against 785.
- **Option 1, accept it.**
  - 0.8 px is smaller than the doubt in the design's figures: the bars' 82 px is the design's constant, not the hub's measured header.
  - The mount measures the first screen again under its real bars (§9).
  - The chart part itself stays within, at 736.6.
- **Option 2, keep the 44 px tap area but give it less room**, by margins of −13.25 px above and below the padding.
  - The link's box would then take 17.5 px, and the names would end at 759.3 px with the bars.
  - Its tap area would lie 6.25 px over the pin legend's line above it. Below, it would fill the 13 px gap and reach 0.25 px over the names.
  - This departs from "by padding", so it is asked, not built.
- **Recommendation:** option 1.
- Which does the Film Room choose?

**IQ-86 (IF-6): the empty pieces at 320, in forced colours.**
- At 320, the bars of 60 pieces (samples 4, 9 and 10) have pieces 1.08 px wide. Each empty piece's 1 px line reaches past its own box on every side.
- **So inside the bar's 6 px band**, a run of empty pieces carries 0.58 of ink, and a run of filled ones 0.42. At 390, on sample 10's bar, it is the other way round: 0.40 against 0.60.
- **This is computed, not seen.** The shoot reads forced colours for sample 10 at 390 alone (EL4). The two kinds still differ, as IF-6 asks: solid ticks against a row of open cells.
- **An inset line would break IF-6.** That is an outline with a negative offset, or an inset shadow. At 1.08 px it would leave no ground, so an empty piece would be drawn solid, like a filled one.
- **What would lighten the empty run:** a line above and below each empty piece alone, with no sides.
- The bar is hidden from screen readers, and its count stands in words beside it ("41 sessions left").
- Keep it as built, or draw the empty pieces with a top and bottom line alone?

## 1. In plain terms

Nine rulings, built.

- **The key's date (IE-1).** When today's close is missing, the chart key reads "As of {date}" after its two figures, so the figures are not read as today's. The view sends the date, a new rule, C-21, checks it, and samples 5, 8 and 9 carry it.
- **Three new lines in the samples (IE-2 to IE-4).** The first mark's second figure reads "Gap to {fund}". A held name's distance reads "{pct} above its line". A failed night reads "{desk} could not complete that night's check."
- **Failing nights no longer cost the pins (IE-5).** When the nights part fails its own rules, the pins' nights are not read against it. A chart beside an empty nights list keeps its pins.
- **Where the chosen pin belongs (IE-6).** The chosen pin's sessions are a short teal bar on the plot's foot, and its guide runs from its mark to the bar's middle: upright when the pin did not move, slanted when the spread moved it.
- **One path for the spread (IE-7).** A pin slides along the drawn line and, through closes that are not final, along a level at the last final close's height. It never jumps a gap.
- **Forced colours outside the chart (IE-8).** The second mark and the foot's bar keep their shapes in the system's colours.
- **A link to the panel on a narrow page (IE-9).** Under the pin legend, the chosen pin's fact, as an in-page link to its panel.
- **Since Amendment E** (9 Dec):
  - the builder's apostrophes are the curly ’ (IF-2);
  - the link is drawn below 900 px, on the narrow and the phone layouts (IF-4), with a 44 px tap area (IF-5);
  - in forced colours the empty pieces are drawn in the ground colour inside a line of the text colour, and the chosen pin's span in the chosen item's colour (IF-6).

Ten of the twelve samples changed (§3); samples 6 and 7 did not. Two review lenses filed 11 findings. A refuter on its own snapshot tree checked each: 9 were confirmed in full and 2 in part, and none was refuted. Every confirmed gap in the rows is fixed (§5). The battery, the shoot, the build compare, the full Linux suite and `lint:gate` all pass (§6, §7). Questions start at IQ-74 (§8); Amendment E ruled on each of them.

## 2. Each ruling, as built

Citations are to `37f3415b`.

### IE-1: the key's date

| What | Where |
|---|---|
| **The view.** `chart.key.asOf`, "As of {date}", with the date of the last final point as the book's `dayLabel` writes it. The builder's new line is `NEW_LINES.asOf` (`build-sample-views.mjs:102`), written only when the last point is not final (`:365`). Samples 5, 8 and 9 gain it: "As of 16 Nov", "As of 12 Nov" and "As of 30 Oct" | Builder row `build-sample-views.test.js:251`. It checks each date against the last final close's session date, and that only those three samples are dated |
| **C-21.** `checkAsOf` (`ideaPageModel.js:253-270`). `asOf` is text exactly when the last point is not final and an earlier point is final, and absent otherwise. Each side is read only where it passes its own rule (RP-10). The last point counts only where it passes C-8 whole, and so does each earlier point counted as final (`pointOk`, `:208`). A malformed point is C-8's problem alone. Header lines `:6`, `:44` | `ideaPageModel.test.js` rows 2 and 3 (eight defect rows at `:342-353`), and the C-21 describe at `:524-588` |
| **The reader** keeps the date as sent, and reads `null` where the view leaves it out (`ideaPageModel.js:521`) | The C-21 describe, and the field-by-field rows for every sample |
| **The page.** The date is drawn in the key row after the two figures, in the book's second ink (`IB.ink2`), at the key's size, without wrapping inside itself (`IdeaPageChart.jsx:155`). The chart's hidden text list gains it too (`:224`) | `IdeaPage.jsdom.test.jsx:2011`, `:2014`, and the text-form rows |
| **Appendix A.** The amendment's own line adds `asOf` to Appendix A's `chart.key` row. The spec's file is not edited (IQ-81) | — |
| **What a C-21 fault drops.** Built as RP-10 has it: the chart, with its pins. The page then shows no figures rather than undated ones. An alternative is proposed, not built (IQ-74) | `ideaPageModel.test.js:538`, and row 3's dropped-part row at `:747-749` |

### IE-2 to IE-4: three new lines

- **IE-2.** `NEW_LINES.against` reads "Gap to {fund}" (`build-sample-views.mjs:76`). Seven samples carry a second figure, and each now reads "Gap to …". No line of any sample says "Against". The hub's words are untouched: the line lives in the builder alone. Row `build-sample-views.test.js:266`.
- **IE-3.** `NEW_LINES.aboveLine`, "{pct} above its line" (`build-sample-views.mjs:107`), in place of "{pct} away". Thirteen held names read it. The one name below its line, in sample 10, keeps the book's "below its line". No name's line says a percent is "away". The hub keeps "away". Row `build-sample-views.test.js:271`.
- **IE-4.** `NEW_LINES.failedNight`, "{desk} could not complete that night's check." (`build-sample-views.mjs:112`), for the idea view's nights alone. Sample 11's failed night reads "Pellow’s desk could not complete that night's check." **Since Amendment E** (IF-2), both read "that night’s check", with the curly ’. The book's `FAILED_CHECK.sentence`, `CODE_FALLBACK_NOTE`, the hub's sentence and the stored note are unchanged. The row checks that the book's sentence is still another line. Row `build-sample-views.test.js:286`. The apostrophes are a question (IQ-75).

### IE-5: C-13 beside failing nights

- **The rule.** `nightsOk` is true only when the nights part passes every one of its own rules: C-12 on each night, C-18 on the labels and C-20 against the chart (`ideaPageModel.js:283`). C-13's comparison of a pin's night with the nights runs only when `nightsOk` (`:302`). Whether a pin's night is a place (a whole number from 0) is still checked either way (`:301`). The reading is IQ-76.
- **IQ-72's case.** Sample 11 with no nights now fails C-20 alone: the nights drop, and the chart and its three pins stay. Rows `ideaPageModel.test.js:341` (row 2) and the IE-5 describe (`:589-630`). On the page, `IdeaPage.jsdom.test.jsx:2032`: the chart and three pins are drawn, the chosen pin's panel holds its fact and no night, and there is no "Last night".
- **Every way the nights can fail.** Lens A found that the first rows proved only the empty list (A1, §5). The IE-5 describe now points a pin at a night on another session while the nights fail by C-12, by C-18, and by C-20 on a list that is not empty. Each keeps the chart and its three pins. On sound nights the same pin is C-13.

### IE-6: where the chosen pin belongs

- **The span.** When a pin is chosen, a teal bar 3 px thick lies on the plot's foot from the pin's `fromX` to its `toX`. A pin whose `from` equals its `to` gets a tick one session wide, from half a session before to half a session after (`IdeaPageChart.jsx:131`, `:165`).
- **The guide** runs from the drawn mark to the span's middle, `x2 = across(span.x)` (`:160-164`). It is upright when the pin did not move and slanted when the spread moved it. It keeps ID-19's hairline dash and opacity.
- **The layer.** Both lines sit in one SVG layer with `aria-hidden` and no words (`:159`). Nothing new is said.
- **Rows.** `IdeaPage.jsdom.test.jsx:2046` covers the seven samples that draw pins, with each pin chosen in turn. It reads the span's two ends and the guide's two ends against the sessions, from `CHART_BOX`'s measures, not from the drawn span. `:2071` checks sample 10, whose first three pins are drawn off their spans, so their guides slant. `:2082` checks that with no pin there is no span and no guide.
- **The shoot** reads, at each size, how far the chosen pin's mark stands from its span's middle. It faults when the guide's end falls outside the span (`shoot.mjs:722`), and when the span or the guide's end leaves the plot's foot or the guide does not start at the mark (`:723-725`). A planted guide end outside the span gave 42 faults. §6.3 has the readings.
- **Pictures.** Sample 10 with its first pin chosen, at 320 and at 390 (§4).

### IE-7: one continuous path

- **The path.** It is the idea's drawn line and, through each run of closes that are not final, a level at the last final close's height. Before the first final close it is the zero level. The place on the path at a session `s` is the model's own place for a pin whose two sessions are both `s` (`ideaPageSpread.js:55-58`). That is the same level where `pinGeometry` already puts a pin whose session is not final. So each step lands on a place, and a gap no longer spends steps that place nothing. This replaces AD-1's stepping over a gap.
- **Unchanged.** The 30 units, the 80 steps, the check against every later pin and the stop at the entry (`ideaPageSpread.js:38-73`).
- **The ruling's rows** (`ideaPageSpread.test.js`):
  - `:319` uses sample 9 with closes 10 to 60 not final, a delisting on 40 and a sale on 41. They stand apart, each on the level at close 9's height.
  - `:332` is R40's plant. Two pins on session 30, inside a gap, no longer stand at one place.
  - `:190` checks every view whose pins move: no pin stands on a session the path does not pass.
  - Lens B found that no view of `:190` reaches the entry (B6, §5). `:215` piles three pins by the entry of sample 1: the two that cannot clear stop together at the entry's close, on the path.
- **The twelve samples' pin places don't change.** Main's spread and this one give the same places, bit for bit, on all ten samples with a chart. Row `:127` checks that only sample 10's pins move; row `:144` checks its five places.
- **Two edges** of the path are questions (IQ-83).

### IE-8: forced colours, outside the chart

- **The rule.** ID-15's one `@media (forced-colors: active)` rule (`ideaPageStyle.js:137-147`) now also reaches:
  - **the second mark.** Its ring is in `CanvasText` (`:140`) and its shaken centre is filled in `CanvasText`, both through marks on the elements (`IdeaPageParts.jsx:92-94`).
  - **the foot's bar.** Its pieces keep their own colours (`forced-color-adjust: none`), filled pieces in `CanvasText` and empty ones in `GrayText` (`ideaPageStyle.js:144-146`; the marks at `IdeaPageParts.jsx:338`).
- **The book's `LineGauge`** (the names' gauges) is unchanged, as ruled. It is a question for the book's owner (IQ-80).
- **Rows.** `IdeaPage.jsdom.test.jsx:2090`: the marks are on the elements, sample 1 shaken and sample 2 not. `:2098`: the forced rule reaches each of them. `:2116`: only the second mark and the foot carry those marks. `:1926`: ID-15's row, with the new declarations allowed. Row 5's stylesheet guard still bars a system colour outside the forced rule.
- **The shoot** reads each held ring and centre, and each piece, in forced colours, and faults when one is not in its system colour (`shoot.mjs:750-751`). §6.3 has the readings, and §4 the picture. The colours of filled and empty pieces are close in the shoot's palette (IQ-79).
- **Since Amendment E** (IF-6):
  - empty pieces are drawn in `Canvas`, inside a 1 px `CanvasText` border that a −1 px margin keeps from taking room;
  - the chosen pin's span is drawn in `Highlight` (`ideaPageStyle.js:149-152` at `9e44d165`);
  - the shoot checks that the two kinds' grounds differ.

### IE-9: a link to the panel, on a narrow page

- **The link.** It sits under the pin legend: `<a href={`#${panel}`} className="ip-to-panel" data-ip-to-panel="">` (`IdeaPageChart.jsx:211-219`). Its text is the chosen pin's own `fact`, from the view, and it follows each pin chosen.
- **The panel's id** comes from `useId` in the page (`IdeaPage.jsx:57`). It is passed to the chart block (`:89`) and to the pin panel (`:96`; `IdeaPageParts.jsx:306`).
- **Narrow only.** Two rules draw it: `.ip-to-panel { display: none; }` at every width (`ideaPageStyle.js:110`), and `display: block` below 340 px, the narrow layout's query (`:120`). Nothing new is drawn on the phone layout or the wide layout. Whether "narrow layout" should include the phone layout is IQ-77.
- **Since Amendment E** (IF-4, IF-5): one rule draws it below 900 px, on the narrow and the phone layouts (`ideaPageStyle.js:113-116` at `9e44d165`), with a 44 px tap area by padding (`IdeaPageChart.jsx:218`).
- **Nothing moves it but the browser.** It has no handler, no effect, no scroll call and no timer. A tap is the browser's own jump to a fragment, which writes the address's fragment and adds a history entry (§9, IQ-84).
- **Rows.**
  - `IdeaPage.jsdom.test.jsx:2124` covers its href, its text and the attributes it renders, for each pin chosen.
  - `:2142` checks that with no pin there is no link and no panel id.
  - `:2148` covers its two rules, with nothing on the phone or wide layout.
  - `:2158` checks that it moves nothing itself: no page module names a scroll, a focus or the fragment. The page's modules write one anchor, with these four props alone (lens B's B1, §5).
  - The tab-order row `:1014` checks the pins, then the link.
- **The request scan's allowance.** Row 5's request scan read any `href` as a request. It now allows one form: an anchor's `href` written as `#${id}`, on an anchor with no `target`, `download`, `ping` or spread props (`IdeaPage.jsdom.test.jsx:666-697`; lens B's B2). Its control plants sixteen elements whose link leaves the page or loads something. The allowance is IQ-82.
- **The shoot** checks that the link is drawn on a page under 340 px wide and nowhere else (`shoot.mjs:734-735`). At 320 it taps the link on sample 10 and faults unless the panel then stands in view and the fragment names it (`:736`). **Since Amendment E** it checks that the link is drawn below 900 px and is 44 px tall, and it taps the link at 390 too (`shoot.mjs:756-758` at `9e44d165`).

**Unchanged:** IC-1's order. The thesis stays above the chart at 320.

## 3. The samples whose bytes changed, and why

The builder was re-run with `--write` after IE-1 to IE-4. `--check` was then run by hand at `37f3415b`:

```
$ node scripts/idea-page/build-sample-views.mjs --check
All 12 sample views match.
exit code: 0
```

Every sample passes the checker as it stands, but sample 12, whose faults are planted (row 1, `ideaPageModel.test.js:55`). The changes, field by field, against `main`:

| Sample | IE-1, "As of" | IE-2, "Gap to" | IE-3, "above its line" | IE-4, the failed night |
|---|---|---|---|---|
| 01 full-page | | XLI | 1 name | |
| 02 no-shakes-yet | | its fixed basket | 3 names | |
| 03 name-tiles | | XLB | 2 names | |
| 04 shakes-not-live | | XLE | 1 name | |
| 05 last-close-not-final | "As of 16 Nov" | | | |
| 06 entering | unchanged | | | |
| 07 bought-today | unchanged | | | |
| 08 selling-and-waiting | "As of 12 Nov" | | 1 name | |
| 09 thesis-in-full | "As of 30 Oct" | | 1 name | |
| 10 five-of-eight-pins | | XLK | 1 name | |
| 11 three-night-kinds | | XLP | 2 names | night 1 |
| 12 unknown-field-and-bad-part | | XLI | 1 name | |

Why:
- **"As of"** comes only where the last close is not final and an earlier one is: samples 5, 8 and 9. Every other chart's last close is final, and samples 6 and 7 have no chart.
- **"Gap to"** comes wherever the first mark has a second figure: the seven samples named.
- **"above its line"** comes wherever a held name stands above its line: thirteen names in nine samples. Sample 10's one name below its line keeps the book's words, and sample 5's one name has no distance.
- **The failed night** is sample 11's alone: it is the only sample with a failed night.
- **Samples 6 and 7** carry none of these: an idea on its entry day, and one bought today, have no chart, no second figure and no held name's distance.

Lens A's refuter applied IE-1 to IE-4 by hand to `main`'s samples and matched the result byte for byte. The full suite's builder row runs `--check` too (§7).

## 4. The pictures

All in `docs/audits/assets/idea-page-i2b/`.
- The seven pictures Amendment E's changes touch are from the shoot at `9e44d165` ("After Amendment E").
- The rest are from the final shoot at `37f3415b` (§6.3).
- The page draws in the app's dark palette, except the forced-colours pictures.

**IE-1, "As of": samples 5 and 9 at 390.** The key row reads "As of 16 Nov" and "As of 30 Oct" after its two figures, in the second ink.

![Sample 5's chart at 390, its key dated "As of 16 Nov"](assets/idea-page-i2b/s05-390-chart.png)
![Sample 9's chart at 390, its key dated "As of 30 Oct"](assets/idea-page-i2b/s09-390-chart.png)

**IE-6, the span and the guide: sample 10 with its first pin chosen, at 320 and 390.** That shake spans 29 to 30 Oct. The spread drew it back on an earlier dip, so its guide slants from the mark to the middle of the teal tick on the plot's foot. The link to the panel stands under the legend at both sizes since Amendment E (IF-4), and its tap area is 44 px tall (IF-5).

![Sample 10's chart at 320, its first pin chosen: the slanted guide, the tick on the foot, and the link under the legend](assets/idea-page-i2b/s10-320-pin0-chart.png)
![Sample 10's chart at 390, its first pin chosen: the slanted guide, the tick on the foot, and the link under the legend](assets/idea-page-i2b/s10-390-pin0-chart.png)

**IE-4, IF-2: sample 11 at 390, its failed night chosen.** The pin panel reads "Pellow’s desk could not complete that night’s check.", with both apostrophes curly.

![Sample 11's pin panel at 390, the delisting on its failed night chosen](assets/idea-page-i2b/s11-390-pin1.png)

**IE-3: sample 3 at 390.** Its names read "13.0% above its line" and "0.7% above its line".

![Sample 3's names at 390](assets/idea-page-i2b/s03-390-names.png)

**IE-2: sample 4 at 390.** The first mark's second figure reads "Gap to XLE".

![Sample 4's first mark at 390](assets/idea-page-i2b/s04-390-so-far.png)

**IE-9, IF-4: sample 10 at 320 and at 390, after a tap on the link.** The link stands in the chart pictures above. A tap jumped the page to the chosen pin's panel, and the window then shows the panel whole.
- **At 320**, the panel's top stood at 836.2 px before the tap, below the 568 px window, and at 261.2 px after it.
- **At 390**, it stood at 880 px, below the 844 px window, and at 537 px after it.

![Sample 10 at 320 after a tap on the link: the panel in view](assets/idea-page-i2b/s10-320-link-tapped.png)
![Sample 10 at 390 after a tap on the link: the panel in view](assets/idea-page-i2b/s10-390-link-tapped.png)

**IE-8, forced colours: sample 10 at 390, the top of the page and the foot.** The held mark, "Held through 7 shakes", keeps its ring and centre in the system's text colour, as does every line of the chart. The chosen pin, 11 to 12 Nov, keeps its ring as an outline in the chosen item's colour, and its span on the plot's foot now takes that colour too (IF-6). The link stands under the legend, in the system's link colour (IF-4). The foot's bar draws filled pieces in the text colour, and empty ones in the ground colour inside a line of the text colour (IF-6).

![Sample 10 at 390 in forced colours: the top of the page, with the held mark](assets/idea-page-i2b/s10-390-forced-top.png)
![Sample 10's foot at 390 in forced colours](assets/idea-page-i2b/s10-390-forced-foot.png)

## 5. The review

Two lenses read the diff at `ed87c75b`, as the amendment asks:
- **Lens A:** the contract and the samples (IE-1 to IE-5), with test integrity.
- **Lens B:** the drawing and access (IE-6 to IE-9).

They filed 11 findings. Each went to its own refuter, on its own snapshot tree of `ed87c75b`, asked to show the finding wrong. None was refuted.

| # | Finding | Refuter | What followed |
|---|---|---|---|
| A1 | IE-5 was proven only for an empty nights list. The row with a malformed night could not fail, because sample 11's pins already match their nights. Two mutants survived: the rule before IE-5 with an empty-list pass-over, and a C-18 failure not counted | Confirmed. Both mutants pass all 1,025 rows of the four files | Rows: three failing-nights cases on a pin pointed at another session (`06cd0515`) |
| A2 | The malformed-last-point row could not fail under a weakened guard (`!isPlain` in place of `!pointOk`) | Confirmed. M1, the guard removed, dies only by crashes in four older rows | Rows: sample 1 with its last point's `final = 'no'`; sample 5 with its last point marked final and malformed (`06cd0515`) |
| A3 | The malformed-earlier-final row proved neither half of its title | Confirmed. Both mutants pass all three files | Rows: the date still asked for beside a malformed final point; a malformed point that is the only one marked final is not read as final (`06cd0515`) |
| B1 | The link's "no handler" check read the rendered attributes, where React writes no handler. `onClick={(e) => e.preventDefault()}` on the link, which stops the jump, passed all 955 rows | Confirmed | Rows: the page's modules write one anchor, with four props alone, read from the source. A planted handler, pointer handler, spread or extra prop is seen (`37f3415b`) |
| B2 | The request scan's new allowance read only the `href`. Beside it, `target`, `download` and `ping` passed, and each makes a request from a local page. Also, older than this change, a namespaced `xlink:href` passed | Confirmed in a local headless Edge: a GET in a new page, a download, a POST | The allowance now refuses all three and spread props. `ping` is a resource attribute, and namespaced names are read. All are planted (`37f3415b`) |
| B3 | In forced colours, filled and empty pieces read rgb(0,0,0) and rgb(96,0,0), 1.50:1 between them. The shoot checks each piece's own colour, not that they differ. The span is `CanvasText` while the chosen ring is `Highlight` | In part: the numbers are exact, but "hard to tell apart" is overstated. They also differ in hue and in order, and each stands 14:1 or more from the ground. The span and ring differ in value, but navy against black is 1.10:1 | A question (IQ-79) |
| B4 | The link writes the `useId` value into the address and adds a history entry. Back then scrolls rather than leaving. A reloaded address carries an id that depends on mount order | In part: all confirmed, but whether a reload would scroll to another element depends on load timing | "For the mount" (§9) and IQ-84 |
| B5 | The shoot's guide-end fault cannot see a span drawn at the wrong sessions, since the guide follows the same span | Confirmed. The jsdom IE-6 rows catch that defect independently: 8 rows fail | Nothing to change: the shoot does what IE-6 asks, and the jsdom rows hold the span's place |
| B6 | No view of the "no pin on a session the path does not pass" row reaches the entry, so its lower bound is never tested | Confirmed. The flat view's row "a pin never slides past the first close" does hold the stop | Row: three pins by sample 1's entry (`37f3415b`) |
| B7 | The stylesheet guard missed rules that reach the link by `[href]`, `:any-link` or a class prefix | Confirmed. All 415 rows pass with each | The guard reads `[class…]`, `[href]`, `:any-link`, `:link`, `:visited` and `:target`, and plants six such rules (`37f3415b`) |
| B8 | Evidence for IQ-77: at 390 the panel's content is below the first screen, so IE-9's reason holds there too. The link's name equals the chosen pin's button's. On a narrow page the fact is heard four times. Its tap target is 25.5 px tall | Confirmed | IQ-77 and IQ-78 |

Lens A also confirmed several things:
- `--check` matches.
- The samples equal a hand application of IE-1 to IE-4, and samples 6 and 7 are unchanged.
- The three dates are right.

Lens B confirmed several more:
- **IE-6's geometry**, with the guide's start within 0.01 px of the mark and its end on the span's middle at every size.
- **IE-7's edge cases.** It ran a gap at the start, gaps at the end, two pins on session 0 and a lone final close inside a gap. Main's and this spread give the same places on all ten charted samples.
- **IE-8's reach.** No change touches the Practice Field or `LineGauge`.
- **IE-9.** The link's href and text, the tab order, and nothing drawn at 390 or 1280.

Amendment E's review, one lens and a refuter for each of its four findings, is in "After Amendment E".

## 6. The rows, the battery and the shoot

### 6.1 The rows

| File | On `main` | Gone | New | Now | Changed | Reads a changed helper |
|---|---|---|---|---|---|---|
| `ideaPageModel.test.js` (I1's) | 446 | 1 | 28 | 473 | 24 | 212 |
| `build-sample-views.test.js` (I1's) | 66 | | 4 | 70 | | |
| `ideaPageSpread.test.js` | 54 | 20 | 32 | 66 | | 6 |
| `IdeaPage.jsdom.test.jsx` | 371 | 7 | 51 | 415 | 43 | 10 |

The census matched each row's block against `main`'s by its full name. "Changed" counts a row whose own block changed. "Reads a changed helper" counts a row whose block is the same but names a top-level binding that is new or changed. In I1's file, all 212 of those read only the rule tables (`DEFECTS`, `ALLOWED`), to which C-21 and IE-5 added lines. The folder now holds 1,024 rows, all passing.

**Gone from `main`: 28 row names.** None of them is a check dropped. Rows are matched by full name, so a renamed row counts as one gone and one new.
- **25 were renamed, and their rows run on.**
  - The tab-order row of each of seven samples now ends "then the link to the panel (IE-9)".
  - "every rule from C-1 to C-20 has a row" now reads C-21.
  - In the spread's file, "on the idea's drawn line" now reads "on the path" (IE-7). That covers seven sample rows and the six moving views, which gained two views beside them.
  - AD-1's four planted rows, which stepped a pin over a gap, became IE-7's: the pin now slides along the level.
- **3 went for good:** the spread's sample row for samples 2, 8 and 12. Those samples have no pins, so the row checked nothing there. The row now runs only on the samples that draw pins, and checks that it found them (`06cd0515`).

**Rows to cover: 198.** That is every new and changed row, and every helper row outside those 212.

### 6.2 The battery

**82 mutants, B260 to B341.** Each was written for one or more new or changed rows. It counts as killed only when each of those rows goes red, not merely its group.

**How it runs.** The battery plants each mutant alone in a fresh LF tree of `37f3415b`. It runs the test file the mutant names, under `TZ=UTC`, and judges by vitest's exit code and by which rows failed. It restores the files before the next mutant. Four trees ran at once.

**Where the mutants come from.**
- B260 to B273 and B326 to B330, B341: the model, C-21 and IE-5. B326 to B330 are lens A's survivors (A1 to A3): each now dies.
- B274 to B278 and B340: the builder's four new lines and `--check`.
- B279 to B285 and B339: the spread, IE-7.
- B286 to B325: the page, IE-1 and IE-5 to IE-9. These include the scans' controls.
- B331 to B338: lens B's fixes (B1, B2, B7).

**The verdicts.** All 82 were killed by the rows each was written for. None survived, broke or was skipped. The most rows a mutant ran was 473, the model's file. The fewest was 66, the spread's.

**Every new or changed row fails under at least one mutant.** That is 198 rows (§6.1), counted from each mutant's final run alone.

**The first run, and what changed after it.** 73 mutants were killed at once. Seven were partial: rows they were written for stayed green. None of the seven needed a change to the code or the rows; each mutant, or its list of rows, was aimed wrong.
- **B274 to B277** changed the sample files. The builder's rows read the builder's own output, so they could not see that. All four now change the builder's lines, and die. B340 keeps the file mutant: `--check` from the command line and row 8's byte-for-byte row see it.
- **B278** listed the `--check` row at `build-sample-views.test.js:314`, which builds its own files, so a builder mutant cannot fail it. It now lists the command-line row (`:336`), which it fails.
- **B279**, main's spread restored, listed two rows that hold under main's spread too, because sample 9's gap is at its end. B280 to B285 kill both rows.
- **B296**, the guide's start moved to the span's middle, listed the IE-6 row of every sample. That move shows only where a pin moved, which is sample 10 alone.

All seven were run again as amended, and each was killed. The coverage check then found one row that no mutant failed: "a key of null is C-8's problem alone" (`ideaPageModel.test.js:556`). B341 reads C-21 outside the key's guard, and that row fails under it.

**The trees.** Afterwards each of the four matched `37f3415b`'s blobs, file for file, in the page's folder and the harness's.

### 6.3 The shoot

The shoot ran in full at the frozen head `37f3415b` (`scripts/idea-page/harness/shoot.mjs`), in headless Edge on 9 Dec: 12 samples at three sizes, 36 pages.
- It ended with **"faults: 0"** and exit code 0.
- No request was refused, and there was no console error or warning.
- Segoe UI drew the words and Consolas the figures.
- The keyboard walks of samples 10 and 11 pressed each pin in turn, with the right night.

**IE-6's readings.** At each size the shoot chooses each pin in turn and reads its span and guide: 14 chosen pins a size, 42 in all.

| Measure | Result over the 42 |
|---|---|
| The guide's start from the mark's centre | 0.01 px at most |
| The guide's end from the span's middle | 0 px |
| The guide's end and the span, from the plot's foot | 0 px |
| A guide's end outside its span (the new fault) | none |
| The narrowest span | 4.54 px: one session, at 320 |

How far the chosen pin's mark stands from its span's middle, in px:

| Sample 10 | Pin 0 | Pin 1 | Pin 2 | Pin 3 | Pin 4 |
|---|---|---|---|---|---|
| 320 | −6.83 | −5.69 | −3.41 | −0.01 | 0 |
| 390 | −8.45 | −7.04 | −4.22 | −0.01 | 0 |
| 1280 | −17.89 | −14.91 | −8.94 | −0.01 | −0.01 |

Sample 10's first three pins are the only pins the spread moves (§2, IE-7), and their guides slant. Every other chosen pin, 11 a size, stands within 0.01 px of its span's middle, with an upright guide.

**The fault is live.** The control was a planted guide at `37f3415b` whose end stands one unit of the chart past its span's right end: 0.81 px at 320, 1.01 px at 390, 2.13 px at 1280. The shoot then gave **"faults: 42"**, one for each chosen pin at every size, and exit code 1.

**IE-8's readings.** Edge emulated forced colours. The text colour read rgb(0, 0, 0), the chosen item's colour rgba(5, 0, 73, 0.8), and the system's grey rgb(96, 0, 0).
- The chosen pin's ring is a solid 2 px outline in the chosen item's colour, and no ring keeps its shadow.
- The chart's 9 strokes and its inks are all in the text colour, and so is the span. The guide is at full strength.
- The held mark's ring and centre are in the text colour.
- The foot's bar has 19 filled pieces in the text colour and 41 empty ones in the grey.
- **Since Amendment E** (IF-6), the empty ones are in the ground colour inside a 1 px line of the text colour, and the span is in the chosen item's colour. The shoot now reads the span apart from the strokes, so it counts 8 strokes.

**IE-9's readings.**
- The link is drawn on every page with pins at 320 and on none at 390 or 1280.
- At 320 sample 10's link is 207.2 × 25.5 px.
- A tap on it moved the history from 2 entries to 3 and the fragment to `#_r_0_`, the panel's id. It brought the panel's top from 834.7 px, below the 568 px window, to 260.7 px.
- **Since Amendment E** (IF-4, IF-5), the link is drawn at 390 too. It is 44 px tall, or 61.5 px where its words wrap. The taps at 320 and 390 are in "After Amendment E".

**Against this branch's earlier full shoot, before the review,** every page's line is the same, but for the order in which the span offsets are printed, now pin by pin.

**Against I2's report.**
- The pins' measures are the same: the shared areas, each pin's own share of its button, and the chosen ring's reading (IQ-63).
- What moved is the link. At 320, sample 1's plot and legend still end at 576.6 px. The link under the legend adds 30.5 px (25.5 px tall, and the 5 px gap), so the chart part now ends at 607.1 px. ID-5's figures in §9 are updated for it.

## 7. The checks

All at the frozen code head `37f3415b`. The docs commit after it touches only `docs/`. Amendment E's checks, at `9e44d165`, are in "After Amendment E".

| Check | How | Result |
|---|---|---|
| **The full suite, on Linux** | WSL Ubuntu, CI's Node 20.20.2, `TZ=UTC`, 8 workers, on an install of the same lockfile, from a fresh worktree of the commit | **1,786 files passed, 16 skipped. 44,040 rows passed, 229 skipped, 0 failed.** Exit code 0, in 461 s. The page's four files ran whole: 473, 70, 66 and 415 rows, all passing. The hub's guards are in it |
| **`lint:gate`** | `eslint . --config eslint.gate.config.js --max-warnings 0`, on Linux, on the same worktree | Exit code 0, with no output |
| **`--check`, by hand** | `node scripts/idea-page/build-sample-views.mjs --check` | "All 12 sample views match.", exit code 0 (§3) |
| **`vite build` against `main`** | `main` at `75d5e18a`, and `37f3415b`, each from an LF archive in the same folder, so the maps name the same paths | 129 files each, **every one byte-identical** by MD5 |
| **The build's control** | `37f3415b` with one comment appended to the page's test file, naming two Tailwind utilities (`skew-y-6`, `mix-blend-difference`) | Both were minted into the stylesheet, from 36,972 to 37,156 bytes. Its hash moved, and 120 of the 129 files differ. So the compare can see a change that reaches the build |
| **The battery** | §6.2 | 82 of 82 mutants killed; 198 of 198 rows to cover fail under one or more |
| **The shoot** | §6.3 | 36 pages, "faults: 0". Its guide-end control gave 42 faults |
| **The committed files** | Every blob of the branch's changed files, read from git | No carriage return, and no escaped Unicode sequence where a character belongs |

The page's code was frozen before the battery, the shoot, the suite and the build, and did not change after them.

## 8. Questions for the Film Room chat

**Amendment E ruled on all eleven** (IF-1 to IF-11). Each question below ends with its ruling. Two new questions, IQ-85 and IQ-86, are in "After Amendment E".

**IQ-74 (IE-1): what a C-21 fault drops.**
- **Built:** as RP-10 has it. The chart goes, with its pins, so the page shows no figures rather than undated ones (`ideaPageModel.test.js:538`).
- **Proposed, not built:** drop the key row alone, that is its two figures and its date, and keep the line, the pins and the dates under the plot. A missing or wrong date misleads only through the figures it dates. The line and the pins stand at their sessions, and the dates under the plot name those.
- **The cost:** a new kind of partial drop, a piece inside the chart part, which RP-10 does not have today.
- **Recommendation:** keep RP-10. The view writes `asOf` from the same points the checker reads, so a C-21 fault means a broken writer, and a missing chart is the plainer signal.
- **Ruled, IF-1:** keep RP-10, the chart goes with its pins. Nothing changed.

**IQ-75 (IE-4): the apostrophes.**
- The ruling's sentence has a straight apostrophe ("that night's").
- The desk's name comes from the view with a curly one ("Pellow’s desk").
- So sample 11's sentence mixes the two. The book's old sentence did the same ("today's").
- **Built as written.** Should the idea view's new lines use ’?
- **Ruled, IF-2:** the curly ’ in every apostrophe of the builder's own lines. Built ("After Amendment E").

**IQ-76 (IE-5): what "the nights part fails its own rules" covers.**
- **Built:** any of the nights' own rules. That is C-12 on any night, C-18 on the labels, or C-20 against the chart: the same failures that drop the nights part (`ideaPageModel.js:283`).
- **The effect:** one malformed night passes over every pin's night, not only the pins on that night.
- **The narrower reading** would compare every pin whose own night passes C-12. That was close to the rule before IE-5, which lens A's mutant N4 rebuilt. Under it a C-18 or C-20 failure would still drop pins through C-13.
- Ratify the built reading?
- **Ruled, IF-3:** ratified, any of the nights' own rules. Nothing changed.

**IQ-77 (IE-9): does "the narrow layout" include the phone layout?**
- **Built:** below 340 px, the page's narrow layout (`NARROW_BELOW_PX`, `ideaPageStyle.js:39`). The phone layout, 340 to 899 px, draws nothing new.
- **The ruling's reason also holds on the phone layout.** At 390 × 844, sample 10's panel starts at 829 px, so its words are below the first screen (lens B's B8; the shoot's measures). The names and "Last night" stand between the chart and the panel there too.
- **To draw it below 900 px instead** would change one rule's query.
- Which does the Film Room mean?
- **Ruled, IF-4:** below 900 px, the narrow and the phone layouts. Built ("After Amendment E").

**IQ-78 (IE-9): the link's name and size.**
- **Its name.** The link's accessible name is the chosen pin's fact, the same as the chosen pin's button's, with nothing to say it leads to the panel. On a narrow page a screen reader in browse mode meets the fact four times:
  - the pin's button;
  - the link;
  - the chart's hidden list, just after it;
  - the panel.
  "No new words" rules out a hint.
- **Its size.** It is 25.5 px tall against the pins' 44 px (the shoot, sample 10 at 320).
- May it take a 44 px height, which needs no words? And may it name where it goes, with words the page already has?
- **Ruled, IF-5:** a 44 px tap area by padding, with no new words. The name stays the pin's fact; the repetition is accepted, and VoiceOver checks it at the mount (ID-18). Built ("After Amendment E").

**IQ-79 (IE-8): forced colours, the foot's pieces and the span.**
- **The pieces.** In the shoot's forced palette, filled pieces read rgb(0, 0, 0) and empty ones rgb(96, 0, 0): 1.50:1 between them, by the WCAG formula. They also differ in hue and in order, and each stands at least 14:1 from the ground. The shoot checks each piece's own colour, not that the two differ (lens B's B3).
- **An alternative:** empty pieces in `Canvas` with a `CanvasText` border.
- **The span.** In forced colours the span is drawn in `CanvasText`, by the chart's line rule, while the chosen ring is an outline in `Highlight`. Should the span follow the ring?
- **Ruled, IF-6:** both adopted. The empty pieces in `Canvas` with a `CanvasText` border; the span in `Highlight`; the shoot checks that filled and empty differ. Built ("After Amendment E").

**IQ-80 (IE-8): `LineGauge`, for the book's owner.**
- The names' gauges are the book's `LineGauge`, unchanged, as ruled. In forced colours they still lose their colours, as IQ-68 recorded.
- Will the Practice Field give `LineGauge` its own forced-colours rule?
- **Ruled, IF-7:** asked of the Practice Field. Nothing to do here.

**IQ-81 (IE-1): Appendix A.**
- The amendment says Appendix A's `chart.key` row gains `asOf`. The amendment wins over the spec and is committed verbatim, so it carries the row, and the spec's file was not edited. Lens A found nothing else that needs it.
- Should the spec's Appendix A take the row in place at the next version?
- **Ruled, IF-8:** the amendment carries the row for now, and Appendix A takes it when the spec is next re-issued as a whole version. The spec's file is not edited.

**IQ-82 (IE-9): the request scan's allowance.**
- Row 5's request scan read any `href` as a request. It now allows one form: an anchor's `href` written as `#${id}`, on an anchor with no `target`, `download`, `ping` or spread props (`IdeaPage.jsdom.test.jsx:666-697`).
- At the mount the hub's walk stops at the page as a permitted terminal (§9), so this row is what holds the page.
- Ratify the allowance?
- **Ruled, IF-9:** ratified.

**IQ-83 (IE-7): two edges of the path.**
1. **Where the line resumes after a gap,** the path steps from the level up or down to the line's first close there. A pin sliding back past that close drops onto the level at once. This follows the ruling's definition, and `ideaPageSpread.js:16-21` says so.
2. **A pin starts where the model puts it.** That is off the path only where the middle of its two sessions falls in a gap and a later close, by its second session, is final. The model sets it at that close's height, while the path's level is the height of the close before the gap. Shakes span two final closes, so only a planted view does this. Once such a pin moves, it stands on the path.

Ratify both, or should the model put such a pin on the level?

**Ruled, IF-10:** ratified, both. The model keeps its placement.

**IQ-84 (IE-9): the address after a tap.**
- A tap writes the panel's id into the address as its fragment (`#_r_0_` on the harness) and adds one history entry. Back then returns to the top of the page rather than leaving it.
- A reloaded or shared address carries an id that React assigns in mount order. On another mount it may name nothing, or another element.
- The ruling asked for an in-page anchor with no handler, so this is built as ruled (lens B's B4).
- Accept it, or should the mount own the jump?
- **Ruled, IF-11:** accepted as built. It becomes a check at the mount (§9).

## 9. For the mount

**Updated for Amendment E** (IF-4, IF-5, IF-11). The page's citations here are to `9e44d165`. The hub's guard file has not changed since `f0dd1f70`, so its citations stand.

**What the Command Center passes in.** One prop, `view`: one idea's view object, as the server sends it. The page reads it through the model's reader once per view (`IdeaPage.jsx:55`). Nothing else is read: no context, no store, no URL.

**What the mount decides.**

- **An unreadable view draws nothing.** The page returns `null` (`IdeaPage.jsx:58`; IC-12). The mount shows its own fallback when `readIdeaView(view).readable` is false, or simply when the page draws nothing.
- **A view the reader reads in part draws the rest.**
  - Since C-20 (ID-29), a view whose newest night is not its chart's last point's loses its nights. The page draws its chart and pins, and no "Last night". The Practice Field accepts one window: between a close row committing and the desk's check landing, the newest night reads as unchecked, normally for under a minute.
  - Since IE-5, nights that fail their own rules no longer cost the pins.
  - Since C-21 (IE-1), a key whose date is missing or wrong drops the chart, with its pins (IQ-74).
- **Key the page by its idea,** using the view's `slot` and `place`. Which pin is chosen is the page's only state, and the page keeps it by what the pin is: its kind, its two sessions, and how many pins before it share those (`IdeaPage.jsx:45-52`, `:64-67`; ID-22).
  - A new view of the same idea keeps the same pin chosen, wherever its list moved it.
  - When that pin is gone, the opening pin is chosen.
  - A different idea drawn without a new key would keep a pin of the same kind on the same sessions chosen. Keying by idea starts each idea afresh.
- **The back link, the page's padding and the bottom navigation are the mount's.** The page draws edge to edge of its box, with no outer padding. The design's frame pads it `2px 14px 26px` on a phone (`F9Run`). The harness pads it 14 px, and 24 px from 900 px wide (`scripts/idea-page/harness/main.jsx:32-33`).
- **The address's fragment (IE-9, IF-11).** Below 900 px, a tap on the link under the legend is the browser's own jump to the panel. Since IF-4 that is every phone width, 390 included, not only under 340.
  - It writes `#` and the panel's id into the address and adds one history entry. The id comes from React's `useId` (`IdeaPage.jsx:57`); on the harness it is `#_r_0_`.
  - Back then returns to the top of the page instead of leaving it.
  - A reloaded or shared address carries an id that depends on mount order (IQ-84).
  - No module under `src/` names `hashchange`, `HashRouter` or `location.hash` to route by.
  - **A check at the mount (IF-11):** after a tap, Back must stay inside the page and must not break the hub's own Back. If it does, the mount slice owns the jump.
- **Re-measure on an iPhone** (ID-12): where the first mark's figures stack, in Apple's monospace fonts. **Check the lists and the link in Safari with VoiceOver** (ID-18). IF-5 accepts that the chosen pin's fact is heard again on the link; VoiceOver checks it at the mount. **Check a late view** (ID-25): the today date on its own line, past half the sessions.

**What the mount must not wrap around the page.**

- **Nothing that sizes it to its content.** The layout switches on the page's own width, through a container query on its root (`ideaPageStyle.js:90`): narrow below 340 px, wide from 900 px (`ideaPageStyle.js:39-40`). The link to the panel is drawn by one query alone, below the wide layout's edge (`:114`; IF-4). The page must get its container's full width: a block, or a flex or grid child with `min-width: 0`. An `inline-block`, a `max-content` column or a flex item without `min-width: 0` would leave it at its content's width, and the narrow and wide rules would never fire.
- **No `aria-hidden` or `inert` around it while it shows.**
  - The pin panel is a polite live region, read out whole, and now the link's target by its id (`IdeaPageParts.jsx:306`; ID-24).
  - The chart's words are in a list hidden only from sight (`IdeaPageChart.jsx:223-233`).
  - Each pin's button is described by its kind's legend entry, by an id from React's `useId` (`IdeaPageChart.jsx:141`; ID-17). So two pages drawn at once keep their ids apart, the panel's included.
- **No `overflow: hidden` close around it.** The chart's drawings use `overflow: visible` (`IdeaPageChart.jsx:83`). A pin's ring and its 44 px button reach up to 22 px past a point at the chart's edge, and the page has no padding of its own to hold them. The span's tick for a pin on the first or last session reaches half a session past the plot only for an idea of fewer than 14 sessions.
- **No rule of the mount's that gives a button a layer of its own.**
  - Spread pins' marks no longer meet, but their 44 px buttons still share area where pins stand close.
  - A transform, opacity, filter, `will-change`, `isolation` or `z-index` on `button` would put each pin's mark under the next pin's button.
  - Row 6 bars these on the page's own buttons and in its stylesheet (`IdeaPage.jsdom.test.jsx:781-811`, `:1291`). A global rule from the mount is outside its reach.
  - The harness draws with the app's own stylesheets, so the app's global rules are already in the pictures and the measures.
- **No rule of the mount's for the page's classes.** The page's stylesheet uses global class names that begin `ip-` (`ideaPageStyle.js:90-153`), `ip-to-panel` among them. From 900 px its two rows' wrappers are `display: contents` (`:133`), so their four groups are one grid's items (ID-11). A mount rule that set `display`, `grid-row` or `grid-column` on one of those classes would break the wide page. A rule that hides `a`, `[href]` or `:any-link` inside the hub would hide the link. One that sets an `a`'s padding, `line-height` or `font-size` with `!important` would shrink its 44 px tap area (IF-5): the page sets those on the link itself (`IdeaPageChart.jsx:218`), and only an `!important` rule outranks it.
- **No container named `idea-page` or `ip-so-far` on an ancestor.** Those are the page's own containers (`ideaPageStyle.js:90`, `:106`).
- **Nothing that turns forced colours off around it.** The page's one forced-colours rule (`ideaPageStyle.js:142-153`; ID-15, IE-8 and IF-6) does two jobs. It draws the chosen pin's ring as an outline and its span in the chosen item's colour, and the rest of the chart in the system's colours. It also draws the second mark and the foot's bar in them. A `forced-color-adjust: none` around the page would undo it. The names' gauges, the book's `LineGauge`, still lose their colours (IQ-80).

**The chart's points take their sizes from CSS** (ID-19). Each kind of point reads its size in px from a rule of the page's stylesheet, through CSS `r` (`ideaPageStyle.js:100-104`). A browser that sets no `r` from a rule draws each circle at its own `r`: the phone's size, and the narrow page's for the ring of a close that is not final, so those rings still never touch. Edge reads `r` from the rules: the final shoot reads the hollow ring at 2 px at 390 and 1.5 px at 320. Safari was not checked: no WebKit browser runs on this machine.

**The hub's guards (F2) at the mount.**

- **The import walk.** The hub's walk (`commandCenterHub.mount.guard.test.js:857-865`) requires every module the hub reaches outside `CommandCenter/` to be one of two things: a listed terminal (`PERMITTED_TERMINALS`, `:569`), or the agent form's wrapper. The mount adds `src/components/IdeaPage/IdeaPage.jsx` to `PERMITTED_TERMINALS`, with a reason. The walk then stops at the page, and the page's own row 5 holds its folder to the same rules. The folder's spread, `ideaPageSpread.js`, imports only the model.
- **Packages.** The bare packages the hub may name are React, react-dom and framer-motion (`commandCenterHub.mount.guard.test.js:706`). The page names only `react`.
- **Activity and URL switches.**
  - The hub's activity list (`commandCenterHub.mount.guard.test.js:732-742`) and URL switches (`:748-751`): the page holds none of either.
  - Row 5 of `IdeaPage.jsdom.test.jsx` scans for effects, timers, listeners, observers, requests and storage, for measuring with refs, and for every event attribute but `onClick`, with a planted control for each scan.
  - The one `href` the page writes is the in-page anchor IE-9 asks for, allowed by name (IQ-82). The page's modules write that one anchor, with four props and no handler.
- **Fixtures.** No `__fixtures__` module may be reached (`commandCenterHub.mount.guard.test.js:867-870`). The page imports none; only the tests and the harness read the samples.
- **Tokens and motion.** The hub's tokens and motion guards list hub files by name (`src/theme/tokens.guard.test.js:52`, `src/theme/motion.guard.test.js`). The page is not a hub file and has no motion. If the mount lists the page there, every colour is a book token (IC-10) but the system colours inside the forced-colours rule, the one exception ID-15, IE-8 and IF-6 allow. The tokens guard would need to allow those.

**The first screen at the mount.** The design's own bars above the page are the back link and the hub's header, 82 px.
- **At 390 × 844**, with those bars, sample 1 ends its chart part at 736.6 px and its names at 785.8, against 785. **The names are 0.8 px past** (IQ-85). The link under the legend, drawn at 390 since IF-4, added 51 px. Under Amendment D they ended at 685.6 and 734.8. Without the bars they end at 654.6 and 703.8.
- **At 320 × 568** the first screen ends at 509, and the chart ends past it, with or without the bars (ID-5, the founder's to rule).
  - Its plot and legend end at 576.6 px without the bars and 658.6 with them, as before.
  - The link under the legend, 44 px tall since IF-5, now closes the chart part at 625.6 px, and 707.6 with the bars.
- **Measure it again under the hub's real bars:** the 82 px is the design's figure, added by arithmetic.

## 10. The commits and files

Amendment D's commits and files. Amendment E's are in "After Amendment E".

| Commit | What it did |
|---|---|
| `ee8727ec` | Amendment D and the rulings on IQ-63 to IQ-73, verbatim |
| `8d2411d7` | I1's files, as the amendment allows: C-21 and the reader's `asOf` (IE-1); the builder's four new lines and the re-written samples (IE-1 to IE-4); C-13 beside failing nights (IE-5); their rows |
| `1a44ffa4` | The page: the key's date (IE-1); the chosen pin's span and guide (IE-6); one path for the spread (IE-7); forced colours outside the chart (IE-8); the link to the panel (IE-9); their rows, and the shoot's new readings and fault |
| `a0de7ab7` | The link drawn on the narrow layout alone. The shoot reads Amendment D's checks |
| `ed87c75b` | The shoot's forced pictures as the window and the foot, and Amendment D's pictures at the device's density |
| `06cd0515` | Lens A's rows (A1 to A3), and the spread's sample row runs on the samples that draw pins |
| `37f3415b` | Lens B's rows (B1, B2, B6, B7) |

**The files**, against `main` at `75d5e18a`. No file outside these changed, and no file of the hub, the Practice Field or the app.

| File | Lines | What |
|---|---|---|
| `docs/specs/20261206_FILM_ROOM_IDEA_PAGE_RUNNING_STATE_SPEC_V1_1_AMENDMENT_D.md` | +116 | Amendment D, verbatim |
| `docs/specs/20261206_FILM_ROOM_IDEA_PAGE_I2_RULINGS_IQ63_73.md` | +38 | The rulings on IQ-63 to IQ-73, verbatim |
| `src/components/IdeaPage/ideaPageModel.js` | +48 −20 | C-21, with each point's C-8 result kept for it; the reader's `asOf`; IE-5's `nightsOk` |
| `src/components/IdeaPage/ideaPageSpread.js` | +21 −28 | One continuous path (IE-7) |
| `src/components/IdeaPage/IdeaPageChart.jsx` | +49 −17 | The key's date, the span and guide, the link |
| `src/components/IdeaPage/IdeaPageParts.jsx` | +12 −9 | The second mark's and the foot's marks for forced colours; the panel's id |
| `src/components/IdeaPage/IdeaPage.jsx` | +7 −3 | The panel's id from `useId` |
| `src/components/IdeaPage/ideaPageStyle.js` | +19 −5 | The link's two rules; IE-8's forced declarations |
| `src/components/IdeaPage/__fixtures__/ideaView.*.json` | 10 files | The re-written samples (§3) |
| `scripts/idea-page/build-sample-views.mjs` | +22 −5 | The four new lines (IE-1 to IE-4) |
| `scripts/idea-page/harness/shoot.mjs` | +153 −5 | IE-6's readings and fault; IE-8's and IE-9's readings and faults; the new pictures |
| `src/components/IdeaPage/ideaPageModel.test.js` | +144 −3 | C-21, IE-5, and lens A's rows |
| `src/components/IdeaPage/ideaPageSpread.test.js` | +105 −15 | IE-7's rows |
| `src/components/IdeaPage/IdeaPage.jsdom.test.jsx` | +300 −42 | The page's rows for IE-1 and IE-5 to IE-9; lens B's rows |
| `scripts/idea-page/build-sample-views.test.js` | +63 | The builder's four new rows |
| `docs/audits/20261206_BUILD_IDEA_PAGE_I2B.md` and `docs/audits/assets/idea-page-i2b/` | new | This report and its ten pictures |
