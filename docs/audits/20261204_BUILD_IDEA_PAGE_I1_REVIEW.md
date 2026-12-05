# The idea's page, slice I1: the review record

**Date:** 4 Dec 2026 · **For:** the Film Room chat and the founder · **From:** the I1 build session (Opus)
**Branch:** `claude/idea-page-i1-contract-model-37cc1c`, pushed as `claude/idea-page-i1-contract-model` (IA-10)
**Reviewed:** snapshot `14ec6893`, the slice as first built (282 rows) · **Final code head:** `0c098b89`, after the fixes (425 rows). Amendment B's review is the last section (code head `80cbec0d`, 500 rows)
**Rules:** BUILD_RULES §2 (multi-lens review, a refuter for every finding, an explicit `vite build`, a mutation check). The build report is `docs/audits/20261204_BUILD_IDEA_PAGE_I1.md`.

## In short

- **Five lenses** read the slice. **Five refuters** then tried to knock down every finding, re-running each repro on a tree of their own.
- **55 distinct findings** (59 as filed; four were filed twice). **43 CONFIRMED**, in whole or in part. **12 REFUTED**.
- **Five of the confirmed findings were bugs.** All five are fixed:
  - C1-6, a pin's `night` that made the checker throw;
  - G3-1, pins drawn off the idea's line;
  - T4-1, rows that could not catch a reader writing its own words;
  - F5-1 and F5-2, two samples a real book could not produce.
- **The confirmed gaps and nits** are fixed in code or by new rows, with three exceptions:
  - where the texts do not settle them (Q7, Q8, Q12, F5-4, F5-5), they go to the chat as questions;
  - four are only recorded: T4-6(c), N-5, N-7 and F5-9;
  - F5-8 is noted, not changed.
- **The confirmed questions** go to the Film Room chat as IQ-11 to IQ-36 in the build report.
- **The fixes** are in `939448eb`. The new rows are in `1fc27e99`, `9179069f`, `c2cc598f` and `0c098b89` (the last three found by the battery).
- **`vite build`** of the final head is byte-identical to `main`'s: 129 of 129 files. A planted class proves the compare would see a change.
- **The mutation battery** ran in three parts at the final head `0c098b89`: 250 mutant runs, all KILLED but one BROKEN first cut, which was re-cut and KILLED. All 425 rows fail under at least one mutant. Four rows came out of it.

## How the review ran

- **Snapshot trees.** Each lens read its own `git -c core.autocrlf=false archive 14ec6893` tree, with a `node_modules` junction. Each refuter had a fresh tree of its own (`refute/r1` to `refute/r5`). No reviewer wrote to git. They ran repro scripts in their own trees only.
- **The lenses:**
  1. the checker against Appendix A, as Amendment A left it;
  2. the reader's survival rules (RP-9, RP-10);
  3. the geometry's numbers;
  4. test integrity;
  5. the samples' fidelity to the book's own code, and RP-20.
- **The refuters.** Each refuter got its lens's findings, not my reading of them, and was told to refute where it could. Refuter 1 took lens 1 and the four checker findings of lens 2. Refuter 3 took lens 3 and R2-7.
- **The mutating lens ran last,** on its own tree: the battery, on an archive of the code head: `c2cc598f` first, then the final `0c098b89`.
- **Severity words:**
  - *bug*: wrong against a governing text;
  - *gap*: a hole, with no text broken;
  - *question*: the texts allow two readings;
  - *nit*: a small point.

## Lens 1: the checker against Appendix A (refuter 1)

| Id | Finding | Verdict | Severity | Disposition |
|---|---|---|---|---|
| C1-1 (= R2-3) | RP-6 was not enforced. The first mark could carry figures while the chart's last close was not final | CONFIRMED | gap | **Fixed:** C-6 at `soFar` when the last point says plainly that its close is not final (`ideaPageModel.js:133-136`, `:142-146`). Rows: figures on samples 5 and 9. Allowed: the waiting form while every close is final |
| C1-2 | A level (`chart.line`) on an idea of several names passed. The row meant to guard it planted on a one-name sample | Hole and mis-titled row CONFIRMED. "The guard asserts the hole" REFUTED | gap | **Fixed:** C-8 at `chart.line` when there is more than one name (`ideaPageModel.js:196-199`). Rows: a level on samples 2 and 4. The mis-titled row is renamed |
| C1-3 (= R2-8) | `place: 2` passed. Appendix A and RP-18 say "always 1 in version 1"; the prompt's C-3 says "1 or more" | CONFIRMED | gap | **Fixed to the spec** (`ideaPageModel.js:105-106`). Rows: places 0 and 2. The disagreement is IQ-18 |
| C1-4 | The idea's state is not checked against its names' states | REFUTED as a required check: IA-11 limits C-14 to symbol, state and sentence | question | IQ-32 |
| C1-5 | `noPins` should follow from the state, not from the chart being present | REFUTED | none | — |
| C1-6 (= R2-1) | A pin's `night` that cannot be compared, for example `{"toString":null}` from `JSON.parse`, threw inside the checker. The whole view then read as C-1 and was unreadable | CONFIRMED. Lens 1's "no JSON view can reach it" REFUTED | bug, low | **Fixed:** the night must be a whole number before it is compared (`ideaPageModel.js:231-234`). Row: C-13 with `JSON.parse('{"toString":null}')` |
| R2-2 | A pin's night goes unchecked when `nights` is not a list | REFUTED | none | — |

## Lens 2: the reader's survival rules (refuter 2)

| Id | Finding | Verdict | Severity | Disposition |
|---|---|---|---|---|
| R2-4 | A field Appendix A calls "text or absent" but sent as `null` (a pin's `tag` or `night`, `chart.line`, `morePins`, `noPins`, `notCarriedOut`, a night's `text`, `soFar.waiting`) drops its whole part | REFUTED as framed: the strict reading is the prompt's own. The residue CONFIRMED as a question | question | IQ-22 |
| R2-5 | A legend in another order, or a missing `noPins`, drops the chart with its pins | CONFIRMED, narrowed | question | IQ-24 |
| R2-6 | The head part holds six fields the page does not draw. A bad one still drops the head | CONFIRMED | question | IQ-25 |
| Q1 | The legend's order is stricter than IA-9 | CONFIRMED | question | IQ-24 |
| Q2 | A one-name idea may leave out its level | CONFIRMED | question | IQ-26 |
| Q3 | Empty strings | REFUTED | none | — |
| Q4 | `call.deskName` as `null` | REFUTED | none | — |
| Q5 | The short slot | REFUTED | none | — |
| Q6 | `held.form` is not checked against the pins | CONFIRMED | question | IQ-27 |
| Q7 | `foot` is not checked against `chart` (length, day, progress) | CONFIRMED | gap, minor | IQ-28 |
| Q8 | A sold or delisted name with no pin passes | CONFIRMED | gap | IQ-29 |
| Q9 | Nights are not checked against the chart, nor a pin's night against its `to` | CONFIRMED | question | IQ-30 |
| Q10 | A shake pin on a close that is not final passed | CONFIRMED | gap (shake pins only) | **Fixed:** C-9 needs a shake's `from` and `to` to be final points (`ideaPageModel.js:224-227`). Rows: a shake to a close that is not final (sample 5), and one from such a close (sample 1). Allowed: a sale on a close that is not final (sample 8) |
| Q11 | "Oldest first" | REFUTED | none | — |
| Q12 | The selling line has no field | CONFIRMED | gap (a spec hole) | IQ-16 |
| Q13 | Bought-today entries | REFUTED: IA-11 settles it. A wording residue remains | question | IQ-17 |
| Q14 | `desk` and `source` are checked only as non-empty text | CONFIRMED | question | IQ-31 |

## Lens 3: the geometry's numbers (refuter 3)

| Id | Finding | Verdict | Severity | Disposition |
|---|---|---|---|---|
| G3-1 | Pins sat off the drawn idea line. Their y was the value at the last final point at or before `to` (the prompt's rule), while x sat at the middle. Sample 3's pin was 62 units off the line | CONFIRMED | bug against spec §4 item 4 ("on the idea's line") | **Fixed:** y is where the drawn line passes the middle x. The prompt's rule stays as the fallback where no drawn line passes (`ideaPageModel.js:572-613`). Rows cover sample 1's pin at the midpoint; every pin of every chart sample on the drawn line; a pin over 4 sessions; the fallback; and a pin across a close that is not final. The disagreement is IQ-19, and a pin ending on a hollow point is IQ-20 |
| G3-2 | One-point runs draw nothing, and on day 0 the labels coincide | REFUTED for I1 | none | A note for I2: IQ-35 |
| G3-3 | On the last session there is no empty space, and "today" and "review" share one x | REFUTED | none | — |
| G3-4 (= R2-7) | The geometry threw on a very long chart (every value spread into one `Math.max` call), and a huge `sessions` crushes x | CONFIRMED as behaviour | none: no rule broken, and the book caps a chart at 61 points | **Fixed anyway:** one pass, no spread (`ideaPageModel.js:509-517`). Row: a chart of 100,000 points |
| G3-5 | `pinGeometry` and `openingPin` accept raw pins without saying which pins to pass | CONFIRMED | gap (doc) | **Fixed:** both docs say to pass the reader's `page.pins` (`ideaPageModel.js:578`, `:619`) |
| G3-6 | Pins too close together for RP-15's 44 px buttons | REFUTED as an I1 defect: the arithmetic holds, the clipping claim fails | none | — |

Refuter 3 also noted two facts outside the findings. The report lists them in §9.

## Lens 4: test integrity (refuter 4)

Refuter 4 confirmed every finding, with seven sub-claims corrected. It planted each mutant the lens described and watched each row pass. The verdict column gives its grading.

| Id | Finding | Verdict | Severity | Disposition |
|---|---|---|---|---|
| T4-1 | Rows 3, 4 and 7 could not catch a reader that writes its own night labels, works out its own `progress`, or writes `place: 1` | CONFIRMED | bug, as a guard | **Rows:** "marked" samples give every label a unique ending and `progress` the value 0.123. The reader's page is compared field by field, for the samples and the marked samples. Row 7 also runs on the marked samples |
| T4-2 | The missing-`shakesLive` row passed for the wrong reason | CONFIRMED | gap | **Row:** the problems must be exactly `[{ shakesLive, C-7 }]`, and the chart must equal sample 1's |
| T4-3 | The geometry was never handed the reader's chart, which reads `line: null` | CONFIRMED | gap | **Row:** every pin sits on the drawn line, using `page.pins` and `page.chart` |
| T4-4 | Row 2 left seven guard clauses with no row | CONFIRMED | gap | **Rows:** a null point, a null night, a null figure, index −1, index 2.5, `soFar: null` while entering, and a missing or empty label |
| T4-5 | Unknown fields were never planted inside pins, legend entries or later thesis parts | CONFIRMED | gap | **Row:** unknown fields reach pins, legend entries, thesis parts and every distance, on samples 1, 9, 10 and 12 |
| T4-6 | The no-credential row had three blind spots: (a) `process['env']` read through descriptors; (b) an env file loaded by `loadEnvFile`; (c) firebase-admin is not loaded afresh after `resetModules` | CONFIRMED; (b) and (c) narrowed | gap | **(a) and (b):** the source scan now reads `env`, `process[` and `loadEnvFile`. **(c) Recorded:** structural, and no credential read is missed today |
| T4-7 | Row 10's import scan saw an import only at the start of a line | CONFIRMED | gap | **Rows:** the scan also reads imports after `;` and after a comment. Planted controls prove both |
| T4-8 | Row 9 never scanned keys, real company names or number words | CONFIRMED. Its "16 characters or more" sub-claim REFUTED | gap (company names); nit (the rest) | **Rows:** no line or field name looks like a uid; no line names a company of the app's stock list; numbers are written as digits |
| T4-9 | Two traps for the battery: a builder mutant that throws at load is a false kill, and the spawn row fails on every output mutant run without `--write` | CONFIRMED in part | nit (a method note) | **The battery** judges by row names, and counts a load failure as BROKEN |
| N-1 | Tailwind v4 reads the whole project except `docs/`, not only `src/`. Four of my words make CSS | CONFIRMED | nit | **Reworded my own words** (`ideaPageModel.js:10`, a test comment, `build-sample-views.mjs:16`, a variable name). The book's own "its fixed basket" stays: IQ-34. The `vite build` CSS compare is the proof |
| N-2 | Two weak rows are covered elsewhere; (c) an in-place `delete view.noPins` survived | CONFIRMED | nit | **(c) Row:** the no-mutation row also runs sample 8 with `noPins` and `morePins` planted |
| N-3 | Null against absent was never tested (`held` absent, `chart` absent, `soFar: null`, `byline` absent) | CONFIRMED | nit | **Rows:** four defect rows |
| N-4 | An equal `from` and `day === of` were never tested | CONFIRMED | nit | **Allowed rows:** a sale on the same `from` as a shake, and the last day. The reading is IQ-33 |
| N-5 | Nested key order is pinned only by the builder's bytes | CONFIRMED | nit | **Recorded.** Row 8's byte compare pins it for the twelve files |
| N-6 | The browser scan missed `addEventListener`, `IntersectionObserver` and `MutationObserver`. `queueMicrotask` and `Date.now` are Node globals | CONFIRMED for three of the five | nit | **Added** the three |
| N-7 | The builder's own stops (the agreement check, the real-symbol throw, a shake ending on a close that is not final) have no row | CONFIRMED | nit | **Recorded** |

## Lens 5: fidelity to the book (refuter 5)

| Id | Finding | Verdict | Severity | Disposition |
|---|---|---|---|---|
| F5-1 | Sample 3's dates cannot happen. An idea admitted on 29 Oct starts on 30 Oct, not 2 Nov | CONFIRMED | bug | **Fixed:** admitted 30 Oct (fixture 03, `"date": "30 Oct"`) |
| F5-2 | Sample 9 showed figures the book holds back. A delisting with no cash carries its mark, so no close after it is final and the first mark waits | CONFIRMED, wider than stated | bug | **Fixed:** points 10 to 13 are not final. The first mark waits ("ZVQN has no closing price for 5 Nov yet."). QBLV's P/L Day is `null`. The key comes from the last final close |
| F5-3 | The shake rule is not written down, yet 10 of 12 samples send `shakesLive: true` and 7 carry shake facts | CONFIRMED (10 samples, not 8) | question | IQ-11 |
| F5-4 | The numbers need a stated rounding rule and base | CONFIRMED, with one mis-cite (`close.js:743` is `markedGapPct`) | gap, low | IQ-12 |
| F5-5 | "The thesis, as written" and the selling line have no field | CONFIRMED (a spec gap) | gap | IQ-16 |
| F5-6 | The sale and delisting pin facts are invented, in three shapes | CONFIRMED, narrowed: the words are the book's own; only the joining and the date's place are invented | question | IQ-14 |
| F5-7 | No correct view can produce sample 12 | CONFIRMED | question | IQ-13 |
| F5-8 | Invented desk words contradict the figures. In sample 10, night 18 says QPXW "closed below its line", but its close 18 was above (19.70 against 19.40) and it crossed at close 19 | Sample 10 CONFIRMED; sample 11 REFUTED | none | **Not changed:** it is invented desk text, which the Practice Field only copies, and the code was frozen. The report's §7 notes it |
| F5-9 | The builder's agreement check skips samples 5 and 8, and there was no build report yet | CONFIRMED | low / none | **No action:** the closes it skips are not modelled from the names. The report is this arc's last step |

## The split

Each finding is counted once. A finding filed twice is counted under its first id (R2-1, R2-3 and R2-8 under lens 1; R2-7 under G3-4).

| Verdict | Count | Ids |
|---|---|---|
| CONFIRMED: bug | 5 | C1-6, G3-1, T4-1, F5-1, F5-2 |
| CONFIRMED: gap | 18 | C1-1, C1-2, C1-3, Q7, Q8, Q10, Q12, G3-5, T4-2 to T4-8, F5-4, F5-5, F5-9 |
| CONFIRMED: question | 10 | R2-5, R2-6, Q1, Q2, Q6, Q9, Q14, F5-3, F5-6, F5-7 |
| CONFIRMED: nit or none | 10 | G3-4, T4-9, N-1 to N-7, F5-8 |
| **CONFIRMED, in all** | **43** | |
| REFUTED | 12 | C1-4, C1-5, R2-2, R2-4 (its residue is a question, IQ-22), Q3, Q4, Q5, Q11, Q13 (a wording residue, IQ-17), G3-2, G3-3, G3-6 |
| **In all** | **55** | |

## The vite build

**How it ran.** Each side was built from `git -c core.autocrlf=false archive`, in a folder named `tree` (so the source maps name the same paths), with a `node_modules` junction. Vite 7.1.12. The outputs were compared file by file by SHA-256.

| Build | Result |
|---|---|
| `main`, `01825bcc` | exit 0; 129 files |
| The head, `0c098b89` | exit 0; 129 files, **all 129 byte-identical** to `main`'s, the CSS (`assets/index-DXxojBT9.css`) included |
| The control: the head, with one line `// control: w-[123.45px]` added to `scripts/idea-page/build-sample-views.mjs` | exit 0; the CSS changes to `assets/index-D3PN6Fjy.css` (32 bytes more, holding `width:123.45px`), and so do `index.html` and every file hashed after the CSS. Only 9 files stay identical |

**What it shows.** Tailwind reads the slice's files: a class written in the builder reaches the CSS. The slice as built adds no CSS and changes no byte of the app. The words of `scripts/idea-page/` and the samples that Tailwind could read as classes already make the same CSS elsewhere (F1 in the build report).

The builder file was put back from `git show` after the control, and compared. The pushed head adds only the two reports under `docs/`, which Tailwind does not read (`src/index.css:5-9`). Its own build is checked against `main` again before the push, and the result is in the PR description.

## The mutation battery

**How it ran.** On an archive of the code head with a `node_modules` junction, never in the worktree. Each mutant edits one or more files (or adds one), runs one test file with vitest's JSON reporter, and puts everything back from the copy it read first. After each part, every slice file and sample file was compared with `git show` of the head. A mutant is:

- **KILLED** when vitest fails and every row it names is among the failed rows;
- **PARTIAL** when vitest fails but a named row passes;
- **SURVIVED** when vitest passes;
- **BROKEN** when the test file does not load or runs no test. A load failure is never counted as a kill.

**Part 1: one mutant or more for each behaviour (156, and 2 more with `--write`).**

| Group | Mutants |
|---|---|
| The checker, rule by rule | 61 |
| The reader | 17 |
| The geometry | 18 |
| The pins and the nights | 6 |
| The boundaries | 4 |
| The builder | 13 |
| After the review: its fixes | 6 |
| After the review: the rows lens 4 asked for | 31 |

Two of the builder's mutants also ran with `--write`. The files on disk then carry the mutant's form, and the rows that read the files' own form must fail.

- At `c2cc598f`: 156 KILLED, and both `--write` runs KILLED.
- At the final `0c098b89`: 156 KILLED, and both `--write` runs KILLED.

**What part 1 found.** Each new row below came from a mutant that should have been caught and was not:

- `9179069f`: no row had a pin whose middle falls on a close that is not final. So the fallback's "at or before its end" could change unseen.
- `c2cc598f`, two rows:
  - IA-6's "an end on the review date" planted its defect on a shake pin. There the newer rule "a shake's ends are final" fails the same path, so a checker without the point rule still passed the row. A sale's end now has its own row (sample 4).
  - No sample sits far enough from zero for the headroom to miss it, so a range that left zero out passed. A chart well above zero now has its row.

**Part 2: can every row fail?** A count of kills cannot show it. After part 1, 131 of the 424 rows at `c2cc598f` failed under no mutant. Part 2 aimed a mutant at each of row 2's unreached rows, and at row 5's finite rows:

- 43 weaken the one check line a planted defect needs (for example, dropping the number check on `chart.line.at`);
- 6 make the checker stricter than Appendix A, so a row of what it allows must fail;
- 1 makes the geometry divide by zero (row 5: every number returned is finite).

Writing them found one more masked row: IA-6's "a start between two points" also sat on a shake pin. `0c098b89` adds its row on a sale. At `0c098b89`: 50 KILLED.

**Part 3: the rest.** 55 rows were still unreached. Part 3 has 41 mutants:

| Kind | Mutants | Rows they reach |
|---|---|---|
| A checker stricter than Appendix A | 5 | a level never allowed (sample 1 passes); the empty line never allowed (sample 2); a close that is not final never allowed (sample 5); a field the page does not know refused (the allowed row and both of sample 12's unknown-field rows); the source chip held to a fixed list (the twelve marked samples) |
| Masked pairs: both guards removed | 5 | see below |
| An invented value | 4 | a level for an idea of several names; positions for no chart; a pin where none was sent; a run that reaches a point that is not final |
| A constant changed | 2 | the box's width; `MAX_PINS` |
| The reader and the opening pin | 2 | shake claims dropped while shakes are live; the opening pin skipping the first |
| The builder | 7 | a sample numbered 13; sample 12's unknown field first; a second build that differs; an empty house list (row 9's control); `--check` counting files that are not samples; comparing lengths only; comparing trimmed text |
| The files | 13 | a carriage return in each of the twelve; a thirteenth file |
| The tests themselves | 3 | see below |

The thirteenth-file mutant was first cut as a rename of file 12. It was BROKEN, because the test file cannot load its sample 12 without that file. It was re-cut as a copy. At `0c098b89`: 40 KILLED and the 1 BROKEN first cut; the re-cut is KILLED.

**Rows a second guard masks.** These rows fail only when both guards go. They are reported here, not counted as weak:

- Sample 1's three C-9 rows: "a start that is not a point", "a start between two points" and "an end on the review date". The second guard is the shake rule.
- "A view that is not an object (null)", in the checker and in the reader. The first guard is backed by the catch, which returns the same C-1.
- Sample 8's "no empty line even when one is sent". A reader that keeps the line drops sample 8's chart for C-11, and a dropped chart reads `noPins` as null, so the row still passes. Sample 4's row, which also checks that the chart stays, catches that single mutant.

**A row that holds vacuously.** Sample 12 sends no pin, so "every pin sits on the drawn line" checks nothing there. It fails only when a pin is invented.

**Rows about the tests themselves.**

- "Every rule from C-1 to C-18 has a row" fails when both C-16 rows are dropped.
- The import scan's control fails when the scan misses an import after a semicolon.
- "The list of slot keys imports nothing" fails when that file's copy in the battery tree gains an import. The file itself is not on this branch and is unchanged.

**Result.**

- **250 mutant runs at `0c098b89`:** 156, 2 with `--write`, 50, 41 and the re-cut.
- **Every run is KILLED** but the one BROKEN first cut, which the re-cut replaces. None SURVIVED and none was PARTIAL.
- **All 425 rows fail under at least one mutant.** The row list and each mutant's failed rows come from vitest's JSON reports, not from a count.
- **The only failed names outside the row list** are three rows the builder generates for its own sample numbered 13, under the mutant that renumbers it.

The specs, the runners and every run's JSON are kept outside the tree, in `Documents/claude-reports/20261204_idea_page_i1_battery/`.

## Amendment B

**Reviewed:** `1d15b45a`, the rulings applied. **Final code head:** `80cbec0d`, after the fixes, the merge of `main` and one row the battery showed missing (500 rows). The build report's §11 has the rest.

### How it ran

- **Two lenses,** as the amendment asks. Each read the diff from `de516446` on an archive of `1d15b45a` of its own:
  - **Lens 1:** the checker and the reader against Amendment B.
  - **Lens 2:** the samples' fidelity to the book and to Amendment B.
- **Each lens's findings went to a refuter** on a fresh archive of its own. The refuter re-ran every input and tried to prove each finding wrong, reading the binding texts itself.
- Each lens's probes are kept beside its tree, outside the repository.

### Lens 1: the checker against Amendment B (refuter 1)

**One defect class, three instances.** Each new cross-check read a field of another part after testing only its type, not whether it passes its own rule. So one malformed field dropped two parts, which RP-10 forbids ("drops that one part and nothing else").

- The refuter found no text in Amendment A or B that asks a cross-check to fire when the other side is malformed.
- IB-17 says it "drops the second mark and keeps the chart"; IB-18 says it "drops the foot alone".

| # | Kind | Finding | Refuter | Fixed |
|---|---|---|---|---|
| L1-1 | Bug | IB-17 counted any `morePins`, even one C-17 rejects. Sample 2 with `morePins` null, `''`, `5` or `"3 more shakes"` (and sample 9 alike) lost both `held` and `chart` | CONFIRMED. It also confirmed that sample 10 with five sales, `morePins` 5 and form `shaken` keeps `held`, which settles the fix's shape: skip the check, don't read the count as absent | `10d53422` |
| L1-2 | Bug, low | IB-18 compared `foot.day` with a last `i` that C-8 rejects (31, a repeat of 10, or 5). The foot was dropped beside the chart | CONFIRMED. The row that accepted it (relaxed to "contains") was the build's own choice, not a binding text | `10d53422` |
| L1-3 | Bug, low | IB-20 compared `nights[night].i` when merely whole, even when C-12 rejects it (`3`, not rising). Chart, pins and nights were all dropped | CONFIRMED | `10d53422` |
| L1-4 | Gap, low | IB-17 was skipped whenever any pin was malformed, even beside a good shake pin. Sample 1 with form `none` and a pushed pin of kind `news` kept a second mark that contradicts itself | CONFIRMED. It added a stronger case: sample 10 with form `none` and one pin's kind changed to `news`. It is now a row too. IB-17's words, "Form `none` means no shake pin", settle it | `10d53422` |
| L1-5 | Nit | `checkIdeaView`'s doc said "as Amendment A left it" | CONFIRMED | `10d53422` |

**The fix.** A check reads another part's field only where that part's own checker passes it (`failingPaths`), so each rule is written once.

- Under IB-17:
  - `none` fails beside any shake pin, or beside a count that passes C-17;
  - `shaken` fails only when every pin is of a known kind, none is a shake, and no count is sent at all.
- The five rows relaxed for these drops are strict again.
- 18 rows were added. On `1d15b45a`'s model, 20 rows fail.

**Checked by lens 1 and found fine:**

- `thesis.label` drops the thesis alone.
- `selling` is required while selling and absent otherwise.
- A bought-today `entry` is text or null, and the reader keeps it.
- IB-18 compares with the last point's `i`, final or not, and compares `progress` exactly.
- IB-20 compares with `to`.
- RP-9 still strips shakes.
- No hostile value makes the checker throw.
- Lens 1's own 42 single-point mutants of the new code were all killed.

### Lens 2: the samples' fidelity to the book (refuter 2)

**No bug.** Lens 2 found these correct:

- All nine shake figures, recomputed by IB-1's formula.
- All five sale and delisting facts, matched character for character.
- Sample 8's "Exit", traced from `managerExit.js` through settlement to `SELLING_WORDS.manager_exit`.
- The bought-today entries, each `priceText(avgCost)`.
- Every fixture change, each tracing to a ruling.

| # | Kind | Finding | Refuter | Done |
|---|---|---|---|---|
| L2-1 | Nit | Three shake figures sit near a rounding boundary: sample 3's 7 to 8 (3.3564), sample 5's 3 to 4 (4.1461) and sample 10's 15 to 16 (3.5485). Computed from unrounded values, they could print otherwise | PARTLY. The arithmetic and the flip ranges are confirmed. That this is a gap in the rule is refuted. IB-1 works from "a point's value", and Amendment B's Appendix A says the points are "rounded to two decimals". These six points are invented two-decimal literals, so no unrounded value exists for them | Recorded in the build report, §11 |
| L2-2 | Nit | Where `selling` and `thesis.label` sit in the key order is stated only in code. Amendment B adds both fields without placing them | CONFIRMED. The book itself sends `selling` last, so it does not place it either | Stated in the build report, §11 |

**The silences, and one contradiction.**

| Sample, night | Lens 2 | Refuter 2 | Done |
|---|---|---|---|
| 2, night 8: "All 3 names are up on the week" | A silence: the names cannot be checked one by one | **A contradiction on one reading.** Night 8 is Monday 16 Nov, and the idea fell from 1.34 at Friday's close to 1.21, so at least one name fell in the week so far. Against entry, all three are up | **Fixed under IB-27** (`698fad93`): "A dip today, but all 3 names are still above their entry. Holding." This holds under every reading. A new row pins it |
| 10, night 12 | Says nothing of WZQJ, which closed below its line that day | CONFIRMED. An omission, not a disagreement | Left |
| 11, night 11 | "Came in after its delisting" gives no date (10 Nov) | CONFIRMED. No contradiction | Left |
| 3, night 8 | WQXE's close-8 price cannot be derived | CONFIRMED. It is bounded at 30.00 or more, which fits "close to its own line" | Left |

**Refuter 2's own spot checks.** All 9 shake facts and all 5 pin facts match. Their dates match an independent walk of trading days.

### Result

- **Seven findings filed:**
  - Lens 1: 3 bugs, 1 gap and 1 nit, all CONFIRMED and fixed.
  - Lens 2: 2 nits. L2-1 is PARTLY (no gap), L2-2 CONFIRMED; both answered in the report.
- **One contradiction found by a refuter,** fixed.
- **Three silences,** left.

### The vite build

- The pushed head against `main` (`95d229d4`): byte-identical, 129 of 129 files. Each was built from an LF archive in a folder named `tree`.
- **The control:** `// control: w-[123.45px]` was appended to the model in the copy. The build then gives a CSS file holding `width:123.45px`, and every chunk's hash moves (9 of 129 files the same).

### The mutation battery

It ran on an archive of the final code head `80cbec0d`, in five parts. The specs, the runners and every run's JSON are kept outside the tree, in `Documents/claude-reports/20261204_idea_page_i1_battery/after_amendment_b/`.

| Part | Mutants | Result |
|---|---|---|
| 1: the first build's battery | 156 | 156 KILLED |
| 2: the first build's unreached rows | 50 | 50 KILLED |
| 3: the rest, with the re-cut copy | 41 + 1 | 40 KILLED; the rename first cut BROKEN, as before; its copy KILLED |
| Amendment B | 73 | 72 KILLED; `B-move-difference` SURVIVED |
| `--write` | 2 | 2 KILLED |

**Amendment B's part** has a mutant for every new or changed guard. Each check is removed, weakened, made one-sided, given a tolerance, compared with the wrong field, or loses a guard. There are also mutants for the reader's new copies and for the builder's new lines and rebuilt samples.

- After the review's fix, the IB-17, IB-18 and IB-20 mutants were re-cut to the fixed code: 12, 16 and 6, one for each new guard.
- The one-line steps back to the bare letter are `B-held-count-unread`, `B-foot-last-unguarded` and `B-night-bad-guard` (the build report's Q-B1). Each is KILLED by the rows the review added.

**`B-move-difference` SURVIVED, as expected.** No sample's comparison moves far enough for IB-1's ratio and the point difference to print differently; the largest gap is 0.005 points. So the builder's IB-1 row holds vacuously for the comparison's move. It is the build report's Q-B2.

**What the battery found.** The first run, at `698fad93`, had `T-progress-made` SURVIVED: a reader that works out progress as day over length instead of copying it.

- Its old killer was a marked sample whose progress was set apart from its day. Under IB-18 that sample is no longer a valid view, so `1d15b45a` changed it.
- IB-18 holds the foot to a chart only "when a chart is sent". So with a chart that is not an object, the foot is read as sent, progress and all.
- `80cbec0d` adds the row for that case; under the mutant, it alone fails. The re-run at `80cbec0d` is the table above.

**Two part-1 mutants were re-cut**, because the review's fix reshaped their lines: `C15-day-past` and `C15-progress`, now on `dayOk` and `progressOk`. Both are KILLED.

**Row reach:**

- All 500 rows fail under at least one mutant.
- Before the run, every row named by every spec was checked to match at least one of the 500 rows.
- The only failed names outside the row list are the three rows the builder generates for its own sample numbered 13, under the renumbering mutant.
